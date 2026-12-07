/* Voidwalker – tło: skróty, menu kontekstowe, pre-paint, pobieranie SVG. */
importScripts('shared/core.js');

const PRE_ID = 'mt-pre';

async function getSettings() {
  return DM.merge(await chrome.storage.local.get(null));
}

// ---- znaczek OFF na ikonie ---------------------------------------------------
async function updateBadge() {
  const s = await getSettings();
  if (s.enabled) {
    await chrome.action.setBadgeText({ text: '' });
  } else {
    await chrome.action.setBadgeText({ text: 'OFF' });
    await chrome.action.setBadgeBackgroundColor({ color: '#6b7280' });
  }
}

// ---- ciemne tło przed pierwszym malowaniem (brak białego błysku) -------------
// Skrypt CSS rejestrujemy tylko, gdy rozszerzenie jest włączone i nie zależy
// od motywu systemu – inaczej strony wyłączone mrugałyby na ciemno.
async function syncPrePaint() {
  try {
    const s = await getSettings();
    const want = s.enabled && !s.followSystem && !s.schedule.enabled;
    const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [PRE_ID] });
    if (want && !existing.length) {
      await chrome.scripting.registerContentScripts([{
        id: PRE_ID,
        matches: ['http://*/*', 'https://*/*'],
        css: ['content/pre.css'],
        runAt: 'document_start',
        allFrames: false,
        persistAcrossSessions: true
      }]);
    } else if (!want && existing.length) {
      await chrome.scripting.unregisterContentScripts({ ids: [PRE_ID] });
    }
  } catch (e) { /* rejestracja nie jest krytyczna */ }
}

// ---- menu kontekstowe --------------------------------------------------------
function createMenus() {
  chrome.contextMenus.removeAll(() => {
    const contexts = ['page', 'action'];
    chrome.contextMenus.create({ id: 'toggle-site', title: chrome.i18n.getMessage('menuToggleSite'), contexts });
    chrome.contextMenus.create({ id: 'next-preset', title: chrome.i18n.getMessage('menuNext'), contexts });
    chrome.contextMenus.create({ id: 'toggle-global', title: chrome.i18n.getMessage('menuToggleGlobal'), contexts });
  });
}

async function nextPreset() {
  const s = await getSettings();
  const i = DM.PRESETS.findIndex((p) => p.id === s.preset);
  const next = DM.PRESETS[(i + 1) % DM.PRESETS.length].id;
  await chrome.storage.local.set({ preset: next, enabled: true });
}

async function toggleSite(tab) {
  let host = '';
  try {
    const u = new URL(tab && tab.url);
    if (/^https?:$/.test(u.protocol)) host = DM.hostKey(u.hostname);
  } catch (e) { /* brak adresu */ }
  if (!host) return;
  const s = await getSettings();
  const sites = Object.assign({}, s.sites);
  if (sites[host] === 'off') delete sites[host];
  else sites[host] = 'off';
  await chrome.storage.local.set({ sites });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'toggle-site') await toggleSite(tab);
  else if (info.menuItemId === 'next-preset') await nextPreset();
  else if (info.menuItemId === 'toggle-global') {
    const s = await getSettings();
    await chrome.storage.local.set({ enabled: !s.enabled });
  }
});

// ---- skróty klawiszowe -------------------------------------------------------
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-dark') {
    const s = await getSettings();
    await chrome.storage.local.set({ enabled: !s.enabled });
  } else if (command === 'next-preset') {
    await nextPreset();
  }
});

// ---- analiza SVG dla skryptu treści ------------------------------------------
async function fetchSvg(url) {
  if (!/^https?:\/\//i.test(url)) throw new Error('bad url');
  const r = await fetch(url, { credentials: 'omit', cache: 'force-cache' });
  if (!r.ok) throw new Error('http ' + r.status);
  return (await r.text()).slice(0, 300000);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'fetch-svg' && sender.tab && typeof msg.url === 'string') {
    fetchSvg(msg.url)
      .then((text) => sendResponse({ ok: true, text }))
      .catch(() => sendResponse({ ok: false }));
    return true; // odpowiedź asynchroniczna
  }
  return false;
});

// ---- cykl życia --------------------------------------------------------------
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.enabled) updateBadge();
  if (changes.enabled || changes.followSystem || changes.schedule) syncPrePaint();
});

function init() {
  chrome.storage.local.remove('preview'); // porzucony podgląd z popupu
  updateBadge();
  syncPrePaint();
}

chrome.runtime.onInstalled.addListener(() => { createMenus(); init(); });
chrome.runtime.onStartup.addListener(init);
