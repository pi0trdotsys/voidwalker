(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const SLIDERS = ['brightness', 'contrast', 'sepia', 'imageBrightness'];

  let settings = DM.merge({});
  let host = null; // klucz witryny aktywnej karty (null = brak, np. strona wewnętrzna)

  function save(patch) {
    Object.assign(settings, patch);
    chrome.storage.local.set(patch);
  }

  /** Obiekt, który edytują suwaki i silnik: ustawienia strony albo globalne. */
  function target() {
    return (host && settings.siteTweaks[host]) || settings;
  }

  function setTarget(key, value) {
    if (host && settings.siteTweaks[host]) {
      const siteTweaks = Object.assign({}, settings.siteTweaks);
      siteTweaks[host] = Object.assign({}, siteTweaks[host], { [key]: value });
      save({ siteTweaks });
    } else {
      save({ [key]: value });
    }
  }

  // ---------------------------------------------------------------- render

  function buildPresets() {
    const box = $('#presets');
    box.textContent = '';
    for (const p of DM.PRESETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (p.id === 'custom' ? ' custom-sw' : '');
      b.dataset.id = p.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', presetName(p.id));
      b.title = presetName(p.id);
      b.textContent = 'Aa';
      // Podgląd na żywo: wersja jest pokazywana na stronie, dopóki kursor jest nad kafelkiem.
      b.addEventListener('mouseenter', () => {
        $('#presetName').textContent = presetName(p.id);
        if (settings.enabled) chrome.storage.local.set({ preview: p.id });
      });
      b.addEventListener('mouseleave', () => {
        $('#presetName').textContent = presetName(settings.preset);
        chrome.storage.local.remove('preview');
      });
      b.addEventListener('click', () => {
        chrome.storage.local.remove('preview');
        save({ preset: p.id, enabled: true });
        render();
      });
      b.addEventListener('focus', () => { $('#presetName').textContent = presetName(p.id); });
      box.appendChild(b);
    }
    // Nawigacja klawiaturą jak w grupie radio: strzałki / Home / End, jeden tabstop.
    box.addEventListener('keydown', (e) => {
      const sw = [...box.querySelectorAll('.swatch')];
      const i = sw.indexOf(document.activeElement);
      if (i < 0) return;
      const cols = 6;
      let n = i;
      if (e.key === 'ArrowRight') n = (i + 1) % sw.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + sw.length) % sw.length;
      else if (e.key === 'ArrowDown') n = Math.min(sw.length - 1, i + cols);
      else if (e.key === 'ArrowUp') n = Math.max(0, i - cols);
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = sw.length - 1;
      else return;
      e.preventDefault();
      sw.forEach((s, k) => { s.tabIndex = k === n ? 0 : -1; });
      sw[n].focus();
    });
  }

  function paintSwatches() {
    for (const b of document.querySelectorAll('.swatch')) {
      const p = DM.getPreset(settings, b.dataset.id);
      b.style.background = p.bg;
      b.style.color = p.fg;
      const on = b.dataset.id === settings.preset;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1; // roving tabindex
    }
    $('#presetName').textContent = presetName(settings.preset);
    $('#customRow').hidden = settings.preset !== 'custom';
  }

  function renderSite() {
    const row = $('#siteRow');
    $('#tweakRow').hidden = !host;
    if (!host) { row.hidden = true; return; }
    row.hidden = false;
    $('#siteHost').textContent = host;
    $('#tweak').checked = !!settings.siteTweaks[host];
    const sel = $('#siteSelect');
    sel.textContent = '';
    const add = (value, label) => {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = label;
      sel.appendChild(o);
    };
    add('', t('siteDefault', presetName(settings.preset)));
    add('off', t('siteOff'));
    for (const p of DM.PRESETS) add(p.id, t('siteAlways', presetName(p.id)));
    sel.value = settings.sites[host] || '';
    $('#siteHint').hidden = !(settings.useDefaultExcludes && DM.isDefaultExcluded(host) && !settings.sites[host]);
  }

  function renderValues() {
    const t = target();
    $('#brightnessOut').textContent = t.brightness + '%';
    $('#contrastOut').textContent = t.contrast + '%';
    $('#sepiaOut').textContent = t.sepia + '%';
    $('#imageBrightnessOut').textContent = t.imageBrightness + '%';
  }

  function render() {
    const t = target();
    $('#enabled').checked = settings.enabled;
    $('#main').classList.toggle('off', !settings.enabled);
    $('#skipDark').checked = settings.skipDark;
    $('#followSystem').checked = settings.followSystem;
    $('#useDefaultExcludes').checked = settings.useDefaultExcludes;
    $('#scheduleOn').checked = settings.schedule.enabled;
    $('#schedFrom').value = settings.schedule.from;
    $('#schedTo').value = settings.schedule.to;
    $('#times').classList.toggle('dim', !settings.schedule.enabled);
    $('#customBg').value = settings.custom.bg;
    $('#customFg').value = settings.custom.fg;
    $('#engine').value = t.engine;
    for (const k of SLIDERS) $('#' + k).value = t[k];
    paintSwatches();
    renderSite();
    renderValues();
  }

  // ---------------------------------------------------------------- zdarzenia

  $('#enabled').addEventListener('change', (e) => {
    save({ enabled: e.target.checked });
    render();
  });
  $('#skipDark').addEventListener('change', (e) => save({ skipDark: e.target.checked }));
  $('#followSystem').addEventListener('change', (e) => save({ followSystem: e.target.checked }));
  $('#useDefaultExcludes').addEventListener('change', (e) => { save({ useDefaultExcludes: e.target.checked }); renderSite(); });
  const saveSchedule = (patch) => { save({ schedule: Object.assign({}, settings.schedule, patch) }); render(); };
  $('#scheduleOn').addEventListener('change', (e) => saveSchedule({ enabled: e.target.checked }));
  $('#schedFrom').addEventListener('change', (e) => e.target.value && saveSchedule({ from: e.target.value }));
  $('#schedTo').addEventListener('change', (e) => e.target.value && saveSchedule({ to: e.target.value }));

  for (const k of SLIDERS) {
    $('#' + k).addEventListener('input', (e) => {
      setTarget(k, Number(e.target.value));
      renderValues();
    });
  }
  $('#engine').addEventListener('change', (e) => setTarget('engine', e.target.value));

  $('#tweak').addEventListener('change', (e) => {
    const siteTweaks = Object.assign({}, settings.siteTweaks);
    if (e.target.checked) {
      siteTweaks[host] = {};
      for (const k of DM.TWEAK_KEYS) siteTweaks[host][k] = settings[k];
    } else {
      delete siteTweaks[host];
    }
    save({ siteTweaks });
    render();
  });

  function onCustomColor() {
    save({ custom: { bg: $('#customBg').value, fg: $('#customFg').value } });
    paintSwatches();
  }
  $('#customBg').addEventListener('input', onCustomColor);
  $('#customFg').addEventListener('input', onCustomColor);

  $('#siteSelect').addEventListener('change', (e) => {
    const sites = Object.assign({}, settings.sites);
    if (e.target.value) sites[host] = e.target.value;
    else delete sites[host];
    save({ sites });
    renderSite();
  });

  $('#reset').addEventListener('click', () => {
    // Ustawienia witryn zostają; reszta wraca do domyślnych.
    settings = DM.merge({ sites: settings.sites, siteTweaks: settings.siteTweaks });
    chrome.storage.local.set(settings);
    render();
  });

  $('#backup').addEventListener('click', () => chrome.runtime.openOptionsPage());

  // Sprzątanie podglądu przy zamknięciu popupu.
  window.addEventListener('pagehide', () => chrome.storage.local.remove('preview'));

  // ---------------------------------------------------------------- start

  async function init() {
    applyI18n();
    buildPresets();
    settings = DM.merge(await chrome.storage.local.get(null));
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const url = new URL(tab.url);
      if (/^https?:$/.test(url.protocol)) host = DM.hostKey(url.hostname);
    } catch (e) { /* brak dostępu do adresu karty */ }
    render();
  }

  init();
})();
