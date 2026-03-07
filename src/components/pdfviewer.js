// ============================================
// PDF Viewer Component — Embedded Document Viewer
// ============================================

import { toggleBookmark, isBookmarked, setLastOpened, addRecentlyViewed } from '../utils/storage.js';

let viewerElement = null;

export function createPDFViewer() {
  const panel = document.createElement('div');
  panel.className = 'pdf-viewer-panel';
  panel.id = 'pdf-viewer-panel';

  panel.innerHTML = `
    <div class="pdf-viewer-header">
      <span class="pdf-viewer-title" id="pdf-viewer-title">Document Viewer</span>
      <div class="pdf-viewer-actions">
        <a class="btn btn-ghost btn-icon" id="pdf-open-ext" title="Open in New Tab" target="_blank" style="display:none;color:inherit;text-decoration:none;">
          <i class="fas fa-external-link-alt"></i>
        </a>
        <button class="btn btn-ghost btn-icon" id="pdf-bookmark" title="Bookmark">
          <i class="far fa-bookmark"></i>
        </button>
        <button class="btn btn-ghost btn-icon" id="pdf-fullscreen" title="Fullscreen">
          <i class="fas fa-expand"></i>
        </button>
        <button class="btn btn-ghost btn-icon" id="pdf-close" title="Close">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
    <div class="pdf-viewer-body" id="pdf-viewer-body">
      <div class="empty-state">
        <i class="fas fa-file-pdf empty-state-icon"></i>
        <div class="empty-state-title">No document selected</div>
        <div class="empty-state-text">Click on a file to view it here</div>
      </div>
    </div>
  `;

  // Overlay
  const overlay = document.createElement('div');
  overlay.className = 'pdf-overlay';
  overlay.id = 'pdf-overlay';

  // Close viewer
  const closeViewer = () => {
    panel.classList.remove('open');
    overlay.classList.remove('visible');
  };

  panel.querySelector('#pdf-close').addEventListener('click', closeViewer);
  overlay.addEventListener('click', closeViewer);

  // Fullscreen
  const fullscreenBtn = panel.querySelector('#pdf-fullscreen');
  const fullscreenIcon = fullscreenBtn.querySelector('i');

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      if (panel.requestFullscreen) {
        panel.requestFullscreen();
      } else if (panel.webkitRequestFullscreen) { /* Safari */
        panel.webkitRequestFullscreen();
      } else if (panel.msRequestFullscreen) { /* IE11 */
        panel.msRequestFullscreen();
      }

      // Also expand visually in DOM as fallback for browsers that don't support full API well
      panel.style.width = '100%';
      fullscreenIcon.classList.replace('fa-expand', 'fa-compress');
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) { /* Safari */
        document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) { /* IE11 */
        document.msExitFullscreen();
      }

      panel.style.width = '';
      fullscreenIcon.classList.replace('fa-compress', 'fa-expand');
    }
  });

  // Listen for native escape key exits to reset icon
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      panel.style.width = '';
      fullscreenIcon.classList.replace('fa-compress', 'fa-expand');
    }
  });

  viewerElement = { panel, overlay };
  return { panel, overlay };
}

export function openPDFViewer(file) {
  if (!viewerElement) return;

  const { panel, overlay } = viewerElement;
  const title = panel.querySelector('#pdf-viewer-title');
  const body = panel.querySelector('#pdf-viewer-body');
  const bookmarkBtn = panel.querySelector('#pdf-bookmark');

  title.textContent = file.name;

  // Track file
  addRecentlyViewed(file);
  setLastOpened(file);

  // Update bookmark icon
  const updateBookmarkIcon = () => {
    const icon = bookmarkBtn.querySelector('i');
    if (isBookmarked(file.id)) {
      icon.className = 'fas fa-bookmark';
      icon.style.color = 'var(--accent-primary)';
    } else {
      icon.className = 'far fa-bookmark';
      icon.style.color = '';
    }
  };
  updateBookmarkIcon();

  // Bookmark click
  bookmarkBtn.onclick = async () => {
    await toggleBookmark(file);
    updateBookmarkIcon();
    showToast(isBookmarked(file.id) ? 'Bookmarked!' : 'Bookmark removed');
  };

  let previewUrl;
  let extUrl;

  const openExtBtn = panel.querySelector('#pdf-open-ext');

  if (file.type === 'drive' && file.id) {
    // Drive file preview — use Google's preview embed
    const mime = (file.mimeType || '').toLowerCase();
    const name = (file.name || '').toLowerCase();

    extUrl = `https://drive.google.com/file/d/${file.id}/view`;

    // Check rigid DB mimetypes
    let isPreviewable = !mime || mime.includes('pdf') || mime.includes('presentation') ||
      mime.includes('powerpoint') || mime.includes('document') || mime.includes('word') ||
      mime.includes('spreadsheet') || mime.includes('image') || mime.includes('video') ||
      mime.includes('folder') || mime.includes('text') || mime.includes('csv') || mime.includes('json');

    // Fallback: If DB saved application/octet-stream, check literal file extension
    if (!isPreviewable) {
      const hasValidExt = /\.(pdf|txt|jpg|jpeg|png|bmp|gif|csv|rtf|docx|xlsx|pptx|doc|xls|ppt|json|xml|md)\s*$/i.test(name);
      if (hasValidExt) {
        isPreviewable = true;
      }
    }

    if (isPreviewable) {
      previewUrl = `https://drive.google.com/file/d/${file.id}/preview`;
    } else {
      // Unsupported MIME type
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:16px;">
          <i class="fas fa-file-alt" style="font-size:4rem;color:var(--text-tertiary);opacity:0.3;"></i>
          <div style="color:var(--text-secondary);font-size:16px;">Preview not available for this file type.</div>
          <a href="https://drive.google.com/file/d/${file.id}/view" target="_blank" class="btn btn-primary">
            <i class="fas fa-external-link-alt"></i> Open in Google Drive
          </a>
        </div>
      `;
      panel.classList.add('open');
      overlay.classList.add('visible');
      return;
    }
  } else {
    // Legacy mapping approach + Dashboard view Link approach
    previewUrl = file.viewLink || file.link;
    extUrl = previewUrl;
    if (previewUrl && previewUrl.includes('drive.google.com')) {
      if (previewUrl.includes('/view')) {
        previewUrl = previewUrl.replace('/view', '/preview');
      } else if (previewUrl.includes('/edit')) {
        previewUrl = previewUrl.replace('/edit', '/preview');
      }
    } else if (previewUrl && previewUrl.includes('docs.google.com')) {
      if (previewUrl.includes('/edit')) {
        previewUrl = previewUrl.replace('/edit', '/preview');
      }
    }
  }

  if (extUrl) {
    openExtBtn.href = extUrl;
    openExtBtn.style.display = 'inline-flex';
  } else {
    openExtBtn.style.display = 'none';
  }

  // Render viewer iframe
  body.innerHTML = `
    <iframe 
      src="${previewUrl || 'about:blank'}" 
      style="width:100%;height:100%;border:none;border-radius:var(--radius-md);"
      title="Document Viewer - ${file.name}"
      allow="autoplay"
    ></iframe>
  `;

  panel.classList.add('open');
  overlay.classList.add('visible');
}

export function closePDFViewer() {
  if (!viewerElement) return;
  viewerElement.panel.classList.remove('open');
  viewerElement.overlay.classList.remove('visible');
}

function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast toast-info';
  toast.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 300ms ease';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}
