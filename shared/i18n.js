/* Tłumaczenia interfejsu (chrome.i18n). Elementy z atrybutem data-i18n dostają tekst,
   data-i18n-title -> title, data-i18n-aria -> aria-label. */
(function (g) {
  'use strict';
  const t = (key, subs) => chrome.i18n.getMessage(key, subs) || key;

  function applyI18n(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  }

  const presetName = (id) => t('preset_' + id);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = String(chrome.i18n.getUILanguage() || 'en').split('-')[0];
  }
  g.t = t;
  g.applyI18n = applyI18n;
  g.presetName = presetName;
})(globalThis);
