import { apiResetPassword, logout } from '../utils/auth.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/ui.js';

export function renderResetPassword() {
    const app = document.getElementById('app');

    app.innerHTML = `
        <div class="login-page">
            <div class="login-container">
                <div class="login-logo">
                    <img src="/logo.webp" alt="CUET Course Helper Logo" style="width: 64px; height: 64px; margin-bottom: 1rem; border-radius: 12px;" onerror="this.src='/vite.svg'" />
                    <h1 style="color: var(--text-primary); margin-bottom: 0.5rem; font-size: 1.5rem;">Set New Password</h1>
                    <p style="color: var(--text-tertiary); font-size: 0.9rem;">Please enter your new password below.</p>
                </div>

                <form id="reset-password-form" class="login-form">
                    <div class="form-group">
                        <label for="rp-password">New Password</label>
                        <div class="input-icon-wrapper">
                            <i class="fas fa-lock input-icon"></i>
                            <input type="password" id="rp-password" class="form-input" placeholder="Min. 6 characters" required minlength="6" />
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="rp-confirm">Confirm Password</label>
                        <div class="input-icon-wrapper">
                            <i class="fas fa-check-double input-icon"></i>
                            <input type="password" id="rp-confirm" class="form-input" placeholder="Match new password" required minlength="6" />
                        </div>
                    </div>

                    <button type="submit" id="rp-btn" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 1rem; font-size: 1rem; padding: 12px;">
                        Update Password
                    </button>
                    
                    <button type="button" id="rp-cancel-btn" class="btn btn-ghost" style="width: 100%; justify-content: center; margin-top: 0.5rem;">
                        Cancel
                    </button>
                </form>
            </div>
        </div>
    `;

    const form = document.getElementById('reset-password-form');
    const pwdInput = document.getElementById('rp-password');
    const confirmInput = document.getElementById('rp-confirm');
    const submitBtn = document.getElementById('rp-btn');
    const cancelBtn = document.getElementById('rp-cancel-btn');

    cancelBtn.addEventListener('click', async () => {
        await logout();
        navigate('/login');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const password = pwdInput.value;
        const confirm = confirmInput.value;

        if (password !== confirm) {
            showToast('Passwords do not match', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';

        try {
            const res = await apiResetPassword(password);
            if (res.success) {
                showToast('Password updated successfully! Please log in.', 'success');
                // Force sign out so they have to use the new password
                await logout();
                navigate('/login');
            } else {
                throw new Error(res.error || 'Failed to update password');
            }
        } catch (error) {
            console.error('Password update error:', error);
            showToast(error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Update Password';
        }
    });
}
