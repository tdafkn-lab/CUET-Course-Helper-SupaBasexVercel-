// ============================================
// Community Page — Request, Report, Upload, Announcements
// ============================================

import { saveRequest, saveReport, saveUpload } from '../utils/storage.js';
import { showToast } from '../utils/ui.js';
import { apiGetAnnouncements } from '../utils/api.js';
import { navigate } from '../utils/router.js';

export function renderCommunity(container, params = {}) {
  const activeTab = params.tab || 'request';

  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Community</h1>
      <p class="page-subtitle">Contribute to the platform and stay updated</p>
    </div>
    <div class="tabs animate-fade-in">
      <button class="tab ${activeTab === 'request' ? 'active' : ''}" data-tab="request">Request File</button>
      <button class="tab ${activeTab === 'report' ? 'active' : ''}" data-tab="report">Report Link</button>
      <button class="tab ${activeTab === 'upload' ? 'active' : ''}" data-tab="upload">Upload</button>
      <button class="tab ${activeTab === 'announcements' ? 'active' : ''}" data-tab="announcements">Announcements</button>
    </div>
    <div id="community-content" class="animate-fade-in-up"></div>
  `;

  container.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      navigate('/community?tab=' + tab.dataset.tab);
    });
  });
  renderCommunityTab(container, activeTab);
}

function renderCommunityTab(container, tab) {
  const el = container.querySelector('#community-content');
  if (tab === 'request') renderRequestForm(el);
  else if (tab === 'report') renderReportForm(el);
  else if (tab === 'upload') renderUploadForm(el);
  else renderAnnouncements(el);
}

function renderRequestForm(el) {
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:4px"><i class="fas fa-file-circle-plus" style="color:var(--accent-primary);margin-right:8px"></i>Request a Resource</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Can't find what you need? Request it here.</p>
      <div class="form-group">
        <label class="form-label">Resource Title</label>
        <input type="text" class="form-input" id="req-title" placeholder="e.g. Digital Logic Design Notes"/>
      </div>
      <div class="form-group">
        <label class="form-label">Subject / Course</label>
        <input type="text" class="form-input" id="req-subject" placeholder="e.g. CSE 2101 - Data Structures"/>
      </div>
      <div class="form-group">
        <label class="form-label">Description (optional)</label>
        <textarea class="form-textarea" id="req-desc" placeholder="Additional details about what you need..."></textarea>
      </div>
      <button class="btn btn-primary" id="submit-req" style="width:100%">
        <i class="fas fa-paper-plane"></i> Submit Request
      </button>
    </div>
  `;

  el.querySelector('#submit-req').addEventListener('click', async () => {
    const title = el.querySelector('#req-title').value.trim();
    const subject = el.querySelector('#req-subject').value.trim();
    const desc = el.querySelector('#req-desc').value.trim();
    if (!title) { showToast('Please enter a resource title', 'error'); return; }

    const btn = el.querySelector('#submit-req');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    try {
      await saveRequest({ title, subject, description: desc });
      showToast('Request submitted successfully!', 'success');
      el.querySelector('#req-title').value = '';
      el.querySelector('#req-subject').value = '';
      el.querySelector('#req-desc').value = '';
    } catch (err) {
      showToast(err.message || 'Failed to submit request', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  });
}

function renderReportForm(el) {
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:4px"><i class="fas fa-flag" style="color:var(--warning);margin-right:8px"></i>Report Broken Link</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Found a broken or incorrect resource? Let us know.</p>
      <div class="form-group">
        <label class="form-label">File/Resource Name</label>
        <input type="text" class="form-input" id="rep-name" placeholder="Name of the broken resource"/>
      </div>
      <div class="form-group">
        <label class="form-label">Issue Type</label>
        <select class="form-select" id="rep-type">
          <option>Broken download link</option>
          <option>Incorrect content</option>
          <option>Corrupted file</option>
          <option>Wrong subject/category</option>
          <option>Other</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Details</label>
        <textarea class="form-textarea" id="rep-details" placeholder="Describe the issue..."></textarea>
      </div>
      <button class="btn btn-primary" id="submit-rep" style="width:100%">
        <i class="fas fa-flag"></i> Submit Report
      </button>
    </div>
  `;

  el.querySelector('#submit-rep').addEventListener('click', async () => {
    const name = el.querySelector('#rep-name').value.trim();
    const type = el.querySelector('#rep-type').value;
    const details = el.querySelector('#rep-details').value.trim();
    if (!name) { showToast('Please enter the resource name', 'error'); return; }

    const btn = el.querySelector('#submit-rep');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    try {
      await saveReport({ name, issueType: type, details });
      showToast('Report submitted. Thank you!', 'success');
      el.querySelector('#rep-name').value = '';
      el.querySelector('#rep-details').value = '';
    } catch (err) {
      showToast(err.message || 'Failed to submit report', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  });
}

function renderUploadForm(el) {
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:4px"><i class="fas fa-cloud-upload-alt" style="color:var(--success);margin-right:8px"></i>Upload Materials</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Share study materials with fellow students.</p>
      <div class="form-group">
        <label class="form-label">Material Title</label>
        <input type="text" class="form-input" id="up-title" placeholder="e.g. Lecture Notes - Week 5"/>
      </div>
      <div class="form-group">
        <label class="form-label">Subject / Course</label>
        <input type="text" class="form-input" id="up-subject" placeholder="e.g. Mathematics III"/>
      </div>
      <div class="form-group">
        <label class="form-label">Material Link (Google Drive, Dropbox, etc.)</label>
        <input type="url" class="form-input" id="up-link" placeholder="https://drive.google.com/..."/>
      </div>
      <div class="form-group">
        <label class="form-label">Type</label>
        <select class="form-select" id="up-type">
          <option>Lecture Notes</option>
          <option>Previous Year Questions</option>
          <option>Assignment Solution</option>
          <option>Formula Sheet</option>
          <option>Lab Report</option>
          <option>Other</option>
        </select>
      </div>
      <button class="btn btn-primary" id="submit-up" style="width:100%">
        <i class="fas fa-upload"></i> Submit Material
      </button>
    </div>
  `;

  el.querySelector('#submit-up').addEventListener('click', async () => {
    const title = el.querySelector('#up-title').value.trim();
    const subject = el.querySelector('#up-subject').value.trim();
    const link = el.querySelector('#up-link').value.trim();
    const type = el.querySelector('#up-type').value;
    if (!title || !link) { showToast('Please fill title and link', 'error'); return; }

    const btn = el.querySelector('#submit-up');
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    try {
      await saveUpload({ title, subject, link, materialType: type });
      showToast('Material submitted for review!', 'success');
      el.querySelector('#up-title').value = '';
      el.querySelector('#up-subject').value = '';
      el.querySelector('#up-link').value = '';
    } catch (err) {
      showToast(err.message || 'Failed to submit material', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  });
}

async function renderAnnouncements(el) {
  el.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px;max-width:700px;align-items:center;padding:40px">
      <i class="fas fa-circle-notch fa-spin" style="font-size:2rem;color:var(--accent-primary)"></i>
      <div style="color:var(--text-tertiary);margin-top:12px">Loading announcements...</div>
    </div>
  `;

  try {
    const res = await apiGetAnnouncements();
    const announcements = res.announcements || [];

    if (announcements.length === 0) {
      el.innerHTML = `
        <div style="padding:48px;text-align:center;color:var(--text-tertiary)">
          <i class="fas fa-bullhorn" style="font-size:3rem;margin-bottom:16px;opacity:0.5"></i>
          <h3>No Announcements Yet</h3>
          <p>Check back later for updates from admins.</p>
        </div>
      `;
      return;
    }

    el.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;max-width:700px">
        ${announcements.map((a, i) => {
      const priorityColors = { high: 'var(--danger)', normal: 'var(--accent-primary)', low: 'var(--text-tertiary)' };
      const priorityIcons = { high: 'fa-exclamation-circle', normal: 'fa-info-circle', low: 'fa-bell' };
      const color = priorityColors[a.priority] || priorityColors.normal;
      const icon = priorityIcons[a.priority] || priorityIcons.normal;
      return `
            <div class="card animate-fade-in-up stagger-${i + 1}" style="border-left:3px solid ${color}">
              <div style="display:flex;align-items:start;gap:12px">
                <i class="fas ${icon}" style="color:${color};margin-top:3px"></i>
                <div style="flex:1">
                  <div style="font-size:var(--font-sm);font-weight:600;color:var(--text-primary);margin-bottom:4px">${a.title}</div>
                  <p style="font-size:var(--font-sm);margin-bottom:8px">${a.content}</p>
                  <div style="font-size:var(--font-xs);color:var(--text-tertiary)"><i class="far fa-calendar"></i> ${a.date}</div>
                </div>
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;
  } catch (err) {
    el.innerHTML = `
      <div style="padding:48px;text-align:center;color:var(--danger)">
        <i class="fas fa-exclamation-triangle" style="font-size:3rem;margin-bottom:16px;"></i>
        <h3>Failed to load announcements</h3>
        <p>${err.message}</p>
        <button class="btn btn-primary" onclick="window.location.reload()" style="margin-top:16px">Retry</button>
      </div>
    `;
  }
}
