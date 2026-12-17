const express = require('express');
const { MongoClient } = require('mongodb');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const path = require('node:path');
require('dotenv').config();

const deriveKey = promisify(crypto.scrypt);
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const week = 7 * 24 * 60 * 60 * 1000;
const app = express();
let db;
const route = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' };

app.use(express.json({ limit: '2mb' }));
app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'POST' && !req.is('application/json')) return res.sendStatus(415);
    next();
});
app.get('/api/ping', (req, res) => res.json({ status: 'ok', dbConnected: !!db }));
app.get('/api/test', (req, res) => res.json({ dbConnected: !!db }));
app.use('/api', (req, res, next) => db ? next() : res.status(503).json({error:'Banco indisponível'}));

const attempts = new Map();
setInterval(() => {
    for (const [key, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(key);
}, 60000).unref();

app.post(['/api/auth/login', '/api/auth/register'], route(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 8 || password.length > 128)
        return res.status(400).json({error:'Informe um e-mail válido e uma senha de 8 a 128 caracteres.'});
    const key = req.ip;
    let entry = attempts.get(key);
    if (!entry || entry.until <= Date.now()) {
        entry = { count: 0, until: Date.now() + 60000 };
        attempts.set(key, entry);
    }
    if (++entry.count > 30) return res.status(429).json({error:'Aguarde um minuto para tentar novamente.'});
    const accounts = db.collection('accounts');
    let account = await accounts.findOne({ _id: email });
    const registering = req.path.endsWith('/register');
    const salt = registering || !account ? crypto.randomBytes(16).toString('hex') : account.salt;
    const hash = await deriveKey(password, salt, 64);
    if (registering) {
        try { await accounts.insertOne({ _id: email, salt, hash: hash.toString('hex') }); }
        catch (err) {
            if (err.code === 11000) return res.status(409).json({error:'E-mail já cadastrado.'});
            throw err;
        }
    } else if (!account || !crypto.timingSafeEqual(hash, Buffer.from(account.hash, 'hex'))) {
        return res.status(401).json({error:'E-mail ou senha incorretos.'});
    }
    const token = crypto.randomBytes(32).toString('hex');
    await db.collection('sessions').insertOne({ _id: digest(token), email, expires: new Date(Date.now()+week) });
    res.cookie('session', token, { ...cookie, maxAge: week }).json({email});
}));

app.use('/api', route(async (req, res, next) => {
    const token = (req.headers.cookie || '').match(/(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/);
    const session = token && await db.collection('sessions').findOne({_id:digest(token[1]), expires:{$gt:new Date()}});
    if (!session || (req.headers['x-account'] && req.headers['x-account'] !== encodeURIComponent(session.email)))
        return res.sendStatus(401);
    req.session = session;
    next();
}));
app.get('/api/me', (req,res) => res.json({email:req.session.email}));
app.post('/api/logout', route(async (req,res) => {
    await db.collection('sessions').deleteOne({_id:req.session._id});
    res.clearCookie('session',cookie).sendStatus(204);
}));
for (const [endpoint, field, initial] of [['work-days','days',[]],['settings','settings',{}],['user-settings','preferences',{}]]) {
    app.get('/api/'+endpoint, route(async (req,res) => {
        const record = await db.collection('journals').findOne({_id:req.session.email}, {projection:{[field]:1}});
        res.json(record?.[field] ?? initial);
    }));
    app.post('/api/'+endpoint, route(async (req,res) => {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) !== Array.isArray(initial))
            return res.sendStatus(400);
        await db.collection('journals').updateOne({_id:req.session.email}, {$set:{[field]:req.body}}, {upsert:true});
        res.json({success:true});
    }));
}
app.get('/entrar', (req,res) => res.sendFile(path.join(__dirname,'public','entrar.html')));
app.use(express.static(path.join(__dirname,'public')));
app.use((err,req,res,next) => res.status(err.status || 500).json({error:'Falha ao processar a solicitação.'}));
async function connectDB() {
    const client = new MongoClient(process.env.MONGODB_URI);
    try {
        await client.connect();
        const database = client.db('Project0');
        await database.collection('sessions').createIndex({expires:1},{expireAfterSeconds:0});
        db = database;
    } catch (error) {
        await client.close();
        console.error('MongoDB indisponível:', error.message);
        setTimeout(connectDB,5000);
    }
}
if (process.env.MONGODB_URI) connectDB();
app.listen(process.env.PORT || 3000);


