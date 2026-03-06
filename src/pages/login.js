import {
  validateCUETEmail, apiSendCode, apiVerifyCode,
  apiRegister, apiLogin
} from '../utils/auth.js';
import { supabase } from '../utils/supabase.js';
import { initStorage } from '../utils/storage.js';
import { navigate } from '../utils/router.js';
import { showError, showSuccess } from '../utils/ui.js';

export function renderLoginPage() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo" style="background: transparent; box-shadow: none;">
          <img src="/cuet_logo.png" alt="CUET Logo" style="width: 100px; height: auto;" onerror="this.src='/vite.svg'">
        </div>
        <h1 class="login-title">CUET Course Helper</h1>
        <p class="login-subtitle">Your centralized academic hub for Chittagong University of Engineering & Technology</p>
        
        <!-- Tab Switcher -->
        <div class="login-tabs" id="auth-tabs">
          <button class="login-tab active" data-tab="signin">Sign In</button>
          <button class="login-tab" data-tab="register">Register</button>
        </div>

        <!-- AUTH PANELS -->
        <div id="auth-panels">
          <!-- Sign In: Email + Password (primary) -->
          <div class="login-panel" id="step-input">
            <div id="signin-fields">
              <div class="form-group">
                <input type="email" class="form-input" id="login-email" placeholder="u2403119@student.cuet.ac.bd" />
              </div>
              <div class="form-group" id="password-field" style="position: relative;">
                <input type="password" class="form-input" id="login-password" placeholder="Password" style="padding-right: 40px;" />
                <button type="button" class="btn btn-ghost btn-icon window-toggle-btn" id="toggle-password" tabindex="-1" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: var(--text-tertiary); padding: 4px; min-width: auto; height: auto;">
                  <i class="far fa-eye" id="toggle-password-icon"></i>
                </button>
              </div>
              <button class="btn btn-primary" id="btn-password-login" style="width:100%">
                <i class="fas fa-sign-in-alt"></i> Sign In
              </button>
              <div style="text-align:center; margin-top:8px">
                <button class="btn btn-ghost" id="btn-use-otp" style="font-size:var(--font-xs); color:var(--text-tertiary)">
                  <i class="fas fa-envelope"></i> Use OTP instead
                </button>
              </div>
              <div id="otp-signin-fields" style="display:none">
                <button class="btn btn-secondary" id="btn-send-otp" style="width:100%; margin-top:8px">
                  <i class="fas fa-paper-plane"></i> Send OTP Code
                </button>
                <div style="text-align:center; margin-top:8px">
                  <button class="btn btn-ghost" id="btn-use-password" style="font-size:var(--font-xs); color:var(--text-tertiary)">
                    <i class="fas fa-key"></i> Use password instead
                  </button>
                </div>
              </div>
            </div>
            
            <div id="register-fields" style="display:none">
              <div class="form-group">
                <input type="text" class="form-input" id="reg-name" placeholder="Full Name (e.g. Asif Mahmud)" />
              </div>
              <div class="form-group" style="margin-top:10px">
                <input type="email" class="form-input" id="reg-email" placeholder="u2403119@student.cuet.ac.bd" />
              </div>
              <button class="btn btn-primary" id="btn-continue" style="width:100%">
                <i class="fas fa-paper-plane"></i> Send Verification Code
              </button>
            </div>

            <div class="login-divider">or</div>

            <button class="btn btn-secondary google-btn" id="btn-google-login" style="width: 100%; justify-content: center; background: white; color: black; border: 1px solid #ddd;">
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style="width: 18px; margin-right: 8px;">
              Continue with Google
            </button>

            <div style="text-align:center; margin-top:10px">
              <button class="btn btn-ghost" id="btn-forgot-password" style="font-size:var(--font-xs); color:var(--text-tertiary)">
                Forgot password?
              </button>
            </div>
          </div>

          <!-- Step 2: OTP Verification -->
          <div class="login-panel" id="step-otp" style="display:none">
            <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:4px">We sent a 6-digit code to</p>
            <p style="font-size:var(--font-sm);color:var(--accent-primary);margin-bottom:12px;font-weight:600" id="otp-email-display"></p>
            
            <div class="form-group" style="margin-bottom:0">
              <input type="text" class="form-input" id="otp-code" placeholder="000000" maxlength="6" style="text-align:center;font-size:var(--font-xl);letter-spacing:8px;font-family:var(--font-mono)" />
            </div>
            
            <button class="btn btn-primary" id="btn-verify" style="width:100%;margin-top:12px">
              <i class="fas fa-check-circle"></i> Verify & Continue
            </button>
            
            <div style="display:flex; gap:8px; margin-top:8px">
              <button class="btn btn-ghost" id="btn-back" style="flex:1; font-size:var(--font-xs)">
                <i class="fas fa-arrow-left"></i> Back
              </button>
              <button class="btn btn-ghost" id="btn-resend" style="flex:2; font-size:var(--font-xs)">
                Didn't receive it? Resend
              </button>
            </div>
          </div>
        </div>

        <div class="login-footer">
          <i class="fas fa-lock"></i>
          Only <strong>@student.cuet.ac.bd</strong> emails are allowed
        </div>
      </div>
    </div>
  `;

  let currentTab = 'signin';
  let emailInFlight = '';
  let nameInFlight = '';
  let isRegistering = false;

  const tabsContainer = app.querySelector('#auth-tabs');
  const tabs = app.querySelectorAll('.login-tab');
  const signinFields = app.querySelector('#signin-fields');
  const registerFields = app.querySelector('#register-fields');
  const stepInput = app.querySelector('#step-input');
  const stepOtp = app.querySelector('#step-otp');

  const emailInput = app.querySelector('#login-email');
  const passwordInput = app.querySelector('#login-password');
  const regEmailInput = app.querySelector('#reg-email');
  const regNameInput = app.querySelector('#reg-name');
  const otpInput = app.querySelector('#otp-code');
  const otpDisplay = app.querySelector('#otp-email-display');

  const passwordField = app.querySelector('#password-field');
  const otpSigninFields = app.querySelector('#otp-signin-fields');

  // ─── Password Toggle Logic ───
  const togglePasswordBtn = app.querySelector('#toggle-password');
  const togglePasswordIcon = app.querySelector('#toggle-password-icon');
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
      passwordInput.setAttribute('type', type);
      togglePasswordIcon.className = type === 'password' ? 'far fa-eye' : 'far fa-eye-slash';
    });
  }

  // ─── Tab switching ───
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTab = tab.dataset.tab;

      if (currentTab === 'signin') {
        signinFields.style.display = 'block';
        registerFields.style.display = 'none';
      } else {
        signinFields.style.display = 'none';
        registerFields.style.display = 'block';
      }
    });
  });

  // ─── Toggle OTP / Password mode for Sign In ───
  app.querySelector('#btn-use-otp').addEventListener('click', () => {
    passwordField.style.display = 'none';
    app.querySelector('#btn-password-login').style.display = 'none';
    app.querySelector('#btn-use-otp').style.display = 'none';
    otpSigninFields.style.display = 'block';
  });

  app.querySelector('#btn-use-password').addEventListener('click', () => {
    passwordField.style.display = 'block';
    app.querySelector('#btn-password-login').style.display = 'flex';
    app.querySelector('#btn-use-otp').style.display = 'inline-flex';
    otpSigninFields.style.display = 'none';
  });

  // ─── Email + Password Login ───
  app.querySelector('#btn-password-login').addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email) return showError('Please enter your email');
    if (!validateCUETEmail(email)) return showError('Only @student.cuet.ac.bd emails are allowed');
    if (!password) return showError('Please enter your password');

    const btn = app.querySelector('#btn-password-login');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

    try {
      await apiLogin(email, password);
      showSuccess('Login successful!');
      await initStorage();
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
  });

  // ─── Send OTP for Sign In ───
  app.querySelector('#btn-send-otp').addEventListener('click', async () => {
    const email = emailInput.value.trim();

    if (!email) return showError('Please enter your email');
    if (!validateCUETEmail(email)) return showError('Only @student.cuet.ac.bd emails are allowed');

    const btn = app.querySelector('#btn-send-otp');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending code...';

    try {
      await apiSendCode(email);
      emailInFlight = email;
      isRegistering = false;
      otpDisplay.textContent = email;

      stepInput.style.display = 'none';
      tabsContainer.style.display = 'none';
      stepOtp.style.display = 'block';

      showSuccess('Verification code sent! Check your email.');
    } catch (err) {
      showError(err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send OTP Code';
    }
  });

  // ─── Continue Button (Register: send OTP) ───
  app.querySelector('#btn-continue').addEventListener('click', async () => {
    const email = regEmailInput.value.trim();
    const name = regNameInput.value.trim();

    if (!name) return showError('Please enter your full name');
    if (!email) return showError('Please enter your email');
    if (!validateCUETEmail(email)) return showError('Only @student.cuet.ac.bd emails are allowed');

    const btn = app.querySelector('#btn-continue');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending code...';

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase(),
        options: {
          shouldCreateUser: true,
          data: { full_name: name, name: name }
        }
      });
      if (error) throw error;

      emailInFlight = email;
      nameInFlight = name;
      isRegistering = true;
      otpDisplay.textContent = email;

      stepInput.style.display = 'none';
      tabsContainer.style.display = 'none';
      stepOtp.style.display = 'block';

      showSuccess('Verification code sent! Check your email.');
    } catch (err) {
      showError(err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Verification Code';
    }
  });

  // ─── Verify Button (Step 2) ───
  app.querySelector('#btn-verify').addEventListener('click', async () => {
    const code = otpInput.value.trim();
    if (!code || code.length !== 6) return showError('Please enter the 6-digit code');

    const btn = app.querySelector('#btn-verify');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';

    try {
      await apiVerifyCode(emailInFlight, code);
      await initStorage();

      if (isRegistering) {
        // New user → set password
        showSuccess('Verified! Now set your password.');
        setTimeout(() => navigate('/set-password'), 500);
      } else {
        // Existing user via OTP → dashboard
        showSuccess('Login successful!');
        setTimeout(() => navigate('/dashboard'), 500);
      }
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-check-circle"></i> Verify & Continue';
    }
  });

  // ─── Back Button ───
  app.querySelector('#btn-back').addEventListener('click', () => {
    stepOtp.style.display = 'none';
    stepInput.style.display = 'block';
    tabsContainer.style.display = 'flex';
  });

  // ─── Resend Code ───
  app.querySelector('#btn-resend').addEventListener('click', async () => {
    try {
      await apiSendCode(emailInFlight);
      showSuccess('New code sent!');
    } catch (err) {
      showError(err.message);
    }
  });

  // ─── Forgot Password ───
  app.querySelector('#btn-forgot-password').addEventListener('click', () => {
    navigate('/forgot-password');
  });

  // ─── Google Sign-In ───
  const handleGoogleLogin = async () => {
    console.log('Initiating Google Login via Supabase Auth');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + '/dashboard',
        queryParams: {
          hd: 'student.cuet.ac.bd'
        }
      }
    });

    if (error) {
      console.error('Google Auth Error:', error);
      showError('Google sign-in failed');
    }
  };

  app.querySelector('#btn-google-login').addEventListener('click', handleGoogleLogin);

  // Enter key support
  emailInput.addEventListener('keydown', e => { if (e.key === 'Enter') app.querySelector('#btn-password-login').click(); });
  passwordInput.addEventListener('keydown', e => { if (e.key === 'Enter') app.querySelector('#btn-password-login').click(); });
  [regEmailInput, regNameInput].forEach(el => {
    el.addEventListener('keydown', e => { if (e.key === 'Enter') app.querySelector('#btn-continue').click(); });
  });
  otpInput.addEventListener('keydown', e => { if (e.key === 'Enter') app.querySelector('#btn-verify').click(); });
}
