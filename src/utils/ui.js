// ============================================
// UI Utility — Toasts and global UI helpers
// ============================================

export function showToast(msg, type = 'info') {
    // Remove existing toast
    document.querySelector('.toast')?.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle',
        warning: 'fa-exclamation-triangle'
    };

    const icon = icons[type] || icons.info;
    toast.innerHTML = `<i class="fas ${icon}"></i> ${msg}`;
    document.body.appendChild(toast);

    // Fade in
    setTimeout(() => {
        toast.style.opacity = '1';
    }, 10);

    // Auto-remove
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

export function showError(msg) { showToast(msg, 'error'); }
export function showSuccess(msg) { showToast(msg, 'success'); }
export function showInfo(msg) { showToast(msg, 'info'); }
export function showWarning(msg) { showToast(msg, 'warning'); }
