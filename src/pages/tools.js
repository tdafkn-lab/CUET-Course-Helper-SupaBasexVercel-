// ============================================
// Tools Page — Exam Countdown, Unit Converter, Scientific Calculator
// ============================================

import { navigate } from '../utils/router.js';

export function renderTools(container, params = {}) {
  const activeTab = params.tab || 'countdown';

  container.innerHTML = `
    <div class="page-header animate-fade-in">
      <h1 class="page-title">Academic Tools</h1>
      <p class="page-subtitle">Useful utilities for your academic life</p>
    </div>
    <div class="tabs animate-fade-in">
      <button class="tab ${activeTab === 'countdown' ? 'active' : ''}" data-tab="countdown">Exam Countdown</button>
      <button class="tab ${activeTab === 'converter' ? 'active' : ''}" data-tab="converter">Unit Converter</button>
      <button class="tab ${activeTab === 'scientific' ? 'active' : ''}" data-tab="scientific">Scientific Calc</button>
      <button class="tab ${activeTab === 'grapher' ? 'active' : ''}" data-tab="grapher">Grapher</button>
    </div>
    <div id="tools-content" class="animate-fade-in-up"></div>
  `;

  container.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      navigate('/tools?tab=' + tab.dataset.tab);
    });
  });
  renderToolTab(container, activeTab);
}

function renderToolTab(container, tab) {
  const el = container.querySelector('#tools-content');
  if (tab === 'countdown') renderCountdown(el);
  else if (tab === 'converter') renderConverter(el);
  else if (tab === 'scientific') renderScientific(el);
  else renderGrapher(el);
}

function renderCountdown(el) {
  const saved = JSON.parse(localStorage.getItem('cuet_countdowns') || '[]');
  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:16px">Exam Countdown</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:12px;align-items:end">
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Exam Name</label>
          <input type="text" class="form-input" id="cd-name" placeholder="e.g. Math III Final"/>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Exam Date</label>
          <input type="date" class="form-input" id="cd-date"/>
        </div>
        <button class="btn btn-primary" id="add-cd"><i class="fas fa-plus"></i></button>
      </div>
      <div id="cd-list" style="margin-top:20px;display:flex;flex-direction:column;gap:12px">
        ${saved.map((item, i) => countdownCard(item, i)).join('')}
      </div>
    </div>
  `;

  el.querySelector('#add-cd').addEventListener('click', () => {
    const name = el.querySelector('#cd-name').value.trim();
    const date = el.querySelector('#cd-date').value;
    if (!name || !date) return;
    saved.push({ name, date });
    localStorage.setItem('cuet_countdowns', JSON.stringify(saved));
    el.querySelector('#cd-name').value = '';
    el.querySelector('#cd-date').value = '';
    refreshCountdowns(el, saved);
  });

  refreshCountdowns(el, saved);
  refreshCountdowns(el, saved);

  if (window.toolsCountdownTimer) {
    clearInterval(window.toolsCountdownTimer);
  }

  window.toolsCountdownTimer = setInterval(() => {
    updateTimers(el);
  }, 1000);

  const cleanup = () => {
    if (window.toolsCountdownTimer) {
      clearInterval(window.toolsCountdownTimer);
      window.toolsCountdownTimer = null;
    }
    window.removeEventListener('hashchange', cleanup);
    window.removeEventListener('popstate', cleanup);
    window.removeEventListener('routeChanged', cleanup);
  };

  window.addEventListener('hashchange', cleanup);
  window.addEventListener('popstate', cleanup);
  window.addEventListener('routeChanged', cleanup);
}

function countdownCard(item, i) {
  const now = new Date();
  const target = new Date(item.date + 'T00:00:00');
  const diff = target - now;
  const days = Math.max(0, Math.floor(diff / 86400000));
  const hrs = Math.max(0, Math.floor((diff % 86400000) / 3600000));
  const mins = Math.max(0, Math.floor((diff % 3600000) / 60000));
  const secs = Math.max(0, Math.floor((diff % 60000) / 1000));
  const urgent = days <= 3;

  return `
    <div class="widget" style="border-left:3px solid ${urgent ? 'var(--danger)' : 'var(--accent-primary)'}">
      <div style="display:flex;justify-content:space-between;align-items:start">
        <div>
          <div style="font-size:var(--font-sm);font-weight:600;color:var(--text-primary)">${item.name}</div>
          <div style="font-size:var(--font-xs);color:var(--text-tertiary)">${item.date}</div>
        </div>
        <button class="btn btn-ghost btn-sm del-cd" data-idx="${i}" style="color:var(--danger)"><i class="fas fa-trash-alt"></i></button>
      </div>
      <div class="timer-display" data-target="${item.date}" style="display:flex;gap:16px;margin-top:12px">
        <div style="text-align:center"><div class="counter" style="font-size:var(--font-2xl)">${days}</div><div style="font-size:0.6rem;color:var(--text-tertiary);text-transform:uppercase">Days</div></div>
        <div style="text-align:center"><div class="counter" style="font-size:var(--font-2xl)">${hrs}</div><div style="font-size:0.6rem;color:var(--text-tertiary);text-transform:uppercase">Hours</div></div>
        <div style="text-align:center"><div class="counter" style="font-size:var(--font-2xl)">${mins}</div><div style="font-size:0.6rem;color:var(--text-tertiary);text-transform:uppercase">Mins</div></div>
        <div style="text-align:center"><div class="counter" style="font-size:var(--font-2xl)">${secs}</div><div style="font-size:0.6rem;color:var(--text-tertiary);text-transform:uppercase">Secs</div></div>
      </div>
    </div>
  `;
}

function refreshCountdowns(el, saved) {
  const list = el.querySelector('#cd-list');
  list.innerHTML = saved.map((item, i) => countdownCard(item, i)).join('');
  list.querySelectorAll('.del-cd').forEach(btn => {
    btn.addEventListener('click', () => {
      saved.splice(parseInt(btn.dataset.idx), 1);
      localStorage.setItem('cuet_countdowns', JSON.stringify(saved));
      refreshCountdowns(el, saved);
    });
  });
}

function updateTimers(el) {
  el.querySelectorAll('.timer-display').forEach(timer => {
    const target = new Date(timer.dataset.target + 'T00:00:00');
    const diff = Math.max(0, target - new Date());
    const counters = timer.querySelectorAll('.counter');
    counters[0].textContent = Math.floor(diff / 86400000);
    counters[1].textContent = Math.floor((diff % 86400000) / 3600000);
    counters[2].textContent = Math.floor((diff % 3600000) / 60000);
    counters[3].textContent = Math.floor((diff % 60000) / 1000);
  });
}

function renderConverter(el) {
  const categories = {
    length: { units: ['meter', 'kilometer', 'centimeter', 'millimeter', 'inch', 'foot', 'yard', 'mile'], factors: [1, 1000, 0.01, 0.001, 0.0254, 0.3048, 0.9144, 1609.34] },
    weight: { units: ['gram', 'kilogram', 'milligram', 'pound', 'ounce', 'ton'], factors: [1, 1000, 0.001, 453.592, 28.3495, 1e6] },
    temperature: { units: ['Celsius', 'Fahrenheit', 'Kelvin'], factors: null },
    energy: { units: ['Joule', 'Kilojoule', 'Calorie', 'Kilocalorie', 'Watt-hour', 'Kilowatt-hour', 'Electron-volt'], factors: [1, 1000, 4.184, 4184, 3600, 3600000, 1.602176634e-19] }
  };

  el.innerHTML = `
    <div class="card" style="max-width:600px">
      <h3 style="margin-bottom:16px">Unit Converter</h3>
      <div class="form-group"><label class="form-label">Category</label>
        <select class="form-select" id="uc-cat">
            <option value="length">Length</option>
            <option value="weight">Weight</option>
            <option value="temperature">Temperature</option>
            <option value="energy">Energy</option>
        </select>
      </div>
      <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:end">
        <div><div class="form-group" style="margin-bottom:8px"><label class="form-label">From</label><select class="form-select" id="uc-from"></select></div>
          <input type="number" class="form-input" id="uc-val" placeholder="Enter value"/></div>
        <div style="padding-bottom:8px;color:var(--text-tertiary)"><i class="fas fa-exchange-alt"></i></div>
        <div><div class="form-group" style="margin-bottom:8px"><label class="form-label">To</label><select class="form-select" id="uc-to"></select></div>
          <input type="text" class="form-input" id="uc-result" readonly style="background:var(--bg-primary);color:var(--accent-primary);font-weight:600"/></div>
      </div>
    </div>
  `;

  const catSel = el.querySelector('#uc-cat');
  const fromSel = el.querySelector('#uc-from');
  const toSel = el.querySelector('#uc-to');
  const valIn = el.querySelector('#uc-val');
  const resIn = el.querySelector('#uc-result');

  function loadUnits() {
    const cat = categories[catSel.value];
    fromSel.innerHTML = cat.units.map(u => `<option>${u}</option>`).join('');
    toSel.innerHTML = cat.units.map((u, i) => `<option ${i === 1 ? 'selected' : ''}>${u}</option>`).join('');
  }

  function convert() {
    const cat = categories[catSel.value];
    const val = parseFloat(valIn.value);
    if (isNaN(val)) { resIn.value = ''; return; }
    const fi = cat.units.indexOf(fromSel.value);
    const ti = cat.units.indexOf(toSel.value);
    if (catSel.value === 'temperature') {
      let celsius;
      if (fromSel.value === 'Celsius') celsius = val;
      else if (fromSel.value === 'Fahrenheit') celsius = (val - 32) * 5 / 9;
      else celsius = val - 273.15;
      let result;
      if (toSel.value === 'Celsius') result = celsius;
      else if (toSel.value === 'Fahrenheit') result = celsius * 9 / 5 + 32;
      else result = celsius + 273.15;
      // Output to max 3 decimals dynamically
      resIn.value = Number(result.toFixed(3));
    } else {
      const base = val * cat.factors[fi];
      const result = base / cat.factors[ti];
      resIn.value = Number(result.toFixed(3));
    }
  }

  catSel.addEventListener('change', () => { loadUnits(); convert(); });
  [fromSel, toSel, valIn].forEach(e => e.addEventListener('input', convert));
  loadUnits();
}

function renderScientific(el) {
  el.innerHTML = `
    <div class="card" style="max-width:500px; margin: 0 auto;">
      <h3 style="margin-bottom:16px">Advanced Scientific Calculator</h3>
      <div style="background:var(--bg-primary); border-radius:var(--radius-md); padding:16px; margin-bottom:12px; border: 1px solid var(--border-subtle);">
        <input type="text" class="form-input" id="sc-display" placeholder="Expression e.g., sin(30 deg) + pi^2" style="font-size:var(--font-xl);text-align:right;font-family:var(--font-mono);margin-bottom:8px;background:transparent;color:var(--text-primary);border:none;box-shadow:none;padding:0;width:100%;" autocomplete="off" inputmode="none" />
        <div id="sc-result" style="font-size:var(--font-2xl);text-align:right;font-family:var(--font-mono);font-weight:600;color:var(--accent-primary);min-height:36px;word-break:break-all;">0</div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding:8px 12px;background:var(--bg-tertiary);border-radius:var(--radius-md)">
        <div style="font-size:var(--font-xs);color:var(--text-tertiary); display:flex; gap: 12px;">
          <span>Type directly or use buttons</span>
          <a href="https://mathjs.org/docs/expressions/syntax.html" target="_blank" style="color:var(--accent-primary);text-decoration:none;"><i class="fas fa-question-circle"></i> Help</a>
        </div>
        <div style="display:flex;gap:4px" id="angle-mode-btns">
          <button class="btn btn-sm angle-mode-btn active" data-mode="deg" style="font-size:var(--font-xs);padding:4px 12px;border-radius:var(--radius-md)">DEG</button>
          <button class="btn btn-sm angle-mode-btn" data-mode="rad" style="font-size:var(--font-xs);padding:4px 12px;border-radius:var(--radius-md)">RAD</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px" id="sc-keys">
        ${['sin(', 'cos(', 'tan(', 'pi', 'e', 'log(', 'ln(', '(', ')', 'C',
      '7', '8', '9', '/', 'sqrt(',
      '4', '5', '6', '*', '^2',
      '1', '2', '3', '-', '^',
      '0', '.', 'del', '+', '='].map(k => {
        let cls = 'btn btn-secondary';
        if (k === '=') cls = 'btn btn-primary';
        else if (k === 'C' || k === 'del') cls = 'btn btn-danger';
        else if (['sin(', 'cos(', 'tan(', 'log(', 'ln(', 'sqrt(', '^2', '^', 'pi', 'e', '(', ')'].includes(k)) cls = 'btn btn-ghost';

        // Pretty print some buttons
        let displayK = k;
        if (k === 'sqrt(') displayK = '√';
        if (k === 'pi') displayK = 'π';
        if (k === 'log(') displayK = 'log';
        if (k === 'ln(') displayK = 'ln';
        if (k === 'sin(') displayK = 'sin';
        if (k === 'cos(') displayK = 'cos';
        if (k === 'tan(') displayK = 'tan';
        if (k === 'del') displayK = '<i class="fas fa-backspace"></i>';

        return `<button class="${cls}" data-key="${k}" style="padding:12px 0;font-family:var(--font-mono);font-size:var(--font-sm); border-radius: var(--radius-md);">${displayK}</button>`;
      }).join('')}
      </div>
      
      <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-subtle);">
        <h4 style="font-size:var(--font-sm);margin-bottom:8px;color:var(--text-secondary);">Advanced Calculus</h4>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
            <button class="btn btn-secondary btn-sm" id="btn-deriv" style="justify-content:flex-start;"><i class="fas fa-square-root-variable" style="width:20px;"></i> Derivative</button>
            <button class="btn btn-secondary btn-sm" id="btn-integ" style="justify-content:flex-start;"><i class="fas fa-superscript" style="width:20px;"></i> Definite Integral</button>
        </div>
      </div>
    </div>
  `;

  let angleMode = 'deg';
  const display = el.querySelector('#sc-display');
  const resultObj = el.querySelector('#sc-result');

  // Lazy load mathjs
  let math = null;

  async function initMath() {
    if (math) return math;
    try {
      const mathjs = await import('mathjs');
      math = mathjs;
      return math;
    } catch (err) {
      console.error("Failed to load mathjs", err);
      return null;
    }
  }

  function evaluateExpression(expr) {
    if (!expr.trim()) return '';
    if (!math) return 'Loading Engine...';

    try {
      // Handle Degrees vs Radians for trig functions implicitly if users didn't specify 'deg'
      // Mathjs evaluates standard trig in radians. 
      // A common trick is to replace sin(x) with sin(x deg) if mode is deg.
      let safeExpr = expr;

      if (angleMode === 'deg') {
        // Very basic replacement for DEG mode if they just type sin(30) -> sin(30 deg)
        // It's safer to just lean on mathjs unit support and tell users to type 'deg'
        // But we can try to append 'deg' inside simple parens.
        safeExpr = safeExpr.replace(/(sin|cos|tan)\(([^A-Za-z]+)\)/g, "$1($2 deg)");
      }

      // Convert ln to log (math.js uses log for natural log, log10 for base 10)
      // Our UI button inserts ln( so we map it.
      safeExpr = safeExpr.replace(/ln\(/g, 'log(');
      // If they typed log(, math.js calculates natural log by default. We should map it to log10(
      safeExpr = safeExpr.replace(/(?<![a-zA-Z])log\((.*?)\)/g, 'log10($1)');

      const res = math.evaluate(safeExpr);

      if (typeof res === 'function') return 'Function';
      return math.format(res, { precision: 10 });
    } catch (err) {
      return 'Error';
    }
  }

  // Angle mode toggle
  el.querySelector('#angle-mode-btns').addEventListener('click', (e) => {
    const btn = e.target.closest('.angle-mode-btn');
    if (!btn) return;
    angleMode = btn.dataset.mode;
    el.querySelectorAll('.angle-mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // re-evaluate
    if (display.value) {
      resultObj.textContent = evaluateExpression(display.value);
    }
  });

  // Real-time evaluation on typing
  display.addEventListener('input', async () => {
    if (!math) await initMath();
    const val = display.value;
    if (!val) {
      resultObj.textContent = '0';
      return;
    }
    const res = evaluateExpression(val);
    if (res !== 'Error') {
      resultObj.textContent = res;
    }
  });

  // Keypad
  el.querySelector('#sc-keys').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-key]');
    if (!btn) return;
    const key = btn.dataset.key;

    if (!math) {
      resultObj.textContent = 'Loading Engine...';
      await initMath();
    }

    if (key === 'C') {
      display.value = '';
      resultObj.textContent = '0';
    }
    else if (key === 'del') {
      display.value = display.value.slice(0, -1);
      if (!display.value) resultObj.textContent = '0';
      else {
        const res = evaluateExpression(display.value);
        if (res !== 'Error') resultObj.textContent = res;
      }
    }
    else if (key === '=') {
      const val = display.value;
      const res = evaluateExpression(val);
      resultObj.textContent = res;
      if (res !== 'Error') {
        display.value = res.toString(); // Move result to top for chaining
      }
    }
    else {
      display.value += key;
      const res = evaluateExpression(display.value);
      if (res !== 'Error') resultObj.textContent = res;
    }

    display.focus();
  });

  // Advanced Buttons
  el.querySelector('#btn-deriv').addEventListener('click', async () => {
    if (!math) await initMath();
    const expr = prompt("Enter expression to differentiate with respect to x (e.g., '2x^2 + 3x'):");
    if (!expr) return;
    try {
      const res = math.derivative(expr, 'x');
      display.value = `derivative(${expr}, x)`;
      resultObj.textContent = res.toString();
    } catch (err) {
      alert("Invalid expression for differentiation.");
    }
  });

  el.querySelector('#btn-integ').addEventListener('click', async () => {
    if (!math) await initMath();
    const exprStr = prompt("Enter expression to integrate with respect to x (e.g., 'x^2'):");
    if (!exprStr) return;
    const lowerStr = prompt("Enter lower bound:");
    if (!lowerStr) return;
    const upperStr = prompt("Enter upper bound:");
    if (!upperStr) return;

    try {
      const lower = math.evaluate(lowerStr);
      const upper = math.evaluate(upperStr);

      // Numerical integration via Simpson's 3/8 rule or basic Trapezoidal
      const f = math.compile(exprStr);
      const steps = 1000;
      const dx = (upper - lower) / steps;
      let sum = 0;

      for (let i = 0; i < steps; i++) {
        const x1 = lower + i * dx;
        const x2 = lower + (i + 1) * dx;
        const y1 = f.evaluate({ x: x1 });
        const y2 = f.evaluate({ x: x2 });
        sum += 0.5 * (y1 + y2) * dx;
      }

      display.value = `∫(${exprStr}) dx from ${lower} to ${upper}`;
      resultObj.textContent = math.format(sum, { precision: 10 });
    } catch (err) {
      alert("Invalid integration parameters or expression.");
    }
  });

  // Initialize math engine quietly in the background
  initMath();
}

function renderGrapher(el) {
  el.innerHTML = `
    <div class="card" style="max-width:700px; margin: 0 auto;">
      <h3 style="margin-bottom:16px"><i class="fas fa-chart-line" style="color:var(--accent-primary);margin-right:8px"></i>Equation Grapher</h3>
      <p style="margin-bottom:16px;font-size:var(--font-sm);color:var(--text-tertiary)">Plot mathematical functions (e.g., <code>sin(x)</code>, <code>x^2</code>, <code>1/x</code>)</p>
      
      <div style="display:flex; gap:12px; margin-bottom: 20px;">
        <div style="flex:1;">
          <input type="text" class="form-input" id="graph-expr" placeholder="f(x) = e.g., sin(x)" value="sin(x)" style="font-family:var(--font-mono); font-size: 16px; padding: 12px; height: 100%;" />
        </div>
        <button class="btn btn-primary" id="btn-plot" style="min-width: 100px;">Plot</button>
      </div>

      <div style="background:var(--bg-primary); border-radius:var(--radius-md); padding:16px; border: 1px solid var(--border-subtle); display:flex; justify-content:center; align-items:center; min-height: 350px;">
        <div id="graph-container" style="width: 100%; height: 350px;">
            <div style="color:var(--text-tertiary); text-align:center; margin-top: 150px;"><i class="fas fa-spinner fa-spin"></i> Loading Graphing Engine...</div>
        </div>
      </div>
    </div>
  `;

  async function plotGraph() {
    const expr = el.querySelector('#graph-expr').value || 'sin(x)';
    const container = el.querySelector('#graph-container');

    try {
      const functionPlot = (await import('function-plot')).default;

      container.innerHTML = '';
      functionPlot({
        target: container,
        width: container.clientWidth || 600,
        height: 350,
        yAxis: { domain: [-10, 10] },
        xAxis: { domain: [-10, 10] },
        grid: true,
        data: [{
          fn: expr,
          color: 'var(--accent-primary)'
        }]
      });
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger); text-align:center; margin-top:150px;"><i class="fas fa-exclamation-triangle"></i> Error analyzing function: ${err.message}</div>`;
    }
  }

  el.querySelector('#btn-plot').addEventListener('click', plotGraph);
  el.querySelector('#graph-expr').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') plotGraph();
  });

  // initial plot after components mount
  setTimeout(plotGraph, 100);
}
