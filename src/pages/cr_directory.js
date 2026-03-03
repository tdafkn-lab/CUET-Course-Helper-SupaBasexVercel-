import { apiGetStudentCRs } from '../utils/api.js';

export async function renderCRDirectory(container) {
    container.innerHTML = `
    <div class="page-header animate-fade-in-up">
      <h1 class="page-title">CR Contacts Directory</h1>
      <p class="page-subtitle">Your Class Representatives for your department and batch</p>
    </div>

    <div id="cr-grid" class="widget-grid animate-fade-in-up">
      <div style="grid-column: 1 / -1; padding: 48px; text-align: center; color: var(--text-tertiary);">
        <i class="fas fa-spinner fa-spin fa-2x"></i>
        <div style="margin-top: 16px;">Loading directory...</div>
      </div>
    </div>
  `;

    const gridEl = container.querySelector('#cr-grid');

    try {
        const res = await apiGetStudentCRs();
        if (!res.success) throw new Error('Failed to load CR contacts');

        const crs = res.cr_contacts || [];

        // Convert dept code to name simply
        const deptNames = {
            '01': 'Civil Engineering', '02': 'EEE', '03': 'Mechanical Engineering', '04': 'CSE',
            '05': 'URP', '06': 'Architecture', '07': 'PME', '08': 'ETE',
            '09': 'MIE', '10': 'WRE', '11': 'Biomedical Eng', '12': 'MME'
        };
        const userDept = deptNames[res.department] || res.department;
        const userBatch = res.batch;

        container.querySelector('.page-subtitle').innerHTML = `Your Class Representatives for <strong>${userDept} '${userBatch}</strong>`;

        if (crs.length === 0) {
            gridEl.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 48px; text-align: center; border: 2px dashed var(--border-subtle); border-radius: var(--radius-lg); background: var(--bg-primary);">
          <i class="fas fa-user-friends fa-3x" style="color: var(--text-tertiary); margin-bottom: 16px;"></i>
          <h3 style="color: var(--text-primary); margin-bottom: 8px;">No CRs Found</h3>
          <p style="color: var(--text-secondary);">There are currently no Class Representatives added for your batch. Only Admin can add them.</p>
        </div>
      `;
            return;
        }

        gridEl.innerHTML = crs.map(c => `
      <div class="widget animate-fade-in-up" style="display: flex; flex-direction: column; justify-content: space-between; gap: 16px;">
        <div style="display: flex; align-items: flex-start; gap: 16px;">
          <div style="width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary)); display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 20px; flex-shrink: 0;">
            ${c.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 style="margin-bottom: 4px; font-size: 16px; color: var(--text-primary);">${c.name}</h3>
            <div style="font-size: 13px; font-weight: 500; color: var(--accent-primary); display: inline-block; padding: 2px 8px; background: color-mix(in srgb, var(--accent-primary) 15%, transparent); border-radius: 12px; margin-bottom: 8px;">
              ${c.position}
            </div>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 12px; font-size: 14px; padding-top: 16px; border-top: 1px solid var(--border-subtle);">
          <a href="tel:${c.phone_number}" class="btn btn-ghost" style="justify-content: flex-start; padding: 8px; height: auto;">
            <i class="fas fa-phone-alt" style="color: var(--success); width: 24px;"></i> 
            <span style="font-family: var(--font-mono);">${c.phone_number}</span>
          </a>
          
          ${c.email ? `
          <a href="mailto:${c.email}" class="btn btn-ghost" style="justify-content: flex-start; padding: 8px; height: auto;">
            <i class="fas fa-envelope" style="color: var(--info); width: 24px;"></i> 
            <span style="text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${c.email}</span>
          </a>` : ''}
          
          ${c.facebook_link ? `
          <a href="${c.facebook_link}" target="_blank" class="btn btn-ghost" style="justify-content: flex-start; padding: 8px; height: auto;">
            <i class="fab fa-facebook" style="color: #1877F2; width: 24px;"></i> 
            <span>Facebook Profile</span>
          </a>` : ''}
        </div>
      </div>
    `).join('');

    } catch (err) {
        gridEl.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 48px; text-align: center; color: var(--danger);">
        <i class="fas fa-exclamation-triangle fa-2x"></i>
        <div style="margin-top: 16px;">Failed to load CR contacts. Please try again.</div>
      </div>
    `;
    }
}
