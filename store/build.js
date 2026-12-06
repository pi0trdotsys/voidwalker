// Generuje zrzuty ekranu i kafelek do Chrome Web Store (potrzebny zainstalowany Chrome).
// Użycie:  node store/build.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Nie znaleziono Chrome/Edge');

// popup-frame.html = popup.html + atrapa API wstawiona przed skryptami
const popup = fs.readFileSync(path.join(root, 'popup', 'popup.html'), 'utf8')
  .replace('href="popup.css"', 'href="../popup/popup.css"')
  .replace('src="../icons/', 'src="../icons/')
  .replace('<script src="../shared/core.js">', '<script src="stub.js"></script>\n  <script src="../shared/core.js">')
  .replace('<script src="popup.js">', '<script src="../popup/popup.js">');
fs.writeFileSync(path.join(__dirname, 'popup-frame.html'), popup);

const out = path.join(__dirname, 'screenshots');
fs.mkdirSync(out, { recursive: true });
const url = (f, hash) => 'file:///' + path.join(__dirname, f).replace(/\\/g, '/') + (hash || '');

function shot(name, page, hash, w, h) {
  const file = path.join(out, name);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--virtual-time-budget=4000',
    `--screenshot=${file}`, url(page, hash)
  ], { stdio: 'ignore' });
  console.log(name);
}

shot('1-polnoc-1280x800.png',   'demo.html', '#preset=midnight&engine=dynamic', 1280, 800);
shot('2-grafit-1280x800.png',   'demo.html', '#preset=graphite&engine=filter',  1280, 800);
shot('3-las-1280x800.png',      'demo.html', '#preset=forest&engine=dynamic',   1280, 800);
shot('4-cieply-1280x800.png',   'demo.html', '#preset=warm&engine=dynamic',     1280, 800);
shot('5-popup-1280x800.png',    'popup-shot.html', '', 1280, 800);
shot('kafelek-440x280.png',     'tile.html', '', 440, 280);
