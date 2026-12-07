/*
 * Voidwalker – wspólny rdzeń (skrypt treści, popup, opcje i tło).
 *
 * Silnik "filtr": na <html> nakładany jest filtr SVG (feColorMatrix), który
 * odwraca jasność z zachowaniem odcieni i mapuje biel -> kolor tła,
 * a czerń -> kolor tekstu wybranej wersji.
 * Silnik "dynamiczny": ta sama transformacja kolorów jest liczona w JS dla
 * poszczególnych elementów (ciemne elementy zostają ciemne).
 */
(function (g) {
  'use strict';

  // ---- Wersje kolorystyczne -------------------------------------------------
  const PRESETS = [
    { id: 'classic',  name: 'Klasyczny',        bg: '#121212', fg: '#e8e8e8' },
    { id: 'oled',     name: 'OLED (czerń)',     bg: '#000000', fg: '#e0e0e0' },
    { id: 'graphite', name: 'Grafit',           bg: '#1e1f22', fg: '#dcddde' },
    { id: 'dim',      name: 'Przygaszony',      bg: '#22272e', fg: '#adbac7' },
    { id: 'midnight', name: 'Północ',           bg: '#0d1b2a', fg: '#d6e4f5' },
    { id: 'forest',   name: 'Las',              bg: '#0f1a14', fg: '#cfe5d6' },
    { id: 'plum',     name: 'Śliwka',           bg: '#1a1423', fg: '#e5d9f2' },
    { id: 'warm',     name: 'Ciepły (wieczór)', bg: '#1c1814', fg: '#e8dcc8' },
    { id: 'contrast', name: 'Wysoki kontrast',  bg: '#000000', fg: '#ffffff' },
    { id: 'void',     name: 'Pustka',           bg: '#0a0610', fg: '#e6d4ff' },
    { id: 'custom',   name: 'Własny',           bg: null,      fg: null }
  ];

  const ENGINES = ['filter', 'dynamic'];

  // Witryny, na których zmiana kolorów zwykle psuje wygląd (edytory, mapy, aplikacje canvas).
  // Można je nadpisać wyborem wersji dla witryny ("Zawsze: …").
  const DEFAULT_EXCLUDES = [
    'docs.google.com', 'maps.google.com', 'earth.google.com', 'figma.com', 'excalidraw.com',
    'miro.com', 'canva.com', 'photopea.com', 'openstreetmap.org', 'desmos.com', 'geogebra.org',
    'app.diagrams.net', 'lucid.app'
  ];

  function isDefaultExcluded(host) {
    return DEFAULT_EXCLUDES.some((d) => host === d || host.endsWith('.' + d));
  }

  const toMin = (hhmm) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : 0;
  };

  /** Czy bieżąca godzina mieści się w harmonogramie (obsługuje przejście przez północ). */
  function inSchedule(sch, date) {
    const now = (date || new Date()).getHours() * 60 + (date || new Date()).getMinutes();
    const a = toMin(sch.from);
    const b = toMin(sch.to);
    if (a === b) return true;
    return a < b ? now >= a && now < b : now >= a || now < b;
  }


  // Ustawienia, które można nadpisać osobno dla danej witryny.
  const TWEAK_KEYS = ['brightness', 'contrast', 'sepia', 'imageBrightness', 'engine'];

  const DEFAULTS = {
    enabled: true,
    preset: 'graphite',
    custom: { bg: '#1b1d23', fg: '#e3e6ee' },
    engine: 'filter',      // 'filter' | 'dynamic'
    brightness: 100,       // % – jasność całej strony
    contrast: 100,         // % – kontrast całej strony
    sepia: 0,              // % – ocieplenie (filtr światła niebieskiego)
    imageBrightness: 90,   // % – jasność zdjęć i wideo
    skipDark: true,        // nie ruszaj stron, które już są ciemne
    followSystem: false,   // włączaj tylko gdy system ma ciemny motyw
    useDefaultExcludes: true, // pomijaj strony, na których filtr działa źle (edytory, mapy)
    schedule: { enabled: false, from: '20:00', to: '07:00' }, // włączaj tylko w tych godzinach
    sites: {},             // { "host": "off" | "<id wersji>" }
    siteTweaks: {},        // { "host": { brightness, contrast, sepia, imageBrightness, engine } }
    preview: null          // tymczasowy podgląd wersji z popupu (nie jest eksportowany)
  };

  // Macierz obrotu odcienia o 180° (współczynniki luminancji z CSS Filter Effects).
  // H * H = I, więc ta sama macierz służy też do wyznaczania odwrotności.
  const H = [
    [-0.574, 1.430, 0.144],
    [ 0.426, 0.430, 0.144],
    [ 0.426, 1.430, -0.856]
  ];

  // ---- Kolory ---------------------------------------------------------------

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return [0, 0, 0];
    const n = parseInt(m[1], 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const r4 = (x) => Math.round(x * 10000) / 10000;

  function toHex(rgb01) {
    return '#' + rgb01.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('');
  }

  /**
   * Wartości dla <feColorMatrix type="matrix">.
   * out_c = fg_c + (bg_c - fg_c) * (H * x)_c
   *   x = biel -> bg,   x = czerń -> fg,   odcienie zachowane.
   */
  function matrixValues(bgHex, fgHex) {
    const bg = hexToRgb(bgHex);
    const fg = hexToRgb(fgHex);
    const rows = [0, 1, 2].map((c) => {
      const k = bg[c] - fg[c];
      return [r4(k * H[c][0]), r4(k * H[c][1]), r4(k * H[c][2]), 0, r4(fg[c])].join(' ');
    });
    rows.push('0 0 0 1 0');
    return rows.join(' ');
  }

  /** Ta sama transformacja co w filtrze, dla pojedynczego koloru [0..255]. */
  function applyM(rgb255, bgHex, fgHex) {
    const bg = hexToRgb(bgHex);
    const fg = hexToRgb(fgHex);
    const x = rgb255.map((v) => v / 255);
    return [0, 1, 2].map((c) => {
      const hx = H[c][0] * x[0] + H[c][1] * x[1] + H[c][2] * x[2];
      return Math.round(clamp01(fg[c] + (bg[c] - fg[c]) * hx) * 255);
    });
  }

  /** Kolor "pośredni" między tłem a tekstem (np. uchwyt paska przewijania). */
  function mixHex(bgHex, fgHex, t) {
    const bg = hexToRgb(bgHex);
    const fg = hexToRgb(fgHex);
    return toHex([0, 1, 2].map((c) => bg[c] + (fg[c] - bg[c]) * t));
  }

  /**
   * Kolor źródłowy x taki, że po przejściu przez filtr da targetHex.
   * Potrzebne dla elementów wewnątrz strony (np. pasków przewijania),
   * na które filtr zadziała ponownie.
   */
  function preimageHex(targetHex, bgHex, fgHex) {
    const t = hexToRgb(targetHex);
    const bg = hexToRgb(bgHex);
    const fg = hexToRgb(fgHex);
    const u = [0, 1, 2].map((c) => {
      const d = bg[c] - fg[c];
      return Math.abs(d) < 0.01 ? 0.5 : (t[c] - fg[c]) / d;
    });
    return toHex([0, 1, 2].map((c) => H[c][0] * u[0] + H[c][1] * u[1] + H[c][2] * u[2]));
  }

  // ---- Ustawienia -----------------------------------------------------------

  function hostKey(hostname) {
    return String(hostname || '').toLowerCase().replace(/^www\./, '');
  }

  function merge(stored) {
    stored = stored || {};
    const s = Object.assign({}, DEFAULTS, stored);
    s.custom = Object.assign({}, DEFAULTS.custom, stored.custom || {});
    s.sites = Object.assign({}, stored.sites || {});
    s.schedule = Object.assign({}, DEFAULTS.schedule, stored.schedule || {});
    s.siteTweaks = Object.assign({}, stored.siteTweaks || {});
    return s;
  }

  /** Czyści dowolny obiekt (np. z importu) do poprawnych ustawień. */
  function sanitize(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    const ids = PRESETS.map((p) => p.id);
    const num = (v, min, max) =>
      typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined;
    const hex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined);
    const RANGE = { brightness: [50, 150], contrast: [50, 150], sepia: [0, 80], imageBrightness: [40, 100] };

    for (const k of ['enabled', 'skipDark', 'followSystem', 'useDefaultExcludes']) {
      if (typeof raw[k] === 'boolean') out[k] = raw[k];
    }
    if (ids.includes(raw.preset)) out.preset = raw.preset;
    if (ENGINES.includes(raw.engine)) out.engine = raw.engine;
    for (const k in RANGE) {
      const v = num(raw[k], RANGE[k][0], RANGE[k][1]);
      if (v !== undefined) out[k] = v;
    }
    if (raw.custom && typeof raw.custom === 'object') {
      const c = {};
      if (hex(raw.custom.bg)) c.bg = hex(raw.custom.bg);
      if (hex(raw.custom.fg)) c.fg = hex(raw.custom.fg);
      out.custom = c;
    }
    if (raw.schedule && typeof raw.schedule === 'object') {
      const t = (v) => (typeof v === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(v) ? v.padStart(5, '0') : undefined);
      const sc = {};
      if (typeof raw.schedule.enabled === 'boolean') sc.enabled = raw.schedule.enabled;
      if (t(raw.schedule.from)) sc.from = t(raw.schedule.from);
      if (t(raw.schedule.to)) sc.to = t(raw.schedule.to);
      out.schedule = sc;
    }
    if (raw.sites && typeof raw.sites === 'object') {
      out.sites = {};
      for (const h of Object.keys(raw.sites).slice(0, 2000)) {
        const v = raw.sites[h];
        if (h.length <= 253 && (v === 'off' || ids.includes(v))) out.sites[h] = v;
      }
    }
    if (raw.siteTweaks && typeof raw.siteTweaks === 'object') {
      out.siteTweaks = {};
      for (const h of Object.keys(raw.siteTweaks).slice(0, 2000)) {
        const t = raw.siteTweaks[h];
        if (h.length > 253 || !t || typeof t !== 'object') continue;
        const clean = {};
        for (const k in RANGE) {
          const v = num(t[k], RANGE[k][0], RANGE[k][1]);
          if (v !== undefined) clean[k] = v;
        }
        if (ENGINES.includes(t.engine)) clean.engine = t.engine;
        out.siteTweaks[h] = clean;
      }
    }
    return out;
  }

  function getPreset(settings, id) {
    const p = PRESETS.find((x) => x.id === id) || PRESETS.find((x) => x.id === 'graphite');
    if (p.id === 'custom') {
      return { id: 'custom', name: p.name, bg: settings.custom.bg, fg: settings.custom.fg };
    }
    return p;
  }

  /** Ustawienia obowiązujące na danej witrynie (globalne + nadpisania). */
  function effective(settings, host) {
    const t = (settings.siteTweaks && settings.siteTweaks[host]) || {};
    const e = {};
    for (const k of TWEAK_KEYS) e[k] = t[k] !== undefined ? t[k] : settings[k];
    return e;
  }

  /** Ustala, czy i jak malować daną witrynę. */
  function resolve(settings, host, systemDark, now) {
    if (!settings.enabled) return { active: false, reason: 'disabled' };
    const site = settings.sites[host];
    if (site === 'off') return { active: false, reason: 'site-off' };
    const forced = !!site && site !== 'off';
    if (!forced) {
      if (settings.useDefaultExcludes && isDefaultExcluded(host)) return { active: false, reason: 'default-excluded' };
      if (settings.followSystem && !systemDark) return { active: false, reason: 'system-light' };
      if (settings.schedule.enabled && !inSchedule(settings.schedule, now)) return { active: false, reason: 'schedule' };
    }
    const id = settings.preview || (forced ? site : settings.preset);
    return { active: true, preset: getPreset(settings, id), forced, eff: effective(settings, host) };
  }

  /** Dodatkowe funkcje filtra CSS z suwaków. */
  function filterExtras(eff) {
    const parts = [];
    if (eff.brightness !== 100) parts.push('brightness(' + eff.brightness / 100 + ')');
    if (eff.contrast !== 100) parts.push('contrast(' + eff.contrast / 100 + ')');
    if (eff.sepia > 0) parts.push('sepia(' + eff.sepia / 100 + ')');
    return parts.join(' ');
  }

  g.DM = {
    PRESETS, ENGINES, TWEAK_KEYS, DEFAULTS, DEFAULT_EXCLUDES, H, isDefaultExcluded, inSchedule,
    matrixValues, applyM, mixHex, preimageHex, toHex,
    hostKey, merge, sanitize, getPreset, effective, resolve, filterExtras
  };
})(globalThis);
