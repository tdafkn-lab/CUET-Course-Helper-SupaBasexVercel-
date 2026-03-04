import { apiSendPasswordReset, isAuthenticated } from '../utils/auth.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/ui.js';

export function renderForgotPassword() {
    if (isAuthenticated()) {
        navigate('/dashboard');
        return;
    }

    const app = document.getElementById('app');

    app.innerHTML = `
        <div class="login-page">
            <div class="login-container">
                <div class="login-logo">
                    <img src="/logo.webp" alt="CUET Course Helper Logo" style="width: 64px; height: 64px; margin-bottom: 1rem; border-radius: 12px;" onerror="this.src='/vite.svg'" />
                    <h1 style="color: var(--text-primary); margin-bottom: 0.5rem; font-size: 1.5rem;">Reset Password</h1>
                    <p style="color: var(--text-tertiary); font-size: 0.9rem;">Enter your CUET email to receive a reset link.</p>
                </div>

                <form id="forgot-password-form" class="login-form">
                    <div class="form-group">
                        <label for="fp-email">Email Address</label>
                        <div class="input-icon-wrapper">
                            <i class="fas fa-envelope input-icon"></i>
                            <input type="email" id="fp-email" class="form-input" placeholder="uxxxxxxx@student.cuet.ac.bd" required />
                        </div>
                    </div>

                    <button type="submit" id="fp-btn" class="btn btn-primary" style="width: 100%; justify-content: center; margin-top: 1rem; font-size: 1rem; padding: 12px;">
                        Send Reset Link
                    </button>
                    
                    <button type="button" id="back-to-login-btn" class="btn btn-ghost" style="width: 100%; justify-content: center; margin-top: 0.5rem;">
                        Back to Login
                    </button>
                </form>
            </div>
        </div>
    `;

    const form = document.getElementById('forgot-password-form');
    const emailInput = document.getElementById('fp-email');
    const submitBtn = document.getElementById('fp-btn');
    const backBtn = document.getElementById('back-to-login-btn');

    backBtn.addEventListener('click', () => navigate('/login'));

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = emailInput.value.trim();
        if (!email) return;

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

        try {
            const res = await apiSendPasswordReset(email);
            if (res.success) {
                app.innerHTML = `
                    <div class="login-page">
                        <div class="login-container" style="text-align: center;">
                            <i class="fas fa-envelope-open-text" style="font-size: 3rem; color: var(--accent-primary); margin-bottom: 1rem;"></i>
                            <h2 style="margin-bottom: 1rem; color: var(--text-primary);">Check your inbox</h2>
                            <p style="color: var(--text-secondary); margin-bottom: 1.5rem; line-height: 1.5;">
                                We've sent a password reset link to <strong>${email}</strong>.<br>
                                Please click the link in the email to set a new password.
                            </p>
                            <button id="return-login-btn" class="btn btn-secondary" style="margin: 0 auto;">Return to Login</button>
                        </div>
                    </div>
                `;
                document.getElementById('return-login-btn').addEventListener('click', () => navigate('/login'));
            } else {
                throw new Error(res.error || 'Failed to send reset email');
            }
        } catch (error) {
            console.error('Password reset request error:', error);
            showToast(error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Send Reset Link';
        }
    });
}
