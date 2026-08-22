document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const monthSelect = document.getElementById('monthSelect');
    const alertBannerContainer = document.getElementById('alertBannerContainer');
    
    // Summary Card Elements
    const totalIncomeEl = document.getElementById('totalIncome');
    const totalExpenseEl = document.getElementById('totalExpense');
    const balanceEl = document.getElementById('balance');
    
    // Chart Elements
    const categoryChartCanvas = document.getElementById('categoryChart');
    const noChartDataEl = document.getElementById('noChartData');
    
    // Budget Elements
    const budgetListEl = document.getElementById('budgetList');
    const openBudgetModalBtn = document.getElementById('openBudgetModalBtn');
    const closeBudgetModalBtn = document.getElementById('closeBudgetModalBtn');
    const cancelBudgetBtn = document.getElementById('cancelBudgetBtn');
    const budgetModal = document.getElementById('budgetModal');
    const modalBudgetInputs = document.getElementById('modalBudgetInputs');
    const budgetForm = document.getElementById('budgetForm');
    
    // Transaction Form Elements
    const transactionForm = document.getElementById('transactionForm');
    const typeBtns = document.querySelectorAll('.type-btn');
    const txAmountInput = document.getElementById('txAmount');
    const txCategorySelect = document.getElementById('txCategory');
    const txCategoryGroup = document.getElementById('categoryGroup');
    const txDateInput = document.getElementById('txDate');
    const txNoteInput = document.getElementById('txNote');
    
    // History List Elements
    const txListEl = document.getElementById('txList');
    const noTxMsgEl = document.getElementById('noTxMsg');
    const txCountBadgeEl = document.getElementById('txCountBadge');
    
    // App State
    let currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    let currentType = 'expense';
    let categories = [];
    let chartInstance = null;

    // Init
    monthSelect.value = currentMonth;
    const _now = new Date();
    txDateInput.value = `${_now.getFullYear()}-${String(_now.getMonth()+1).padStart(2,'0')}-${String(_now.getDate()).padStart(2,'0')}`;
    
    initApp();

    async function initApp() {
        await loadCategories();
        await refreshDashboard();
        setupEventListeners();
    }

    function setupEventListeners() {
        // Month Picker Change
        monthSelect.addEventListener('change', (e) => {
            currentMonth = e.target.value;
            refreshDashboard();
        });

        // Type Button Toggle
        typeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                typeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentType = btn.dataset.type;

                if (currentType === 'income') {
                    txCategoryGroup.classList.add('hidden');
                } else {
                    txCategoryGroup.classList.remove('hidden');
                }
            });
        });

        // Add Transaction Submit
        transactionForm.addEventListener('submit', handleAddTransaction);

        // Budget Modal Controls
        openBudgetModalBtn.addEventListener('click', openBudgetModal);
        closeBudgetModalBtn.addEventListener('click', closeBudgetModal);
        cancelBudgetBtn.addEventListener('click', closeBudgetModal);
        budgetForm.addEventListener('submit', handleSaveBudgets);
    }

    async function refreshDashboard() {
        showLoading();
        try {
            await Promise.all([
                fetchSummary(),
                fetchTransactions()
            ]);
        } finally {
            hideLoading();
        }
    }

    // Helper: Format Currency (IDR)
    function formatRupiah(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Helper: Format Date (parse as local to prevent UTC timezone shift)
    function formatDate(dateStr) {
        if (!dateStr) return '';
        const [year, month, day] = dateStr.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    // ─── UI Helper Functions ──────────────────────────────────────

    // Show Toast Notification
    function showToast(message, type = 'info', duration = 3500) {
        const container = document.getElementById('toastContainer');
        const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('fade-out');
            toast.addEventListener('animationend', () => toast.remove(), { once: true });
        }, duration);
    }

    // Show / Hide Loading Overlay
    function showLoading() {
        document.getElementById('loadingOverlay').classList.remove('hidden');
    }
    function hideLoading() {
        document.getElementById('loadingOverlay').classList.add('hidden');
    }

    // Custom Confirm Dialog (returns Promise<boolean>)
    function showConfirm(message) {
        return new Promise((resolve) => {
            const modal   = document.getElementById('confirmModal');
            const msgEl   = document.getElementById('confirmMessage');
            const okBtn   = document.getElementById('confirmOkBtn');
            const cancelBtn = document.getElementById('confirmCancelBtn');

            msgEl.textContent = message;
            modal.classList.remove('hidden');

            function close(result) {
                modal.classList.add('hidden');
                okBtn.removeEventListener('click', handleOk);
                cancelBtn.removeEventListener('click', handleCancel);
                modal.removeEventListener('click', handleOverlay);
                resolve(result);
            }
            function handleOk()      { close(true);  }
            function handleCancel()  { close(false); }
            function handleOverlay(e) { if (e.target === modal) close(false); }

            okBtn.addEventListener('click', handleOk);
            cancelBtn.addEventListener('click', handleCancel);
            modal.addEventListener('click', handleOverlay);
        });
    }

    // ─────────────────────────────────────────────────────────────

    // 1. Fetch Categories
    async function loadCategories() {
        try {
            const res = await fetch('/api/categories');
            const data = await res.json();
            categories = data.categories || [];

            txCategorySelect.innerHTML = categories.map(cat => 
                `<option value="${cat}">${cat}</option>`
            ).join('');
        } catch (err) {
            console.error('Gagal memuat kategori:', err);
        }
    }

    // 2. Fetch Summary
    async function fetchSummary() {
        try {
            const res = await fetch(`/api/summary?month=${currentMonth}`);
            const data = await res.json();

            // Update Cards
            totalIncomeEl.textContent = formatRupiah(data.total_income);
            totalExpenseEl.textContent = formatRupiah(data.total_expense);
            balanceEl.textContent = formatRupiah(data.balance);

            if (data.balance < 0) {
                balanceEl.style.color = 'var(--expense-color)';
            } else {
                balanceEl.style.color = 'var(--text-main)';
            }

            // Render Chart
            renderChart(data.category_expenses);

            // Render Budget Status
            renderBudgetStatus(data.budget_status);

            // Render Over-budget Alert Banner
            renderAlertBanners(data.budget_status);

        } catch (err) {
            console.error('Gagal memuat ringkasan:', err);
        }
    }

    // Render Alert Banners
    function renderAlertBanners(budgetStatus) {
        alertBannerContainer.innerHTML = '';
        const exceededCategories = [];

        for (const [cat, status] of Object.entries(budgetStatus)) {
            if (status.is_exceeded) {
                exceededCategories.push({
                    cat,
                    spent: status.spent,
                    limit: status.limit,
                    over: status.spent - status.limit
                });
            }
        }

        if (exceededCategories.length > 0) {
            exceededCategories.forEach(item => {
                const banner = document.createElement('div');
                banner.className = 'alert-banner warning';
                banner.innerHTML = `
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    <div>
                        <strong>Peringatan Budget Exceeded!</strong> Pengeluaran kategori 
                        <u>${item.cat}</u> (${formatRupiah(item.spent)}) telah melebihi limit 
                        ${formatRupiah(item.limit)} sebanyak ${formatRupiah(item.over)}!
                    </div>
                `;
                alertBannerContainer.appendChild(banner);
            });
        }
    }

    // Render Donut Chart
    function renderChart(categoryExpenses) {
        const labels = [];
        const dataValues = [];
        const colors = [
            '#6366f1', '#10b981', '#f59e0b', '#ec4899', 
            '#8b5cf6', '#06b6d4', '#64748b'
        ];

        let total = 0;
        Object.entries(categoryExpenses).forEach(([cat, val]) => {
            if (val > 0) {
                labels.push(cat);
                dataValues.push(val);
                total += val;
            }
        });

        if (total === 0) {
            categoryChartCanvas.classList.add('hidden');
            noChartDataEl.classList.remove('hidden');
            if (chartInstance) chartInstance.destroy();
            return;
        }

        categoryChartCanvas.classList.remove('hidden');
        noChartDataEl.classList.add('hidden');

        if (chartInstance) {
            chartInstance.destroy();
        }

        const ctx = categoryChartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: dataValues,
                    backgroundColor: colors.slice(0, labels.length),
                    borderColor: '#131b2e',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#94a3b8',
                            font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' },
                            padding: 14,
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const val = context.raw || 0;
                                const pct = ((val / total) * 100).toFixed(1);
                                return ` ${context.label}: ${formatRupiah(val)} (${pct}%)`;
                            }
                        }
                    }
                },
                cutout: '72%'
            }
        });
    }

    // Render Budget Status Progress Bars
    function renderBudgetStatus(budgetStatus) {
        budgetListEl.innerHTML = '';

        for (const [cat, status] of Object.entries(budgetStatus)) {
            const item = document.createElement('div');
            item.className = 'budget-item';

            let progressClass = 'normal';
            if (status.is_exceeded) {
                progressClass = 'exceeded';
            } else if (status.percentage >= 80) {
                progressClass = 'warning';
            }

            const widthPct = Math.min(status.percentage, 100);

            item.innerHTML = `
                <div class="budget-item-header">
                    <span class="budget-category">${cat}</span>
                    <div class="budget-amounts">
                        <span class="spent ${status.is_exceeded ? 'over' : ''}">${formatRupiah(status.spent)}</span>
                        / ${status.limit > 0 ? formatRupiah(status.limit) : 'Belum di-set'}
                    </div>
                </div>
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill ${progressClass}" style="width: ${widthPct}%"></div>
                </div>
            `;
            budgetListEl.appendChild(item);
        }
    }

    // 3. Fetch Transactions
    async function fetchTransactions() {
        try {
            const res = await fetch(`/api/transactions?month=${currentMonth}`);
            const data = await res.json();
            const txs = data.transactions || [];

            txCountBadgeEl.textContent = `${txs.length} Transaksi`;

            if (txs.length === 0) {
                txListEl.innerHTML = '';
                noTxMsgEl.classList.remove('hidden');
                return;
            }

            noTxMsgEl.classList.add('hidden');
            txListEl.innerHTML = txs.map(tx => {
                const isIncome = tx.type === 'income';
                const iconClass = isIncome ? 'fa-arrow-down-left-long' : 'fa-arrow-up-right-long';
                const typeClass = isIncome ? 'income' : 'expense';
                const sign = isIncome ? '+' : '-';
                
                return `
                    <div class="history-item">
                        <div class="history-item-left">
                            <div class="tx-icon ${typeClass}">
                                <i class="fa-solid ${iconClass}"></i>
                            </div>
                            <div class="tx-details">
                                <span class="tx-category">${isIncome ? (tx.note || 'Pemasukan') : tx.category}</span>
                                <div class="tx-meta">
                                    <span>${formatDate(tx.date)}</span>
                                    ${!isIncome && tx.note ? `• <span>${tx.note}</span>` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="history-item-right">
                            <span class="tx-amount ${typeClass}">${sign} ${formatRupiah(tx.amount)}</span>
                            <button class="btn-icon-danger" onclick="deleteTx('${tx.id}')" title="Hapus Transaksi">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

        } catch (err) {
            console.error('Gagal memuat transaksi:', err);
        }
    }

    // Add Transaction Handler
    async function handleAddTransaction(e) {
        e.preventDefault();

        const amount = parseFloat(txAmountInput.value);
        if (isNaN(amount) || amount <= 0) {
            showToast('Masukkan jumlah transaksi yang valid!', 'error');
            return;
        }

        const payload = {
            type: currentType,
            amount: amount,
            category: currentType === 'expense' ? txCategorySelect.value : 'Pemasukan',
            date: txDateInput.value,
            note: txNoteInput.value
        };

        try {
            const res = await fetch('/api/transactions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                txAmountInput.value = '';
                txNoteInput.value = '';
                showToast('Transaksi berhasil disimpan!', 'success');
                await refreshDashboard();
            } else {
                const errData = await res.json();
                showToast(errData.error || 'Gagal menambah transaksi', 'error');
            }
        } catch (err) {
            console.error('Error saat menambah transaksi:', err);
        }
    }

    // Global Delete Handler
    window.deleteTx = async function(txId) {
        const confirmed = await showConfirm('Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan.');
        if (!confirmed) return;

        try {
            const res = await fetch(`/api/transactions/${txId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                showToast('Transaksi berhasil dihapus.', 'success');
                await refreshDashboard();
            } else {
                showToast('Gagal menghapus transaksi.', 'error');
            }
        } catch (err) {
            console.error('Error hapus transaksi:', err);
        }
    };

    // Budget Modal Handlers
    async function openBudgetModal() {
        try {
            const res = await fetch('/api/budgets');
            const data = await res.json();
            const budgets = data.budgets || {};

            modalBudgetInputs.innerHTML = categories.map(cat => `
                <div class="form-group">
                    <label>${cat}</label>
                    <div class="input-prefix">
                        <span>Rp</span>
                        <input type="number" name="${cat}" value="${budgets[cat] || 0}" min="0" step="any">
                    </div>
                </div>
            `).join('');

            budgetModal.classList.remove('hidden');
        } catch (err) {
            console.error('Gagal mengambil budget limit:', err);
        }
    }

    function closeBudgetModal() {
        budgetModal.classList.add('hidden');
    }

    async function handleSaveBudgets(e) {
        e.preventDefault();
        const formData = new FormData(budgetForm);
        const budgetsUpdate = {};

        formData.forEach((value, key) => {
            budgetsUpdate[key] = parseFloat(value) || 0;
        });

        try {
            const res = await fetch('/api/budgets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ budgets: budgetsUpdate })
            });

            if (res.ok) {
                closeBudgetModal();
                showToast('Limit budget berhasil disimpan!', 'success');
                await refreshDashboard();
            } else {
                showToast('Gagal menyimpan limit budget.', 'error');
            }
        } catch (err) {
            console.error('Error simpan budget:', err);
        }
    }
});
