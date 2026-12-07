// Test end-to-end: uruchamia Thorium (lub Chromium/Edge) z załadowanym rozszerzeniem
// w tymczasowym profilu, sprawdza działanie i robi prawdziwe zrzuty ekranu.
// Użycie:  node tools/e2e.js [--shots]
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn, execSync } = require('child_process');

const root = path.join(__dirname, '..');
const WANT_SHOTS = process.argv.includes('--shots');
const LANG = (process.argv.find((a) => a.startsWith('--lang=')) || '--lang=en-US').slice(7);
const BROWSER = [
  process.env.E2E_BROWSER,
  path.join(process.env.LOCALAPPDATA || '', 'Thorium/Application/thorium.exe'),
  'C:/Program Files/Chromium/Application/chrome.exe'
].find((p) => p && fs.existsSync(p));
if (!BROWSER) throw new Error('Nie znaleziono Thorium/Chromium (ustaw E2E_BROWSER).');

const results = [];
const check = (name, ok, extra) => {
  results.push(ok);
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : ''));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- serwer testowy (strona bez atrapy API + dwa pliki SVG) -------------------
const demoPlain = fs.readFileSync(path.join(root, 'store', 'demo.html'), 'utf8')
  .replace(/<script src="stub\.js"><\/script>\s*/, '')
  .replace(/<script src="\.\.\/shared\/core\.js"><\/script>\s*/, '')
  .replace(/<script src="\.\.\/content\/content\.js"><\/script>\s*/, '');
const demo = demoPlain
  .replace('<div class="banner">', '<p><img id="logoB" src="/logo-black.svg" width="40" height="40" alt=""> ' +
    '<span style="background:#222;padding:4px"><img id="logoW" src="/logo-white.svg" width="40" height="40" alt=""></span></p>' +
    '<div class="banner">');
const svg = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${fill}"/></svg>`;
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/logo-black.svg')) { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(svg('#000')); }
  else if (req.url.startsWith('/logo-white.svg')) { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(svg('#fff')); }
  else { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(req.url.startsWith('/shot') ? demoPlain : demo); }
});

// ---- minimalny klient CDP -----------------------------------------------------
async function connect(port) {
  const info = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else listeners.forEach((l) => l(msg));
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((res, rej) => {
      const i = ++id;
      pending.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    });
  return { send, on: (l) => listeners.push(l), close: () => ws.close() };
}

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const pagePort = server.address().port;
  const pageUrl = `http://127.0.0.1:${pagePort}/`;

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-e2e-'));
  const debugPort = 9400 + Math.floor(Math.random() * 400);
  const child = spawn(BROWSER, [
    '--headless=new', `--user-data-dir=${profile}`, `--remote-debugging-port=${debugPort}`,
    `--load-extension=${root}`, '--no-first-run', '--no-default-browser-check',
    '--disable-gpu', '--hide-scrollbars', `--lang=${LANG}`, 'about:blank'
  ], { stdio: 'ignore' });

  let cdp;
  try {
    for (let i = 0; i < 60 && !cdp; i++) {
      try { cdp = await connect(debugPort); } catch (e) { await sleep(500); }
    }
    if (!cdp) throw new Error('Przeglądarka nie odpowiada');

    // service worker rozszerzenia
    // Szukamy service workera NASZEGO rozszerzenia (Thorium ma też wbudowane rozszerzenia).
    let sw = null;
    let swSessionFound = null;
    for (let i = 0; i < 40 && !sw; i++) {
      const { targetInfos } = await cdp.send('Target.getTargets');
      for (const t of targetInfos.filter((x) => x.type === 'service_worker' && x.url.includes('/background.js'))) {
        const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
        const r = await cdp.send('Runtime.evaluate', { expression: 'chrome.runtime.getManifest().short_name', returnByValue: true }, sessionId).catch(() => null);
        if (r && r.result && r.result.value === 'Voidwalker') { sw = t; swSessionFound = sessionId; break; }
      }
      if (!sw) await sleep(500);
    }
    check('rozszerzenie załadowane, service worker działa', !!sw, sw && sw.url);
    if (!sw) return;
    const extId = new URL(sw.url).host;
    const swSession = swSessionFound;
    const swEval = async (expr) => {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, swSession);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description || 'błąd');
      return r.result.value;
    };

    const pre = await swEval(`chrome.scripting.getRegisteredContentScripts({ids:['mt-pre']}).then(a=>a.length)`);
    check('skrypt przed-malowaniem (mt-pre) zarejestrowany', pre === 1);

    const menus = await swEval(`new Promise(r=>chrome.contextMenus.removeAll(()=>r('ok')))`).catch((e) => e.message);
    check('API menu kontekstowego dostępne', menus === 'ok', String(menus));

    // pomocnik: otwórz kartę, zrób coś, zamknij
    async function withTab(url, fn, viewport) {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const s = (m, p) => cdp.send(m, p, sessionId);
      await s('Page.enable');
      await s('Runtime.enable');
      if (viewport) await s('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: false });
      const errors = [];
      cdp.on((msg) => {
        if (msg.sessionId === sessionId && msg.method === 'Runtime.exceptionThrown') {
          errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
        }
      });
      await s('Page.navigate', { url });
      await sleep(2500);
      const ev = async (expr) => (await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
      const shot = async (file) => {
        const { data } = await s('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
        console.log('     zapisano ' + path.relative(root, file));
      };
      try { return await fn({ ev, shot, errors }); }
      finally { await cdp.send('Target.closeTarget', { targetId }); }
    }

    const setSettings = (obj) => swEval(`chrome.storage.local.clear().then(()=>chrome.storage.local.set(${JSON.stringify(obj)}))`);
    const htmlState = `JSON.stringify({cls:document.documentElement.className,mt:document.documentElement.dataset.mt,` +
      `svgDark:[...document.querySelectorAll('img[data-mt-svg-dark]')].map(i=>i.id)})`;
    const VP = { width: 1280, height: 800 };
    const shotsDir = path.join(root, 'store', 'screenshots');

    // 1) silnik filtra
    await setSettings({ enabled: true, preset: 'graphite', engine: 'filter', skipDark: true });
    await withTab(pageUrl, async ({ ev, errors }) => {
      const st = JSON.parse(await ev(htmlState));
      check('filtr: klasa mt-on i znacznik data-mt=on', st.cls.includes('mt-on') && st.mt === 'on', JSON.stringify(st));
      check('filtr: czarne logo SVG wykryte jako ciemne (pobranie przez service worker)', st.svgDark.includes('logoB'), JSON.stringify(st.svgDark));
      check('filtr: białe logo SVG NIE jest oznaczone jako ciemne', !st.svgDark.includes('logoW'));
      check('filtr: brak wyjątków JS na stronie', errors.length === 0, errors.join('; '));
    }, VP);

    // 2) silnik dynamiczny
    await setSettings({ enabled: true, preset: 'forest', engine: 'dynamic', skipDark: true });
    await withTab(pageUrl, async ({ ev, errors }) => {
      const st = JSON.parse(await ev(htmlState));
      const attrs = await ev(`document.querySelectorAll('[data-mt-bg],[data-mt-fg]').length`);
      check('dynamiczny: klasa mt-dyn i przemalowane elementy', st.cls.includes('mt-dyn') && attrs > 10, `${st.cls} / ${attrs} elementów`);
      check('dynamiczny: brak wyjątków JS na stronie', errors.length === 0, errors.join('; '));
      // Shadow DOM: biały element w otwartym korzeniu dodanym po załadowaniu strony
      await ev(`(()=>{const h=document.createElement('div');document.body.appendChild(h);` +
        `const sr=h.attachShadow({mode:'open'});sr.innerHTML='<div id="sd" style="background:#fff;color:#000;padding:8px">shadow</div>';window.__sr=sr;})()`);
      await sleep(2200);
      const sh = JSON.parse(await ev(`JSON.stringify({bg:window.__sr.getElementById('sd').hasAttribute('data-mt-bg'),` +
        `computed:getComputedStyle(window.__sr.getElementById('sd')).backgroundColor,style:!!window.__sr.querySelector('style#mt-rules')})`));
      check('dynamiczny: Shadow DOM przemalowany', sh.bg && sh.style && sh.computed !== 'rgb(255, 255, 255)', JSON.stringify(sh));
    }, VP);

    // 3) wyłączenie per strona i globalne
    await setSettings({ enabled: true, preset: 'graphite', engine: 'filter', sites: { '127.0.0.1': 'off' } });
    await withTab(pageUrl, async ({ ev }) => {
      const st = JSON.parse(await ev(htmlState));
      check('ustawienie per strona "wyłącz": brak klasy, data-mt=off', st.cls === '' && st.mt === 'off', JSON.stringify(st));
    }, VP);
    await setSettings({ enabled: false });
    await withTab(pageUrl, async ({ ev }) => {
      const st = JSON.parse(await ev(htmlState));
      check('wyłączenie globalne: brak klasy', st.cls === '' && st.mt === 'off', JSON.stringify(st));
    }, VP);

    // 4) strony rozszerzenia: popup i opcje – bez błędów
    await setSettings({ enabled: true, preset: 'void', engine: 'filter' });
    await withTab(`chrome-extension://${extId}/popup/popup.html`, async ({ ev, errors, shot }) => {
      const n = await ev(`document.querySelectorAll('.swatch').length`);
      const title = await ev(`document.querySelector('h1').textContent`);
      check('popup: 11 kafelków wersji i nazwa Voidwalker', n === 11 && title === 'Voidwalker', `${n} / ${title}`);
      const expect = LANG.startsWith('pl') ? ['Wersja kolorystyczna', 'Pustka'] : ['Color version', 'Void'];
      const got = [await ev(`document.querySelector('[data-i18n="colorVersion"]').textContent`),
        await ev(`document.querySelector('.swatch[data-id="void"]').title`)];
      check(`popup: interfejs przetłumaczony (${LANG})`, got[0] === expect[0] && got[1] === expect[1], got.join(' / '));
      const opt = await ev(`[...document.querySelectorAll('#siteSelect option')].length`);
      check('popup: brak niezlokalizowanych kluczy', !(await ev(`document.body.innerText.includes('preset_')`)));
      check('popup: brak wyjątków JS', errors.length === 0, errors.join('; '));
    }, { width: 340, height: 740 });
    await withTab(`chrome-extension://${extId}/options/options.html`, async ({ ev, errors }) => {
      const ok = await ev(`!!document.getElementById('export') && !!document.getElementById('file')`);
      check('opcje: strona kopii ustawień się ładuje', ok && errors.length === 0, errors.join('; '));
    }, VP);

    // 5) prawdziwe zrzuty ekranu
    if (WANT_SHOTS) {
      const shots = [
        ['1-polnoc', 'midnight', 'dynamic'], ['2-pustka', 'void', 'dynamic'],
        ['3-las', 'forest', 'dynamic'], ['4-cieply', 'warm', 'dynamic']
      ];
      for (const [name, preset, engine] of shots) {
        await setSettings({ enabled: true, preset, engine, skipDark: true });
        await withTab(pageUrl + 'shot', async ({ shot }) => { await shot(path.join(shotsDir, `${name}-1280x800.png`)); }, VP);
      }
    }
  } finally {
    if (cdp) cdp.close();
    try { execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' }); } catch (e) { /* już zamknięty */ }
    server.close();
    await sleep(500);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* profil jeszcze zablokowany */ }
  }
}

main().then(() => {
  const failed = results.filter((x) => !x).length;
  console.log(`\n${results.length - failed}/${results.length} testów zaliczonych`);
  process.exit(failed ? 1 : 0);
}).catch((e) => { console.error('BŁĄD:', e.message); try { server.close(); } catch (x) {} process.exit(2); });
