/**
 * Prisma Calculator — script.js
 * ─────────────────────────────
 * Handles all calculator logic:
 *   • Number / operator / dot input
 *   • Chained operations
 *   • Percent helper
 *   • Backspace & full clear
 *   • Division-by-zero guard
 *   • Ripple & pop micro-animations
 *   • Full keyboard support
 */

'use strict';

/* ═══════════════════════════════════════
   STATE
═══════════════════════════════════════ */
const state = {
  current:     '',   // number currently being typed
  previous:    '',   // left-hand operand
  operator:    null, // pending operator symbol
  resultShown: false // true after = is pressed
};

/* ═══════════════════════════════════════
   DOM REFS  (resolved after DOMContentLoaded)
═══════════════════════════════════════ */
let displayEl;
let expressionEl;

/* ═══════════════════════════════════════
   DISPLAY HELPERS
═══════════════════════════════════════ */

/**
 * Write a value to the main display and adjust font size.
 * @param {string|number} value
 */
function updateDisplay(value) {
  const str = String(value) || '0';
  displayEl.textContent = str;

  displayEl.classList.remove('shrink', 'tiny');
  if      (str.length > 12) displayEl.classList.add('tiny');
  else if (str.length > 8)  displayEl.classList.add('shrink');
}

/**
 * Trigger the "pop" scale animation on the display.
 */
function popDisplay() {
  displayEl.classList.remove('pop');
  void displayEl.offsetWidth; // force reflow so animation restarts
  displayEl.classList.add('pop');
}

/**
 * Prevent floating-point noise (e.g. 0.1 + 0.2 = 0.30000000000000004).
 * @param {number} n
 * @returns {string}
 */
function formatNumber(n) {
  return String(parseFloat(n.toPrecision(12)));
}

/* ═══════════════════════════════════════
   RIPPLE ANIMATION
═══════════════════════════════════════ */

/**
 * Append a ripple <span> to a button and remove it after the animation.
 * @param {HTMLElement} btn
 */
function ripple(btn) {
  const el = document.createElement('span');
  el.className = 'ripple-effect';
  btn.appendChild(el);
  setTimeout(() => el.remove(), 600);
}

/* ═══════════════════════════════════════
   CORE COMPUTATION
═══════════════════════════════════════ */

/**
 * Perform the pending arithmetic operation.
 * Returns the numeric result, or null on invalid input / div-by-zero.
 * @returns {number|null}
 */
function compute() {
  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);

  if (isNaN(a) || isNaN(b)) return null;

  switch (state.operator) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷':
      if (b === 0) { showError('∞'); return null; }
      return a / b;
  }
  return null;
}

/**
 * Display an error message and reset state.
 * @param {string} msg
 */
function showError(msg) {
  updateDisplay(msg);
  expressionEl.textContent = 'undefined';
  state.current     = '';
  state.previous    = '';
  state.operator    = null;
  state.resultShown = true;
}

/* ═══════════════════════════════════════
   INPUT HANDLERS  (called from HTML onclick)
═══════════════════════════════════════ */

/**
 * Append a digit to the current input.
 * @param {string}      digit  — '0' … '9'
 * @param {HTMLElement} btn
 */
function inputNum(digit, btn) {
  ripple(btn);

  // After a result, start fresh
  if (state.resultShown) {
    state.current     = '';
    state.resultShown = false;
  }

  // Replace leading zero
  if (state.current === '0' && digit !== '.') state.current = '';

  // Max 15 chars
  if (state.current.length >= 15) return;

  state.current += digit;
  updateDisplay(state.current);
  syncClearLabel();
}

/**
 * Append a decimal point (at most one per number).
 * @param {HTMLElement} btn
 */
function inputDot(btn) {
  ripple(btn);

  if (state.resultShown) {
    state.current     = '0';
    state.resultShown = false;
  }

  if (state.current.includes('.')) return;
  if (!state.current) state.current = '0';

  state.current += '.';
  updateDisplay(state.current);
}

/**
 * Set the pending operator.  Chains: if there's already a pending op and
 * both operands exist, evaluate first then set the new operator.
 * @param {string}      op   — '+' | '−' | '×' | '÷'
 * @param {HTMLElement} btn
 */
function inputOp(op, btn) {
  ripple(btn);

  if (!state.current && !state.previous) return;

  // Chain: evaluate previous op before accepting new one
  if (state.current && state.previous && state.operator) {
    const result = compute();
    if (result === null) return;
    state.previous = formatNumber(result);
    updateDisplay(state.previous);
    popDisplay();
  } else if (state.current) {
    state.previous = state.current;
  }

  state.operator    = op;
  state.current     = '';
  state.resultShown = false;

  expressionEl.textContent = `${state.previous} ${op}`;
}

/**
 * Convert current input to its percentage value (÷ 100).
 * @param {HTMLElement} btn
 */
function percent(btn) {
  ripple(btn);
  if (!state.current) return;
  state.current = formatNumber(parseFloat(state.current) / 100);
  updateDisplay(state.current);
}

/**
 * Remove the last character of the current input.
 * If a result is showing, behave like AC.
 * @param {HTMLElement} btn
 */
function deleteLast(btn) {
  ripple(btn);
  if (state.resultShown) { clearAll(btn); return; }
  state.current = state.current.slice(0, -1);
  updateDisplay(state.current || '0');
  syncClearLabel();
}

/**
 * Full reset — clear all state and the display.
 * @param {HTMLElement} btn
 */
function clearAll(btn) {
  ripple(btn);
  state.current     = '';
  state.previous    = '';
  state.operator    = null;
  state.resultShown = false;
  updateDisplay('0');
  expressionEl.textContent = '';
  syncClearLabel();
}

/**
 * Evaluate the current expression and display the result.
 * @param {HTMLElement} btn
 */
function calculate(btn) {
  ripple(btn);
  if (!state.operator || state.current === '') return;

  const result = compute();
  if (result === null) return;

  const formatted = formatNumber(result);

  expressionEl.textContent = `${state.previous} ${state.operator} ${state.current} =`;
  state.current     = formatted;
  state.previous    = '';
  state.operator    = null;
  state.resultShown = true;

  updateDisplay(formatted);
  popDisplay();
}

/* ═══════════════════════════════════════
   UI HELPERS
═══════════════════════════════════════ */

/**
 * Toggle the AC button label: shows "C" when there's input, "AC" otherwise.
 */
function syncClearLabel() {
  const clearBtn = document.getElementById('btn-clear');
  if (clearBtn) clearBtn.textContent = state.current ? 'C' : 'AC';
}

/* ═══════════════════════════════════════
   KEYBOARD SUPPORT
═══════════════════════════════════════ */

/**
 * Map a KeyboardEvent to the corresponding calculator action.
 * @param {KeyboardEvent} e
 */
function handleKeydown(e) {
  const key = e.key;

  // Digits
  if (key >= '0' && key <= '9') {
    const id  = key === '0' ? 'btn-zero' : `btn-${key}`;
    const btn = document.getElementById(id) || document.createElement('button');
    inputNum(key, btn);
    highlightBtn(btn);
    return;
  }

  switch (key) {
    case '.':
      handleKey('btn-dot', () => inputDot(document.getElementById('btn-dot')));
      break;
    case '+':
      handleKey('btn-add', () => inputOp('+', document.getElementById('btn-add')));
      break;
    case '-':
      handleKey('btn-sub', () => inputOp('−', document.getElementById('btn-sub')));
      break;
    case '*':
      handleKey('btn-mul', () => inputOp('×', document.getElementById('btn-mul')));
      break;
    case '/':
      e.preventDefault();
      handleKey('btn-div', () => inputOp('÷', document.getElementById('btn-div')));
      break;
    case '%':
      handleKey('btn-pct', () => percent(document.getElementById('btn-pct')));
      break;
    case 'Enter':
    case '=': {
      const eq = document.querySelector('.eq');
      if (eq) { ripple(eq); calculate(eq); highlightBtn(eq); }
      break;
    }
    case 'Backspace': {
      const del = document.getElementById('btn-del');
      if (del) { deleteLast(del); highlightBtn(del); }
      break;
    }
    case 'Escape': {
      const ac = document.getElementById('btn-clear');
      if (ac) { clearAll(ac); highlightBtn(ac); }
      break;
    }
  }
}

/**
 * Trigger ripple + callback for a button identified by id.
 * @param {string}   id
 * @param {Function} fn
 */
function handleKey(id, fn) {
  const btn = document.getElementById(id);
  if (btn) { ripple(btn); fn(); highlightBtn(btn); }
}

/**
 * Briefly scale-down a button to mimic a physical key press.
 * @param {HTMLElement} btn
 */
function highlightBtn(btn) {
  if (!btn) return;
  btn.style.transform = 'translateY(1px) scale(0.96)';
  setTimeout(() => (btn.style.transform = ''), 120);
}

/* ═══════════════════════════════════════
   INIT
═══════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  displayEl    = document.getElementById('display');
  expressionEl = document.getElementById('expression');

  document.addEventListener('keydown', handleKeydown);

  // Expose functions globally so onclick="" attributes can reach them
  Object.assign(window, {
    inputNum,
    inputDot,
    inputOp,
    percent,
    deleteLast,
    clearAll,
    calculate
  });
});
