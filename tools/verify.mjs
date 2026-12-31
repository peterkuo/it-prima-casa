import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class IT-only it + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'it']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['it-IT', 'en-US']), 'it');
  assert.equal(detectLanguage(['en-GB', 'it']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'it']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'it']), 'en');
  assert.equal(detectLanguage([], 'it'), 'it');
});

test('calculation engine accuracy across Valore Catastale, Registro, IVA, €1,000 floor and luxury rules', () => {
  // Standard Registro with Rendita = €1,000
  const reg = calc.compareTaxes({ regime: 'registro', rendita: 1000, price: 250000, luxury: false });
  assert.equal(reg.prima.taxableBase, 115500);
  assert.equal(reg.prima.mainTax, 2310); // 2% of 115,500
  assert.equal(reg.prima.fixedDuties, 100); // 50 + 50
  assert.equal(reg.prima.total, 2410);
  assert.equal(reg.prima.minFloorApplied, false);

  assert.equal(reg.seconda.taxableBase, 126000);
  assert.equal(reg.seconda.mainTax, 11340); // 9% of 126,000
  assert.equal(reg.seconda.fixedDuties, 100);
  assert.equal(reg.seconda.total, 11440);
  assert.equal(reg.savings, 9030);

  // €1,000 minimum Registro floor boundary: Rendita = €200
  // Prima: 200 * 115.5 = 23,100 -> 2% = €462 -> floored to €1,000 -> total €1,100
  // Seconda: 200 * 126 = 25,200 -> 9% = €2,268 -> total €2,368
  const floorCase = calc.compareTaxes({ regime: 'registro', rendita: 200, price: 100000, luxury: false });
  assert.equal(floorCase.prima.rawRegistro, 462);
  assert.equal(floorCase.prima.mainTax, 1000);
  assert.equal(floorCase.prima.minFloorApplied, true);
  assert.equal(floorCase.prima.total, 1100);
  assert.equal(floorCase.seconda.mainTax, 2268);
  assert.equal(floorCase.seconda.minFloorApplied, false);
  assert.equal(floorCase.seconda.total, 2368);

  // Builder IVA mode: Price = €250,000
  // Prima: 4% = €10,000 + €600 (200+200+200) = €10,600
  // Seconda: 10% = €25,000 + €600 = €25,600
  const ivaCase = calc.compareTaxes({ regime: 'iva', rendita: 850, price: 250000, luxury: false });
  assert.equal(ivaCase.prima.taxableBase, 250000);
  assert.equal(ivaCase.prima.mainTax, 10000);
  assert.equal(ivaCase.prima.fixedDuties, 600);
  assert.equal(ivaCase.prima.total, 10600);
  assert.equal(ivaCase.seconda.mainTax, 25000);
  assert.equal(ivaCase.seconda.total, 25600);
  assert.equal(ivaCase.savings, 15000);

  // Luxury category A/1, A/8, A/9 excludes Prima Casa benefit
  const luxReg = calc.compareTaxes({ regime: 'registro', rendita: 1000, price: 500000, luxury: true });
  assert.equal(luxReg.prima.benefitApplied, false);
  assert.equal(luxReg.prima.total, luxReg.seconda.total);
  assert.equal(luxReg.savings, 0);

  const luxIva = calc.compareTaxes({ regime: 'iva', rendita: 1000, price: 500000, luxury: true });
  assert.equal(luxIva.prima.rate, 0.22);
  assert.equal(luxIva.seconda.rate, 0.22);
  assert.equal(luxIva.prima.total, 110600);
  assert.equal(luxIva.savings, 0);

  // Out-of-bounds input clamping
  const clamped = calc.normalizeConfig({ regime: 'unknown', rendita: -99, price: 50 });
  assert.equal(clamped.regime, 'registro');
  assert.equal(clamped.rendita, 50);
  assert.equal(clamped.price, 10000);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const stripped = html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g, '')
    .replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=it-prima-casa&amp;lang=en"/);
  assert.match(read('index.html'), /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(read('index.html').replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), { document: {
    addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
    getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
  } });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: { match: async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      } },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = { registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  runInNewContext(read('sw.js'), { self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); } });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null };
    const active = { postMessage(message, [port]) {
      assert.equal(message, 'check-and-update');
      checks++;
      port.postMessage(10);
    } };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), { document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ } });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'it-prima-casa');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=it'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/it-prima-casa/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=it&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/it-prima-casa/');
    assert.equal(u.searchParams.get('t'), 'it-prima-casa');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///it-prima-casa/index.html', 'http://localhost/it-prima-casa/',
    'https://example.org/it-prima-casa/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
        'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:it-prima-casa:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('calculator-kit adapter matches all 12 independent oracles and exact BigInt rounding', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.appId, 'it-prima-casa');
  assert.ok(oracleDoc.cases.length >= 12);
  assert.equal(calc.LAW_META.reviewDue, '2027-01-15');
  for (const k of ['region', 'taxYear', 'effectiveFrom', 'reviewDue', 'authority', 'officialUrl', 'timeZone']) {
    assert.equal(calc.LAW_META[k], calc.CALC_DESCRIPTOR.LAW_META[k], `LAW_META drift on ${k}`);
  }

  const fieldMap = {
    primaBenefitApplied: r => r.prima.benefitApplied,
    primaMultNum: r => String(Math.round(r.prima.multiplier * 10)),
    primaRateBps: r => String(Math.round(r.prima.rate * 10000)),
    secondaRateBps: r => String(Math.round(r.seconda.rate * 10000)),
    primaTaxableBase: r => r.prima.taxableBaseMinor,
    secondaTaxableBase: r => r.seconda.taxableBaseMinor,
    primaRawRegistro: r => String(Math.round(r.prima.rawRegistro * 100)),
    secondaRawRegistro: r => String(Math.round(r.seconda.rawRegistro * 100)),
    primaMainTax: r => r.prima.mainTaxMinor,
    secondaMainTax: r => r.seconda.mainTaxMinor,
    primaFixedDuties: r => r.prima.fixedDutiesMinor,
    primaMinFloorApplied: r => r.prima.minFloorApplied,
    secondaMinFloorApplied: r => r.seconda.minFloorApplied,
    primaTotal: r => r.prima.totalMinor,
    secondaTotal: r => r.seconda.totalMinor,
    primaEffectiveBps: r => String(Math.round(r.prima.effectivePct * 100)),
    secondaEffectiveBps: r => String(Math.round(r.seconda.effectivePct * 100)),
    savings: r => r.savingsMinor
  };

  for (const oc of oracleDoc.cases) {
    const res = calc.evaluateExact(oc.input, { evaluationDate: oc.evaluationDate });
    assert.equal(res.ok, true, oc.id);
    for (const [k, exp] of Object.entries(oc.expected)) {
      if (!Object.hasOwn(fieldMap, k)) continue;
      assert.deepEqual(fieldMap[k](res), exp, `${oc.id} -> ${k}`);
    }
  }

  // Exact HALF_UP on former IEEE-754 .005 floating-point trap cases
  const f1 = calc.evaluateExact({ regime: 'registro', rendita: '4114.11', price: '250000.00', luxury: false });
  assert.equal(f1.prima.taxableBaseMinor, '47517971');
  const f2 = calc.evaluateExact({ regime: 'registro', rendita: '1284.25', price: '250000.00', luxury: false });
  assert.equal(f2.seconda.mainTaxMinor, '1456340');
});

test('invalid, empty, and out-of-range inputs retract derived results cleanly', () => {
  for (const bad of [
    { regime: 'iva', rendita: '850', price: '', luxury: false },
    { regime: 'iva', rendita: '850', price: '0', luxury: false },
    { regime: 'iva', rendita: '850', price: '9999.99', luxury: false },
    { regime: 'iva', rendita: '850', price: '10000000.01', luxury: false }
  ]) {
    const res = calc.evaluateExact(bad);
    assert.equal(res.ok, false);
    assert.equal(res.actionsAllowed, false);
    assert.equal(res.errorField, 'price');
    assert.equal(res.prima, null);
    assert.equal(res.seconda, null);
  }
  for (const bad of [
    { regime: 'registro', rendita: '', price: '250000', luxury: false },
    { regime: 'registro', rendita: '0', price: '250000', luxury: false },
    { regime: 'registro', rendita: '49.99', price: '250000', luxury: false },
    { regime: 'registro', rendita: '50000.01', price: '250000', luxury: false },
    { regime: 'registro', rendita: '850.123', price: '250000', luxury: false }
  ]) {
    const res = calc.evaluateExact(bad);
    assert.equal(res.ok, false);
    assert.equal(res.actionsAllowed, false);
    assert.equal(res.errorField, 'rendita');
  }
});

test('LAW_META reviewDue boundary flips cleanly after 2027-01-15 (Europe/Rome)', () => {
  assert.equal(calc.checkReviewDue(new Date('2027-01-15T12:00:00Z')).due, false);
  assert.equal(calc.checkReviewDue(new Date('2027-01-16T00:05:00Z')).due, true);
});

test('v1 <-> v2 state migration preserves legacy data and supports lossless rollback', () => {
  const store = new Map([
    ['it-prima-casa.state.v1', JSON.stringify({ schemaVersion: 1, regime: 'iva', rendita: 920.5, price: 315000, luxury: true })]
  ]);
  const adapter = {
    get: k => (store.has(k) ? store.get(k) : null),
    set: (k, v) => { store.set(k, String(v)); return store.get(k) === String(v); },
    remove: k => { store.delete(k); return !store.has(k); }
  };

  // 1. Upgrade v1 -> v2
  const s1 = calc.createStateStorage(adapter);
  const loaded1 = s1.load();
  assert.equal(loaded1.state.regime, 'iva');
  assert.equal(loaded1.state.rendita, '920.50');
  assert.equal(loaded1.state.price, '315000.00');
  assert.equal(loaded1.state.luxury, true);

  // 2. Edit in v2 -> projects losslessly back to v1 mirror
  const edited = { schemaVersion: 2, regime: 'registro', rendita: '1250.25', price: '1500000.00', luxury: false };
  const saveRes = s1.save(edited);
  assert.equal(saveRes.saved, true);
  const mirroredV1 = JSON.parse(store.get('it-prima-casa.state.v1'));
  assert.equal(mirroredV1.regime, 'registro');
  assert.equal(mirroredV1.rendita, 1250.25);
  assert.equal(mirroredV1.price, 1500000);
  assert.equal(mirroredV1.luxury, false);

  // 3. Simulate rollback to v1 (drop v2), edit on v1, then re-upgrade to v2
  store.delete('it-prima-casa.state.v2');
  store.set('it-prima-casa.state.v1', JSON.stringify({ ...mirroredV1, rendita: 1380.75 }));
  const s2 = calc.createStateStorage(adapter);
  const reloaded = s2.load();
  assert.equal(reloaded.state.rendita, '1380.75');
  assert.equal(reloaded.state.price, '1500000.00');
  assert.equal(reloaded.state.regime, 'registro');
});
