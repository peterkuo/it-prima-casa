'use strict';

const el = id => document.getElementById(id);
const storageKey = 'it-prima-casa.language';
const stateKey = 'it-prima-casa.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  regime: 'registro',
  rendita: 850,
  price: 250000,
  luxury: false
});

let state = loadState();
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

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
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
  return '€' + Math.round(amount).toLocaleString(code === 'it' ? 'it-IT' : 'en-US');
}

function formatEurExact(amount) {
  const code = currentLang();
  const hasCents = Math.abs(amount - Math.round(amount)) >= 0.005;
  return '€' + amount.toLocaleString(code === 'it' ? 'it-IT' : 'en-US', {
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
  const W = 640;
  const H = 96;
  const labelX = 12;
  const barX = 132;
  const maxBarW = 390;
  const maxTotal = Math.max(res.prima.total, res.seconda.total, 1);

  const primaW = Math.max(12, Math.round((res.prima.total / maxTotal) * maxBarW));
  const secondaW = Math.max(12, Math.round((res.seconda.total / maxTotal) * maxBarW));

  const nodes = [
    // Row 1: Prima Casa
    svgEl('text', { x: labelX, y: 31, fill: '#222a24', 'font-size': 13, 'font-weight': 700 }, t.primaTitle),
    svgEl('rect', { x: barX, y: 14, width: maxBarW, height: 24, rx: 6, fill: '#ece9de' }),
    svgEl('rect', { x: barX, y: 14, width: primaW, height: 24, rx: 6, fill: '#2b5947' }),
    svgEl('text', { x: barX + maxBarW + 12, y: 31, fill: '#2b5947', 'font-size': 14, 'font-weight': 700 }, formatEur(res.prima.total)),

    // Row 2: Seconda Casa
    svgEl('text', { x: labelX, y: 71, fill: '#222a24', 'font-size': 13, 'font-weight': 700 }, t.secondaTitle),
    svgEl('rect', { x: barX, y: 54, width: maxBarW, height: 24, rx: 6, fill: '#ece9de' }),
    svgEl('rect', { x: barX, y: 54, width: secondaW, height: 24, rx: 6, fill: '#b4432c' }),
    svgEl('text', { x: barX + maxBarW + 12, y: 71, fill: '#b4432c', 'font-size': 14, 'font-weight': 700 }, formatEur(res.seconda.total))
  ];

  svg.replaceChildren(...nodes);
}

function renderScenarioCard(prefix, scenario, t) {
  const ratePct = Math.round(scenario.rate * 100) + '%';
  el(prefix + 'Badge').textContent = ratePct;
  el(prefix + 'Total').textContent = formatEur(scenario.total);
  el(prefix + 'Effective').textContent = t.effectiveOfPrice.replace('{pct}', scenario.effectivePct.toFixed(2));

  if (scenario.regime === 'iva') {
    el(prefix + 'BaseLabel').textContent = t.basePrice;
    el(prefix + 'BaseVal').textContent = formatEur(scenario.taxableBase);
    el(prefix + 'MainLabel').textContent = t.taxIva.replace('{rate}', ratePct);
    el(prefix + 'MainVal').textContent = formatEur(scenario.mainTax);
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

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = compareTaxes(state);
  state = res.config;

  const pill = el('savingsPill');
  if (state.luxury) {
    pill.dataset.zero = 'true';
    pill.textContent = t.noSavingsBadge;
  } else {
    pill.dataset.zero = 'false';
    pill.textContent = t.savingsBadge.replace('{amount}', formatEur(res.savings));
  }

  renderScenarioCard('prima', res.prima, t);
  renderScenarioCard('seconda', res.seconda, t);

  el('ivaDeedNote').hidden = state.regime !== 'iva';

  for (const btn of document.querySelectorAll('[data-regime]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.regime === state.regime));
  }
  for (const btn of document.querySelectorAll('[data-luxury]')) {
    btn.setAttribute('aria-pressed', String((btn.dataset.luxury === 'true') === state.luxury));
  }

  el('renditaField').classList.toggle('is-dimmed', state.regime === 'iva');
  el('priceField').classList.toggle('is-dimmed', false);

  const renditaInput = el('rendita');
  if (document.activeElement !== renditaInput) renditaInput.value = String(state.rendita);
  el('renditaRange').value = String(Math.min(3500, Math.max(100, state.rendita)));

  const priceInput = el('price');
  if (document.activeElement !== priceInput) priceInput.value = String(state.price);
  el('priceRange').value = String(Math.min(1000000, Math.max(50000, state.price)));

  el('catastaleHint').textContent = t.catastaleHint
    .replace('{prima}', formatEur(state.rendita * MULTIPLIER_PRIMA))
    .replace('{seconda}', formatEur(state.rendita * MULTIPLIER_SECONDA));
  el('priceHint').textContent = state.regime === 'iva' ? t.priceHintIva : t.priceHintRegistro;

  renderChart(res);
}

function buildSummaryText() {
  const t = messages[currentLang()];
  const res = compareTaxes(state);
  return t.summaryTemplate
    .replace('{regime}', state.regime === 'iva' ? t.regimeIva : t.regimeRegistro)
    .replace('{rendita}', formatEur(state.rendita))
    .replace('{price}', formatEur(state.price))
    .replace('{prima}', formatEur(res.prima.total))
    .replace('{primaEff}', res.prima.effectivePct.toFixed(2))
    .replace('{seconda}', formatEur(res.seconda.total))
    .replace('{secondaEff}', res.seconda.effectivePct.toFixed(2))
    .replace('{savings}', formatEur(res.savings));
}

// Event wiring
for (const btn of document.querySelectorAll('[data-regime]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, regime: btn.dataset.regime });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-luxury]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, luxury: btn.dataset.luxury === 'true' });
    saveState();
    render();
  };
}

function updateRendita(next) {
  state = normalizeConfig({ ...state, rendita: next });
  saveState();
  render();
}

el('renditaDown').onclick = () => updateRendita(state.rendita - 100);
el('renditaUp').onclick = () => updateRendita(state.rendita + 100);
el('rendita').oninput = () => {
  const v = Number(el('rendita').value);
  if (Number.isFinite(v) && v >= 50) updateRendita(v);
};
el('rendita').onblur = () => { el('rendita').value = String(state.rendita); };
el('renditaRange').oninput = () => updateRendita(Number(el('renditaRange').value));

function updatePrice(next) {
  state = normalizeConfig({ ...state, price: next });
  saveState();
  render();
}

el('priceDown').onclick = () => updatePrice(state.price - 10000);
el('priceUp').onclick = () => updatePrice(state.price + 10000);
el('price').oninput = () => {
  const v = Number(el('price').value);
  if (Number.isFinite(v) && v >= 10000) updatePrice(v);
};
el('price').onblur = () => { el('price').value = String(state.price); };
el('priceRange').oninput = () => updatePrice(Number(el('priceRange').value));

async function copyTextWithFeedback(text) {
  const t = messages[currentLang()];
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.shareCopied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
}

el('share').onclick = async () => {
  const t = messages[currentLang()];
  const text = buildSummaryText();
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
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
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
