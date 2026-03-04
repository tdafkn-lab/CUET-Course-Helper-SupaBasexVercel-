import { apiResetPassword, getUser } from '../utils/auth.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/ui.js';

export function renderSetPassword() {
    const user = getUser();
    if (!user) {
        // If they somehow got here without a session, boot them to login
        navigate('/login');
        return;
    }

    const app = document.getElementById('app');

    app.innerHTML = `
        <div class="login-page">
            <div class="login-container">
                <div class="login-logo">
                    <img src="/logo.webp" alt="CUET Course Helper Logo" style="width: 64px; height: 64px; margin-bottom: 1rem; border-radius: 12px;" onerror="this.src='/vite.svg'" />
                    <h1 style="color: var(--text-primary); margin-bottom: 0.5rem; font-size: 1.5rem;">Welcome!</h1>
                    <p style="color: var(--text-tertiary); font-size: 0.9rem; line-height: 1.4;">
                        You have successfully authenticated via Magic Link.<br>
                        Please set a permanent password for future logins.
                    </p>
                </div>

                <form id="set-password-form" class="login-form">
                    <div class="form-group">
                        <label for="sp-password">New Password</label>
                        <div class="input-icon-wrapper">
                            <i class="fas fa-lock input-icon"></i>
                            <input type="password" id="sp-password" class="form-input" placeholder="Min. 6 characters" required minlength="6" />
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="sp-confirm">Confirm Password</label>
                        <div class="input-icon-wrapper">
                            <i class="fas fa-check-double input-icon"></i>
                            <input type="password" id="sp-confirm" class="form-input" placeholder="Match new password" required minlength="6" />
                        </div>
                    </div>

                    <button type="submit" id="sp-btn" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 1rem; font-size: 1rem; padding: 12px;">
                        Set Password & Continue
                    </button>
                    
                    <button type="button" id="sp-skip-btn" class="btn btn-ghost" style="width: 100%; justify-content: center; margin-top: 0.5rem;">
                        Skip for now (Go to Dashboard)
                    </button>
                </form>
            </div>
        </div>
    `;

    const form = document.getElementById('set-password-form');
    const pwdInput = document.getElementById('sp-password');
    const confirmInput = document.getElementById('sp-confirm');
    const submitBtn = document.getElementById('sp-btn');
    const skipBtn = document.getElementById('sp-skip-btn');

    skipBtn.addEventListener('click', () => {
        navigate('/dashboard');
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
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Setting...';

        try {
            const res = await apiResetPassword(password);
            if (res.success) {
                showToast('Password set successfully!', 'success');
                // The session is already active, so just navigate them to dashboard
                navigate('/dashboard');
            } else {
                throw new Error(res.error || 'Failed to set password');
            }
        } catch (error) {
            console.error('Password set error:', error);
            showToast(error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Set Password & Continue';
        }
    });
}
