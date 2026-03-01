document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('dashboard.html')) {
        loadDashboardStats();
    }
});

async function loadDashboardStats() {
    try {
        // Load report summary
        const reportsRes = await fetchAPI('/reports/summary');
        if (reportsRes) {
            animateNumber('totalProducts', reportsRes.totalProducts || 0);
            animateNumber('totalCategories', reportsRes.totalCategories || 0);
            animateNumber('totalSuppliers', reportsRes.totalSuppliers || 0);
            document.getElementById('inventoryValue').textContent = formatCurrency(reportsRes.inventoryValue || 0);
            animateNumber('lowStockCount', reportsRes.lowStockCount || 0);

            // Fetch low stock items to show alerts
            loadLowStockList();
        }

        // Example: load recent movements
        loadRecentMovements();

    } catch (err) {
        console.error('Error loading dashboard stats:', err);
    }
}

async function loadLowStockList() {
    const listEl = document.getElementById('lowStockList');
    if (!listEl) return;

    const data = await fetchAPI('/reports/low-stock');
    if (data && data.length > 0) {
        listEl.innerHTML = data.map(item => `
            <div class="alert alert-danger" style="margin-bottom: 10px; padding: 10px; border-radius: 5px; background: #ffebee; color: #c62828;">
                <strong>${item.name}</strong> (SKU: ${item.sku}) 
                - Current Stock: <span style="font-weight:bold;">${item.current_stock}</span> 
                (Reorder Level: ${item.reorder_level})
            </div>
        `).join('');
    } else {
        listEl.innerHTML = '<p>No low stock alerts 🎉</p>';
    }
}

async function loadRecentMovements() {
    const timelineEl = document.getElementById('movementTimeline');
    if (!timelineEl) return;

    const data = await fetchAPI('/reports/movements?limit=5');
    if (data && data.length > 0) {
        timelineEl.innerHTML = data.map(mov => `
            <div class="timeline-item" style="border-left: 3px solid ${mov.movement_type === 'IN' ? '#4caf50' : '#f44336'}; padding-left: 15px; margin-bottom: 15px;">
                <p style="margin:0; font-weight:bold;">${mov.product_name}</p>
                <p style="margin:0; font-size: 0.9em; color: #666;">
                    ${mov.movement_type} : ${mov.quantity} units 
                    <br><small>${new Date(mov.movement_date).toLocaleString()}</small>
                </p>
                <p style="margin:0; font-size: 0.8em; color: #888;">Note: ${mov.reference_note || '-'}</p>
            </div>
        `).join('');
    } else {
        timelineEl.innerHTML = '<p>No recent movements.</p>';
    }
}

function animateNumber(id, target) {
    const element = document.getElementById(id);
    if (!element) return;

    let current = 0;
    const increment = Math.ceil(target / 20) || 1;

    const interval = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(interval);
        }
        element.textContent = current;
    }, 50);
}
