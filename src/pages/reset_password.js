import { apiResetPassword, logout } from '../utils/auth.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/ui.js';

export function renderResetPassword() {
    const app = document.getElementById('app');

    app.innerHTML = `
        <div class="login-page">
            <div class="login-card">
                <div class="login-logo" style="background: transparent; box-shadow: none;">
                    <img src="/cuet_logo.png" alt="CUET Course Helper Logo" style="width: 100px; height: auto;" onerror="this.src='/vite.svg'" />
                </div>
                <h1 class="login-title">Set New Password</h1>
                <p class="login-subtitle">Please enter your new password below.</p>

                <form id="reset-password-form" class="login-form">
                    <div class="form-group">
                        <label for="rp-password">New Password</label>
                        <div class="input-icon-wrapper" style="position: relative;">
                            <i class="fas fa-lock input-icon"></i>
                            <input type="password" id="rp-password" class="form-input" placeholder="Min. 6 characters" required minlength="6" style="padding-right: 40px;" />
                            <button type="button" class="btn btn-ghost btn-icon window-toggle-btn toggle-password" data-target="rp-password" tabindex="-1" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); padding: 4px; min-width: auto; height: auto;">
                              <i class="far fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="rp-confirm">Confirm Password</label>
                        <div class="input-icon-wrapper" style="position: relative;">
                            <i class="fas fa-check-double input-icon"></i>
                            <input type="password" id="rp-confirm" class="form-input" placeholder="Match new password" required minlength="6" style="padding-right: 40px;" />
                            <button type="button" class="btn btn-ghost btn-icon window-toggle-btn toggle-password" data-target="rp-confirm" tabindex="-1" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); padding: 4px; min-width: auto; height: auto;">
                              <i class="far fa-eye"></i>
                            </button>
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

    // ─── Password Toggle Logic ───
    app.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            const input = document.getElementById(targetId);
            const icon = btn.querySelector('i');
            if (input) {
                const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
                input.setAttribute('type', type);
                icon.className = type === 'password' ? 'far fa-eye' : 'far fa-eye-slash';
            }
        });
    });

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
