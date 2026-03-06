// ============================================
// Assessments Page — Dynamic CT/Quiz/Seasonal
// ============================================

import { getUser } from '../utils/auth.js';
import { apiGetAssessments, apiAddAssessment, apiUpdateAssessment, apiDeleteAssessment } from '../utils/api.js';
import { showToast } from '../utils/ui.js';

function typeColor(type) {
    if (type === 'CT') return { bg: 'rgba(56,189,248,0.15)', fg: 'var(--accent-primary)' };
    if (type === 'Quiz') return { bg: 'rgba(168,85,247,0.15)', fg: '#a855f7' };
    return { bg: 'rgba(34,197,94,0.15)', fg: '#22c55e' };
}

export async function renderAssessmentsPage(container) {
    container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title"><i class="fas fa-clipboard-check" style="color:var(--accent-primary)"></i> Assessments</h1>
      <p class="page-subtitle">Track your CT, Quiz, and Seasonal marks. Add unlimited entries per subject.</p>
    </div>

    <div class="card animate-fade-in-up" style="margin-bottom: 24px;">
      <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
        <input type="text" class="form-input" id="assess-subject" placeholder="Subject (e.g., ME 181)" style="width: 180px;" />
        <select class="form-input" id="assess-type" style="width: 130px;">
          <option value="CT">CT</option>
          <option value="Quiz">Quiz</option>
          <option value="Seasonal">Seasonal</option>
        </select>
        <input type="text" class="form-input" id="assess-title" placeholder="Title (e.g., CT1)" style="width: 140px;" />
        <input type="number" class="form-input" id="assess-marks" placeholder="Marks" step="0.1" min="0" style="width: 100px;" />
        <button class="btn btn-primary btn-sm" id="btn-add-assessment">
          <i class="fas fa-plus"></i> Add
        </button>
      </div>
    </div>

    <div id="assessments-area" class="animate-fade-in-up stagger-1">
      <div style="text-align:center; padding: 32px; color: var(--text-tertiary);">
        <i class="fas fa-spinner fa-spin"></i> Loading...
      </div>
    </div>
  `;

    const area = container.querySelector('#assessments-area');

    async function loadAssessments() {
        try {
            const res = await apiGetAssessments();
            const assessments = res.assessments || [];
            renderGrouped(assessments);
        } catch (err) {
            area.innerHTML = '<div class="card" style="color:var(--danger); padding: 24px;">' + err.message + '</div>';
        }
    }

    function renderGrouped(assessments) {
        if (assessments.length === 0) {
            area.innerHTML = `
        <div class="card" style="text-align: center; padding: 40px;">
          <i class="fas fa-clipboard" style="font-size: 3rem; color: var(--text-tertiary); opacity: 0.3; display: block; margin-bottom: 12px;"></i>
          <div style="color: var(--text-tertiary);">No assessments yet. Add one above!</div>
        </div>
      `;
            return;
        }

        // Group by subject
        const grouped = {};
        for (const a of assessments) {
            if (!grouped[a.subject_name]) grouped[a.subject_name] = [];
            grouped[a.subject_name].push(a);
        }

        let html = '';
        for (const [subject, items] of Object.entries(grouped)) {
            const total = items.reduce((s, i) => s + (parseFloat(i.marks) || 0), 0);
            let rows = '';
            for (const a of items) {
                const tc = typeColor(a.assessment_type);
                rows += `
          <tr data-id="${a.id}" style="border-bottom: 1px solid var(--border-subtle);">
            <td style="padding: 10px 14px;">
              <span style="background: ${tc.bg}; color: ${tc.fg}; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 600;">${a.assessment_type}</span>
            </td>
            <td style="padding: 10px 14px; font-weight: 500;">${a.assessment_title}</td>
            <td style="padding: 6px 10px; text-align: center;">
              <input type="number" step="0.1" min="0" class="form-input assess-marks-input" data-id="${a.id}" value="${a.marks || 0}" style="text-align: center; width: 72px; padding: 5px;" />
            </td>
            <td style="padding: 10px 14px; text-align: center;">
              <div style="display: flex; gap: 4px; justify-content: center;">
                <button class="btn btn-ghost btn-sm btn-save-assess" data-id="${a.id}" title="Save"><i class="fas fa-save" style="color:var(--success)"></i></button>
                <button class="btn btn-ghost btn-sm btn-del-assess" data-id="${a.id}" title="Delete"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
              </div>
            </td>
          </tr>
        `;
            }
            html += `
        <div class="card" style="margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h3 style="margin: 0; font-size: 16px; color: var(--text-primary);">
              <i class="fas fa-book" style="color:var(--accent-primary); margin-right: 8px;"></i>${subject}
            </h3>
            <span style="font-size: 14px; font-weight: 700; color: var(--accent-primary);">Total: ${total.toFixed(1)}</span>
          </div>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle);">
                <th style="padding: 10px 14px; text-align: left; font-size: 12px; color: var(--text-secondary);">Type</th>
                <th style="padding: 10px 14px; text-align: left; font-size: 12px; color: var(--text-secondary);">Title</th>
                <th style="padding: 10px 14px; text-align: center; font-size: 12px; color: var(--text-secondary); width: 100px;">Marks</th>
                <th style="padding: 10px 14px; text-align: center; font-size: 12px; color: var(--text-secondary); width: 100px;">Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
        }
        area.innerHTML = html;

        // Save handlers
        area.querySelectorAll('.btn-save-assess').forEach(btn => {
            btn.addEventListener('click', async () => {
                const row = btn.closest('tr');
                const marks = parseFloat(row.querySelector('.assess-marks-input').value) || 0;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                try {
                    await apiUpdateAssessment(btn.dataset.id, { marks });
                    showToast('Saved!');
                    loadAssessments();
                } catch (err) {
                    showToast(err.message, 'error');
                }
                btn.innerHTML = '<i class="fas fa-save" style="color:var(--success)"></i>';
            });
        });

        // Delete handlers
        area.querySelectorAll('.btn-del-assess').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Delete this assessment?')) return;
                try {
                    await apiDeleteAssessment(btn.dataset.id);
                    showToast('Deleted');
                    loadAssessments();
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        });
    }

    // Add assessment
    container.querySelector('#btn-add-assessment').addEventListener('click', async () => {
        const subject = container.querySelector('#assess-subject').value.trim();
        const type = container.querySelector('#assess-type').value;
        const title = container.querySelector('#assess-title').value.trim();
        const marks = parseFloat(container.querySelector('#assess-marks').value) || 0;

        if (!subject || !title) {
            showToast('Subject and title are required', 'error');
            return;
        }

        try {
            await apiAddAssessment({ subject_name: subject, assessment_type: type, assessment_title: title, marks });
            showToast(title + ' added!');
            container.querySelector('#assess-title').value = '';
            container.querySelector('#assess-marks').value = '';
            loadAssessments();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    loadAssessments();
}
