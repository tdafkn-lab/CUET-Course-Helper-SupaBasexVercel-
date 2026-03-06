// ============================================
// Teachers Directory Page
// ============================================

import { apiGetTeachers } from '../utils/api.js';

export async function renderTeachersDirectory(container) {
    container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Teachers Directory</h1>
      <p class="page-subtitle">Find contact information for university faculty.</p>
    </div>
    
    <div class="card animate-fade-in" style="margin-bottom: 24px; display:flex; align-items:center; background: var(--bg-tertiary); padding: 8px 16px;">
        <i class="fas fa-search" style="color:var(--text-tertiary); margin-right: 12px;"></i>
        <input type="text" id="teacher-search" placeholder="Search by name or department..." style="border:none; background:transparent; width:100%; color:var(--text-primary); outline:none; font-size:var(--font-md);" />
    </div>

    <div id="teachers-grid" class="widget-grid animate-fade-in-up">
      <div style="padding:48px;text-align:center;width:100%;grid-column:1/-1;">
          <i class="fas fa-spinner fa-spin fa-2x"></i>
      </div>
    </div>
  `;

    const searchInput = container.querySelector('#teacher-search');
    const gridEl = container.querySelector('#teachers-grid');
    let allTeachers = [];

    function renderList(query = '') {
        const q = query.toLowerCase();
        const filtered = allTeachers.filter(t =>
            t.name.toLowerCase().includes(q) ||
            (t.department && t.department.toLowerCase().includes(q))
        );

        if (filtered.length === 0) {
            gridEl.innerHTML = `
            <div style="padding:48px;text-align:center;width:100%;grid-column:1/-1;color:var(--text-tertiary);">
              <i class="fas fa-search" style="font-size:2rem; margin-bottom:12px; opacity: 0.5;"></i><br>
              No teachers found matching "${query}"
            </div>
          `;
            return;
        }

        gridEl.innerHTML = filtered.map(t => `
        <div class="card" style="display:flex; flex-direction:column; justify-content:space-between;">
            <div>
                <div style="display:flex; align-items:center; margin-bottom: 12px;">
                    <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--bg-tertiary); display:flex; align-items:center; justify-content:center; margin-right: 12px; color: var(--accent-primary); font-weight: bold; font-size: 1.2rem;">
                        ${t.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div style="font-weight: 600; font-size: var(--font-md);">${t.name}</div>
                        <div style="font-size: var(--font-xs); color: var(--text-secondary);">${t.department || 'Department N/A'}</div>
                    </div>
                </div>
            </div>
            
            <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-subtle);">
                <a href="tel:${t.phone}" class="btn btn-secondary btn-sm" style="width:100%; justify-content:center;">
                    <i class="fas fa-phone"></i> ${t.phone}
                </a>
            </div>
        </div>
      `).join('');
    }

    try {
        const res = await apiGetTeachers();
        if (res.success) {
            allTeachers = res.teachers;
            renderList();
        } else {
            throw new Error('Failed to load list');
        }
    } catch (err) {
        gridEl.innerHTML = `
        <div style="padding:48px;text-align:center;width:100%;grid-column:1/-1;color:var(--danger);">
          <i class="fas fa-exclamation-triangle" style="font-size:2rem; margin-bottom:12px;"></i><br>
          ${err.message}
        </div>
      `;
    }

    searchInput.addEventListener('input', (e) => {
        renderList(e.target.value);
    });
}
