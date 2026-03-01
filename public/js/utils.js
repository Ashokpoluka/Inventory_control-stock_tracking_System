const API_BASE = 'http://localhost:3000/api';

// Reusable function for API calls
async function fetchAPI(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
    };

    // Merge options
    const finalOptions = { ...defaultOptions, ...options };

    // If there's a body, stringify it
    if (finalOptions.body && typeof finalOptions.body === 'object') {
        finalOptions.body = JSON.stringify(finalOptions.body);
    }

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, finalOptions);
        
        // Handle unauthorized or forbidden
        if (response.status === 401 || response.status === 403) {
            alert('Session expired or unauthorized. Please login again.');
            window.location.href = '/index.html';
            return { success: false, message: 'Unauthorized' };
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error(`API Error on ${endpoint}:`, error);
        return { success: false, message: 'Server error occurred.' };
    }
}

// Utility to format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
    }).format(amount);
}

// Utility to easily show/hide modals
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'flex';
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'none';
}

// Ensure modals close when clicking outside
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});
