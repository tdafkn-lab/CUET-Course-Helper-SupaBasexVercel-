// ============================================
// Dashboard Widgets — Dynamic User Schedules
// ============================================

import { getUser } from '../utils/auth.js';

export function createTodayClassesWidget(routine = [], batch = '24') {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  const classes = routine.filter(r => r.day && r.day.trim().toLowerCase() === today.toLowerCase());

  return `
    <div class="widget animate-fade-in-up stagger-1">
      <div class="widget-header">
        <i class="fas fa-calendar-day" style="color:var(--accent-primary)"></i>
        <span class="widget-title">Today's Classes</span>
        <span class="badge" style="margin-left:auto">Batch ${batch}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${classes.length > 0 ? classes.map(cls => `
          <div style="display:flex;align-items:center;gap:12px;padding:8px 12px;background:var(--bg-tertiary);border-radius:var(--radius-md);border-left:3px solid ${cls.isCustom ? 'var(--success)' : 'var(--accent-primary)'}">
            <div style="min-width:64px">
              <div style="font-size:var(--font-xs);font-weight:600;color:var(--accent-primary)">${cls.time}</div>
            </div>
            <div style="flex:1">
              <div style="font-size:var(--font-sm);font-weight:500;color:var(--text-primary)">
                ${cls.subject} ${cls.isCustomized ? '<span title="Customized override" style="color:var(--warning);font-size:10px"><i class="fas fa-asterisk"></i></span>' : ''}
              </div>
              <div style="font-size:var(--font-xs);color:var(--text-tertiary)">${cls.type}</div>
            </div>
          </div>
        `).join('') : '<div style="font-size:var(--font-sm);color:var(--text-tertiary);text-align:center;padding:16px">No classes today</div>'}
      </div>
    </div>
  `;
}

// Helper to parse '09:50 AM' into a Date object for today
function parseTimeString(timeStr) {
  if (!timeStr) return new Date();
  const [time, modifier] = timeStr.split(' ');
  let [hours, minutes] = time.split(':');
  hours = parseInt(hours, 10);
  minutes = parseInt(minutes, 10);

  if (hours === 12) {
    hours = modifier === 'PM' ? 12 : 0;
  } else if (modifier === 'PM') {
    hours += 12;
  }

  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function createNextClassWidget(routine = []) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  const classes = routine.filter(r => r.day && r.day.trim().toLowerCase() === today.toLowerCase());

  const now = new Date();
  let nextClass = null;

  // Find the first class that starts *after* the current time sequence
  for (const cls of classes) {
    const clsTime = parseTimeString(cls.time);
    if (clsTime > now) {
      nextClass = cls;
      break;
    }
  }

  return `
    <div class="widget animate-fade-in-up stagger-2">
      <div class="widget-header">
        <i class="fas fa-hourglass-half" style="color:var(--accent-secondary)"></i>
        <span class="widget-title">Next Class</span>
      </div>
      ${nextClass ? `
        <div class="counter" id="next-class-countdown" data-time="${nextClass.time}" style="font-size:var(--font-2xl);margin:8px 0;color:var(--accent-primary)">--:--:--</div>
        <div style="font-size:var(--font-sm);color:var(--text-primary);font-weight:500">${nextClass.subject}</div>
        <div style="font-size:var(--font-xs);color:var(--text-tertiary)">${nextClass.type}</div>
      ` : `
        <div class="counter" style="font-size:var(--font-2xl);margin:8px 0;color:var(--text-tertiary)">--:--:--</div>
        <div style="font-size:var(--font-sm);color:var(--text-tertiary)">No upcoming classes</div>
      `}
    </div>
  `;
}



export function createWeeklyRoutineWidget(routine = [], batch = '24', dept = 'Mechanical') {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
  const today = days[new Date().getDay()] || 'Sunday';

  // Group routine by day (case-insensitive)
  const grouped = {};
  days.forEach(d => grouped[d] = []);
  routine.forEach(r => {
    // Normalize the imported day to Match our Capitalized days array
    const normalizedDay = r.day ? r.day.trim().charAt(0).toUpperCase() + r.day.trim().slice(1).toLowerCase() : '';
    if (grouped[normalizedDay]) grouped[normalizedDay].push(r);
  });

  const deptNames = { '01': 'Civil Engineering', '02': 'EEE', '03': 'Mechanical', '04': 'CSE' };
  const displayDept = deptNames[dept] || dept;

  return `
    <div class="widget animate-fade-in-up stagger-4" style="grid-column: span 2">
      <div class="widget-header">
        <i class="fas fa-table" style="color:var(--accent-tertiary)"></i>
        <span class="widget-title">Weekly Routine (${displayDept})</span>
        <span class="badge" style="margin-left:auto">Batch ${batch}</span>
      </div>
      <div class="timeline-wrapper" style="overflow-x: auto; padding-bottom: 12px; margin-top: 16px;">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${days.flatMap(day => {
    const classes = grouped[day];
    if (classes.length === 0) return [];

    return `
              <div class="routine-day" style="display: flex; flex-direction: column; background: ${day === today ? 'var(--bg-tertiary)' : 'transparent'}; border-radius: var(--radius-md);">
                
                <!-- Desktop Day Column + Mobile Accordion Header -->
                <div class="day-header" style="display: flex; align-items: center; justify-content: space-between;">
                  <div style="font-weight: 600; color: ${day === today ? 'var(--accent-primary)' : 'var(--text-primary)'};">
                    <span class="day-header-arrow"><i class="fas fa-chevron-down"></i></span>
                    ${day} <span class="badge" style="margin-left:8px; font-size:10px;">${classes.length} Classes</span>
                  </div>
                </div>

                <!-- Content Wrapper (Gridded on Desktop, Stacked + Hidden on Mobile until Active) -->
                <div class="day-content" style="display: flex; gap: 8px; flex: 1; flex-wrap: wrap;">
                  ${classes.map(cls => {
      const isCustomBlock = cls.isCustom;
      const isCustomizedBlock = cls.isCustomized;
      let borderColor = 'var(--accent-primary)';
      if (isCustomBlock) borderColor = 'var(--success)';
      else if (isCustomizedBlock) borderColor = 'var(--warning)';

      return `
                      <div class="routine-card" data-time="${cls.time}" style="flex: 1; min-width: 120px; max-width: 220px; background: var(--bg-primary); border: 1px solid var(--border-subtle); border-top: 3px solid ${borderColor}; border-radius: var(--radius-sm); padding: 8px; position: relative;">
                        <div style="font-size: 11px; font-family: var(--font-mono); color: var(--text-tertiary); margin-bottom: 4px;">${cls.time}</div>
                        <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-bottom: 2px;">
                          ${cls.subject}
                          ${isCustomizedBlock ? '<i class="fas fa-asterisk" style="color:var(--warning);font-size:8px;margin-left:2px;" title="Customized"></i>' : ''}
                          ${isCustomBlock ? '<i class="fas fa-user" style="color:var(--success);font-size:8px;margin-left:2px;" title="Personal Class"></i>' : ''}
                        </div>
                        ${cls.teacher ? `<div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 2px;"><i class="fas fa-chalkboard-teacher"></i> ${cls.teacher}</div>` : ''}
                        ${cls.room ? `<div style="font-size: 11px; color: var(--text-secondary);"><i class="fas fa-map-marker-alt"></i> ${cls.room}</div>` : ''}
                        
                        <div style="position: absolute; top: 4px; right: 4px;">
                          ${isCustomBlock ? `<button class="btn btn-ghost btn-icon action-delete-override" data-override-id="${cls.overrideId}" title="Delete Custom Class" style="color:var(--danger);width:20px;height:20px;min-height:20px;padding:0;font-size:10px;"><i class="fas fa-trash"></i></button>` : ''}
                          ${isCustomizedBlock ? `<button class="btn btn-ghost btn-icon action-delete-override" data-override-id="${cls.overrideId}" title="Restore Original Class" style="color:var(--warning);width:20px;height:20px;min-height:20px;padding:0;font-size:10px;"><i class="fas fa-undo"></i></button>` : ''}
                        </div>
                      </div>
                    `;
    }).join('')}
                </div>
              </div>
            `;
  }).join('') || '<div style="text-align:center;color:var(--text-tertiary);padding:16px;">No classes scheduled</div>'}
        </div>
      </div>
      
      <!-- Section Room List -->
      <div style="margin-top: 16px; font-size: var(--font-xs); color: var(--text-tertiary); display: flex; gap: 16px; flex-wrap: wrap; background: var(--bg-tertiary); padding: 12px; border-radius: var(--radius-md);">
          <div><strong style="color:var(--text-secondary)"><i class="fas fa-map-marker-alt" style="margin-right:4px;"></i> Section A:</strong> Room 3105 (Academic Building-3)</div>
          <div><strong style="color:var(--text-secondary)"><i class="fas fa-map-marker-alt" style="margin-right:4px;"></i> Section B:</strong> Room 3206 (Academic Building-3)</div>
          <div><strong style="color:var(--text-secondary)"><i class="fas fa-map-marker-alt" style="margin-right:4px;"></i> Section C:</strong> Room 3205 (Academic Building-3)</div>
          <div style="width: 100%; margin-top: 4px; font-style: italic;">* Sessional rooms (TBA) are designated by the respective departments.</div>
      </div>
    </div>
  `;
}

export function startCountdownTimer() {
  const el = document.getElementById('next-class-countdown');
  if (!el || !el.dataset.time) return;

  const targetDate = parseTimeString(el.dataset.time);

  const updateTimer = () => {
    const now = new Date();
    const diffMs = targetDate - now;

    if (diffMs <= 0) {
      el.textContent = "Starting Now!";
      return true; // clear interval flag
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    el.textContent = `${h}:${m}:${s}`;
    return false;
  };

  // Run once immediately
  if (updateTimer()) return;

  // Clear any existing orphaned timer before starting a new one
  if (window.dashboardCountdownTimer) {
    clearInterval(window.dashboardCountdownTimer);
  }

  window.dashboardCountdownTimer = setInterval(() => {
    if (updateTimer()) {
      clearInterval(window.dashboardCountdownTimer);
      window.dashboardCountdownTimer = null;
    }
  }, 1000);

  // Cleanup on ANY navigation
  const cleanup = () => {
    if (window.dashboardCountdownTimer) {
      clearInterval(window.dashboardCountdownTimer);
      window.dashboardCountdownTimer = null;
    }
    window.removeEventListener('hashchange', cleanup);
    window.removeEventListener('popstate', cleanup);
    window.removeEventListener('routeChanged', cleanup);
  };

  window.addEventListener('hashchange', cleanup);
  window.addEventListener('popstate', cleanup);
  window.addEventListener('routeChanged', cleanup);

  return cleanup;
}
