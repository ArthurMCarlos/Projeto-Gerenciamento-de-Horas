const form = document.querySelector('#access');
let register = false;
const message = document.querySelector('#message');
const toggle = document.querySelector('#switchMode');
toggle.onclick = () => {
    register = !register;
    heading.textContent = submitAccess.textContent = register ? 'Criar conta' : 'Entrar';
    toggle.textContent = register ? 'Já tenho conta' : 'Criar conta';
    form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
    message.textContent = '';
};
form.onsubmit = async event => {
    event.preventDefault();
    submitAccess.disabled = toggle.disabled = true;
    try {
        const response = await fetch('/api/auth/' + (register ? 'register' : 'login'), {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        if (response.ok) location.replace('/');
        else message.textContent = (await response.json()).error;
    } catch { message.textContent = 'Não foi possível conectar ao servidor.'; }
    finally { submitAccess.disabled = toggle.disabled = false; }
};

function displayLocalTime() {
    const now = new Date();
    document.querySelector('#localTime').textContent = now.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    document.querySelector('#localDate').textContent = now.toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long'});
    const dial = document.querySelector('.dial');
    dial.style.setProperty('--minute', now.getMinutes() * 6 + 'deg');
    dial.style.setProperty('--hour', (now.getHours() % 12 * 30 + now.getMinutes() / 2) + 'deg');
}
displayLocalTime();
setInterval(displayLocalTime, 15000);
