import {
  validateCUETEmail, apiSendCode, apiVerifyCode,
  apiRegister, apiLogin, apiGoogleAuth, getGoogleClientId
} from '../utils/auth.js';
import { initStorage } from '../utils/storage.js';
import { navigate } from '../utils/router.js';
import { showError, showSuccess } from '../utils/ui.js';

function extractBatch(email) {
  const prefix = email.split('@')[0].toLowerCase();
  const match = prefix.match(/(?:^|[^0-9])(2[0-4])(?:[0-9]|$)/);
  return match ? match[1] : null;
}

export function renderLoginPage() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo" style="background: transparent; box-shadow: none;">
          <img src="/cuet_logo.png" alt="CUET Logo" style="width: 100px; height: auto;">
        </div>
        <h1 class="login-title">CUET Course Helper</h1>
        <p class="login-subtitle">Your centralized academic hub for Chittagong University of Engineering & Technology</p>
        
        <!-- Tab Switcher -->
        <div class="login-tabs">
          <button class="login-tab active" data-tab="signin">Sign In</button>
          <button class="login-tab" data-tab="register">Register</button>
        </div>

        <!-- SIGN IN Panel -->
        <div class="login-panel" id="panel-signin">
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="form-group" style="margin-bottom:0">
              <input type="email" class="form-input" id="login-email" placeholder="u2403119@student.cuet.ac.bd" />
            </div>
            <div class="form-group" style="margin-bottom:0">
              <input type="password" class="form-input" id="login-password" placeholder="Password" />
            </div>
            <button class="btn btn-primary" id="btn-login" style="width:100%">
              <i class="fas fa-sign-in-alt"></i> Sign In
            </button>
          </div>

          <div class="login-divider">or</div>

          <div id="google-btn-container"></div>
        </div>

        <!-- REGISTER Panel -->
        <div class="login-panel" id="panel-register" style="display:none">
          <!-- Step 1: Enter Email -->
          <div class="reg-step" id="reg-step-1">
            <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:12px">Enter your CUET student email to get started</p>
            <div class="form-group" style="margin-bottom:0">
              <input type="email" class="form-input" id="reg-email" placeholder="u2403119@student.cuet.ac.bd" />
            </div>
            <button class="btn btn-primary" id="btn-send-code" style="width:100%;margin-top:12px">
              <i class="fas fa-paper-plane"></i> Send Verification Code
            </button>
          </div>

          <!-- Step 2: Enter Code -->
          <div class="reg-step" id="reg-step-2" style="display:none">
            <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:4px">We sent a 6-digit code to</p>
            <p style="font-size:var(--font-sm);color:var(--accent-primary);margin-bottom:12px;font-weight:600" id="reg-email-display"></p>
            <div class="form-group" style="margin-bottom:0">
              <input type="text" class="form-input" id="reg-code" placeholder="Enter 6-digit code" maxlength="6" style="text-align:center;font-size:var(--font-xl);letter-spacing:8px;font-family:var(--font-mono)" />
            </div>
            <button class="btn btn-primary" id="btn-verify-code" style="width:100%;margin-top:12px">
              <i class="fas fa-check-circle"></i> Verify Code
            </button>
            <button class="btn btn-ghost" id="btn-resend" style="width:100%;margin-top:4px;font-size:var(--font-xs)">
              Didn't receive it? Resend code
            </button>
          </div>

          <!-- Step 3: Set Password -->
          <div class="reg-step" id="reg-step-3" style="display:none">
            <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:12px">Almost there! Set up your account</p>
            <div class="form-group" style="margin-bottom:0">
              <input type="text" class="form-input" id="reg-name" placeholder="Your Full Name" />
            </div>
            <div class="form-group" style="margin-bottom:0;margin-top:10px">
              <input type="password" class="form-input" id="reg-password" placeholder="Create Password (min 6 chars)" />
            </div>
            <div class="form-group" style="margin-bottom:0;margin-top:10px">
              <input type="password" class="form-input" id="reg-confirm" placeholder="Confirm Password" />
            </div>
            <button class="btn btn-primary" id="btn-register" style="width:100%;margin-top:12px">
              <i class="fas fa-user-plus"></i> Create Account
            </button>
          </div>

          <div class="login-divider">or</div>

          <div id="google-btn-container-reg"></div>
        </div>

        <div class="login-footer">
          <i class="fas fa-lock"></i>
          Only <strong>@student.cuet.ac.bd</strong> emails are allowed
        </div>
      </div>
    </div>
  `;

  // ─── Tab switching ───
  const tabs = app.querySelectorAll('.login-tab');
  const signinPanel = app.querySelector('#panel-signin');
  const registerPanel = app.querySelector('#panel-register');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      if (tab.dataset.tab === 'signin') {
        signinPanel.style.display = 'block';
        registerPanel.style.display = 'none';
      } else {
        signinPanel.style.display = 'none';
        registerPanel.style.display = 'block';
      }
    });
  });

  // ─── SIGN IN: Email + Password ───
  app.querySelector('#btn-login').addEventListener('click', async () => {
    const email = app.querySelector('#login-email').value.trim();
    const password = app.querySelector('#login-password').value;
    if (!email || !password) return showError('Please fill in all fields');
    if (!validateCUETEmail(email)) return showError('Only @student.cuet.ac.bd emails are allowed');

    const btn = app.querySelector('#btn-login');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

    try {
      await apiLogin(email, password);
      await initStorage(); // Sync cloud data before showing dashboard
      navigate('/dashboard');
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
    }
  });

  // Enter key for login
  app.querySelector('#login-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') app.querySelector('#btn-login').click();
  });

  // ─── REGISTER Step 1: Send Code ───
  let regEmail = '';
  app.querySelector('#btn-send-code').addEventListener('click', async () => {
    const email = app.querySelector('#reg-email').value.trim();
    if (!email) return showError('Please enter your email');
    if (!validateCUETEmail(email)) return showError('Only @student.cuet.ac.bd emails are allowed');

    const btn = app.querySelector('#btn-send-code');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    try {
      await apiSendCode(email);
      regEmail = email;
      app.querySelector('#reg-email-display').textContent = email;
      app.querySelector('#reg-step-1').style.display = 'none';
      app.querySelector('#reg-step-2').style.display = 'block';
      showSuccess('Verification code sent! Check your email.');
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Verification Code';
    }
  });

  // ─── REGISTER Step 2: Verify Code ───
  app.querySelector('#btn-verify-code').addEventListener('click', async () => {
    const code = app.querySelector('#reg-code').value.trim();
    if (!code || code.length !== 6) return showError('Please enter the 6-digit code');

    const btn = app.querySelector('#btn-verify-code');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';

    try {
      await apiVerifyCode(regEmail, code);
      app.querySelector('#reg-step-2').style.display = 'none';
      app.querySelector('#reg-step-3').style.display = 'block';
      showSuccess('Email verified! Now set your password.');
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-check-circle"></i> Verify Code';
    }
  });

  // Resend code
  app.querySelector('#btn-resend').addEventListener('click', async () => {
    if (!regEmail) return;
    try {
      await apiSendCode(regEmail);
      showSuccess('New code sent!');
    } catch (err) {
      showError(err.message);
    }
  });

  // ─── REGISTER Step 3: Set Password ───
  app.querySelector('#btn-register').addEventListener('click', async () => {
    const name = app.querySelector('#reg-name').value.trim();
    const password = app.querySelector('#reg-password').value;
    const confirm = app.querySelector('#reg-confirm').value;

    if (!name || !password || !confirm) return showError('Please fill in all fields');
    if (password.length < 6) return showError('Password must be at least 6 characters');
    if (password !== confirm) return showError('Passwords do not match');

    const btn = app.querySelector('#btn-register');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';

    try {
      await apiRegister(regEmail, name, password);
      showSuccess('Account created successfully!');
      await initStorage(); // Sync cloud data
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    }
  });

  // ─── Google Sign-In ───
  initGoogleSignIn();
}

// ─── Google Identity Services ───
function initGoogleSignIn() {
  const clientId = getGoogleClientId();

  // Load Google Identity Services script
  if (!document.getElementById('gsi-script')) {
    const script = document.createElement('script');
    script.id = 'gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => renderGoogleButtons(clientId);
    document.head.appendChild(script);
  } else if (window.google) {
    renderGoogleButtons(clientId);
  }
}

function renderGoogleButtons(clientId) {
  if (!window.google) return;

  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: handleGoogleResponse,
    allowed_parent_origin: window.location.origin,
  });

  // Render in signin panel
  const signinContainer = document.getElementById('google-btn-container');
  if (signinContainer) {
    window.google.accounts.id.renderButton(signinContainer, {
      theme: 'filled_black',
      size: 'large',
      width: '100%',
      text: 'signin_with',
      shape: 'pill',
    });
  }

  // Render in register panel
  const regContainer = document.getElementById('google-btn-container-reg');
  if (regContainer) {
    window.google.accounts.id.renderButton(regContainer, {
      theme: 'filled_black',
      size: 'large',
      width: '100%',
      text: 'signup_with',
      shape: 'pill',
    });
  }
}

async function handleGoogleResponse(response) {
  try {
    await apiGoogleAuth(response.credential);
    showSuccess('Signed in with Google!');
    await initStorage(); // Sync cloud data
    setTimeout(() => navigate('/dashboard'), 500);
  } catch (err) {
    showError(err.message);
  }
}
