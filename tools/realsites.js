// Test na prawdziwych stronach: ładuje wybrane witryny z włączonym rozszerzeniem (oba silniki),
// mierzy wyjątki JS, czas przetwarzania i odsetek "jasnych" punktów na ekranie; zapisuje zrzuty.
// Użycie: node tools/realsites.js [url ...]   (wyniki w dist/realsites/)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const BROWSER = [process.env.E2E_BROWSER, path.join(process.env.LOCALAPPDATA || '', 'Thorium/Application/thorium.exe'),
  'C:/Program Files/Chromium/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
if (!BROWSER) throw new Error('Nie znaleziono Thorium/Chromium (ustaw E2E_BROWSER).');

const SITES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://en.wikipedia.org/wiki/Dark_mode',
  'https://github.com/pi0trdotsys/voidwalker',
  'https://news.ycombinator.com/',
  'https://www.youtube.com/',
  'https://developer.mozilla.org/en-US/docs/Web/CSS/filter',
  'https://stackoverflow.com/questions',
  'https://www.bbc.com/news'
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = path.join(root, 'dist', 'realsites');
fs.mkdirSync(out, { recursive: true });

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
  return {
    send: (method, params = {}, sessionId) => new Promise((res, rej) => {
      const i = ++id; pending.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    }),
    on: (l) => listeners.push(l), close: () => ws.close()
  };
}

// Odsetek punktów siatki, których efektywne tło (po przejściu w górę drzewa) jest jasne.
const LIGHT_PROBE = `(() => {
  const lum = (s) => { const m = s.match(/[\\d.]+/g); if (!m) return null; const [r,g,b,a=1] = m.map(Number);
    return a < 0.05 ? null : (0.2126*r + 0.7152*g + 0.0722*b) / 255; };
  let light = 0, n = 0;
  for (let i = 1; i < 12; i++) for (let j = 1; j < 8; j++) {
    let el = document.elementFromPoint(innerWidth * i / 12, innerHeight * j / 8); let l = null;
    while (el && l === null) { l = lum(getComputedStyle(el).backgroundColor); el = el.parentElement; }
    if (l === null) l = 1; n++; if (l > 0.6) light++;
  }
  return { lightPct: Math.round(100 * light / n), attrs: document.querySelectorAll('[data-mt-bg],[data-mt-fg]').length,
           cls: document.documentElement.className };
})()`;

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vw-real-'));
  const port = 9800 + Math.floor(Math.random() * 100);
  const child = spawn(BROWSER, ['--headless=new', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`,
    `--load-extension=${root}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--lang=en-US',
    '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  let cdp;
  try {
    for (let i = 0; i < 60 && !cdp; i++) { try { cdp = await connect(port); } catch (e) { await sleep(500); } }
    if (!cdp) throw new Error('Przeglądarka nie odpowiada');
    let swSession = null;
    for (let i = 0; i < 40 && !swSession; i++) {
      const { targetInfos } = await cdp.send('Target.getTargets');
      for (const t of targetInfos.filter((x) => x.type === 'service_worker' && x.url.includes('/background.js'))) {
        const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
        const r = await cdp.send('Runtime.evaluate', { expression: 'chrome.runtime.getManifest().short_name', returnByValue: true }, sessionId).catch(() => null);
        if (r && r.result && r.result.value === 'Voidwalker') { swSession = sessionId; break; }
      }
      if (!swSession) await sleep(500);
    }
    if (!swSession) throw new Error('Brak service workera rozszerzenia');
    const setSettings = (o) => cdp.send('Runtime.evaluate', {
      expression: `chrome.storage.local.clear().then(()=>chrome.storage.local.set(${JSON.stringify(o)}))`, awaitPromise: true }, swSession);

    console.log('strona'.padEnd(52) + 'silnik'.padEnd(9) + 'jasne%'.padEnd(8) + 'elem.'.padEnd(7) + 'wyjątki');
    for (const url of SITES) {
      for (const engine of ['filter', 'dynamic']) {
        await setSettings({ enabled: true, preset: 'graphite', engine, skipDark: true });
        const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
        const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
        const s = (m, p) => cdp.send(m, p, sessionId);
        const errors = [];
        cdp.on((msg) => { if (msg.sessionId === sessionId && msg.method === 'Runtime.exceptionThrown') {
          const d = msg.params.exceptionDetails; const url = d.url || ''; // tylko błędy z rozszerzenia
          if (url.startsWith('chrome-extension://')) errors.push((d.exception?.description || d.text).split('\n')[0]); } });
        await s('Page.enable'); await s('Runtime.enable');
        await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
        let res = null, note = '';
        try {
          await s('Page.navigate', { url });
          await sleep(6000);
          res = (await s('Runtime.evaluate', { expression: LIGHT_PROBE, returnByValue: true })).result.value;
          const { data } = await s('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(out, `${new URL(url).hostname}-${engine}.png`), Buffer.from(data, 'base64'));
        } catch (e) { note = e.message; }
        console.log(url.replace(/^https?:\/\//, '').slice(0, 50).padEnd(52) + engine.padEnd(9) +
          String(res ? res.lightPct : '-').padEnd(8) + String(res ? res.attrs : '-').padEnd(7) +
          (errors.length ? errors.join(' | ') : 'brak') + (note ? '  [' + note + ']' : ''));
        await cdp.send('Target.closeTarget', { targetId });
      }
    }
    console.log('\nZrzuty: ' + path.relative(root, out));
  } finally {
    try { cdp && cdp.close(); } catch (e) { /* ignore */ }
    child.kill();
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }
})().catch((e) => { console.error(e); process.exit(1); });
