// ============================================
// CT & Quiz Marks Tracker Page
// ============================================

import { getUser } from '../utils/auth.js';
import { apiGetMarks, apiSaveMarks, apiUpdateMarks } from '../utils/api.js';
import { showToast } from '../utils/ui.js';

const SEMESTERS = ['L1T1', 'L1T2', 'L2T1', 'L2T2', 'L3T1', 'L3T2', 'L4T1', 'L4T2'];

export async function renderMarksPage(container) {
    const user = getUser();
    const activeSem = user?.active_semester_id || 'L1T1';

    container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title"><i class="fas fa-clipboard-check" style="color:var(--accent-primary)"></i> CT & Quiz Tracker</h1>
      <p class="page-subtitle">Track your class test and quiz marks. Data is saved automatically per subject.</p>
    </div>

    <div class="card animate-fade-in-up" style="margin-bottom: 24px;">
      <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">
        <label style="font-weight: 600; font-size: var(--font-sm); color: var(--text-secondary);">Semester:</label>
        <select id="marks-semester" class="form-input" style="width: auto; min-width: 160px;">
          ${SEMESTERS.map(s => `<option value="${s}" ${s === activeSem ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <button class="btn btn-primary btn-sm" id="btn-add-subject">
          <i class="fas fa-plus"></i> Add Subject
        </button>
      </div>
    </div>

    <div id="marks-table-area" class="animate-fade-in-up stagger-1">
      <div style="text-align:center; padding: 32px; color: var(--text-tertiary);">
        <i class="fas fa-spinner fa-spin"></i> Loading marks...
      </div>
    </div>
  `;

    const semSelect = container.querySelector('#marks-semester');
    const tableArea = container.querySelector('#marks-table-area');

    async function loadMarks() {
        try {
            const res = await apiGetMarks();
            const semester = semSelect.value;
            const marks = (res.marks || []).filter(m => m.semester === semester);
            renderMarksTable(marks, semester);
        } catch (err) {
            tableArea.innerHTML = `<div class="card" style="color:var(--danger); padding: 24px;">${err.message}</div>`;
        }
    }

    function renderMarksTable(marks, semester) {
        if (marks.length === 0) {
            tableArea.innerHTML = `
        <div class="card" style="text-align: center; padding: 40px;">
          <i class="fas fa-clipboard" style="font-size: 3rem; color: var(--text-tertiary); opacity: 0.3; margin-bottom: 12px; display: block;"></i>
          <div style="color: var(--text-tertiary); margin-bottom: 16px;">No subjects added for ${semester}.</div>
          <div style="font-size: var(--font-xs); color: var(--text-tertiary);">Click "Add Subject" to start tracking marks.</div>
        </div>
      `;
            return;
        }

        tableArea.innerHTML = `
      <div class="card" style="padding: 0; overflow: hidden;">
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle);">
              <th style="padding: 14px 16px; font-size: 13px; color: var(--text-secondary); font-weight: 600;">Subject</th>
              <th style="padding: 14px 16px; font-size: 13px; color: var(--text-secondary); font-weight: 600; text-align: center; width: 100px;">CT 1</th>
              <th style="padding: 14px 16px; font-size: 13px; color: var(--text-secondary); font-weight: 600; text-align: center; width: 100px;">CT 2</th>
              <th style="padding: 14px 16px; font-size: 13px; color: var(--text-secondary); font-weight: 600; text-align: center; width: 100px;">Quiz</th>
              <th style="padding: 14px 16px; font-size: 13px; color: var(--accent-primary); font-weight: 700; text-align: center; width: 100px;">Total</th>
              <th style="padding: 14px 16px; font-size: 13px; color: var(--text-secondary); font-weight: 600; text-align: center; width: 80px;">Save</th>
            </tr>
          </thead>
          <tbody>
            ${marks.map(m => {
            const total = ((parseFloat(m.ct1) || 0) + (parseFloat(m.ct2) || 0) + (parseFloat(m.quiz) || 0)).toFixed(1);
            return `
                <tr data-mark-id="${m.id}" style="border-bottom: 1px solid var(--border-subtle); transition: background 0.15s;">
                  <td style="padding: 12px 16px; font-weight: 500; color: var(--text-primary);">${m.subject_name}</td>
                  <td style="padding: 8px 12px; text-align: center;">
                    <input type="number" step="0.1" min="0" class="form-input mark-input" data-field="ct1" value="${m.ct1 || 0}" style="text-align: center; width: 72px; padding: 6px;" />
                  </td>
                  <td style="padding: 8px 12px; text-align: center;">
                    <input type="number" step="0.1" min="0" class="form-input mark-input" data-field="ct2" value="${m.ct2 || 0}" style="text-align: center; width: 72px; padding: 6px;" />
                  </td>
                  <td style="padding: 8px 12px; text-align: center;">
                    <input type="number" step="0.1" min="0" class="form-input mark-input" data-field="quiz" value="${m.quiz || 0}" style="text-align: center; width: 72px; padding: 6px;" />
                  </td>
                  <td style="padding: 12px 16px; text-align: center; font-weight: 700; font-size: 15px; color: var(--accent-primary);" class="total-cell">${total}</td>
                  <td style="padding: 12px 16px; text-align: center;">
                    <button class="btn btn-ghost btn-sm btn-save-mark" data-id="${m.id}" title="Save"><i class="fas fa-save" style="color:var(--success)"></i></button>
                  </td>
                </tr>
              `;
        }).join('')}
          </tbody>
        </table>
      </div>
    `;

        // Auto-calculate total on input change
        tableArea.querySelectorAll('tr[data-mark-id]').forEach(row => {
            row.querySelectorAll('.mark-input').forEach(input => {
                input.addEventListener('input', () => {
                    const ct1 = parseFloat(row.querySelector('[data-field="ct1"]').value) || 0;
                    const ct2 = parseFloat(row.querySelector('[data-field="ct2"]').value) || 0;
                    const quiz = parseFloat(row.querySelector('[data-field="quiz"]').value) || 0;
                    row.querySelector('.total-cell').textContent = (ct1 + ct2 + quiz).toFixed(1);
                });
            });
        });

        // Save button handlers
        tableArea.querySelectorAll('.btn-save-mark').forEach(btn => {
            btn.addEventListener('click', async () => {
                const row = btn.closest('tr');
                const id = btn.dataset.id;
                const ct1 = parseFloat(row.querySelector('[data-field="ct1"]').value) || 0;
                const ct2 = parseFloat(row.querySelector('[data-field="ct2"]').value) || 0;
                const quiz = parseFloat(row.querySelector('[data-field="quiz"]').value) || 0;

                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
                try {
                    await apiUpdateMarks(id, { ct1, ct2, quiz });
                    showToast('Marks saved!');
                    btn.innerHTML = '<i class="fas fa-check" style="color:var(--success)"></i>';
                    setTimeout(() => { btn.innerHTML = '<i class="fas fa-save" style="color:var(--success)"></i>'; }, 1500);
                } catch (err) {
                    showToast(err.message, 'error');
                    btn.innerHTML = '<i class="fas fa-save" style="color:var(--success)"></i>';
                }
            });
        });
    }

    // Semester change
    semSelect.addEventListener('change', loadMarks);

    // Add Subject
    container.querySelector('#btn-add-subject').addEventListener('click', async () => {
        const name = prompt('Enter subject name (e.g., ME 181):');
        if (!name || !name.trim()) return;

        try {
            await apiSaveMarks({
                subject_name: name.trim(),
                semester: semSelect.value,
                ct1: 0, ct2: 0, quiz: 0
            });
            showToast(`${name.trim()} added!`);
            loadMarks();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    loadMarks();
}
