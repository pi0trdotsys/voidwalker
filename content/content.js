/*
 * Voidwalker – skrypt treści.
 *
 * Dwa silniki:
 *  - "filter":  filtr SVG na <html>; zdjęcia/wideo/tła-obrazki są "odwracane z powrotem".
 *  - "dynamic": kolory elementów liczone w JS i nakładane regułami CSS
 *               (ciemne elementy zostają ciemne, brak filtra na <html>).
 */
(function () {
  'use strict';

  const DM = globalThis.DM;
  if (!DM || window.__voidwalkerLoaded) return;
  window.__voidwalkerLoaded = true;

  const CLASS_F = 'mt-on';
  const CLASS_D = 'mt-dyn';
  const STYLE_ID = 'mt-style';
  const RULES_ID = 'mt-rules';
  const SVG_ID = 'mt-svg';
  const FILTER_ID = 'mt-filter';
  const KEEP = 'data-mt-keep';          // (filtr) element z obrazkiem w tle – przywracamy mu oryginał
  const SVGDARK = 'data-mt-svg-dark';   // <img> z ciemnym SVG – ma się odwracać razem ze stroną
  const NS = 'http://www.w3.org/2000/svg';
  const ATTR = { bg: 'data-mt-bg', fg: 'data-mt-fg', bd: 'data-mt-bd', bi: 'data-mt-bi', fl: 'data-mt-fl', st: 'data-mt-st',
    xb: 'data-mt-xb', xi: 'data-mt-xi', ab: 'data-mt-ab', ai: 'data-mt-ai' };
  const PROP = { bg: 'background-color', fg: 'color', bd: 'border-color', bi: 'background-image', fl: 'fill', st: 'stroke',
    xb: 'background-color', xi: 'background-image', ab: 'background-color', ai: 'background-image' };
  // Pseudo-elementy (::before / ::after) – ten sam mechanizm tokenów, inny selektor.
  const SUFFIX = { xb: '::before', xi: '::before', ab: '::after', ai: '::after' };
  const SKIP = new Set(['HEAD', 'META', 'LINK', 'STYLE', 'SCRIPT', 'TITLE', 'NOSCRIPT', 'BASE', 'TEMPLATE']);

  const isTop = window.top === window;
  const root = document.documentElement;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');

  // W ramkach używamy ustawień strony nadrzędnej (kluczem jest host najwyższego dokumentu).
  const host = (function () {
    try {
      const o = location.ancestorOrigins;
      if (!isTop && o && o.length) return DM.hostKey(new URL(o[o.length - 1]).hostname);
    } catch (e) { /* ignoruj */ }
    return DM.hostKey(location.hostname);
  })();

  let settings = DM.merge({});
  let ready = false;
  let active = false;
  let curEngine = null;
  let curClass = null;

  // ------------------------------------------------------------------ kolory

  function parseRgba(str) {
    const m = /rgba?\(([^)]+)\)/.exec(str || '');
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3 || p.some(isNaN)) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }

  const lum = (c) => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  const rgbaStr = (o, a) => (a >= 1 ? 'rgb(' + o.join(',') + ')' : 'rgba(' + o.join(',') + ',' + a + ')');

  // Oryginalne tło elementów, którym silnik dynamiczny je nadpisał.
  const origBg = new WeakMap();

  function bgOf(el) {
    return origBg.get(el) || parseRgba(getComputedStyle(el).backgroundColor);
  }

  /** Czy strona sama w sobie jest już ciemna? (mediana z kilku punktów ekranu) */
  function pageIsDark() {
    if (!(active && curEngine === 'dynamic') &&
        getComputedStyle(root).colorScheme.trim() === 'dark') return true;
    if (!document.body) return false;
    const pts = [[0.25, 0.3], [0.5, 0.3], [0.75, 0.3], [0.25, 0.6], [0.5, 0.6], [0.75, 0.6], [0.5, 0.85]];
    const ls = [];
    for (const p of pts) {
      let el = document.elementFromPoint(
        Math.max(1, window.innerWidth * p[0]), Math.max(1, window.innerHeight * p[1]));
      let l = 1;
      while (el) {
        const c = bgOf(el);
        if (c && c.a >= 0.5) { l = lum(c); break; }
        el = el.parentElement;
      }
      ls.push(l);
    }
    ls.sort((a, b) => a - b);
    return ls[Math.floor(ls.length / 2)] < 0.4;
  }

  // -------------------------------------------------------- SVG w <img>

  const svgCache = new Map();

  function cssColorLum(s) {
    s = s.toLowerCase();
    let m;
    if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) {
      let h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
      if (h.length < 6) return null;
      return lum({ r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) });
    }
    if (s.indexOf('rgb') === 0) { const c = parseRgba(s); return c ? lum(c) : null; }
    const names = { black: 0, white: 1, gray: 0.5, grey: 0.5, silver: 0.75, currentcolor: 0,
                    red: 0.3, blue: 0.1, green: 0.25, navy: 0.05, maroon: 0.1 };
    return Object.prototype.hasOwnProperty.call(names, s) ? names[s] : null;
  }

  /** Czy SVG jest "ciemny" (np. czarne logo) – wtedy odwracamy go razem ze stroną. */
  function analyzeSvg(text) {
    if (!/<svg/i.test(text)) return false;
    const re = /(?:fill|stroke|stop-color|\bcolor)\s*[:=]\s*["']?\s*(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|[a-z]+)/gi;
    let m, sum = 0, n = 0;
    while ((m = re.exec(text))) {
      const l = cssColorLum(m[1]);
      if (l !== null) { sum += l; n++; }
    }
    if (n === 0) return true; // domyślny fill SVG to czerń
    return sum / n < 0.4;
  }

  function decodeDataUrl(url) {
    try {
      const i = url.indexOf(',');
      const body = url.slice(i + 1);
      return /;base64/i.test(url.slice(0, i)) ? atob(body) : decodeURIComponent(body);
    } catch (e) { return ''; }
  }

  function svgIsDark(url) {
    if (svgCache.has(url)) return svgCache.get(url);
    const p = new Promise((resolve) => {
      try {
        if (/^data:/i.test(url)) { resolve(analyzeSvg(decodeDataUrl(url))); return; }
        chrome.runtime.sendMessage({ type: 'fetch-svg', url }, (resp) => {
          if (chrome.runtime.lastError || !resp || !resp.ok) resolve(false);
          else resolve(analyzeSvg(resp.text));
        });
      } catch (e) { resolve(false); }
    });
    svgCache.set(url, p);
    return p;
  }

  function checkSvgImg(el) {
    const src = el.currentSrc || el.src;
    if (!src || !(/^data:image\/svg\+xml/i.test(src) || /\.svg(\?|#|$)/i.test(src))) return;
    svgIsDark(src).then((dark) => {
      if (!active || !el.isConnected) return;
      if (dark) el.setAttribute(SVGDARK, ''); else el.removeAttribute(SVGDARK);
    });
  }

  // ---------------------------------------------------------- wspólne: style

  function ensureStyleEl(id) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      root.appendChild(el);
    } else if (!el.isConnected) {
      root.appendChild(el);
    }
    return el;
  }

  function setCss(css) {
    const el = ensureStyleEl(STYLE_ID);
    if (el.textContent !== css) el.textContent = css;
  }

  function mediaBrightness(eff) {
    return eff.imageBrightness < 100 ? 'brightness(' + eff.imageBrightness / 100 + ')' : '';
  }

  // ======================================================== SILNIK: FILTR

  let domObserver = null;
  let classObserver = null;
  let queue = [];
  let scanScheduled = false;

  function ensureSvg(matrix) {
    let svg = document.getElementById(SVG_ID);
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.id = SVG_ID;
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
      const filter = document.createElementNS(NS, 'filter');
      filter.id = FILTER_ID;
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      const fe = document.createElementNS(NS, 'feColorMatrix');
      fe.setAttribute('type', 'matrix');
      filter.appendChild(fe);
      svg.appendChild(filter);
      root.appendChild(svg);
    } else if (!svg.isConnected) {
      root.appendChild(svg);
    }
    svg.querySelector('feColorMatrix').setAttribute('values', matrix);
  }

  function buildFilterCss(preset, eff) {
    const extras = DM.filterExtras(eff);
    const media = 'img,video,canvas,embed,object,[' + KEEP + ']';
    const thumb = DM.mixHex(preset.bg, preset.fg, 0.35);
    return [
      // Białe tło "pod spodem" – po odwróceniu da kolor tła wybranej wersji.
      ':where(html.' + CLASS_F + '){background-color:#fff}',
      'html.' + CLASS_F + '{filter:url(#' + FILTER_ID + ') ' + extras + ' !important;' +
        // Pasek przewijania okna nie podlega filtrowi – kolorujemy go wprost…
        'scrollbar-color:' + thumb + ' ' + preset.bg + ' !important}',
      // …a paski wewnątrz strony przechodzą przez filtr, więc dajemy kolory "odwrotne".
      'html.' + CLASS_F + ' *{scrollbar-color:' + DM.preimageHex(thumb, preset.bg, preset.fg) + ' ' +
        DM.preimageHex(preset.bg, preset.bg, preset.fg) + '}',
      // Zdjęcia, wideo itp.: przywracamy naturalne kolory (i opcjonalnie przyciemniamy).
      'html.' + CLASS_F + ' :is(' + media + '){filter:' + (mediaBrightness(eff) + ' ').trimStart() +
        'invert(1) hue-rotate(180deg) !important}',
      // Zagnieżdżone media wewnątrz już przywróconego elementu – bez podwójnej korekty.
      'html.' + CLASS_F + ' [' + KEEP + '] :is(' + media + '){filter:none !important}',
      // Ciemne logo SVG ma się odwracać razem ze stroną.
      'html.' + CLASS_F + ' img[' + SVGDARK + ']{filter:none !important}'
    ].join('\n');
  }

  function checkKeep(el) {
    if (el.nodeType !== 1 || el === root || el === document.body) return;
    const tag = el.tagName;
    if (tag === 'IMG') { checkSvgImg(el); return; }
    if (el.hasAttribute(KEEP) || el.childElementCount > 20) return;
    if (tag === 'VIDEO' || tag === 'CANVAS' || tag === 'SVG' || tag === 'svg' || SKIP.has(tag)) return;
    const bi = getComputedStyle(el).backgroundImage;
    if (!bi || bi === 'none' || bi.indexOf('url(') === -1) return;
    // Ikony SVG (zwykle jednokolorowe) zostają odwrócone razem ze stroną.
    if (/url\(["']?(data:image\/svg|[^)]*\.svg)/i.test(bi)) return;
    el.setAttribute(KEEP, '');
  }

  function scanWork() {
    scanScheduled = false;
    if (!active || curEngine !== 'filter') { queue.length = 0; return; }
    let n = 0;
    while (queue.length && n < 300) { checkKeep(queue.pop()); n++; }
    if (queue.length) scheduleScan();
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    if (window.requestIdleCallback) window.requestIdleCallback(scanWork, { timeout: 500 });
    else setTimeout(scanWork, 50);
  }

  function enqueueTree(node) {
    queue.push(node);
    const all = node.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) queue.push(all[i]);
  }

  function startFilterObservers() {
    if (domObserver) return;
    domObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) if (node.nodeType === 1) enqueueTree(node);
      }
      scheduleScan();
    });
    domObserver.observe(root, { childList: true, subtree: true });
    enqueueTree(root);
    scheduleScan();
  }

  function applyFilter(preset, eff) {
    ensureSvg(DM.matrixValues(preset.bg, preset.fg));
    setCss(buildFilterCss(preset, eff));
    root.classList.remove(CLASS_D);
    root.classList.add(CLASS_F);
    curClass = CLASS_F;
    startFilterObservers();
  }

  // ===================================================== SILNIK: DYNAMICZNY

  const MO_OPTS = { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] };
  let dyn = null; // { key, preset, maps, sheet, q, head, scheduled, mo, rescanTimer }

  function dynToken(kind, value) {
    let idx = dyn.maps[kind].get(value);
    if (idx === undefined) {
      idx = dyn.maps[kind].size + 1;
      dyn.maps[kind].set(value, idx);
      const text = '[' + ATTR[kind] + '="' + idx + '"]' + (SUFFIX[kind] || '') + '{' + PROP[kind] + ':' + value + ' !important}';
      dyn.ruleTexts.push(text);
      addRule(dyn.sheet, text);
      for (const r of dyn.roots.values()) addRule(r.sheet, text);
    }
    return idx;
  }

  function addRule(sheet, text) {
    try { sheet.insertRule(text, sheet.cssRules.length); } catch (e) { /* nieprawidłowa wartość – pomijamy */ }
  }

  // Shadow DOM (otwarte korzenie): osobny arkusz z kopią reguł + ten sam obserwator.
  function registerRoot(sr) {
    if (!dyn || dyn.roots.has(sr)) return;
    const st = document.createElement('style');
    st.id = RULES_ID;
    sr.appendChild(st);
    const entry = { sheet: st.sheet, style: st };
    dyn.roots.set(sr, entry);
    if (entry.sheet) for (const t of dyn.ruleTexts) addRule(entry.sheet, t);
    dyn.mo.observe(sr, MO_OPTS);
    sr.addEventListener('transitionend', onTransEnd, true);
    const all = sr.querySelectorAll('*');
    for (let i = 0; i < all.length; i++) dyn.q.push(all[i]);
    dynSchedule();
  }

  function setTok(el, kind, value) {
    el.setAttribute(ATTR[kind], dynToken(kind, value));
  }

  function processEl(el) {
    if (!dyn || el.nodeType !== 1 || SKIP.has(el.tagName)) return;
    if (el.shadowRoot) registerRoot(el.shadowRoot);
    for (const k in ATTR) if (el.hasAttribute(ATTR[k])) el.removeAttribute(ATTR[k]);
    origBg.delete(el);

    const bgHex = dyn.preset.bg;
    const fgHex = dyn.preset.fg;
    const M = (c) => DM.applyM([c.r, c.g, c.b], bgHex, fgHex);
    const cs = getComputedStyle(el);

    // tekst: ciemny -> jasny (jasny zostaje)
    const c = parseRgba(cs.color);
    if (c && c.a > 0.05 && lum(c) < 0.5) setTok(el, 'fg', rgbaStr(M(c), c.a));

    // tło: jasne -> ciemne (ciemne zostaje)
    const b = parseRgba(cs.backgroundColor);
    if (b && b.a > 0.05 && lum(b) > 0.5) {
      origBg.set(el, b);
      setTok(el, 'bg', rgbaStr(M(b), b.a));
    }

    // obramowania: zawsze przez transformację (jasne -> ciemne, ciemne -> jasne)
    const w = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth];
    if (w.some((x) => x !== '0px')) {
      const cols = [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor]
        .map((s, i) => {
          const q = parseRgba(s);
          return !q || q.a < 0.05 || w[i] === '0px' ? s : rgbaStr(M(q), q.a);
        });
      setTok(el, 'bd', cols.join(' '));
    }

    // gradienty (bez obrazków): przekolorowujemy jasne kolory
    const regrad = (bi) => {
      if (!bi || bi === 'none' || bi.indexOf('gradient(') === -1 || bi.indexOf('url(') !== -1) return null;
      const nb = bi.replace(/rgba?\([^)]*\)/g, (m) => {
        const q = parseRgba(m);
        return q && lum(q) > 0.5 ? rgbaStr(M(q), q.a) : m;
      });
      return nb !== bi ? nb : null;
    };
    const nb = regrad(cs.backgroundImage);
    if (nb) setTok(el, 'bi', nb);

    // pseudo-elementy z jasnym tłem lub gradientem (np. zanikające krawędzie przewijanych list)
    if (!(el instanceof SVGElement)) {
      for (const [pseudo, kb, ki] of [['::before', 'xb', 'xi'], ['::after', 'ab', 'ai']]) {
        const ps = getComputedStyle(el, pseudo);
        const ct = ps.content;
        if (!ct || ct === 'none' || ct === 'normal') continue;
        const pb = parseRgba(ps.backgroundColor);
        if (pb && pb.a > 0.05 && lum(pb) > 0.5) setTok(el, kb, rgbaStr(M(pb), pb.a));
        const pg = regrad(ps.backgroundImage);
        if (pg) setTok(el, ki, pg);
      }
    }

    // inline SVG: wypełnienie i kontur
    if (el instanceof SVGElement) {
      const f = parseRgba(cs.fill);
      if (f && f.a > 0.05 && lum(f) < 0.5) setTok(el, 'fl', rgbaStr(M(f), f.a));
      const s = parseRgba(cs.stroke);
      if (s && s.a > 0.05 && lum(s) < 0.5) setTok(el, 'st', rgbaStr(M(s), s.a));
    } else if (el.tagName === 'IMG') {
      checkSvgImg(el);
    }
  }

  function dynDrain(budgetMs) {
    if (!dyn) return;
    const end = performance.now() + budgetMs;
    while (dyn.head < dyn.q.length) {
      processEl(dyn.q[dyn.head++]);
      if ((dyn.head & 15) === 0 && performance.now() > end) break;
    }
    if (dyn.head >= dyn.q.length) { dyn.q.length = 0; dyn.head = 0; }
    else dynSchedule();
  }

  function dynSchedule() {
    if (!dyn || dyn.scheduled) return;
    dyn.scheduled = true;
    const run = () => { if (!dyn) return; dyn.scheduled = false; dynDrain(12); };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 100 });
    else setTimeout(run, 16);
  }

  function dynRescan() {
    if (!dyn) return;
    const all = document.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) dyn.q.push(all[i]);
    for (const sr of dyn.roots.keys()) {
      const inner = sr.querySelectorAll('*');
      for (let i = 0; i < inner.length; i++) dyn.q.push(inner[i]);
    }
    dynSchedule();
  }

  function dynRescanSoon() {
    if (!dyn || dyn.rescanTimer) return;
    dyn.rescanTimer = setTimeout(() => { if (dyn) { dyn.rescanTimer = 0; dynRescan(); } }, 150);
  }

  // Zmiana stanu (hover / focus) zmienia obliczone kolory – przeliczamy łańcuch elementów.
  function chain(el) {
    for (let i = 0; i < 5 && el && el.nodeType === 1; i++) {
      processEl(el);
      el = el.parentElement || (el.getRootNode() && el.getRootNode().host) || null;
    }
  }
  // composedPath()[0] – prawdziwy cel także wewnątrz otwartego Shadow DOM
  const evTarget = (e) => (e.composedPath && e.composedPath()[0]) || e.target;
  const onIn = (e) => { if (dyn) chain(evTarget(e)); };
  const onOut = (e) => { const t = evTarget(e); requestAnimationFrame(() => { if (dyn) chain(t); }); };
  // Elementy z transition mają w trakcie animacji pośrednie kolory – po jej końcu liczymy od nowa.
  const onTransEnd = (e) => {
    const t = e.target;
    if (dyn && t && t.nodeType === 1) processEl(t);
  };
  const onLoadCapture = (e) => {
    const t = e.target;
    if (!t || !t.tagName || !active) return;
    if (t.tagName === 'IMG') checkSvgImg(t);
    else if (t.tagName === 'LINK') dynRescanSoon();
  };

  function buildDynCss(preset, eff) {
    const extras = DM.filterExtras(eff);
    const mb = mediaBrightness(eff);
    const css = [
      'html.' + CLASS_D + '{color-scheme:dark;background-color:' + preset.bg + ' !important' +
        (extras ? ';filter:' + extras + ' !important' : '') + '}',
      'html.' + CLASS_D + ' img[' + SVGDARK + ']{filter:' + (mb + ' ').trimStart() +
        'invert(1) hue-rotate(180deg) !important}'
    ];
    if (mb) css.push('html.' + CLASS_D + ' :is(img,video,canvas,embed,object){filter:' + mb + '}');
    return css.join('\n');
  }

  function teardownDyn() {
    if (!dyn) return;
    if (dyn.mo) dyn.mo.disconnect();
    if (dyn.rescanTimer) clearTimeout(dyn.rescanTimer);
    const rules = document.getElementById(RULES_ID);
    if (rules) rules.remove();
    const scopes = [document, ...dyn.roots.keys()];
    for (const sr of dyn.roots.keys()) { const e = dyn.roots.get(sr); if (e.style) e.style.remove(); }
    for (const k in ATTR) {
      for (const sc of scopes) sc.querySelectorAll('[' + ATTR[k] + ']').forEach((el) => el.removeAttribute(ATTR[k]));
    }
    for (const t of dyn.timers) clearTimeout(t);
    document.removeEventListener('transitionend', onTransEnd, true);
    for (const sr of dyn.roots.keys()) sr.removeEventListener('transitionend', onTransEnd, true);
    document.removeEventListener('mouseover', onIn, true);
    document.removeEventListener('focusin', onIn, true);
    document.removeEventListener('mouseout', onOut, true);
    document.removeEventListener('focusout', onOut, true);
    dyn = null;
  }

  function createDyn(preset, key) {
    const styleEl = ensureStyleEl(RULES_ID);
    dyn = {
      key, preset, q: [], head: 0, scheduled: false, mo: null, rescanTimer: 0,
      sheet: styleEl.sheet, ruleTexts: [], roots: new Map(), timers: [],
      maps: { bg: new Map(), fg: new Map(), bd: new Map(), bi: new Map(), fl: new Map(), st: new Map(),
              xb: new Map(), xi: new Map(), ab: new Map(), ai: new Map() }
    };
    dyn.mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'childList') {
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'STYLE' || n.tagName === 'LINK') dynRescanSoon();
            dyn.q.push(n);
            const d = n.getElementsByTagName('*');
            for (let i = 0; i < d.length; i++) dyn.q.push(d[i]);
          }
        } else if (m.target.nodeType === 1) {
          dyn.q.push(m.target);
        }
      }
      dynDrain(8); // synchronicznie, przed pierwszym malowaniem – bez błysku jasnych elementów
    });
    dyn.mo.observe(root, MO_OPTS);
    // Korzenie Shadow DOM mogą powstać po pierwszym przebiegu – dodatkowe rescany.
    for (const ms of [1500, 4000]) dyn.timers.push(setTimeout(dynRescan, ms));
    document.addEventListener('transitionend', onTransEnd, true);
    document.addEventListener('mouseover', onIn, true);
    document.addEventListener('focusin', onIn, true);
    document.addEventListener('mouseout', onOut, true);
    document.addEventListener('focusout', onOut, true);
    dyn.q.push(root);
    dynRescan();
    dynDrain(8);
  }

  function applyDynamic(preset, eff) {
    const key = preset.bg + '|' + preset.fg;
    if (dyn && dyn.key !== key) teardownDyn();
    root.classList.remove(CLASS_F);
    root.classList.add(CLASS_D);
    curClass = CLASS_D;
    setCss(buildDynCss(preset, eff));
    if (!dyn) createDyn(preset, key);
  }

  // ======================================================= włącz / wyłącz

  function ensureClassObserver() {
    if (classObserver) return;
    // Frameworki potrafią nadpisać className na <html> – przywracamy naszą klasę.
    classObserver = new MutationObserver(() => {
      if (active && curClass && !root.classList.contains(curClass)) root.classList.add(curClass);
    });
    classObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  function apply(r) {
    const engine = r.eff.engine === 'dynamic' ? 'dynamic' : 'filter';
    if (active && curEngine && curEngine !== engine) teardown();
    active = true;
    curEngine = engine;
    if (engine === 'filter') applyFilter(r.preset, r.eff);
    else applyDynamic(r.preset, r.eff);
    ensureClassObserver();
  }

  function teardown() {
    active = false;
    curEngine = null;
    curClass = null;
    if (domObserver) { domObserver.disconnect(); domObserver = null; }
    if (classObserver) { classObserver.disconnect(); classObserver = null; }
    queue.length = 0;
    teardownDyn();
    root.classList.remove(CLASS_F, CLASS_D);
    document.querySelectorAll('[' + KEEP + '],[' + SVGDARK + ']').forEach((el) => {
      el.removeAttribute(KEEP);
      el.removeAttribute(SVGDARK);
    });
    for (const id of [STYLE_ID, SVG_ID, RULES_ID]) {
      const el = document.getElementById(id);
      if (el) el.remove();
    }
  }

  function update() {
    if (!ready) return;
    const r = DM.resolve(settings, host, mq.matches);
    let on = r.active;
    // Ramki: filtr działa na całą stronę z góry, więc tu malujemy tylko silnikiem dynamicznym.
    if (on && !isTop && r.eff.engine !== 'dynamic') on = false;
    if (on && settings.skipDark && !r.forced && !settings.preview && pageIsDark()) on = false;
    if (on) apply(r); else teardown();
    // Znacznik zdejmuje ciemne tło "przed malowaniem" (content/pre.css).
    root.setAttribute('data-mt', on ? 'on' : 'off');
  }

  // ------------------------------------------------------------- ustawienia

  function load() {
    try {
      chrome.storage.local.get(null, (stored) => {
        if (chrome.runtime.lastError) return;
        settings = DM.merge(stored);
        ready = true;
        update();
      });
    } catch (e) { /* kontekst rozszerzenia unieważniony po przeładowaniu */ }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') load();
    });
  } catch (e) { /* j.w. */ }

  mq.addEventListener('change', update);
  // Harmonogram: sprawdzamy godzinę co 30 s.
  setInterval(() => { if (settings.schedule && settings.schedule.enabled) update(); }, 30000);
  document.addEventListener('DOMContentLoaded', update);
  document.addEventListener('load', onLoadCapture, true);
  window.addEventListener('load', () => {
    update();
    // Część stron ustawia swój ciemny motyw dopiero po załadowaniu.
    setTimeout(update, 1500);
  });

  // Gdyby ustawienia się nie wczytały, nie zostawiamy ciemnego tła z pre.css.
  setTimeout(() => { if (!ready) root.setAttribute('data-mt', 'off'); }, 3000);

  load();
})();
