document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productsTableBody')) {
        loadProducts();

        const addProductForm = document.getElementById('addProductForm');
        if (addProductForm) {
            addProductForm.addEventListener('submit', handleAddProduct);
        }
    }
});

async function loadProducts() {
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Loading...</td></tr>';

    const products = await fetchAPI('/products');

    if (products && Array.isArray(products)) {
        if (products.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No products found.</td></tr>';
            return;
        }

        tbody.innerHTML = products.map(p => {
            let stockClass = 'stock-healthy';
            if (p.current_stock <= p.reorder_level) stockClass = 'stock-critical';
            else if (p.current_stock <= p.reorder_level * 1.5) stockClass = 'stock-warning';

            return `
                <tr>
                    <td>${p.sku}</td>
                    <td>${p.name}</td>
                    <td>${p.category_name || '-'}</td>
                    <td>${formatCurrency(p.selling_price)}</td>
                    <td>
                        <span class="stock-badge ${stockClass}">
                            ${p.current_stock}
                        </span>
                    </td>
                    <td>${p.reorder_level}</td>
                    <td>
                        <button class="btn btn-primary" onclick="openStockModal(${p.id}, '${p.name}')">Stock In/Out</button>
                    </td>
                </tr>
            `;
        }).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Failed to load products.</td></tr>';
    }
}

async function handleAddProduct(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const productData = Object.fromEntries(formData.entries());

    // Ensure numeric fields are numbers
    productData.category_id = parseInt(productData.category_id);
    productData.supplier_id = parseInt(productData.supplier_id);
    productData.cost_price = parseFloat(productData.cost_price);
    productData.selling_price = parseFloat(productData.selling_price);
    productData.reorder_level = parseInt(productData.reorder_level);

    const res = await fetchAPI('/products', {
        method: 'POST',
        body: productData
    });

    if (res.id) {
        alert('Product added successfully!');
        hideModal('addProductModal');
        loadProducts();
        e.target.reset();
    } else {
        alert('Failed to add product: ' + (res.message || ''));
    }
}

function openStockModal(productId, productName) {
    document.getElementById('stockProductId').value = productId;
    document.getElementById('stockProductName').textContent = productName;
    showModal('stockMovementModal');
}

async function handleStockMovement(e) {
    e.preventDefault();
    const product_id = document.getElementById('stockProductId').value;
    const movement_type = document.getElementById('stockMovementType').value;
    const quantity = parseInt(document.getElementById('stockQuantity').value);
    const note = document.getElementById('stockNote').value;

    const res = await fetchAPI('/stock/move', {
        method: 'POST',
        body: { product_id, movement_type, quantity, note }
    });

    if (res.success) {
        alert('Stock updated successfully!');
        hideModal('stockMovementModal');
        loadProducts();
        e.target.reset();

        // Refresh dashboard stats if function exists
        if (typeof loadDashboardStats === 'function') {
            loadDashboardStats();
        }
    } else {
        alert('Failed to update stock: ' + (res.message || ''));
    }
}

// Attach event listener for stock movement form
document.addEventListener('DOMContentLoaded', () => {
    const stockForm = document.getElementById('stockMovementForm');
    if (stockForm) {
        stockForm.addEventListener('submit', handleStockMovement);
    }
});
