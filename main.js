// Data Management
const STORAGE_KEYS = {
    RECORDS: 'lash_records_v6',
    DEBTS: 'lash_debts_v6',
    EXPENSES: 'lash_expenses_v6'
};

let records = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS)) || [];
let expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES)) || [];
let debts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEBTS)) || [];

// Date Formatter
const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatDate = (dateString) => {
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    try {
        return new Date(dateString + 'T00:00:00').toLocaleDateString('pt-BR', options);
    } catch(e) { return dateString; }
};

// Global Helpers
function getEl(id) { return document.getElementById(id); }
function saveAll() {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify(debts));
}

// Navigation
const navBtns = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view');

navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const viewId = btn.getAttribute('data-view');
        switchView(viewId);
    });
});

function switchView(viewId) {
    navBtns.forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`[data-view="${viewId}"]`);
    if(activeBtn) activeBtn.classList.add('active');

    views.forEach(v => v.classList.remove('active'));
    const activeView = getEl(`${viewId}View`);
    if(activeView) activeView.classList.add('active');

    if (viewId === 'dashboard') updateDashboard();
    if (viewId === 'agenda') renderAgenda();
    if (viewId === 'finance') renderFinance();
    if (viewId === 'expenses') renderExpenses();
    if (viewId === 'debts') renderDebts();
}

// Agenda Logic
const agendaForm = getEl('agendaForm');
if(agendaForm) {
    agendaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameVal = getEl('agendaClientName').value;
        const dateVal = getEl('agendaDate').value;
        const timeVal = getEl('agendaTime').value;
        const statusVal = getEl('agendaStatus').value;

        records.push({
            id: Date.now(),
            date: dateVal,
            time: timeVal,
            client: nameVal,
            status: statusVal,
            revenue: 0
        });
        saveAll();
        agendaForm.reset();
        if(getEl('agendaDate')) getEl('agendaDate').value = new Date().toISOString().split('T')[0];
        renderAgenda();
        alert('Agendamento realizado!');
    });
}

function renderAgenda() {
    const list = getEl('agendaList');
    if(!list) return;
    
    let items = records.filter(r => r.revenue === 0);
    const searchInput = getEl('searchAgenda');
    const search = searchInput ? searchInput.value.toLowerCase() : '';
    
    if(search) {
        items = items.filter(i => i.client.toLowerCase().includes(search));
    }

    list.innerHTML = items.length ? '' : '<p class="p-1">Nenhum agendamento encontrado.</p>';
    
    items.sort((a,b) => b.date.localeCompare(a.date) || a.time.localeCompare(b.time)).forEach(s => {
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <div class="item-main">
                <div>
                    <span class="item-badge badge-${s.status.toLowerCase()} status-tag" onclick="cycleStatus(${s.id})">${s.status}</span>
                    <strong>${s.client}</strong>
                </div>
                <span>${s.date} às ${s.time}</span>
            </div>
            <div class="item-actions">
                <button onclick="deleteRecord(${s.id}, 'agenda')" class="btn-delete"><i data-lucide="trash-2"></i></button>
            </div>
        `;
        list.appendChild(div);
    });
    if(window.lucide) lucide.createIcons();
}

window.cycleStatus = (id) => {
    const statuses = ['Agendado', 'Confirmado', 'Cancelado'];
    const record = records.find(r => r.id === id);
    if(!record) return;
    let currIdx = statuses.indexOf(record.status);
    record.status = statuses[(currIdx + 1) % statuses.length];
    saveAll();
    renderAgenda();
};

// Financeiro Logic
const recordForm = getEl('recordForm');
if(recordForm) {
    recordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        records.push({
            id: Date.now(),
            date: getEl('recordDate').value,
            time: getEl('recordTime').value,
            client: getEl('clientName').value,
            revenue: parseFloat(getEl('revenue').value),
            status: 'Finalizado'
        });
        saveAll();
        recordForm.reset();
        if(getEl('recordDate')) getEl('recordDate').value = new Date().toISOString().split('T')[0];
        renderFinance();
        updateDashboard();
        alert('Recebimento salvo!');
    });
}

function renderFinance() {
    const list = getEl('financeList');
    if(!list) return;

    let items = records.filter(r => r.revenue > 0);
    const searchInput = getEl('searchFinance');
    const search = searchInput ? searchInput.value.toLowerCase() : '';

    if(search) {
        items = items.filter(i => i.client.toLowerCase().includes(search));
    }

    list.innerHTML = items.length ? '' : '<p class="p-1">Nenhum recebimento encontrado.</p>';
    
    items.sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id).forEach(s => {
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <div class="item-main"><strong>${s.client}</strong><span>${s.date} às ${s.time}</span></div>
            <div class="item-actions">
                <span class="item-val">${formatCurrency(s.revenue)}</span>
                <button onclick="deleteRecord(${s.id}, 'finance')" class="btn-delete"><i data-lucide="trash-2"></i></button>
            </div>
        `;
        list.appendChild(div);
    });
    if(window.lucide) lucide.createIcons();
}

// Gastos Logic
const expenseForm = getEl('expenseForm');
if(expenseForm) {
    expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        expenses.push({
            id: Date.now(),
            date: getEl('expenseDate').value,
            desc: getEl('expenseDesc').value,
            value: parseFloat(getEl('expenseValue').value)
        });
        saveAll();
        expenseForm.reset();
        if(getEl('expenseDate')) getEl('expenseDate').value = new Date().toISOString().split('T')[0];
        renderExpenses();
        updateDashboard();
        alert('Despesa salva!');
    });
}

function renderExpenses() {
    const list = getEl('expenseList');
    if(!list) return;
    list.innerHTML = expenses.length ? '' : '<p class="p-1">Nenhum gasto.</p>';
    expenses.sort((a,b) => b.date.localeCompare(a.date)).forEach(ex => {
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <div class="item-main"><strong>${ex.desc}</strong><span>${ex.date}</span></div>
            <div class="item-actions"><span class="item-val text-danger">${formatCurrency(ex.value)}</span>
                <button onclick="deleteExpense(${ex.id})" class="btn-delete"><i data-lucide="trash-2"></i></button></div>
        `;
        list.appendChild(div);
    });
    if(window.lucide) lucide.createIcons();
}

// Dashboard Logic
function updateDashboard() {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const dIncomeArr = records.filter(r => r.date === todayStr);
    const dIncome = dIncomeArr.reduce((s, r) => s + r.revenue, 0);
    const dExpense = expenses.filter(e => e.date === todayStr).reduce((s, e) => s + e.value, 0);

    const dailyClientsEl = getEl('dailyClients');
    if(dailyClientsEl) dailyClientsEl.innerText = dIncomeArr.filter(r => r.revenue > 0).length;
    
    const dailyRevEl = getEl('dailyRevenue');
    if(dailyRevEl) dailyRevEl.innerText = formatCurrency(dIncome);

    const dailyCostsEl = getEl('dailyProductCosts');
    if(dailyCostsEl) dailyCostsEl.innerText = formatCurrency(dExpense);

    const dailyProfitEl = getEl('dailyOtherCosts');
    if(dailyProfitEl) dailyProfitEl.innerText = formatCurrency(dIncome - dExpense);

    const monthlyRevRecords = records.filter(r => {
        const d = new Date(r.date + 'T00:00:00');
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const mIncome = monthlyRevRecords.reduce((s, r) => s + r.revenue, 0);

    const mExpense = expenses.filter(e => {
        const d = new Date(e.date + 'T00:00:00');
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).reduce((s, e) => s + e.value, 0);

    const mRevEl = getEl('monthlyRevenue');
    if(mRevEl) mRevEl.innerText = formatCurrency(mIncome);

    const mExpEl = getEl('monthlyExpenses');
    if(mExpEl) mExpEl.innerText = formatCurrency(mExpense);

    const mProfitEl = getEl('monthlyProfit');
    if(mProfitEl) mProfitEl.innerText = formatCurrency(mIncome - mExpense);
}

// Debt Logic
const addDebtBtn = getEl('addDebtBtn');
const closeModal = getEl('closeModal');
const debtModal = getEl('debtModal');
const debtForm = getEl('debtForm');

if(addDebtBtn) addDebtBtn.onclick = () => debtModal.classList.add('active');
if(closeModal) closeModal.onclick = () => debtModal.classList.remove('active');
if(debtForm) {
    debtForm.onsubmit = (e) => {
        e.preventDefault();
        debts.push({
            id: Date.now(),
            desc: getEl('debtDesc').value,
            value: parseFloat(getEl('debtValue').value),
            due: getEl('debtDue').value
        });
        saveAll();
        debtForm.reset();
        debtModal.classList.remove('active');
        renderDebts();
    };
}

function renderDebts() {
    const list = getEl('debtList');
    if(!list) return;
    list.innerHTML = debts.length ? '' : '<p class="p-1">Nenhuma dívida pendente.</p>';
    let total = 0;
    debts.forEach(d => {
        total += d.value;
        const div = document.createElement('div');
        div.className = 'debt-item';
        div.innerHTML = `
            <div class="debt-info"><h5>${d.desc}</h5><span>Vence: ${d.due}</span></div>
            <div class="debt-value">
                <span class="debt-amount">${formatCurrency(d.value)}</span>
                <button onclick="deleteDebt(${d.id})" class="btn-delete"><i data-lucide="trash-2"></i></button>
            </div>
        `;
        list.appendChild(div);
    });
    const totalEl = getEl('totalDebts');
    if(totalEl) totalEl.innerText = formatCurrency(total);
    if(window.lucide) lucide.createIcons();
}

// Deletion Logic
window.deleteRecord = (id, type) => {
    records = records.filter(r => r.id !== id);
    saveAll();
    if(type === 'agenda') renderAgenda(); else renderFinance();
    updateDashboard();
};

window.deleteExpense = (id) => {
    expenses = expenses.filter(e => e.id !== id);
    saveAll();
    renderExpenses();
    updateDashboard();
};

window.deleteDebt = (id) => {
    debts = debts.filter(d => d.id !== id);
    saveAll();
    renderDebts();
};

// Search Live Update
const searchA = getEl('searchAgenda');
if(searchA) searchA.addEventListener('input', renderAgenda);
const searchF = getEl('searchFinance');
if(searchF) searchF.addEventListener('input', renderFinance);

// Initial Load
window.addEventListener('DOMContentLoaded', () => {
    const todayInput = new Date().toISOString().split('T')[0];
    ['recordDate', 'agendaDate', 'expenseDate'].forEach(id => {
        const el = getEl(id);
        if(el) el.value = todayInput;
    });
    updateDashboard();
    renderAgenda();
    renderFinance();
    renderExpenses();
    renderDebts();
});
