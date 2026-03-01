document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorElement = document.getElementById('loginError');

            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    // Redirect to dashboard
                    window.location.href = '/dashboard.html';
                } else {
                    errorElement.textContent = data.message || 'Login failed';
                    errorElement.style.display = 'block';
                }
            } catch (err) {
                console.error(err);
                errorElement.textContent = 'Network error. Please try again.';
                errorElement.style.display = 'block';
            }
        });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/index.html';
            } catch (err) {
                console.error('Logout error', err);
            }
        });
    }

    // Check auth status on protected pages
    if (window.location.pathname.includes('dashboard.html')) {
        checkAuth();
    }
});

async function checkAuth() {
    try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
            window.location.href = '/index.html';
            return;
        }
        const data = await response.json();
        // Update UI with user info
        const userDisplay = document.getElementById('currentUser');
        if (userDisplay && data.user) {
            userDisplay.textContent = `${data.user.full_name} (${data.user.role})`;

            // Apply role basely UI hiding (e.g. only Admin/Manager can add products)
            if (data.user.role === 'staff') {
                const adminElements = document.querySelectorAll('.admin-only');
                adminElements.forEach(el => el.style.display = 'none');
            }
        }
    } catch (err) {
        window.location.href = '/index.html';
    }
}
