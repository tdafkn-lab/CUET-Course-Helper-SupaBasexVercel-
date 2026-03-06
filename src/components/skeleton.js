// ============================================
// Skeleton Loading Components
// ============================================

export function createCardSkeleton(count = 3) {
    return Array.from({ length: count }, () => `
    <div class="card" style="animation:none">
      <div class="skeleton skeleton-text" style="width:40%"></div>
      <div style="height:12px"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text short"></div>
      <div style="height:8px"></div>
      <div class="skeleton skeleton-text micro"></div>
    </div>
  `).join('');
}

export function createFileSkeleton(count = 5) {
    return Array.from({ length: count }, () => `
    <div class="file-item" style="border:none">
      <div class="skeleton skeleton-avatar"></div>
      <div class="file-info" style="width:100%">
        <div class="skeleton skeleton-text" style="width:70%"></div>
        <div class="skeleton skeleton-text micro" style="margin-top:6px"></div>
      </div>
    </div>
  `).join('');
}

export function createWidgetSkeleton(count = 4) {
    return Array.from({ length: count }, () => `
    <div class="widget" style="animation:none">
      <div class="skeleton skeleton-text micro"></div>
      <div style="height:12px"></div>
      <div class="skeleton" style="height:36px;width:60%"></div>
      <div style="height:8px"></div>
      <div class="skeleton skeleton-text short"></div>
    </div>
  `).join('');
}

export function showSkeletonThenContent(container, skeletonHTML, renderContent, delay = 400) {
    container.innerHTML = skeletonHTML;
    setTimeout(() => {
        renderContent();
    }, delay);
}
