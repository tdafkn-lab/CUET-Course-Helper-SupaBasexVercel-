// ============================================
// Admin Panel — Manage Submissions & Announcements
// ============================================

import { getUser } from '../utils/auth.js';
import { supabase } from '../utils/supabase.js';
import {
  apiGetSectionRules, apiUpdateSectionRule, apiAddSectionRule, apiDeleteSectionRule,
  apiGetUsers, apiGetAnnouncements, apiSyncDriveMapping, apiGetSyncStatus,
  apiUploadRoutines, apiGetAdminCRs, apiDeleteCR, apiAddCR,
  apiGetDriveMappings, apiAddDriveMapping, apiDeleteDriveMapping
} from '../utils/api.js';
import { showToast } from '../utils/ui.js';
import { navigate } from '../utils/router.js';

export function renderAdmin(container, params = {}) {
  const { tab = 'submissions' } = params;

  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Admin Dashboard</h1>
      <p class="page-subtitle">Manage community submissions, announcements, routines, and system state</p>
    </div>

    <div class="tabs animate-fade-in" style="margin-bottom:24px">
      <button class="tab-btn ${tab === 'submissions' ? 'active' : ''}" data-target="admin" data-tab="submissions">
        <i class="fas fa-table-list"></i> Submissions
      </button>
      <button class="tab-btn ${tab === 'announcements' ? 'active' : ''}" data-target="admin" data-tab="announcements">
        <i class="fas fa-bullhorn"></i> Announcements
      </button>
      <button class="tab-btn ${tab === 'routines' ? 'active' : ''}" data-target="admin" data-tab="routines">
        <i class="fas fa-calendar-alt"></i> Routines
      </button>
      <button class="tab-btn ${tab === 'cr' ? 'active' : ''}" data-target="admin" data-tab="cr">
        <i class="fas fa-address-book"></i> CR Contacts
      </button>
      <button class="tab-btn ${tab === 'sections' ? 'active' : ''}" data-target="admin" data-tab="sections">
        <i class="fas fa-sitemap"></i> Sections
      </button>
      <button class="tab-btn ${tab === 'users' ? 'active' : ''}" data-target="admin" data-tab="users">
        <i class="fas fa-users"></i> Users
      </button>
      <button class="tab-btn ${tab === 'system' ? 'active' : ''}" data-target="admin" data-tab="system">
        <i class="fas fa-server"></i> System Tools
      </button>
      <button class="tab-btn ${tab === 'resources' ? 'active' : ''}" data-target="admin" data-tab="resources">
        <i class="fas fa-hdd"></i> Drive Mapping
      </button>
    </div>

    <div id="admin-content" class="animate-fade-in-up">
      <!-- Content loaded here -->
    </div>
  `;

  // Tab routing
  container.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = new URL(window.location);
      url.searchParams.set('tab', btn.dataset.tab);
      window.history.pushState({}, '', url);
      renderAdmin(container, { tab: btn.dataset.tab });
    });
  });

  const contentEl = container.querySelector('#admin-content');

  if (tab === 'submissions') {
    renderSubmissions(contentEl);
  } else if (tab === 'announcements') {
    renderAnnouncementsForm(contentEl);
  } else if (tab === 'routines') {
    renderRoutinesManager(contentEl);
  } else if (tab === 'cr') {
    renderCRManager(contentEl);
  } else if (tab === 'sections') {
    renderSectionManager(contentEl);
  } else if (tab === 'users') {
    renderUsersManager(contentEl);
  } else if (tab === 'system') {
    renderSystemTools(contentEl);
  } else if (tab === 'resources') {
    renderDriveMapping(contentEl);
  }
}


async function renderSubmissions(el) {
  el.innerHTML = `<div class="card"><div style="padding:24px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> Loading data...</div></div>`;

  try {
    const { data: submissions, error: subErr } = await supabase
      .from('community_submissions')
      .select('id, type, data, status, created_at, profiles!inner(email)')
      .order('created_at', { ascending: false });
    if (subErr) throw subErr;
    const data = { success: true, submissions: (submissions || []).map(s => ({ ...s, email: s.profiles?.email, createdAt: s.created_at })) };
    if (!data.success) throw new Error('Failed to load');

    const subs = data.submissions || [];

    if (subs.length === 0) {
      el.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-inbox empty-state-icon"></i>
          <div class="empty-state-title">No submissions yet</div>
        </div>
      `;
      return;
    }

    // Render like a spreadsheet
    let tableHtml = `
      <div class="card" style="padding: 0; overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
          <thead>
            <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
              <th style="padding: 12px 16px;">Date</th>
              <th style="padding: 12px 16px;">User Email</th>
              <th style="padding: 12px 16px;">Type</th>
              <th style="padding: 12px 16px;">Details</th>
              <th style="padding: 12px 16px;">Status</th>
              <th style="padding: 12px 16px; text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
    `;

    for (const s of subs) {
      let detailsHtml = '';
      const stype = s.type ? s.type.toLowerCase() : '';
      if (stype === 'request') {
        detailsHtml = `<b>Title:</b> ${s.data.title || 'N/A'}<br><b>Subject:</b> ${s.data.subject || 'N/A'}<br><b>Desc:</b> ${s.data.description || 'N/A'}`;
      } else if (stype === 'report') {
        detailsHtml = `<b>Resource:</b> ${s.data.name || 'N/A'}<br><b>Type:</b> ${s.data.issueType || 'N/A'}<br><b>Details:</b> ${s.data.details || 'N/A'}`;
      } else if (stype === 'upload') {
        detailsHtml = `<b>Title:</b> ${s.data.title || 'N/A'}<br><b>Subject:</b> ${s.data.subject || 'N/A'}<br><b>Type:</b> ${s.data.materialType || 'N/A'}<br><b>Link:</b> <a href="${s.data.link}" target="_blank" style="color:var(--accent-primary)">Open Link</a>`;
      } else {
        detailsHtml = `<i>Unknown Type</i>`;
      }

      let dateObj = new Date(s.createdAt);
      if (s.createdAt && s.createdAt.seconds) {
        dateObj = new Date(s.createdAt.seconds * 1000);
      } else if (s.createdAt && s.createdAt._seconds) {
        dateObj = new Date(s.createdAt._seconds * 1000);
      }
      const dateStr = isNaN(dateObj.getTime()) ? 'Unknown Date' : dateObj.toLocaleString();
      const statusColor = s.status === 'pending' ? 'var(--warning)' : 'var(--success)';

      let actionsHtml = '';
      if (s.status === 'pending') {
        actionsHtml = `
                    <button class="btn btn-sm btn-ghost action-update" data-id="${s.id}" data-status="resolved" title="Mark Resolved/Approved"><i class="fas fa-check" style="color:var(--success)"></i></button>
                    <button class="btn btn-sm btn-ghost action-delete" data-id="${s.id}" title="Delete/Reject"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
                `;
      } else {
        actionsHtml = `
                    <button class="btn btn-sm btn-ghost action-delete" data-id="${s.id}" title="Delete Record"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
                `;
      }

      tableHtml += `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 12px 16px; color: var(--text-secondary); white-space: nowrap;">${dateStr}</td>
          <td style="padding: 12px 16px;">${s.email || 'Unknown'}</td>
          <td style="padding: 12px 16px;">
            <span style="background: var(--bg-tertiary); padding: 4px 8px; border-radius: 4px; font-weight: 500; font-size: 12px; text-transform: uppercase;">
              ${s.type}
            </span>
          </td>
          <td style="padding: 12px 16px; line-height: 1.5; min-width: 250px;">${detailsHtml}</td>
          <td style="padding: 12px 16px; font-weight: 600; color: ${statusColor}; text-transform: capitalize;">${s.status}</td>
          <td style="padding: 12px 16px; text-align: right; white-space: nowrap;">${actionsHtml}</td>
        </tr>
      `;
    }

    tableHtml += `
          </tbody>
        </table>
      </div>
    `;

    el.innerHTML = tableHtml;

    // Bind Actions
    el.querySelectorAll('.action-update').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const id = btn.dataset.id;
          const status = btn.dataset.status;
          const { error: updErr } = await supabase.from('community_submissions').update({ status }).eq('id', id);
          const res = { success: !updErr };
          if (updErr) throw updErr;
          if (res.success) {
            showToast('Submission updated');
            renderSubmissions(el);
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    el.querySelectorAll('.action-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this submission?')) return;
        try {
          const id = btn.dataset.id;
          const { error: delErr } = await supabase.from('community_submissions').delete().eq('id', id);
          const res = { success: !delErr };
          if (delErr) throw delErr;
          if (res.success) {
            showToast('Submission deleted');
            renderSubmissions(el);
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

  } catch (err) {
    el.innerHTML = `<div class="card"><div style="padding:24px;color:var(--danger)">Error loading submissions.</div></div>`;
  }
}

async function renderAnnouncementsForm(el) {
  el.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:24px;">
      <div class="card" style="flex: 1; min-width: 300px;">
        <h3 style="margin-bottom: 16px;">Publish Global Announcement</h3>
        <form id="announcement-form">
          <div class="form-group">
            <label class="form-label">Title</label>
            <input type="text" class="form-input" id="ann-title" required placeholder="Important Update..." />
          </div>
          <div class="form-group">
            <label class="form-label">Message Content</label>
            <textarea class="form-input" id="ann-content" required placeholder="Type the announcement here..." style="min-height: 120px; resize: vertical;"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Priority</label>
            <select class="form-input" id="ann-priority">
              <option value="normal">Normal</option>
              <option value="high">High (Red Alert)</option>
              <option value="success">Success / Good News</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%">
            <i class="fas fa-paper-plane"></i> Publish Now
          </button>
        </form>
        <div id="ann-status" style="margin-top: 16px; text-align: center; font-weight: 500;"></div>
      </div>
      
      <div class="card" style="flex: 1; min-width: 300px;">
        <h3 style="margin-bottom: 16px;">Active Announcements</h3>
        <div id="ann-list"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
      </div>
    </div>
  `;

  // Fetch and render list
  const annList = el.querySelector('#ann-list');
  try {
    const data = await apiGetAnnouncements();
    if (!data.success) throw new Error('Load failed');
    if (data.announcements.length === 0) {
      annList.innerHTML = '<p style="color:var(--text-tertiary)">No active announcements</p>';
    } else {
      annList.innerHTML = data.announcements.map(a => `
                <div style="padding:12px 0;border-bottom:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center">
                    <div>
                        <div style="font-weight:600">${a.title}</div>
                        <div style="font-size:12px;color:var(--text-secondary)">${new Date(a.date).toLocaleDateString()} · <span style="text-transform:capitalize;color:var(--accent-primary)">${a.priority}</span></div>
                    </div>
                    <button class="btn btn-sm btn-ghost action-delete-ann" data-id="${a.id}" title="Delete Announcement"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
                </div>
            `).join('');

      el.querySelectorAll('.action-delete-ann').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this announcement?')) return;
          try {
            const { error: delAnnErr } = await supabase.from('announcements').delete().eq('id', btn.dataset.id);
            const res = { success: !delAnnErr };
            if (delAnnErr) throw delAnnErr;
            if (res.success) {
              showToast('Announcement deleted');
              renderAnnouncementsForm(el); // Re-render to refresh list
            }
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }
  } catch (err) {
    annList.innerHTML = '<span style="color:var(--danger)">Failed to load announcements</span>';
  }

  // Submit handler
  el.querySelector('#announcement-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const statusEl = el.querySelector('#ann-status');
    const title = el.querySelector('#ann-title').value;
    const content = el.querySelector('#ann-content').value;
    const priority = el.querySelector('#ann-priority').value;

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Publishing...';

    try {
      const { error: insAnnErr } = await supabase.from('announcements').insert({ title, content, priority });
      if (insAnnErr) throw insAnnErr;
      const res = { success: true };

      if (res.success) {
        statusEl.innerHTML = '<span style="color:var(--success)"><i class="fas fa-check-circle"></i> Published successfully!</span>';
        e.target.reset();
        // Refresh list
        renderAnnouncementsForm(el);
      } else {
        throw new Error(res.error || 'Failed to publish');
      }
    } catch (err) {
      statusEl.innerHTML = `<span style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> ${err.message}</span>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Publish Now';
    }
  });
}

function renderSystemTools(el) {
  el.innerHTML = `
        <div class="card" style="max-width:600px">
            <h3 style="margin-bottom:16px"><i class="fas fa-server"></i> System Operations</h3>
            <p style="margin-bottom:24px;color:var(--text-secondary)">Manage backend processes directly from the dashboard.</p>
            
            <div style="padding:16px;background:var(--bg-tertiary);border-radius:var(--radius-md);display:flex;justify-content:space-between;align-items:center">
                <div>
                    <div style="font-weight:600;font-size:16px"><i class="fab fa-google-drive" style="color:var(--accent-primary);margin-right:8px"></i>Manual Drive Sync</div>
                    <div style="font-size:13px;color:var(--text-tertiary);margin-top:4px">Crawls Google Drive and caches resource metadata in the database.</div>
                </div>
                <button class="btn btn-primary" id="btn-sync-drive"><i class="fas fa-sync"></i> Trigger Sync</button>
            </div>
            <div id="sync-status" style="margin-top:16px;font-weight:500;font-size:14px;text-align:center"></div>
            <div id="sync-info" style="margin-top:12px;padding:12px;background:var(--bg-tertiary);border-radius:var(--radius-md);font-size:13px;color:var(--text-secondary)">
                <i class="fas fa-spinner fa-spin"></i> Loading sync info...
            </div>
        </div>
    `;

  // Load sync status
  const syncInfoEl = el.querySelector('#sync-info');
  (async () => {
    try {
      const data = await apiGetSyncStatus();
      if (data.lastSync) {
        const time = data.lastSync.completed_at ? new Date(data.lastSync.completed_at).toLocaleString() : 'N/A';
        const statusIcon = data.lastSync.status === 'success' ? '✅' : data.lastSync.status === 'running' ? '🔄' : '❌';
        syncInfoEl.innerHTML = `
                  ${statusIcon} <b>Last sync:</b> ${time}<br>
                  <b>Status:</b> ${data.lastSync.status} · <b>Resources cached:</b> ${data.totalResources}<br>
                  <span style="font-size:12px;color:var(--text-tertiary)">${data.lastSync.message || ''}</span>
              `;
      } else {
        syncInfoEl.innerHTML = '<i class="fas fa-info-circle"></i> No sync has been run yet. Click "Trigger Sync" to populate the resource cache.';
      }
    } catch (err) {
      syncInfoEl.innerHTML = '<span style="color:var(--text-tertiary)">Could not load sync info</span>';
    }
  })();

  el.querySelector('#btn-sync-drive').addEventListener('click', async (e) => {
    if (!confirm('Running a manual sync will crawl Google Drive and may take 1-2 minutes. Continue?')) return;

    const btn = e.target.closest('button');
    const statusEl = el.querySelector('#sync-status');

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Syncing...';
    statusEl.innerHTML = '<span style="color:var(--warning)"><i class="fas fa-circle-notch fa-spin"></i> Sync running... this may take 1-2 minutes.</span>';

    try {
      // Ensure Supabase session is loaded before any API calls - as requested
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }

      // Trigger sync for all mappings via Edge Function (in parallel)
      const { data: maps } = await supabase.from('drive_mappings').select('id');
      const results = await Promise.allSettled(
        (maps || []).map(m => apiSyncDriveMapping(m.id))
      );
      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;
      const res = { success: true, message: `Synced ${succeeded} mapping(s)${failed ? `, ${failed} failed` : ''}` };
      if (res.success) {
        statusEl.innerHTML = `<span style="color:var(--success)"><i class="fas fa-check-circle"></i> ${res.message}</span>`;
        showToast('Google Drive Sync Complete');
        // Refresh sync info
        renderSystemTools(el);
      } else {
        throw new Error(res.error || 'Failed to sync');
      }
    } catch (err) {
      statusEl.innerHTML = `<span style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> ${err.message}</span>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-sync"></i> Trigger Sync';
    }
  });
}

function renderRoutinesManager(el) {
  let pendingRoutines = [];

  el.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:24px;">
      <div class="card" style="flex: 1; min-width: 300px;">
        <h3 style="margin-bottom: 16px;">Step 1: Define Class Details</h3>
        <form id="add-class-form">
          <div class="form-group">
            <label class="form-label">Day</label>
            <select class="form-input" id="class-day" required>
              <option value="Sunday">Sunday</option>
              <option value="Monday">Monday</option>
              <option value="Tuesday">Tuesday</option>
              <option value="Wednesday">Wednesday</option>
              <option value="Thursday">Thursday</option>
            </select>
          </div>
          <div style="display:flex; gap:16px;">
            <div class="form-group" style="flex:1">
              <label class="form-label">Start Time</label>
              <input type="time" class="form-input" id="class-start" required />
            </div>
            <div class="form-group" style="flex:1">
              <label class="form-label">End Time</label>
              <input type="time" class="form-input" id="class-end" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Subject Code (e.g., ME 181)</label>
            <input type="text" class="form-input" id="class-subject" required placeholder="ME 181" />
          </div>
          <div class="form-group">
            <label class="form-label">Section/Room / Lab Group</label>
            <input type="text" class="form-input" id="class-room" placeholder="A1/A2 or Room 3105" />
            <small style="color:var(--text-tertiary)">If section-specific, put 'A', 'B', or 'C' so the system can assign it correctly to student rolls.</small>
          </div>
          <div class="form-group">
            <label class="form-label">Type</label>
            <select class="form-input" id="class-type" required>
              <option value="Theory">Theory/Lecture</option>
              <option value="Sessional">Sessional/Lab</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Teacher (Optional)</label>
            <input type="text" class="form-input" id="class-teacher" placeholder="e.g. Asif Mahmud" />
          </div>
          <button type="submit" class="btn btn-secondary" style="width: 100%">
            <i class="fas fa-plus"></i> Add to Pending List
          </button>
        </form>
      </div>
      
      <div class="card" style="flex: 2; min-width: 400px; display: flex; flex-direction: column;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 16px;">
          <div>
            <h3 style="margin-bottom: 8px;">Step 2: Review and Upload</h3>
            <div style="font-size: 0.85rem; color: var(--text-secondary); display:flex; align-items:center; gap: 8px;">
                <span>Or Bulk Upload JSON:</span>
                <input type="file" id="json-upload-input" accept=".json" style="font-size:0.8rem;" />
            </div>
          </div>
          <button id="btn-clear-pending" class="btn btn-ghost btn-sm" style="color:var(--danger)" disabled><i class="fas fa-trash"></i> Clear All</button>
        </div>
        
        <div style="display:flex; gap:16px; margin-bottom: 16px;">
          <div class="form-group" style="flex:1; margin-bottom: 0;">
            <label class="form-label">Target Batch</label>
            <input type="text" class="form-input" id="upload-batch" required placeholder="e.g., 24" value="24" />
          </div>
          <div class="form-group" style="flex:1; margin-bottom: 0;">
            <label class="form-label">Target Department</label>
            <select class="form-input" id="upload-dept" required>
              <option value="01">Civil Engineering (01)</option>
              <option value="02">Electrical & Electronic Eng (02)</option>
              <option value="03" selected>Mechanical Engineering (03)</option>
              <option value="04">Computer Science & Eng (04)</option>
              <option value="05">URP (05)</option>
              <option value="06">Architecture (06)</option>
              <option value="07">PME (07)</option>
              <option value="08">ETE (08)</option>
              <option value="09">MIE (09)</option>
              <option value="10">WRE (10)</option>
              <option value="11">BME (11)</option>
              <option value="12">MME (12)</option>
            </select>
          </div>
        </div>
        
        <div id="pending-list" style="flex:1; min-height: 200px; max-height: 400px; overflow-y: auto; background: var(--bg-tertiary); border-radius: var(--radius-md); padding: 12px; margin-bottom: 16px;">
          <div style="color:var(--text-tertiary); text-align:center; margin-top: 50px;">
            <i class="fas fa-clipboard-list" style="font-size: 2rem; margin-bottom: 8px;"></i><br>
            Use the form to add classes to the pending routine list.
          </div>
        </div>
        
        <button id="btn-upload-routine" class="btn btn-primary" style="width: 100%" disabled>
          <i class="fas fa-cloud-upload-alt"></i> Upload Routine to Database
        </button>
        <div id="upload-status" style="margin-top: 12px; text-align: center; font-weight: 500;"></div>
      </div>
    </div>
  `;

  const addForm = el.querySelector('#add-class-form');
  const pendingListEl = el.querySelector('#pending-list');
  const btnClear = el.querySelector('#btn-clear-pending');
  const btnUpload = el.querySelector('#btn-upload-routine');
  const uploadBatch = el.querySelector('#upload-batch');
  const uploadDept = el.querySelector('#upload-dept');
  const uploadStatus = el.querySelector('#upload-status');

  // Convert 24hr time (e.g "08:15") to 12hr AM/PM string (e.g "08:15 am") and format for database
  function formatTimeOutput(start, end) {
    const format12Hour = (timeStr) => {
      let [hours, mins] = timeStr.split(':');
      hours = parseInt(hours);
      const ampm = hours >= 12 ? 'pm' : 'am';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      const paddedHours = hours < 10 ? '0' + hours : hours;
      return `${paddedHours}:${mins} ${ampm}`;
    };
    return `${format12Hour(start)} - ${format12Hour(end)}`;
  }

  function renderPendingList() {
    if (pendingRoutines.length === 0) {
      pendingListEl.innerHTML = `
        <div style="color:var(--text-tertiary); text-align:center; margin-top: 50px;">
          <i class="fas fa-clipboard-list" style="font-size: 2rem; margin-bottom: 8px;"></i><br>
          Use the form to add classes to the pending routine list.
        </div>
      `;
      btnClear.disabled = true;
      btnUpload.disabled = true;
      return;
    }

    pendingListEl.innerHTML = pendingRoutines.map((r, i) => `
      <div style="padding: 12px; border-bottom: 1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="font-weight: 600;">${r.subject} <span style="font-size: 11px; background: var(--bg-primary); padding: 2px 6px; border-radius: 4px; color: var(--text-secondary); margin-left: 8px; font-weight: normal;">${r.type}</span></div>
          <div style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">
            <i class="far fa-clock" style="width:16px;"></i> ${r.day}, ${r.time} <br>
            <i class="fas fa-map-marker-alt" style="width:16px;"></i> ${r.room || 'N/A'}
          </div>
        </div>
        <button class="btn btn-sm btn-ghost action-remove-pending" data-index="${i}" title="Remove"><i class="fas fa-times" style="color:var(--danger)"></i></button>
      </div>
    `).join('');

    // Attach remove handlers
    pendingListEl.querySelectorAll('.action-remove-pending').forEach(btn => {
      btn.addEventListener('click', () => {
        pendingRoutines.splice(parseInt(btn.dataset.index), 1);
        renderPendingList();
      });
    });

    btnClear.disabled = false;
    btnUpload.disabled = false;
  }

  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const day = el.querySelector('#class-day').value;
    const startTime = el.querySelector('#class-start').value;
    const endTime = el.querySelector('#class-end').value;
    const subject = el.querySelector('#class-subject').value;
    const room = el.querySelector('#class-room').value;
    const type = el.querySelector('#class-type').value;
    const teacher = el.querySelector('#class-teacher').value;

    const timeString = formatTimeOutput(startTime, endTime);

    pendingRoutines.push({ day, time: timeString, subject, room, type, teacher });
    renderPendingList();

    // reset some fields, keep day/time if user wants to enter multiple generic
    el.querySelector('#class-subject').value = '';
    el.querySelector('#class-room').value = '';
    el.querySelector('#class-teacher').value = '';
    el.querySelector('#class-subject').focus();
  });

  const jsonUploadInput = el.querySelector('#json-upload-input');
  if (jsonUploadInput) {
    jsonUploadInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (!Array.isArray(data)) {
            throw new Error("JSON root must be an array of classes.");
          }

          let addedCount = 0;
          data.forEach(item => {
            if (!item.day || !item.time || !item.subject) {
              console.warn("Skipping invalid class item (missing day/time/subject):", item);
              return; // skip invalid
            }
            pendingRoutines.push({
              day: item.day,
              time: item.time,
              subject: item.subject,
              room: item.room || '',
              type: item.type || 'Theory',
              teacher: item.teacher || ''
            });
            addedCount++;
          });

          renderPendingList();
          if (addedCount > 0) {
            const { showToast } = await import('../utils/ui.js');
            showToast(`Imported ${addedCount} classes from JSON.`);
          }

        } catch (err) {
          const { showToast } = await import('../utils/ui.js');
          showToast(`Invalid JSON file: ${err.message}`, 'error');
        }
        // Reset input so the same file can be uploaded again if needed
        jsonUploadInput.value = '';
      };
      reader.readAsText(file);
    });
  }

  btnClear.addEventListener('click', () => {
    pendingRoutines = [];
    renderPendingList();
  });

  btnUpload.addEventListener('click', async () => {
    const batch = uploadBatch.value.trim();
    const dept = uploadDept.value;

    if (!batch) {
      showToast('Please specify a target batch', 'error');
      uploadBatch.focus();
      return;
    }

    if (!confirm(`Warning: This will OVERWRITE the existing routine for Batch ${batch}, Department Code '${dept}'. Are you absolutely sure?`)) return;

    btnUpload.disabled = true;
    btnUpload.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
    uploadStatus.innerHTML = '';

    try {
      const res = await apiUploadRoutines(batch, dept, pendingRoutines);

      if (res.success) {
        uploadStatus.innerHTML = `<span style="color:var(--success)"><i class="fas fa-check-circle"></i> Successfully uploaded ${pendingRoutines.length} classes!</span>`;
        showToast('Routine Successfully Synced');
        pendingRoutines = [];
        renderPendingList();
      } else {
        throw new Error(res.error || 'Failed to upload');
      }
    } catch (err) {
      uploadStatus.innerHTML = `<span style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> ${err.message}</span>`;
    } finally {
      if (pendingRoutines.length > 0) btnUpload.disabled = false;
      btnUpload.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Upload Routine to Database';
    }
  });
}

async function renderCRManager(el) {
  el.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:24px;">
      <div class="card" style="flex: 1; min-width: 300px;">
        <h3 style="margin-bottom: 16px;">Add New CR Contact</h3>
        <form id="add-cr-form">
          <div class="form-group">
            <label class="form-label">Department</label>
            <select class="form-select" id="cr-dept" required>
              <option value="01">Civil Engineering (01)</option>
              <option value="02">Electrical & Electronic Engineering (02)</option>
              <option value="03">Mechanical Engineering (03)</option>
              <option value="04">Computer Science & Engineering (04)</option>
              <option value="05">Urban & Regional Planning (05)</option>
              <option value="06">Architecture (06)</option>
              <option value="07">Petroleum & Mining Engineering (07)</option>
              <option value="08">Electronics & Telecommunication (08)</option>
              <option value="09">Mechatronics & Industrial Engineering (09)</option>
              <option value="10">Water Resources Engineering (10)</option>
              <option value="11">Biomedical Engineering (11)</option>
              <option value="12">Materials & Metallurgical Engineering (12)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Batch (e.g. 24)</label>
            <input type="number" class="form-input" id="cr-batch" required placeholder="24" />
          </div>
          <div class="form-group">
            <label class="form-label">Name</label>
            <input type="text" class="form-input" id="cr-name" required placeholder="John Doe" />
          </div>
          <div class="form-group">
            <label class="form-label">Phone Number</label>
            <input type="tel" class="form-input" id="cr-phone" required placeholder="+8801XXXXXXXXX" />
          </div>
          <div class="form-group">
            <label class="form-label">Email (Optional)</label>
            <input type="email" class="form-input" id="cr-email" placeholder="student@cuet.ac.bd" />
          </div>
          <div class="form-group">
            <label class="form-label">Facebook Profile Link (Optional)</label>
            <input type="url" class="form-input" id="cr-facebook" placeholder="https://facebook.com/profile" />
          </div>
          <div class="form-group">
            <label class="form-label">Position</label>
            <select class="form-select" id="cr-position">
              <option value="CR">Class Representative (CR)</option>
              <option value="Assistant CR">Assistant CR</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%">
            <i class="fas fa-plus-circle"></i> Add CR Contact
          </button>
        </form>
      </div>

      <div class="card" style="flex: 2; min-width: 400px;">
        <h3 style="margin-bottom: 16px;">CR Directory</h3>
        <div id="cr-list">
          <div style="padding:24px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> Loading directory...</div>
        </div>
      </div>
    </div>
  `;

  const addForm = el.querySelector('#add-cr-form');
  const listEl = el.querySelector('#cr-list');

  const deptNames = {
    '01': 'Civil', '02': 'EEE', '03': 'Mechanical', '04': 'CSE',
    '05': 'URP', '06': 'Arch', '07': 'PME', '08': 'ETE',
    '09': 'MIE', '10': 'WRE', '11': 'BME', '12': 'MME'
  };

  async function loadCRs() {
    try {
      const res = await apiGetAdminCRs();
      if (!res.success) throw new Error('Failed to load');

      if (res.cr_contacts.length === 0) {
        listEl.innerHTML = '<div style="color:var(--text-tertiary); text-align:center; padding: 24px;">No CRs added yet.</div>';
        return;
      }

      listEl.innerHTML = `
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
              <thead>
                <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
                  <th style="padding: 12px 16px;">Name & Position</th>
                  <th style="padding: 12px 16px;">Dept & Batch</th>
                  <th style="padding: 12px 16px;">Contact</th>
                  <th style="padding: 12px 16px; text-align: right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${res.cr_contacts.map(c => `
                  <tr style="border-bottom: 1px solid var(--border-subtle);">
                    <td style="padding: 12px 16px;">
                        <div style="font-weight: 500;">${c.name}</div>
                        <div style="font-size: 11px; color: var(--text-tertiary);">${c.position}</div>
                    </td>
                    <td style="padding: 12px 16px; color: var(--text-secondary);">
                        ${deptNames[c.department_code] || c.department_code} '${c.batch}
                    </td>
                    <td style="padding: 12px 16px;">
                        <div style="font-size: 13px;">${c.phone_number}</div>
                        ${c.email ? `<div style="font-size: 11px; color: var(--text-tertiary);">${c.email}</div>` : ''}
                    </td>
                    <td style="padding: 12px 16px; text-align: right;">
                      <button class="btn btn-sm btn-ghost action-delete-cr" data-id="${c.id}" title="Delete"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;

      listEl.querySelectorAll('.action-delete-cr').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm("Are you sure you want to delete this CR?")) return;
          try {
            const dr = await apiDeleteCR(btn.dataset.id);
            if (dr.success) {
              showToast('CR removed');
              loadCRs();
            }
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      listEl.innerHTML = `<span style="color:var(--danger)">${err.message}</span>`;
    }
  }

  loadCRs();

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = addForm.querySelector('button');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';

    try {
      const department_code = el.querySelector('#cr-dept').value;
      const batch = el.querySelector('#cr-batch').value;
      const name = el.querySelector('#cr-name').value;
      const phone_number = el.querySelector('#cr-phone').value;
      const email = el.querySelector('#cr-email').value;
      const facebook_link = el.querySelector('#cr-facebook').value;
      const position = el.querySelector('#cr-position').value;

      const res = await apiAddCR({ department_code, batch, name, phone_number, email, facebook_link, position });
      if (res.success) {
        showToast('CR added successfully');
        addForm.reset();
        loadCRs();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-plus-circle"></i> Add CR Contact';
    }
  });
}

// ─── Section Manager ───
async function renderSectionManager(el) {
  el.innerHTML = `<div class="card"><div style="padding:24px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> Loading section rules...</div></div>`;

  try {
    const data = await apiGetSectionRules();
    if (!data.success) throw new Error('Failed to load');

    const rules = data.rules || [];

    let html = `
      <div class="card" style="padding: 0; overflow-x: auto;">
        <div style="padding: 16px 16px 0; display:flex; justify-content:space-between; align-items:center;">
          <h3><i class="fas fa-sitemap" style="color:var(--accent-primary)"></i> Section Rules</h3>
          <p style="color:var(--text-secondary); font-size:13px;">Edit roll ranges for each department section. Changes take effect on next student login.</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px; margin-top: 12px;">
          <thead>
            <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
              <th style="padding: 12px 16px;">Department</th>
              <th style="padding: 12px 16px;">Section</th>
              <th style="padding: 12px 16px;">Roll Start</th>
              <th style="padding: 12px 16px;">Roll End</th>
              <th style="padding: 12px 16px; text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
    `;

    for (const r of rules) {
      html += `
        <tr style="border-bottom: 1px solid var(--border-subtle);" data-id="${r.id}">
          <td style="padding: 12px 16px; font-weight: 500;">${r.department_name || r.department_code}</td>
          <td style="padding: 12px 16px;">
            <input type="text" class="form-input section-edit" data-field="section" value="${r.section}" style="width:60px; padding:4px 8px;" />
          </td>
          <td style="padding: 12px 16px;">
            <input type="number" class="form-input section-edit" data-field="roll_start" value="${r.roll_start}" style="width:80px; padding:4px 8px;" />
          </td>
          <td style="padding: 12px 16px;">
            <input type="number" class="form-input section-edit" data-field="roll_end" value="${r.roll_end}" style="width:80px; padding:4px 8px;" />
          </td>
          <td style="padding: 12px 16px; text-align: right;">
            <button class="btn btn-sm btn-ghost action-save-rule" data-id="${r.id}" title="Save"><i class="fas fa-save" style="color:var(--success)"></i></button>
            <button class="btn btn-sm btn-ghost action-delete-rule" data-id="${r.id}" title="Delete"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
          </td>
        </tr>
      `;
    }

    html += `</tbody></table></div>`;
    el.innerHTML = html;

    // Save handlers
    el.querySelectorAll('.action-save-rule').forEach(btn => {
      btn.addEventListener('click', async () => {
        const row = btn.closest('tr');
        const id = btn.dataset.id;
        const section = row.querySelector('[data-field="section"]').value;
        const roll_start = parseInt(row.querySelector('[data-field="roll_start"]').value);
        const roll_end = parseInt(row.querySelector('[data-field="roll_end"]').value);

        try {
          const res = await apiUpdateSectionRule(id, { section, roll_start, roll_end });
          if (res.success) showToast('Section rule updated');
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Delete handlers
    el.querySelectorAll('.action-delete-rule').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this section rule?')) return;
        try {
          const res = await apiDeleteSectionRule(btn.dataset.id);
          if (res.success) {
            showToast('Rule deleted');
            renderSectionManager(el);
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

  } catch (err) {
    el.innerHTML = `<div class="card"><div style="padding:24px;color:var(--danger)">Error: ${err.message}</div></div>`;
  }
}

// ─── Users Manager ───
async function renderUsersManager(el, page = 1, search = '') {
  el.innerHTML = `<div class="card"><div style="padding:24px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> Loading users...</div></div>`;

  try {
    const data = await apiGetUsers(page, 25, search);
    if (!data.success) throw new Error('Failed to load');

    const users = data.users || [];
    const { total, totalPages } = data;

    let html = `
      <div class="card" style="padding: 0; overflow-x: auto;">
        <div style="padding: 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <h3><i class="fas fa-users" style="color:var(--accent-primary)"></i> All Users (${total})</h3>
          <div style="display:flex; gap:8px; align-items:center;">
            <input type="text" class="form-input" id="users-search" placeholder="Search users..." value="${search}" style="width:200px; padding:6px 10px; font-size:13px;" />
          </div>
        </div>
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
          <thead>
            <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
              <th style="padding: 10px 12px;">Name</th>
              <th style="padding: 10px 12px;">Email</th>
              <th style="padding: 10px 12px;">Batch</th>
              <th style="padding: 10px 12px;">Department</th>
              <th style="padding: 10px 12px;">Roll</th>
              <th style="padding: 10px 12px;">Section</th>
              <th style="padding: 10px 12px;">Role</th>
              <th style="padding: 10px 12px;">Joined</th>
            </tr>
          </thead>
          <tbody>
    `;

    for (const u of users) {
      const roleColor = u.role === 'admin' ? 'var(--danger)' : 'var(--text-secondary)';
      const joinDate = u.created_at ? new Date(u.created_at).toLocaleDateString() : '-';
      html += `
        <tr style="border-bottom: 1px solid var(--border-subtle);">
          <td style="padding: 10px 12px; font-weight: 500;">${u.name}</td>
          <td style="padding: 10px 12px; color: var(--text-secondary); font-size: 12px;">${u.email}</td>
          <td style="padding: 10px 12px;">${u.batch || '-'}</td>
          <td style="padding: 10px 12px;">${u.department || '-'}</td>
          <td style="padding: 10px 12px;">${u.roll || '-'}</td>
          <td style="padding: 10px 12px;">${u.section || '-'}</td>
          <td style="padding: 10px 12px; font-weight: 600; color: ${roleColor}; text-transform: uppercase; font-size: 11px;">${u.role || 'student'}</td>
          <td style="padding: 10px 12px; color: var(--text-tertiary); font-size: 12px;">${joinDate}</td>
        </tr>
      `;
    }

    html += `</tbody></table>`;

    // Pagination controls
    if (totalPages > 1) {
      html += `
        <div style="padding: 12px 16px; display:flex; justify-content:space-between; align-items:center; border-top: 1px solid var(--border-subtle); font-size: 13px; color: var(--text-secondary);">
          <span>Page ${page} of ${totalPages} · ${total} users</span>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-ghost btn-sm" id="users-prev" ${page <= 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i> Previous</button>
            <button class="btn btn-ghost btn-sm" id="users-next" ${page >= totalPages ? 'disabled' : ''}>Next <i class="fas fa-chevron-right"></i></button>
          </div>
        </div>
      `;
    }

    html += `</div>`;
    el.innerHTML = html;

    // Pagination handlers
    el.querySelector('#users-prev')?.addEventListener('click', () => renderUsersManager(el, page - 1, search));
    el.querySelector('#users-next')?.addEventListener('click', () => renderUsersManager(el, page + 1, search));

    // Search handler (debounced)
    let searchTimeout;
    el.querySelector('#users-search')?.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => renderUsersManager(el, 1, e.target.value.trim()), 400);
    });

  } catch (err) {
    el.innerHTML = `<div class="card"><div style="padding:24px;color:var(--danger)">Error: ${err.message}</div></div>`;
  }
}

// ─── Drive Mapping Manager ───
async function renderDriveMapping(el) {
  el.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:24px;">
      <div class="card" style="flex: 1; min-width: 300px;">
        <h3 style="margin-bottom: 16px;"><i class="fas fa-hdd" style="color:var(--accent-primary)"></i> Map Drive Folder</h3>
        <form id="add-mapping-form">
          <div class="form-group">
            <label class="form-label">Department</label>
            <select class="form-input" id="map-dept" required>
              <option value="01">Civil (01)</option>
              <option value="02">EEE (02)</option>
              <option value="03" selected>Mechanical (03)</option>
              <option value="04">CSE (04)</option>
              <option value="05">URP (05)</option>
              <option value="06">Architecture (06)</option>
              <option value="07">PME (07)</option>
              <option value="08">ETE (08)</option>
              <option value="09">MIE (09)</option>
              <option value="10">WRE (10)</option>
              <option value="11">BME (11)</option>
              <option value="12">MME (12)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Batch</label>
            <input type="text" class="form-input" id="map-batch" required placeholder="e.g., 24" />
          </div>
          <div class="form-group">
            <label class="form-label">Semester</label>
            <select class="form-input" id="map-sem" required>
              <option value="L1T1">L1T1</option>
              <option value="L1T2">L1T2</option>
              <option value="L2T1">L2T1</option>
              <option value="L2T2">L2T2</option>
              <option value="L3T1">L3T1</option>
              <option value="L3T2">L3T2</option>
              <option value="L4T1">L4T1</option>
              <option value="L4T2">L4T2</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Google Drive Folder URL</label>
            <input type="url" class="form-input" id="map-url" required placeholder="https://drive.google.com/drive/folders/..." />
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%">
            <i class="fas fa-plus-circle"></i> Add Mapping
          </button>
        </form>
      </div>

      <div class="card" style="flex: 2; min-width: 400px; display: flex; flex-direction: column;">
        <h3 style="margin-bottom: 16px;"><i class="fas fa-list" style="color:var(--accent-primary)"></i> Drive Mappings</h3>
        <div id="mappings-list" style="flex:1; max-height: 600px; overflow-y: auto;">
          <div style="padding:24px;text-align:center;"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
        </div>
      </div>
    </div>
  `;

  const addForm = el.querySelector('#add-mapping-form');
  const listEl = el.querySelector('#mappings-list');

  async function loadMappings() {
    try {
      const res = await apiGetDriveMappings();
      if (!res.success) throw new Error('Failed to load');

      if (res.mappings.length === 0) {
        listEl.innerHTML = '<div style="color:var(--text-tertiary); text-align:center; padding: 24px;"><i class="fas fa-inbox" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:8px"></i>No mappings yet.</div>';
        return;
      }

      listEl.innerHTML = `
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
          <thead>
            <tr style="background: var(--bg-tertiary); border-bottom: 2px solid var(--border-subtle); color: var(--text-secondary);">
              <th style="padding: 12px 16px;">Target</th>
              <th style="padding: 12px 16px;">Semester</th>
              <th style="padding: 12px 16px;">Files</th>
              <th style="padding: 12px 16px;">Last Synced</th>
              <th style="padding: 12px 16px; text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${res.mappings.map(m => `
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 12px 16px;">
                  <span style="font-weight: 500;">${m.department_name || 'Dept ' + m.department_id}</span><br>
                  <span style="font-size: 12px; color: var(--text-secondary);">Batch ${m.batch}</span>
                </td>
                <td style="padding: 12px 16px; font-weight: 600;">${m.semester}</td>
                <td style="padding: 12px 16px;">${m.file_count || 0}</td>
                <td style="padding: 12px 16px; font-size: 12px; color: var(--text-secondary);">${m.last_synced_at ? new Date(m.last_synced_at).toLocaleString() : 'Never'}</td>
                <td style="padding: 12px 16px; text-align: right;">
                  <button class="btn btn-sm btn-ghost action-sync-mapping" data-id="${m.id}" title="Sync"><i class="fas fa-sync" style="color:var(--accent-primary)"></i></button>
                  <button class="btn btn-sm btn-ghost action-delete-mapping" data-id="${m.id}" title="Delete"><i class="fas fa-trash" style="color:var(--danger)"></i></button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      // Sync handlers — with auto-retry for resumable sync
      listEl.querySelectorAll('.action-sync-mapping').forEach(btn => {
        btn.addEventListener('click', async () => {
          btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
          btn.disabled = true;
          try {
            let resume = false;
            let totalFiles = 0;
            let attempt = 0;
            const maxAttempts = 10; // Safety limit

            while (attempt < maxAttempts) {
              attempt++;
              const sr = await apiSyncDriveMapping(btn.dataset.id, resume);

              if (sr.status === 'partial') {
                totalFiles = sr.filesDiscovered || 0;
                const remaining = sr.foldersRemaining || 0;
                btn.title = `Syncing... ${totalFiles} files found, ${remaining} folders left`;
                showToast(`Sync in progress: ${totalFiles} files, ${remaining} folders remaining. Auto-resuming...`, 'info');
                resume = true; // Next call will resume
                await new Promise(r => setTimeout(r, 1000)); // Brief pause
                continue;
              }

              // Complete
              totalFiles = sr.filesInserted || sr.filesDiscovered || sr.total || 0;
              showToast(`Sync complete: ${totalFiles} files stored`);
              break;
            }

            loadMappings();
          } catch (err) { showToast(err.message, 'error'); }
          btn.innerHTML = '<i class="fas fa-sync" style="color:var(--accent-primary)"></i>';
          btn.disabled = false;
        });
      });

      listEl.querySelectorAll('.action-delete-mapping').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this mapping and all synced files?')) return;
          try {
            const dr = await apiDeleteDriveMapping(btn.dataset.id);
            if (dr.success) { showToast('Mapping deleted'); loadMappings(); }
          } catch (err) { showToast(err.message, 'error'); }
        });
      });
    } catch (err) {
      listEl.innerHTML = '<span style="color:var(--danger)">' + err.message + '</span>';
    }
  }

  loadMappings();

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = addForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';

    try {
      const url = el.querySelector('#map-url').value;
      const folderIdMatch = url.match(/[-\w]{25,}/);
      if (!folderIdMatch) throw new Error('Invalid Google Drive Folder URL. Could not find Folder ID.');

      const data = {
        department_id: el.querySelector('#map-dept').value,
        batch: el.querySelector('#map-batch').value,
        semester: el.querySelector('#map-sem').value,
        folder_id: folderIdMatch[0]
      };

      const res = await apiAddDriveMapping(data);
      if (res.success) {
        showToast('Mapping added! Click Sync to load files.');
        el.querySelector('#map-url').value = '';
        loadMappings();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-plus-circle"></i> Add Mapping';
    }
  });
}
