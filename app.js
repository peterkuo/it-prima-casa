'use strict';

const el = id => document.getElementById(id);
const storageKey = 'it-prima-casa.language';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const stateStore = createStateStorage();
const initialLoad = stateStore.load();

const DEFAULT_DRAFT = Object.freeze({
  regime: 'registro',
  rendita: '850.00',
  price: '250000.00',
  luxury: false
});

let draft = {
  regime: initialLoad.state.regime,
  rendita: String(initialLoad.state.rendita),
  price: String(initialLoad.state.price),
  luxury: Boolean(initialLoad.state.luxury)
};

let lastValidSnapshot = null;
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function formatInputEcho(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return String(val ?? '');
  return Math.abs(n - Math.round(n)) < 0.0001 ? String(Math.round(n)) : n.toFixed(2).replace(/0$/, '');
}

function persistValidState(res) {
  if (!res.ok) return;
  stateStore.save({
    schemaVersion: 2,
    regime: res.config.regime,
    rendita: res.config.rendita.toFixed(2),
    price: res.config.price.toFixed(2),
    luxury: res.config.luxury
  });
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatEur(amount) {
  const code = currentLang();
  return '€' + Math.round(amount).toLocaleString(code === 'it' ? 'it-IT' : 'en-US', {
    useGrouping: 'always'
  });
}

function formatEurExact(amount) {
  const code = currentLang();
  const hasCents = Math.abs(amount - Math.round(amount)) >= 0.005;
  return '€' + amount.toLocaleString(code === 'it' ? 'it-IT' : 'en-US', {
    useGrouping: 'always',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0
  });
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'it-prima-casa', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderChart(res) {
  const svg = el('compareSvg');
  if (!svg) return;
  const t = messages[currentLang()];
  if (!res || !res.ok) {
    svg.replaceChildren(
      svgEl('text', { x: 320, y: 53, 'text-anchor': 'middle', fill: '#5c665f', 'font-size': 14, 'font-weight': 600 }, '—')
    );
    return;
  }
  const labelX = 12;
  const barX = 132;
  const maxBarW = 390;
  const maxTotal = Math.max(res.prima.total, res.seconda.total, 1);

  const primaW = Math.max(12, Math.round((res.prima.total / maxTotal) * maxBarW));
  const secondaW = Math.max(12, Math.round((res.seconda.total / maxTotal) * maxBarW));

  const nodes = [
    svgEl('text', { x: labelX, y: 31, fill: '#222a24', 'font-size': 13, 'font-weight': 700 }, t.primaTitle),
    svgEl('rect', { x: barX, y: 14, width: maxBarW, height: 24, rx: 6, fill: '#ece9de' }),
    svgEl('rect', { x: barX, y: 14, width: primaW, height: 24, rx: 6, fill: '#2b5947' }),
    svgEl('text', { x: barX + maxBarW + 12, y: 31, fill: '#2b5947', 'font-size': 14, 'font-weight': 700 }, formatEurExact(res.prima.total)),

    svgEl('text', { x: labelX, y: 71, fill: '#222a24', 'font-size': 13, 'font-weight': 700 }, t.secondaTitle),
    svgEl('rect', { x: barX, y: 54, width: maxBarW, height: 24, rx: 6, fill: '#ece9de' }),
    svgEl('rect', { x: barX, y: 54, width: secondaW, height: 24, rx: 6, fill: '#b4432c' }),
    svgEl('text', { x: barX + maxBarW + 12, y: 71, fill: '#b4432c', 'font-size': 14, 'font-weight': 700 }, formatEurExact(res.seconda.total))
  ];

  svg.replaceChildren(...nodes);
}

function renderRetractedCard(prefix) {
  el(prefix + 'Badge').textContent = '—';
  el(prefix + 'Total').textContent = '—';
  el(prefix + 'Effective').textContent = '—';
  el(prefix + 'BaseVal').textContent = '—';
  el(prefix + 'MainVal').textContent = '—';
  el(prefix + 'FixedVal').textContent = '—';
}

function renderScenarioCard(prefix, scenario, t) {
  const ratePct = Math.round(scenario.rate * 100) + '%';
  el(prefix + 'Badge').textContent = ratePct;
  el(prefix + 'Total').textContent = formatEurExact(scenario.total);
  el(prefix + 'Effective').textContent = t.effectiveOfPrice.replace('{pct}', scenario.effectivePct.toFixed(2));

  if (scenario.regime === 'iva') {
    el(prefix + 'BaseLabel').textContent = t.basePrice;
    el(prefix + 'BaseVal').textContent = formatEurExact(scenario.taxableBase);
    el(prefix + 'MainLabel').textContent = t.taxIva.replace('{rate}', ratePct);
    el(prefix + 'MainVal').textContent = formatEurExact(scenario.mainTax);
    el(prefix + 'FixedLabel').textContent = t.fixedIva;
    el(prefix + 'FixedVal').textContent = formatEur(scenario.fixedDuties);
  } else {
    el(prefix + 'BaseLabel').textContent = t.baseCatastale.replace('{mult}', String(scenario.multiplier).replace('.', currentLang() === 'it' ? ',' : '.'));
    el(prefix + 'BaseVal').textContent = formatEurExact(scenario.taxableBase);
    const mainTemplate = scenario.minFloorApplied ? t.taxRegistroMin : t.taxRegistro;
    el(prefix + 'MainLabel').textContent = mainTemplate.replace('{rate}', ratePct);
    el(prefix + 'MainVal').textContent = formatEurExact(scenario.mainTax);
    el(prefix + 'FixedLabel').textContent = t.fixedRegistro;
    el(prefix + 'FixedVal').textContent = formatEur(scenario.fixedDuties);
  }
}

// Anchor the native slider step grid at the accepted value so a keyboard step
// and its reverse preserve exact offsets and never clamp high valid values down.
function syncAmountRange(range, input, rawValue) {
  const low = Number(input.min);
  const high = Number(input.max);
  const step = Number(range.step);
  const value = Number(rawValue);
  const valid = rawValue !== '' && Number.isFinite(value) && value >= low && value <= high;
  range.disabled = !valid;
  if (!valid) return;
  const below = Math.floor((value - low) / step + 1e-8);
  const above = Math.floor((high - value) / step + 1e-8);
  range.min = String(Number((value - below * step).toFixed(8)));
  range.max = String(Number((value + above * step).toFixed(8)));
  range.value = String(value);
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = evaluateExact(draft);

  const lawWarning = el('lawWarning');
  if (lawWarning) {
    lawWarning.hidden = !res.reviewNotice?.due;
  }

  for (const btn of document.querySelectorAll('[data-regime]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.regime === draft.regime));
  }
  for (const btn of document.querySelectorAll('[data-luxury]')) {
    btn.setAttribute('aria-pressed', String((btn.dataset.luxury === 'true') === draft.luxury));
  }

  el('renditaField').classList.toggle('is-dimmed', draft.regime === 'iva');
  el('renditaField').classList.toggle('is-active', draft.regime !== 'iva');
  el('priceField').classList.toggle('is-dimmed', false);
  el('priceField').classList.toggle('is-active', draft.regime === 'iva');

  const renditaInput = el('rendita');
  const priceInput = el('price');
  if (document.activeElement !== renditaInput) renditaInput.value = formatInputEcho(draft.rendita);
  if (document.activeElement !== priceInput) priceInput.value = formatInputEcho(draft.price);

  const renditaErr = res.fieldErrors.rendita;
  const priceErr = res.fieldErrors.price;
  renditaInput.setAttribute('aria-invalid', String(Boolean(renditaErr)));
  priceInput.setAttribute('aria-invalid', String(Boolean(priceErr)));

  const renditaErrEl = el('renditaError');
  const priceErrEl = el('priceError');
  renditaErrEl.hidden = !renditaErr;
  renditaErrEl.textContent = renditaErr ? t.errRenditaRange : '';
  priceErrEl.hidden = !priceErr;
  priceErrEl.textContent = priceErr ? t.errPriceRange : '';

  syncAmountRange(el('renditaRange'), renditaInput, renditaErr ? '' : draft.rendita);
  syncAmountRange(el('priceRange'), priceInput, priceErr ? '' : draft.price);

  el('ivaDeedNote').hidden = draft.regime !== 'iva';

  const shareBtn = el('share');
  const copyBtn = el('copySummary');
  const pill = el('savingsPill');

  if (!res.ok) {
    lastValidSnapshot = null;
    pill.dataset.zero = 'true';
    pill.textContent = t.invalidSummary;
    renderRetractedCard('prima');
    renderRetractedCard('seconda');
    renderChart(null);
    if (shareBtn) shareBtn.disabled = true;
    if (copyBtn) copyBtn.disabled = true;
    el('catastaleHint').textContent = draft.regime === 'iva' ? t.catastaleHintIva : '—';
    el('priceHint').textContent = draft.regime === 'iva' ? t.priceHintIva : t.priceHintRegistro;
    return;
  }

  lastValidSnapshot = res;
  if (shareBtn) shareBtn.disabled = false;
  if (copyBtn) copyBtn.disabled = false;

  if (draft.luxury) {
    pill.dataset.zero = 'true';
    pill.textContent = t.noSavingsBadge;
  } else if (res.savings === 0) {
    pill.dataset.zero = 'true';
    pill.textContent = t.noSavingsFloor.replace('{amount}', formatEurExact(REGISTRO_MIN_EUR));
  } else {
    pill.dataset.zero = 'false';
    pill.textContent = t.savingsBadge.replace('{amount}', formatEurExact(res.savings));
  }

  renderScenarioCard('prima', res.prima, t);
  renderScenarioCard('seconda', res.seconda, t);

  if (draft.regime === 'iva') {
    el('catastaleHint').textContent = t.catastaleHintIva;
  } else {
    el('catastaleHint').textContent = t.catastaleHint
      .replace('{prima}', formatEurExact(res.prima.taxableBase))
      .replace('{seconda}', formatEurExact(res.seconda.taxableBase));
  }
  el('priceHint').textContent = draft.regime === 'iva' ? t.priceHintIva : t.priceHintRegistro;

  renderChart(res);
}

function commitDraft(patch) {
  draft = { ...draft, ...patch };
  const res = evaluateExact(draft);
  persistValidState(res);
  render();
}

function buildSummaryText() {
  const t = messages[currentLang()];
  const res = lastValidSnapshot || evaluateExact(draft);
  if (!res.ok) return '';
  return t.summaryTemplate
    .replace('{regime}', draft.regime === 'iva' ? t.regimeIva : t.regimeRegistro)
    .replace('{rendita}', formatEurExact(res.config.rendita))
    .replace('{price}', formatEurExact(res.config.price))
    .replace('{prima}', formatEurExact(res.prima.total))
    .replace('{primaEff}', res.prima.effectivePct.toFixed(2))
    .replace('{seconda}', formatEurExact(res.seconda.total))
    .replace('{secondaEff}', res.seconda.effectivePct.toFixed(2))
    .replace('{savings}', formatEurExact(res.savings));
}

// Event wiring
for (const btn of document.querySelectorAll('[data-regime]')) {
  btn.onclick = () => commitDraft({ regime: btn.dataset.regime });
}

for (const btn of document.querySelectorAll('[data-luxury]')) {
  btn.onclick = () => commitDraft({ luxury: btn.dataset.luxury === 'true' });
}

function stepField(key, delta, min, max, fallback) {
  const cur = Number(draft[key]);
  const base = Number.isFinite(cur) && cur >= min && cur <= max ? cur : fallback;
  const next = Math.min(max, Math.max(min, Math.round((base + delta) * 100) / 100));
  commitDraft({ [key]: formatInputEcho(next) });
}

el('renditaDown').onclick = () => stepField('rendita', -100, RENDITA_MIN, RENDITA_MAX, DEFAULT_CONFIG.rendita);
el('renditaUp').onclick = () => stepField('rendita', 100, RENDITA_MIN, RENDITA_MAX, DEFAULT_CONFIG.rendita);
el('rendita').oninput = () => commitDraft({ rendita: el('rendita').value.trim() });
el('rendita').onblur = () => {
  const check = evaluateExact(draft);
  if (check.ok) el('rendita').value = formatInputEcho(check.config.rendita);
};
el('renditaRange').oninput = () => commitDraft({ rendita: el('renditaRange').value });

el('priceDown').onclick = () => stepField('price', -10000, PRICE_MIN, PRICE_MAX, DEFAULT_CONFIG.price);
el('priceUp').onclick = () => stepField('price', 10000, PRICE_MIN, PRICE_MAX, DEFAULT_CONFIG.price);
el('price').oninput = () => commitDraft({ price: el('price').value.trim() });
el('price').onblur = () => {
  const check = evaluateExact(draft);
  if (check.ok) el('price').value = formatInputEcho(check.config.price);
};
el('priceRange').oninput = () => commitDraft({ price: el('priceRange').value });

async function copyTextWithFallback(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch (error) {
    const focus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    try {
      (document.querySelector('dialog:modal') || document.body).append(field);
      field.select();
      if (!document.execCommand('copy')) throw error;
    } finally {
      field.remove();
      focus?.focus({ preventScroll: true });
    }
  }
}

async function copyTextWithFeedback(text) {
  const t = messages[currentLang()];
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText || typeof document.execCommand === 'function') {
      await copyTextWithFallback(text);
      showToast(t.shareCopied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
}

el('share').onclick = async () => {
  const text = buildSummaryText();
  if (!text) return;
  const t = messages[currentLang()];
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.shareTitle, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyTextWithFeedback(text);
};

el('copySummary').onclick = async () => {
  await copyTextWithFeedback(buildSummaryText());
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...draft };
  draft = { ...DEFAULT_DRAFT };
  const res = evaluateExact(draft);
  persistValidState(res);
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  draft = { ...lastUndoSnapshot };
  lastUndoSnapshot = null;
  const res = evaluateExact(draft);
  persistValidState(res);
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
