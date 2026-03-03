// ============================================
// Calculators Page — GPA, CGPA Target, Required Marks
// ============================================

import { navigate } from '../utils/router.js';

export function renderCalculators(container, params = {}) {
  const activeTab = params.tab || 'gpa';

  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Academic Calculators</h1>
      <p class="page-subtitle">Calculate your GPA, plan your CGPA target, and estimate required marks</p>
    </div>
    <div class="tabs animate-fade-in" id="calc-tabs">
      <button class="tab ${activeTab === 'gpa' ? 'active' : ''}" data-tab="gpa">GPA Calculator</button>
      <button class="tab ${activeTab === 'cgpa' ? 'active' : ''}" data-tab="cgpa">CGPA Target</button>
      <button class="tab ${activeTab === 'marks' ? 'active' : ''}" data-tab="marks">Required Marks</button>
    </div>
    <div id="calc-content" class="animate-fade-in-up"></div>
  `;

  container.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      navigate('/calculators?tab=' + tab.dataset.tab);
    });
  });
  renderTab(container, activeTab);
}

function renderTab(container, tab) {
  const el = container.querySelector('#calc-content');
  if (tab === 'gpa') renderGPA(el);
  else if (tab === 'cgpa') renderCGPA(el);
  else renderMarks(el);
}

function renderGPA(el) {
  el.innerHTML = `
    <div class="card" style="max-width:700px">
      <h3 style="margin-bottom:4px">GPA Calculator</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Add courses with credits and grades</p>
      <div id="gpa-courses">${courseRow(1)}${courseRow(2)}${courseRow(3)}</div>
      <button class="btn btn-secondary" id="add-course" style="margin-top:12px;width:100%">
        <i class="fas fa-plus"></i> Add Course
      </button>
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <button class="btn btn-primary" id="calc-gpa"><i class="fas fa-calculator"></i> Calculate GPA</button>
        <div style="text-align:right">
          <div style="font-size:var(--font-xs);color:var(--text-tertiary)">Your GPA</div>
          <div class="counter" style="font-size:var(--font-3xl)" id="gpa-value">0.00</div>
        </div>
      </div>
    </div>
  `;
  let count = 3;
  el.querySelector('#add-course').addEventListener('click', () => {
    count++;
    const d = document.createElement('div');
    d.innerHTML = courseRow(count);
    el.querySelector('#gpa-courses').appendChild(d.firstElementChild);
    bindRemove(el);
  });
  el.querySelector('#calc-gpa').addEventListener('click', () => {
    let tc = 0, tp = 0;
    el.querySelectorAll('.course-row').forEach(r => {
      const c = parseFloat(r.querySelector('.ci').value);
      const g = parseFloat(r.querySelector('.gs').value);
      if (!isNaN(c) && !isNaN(g) && c > 0) { tc += c; tp += c * g; }
    });
    const gpa = tc > 0 ? (tp / tc) : 0;
    animateNum(el.querySelector('#gpa-value'), gpa);
  });
  bindRemove(el);
}

function courseRow(n) {
  return `
    <div class="course-row" style="display:grid;grid-template-columns:1fr 90px 110px 36px;gap:8px;margin-bottom:8px;align-items:end">
      <div>${n === 1 ? '<label class="form-label">Course</label>' : ''}<input type="text" class="form-input" placeholder="Course name"/></div>
      <div>${n === 1 ? '<label class="form-label">Credit</label>' : ''}<input type="number" class="form-input ci" placeholder="3" min="0.5" max="6" step="0.5"/></div>
      <div>${n === 1 ? '<label class="form-label">Grade</label>' : ''}<select class="form-select gs">
        <option value="">Grade</option><option value="4.00">A+ (4.00)</option><option value="3.75">A (3.75)</option>
        <option value="3.50">A- (3.50)</option><option value="3.25">B+ (3.25)</option><option value="3.00">B (3.00)</option>
        <option value="2.75">B- (2.75)</option><option value="2.50">C+ (2.50)</option><option value="2.25">C (2.25)</option>
        <option value="2.00">D (2.00)</option><option value="0.00">F (0.00)</option>
      </select></div>
      <button class="btn btn-ghost btn-icon btn-sm rc" title="Remove" style="color:var(--danger);${n <= 1 ? 'visibility:hidden' : ''}"><i class="fas fa-trash-alt"></i></button>
    </div>`;
}

function bindRemove(el) {
  el.querySelectorAll('.rc').forEach(b => {
    b.onclick = () => { const rows = el.querySelectorAll('.course-row'); if (rows.length > 1) b.closest('.course-row').remove(); };
  });
}

function renderCGPA(el) {
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:4px">CGPA Target Calculator</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Find out what GPA you need to reach your target CGPA</p>
      <div class="form-group"><label class="form-label">Current CGPA</label><input type="number" class="form-input" id="cc" placeholder="3.45" min="0" max="4" step="0.01"/></div>
      <div class="form-group"><label class="form-label">Credits Completed</label><input type="number" class="form-input" id="ccd" placeholder="45" min="0"/></div>
      <div class="form-group"><label class="form-label">Next Semester Credits</label><input type="number" class="form-input" id="nc" placeholder="18" min="0"/></div>
      <div class="form-group"><label class="form-label">Target CGPA</label><input type="number" class="form-input" id="tc" placeholder="3.60" min="0" max="4" step="0.01"/></div>
      <button class="btn btn-primary" id="calc-cgpa" style="width:100%"><i class="fas fa-bullseye"></i> Calculate</button>
      <div class="divider"></div>
      <div id="cgpa-result" style="text-align:center;display:none">
        <div style="font-size:var(--font-xs);color:var(--text-tertiary)">Required GPA Next Semester</div>
        <div class="counter" style="font-size:var(--font-4xl)" id="cgpa-val">0.00</div>
        <div id="cgpa-msg" style="margin-top:8px;font-size:var(--font-sm)"></div>
      </div>
    </div>
  `;
  el.querySelector('#calc-cgpa').addEventListener('click', () => {
    const cc = parseFloat(el.querySelector('#cc').value);
    const ccd = parseFloat(el.querySelector('#ccd').value);
    const nc = parseFloat(el.querySelector('#nc').value);
    const tc = parseFloat(el.querySelector('#tc').value);
    if ([cc, ccd, nc, tc].some(v => isNaN(v))) { toast('Fill all fields'); return; }
    const req = (tc * (ccd + nc) - cc * ccd) / nc;
    el.querySelector('#cgpa-result').style.display = 'block';
    const v = el.querySelector('#cgpa-val');
    const m = el.querySelector('#cgpa-msg');
    if (req > 4) { v.textContent = req.toFixed(2); m.innerHTML = '<span style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> May not be achievable in one semester</span>'; }
    else if (req < 0) { v.textContent = '0.00'; m.innerHTML = '<span style="color:var(--success)"><i class="fas fa-check-circle"></i> Already surpassed your target!</span>'; }
    else { animateNum(v, req); m.innerHTML = req >= 3.75 ? '<span style="color:var(--warning)"><i class="fas fa-star"></i> Challenging but doable!</span>' : '<span style="color:var(--success)"><i class="fas fa-check-circle"></i> Very achievable!</span>'; }
  });
}

function renderMarks(el) {
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:4px">Required Marks Calculator</h3>
      <p style="margin-bottom:20px;font-size:var(--font-sm)">Calculate marks needed in the final exam</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group"><label class="form-label">CT Marks (obtained)</label><input type="number" class="form-input" id="ctm" placeholder="18" min="0"/></div>
        <div class="form-group"><label class="form-label">CT Total</label><input type="number" class="form-input" id="ctt" placeholder="20" min="0"/></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group"><label class="form-label">Attendance (obtained)</label><input type="number" class="form-input" id="am" placeholder="8" min="0"/></div>
        <div class="form-group"><label class="form-label">Attendance Total</label><input type="number" class="form-input" id="at" placeholder="10" min="0"/></div>
      </div>
      <div class="form-group"><label class="form-label">Final Exam Total</label><input type="number" class="form-input" id="ft" placeholder="70" min="0"/></div>
      <div class="form-group"><label class="form-label">Target Grade</label>
        <select class="form-select" id="tg">
          <option value="80">A+ (80%+)</option><option value="75">A (75%+)</option><option value="70">A- (70%+)</option>
          <option value="65">B+ (65%+)</option><option value="60" selected>B (60%+)</option><option value="55">B- (55%+)</option>
          <option value="50">C+ (50%+)</option><option value="45">C (45%+)</option><option value="40">D (40%+)</option>
        </select>
      </div>
      <button class="btn btn-primary" id="calc-marks" style="width:100%"><i class="fas fa-chart-line"></i> Calculate</button>
      <div class="divider"></div>
      <div id="marks-result" style="display:none;text-align:center">
        <div style="font-size:var(--font-xs);color:var(--text-tertiary)">You need in Final Exam</div>
        <div class="counter" style="font-size:var(--font-4xl)" id="mv">0</div>
        <div style="font-size:var(--font-sm);color:var(--text-tertiary)">out of <span id="mt">0</span></div>
        <div id="mm" style="margin-top:12px;font-size:var(--font-sm)"></div>
        <div style="margin-top:16px"><div class="progress-bar"><div class="progress-fill" id="mp" style="width:0%"></div></div></div>
      </div>
    </div>
  `;
  el.querySelector('#calc-marks').addEventListener('click', () => {
    const ctm = parseFloat(el.querySelector('#ctm').value) || 0;
    const ctt = parseFloat(el.querySelector('#ctt').value) || 0;
    const am = parseFloat(el.querySelector('#am').value) || 0;
    const at = parseFloat(el.querySelector('#at').value) || 0;
    const ft = parseFloat(el.querySelector('#ft').value) || 0;
    const tg = parseFloat(el.querySelector('#tg').value);
    const total = ctt + at + ft;
    if (total <= 0 || ft <= 0) { toast('Fill required fields'); return; }
    const req = Math.ceil((tg / 100) * total - ctm - am);
    el.querySelector('#marks-result').style.display = 'block';
    el.querySelector('#mt').textContent = ft;
    const pct = Math.round((req / ft) * 100);
    el.querySelector('#mp').style.width = Math.min(pct, 100) + '%';
    const v = el.querySelector('#mv'), m = el.querySelector('#mm');
    if (req > ft) { v.textContent = req; m.innerHTML = '<span style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> Not achievable with current marks</span>'; }
    else if (req <= 0) { v.textContent = '0'; m.innerHTML = '<span style="color:var(--success)"><i class="fas fa-check-circle"></i> Already secured this grade! 🎉</span>'; }
    else { animateNum(v, req, true); m.innerHTML = pct >= 80 ? '<span style="color:var(--warning)">Study hard!</span>' : pct >= 50 ? '<span style="color:var(--info)">Stay focused!</span>' : '<span style="color:var(--success)">You got this!</span>'; }
  });
}

function animateNum(el, target, isInt = false) {
  let cur = 0; const inc = target / 30;
  const t = setInterval(() => {
    cur += inc; if (cur >= target) { cur = target; clearInterval(t); }
    el.textContent = isInt ? Math.round(cur) : cur.toFixed(2);
  }, 30);
}

function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast toast-error';
  t.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
