let accountEmail;

async function identifyAccount() {
    const status = document.querySelector('#startup');
    const deadline = Date.now() + 95000;
    let delay = 1500;
    const notice = setTimeout(() => {
        status.textContent = 'Conectando ao servidor. A primeira conexão pode levar cerca de um minuto.';
    }, 3500);
    try {
        while (Date.now() < deadline) {
            let response;
            try {
                response = await fetch('/api/me', {
                    cache: 'no-store',
                    signal: AbortSignal.timeout(Math.min(25000, deadline - Date.now()))
                });
            } catch (error) {
                if (!['TimeoutError', 'TypeError'].includes(error.name)) throw error;
            }
            if (response?.status === 401) {
                location.replace('/entrar');
                return false;
            }
            if (response?.ok && response.headers.get('content-type')?.includes('application/json')) {
                const account = await response.json();
                if (!account.email) break;
                accountEmail = account.email;
                const address = document.querySelector('#accountAddress');
                address.textContent = address.title = accountEmail;
                document.querySelector('#accountAvatar').textContent = accountEmail.split('@')[0].slice(0,2).toUpperCase();
                return true;
            }
            if (response && !response.ok && ![408, 500, 502, 503, 504].includes(response.status)) break;
            await new Promise(resolve => setTimeout(resolve, Math.min(delay, deadline - Date.now())));
            delay = Math.min(delay * 2, 8000);
        }
    } catch (error) {
        console.error('Falha ao verificar a sessão', error);
    } finally {
        clearTimeout(notice);
    }
    status.textContent = 'Não foi possível conectar ao servidor. ';
    const retry = document.createElement('button');
    retry.className = 'btn btn-primary';
    retry.textContent = 'Tentar novamente';
    retry.onclick = () => location.reload();
    status.append(retry);
    return false;
}
const monthControl = document.querySelector('#calendarMonth');
const grid = document.querySelector('#calendarGrid');
function renderCalendar() {
    grid.replaceChildren();
    dayDetail.textContent = '';
    if (!monthControl.value) return;
    const [year, month] = monthControl.value.split('-').map(Number);
    for (const label of ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']) {
        const heading = document.createElement('strong');
        heading.textContent = label;
        grid.append(heading);
    }
    for (let day = 1; day <= new Date(year, month, 0).getDate(); day++) {
        const date = monthControl.value + '-' + String(day).padStart(2,'0');
        const entries = workDays.filter(record => record.data === date);
        const cell = document.createElement('button');
        if (day === 1) cell.style.gridColumnStart = new Date(year, month-1, 1).getDay()+1;
        cell.textContent = String(day);
        if (entries.length) {
            cell.className = 'worked';
            const duration = document.createElement('small');
            duration.textContent = minutesToTime(entries.reduce((sum, record) => sum + calculateDayHours(record).total, 0));
            cell.append(duration);
        }
        cell.onclick = () => {
            const lines = entries.map(record => (record.entrada || '—') + ' até ' + (record.saidaFinal || '—'));
            dayDetail.textContent = formatDate(date) + ' · ' + (lines.join(' / ') || 'Sem registro');
        };
        grid.append(cell);
    }
}
const today = new Date();
monthControl.value = today.getFullYear() + '-' + String(today.getMonth()+1).padStart(2,'0');
monthControl.onchange = renderCalendar;
function selectPage() {
    const routes = ['painel','registros','calendario','relatorios','configuracoes'];
    const hash = location.hash.slice(1);
    const page = routes.includes(hash) ? hash : 'painel';
    if (document.body.dataset.page === 'relatorios') closeReports();
    setMenu(false);
    document.body.dataset.page = page;
    if (page === 'painel') updateSummary();
    document.querySelector('#pageTitle').textContent = {painel:'Visão geral', registros:'Registros', calendario:'Calendário', relatorios:'Relatórios', configuracoes:'Configurações'}[page];
    document.querySelector('#calendar').hidden = page !== 'calendario';
    for (const link of document.querySelectorAll('nav a')) {
        if (link.hash === '#'+page) link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
    }
    if (page === 'configuracoes') loadSettings();
    if (page === 'calendario') renderCalendar();
    if (page === 'relatorios') openReports();
}
window.addEventListener('hashchange', () => { if (accountEmail) selectPage(); });
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
document.querySelector('#logout').onclick = async () => {
    try {
        const result = await fetch('/api/logout',{method:'POST', headers:{'Content-Type':'application/json','X-Account':encodeURIComponent(accountEmail)},body:'{}'});
        if (!result.ok && result.status !== 401) throw new Error();
        for (const key of Object.keys(sessionStorage)) if (key.startsWith(accountEmail+':')) sessionStorage.removeItem(key);
        location.replace('/entrar');
    } catch { showNotification('Não foi possível sair. Tente novamente.', 'error'); }
};



const menuTrigger = document.querySelector('.menu-trigger');
function setMenu(open) {
    menuTrigger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
}
menuTrigger.onclick = () => setMenu(menuTrigger.getAttribute('aria-expanded') !== 'true');
document.querySelector('#sidebar nav').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
        setMenu(false);
        menuTrigger.focus();
    }
});
function renderOverview(records) {
    const sorted = records.filter(day => day.data).slice().sort((a,b) => b.data.localeCompare(a.data));
    const latest = sorted[0];
    const chart = document.querySelector('#dailyChart');
    const shift = document.querySelector('#latestShift');
    chart.replaceChildren();
    shift.replaceChildren();
    const visible = sorted.slice(0,7).reverse();
    chartRange.textContent = latest ? 'Últimos lançamentos do período' : 'Nenhum lançamento neste período.';
    if (!latest) {
        shift.textContent = 'Nenhuma jornada para exibir.';
        return;
    }
    const minutes = visible.map(day => calculateDayHours(day).total);
    const max = Math.max(1,...minutes);
    visible.forEach((day,index) => {
        const column = document.createElement('div');
        const bar = document.createElement('i');
        const value = document.createElement('span');
        value.textContent = minutesToTime(minutes[index]);
        bar.style.height = Math.max(2,minutes[index]/max*78) + 'px';
        column.append(value,bar,day.data.slice(8)+'/'+day.data.slice(5,7));
        chart.append(column);
    });
    const date = document.createElement('strong');
    date.textContent = formatDate(latest.data);
    shift.append(date);
    for (const [label,key] of [['Entrada','entrada'],['Intervalo','saidaIntervalo'],['Retorno','retornoIntervalo'],['Saída','saidaFinal']]) {
        const row = document.createElement('div');
        const time = document.createElement('b');
        time.textContent = latest[key] || '—';
        row.append(label,time);
        shift.append(row);
    }
}
