import { apiResetPassword, getUser } from '../utils/auth.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/ui.js';

export function renderSetPassword() {
    const user = getUser();
    if (!user) {
        navigate('/login');
        return;
    }

    const app = document.getElementById('app');

    app.innerHTML = `
        <div class="login-page">
            <div class="login-card">
                <div class="login-logo" style="background: transparent; box-shadow: none;">
                    <img src="/cuet_logo.png" alt="CUET Logo" style="width: 80px; height: auto; margin-bottom: 1rem; border-radius: 12px;" onerror="this.src='/vite.svg'" />
                </div>
                <h1 class="login-title">Welcome!</h1>
                <p class="login-subtitle" style="margin-bottom: var(--space-lg);">
                    Set a permanent password for future logins.
                </p>

                <form id="set-password-form">
                    <div class="form-group">
                        <label class="form-label" for="sp-password">New Password</label>
                        <div style="position: relative;">
                            <input type="password" id="sp-password" class="form-input" placeholder="Min. 6 characters" required minlength="6" style="padding-right: 40px;" />
                            <button type="button" class="btn btn-ghost btn-icon window-toggle-btn toggle-password" data-target="sp-password" tabindex="-1" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); padding: 4px; min-width: auto; height: auto;">
                              <i class="far fa-eye"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label" for="sp-confirm">Confirm Password</label>
                        <div style="position: relative;">
                            <input type="password" id="sp-confirm" class="form-input" placeholder="Match new password" required minlength="6" style="padding-right: 40px;" />
                            <button type="button" class="btn btn-ghost btn-icon window-toggle-btn toggle-password" data-target="sp-confirm" tabindex="-1" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); padding: 4px; min-width: auto; height: auto;">
                              <i class="far fa-eye"></i>
                            </button>
                        </div>
                    </div>

                    <button type="submit" id="sp-btn" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: var(--space-md); font-size: var(--font-base); padding: 12px;">
                        <i class="fas fa-lock"></i> Set Password & Continue
                    </button>
                    
                    <button type="button" id="sp-skip-btn" class="btn btn-ghost" style="width: 100%; justify-content: center; margin-top: var(--space-sm);">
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
                navigate('/dashboard');
            } else {
                throw new Error(res.error || 'Failed to set password');
            }
        } catch (error) {
            console.error('Password set error:', error);
            showToast(error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-lock"></i> Set Password & Continue';
        }
    });

    // Enter key support
    pwdInput.addEventListener('keydown', e => { if (e.key === 'Enter') confirmInput.focus(); });
    confirmInput.addEventListener('keydown', e => { if (e.key === 'Enter') form.dispatchEvent(new Event('submit')); });
}
