// script.js
let expenses = [];
let chartInstance = null;

// Load expenses from LocalStorage
function loadExpenses() {
    const saved = localStorage.getItem('smartspend_expenses');
    if (saved) {
        expenses = JSON.parse(saved);
    }
}

// Save expenses to LocalStorage
function saveExpenses() {
    localStorage.setItem('smartspend_expenses', JSON.stringify(expenses));
}

// Calculate total spending
function calculateTotal() {
    return expenses.reduce((total, expense) => total + parseFloat(expense.amount), 0);
}

// Get category totals for chart & insights
function getCategoryTotals() {
    const totals = {
        Food: 0,
        Travel: 0,
        Shopping: 0,
        Bills: 0
    };
    
    expenses.forEach(exp => {
        if (totals[exp.category] !== undefined) {
            totals[exp.category] += parseFloat(exp.amount);
        }
    });
    return totals;
}

// Update total display
function updateTotal() {
    const total = calculateTotal();
    document.getElementById('total-amount').textContent = `₹${total.toFixed(2)}`;
    
    // Fake "last updated" text
    const subtitle = document.getElementById('total-subtitle');
    subtitle.textContent = expenses.length 
        ? `Based on ${expenses.length} expense${expenses.length === 1 ? '' : 's'}` 
        : 'Ready when you are!';
}

// Update AI Insights
function updateInsights() {
    const insightEl = document.getElementById('insight-text');
    const subEl = document.getElementById('insight-subtext');
    const totals = getCategoryTotals();
    
    if (expenses.length === 0) {
        insightEl.textContent = "Add your first expense to unlock AI-powered spending insights.";
        subEl.textContent = "🤖 SmartSpend AI is waiting...";
        return;
    }
    
    let maxCategory = '';
    let maxAmount = 0;
    
    Object.keys(totals).forEach(cat => {
        if (totals[cat] > maxAmount) {
            maxAmount = totals[cat];
            maxCategory = cat;
        }
    });
    
    const percentage = ((maxAmount / calculateTotal()) * 100).toFixed(0);
    
    insightEl.innerHTML = `You spend the most on <span style="color:#67e8f9">${maxCategory}</span> — <strong>${percentage}%</strong> of your total.`;
    subEl.textContent = `💡 Pro tip: Consider budgeting ₹${(maxAmount * 0.8).toFixed(0)} next month for ${maxCategory.toLowerCase()}.`;
}

// Render expenses list
function renderExpenses() {
    const list = document.getElementById('expenses-list');
    list.innerHTML = '';
    
    if (expenses.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'expense-item';
        empty.innerHTML = `
            <div style="width:100%; text-align:center; padding: 40px 20px; color:#64748b; font-style:italic;">
                No expenses yet.<br>
                <span style="font-size:2.5rem; margin-top:12px; display:block;">➕</span>
            </div>`;
        list.appendChild(empty);
        return;
    }
    
    // Sort newest first
    const sorted = [...expenses].sort((a, b) => b.id - a.id);
    
    sorted.forEach(exp => {
        const li = document.createElement('li');
        li.className = 'expense-item';
        li.innerHTML = `
            <div class="expense-info">
                <div class="expense-category">${exp.category}</div>
                <div class="expense-date">${exp.date}</div>
            </div>
            <div style="text-align:right">
                <div class="expense-amount">₹${parseFloat(exp.amount).toFixed(2)}</div>
                <button class="delete-btn" data-id="${exp.id}" title="Delete">🗑️</button>
            </div>
        `;
        list.appendChild(li);
    });
    
    // Attach delete listeners
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.dataset.id);
            deleteExpense(id);
        });
    });
}

// Delete single expense
function deleteExpense(id) {
    if (confirm('Delete this expense?')) {
        expenses = expenses.filter(exp => exp.id !== id);
        saveExpenses();
        renderAll();
    }
}

// Update pie chart (destroy previous instance to prevent duplication)
function updateChart() {
    const ctx = document.getElementById('pieChart');
    
    // Destroy old chart if exists
    if (chartInstance) {
        chartInstance.destroy();
    }
    
    const totals = getCategoryTotals();
    const labels = Object.keys(totals);
    const dataValues = Object.values(totals);
    
    // Only show categories with spending
    const filteredLabels = [];
    const filteredData = [];
    const colors = ['#67e8f9', '#a78bfa', '#f472b6', '#fb923c'];
    let colorIndex = 0;
    
    labels.forEach((label, i) => {
        if (dataValues[i] > 0) {
            filteredLabels.push(label);
            filteredData.push(dataValues[i]);
        }
    });
    
    // Fallback colors
    const finalColors = filteredLabels.map(() => colors[colorIndex++ % colors.length]);
    
    chartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: filteredLabels.length ? filteredLabels : ['No data'],
            datasets: [{
                data: filteredData.length ? filteredData : [1],
                backgroundColor: filteredData.length ? finalColors : ['#64748b'],
                borderColor: '#1e2937',
                borderWidth: 4,
                hoverOffset: 25
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#e2e8f0',
                        font: { size: 14, weight: 600 },
                        padding: 22,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: '#1e2937',
                    titleColor: '#e2e8f0',
                    bodyColor: '#67e8f9',
                    displayColors: false,
                    callbacks: {
                        label: (ctx) => ` ₹${ctx.raw.toFixed(2)}`
                    }
                }
            }
        }
    });
}

// Render everything
function renderAll() {
    updateTotal();
    updateInsights();
    renderExpenses();
    updateChart();
}

// Add new expense
function addExpense(e) {
    e.preventDefault();
    
    const amountInput = document.getElementById('amount');
    const categorySelect = document.getElementById('category');
    
    const amount = parseFloat(amountInput.value);
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }
    
    const expense = {
        id: Date.now(),
        amount: amount,
        category: categorySelect.value,
        date: new Date().toLocaleDateString('en-IN', { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric' 
        })
    };
    
    expenses.unshift(expense);
    saveExpenses();
    
    // Reset form
    amountInput.value = '';
    
    // Re-render
    renderAll();
    
    // Celebration animation
    const btn = document.querySelector('.add-button');
    const originalText = btn.innerHTML;
    btn.style.transform = 'scale(0.95)';
    btn.innerHTML = `✅ Added!`;
    
    setTimeout(() => {
        btn.style.transform = 'scale(1)';
        btn.innerHTML = originalText;
    }, 1200);
}

// Export to PDF
function exportToPDF() {
    if (!window.jspdf) {
        alert("PDF library not loaded!");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const total = calculateTotal();
    const today = new Date().toLocaleDateString();

    
    doc.setFontSize(20);
    doc.setTextColor(0,102,204);
    doc.text("SmartSpend AI Report", 20, 20);

    
    doc.setFontSize(11);
    doc.text(`Date: ${today}`, 20, 30);

    doc.setFontSize(14);
   doc.text("Total Spending: Rs. " + total.toFixed(2), 20, 45);
    
    doc.line(20, 50, 190, 50);

    
    let y = 60;

    if (expenses.length === 0) {
        doc.text("No expenses recorded.", 20, y);
    } else {
expenses.forEach((exp, i) => {
    if (y > 270) {
        doc.addPage();
        y = 30;
    }

    doc.setFontSize(11);

    doc.text(
        `${i + 1}. ${exp.date} - ${exp.category}`,
        20,
        y
    );

    doc.text(
        "Rs. " + parseFloat(exp.amount).toFixed(2),
        160,
        y,
        { align: 'right' }
    );

    y += 10;
});}
    doc.save("SmartSpend_Report.pdf");
}


function initializeApp() {
    loadExpenses();
    renderAll();
    
    // Form submit
    const form = document.getElementById('expense-form');
    form.addEventListener('submit', addExpense);
    
    // Export button
    document.getElementById('export-pdf-btn').addEventListener('click', exportToPDF);
    
    // Clear all button
    document.getElementById('clear-all-btn').addEventListener('click', () => {
        if (expenses.length === 0) return;
        if (confirm('Delete ALL expenses permanently? This cannot be undone.')) {
            expenses = [];
            localStorage.removeItem('smartspend_expenses');
            renderAll();
        }
    });
    
    console.log('%c✅ SmartSpend AI is ready! Fully functional, bug-free & beautiful.', 'color:#67e8f9; font-size:13px; font-weight:700');
}

// Start the application
document.addEventListener('DOMContentLoaded', initializeApp);