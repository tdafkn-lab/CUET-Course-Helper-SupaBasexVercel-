// ============================================
// Sidebar Component — Collapsible with Accordion
// ============================================

import { getUser, logout } from '../utils/auth.js';
import { apiGetTodos, apiDeleteTodo, apiAddTodo, apiGetAnnouncements } from '../utils/api.js';
import { showToast } from '../utils/ui.js';

function isAdmin() {
  const user = getUser();
  return user && user.role === 'admin';
}

function getFileIcon(mimeType) {
  if (!mimeType) return 'fa-file';
  const m = mimeType.toLowerCase();
  if (m.includes('pdf')) return 'fa-file-pdf';
  if (m.includes('presentation') || m.includes('powerpoint')) return 'fa-file-powerpoint';
  if (m.includes('document') || m.includes('word')) return 'fa-file-word';
  if (m.includes('spreadsheet') || m.includes('excel')) return 'fa-file-excel';
  if (m.includes('image')) return 'fa-file-image';
  if (m.includes('video')) return 'fa-file-video';
  if (m.includes('folder')) return 'fa-folder';
  return 'fa-file';
}

export function createSidebar(onNavigate) {
  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';
  sidebar.id = 'sidebar';

  const user = getUser();
  const userName = user?.name || 'Student';
  const userEmail = user?.email || '';
  const userIdMatch = userEmail.match(/^u?([0-9]+)/i);
  const displayId = userIdMatch ? userIdMatch[1] : 'N/A';
  const displayBatch = user?.batch || '';
  const deptCode = user?.department_code || '';
  const deptName = user?.department || 'Student';
  let deptAcronym = deptName.length > 4 ? deptName.substring(0, 2).toUpperCase() : deptName.toUpperCase();
  const userSection = user?.section || '';
  const userRoll = user?.roll || '';
  const nameToAcronym = {
    'Civil Engineering': 'CE',
    'Electrical & Electronic Engineering': 'EEE',
    'Mechanical Engineering': 'ME',
    'Computer Science & Engineering': 'CSE',
    'Urban & Regional Planning': 'URP',
    'Architecture': 'ARCH',
    'Petroleum & Mining Engineering': 'PME',
    'Electronics & Telecommunication': 'ETE',
    'Mechatronics & Industrial Engineering': 'MIE',
    'Water Resources Engineering': 'WRE',
    'Biomedical Engineering': 'BME',
    'Materials & Metallurgical Engineering': 'MME'
  };
  if (nameToAcronym[deptName]) {
    deptAcronym = nameToAcronym[deptName];
  }

  // Department logo mapping
  const deptCodeToLogo = {
    '01': '/logos/ce.jpg',
    '02': '/logos/eee.jpg',
    '03': '/logos/me.jpg',
    '04': '/logos/cse.webp',
    '05': '/logos/urp.jpg',
    '06': '/logos/arch.webp',
    '07': '/logos/pme.webp',
    '08': '/logos/ete.png',
    '09': '/logos/mie.webp',
    '10': '/logos/wre.jpg',
    '11': '/logos/bme.webp',
    '12': '/logos/mme.jpg'
  };
  const logoSrc = deptCodeToLogo[deptCode] || '';

  let line1 = deptName.toUpperCase();
  let line2 = "";
  if (line1.endsWith(" ENGINEERING")) {
    line1 = line1.replace(" ENGINEERING", "");
    line2 = "ENGINEERING";
  } else if (line1 === "URBAN & REGIONAL PLANNING") {
    line1 = "URBAN & REGIONAL";
    line2 = "PLANNING";
  } else if (line1 === "ELECTRONICS & TELECOMMUNICATION") {
    line1 = "ELECTRONICS &";
    line2 = "TELECOM";
  }

  const logoTextHtml = line2 ? `${line1}<br><span style="color: var(--accent-primary);">${line2}</span>` : `<span style="display:flex;align-items:center;height:100%;">${line1}</span>`;

  const logoIconHtml = logoSrc
    ? `<img src="${logoSrc}" alt="${deptAcronym}" class="sidebar-logo-icon" style="width:36px;height:36px;border-radius:8px;object-fit:cover;" />`
    : `<div class="sidebar-logo-icon" style="background: var(--accent-gradient);">${deptAcronym}</div>`;

  sidebar.innerHTML = `
    <div class="sidebar-header">
      <div class="sidebar-logo" id="sidebar-logo">
        ${logoIconHtml}
        <div class="sidebar-logo-text" style="color: var(--accent-primary); font-weight: 800; font-size: 13px; line-height: 1.2;">
          ${logoTextHtml}
        </div>
      </div>
      <button class="sidebar-collapse-btn" id="sidebar-collapse" title="Collapse sidebar">
        <i class="fas fa-chevron-left"></i>
      </button>
    </div>
    <nav class="sidebar-body" id="sidebar-body">
      <!-- Dashboard -->
      <div class="sidebar-section">
        <button class="sidebar-nav-item nav-link-item" data-nav="dashboard">
          <i class="fas fa-home"></i>
          <span class="nav-text">Dashboard</span>
        </button>
      </div>

      <!-- Semesters (loaded async) -->
      <div class="sidebar-section" id="semesters-section">
        <div class="sidebar-section-title">Semesters</div>
        <div style="padding: 8px 16px; font-size: 11px; color: var(--text-tertiary);"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
      </div>

      <!-- Quick Access -->
      <div class="sidebar-section">
        <div class="sidebar-section-title">Quick Tasks</div>
        <div class="simple-todos-container" style="padding: 0 12px; margin-bottom: 8px;">
            <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                <input type="text" id="simple-todo-input" class="form-input" placeholder="Quick task..." style="flex:1; padding: 4px 8px; font-size: 12px; height: 28px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; color: var(--text-primary);">
                <button id="simple-todo-add" class="btn btn-primary" style="padding: 0 8px; height: 28px; width: 28px; min-height: 28px; min-width: 28px; font-size: 12px; display: flex; align-items: center; justify-content: center;">
                  <i class="fas fa-plus"></i>
                </button>
            </div>
            <div id="simple-todos-list" style="display: flex; flex-direction: column; gap: 4px; max-height: 150px; overflow-y: auto;">
                <div style="color:var(--text-tertiary); font-size:11px; text-align:center; padding: 8px 0;">Loading tasks...</div>
            </div>
        </div>
      </div>

      <!-- Tools -->
      <div class="sidebar-section">
        <div class="sidebar-section-title">Tools</div>
        <button class="sidebar-nav-item nav-link-item" data-nav="tools" data-tab="countdown">
          <i class="fas fa-clock"></i>
          <span class="nav-text">Exam Countdown</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="tools" data-tab="converter">
          <i class="fas fa-exchange-alt"></i>
          <span class="nav-text">Unit Converter</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="tools" data-tab="scientific">
          <i class="fas fa-square-root-variable"></i>
          <span class="nav-text">Scientific Calculator</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="tools" data-tab="grapher">
          <i class="fas fa-chart-area"></i>
          <span class="nav-text">Equation Grapher</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="calculators" data-tab="gpa">
          <i class="fas fa-calculator"></i>
          <span class="nav-text">GPA Calculator</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="calculators" data-tab="cgpa">
          <i class="fas fa-bullseye"></i>
          <span class="nav-text">CGPA Target</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="calculators" data-tab="marks">
          <i class="fas fa-chart-line"></i>
          <span class="nav-text">Required Marks</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="assessments">
          <i class="fas fa-clipboard-check"></i>
          <span class="nav-text">Assessments</span>
        </button>
      </div>
      
      ${isAdmin() ? `
      <!-- Admin Panel -->
      <div class="sidebar-section">
        <div class="sidebar-section-title" style="color:var(--accent-primary)">Admin Panel</div>
        <button class="sidebar-nav-item nav-link-item" data-nav="admin" data-tab="submissions">
          <i class="fas fa-table-list" style="color:var(--accent-primary)"></i>
          <span class="nav-text">Submissions</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="admin" data-tab="sections">
          <i class="fas fa-sitemap" style="color:var(--accent-primary)"></i>
          <span class="nav-text">Manage Sections</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="admin" data-tab="users">
          <i class="fas fa-users" style="color:var(--accent-primary)"></i>
          <span class="nav-text">View Users</span>
        </button>
      </div>` : ''}

      <!-- Directory -->
      <div class="sidebar-section">
        <div class="sidebar-section-title">Directory</div>
        <button class="sidebar-nav-item nav-link-item" data-nav="cr-directory">
          <i class="fas fa-address-book"></i>
          <span class="nav-text">CR Contacts</span>
        </button>
      </div>

      <!-- Community -->
      <div class="sidebar-section">
        <div class="sidebar-section-title">Community</div>
        <button class="sidebar-nav-item nav-link-item" data-nav="community" data-tab="request">
          <i class="fas fa-file-circle-plus"></i>
          <span class="nav-text">Request a File</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="community" data-tab="report">
          <i class="fas fa-flag"></i>
          <span class="nav-text">Report Broken Link</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="community" data-tab="upload">
          <i class="fas fa-cloud-upload-alt"></i>
          <span class="nav-text">Upload Materials</span>
        </button>
        <button class="sidebar-nav-item nav-link-item" data-nav="community" data-tab="announcements">
          <i class="fas fa-bullhorn"></i>
          <span class="nav-text">Announcements</span>
        </button>
      </div>
    </nav>

    <!-- Sidebar Footer with Credit & Logout -->
    <div class="sidebar-footer">
      <div style="padding: 10px 16px; border-top: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.2);">
        <div style="font-size: 0.65rem; color: var(--text-tertiary); line-height: 1.5; font-family: var(--font-mono);">
            <span style="opacity: 0.5;">{</span> 
            Created by <span style="color: var(--accent-primary); font-weight: 600;">Tahomid</span>
            <span style="opacity: 0.5;">}</span><br>
            <span style="color: var(--text-quaternary); font-size: 0.6rem; letter-spacing: 0.5px;">2403119@ME24</span>
        </div>
      </div>
      <div class="sidebar-credit" style="display:flex; align-items:center; gap:12px; padding:12px 16px; border-top: 1px solid rgba(255,255,255,0.05);">
        <div class="avatar-container" style="position:relative; cursor:pointer;" title="Click to change avatar">
            <img id="sidebar-avatar" src="${user?.avatar || `https://ui-avatars.com/api/?name=${userName}&background=random`}" style="width:36px; height:36px; border-radius:50%; object-fit:cover; border:2px solid var(--accent-primary);" />
            <div class="avatar-overlay" style="position:absolute; inset:0; background:rgba(0,0,0,0.5); border-radius:50%; display:flex; align-items:center; justify-content:center; opacity:0; transition:opacity 0.2s;">
                <i class="fas fa-camera" style="color:white; font-size:10px;"></i>
            </div>
            <input type="file" id="avatar-upload-input" accept="image/jpeg, image/png, image/webp" style="display:none;" />
        </div>
        <div>
            <span class="nav-text" style="font-size:0.75rem; font-weight:600; color:var(--text-primary); display:block;">${userName}</span>
            <span class="nav-text" style="font-size:0.6rem; color:var(--text-tertiary); display:block;">${deptName || 'Student'}${userSection ? ' · Section ' + userSection : ''}${userRoll ? ' · Roll ' + userRoll : ''}</span>
        </div>
      </div>
      <button class="sidebar-nav-item sidebar-logout-btn" id="sidebar-logout" style="margin-top: 4px;">
        <i class="fas fa-sign-out-alt"></i>
        <span class="nav-text">Logout</span>
      </button>
    </div>
  `;

  // Avatar hover effect
  const avatarContainer = sidebar.querySelector('.avatar-container');
  const avatarOverlay = sidebar.querySelector('.avatar-overlay');
  const avatarInput = sidebar.querySelector('#avatar-upload-input');
  const avatarImg = sidebar.querySelector('#sidebar-avatar');

  if (avatarContainer && avatarOverlay && avatarInput && avatarImg) {
    avatarContainer.addEventListener('mouseenter', () => avatarOverlay.style.opacity = '1');
    avatarContainer.addEventListener('mouseleave', () => avatarOverlay.style.opacity = '0');
    avatarContainer.addEventListener('click', () => {
      avatarInput.click();
    });

    avatarInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Check size (max ~2MB)
      if (file.size > 2 * 1024 * 1024) {
        const { showToast } = await import('../utils/ui.js');
        showToast('Image too large. Max 2MB.', 'error');
        return;
      }

      // Convert to Base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target.result;

        // Optimistically update UI
        avatarImg.src = base64String;
        // Update local user object
        const currentCookie = JSON.parse(localStorage.getItem('user_session') || '{}');
        if (currentCookie.user) {
          currentCookie.user.avatar = base64String;
          localStorage.setItem('user_session', JSON.stringify(currentCookie));
        }
        // Dispatch event to sync topbar
        window.dispatchEvent(new CustomEvent('avatarUpdated', { detail: base64String }));

        // Save to backend
        try {
          const { apiUploadAvatar } = await import('../utils/api.js');
          const { showToast } = await import('../utils/ui.js');
          const res = await apiUploadAvatar(base64String);
          if (res.success) showToast('Avatar updated');
        } catch (err) {
          const { showToast } = await import('../utils/ui.js');
          showToast('Failed to save avatar', 'error');
          // Revert if needed, but for now just show error
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // Load semesters from Drive files API
  (async () => {
    try {
      // CATCH and THROW to the outer block to trigger the UI error state, instead of swallowing it silently 
      const driveDataRes = await import('../utils/api.js')
        .then(m => m.apiGetDriveFiles())
        .catch(err => { throw new Error(err.message || 'Failed to fetch semesters'); });

      const semesters = driveDataRes && driveDataRes.success ? driveDataRes.semesters : [];

      const semSection = sidebar.querySelector('#semesters-section');
      if (!semSection) return;

      // Custom override for EEE department (02)
      if (deptCode === '02') {
        semSection.innerHTML = `
          <div class="sidebar-section-title">EEE Library</div>
          <a href="https://sites.google.com/view/ajmal-eee/eee-library?fbclid=IwZnRzaAPxYNhleHRuA2FlbQIxMQBzcnRjBmFwcF9pZAo2NjI4NTY4Mzc5AAEexk_QPiquueuQyv6R2Tj4jZklNWiOAix28nFhizF2_sh1FKTYpr5UpDKCePg_aem_Xx89a8iCcZCfElqHC2AbJA" target="_blank" style="text-decoration:none; display:block; margin: 0 8px;">
              <div class="sidebar-nav-item" style="padding:10px 12px; display:flex; align-items:center; gap:12px; border-radius:var(--radius-md); transition:all 0.2s; background:rgba(255,255,255,0.03);">
                  <i class="fas fa-external-link-alt" style="color:var(--accent-primary);"></i>
                  <span class="nav-text" style="color:var(--text-primary); font-size:var(--font-sm); font-weight:500;">Access Library Portal</span>
              </div>
          </a>
        `;
        return;
      }

      if (semesters.length === 0) {
        semSection.innerHTML = `
          <div class="sidebar-section-title">Semesters</div>
          <div style="padding: 8px 16px; font-size: 11px; color: var(--text-tertiary);">No resources available for your department yet.</div>
        `;
        return;
      }

      semSection.innerHTML = `
        <div class="sidebar-section-title">Semesters</div>
        ${semesters.map(sem => `
          <div class="accordion-item" data-semester="${sem.semester}">
            <button class="accordion-header sidebar-nav-item">
              <span style="display:flex;align-items:center;gap:8px">
                <i class="fas fa-graduation-cap"></i>
                <span class="nav-text">${sem.semester}</span>
              </span>
              <i class="fas fa-chevron-down accordion-icon"></i>
            </button>
            <div class="accordion-content">
              <div class="accordion-content-inner">
                ${sem.subjects.map(sub => `
                  <div class="sidebar-sub-item subject-folder-item" data-mapping="${sem.mappingId}" data-folder="${sub.file_id}" data-name="${sub.file_name}" style="cursor:pointer;">
                    <i class="fas fa-folder" style="font-size:0.65rem; color:var(--accent-primary)"></i>
                    ${sub.file_name}
                  </div>
                `).join('')}
                ${sem.fileCount > 0 ? `
                  <div class="sidebar-sub-item subject-folder-item" data-mapping="${sem.mappingId}" data-folder="" data-name="${sem.semester}" style="cursor:pointer;">
                    <i class="fas fa-file" style="font-size:0.65rem; color:var(--text-tertiary)"></i>
                    Uncategorized
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        `).join('')}
      `;

      // Bind accordion logic
      semSection.querySelectorAll('.accordion-header').forEach(header => {
        header.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = header.closest('.accordion-item');
          const wasActive = item.classList.contains('active');
          sidebar.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('active'));
          if (!wasActive) item.classList.add('active');
        });
      });

      // Subject folder clicks → navigate to materials page
      semSection.querySelectorAll('.subject-folder-item').forEach(item => {
        item.addEventListener('click', () => {
          const mappingId = item.dataset.mapping;
          const folderId = item.dataset.folder;
          const name = item.dataset.name;
          onNavigate('materials', { mappingId, folderId, folderName: name });
        });
      });
    } catch (err) {
      const semSection = sidebar.querySelector('#semesters-section');
      if (semSection) {
        semSection.innerHTML = `
          <div class="sidebar-section-title">Semesters</div>
          <div style="padding: 8px 16px; font-size: 11px; color: var(--danger);">Failed to load</div>
        `;
      }
    }
  })();

  // Nav link items — these are the actual navigation buttons (NOT accordion headers)
  sidebar.querySelectorAll('.nav-link-item[data-nav]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const nav = item.dataset.nav;
      const tab = item.dataset.tab || '';
      const type = item.dataset.type || '';

      // Clear announcements unread dot
      if (nav === 'community' && tab === 'announcements') {
        const dot = item.querySelector('.unread-dot');
        if (dot) {
          dot.remove();
          apiGetAnnouncements().then(r => {
            if (r.success && r.announcements.length > 0) {
              localStorage.setItem('lastReadAnnouncement', r.announcements[0].id);
            }
          });
        }
      }

      onNavigate(nav, { tab, type });
    });
  });

  // Logo click → reload page
  sidebar.querySelector('#sidebar-logo').addEventListener('click', () => {
    window.location.reload();
  });

  // Collapse button
  sidebar.querySelector('#sidebar-collapse').addEventListener('click', () => {
    document.querySelector('.app-layout').classList.toggle('sidebar-collapsed');
  });

  // Simple To-Do Logic
  const todoContainer = sidebar.querySelector('.simple-todos-container');
  if (todoContainer) {
    const todoInput = sidebar.querySelector('#simple-todo-input');
    const todoAddBtn = sidebar.querySelector('#simple-todo-add');
    const todoList = sidebar.querySelector('#simple-todos-list');

    const renderTodos = async () => {
      try {
        const data = await apiGetTodos();
        if (data.todos.length === 0) {
          todoList.innerHTML = '<div style="color:var(--text-tertiary); font-size:11px; text-align:center; padding: 4px 0; font-style:italic;">No pending tasks</div>';
          return;
        }
        todoList.innerHTML = data.todos.map(t => `
                <div class="simple-todo-item" style="display:flex; justify-content:space-between; align-items:center; background: rgba(0,0,0,0.2); padding: 6px 8px; border-radius: 4px; border-left: 2px solid var(--accent-primary);">
                    <div style="font-size: 11px; color: var(--text-primary); max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${t.text}">${t.text}</div>
                    <button class="btn btn-ghost btn-icon simple-todo-delete" data-id="${t.id}" style="width: 20px; height: 20px; min-height: 20px; padding: 0; color: var(--danger); opacity: 0.7;">
                        <i class="fas fa-times" style="font-size: 10px;"></i>
                    </button>
                </div>
            `).join('');

        todoList.querySelectorAll('.simple-todo-delete').forEach(btn => {
          btn.addEventListener('click', async (e) => {
            e.currentTarget.disabled = true;
            e.currentTarget.innerHTML = '<i class="fas fa-spinner fa-spin" style="font-size: 10px;"></i>';
            await apiDeleteTodo(e.currentTarget.dataset.id);
            renderTodos();
          });
        });
      } catch (e) {
        todoList.innerHTML = '<div style="color:var(--danger); font-size:11px; text-align:center; padding: 4px 0;">Failed to load</div>';
      }
    };

    const handleAdd = async () => {
      const text = todoInput.value.trim();
      if (!text) return;
      todoAddBtn.disabled = true;
      todoAddBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
      try {
        await apiAddTodo(text);
        todoInput.value = '';
        renderTodos();
      } catch (e) {
        showToast('Failed to add task', 'error');
      } finally {
        todoAddBtn.disabled = false;
        todoAddBtn.innerHTML = '<i class="fas fa-plus"></i>';
      }
    };

    todoAddBtn.addEventListener('click', handleAdd);
    todoInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleAdd();
    });

    renderTodos();
  }  // Logout button
  sidebar.querySelector('#sidebar-logout').addEventListener('click', () => {
    logout();
  });

  // Global Sync function
  function syncActiveSidebar() {
    let path = window.location.pathname.replace('/', '') || 'dashboard';
    let params = new URLSearchParams(window.location.search);
    let tab = params.get('tab') || '';
    let type = params.get('type') || '';

    // Set defaults if no tab is provided for a page
    if (path === 'calculators' && !tab) tab = 'gpa';
    if (path === 'tools' && !tab) tab = 'countdown';
    if (path === 'community' && !tab) tab = 'request';
    if (path === 'admin' && !tab) tab = 'submissions';

    let targetItem = null;
    sidebar.querySelectorAll('.nav-link-item').forEach(item => {
      let n = item.dataset.nav;
      let t = item.dataset.tab || '';
      let y = item.dataset.type || '';

      if (n === path) {
        if ((tab && t === tab) || (type && y === type) || (!tab && !type && !t && !y)) {
          targetItem = item;
        }
      }
    });

    if (targetItem) {
      clearActiveItems(sidebar);
      targetItem.classList.add('active');
      const accordion = targetItem.closest('.accordion-item');
      if (accordion) accordion.classList.add('active');
    }
  }

  window.addEventListener('routeChanged', syncActiveSidebar);
  window.addEventListener('popstate', syncActiveSidebar);
  setTimeout(syncActiveSidebar, 0); // initial sync

  // --- Announcements UI Notification & Popup ---
  setTimeout(async () => {
    try {
      const res = await apiGetAnnouncements();
      if (res.success && res.announcements.length > 0) {
        const latestInfo = res.announcements[0];
        const lastRead = localStorage.getItem('lastReadAnnouncement');

        if (latestInfo.id !== lastRead) {
          // 1. Add red dot to sidebar
          const commTab = sidebar.querySelector('[data-nav="community"][data-tab="announcements"] .nav-text');
          if (commTab && !commTab.querySelector('.unread-dot')) {
            commTab.innerHTML += ' <span class="unread-dot" style="display:inline-block;width:8px;height:8px;background:var(--danger);border-radius:50%;margin-left:6px;box-shadow:0 0 6px var(--danger);"></span>';
          }

          // 2. Show Popup Modal if not shown this session
          if (!sessionStorage.getItem('announcementPopupShown')) {
            sessionStorage.setItem('announcementPopupShown', 'true');

            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay visible';
            overlay.style.zIndex = '99999';

            let badgeColor = 'var(--accent-primary)';
            if (latestInfo.priority === 'High') badgeColor = 'var(--danger)';
            if (latestInfo.priority === 'Medium') badgeColor = 'var(--warning)';

            overlay.innerHTML = `
              <div class="modal-content animate-fade-in-up" style="max-width: 500px; padding: 24px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 16px;">
                      <div style="display:flex; align-items:center; gap: 8px;">
                          <i class="fas fa-bullhorn" style="color: ${badgeColor}; font-size: 20px;"></i>
                          <h2 style="margin:0; font-size: 18px;">New Announcement</h2>
                      </div>
                      <button class="btn btn-ghost btn-icon close-ann" style="color:var(--text-tertiary)">
                          <i class="fas fa-times"></i>
                      </button>
                  </div>
                  <div style="margin-bottom: 12px;">
                      <h3 style="margin:0 0 8px 0; font-size: 16px; color: var(--text-primary);">${latestInfo.title}</h3>
                      <span style="font-size: 11px; color: var(--text-tertiary);">${latestInfo.date} • ${latestInfo.priority}</span>
                  </div>
                  <div style="font-size: 14px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 24px; white-space: pre-wrap;">${latestInfo.content}</div>
                  
                  <button class="btn btn-primary" id="btn-read-ann" style="width:100%">Mark as Read</button>
              </div>
            `;

            document.body.appendChild(overlay);

            const closeModal = () => {
              overlay.classList.remove('visible');
              setTimeout(() => overlay.remove(), 300);
              localStorage.setItem('lastReadAnnouncement', latestInfo.id);
              const dot = sidebar.querySelector('.unread-dot');
              if (dot) dot.remove();
            };

            overlay.querySelector('.close-ann').addEventListener('click', () => {
              overlay.classList.remove('visible');
              setTimeout(() => overlay.remove(), 300);
            });

            overlay.querySelector('#btn-read-ann').addEventListener('click', closeModal);
          }
        }
      }
    } catch (e) { console.error('Failed to load announcements popup', e); }
  }, 1000);

  return sidebar;
}

function setActiveItem(sidebar, activeEl) {
  clearActiveItems(sidebar);
  activeEl.classList.add('active');
}

function clearActiveItems(sidebar) {
  sidebar.querySelectorAll('.sidebar-nav-item.active, .sidebar-sub-item.active').forEach(el => {
    el.classList.remove('active');
  });
}

export function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (sidebar) sidebar.classList.remove('mobile-open');
  if (overlay) overlay.classList.remove('visible');
}
