// ============================================
// Access Restricted Page
// ============================================

import { navigate } from '../utils/router.js';

export function renderRestrictedPage() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="restricted-page">
      <div class="restricted-card">
        <div class="restricted-icon">
          <i class="fas fa-shield-alt"></i>
        </div>
        <h2 style="margin-bottom:8px;color:var(--danger)">Access Restricted</h2>
        <p style="margin-bottom:24px;color:var(--text-tertiary);line-height:1.7">
          This platform is exclusively available for students of <strong style="color:var(--text-primary)">Chittagong University of Engineering & Technology</strong>. 
          Only email addresses ending with <code style="background:var(--bg-tertiary);padding:2px 8px;border-radius:4px;color:var(--accent-primary);font-family:var(--font-mono);font-size:var(--font-xs)">@student.cuet.ac.bd</code> are allowed.
        </p>
        <div style="display:flex;flex-direction:column;gap:12px;align-items:center">
          <button class="btn btn-primary" id="try-again" style="width:100%">
            <i class="fas fa-redo"></i>
            Try with Different Account
          </button>
          <p style="font-size:var(--font-xs);color:var(--text-tertiary)">
            If you believe this is an error, contact administration
          </p>
        </div>
      </div>
    </div>
  `;

  app.querySelector('#try-again').addEventListener('click', () => {
    navigate('/login');
  });
}
