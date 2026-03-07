// ============================================
// Dashboard Page — Home with Widgets
// ============================================

import { getUser } from '../utils/auth.js';
import { getBookmarks, getRecentlyViewed, getLastOpened } from '../utils/storage.js';
import { apiGetRoutine } from '../utils/api.js';
import { createTodayClassesWidget, createNextClassWidget, createWeeklyRoutineWidget, startCountdownTimer } from '../components/widgets.js';
import { showSkeletonThenContent, createWidgetSkeleton } from '../components/skeleton.js';
import { openPDFViewer } from '../components/pdfviewer.js';
import { deleteRoutineOverride } from '../components/dashboardModals.js';
import { createFlappyWidget, initFlappyBird } from '../components/flappy.js';
import { createGroupChatWidget, initGroupChat } from '../components/groupChat.js';
import { showToast } from '../utils/ui.js';
import { navigate } from '../utils/router.js';

export async function renderDashboard(container) {
  const user = getUser();
  const fullName = user ? user.name : 'Student';
  const deptName = user?.department || '';
  const section = user?.section || '';
  const batch = user?.batch || '';

  const profileBadge = deptName
    ? `<span style="display:inline-flex;align-items:center;gap:6px;font-size:var(--font-xs);color:var(--accent-primary);background:rgba(56,189,248,0.1);padding:4px 10px;border-radius:20px;margin-left:8px;font-weight:500;">
        <i class="fas fa-id-badge"></i> ${deptName}${section ? ' · Section ' + section : ''}${batch ? ' · Batch ' + batch : ''}
      </span>`
    : '';

  // Show skeleton first
  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Welcome back, ${fullName} 👋 ${profileBadge}</h1>
      <p class="page-subtitle">Here's your academic overview for today</p>
    </div>
    <div class="widget-grid" id="widget-area">
      ${createWidgetSkeleton(3)}
    </div>
  `;

  // --- Android App Pull-to-Refresh Control ---
  // Only enable pull-to-refresh if the user is at the very top of the dashboard
  const updateAndroidSwipeRefresh = () => {
    if (window.Android && window.Android.enableSwipeRefresh) {
      window.Android.enableSwipeRefresh(container.scrollTop <= 5);
    }
  };

  if (container._androidScrollListener) {
    container.removeEventListener('scroll', container._androidScrollListener);
  }
  container._androidScrollListener = updateAndroidSwipeRefresh;
  container.addEventListener('scroll', container._androidScrollListener);
  updateAndroidSwipeRefresh(); // initial check
  // -------------------------------------------

  try {
    // Fetch routine non-blocking with 15-second timeout
    const fetchRoutineWithTimeout = Promise.race([
      apiGetRoutine(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Routine fetch timeout')), 15000))
    ]);

    const [routineRes] = await Promise.all([
      fetchRoutineWithTimeout.catch((err) => {
        console.warn('[Dashboard] Routine fetch failed or timed out:', err);
        return { success: true, routine: [], batch: user?.batch || '24', department: user?.department || 'Mechanical' };
      })
    ]);

    const routine = routineRes.routine || [];
    const batch = routineRes.batch || user?.batch || '24';
    const dept = routineRes.department || user?.department || 'Mechanical';

    const widgetArea = document.getElementById('widget-area');
    if (!widgetArea) return;

    // Render personalized widgets
    widgetArea.innerHTML = `
      ${createTodayClassesWidget(routine, batch)}
      ${createNextClassWidget(routine)}
    `;

    let stopCountdown = startCountdownTimer();

    // Game Row (Relocated to Upper Section)
    const gameArea = document.createElement('div');
    gameArea.style.marginTop = '24px';
    gameArea.innerHTML = `
      <h3 style="font-size:var(--font-lg);margin-bottom:16px;color:var(--text-primary)">Take a Break!</h3>
      <div style="max-width:600px; margin:0 auto;">
         ${createFlappyWidget()}
      </div>
    `;
    container.appendChild(gameArea);

    // Group Chat
    const chatArea = document.createElement('div');
    chatArea.style.marginTop = '24px';
    chatArea.innerHTML = `
      <h3 style="font-size:var(--font-lg);margin-bottom:16px;color:var(--text-primary)"><i class="fas fa-comments" style="color:var(--accent-primary);margin-right:6px;"></i>Department Chat</h3>
      <div style="max-width:600px; margin:0 auto;">
        ${createGroupChatWidget()}
      </div>
    `;
    container.appendChild(chatArea);

    // Quick Stats Row
    const statsRow = document.createElement('div');
    statsRow.className = 'widget-grid';
    statsRow.style.marginTop = '24px';

    const bookmarks = getBookmarks();
    const recentlyViewed = getRecentlyViewed();
    const lastOpened = getLastOpened();

    statsRow.innerHTML = `
      <div class="widget animate-fade-in-up" style="cursor:pointer" id="stat-bookmarks">
        <div class="widget-header">
          <i class="fas fa-bookmark" style="color:var(--accent-primary)"></i>
          <span class="widget-title">Bookmarked Files</span>
        </div>
        <div class="widget-value">${bookmarks.length}</div>
        <div class="widget-subtitle">Saved for later</div>
        ${bookmarks.length > 0 ? `
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">
            ${bookmarks.slice(0, 3).map(f => `
              <div class="file-item" style="padding:6px 8px" data-file-id="${f.id}" data-file-name="${f.name}" data-view-link="${f.view_link || f.viewLink || ''}">
                <div class="file-icon pdf" style="width:28px;height:28px;font-size:0.7rem"><i class="fas fa-file-pdf"></i></div>
                <div class="file-info">
                  <div class="file-name" style="font-size:var(--font-xs)">${f.name}</div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : '<div style="margin-top:8px;font-size:var(--font-xs);color:var(--text-tertiary)">No bookmarks yet</div>'}
      </div>

      <div class="widget animate-fade-in-up stagger-1">
        <div class="widget-header">
          <i class="fas fa-history" style="color:var(--accent-secondary)"></i>
          <span class="widget-title">Recently Viewed</span>
        </div>
        <div class="widget-value">${recentlyViewed.length}</div>
        <div class="widget-subtitle">Files accessed</div>
        ${recentlyViewed.length > 0 ? `
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">
            ${recentlyViewed.slice(0, 3).map(f => `
              <div class="file-item" style="padding:6px 8px" data-file-id="${f.id}" data-file-name="${f.name}" data-view-link="${f.view_link || f.viewLink || ''}">
                <div class="file-icon pdf" style="width:28px;height:28px;font-size:0.7rem"><i class="fas fa-file-pdf"></i></div>
                <div class="file-info">
                  <div class="file-name" style="font-size:var(--font-xs)">${f.name}</div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : '<div style="margin-top:8px;font-size:var(--font-xs);color:var(--text-tertiary)">No files viewed yet</div>'}
      </div>

      <div class="widget animate-fade-in-up stagger-2">
        <div class="widget-header">
          <i class="fas fa-book-open" style="color:var(--success)"></i>
          <span class="widget-title">Continue Reading</span>
        </div>
        ${lastOpened ? `
          <div style="margin-top:8px">
            <div class="file-item" style="padding:8px;background:var(--bg-tertiary);border-radius:var(--radius-md)" data-file-id="${lastOpened.id}" data-file-name="${lastOpened.name}" data-view-link="${lastOpened.view_link || lastOpened.viewLink || ''}">
              <div class="file-icon pdf"><i class="fa-solid fa-file-lines"></i></div>
              <div class="file-info">
                <div class="file-name">${lastOpened.name}</div>
                <div class="file-meta">Last opened</div>
              </div>
            </div>
          </div>
        ` : `
          <div style="margin-top:16px;text-align:center">
            <i class="fas fa-book" style="font-size:2rem;color:var(--text-tertiary);opacity:0.3"></i>
            <div style="margin-top:8px;font-size:var(--font-xs);color:var(--text-tertiary)">Open a file to continue reading</div>
          </div>
        `}
      </div>
    `;

    // Weekly routine
    const routineArea = document.createElement('div');
    routineArea.style.marginTop = '24px';
    routineArea.innerHTML = createWeeklyRoutineWidget(routine, batch, dept);

    // Campus Map
    const mapArea = document.createElement('div');
    mapArea.style.marginTop = '24px';
    mapArea.innerHTML = `
      <h3 style="font-size:var(--font-lg);margin-bottom:16px;color:var(--text-primary)">Campus Map</h3>
      <div class="card animate-fade-in-up" style="padding:0;overflow:hidden;border-radius:var(--radius-lg)">
        <img src="/cuet_map.jpg" alt="CUET Campus Map" style="width:100%;display:block;height:auto;" />
      </div>
    `;

    // Quick tools
    const toolsArea = document.createElement('div');
    toolsArea.style.marginTop = '24px';
    toolsArea.innerHTML = `
      <h3 style="font-size:var(--font-lg);margin-bottom:16px;color:var(--text-primary)">Quick Tools</h3>
      <div class="widget-grid">
        <div class="card animate-fade-in-up" style="cursor:pointer;text-align:center" data-quick-nav="calculators" data-quick-tab="gpa">
          <div class="card-icon" style="margin:0 auto 12px;background:rgba(56,189,248,0.1)"><i class="fas fa-calculator"></i></div>
          <div class="card-title" style="font-size:var(--font-sm)">GPA Calculator</div>
          <div class="card-subtitle">Calculate your semester GPA</div>
        </div>
        <div class="card animate-fade-in-up stagger-1" style="cursor:pointer;text-align:center" data-quick-nav="calculators" data-quick-tab="cgpa">
          <div class="card-icon" style="margin:0 auto 12px;background:rgba(129,140,248,0.1);color:var(--accent-tertiary)"><i class="fas fa-bullseye"></i></div>
          <div class="card-title" style="font-size:var(--font-sm)">CGPA Target</div>
          <div class="card-subtitle">Plan your academic goals</div>
        </div>
        <div class="card animate-fade-in-up stagger-2" style="cursor:pointer;text-align:center" data-quick-nav="tools" data-quick-tab="countdown">
          <div class="card-icon" style="margin:0 auto 12px;background:rgba(251,191,36,0.1);color:var(--warning)"><i class="fas fa-clock"></i></div>
          <div class="card-title" style="font-size:var(--font-sm)">Exam Countdown</div>
          <div class="card-subtitle">Track your exam dates</div>
        </div>
        <div class="card animate-fade-in-up stagger-3" style="cursor:pointer;text-align:center" data-quick-nav="tools" data-quick-tab="scientific">
          <div class="card-icon" style="margin:0 auto 12px;background:rgba(52,211,153,0.1);color:var(--success)"><i class="fas fa-square-root-variable"></i></div>
          <div class="card-title" style="font-size:var(--font-sm)">Scientific Calc</div>
          <div class="card-subtitle">Advanced calculations</div>
        </div>
      </div>
    `;

    container.appendChild(statsRow);
    container.appendChild(routineArea);
    container.appendChild(mapArea);
    container.appendChild(toolsArea);

    // Bind custom routine actions

    container.querySelectorAll('.action-delete-override').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const overrideId = e.currentTarget.dataset.overrideId;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        await deleteRoutineOverride(overrideId, () => renderDashboard(container));
      });
    });

    // File click handlers for opening PDF viewer
    container.querySelectorAll('[data-file-id]').forEach(el => {
      el.addEventListener('click', () => {
        openPDFViewer({
          id: el.dataset.fileId,
          name: el.dataset.fileName,
          viewLink: el.dataset.viewLink,
          type: 'drive'
        });
      });
    });

    // Quick nav handlers
    container.querySelectorAll('[data-quick-nav]').forEach(el => {
      el.addEventListener('click', () => {
        navigate(`/${el.dataset.quickNav}?tab=${el.dataset.quickTab}`, true);
      });
    });

    // ─── Mobile Accordion Routine Logic ───
    container.querySelectorAll('.day-header').forEach(header => {
      header.addEventListener('click', () => {
        header.parentElement.classList.toggle('active');
      });
    });

    // ─── Current Class Highlighter Logic ───
    const now = new Date();
    const currentDay = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];

    container.querySelectorAll('.routine-day').forEach(dayBlock => {
      // Only highlight classes on the actual current day
      const dayText = dayBlock.querySelector('.day-header').textContent;
      if (!dayText.includes(currentDay)) return;

      dayBlock.querySelectorAll('.routine-card').forEach(card => {
        const timeStr = card.dataset.time; // Format: "11:00 AM - 11:50 AM" or "09:00 AM"
        if (!timeStr) return;

        const timeParts = timeStr.split(' - ');
        const startStr = timeParts[0];
        // If there's no explicit end time, assume 50 minute duration from start
        const endStr = timeParts[1] || null;

        const parseTimeStrToDate = (tStr) => {
          if (!tStr) return null;
          const match = tStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
          if (!match) return null;
          let [_, h, m, mdn] = match;
          h = parseInt(h, 10);
          m = parseInt(m, 10);
          if (h === 12) h = mdn.toUpperCase() === 'AM' ? 0 : 12;
          else if (mdn.toUpperCase() === 'PM') h += 12;

          const d = new Date(now);
          d.setHours(h, m, 0, 0);
          return d;
        };

        const startTime = parseTimeStrToDate(startStr);
        let endTime = parseTimeStrToDate(endStr);

        if (startTime && !endTime) {
          // Default 50 minute duration
          endTime = new Date(startTime.getTime() + 50 * 60000);
        }

        if (startTime && endTime) {
          if (now >= startTime && now <= endTime) {
            card.classList.add('current-class');
          }
        }
      });
    });

    try { initFlappyBird(); } catch (e) { console.warn('[Dashboard] FlappyBird init failed:', e); }
    try { initGroupChat(); } catch (e) { console.warn('[Dashboard] GroupChat init failed:', e); }

  } catch (err) {
    container.innerHTML = `
        <div style="padding:48px;text-align:center;color:var(--danger)">
            <i class="fas fa-exclamation-triangle" style="font-size:3rem;margin-bottom:16px;"></i>
            <h3>Failed to load dashboard</h3>
            <p>${err.message}</p>
            <button class="btn btn-primary" onclick="window.location.reload()" style="margin-top:16px">Retry</button>
        </div>
      `;
  }
}
