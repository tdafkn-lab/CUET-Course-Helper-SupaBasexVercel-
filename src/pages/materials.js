// ============================================
// Course Materials Page — Drive file browser
// ============================================

import { apiDriveBrowse, apiTrackView } from '../utils/api.js';
import { openPDFViewer } from '../components/pdfviewer.js';
import { isBookmarked, toggleBookmark } from '../utils/storage.js';
import { createFileSkeleton } from '../components/skeleton.js';

export async function renderMaterials(container, params = {}) {
  const { mappingId, folderId, folderName } = params;

  if (!mappingId) {
    container.innerHTML = `
      <div class="page-header animate-fade-in">
        <h1 class="page-title">Course Materials</h1>
        <p class="page-subtitle">Select a subject from the sidebar to browse files.</p>
      </div>
      <div class="empty-state">
        <i class="fa-solid fa-folder-open empty-state-icon"></i>
        <div class="empty-state-title">No subject selected</div>
        <div class="empty-state-text">Click on a subject folder in the sidebar to view its contents</div>
      </div>
    `;
    return;
  }

  // State
  const state = {
    mappingId,
    currentFolderId: folderId || null,
    breadcrumbs: [{ name: folderName || 'Root', folderId: folderId || null }],
    searchQuery: '',
    allFiles: []
  };

  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">${folderName || 'Course Materials'}</h1>
      <p class="page-subtitle" id="materials-subtitle">Loading...</p>
    </div>

    <!-- Breadcrumbs -->
    <div id="materials-breadcrumbs" style="margin-bottom: 20px; font-size: 14px; font-weight: 500; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;" class="animate-fade-in">
    </div>

    <!-- Search & Filter Bar -->
    <div style="display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap;align-items:center" class="animate-fade-in">
      <div class="search-bar" style="flex:1;min-width:200px;max-width:100%">
        <i class="fa-solid fa-magnifying-glass search-icon"></i>
        <input type="text" placeholder="Search files..." id="materials-search" />
      </div>
      <div style="display:flex;gap:8px" id="materials-filters">
        <button class="tag active" data-filter="all">All</button>
        <button class="tag" data-filter="new">Recently Added</button>
        <button class="tag" data-filter="popular">Popular</button>
        <button class="tag" data-filter="bookmarked">Bookmarked</button>
      </div>
    </div>
    <div id="files-list">
      ${createFileSkeleton(5)}
    </div>
  `;

  await loadFolder(container, state);
  setupSearch(container, state);
  setupFilters(container, state);
}

async function loadFolder(container, state) {
  const listEl = container.querySelector('#files-list');
  listEl.innerHTML = createFileSkeleton(5);

  try {
    const res = await apiDriveBrowse(state.mappingId, state.currentFolderId);
    if (!res.success) throw new Error('Failed to load');

    state.allFiles = res.files || [];
    const subtitle = container.querySelector('#materials-subtitle');
    if (subtitle) {
      const semester = res.semester || '';
      subtitle.textContent = semester + ' · ' + state.allFiles.length + ' items';
    }

    renderBreadcrumbs(container, state);
    renderFiles(container, state);
  } catch (err) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-exclamation-triangle empty-state-icon" style="color:var(--danger)"></i>
        <div class="empty-state-title">Failed to load</div>
        <div class="empty-state-text">${err.message}</div>
      </div>
    `;
  }
}

function renderBreadcrumbs(container, state) {
  const bcEl = container.querySelector('#materials-breadcrumbs');
  if (!bcEl) return;

  let html = '';
  state.breadcrumbs.forEach((bc, idx) => {
    if (idx > 0) {
      html += ' <i class="fas fa-chevron-right" style="font-size:10px;color:var(--text-tertiary);"></i> ';
    }
    const isLast = idx === state.breadcrumbs.length - 1;
    if (isLast) {
      html += '<span style="color:var(--text-primary)">' + bc.name + '</span>';
    } else {
      html += '<span class="bc-click" data-idx="' + idx + '" style="cursor:pointer;color:var(--text-secondary);transition:color 0.2s">' + (idx === 0 ? '<i class="fas fa-home"></i> ' : '') + bc.name + '</span>';
    }
  });
  bcEl.innerHTML = html;

  bcEl.querySelectorAll('.bc-click').forEach(el => {
    el.addEventListener('mouseenter', () => el.style.color = 'var(--text-primary)');
    el.addEventListener('mouseleave', () => el.style.color = 'var(--text-secondary)');
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx);
      state.breadcrumbs = state.breadcrumbs.slice(0, idx + 1);
      state.currentFolderId = state.breadcrumbs[idx].folderId;
      state.searchQuery = '';
      const si = container.querySelector('#materials-search');
      if (si) si.value = '';
      container.querySelectorAll('.tag').forEach(t => t.classList.remove('active'));
      container.querySelector('[data-filter="all"]')?.classList.add('active');
      loadFolder(container, state);
    });
  });
}

function renderFiles(container, state, filterFn = null) {
  const listEl = container.querySelector('#files-list');
  if (!listEl) return;

  let displayFiles = [...state.allFiles];

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    displayFiles = displayFiles.filter(f => f.file_name.toLowerCase().includes(q));
  }
  if (filterFn) {
    displayFiles = displayFiles.filter(filterFn);
  }

  // Sort: folders first, then alphabetically
  displayFiles.sort((a, b) => {
    if (a.is_folder && !b.is_folder) return -1;
    if (!a.is_folder && b.is_folder) return 1;
    return a.file_name.localeCompare(b.file_name);
  });

  if (displayFiles.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-folder-open empty-state-icon"></i>
        <div class="empty-state-title">No files found</div>
        <div class="empty-state-text">Try adjusting your search or filter criteria</div>
      </div>
    `;
    return;
  }

  listEl.innerHTML = displayFiles.map((file, i) => {
    const bookmarked = isBookmarked(file.file_id);
    const staggerClass = i < 10 ? 'animate-fade-in-up stagger-' + Math.min(i + 1, 6) : 'animate-fade-in';
    const isNew = file.updated_at && (new Date() - new Date(file.updated_at)) < (30 * 24 * 60 * 60 * 1000);
    const isPopular = (file.views || 0) > 100;

    const iconInfo = getIconClass(file);

    const dateStr = file.updated_at ? file.updated_at.split('T')[0] || file.updated_at.substring(0, 10) : '';

    return `
      <div class="file-item ${staggerClass}" data-index="${i}">
        <div class="file-icon ${iconInfo.cls}" ${file.is_folder ? 'style="background:var(--bg-tertiary);color:var(--text-secondary);"' : ''}>
          <i class="fa-solid ${iconInfo.icon}"></i>
        </div>
        <div class="file-info">
          <div class="file-name" ${file.is_folder ? 'style="font-weight:600;"' : ''}>${file.file_name}</div>
          <div class="file-meta">
            ${file.is_folder ? '<span>' + (file.child_count || '') + ' items</span>' : (file.file_size ? '<span>' + file.file_size + '</span>' : '')}
            ${dateStr ? '<span>·</span><span>' + dateStr + '</span>' : ''}
            ${!file.is_folder && file.views ? '<span>·</span><span><i class="fas fa-eye" style="font-size:0.6rem"></i> ' + file.views + '</span>' : ''}
          </div>
        </div>
        <div style="display:flex;gap:4px;align-items:center">
          ${isNew && !file.is_folder ? '<span class="badge badge-new">New</span>' : ''}
          ${isPopular && !file.is_folder ? '<span class="badge badge-popular">Popular</span>' : ''}
        </div>
        <div class="file-actions">
          ${!file.is_folder ? '<button class="btn btn-ghost btn-icon btn-sm bookmark-btn" title="' + (bookmarked ? 'Remove Bookmark' : 'Bookmark') + '"><i class="' + (bookmarked ? 'fas' : 'far') + ' fa-bookmark" style="' + (bookmarked ? 'color:var(--accent-primary)' : '') + '"></i></button>' : '<i class="fas fa-chevron-right" style="color:var(--text-tertiary);margin-right:8px;"></i>'}
        </div>
      </div>
    `;
  }).join('');

  // Item click handlers
  listEl.querySelectorAll('.file-item').forEach(el => {
    el.addEventListener('click', (e) => {
      const idx = parseInt(el.dataset.index);
      const item = displayFiles[idx];

      if (e.target.closest('.bookmark-btn')) {
        handleBookmarkClick(e, item, el.querySelector('.bookmark-btn'));
        return;
      }

      if (item.is_folder) {
        state.breadcrumbs.push({ name: item.file_name, folderId: item.file_id });
        state.currentFolderId = item.file_id;
        state.searchQuery = '';
        const si = container.querySelector('#materials-search');
        if (si) si.value = '';
        container.querySelectorAll('.tag').forEach(t => t.classList.remove('active'));
        container.querySelector('[data-filter="all"]')?.classList.add('active');
        loadFolder(container, state);
      } else {
        // Track view
        apiTrackView(item.file_id).catch(() => { });
        openPDFViewer({ id: item.file_id, name: item.file_name, type: 'drive', mimeType: item.mime_type });
      }
    });
  });
}

function getIconClass(file) {
  if (file.is_folder) return { icon: 'fa-folder', cls: 'folder' };
  const m = (file.mime_type || '').toLowerCase();
  if (m.includes('pdf')) return { icon: 'fa-file-lines', cls: 'pdf' };
  if (m.includes('presentation') || m.includes('powerpoint')) return { icon: 'fa-file-powerpoint', cls: 'ppt' };
  if (m.includes('document') || m.includes('word')) return { icon: 'fa-file-word', cls: 'doc' };
  if (m.includes('image')) return { icon: 'fa-file-image', cls: 'image' };
  if (m.includes('video')) return { icon: 'fa-file-video', cls: 'video' };
  if (m.includes('spreadsheet') || m.includes('excel')) return { icon: 'fa-file-excel', cls: 'doc' };
  return { icon: 'fa-file', cls: 'other' };
}

async function handleBookmarkClick(e, file, btn) {
  e.stopPropagation();
  const bookmarkFile = { id: file.file_id, name: file.file_name, type: 'drive', mimeType: file.mime_type };
  const { added } = await toggleBookmark(bookmarkFile);
  const icon = btn.querySelector('i');
  icon.className = added ? 'fas fa-bookmark' : 'far fa-bookmark';
  icon.style.color = added ? 'var(--accent-primary)' : '';
  btn.title = added ? 'Remove Bookmark' : 'Bookmark';
}

function setupSearch(container, state) {
  const searchInput = container.querySelector('#materials-search');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    container.querySelectorAll('.tag').forEach(t => t.classList.remove('active'));
    container.querySelector('[data-filter="all"]').classList.add('active');
    renderFiles(container, state);
  });
}

function setupFilters(container, state) {
  container.querySelectorAll('.tag[data-filter]').forEach(tag => {
    tag.addEventListener('click', () => {
      container.querySelectorAll('.tag[data-filter]').forEach(t => t.classList.remove('active'));
      tag.classList.add('active');

      const filter = tag.dataset.filter;
      state.searchQuery = '';
      const si = container.querySelector('#materials-search');
      if (si) si.value = '';

      switch (filter) {
        case 'new':
          renderFiles(container, state, f => f.updated_at && (new Date() - new Date(f.updated_at)) < (30 * 24 * 60 * 60 * 1000) && !f.is_folder);
          break;
        case 'popular':
          renderFiles(container, state, f => (f.views || 0) > 100 && !f.is_folder);
          break;
        case 'bookmarked':
          renderFiles(container, state, f => isBookmarked(f.file_id) && !f.is_folder);
          break;
        default:
          renderFiles(container, state);
      }
    });
  });
}
