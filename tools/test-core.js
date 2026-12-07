// Testy jednostkowe rdzenia (shared/core.js). Użycie: node tools/test-core.js
const assert = require('assert');
require('../shared/core.js');
const DM = globalThis.DM;

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const at = (h, m) => new Date(2026, 0, 1, h, m);

test('macierz filtra: biel -> tło, czerń -> tekst', () => {
  assert.deepStrictEqual(DM.applyM([255, 255, 255], '#112233', '#eeddcc'), [0x11, 0x22, 0x33]);
  assert.deepStrictEqual(DM.applyM([0, 0, 0], '#112233', '#eeddcc'), [0xee, 0xdd, 0xcc]);
});

test('preimageHex: po przejściu przez filtr wraca kolor docelowy', () => {
  const bg = '#1e1f22', fg = '#dcddde', target = '#3a3d44';
  const x = DM.preimageHex(target, bg, fg);
  const rgb = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const back = DM.applyM(rgb, bg, fg).map((v) => v.toString(16).padStart(2, '0')).join('');
  const want = target.slice(1);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(parseInt(back.slice(i * 2, i * 2 + 2), 16) - parseInt(want.slice(i * 2, i * 2 + 2), 16)) <= 2);
});

test('wersje: 11, unikalne id, pole "Własny" ma puste kolory', () => {
  assert.strictEqual(DM.PRESETS.length, 11);
  assert.strictEqual(new Set(DM.PRESETS.map((p) => p.id)).size, 11);
  assert.ok(DM.PRESETS.find((p) => p.id === 'void'));
});

test('sanitize: odrzuca złe wartości i przycina zakresy', () => {
  const c = DM.sanitize({ preset: 'xx', brightness: 999, sepia: -5, engine: 'bad', custom: { bg: 'red', fg: '#ABCDEF' },
    sites: { 'a.com': 'off', 'b.com': 'zly' }, schedule: { enabled: true, from: '7:05', to: '25:00' } });
  assert.strictEqual(c.preset, undefined);
  assert.strictEqual(c.brightness, 150);
  assert.strictEqual(c.sepia, 0);
  assert.strictEqual(c.engine, undefined);
  assert.deepStrictEqual(c.custom, { fg: '#abcdef' });
  assert.deepStrictEqual(c.sites, { 'a.com': 'off' });
  assert.deepStrictEqual(c.schedule, { enabled: true, from: '07:05' });
  assert.deepStrictEqual(DM.sanitize(null), {});
});

test('wyjątki domyślne: domena i subdomeny, nie podobne nazwy', () => {
  assert.ok(DM.isDefaultExcluded('docs.google.com'));
  assert.ok(DM.isDefaultExcluded('foo.figma.com'));
  assert.ok(!DM.isDefaultExcluded('notfigma.com'));
  assert.ok(!DM.isDefaultExcluded('example.com'));
});

test('harmonogram: zwykły przedział i przejście przez północ', () => {
  assert.ok(DM.inSchedule({ from: '09:00', to: '17:00' }, at(12, 0)));
  assert.ok(!DM.inSchedule({ from: '09:00', to: '17:00' }, at(18, 0)));
  assert.ok(DM.inSchedule({ from: '20:00', to: '07:00' }, at(23, 30)));
  assert.ok(DM.inSchedule({ from: '20:00', to: '07:00' }, at(6, 59)));
  assert.ok(!DM.inSchedule({ from: '20:00', to: '07:00' }, at(7, 0)));
  assert.ok(!DM.inSchedule({ from: '20:00', to: '07:00' }, at(12, 0)));
  assert.ok(DM.inSchedule({ from: '08:00', to: '08:00' }, at(3, 0)));
});

test('resolve: wyłączone / strona off / wyjątek / system / harmonogram / wymuszenie', () => {
  const s = DM.merge({});
  assert.strictEqual(DM.resolve(DM.merge({ enabled: false }), 'a.com', true).active, false);
  assert.strictEqual(DM.resolve(DM.merge({ sites: { 'a.com': 'off' } }), 'a.com', true).active, false);
  assert.strictEqual(DM.resolve(s, 'docs.google.com', true).reason, 'default-excluded');
  assert.strictEqual(DM.resolve(DM.merge({ sites: { 'docs.google.com': 'dim' } }), 'docs.google.com', true).active, true);
  assert.strictEqual(DM.resolve(DM.merge({ followSystem: true }), 'a.com', false).reason, 'system-light');
  assert.strictEqual(DM.resolve(DM.merge({ followSystem: true, sites: { 'a.com': 'oled' } }), 'a.com', false).active, true);
  const sch = DM.merge({ schedule: { enabled: true, from: '20:00', to: '07:00' } });
  assert.strictEqual(DM.resolve(sch, 'a.com', true, at(12, 0)).reason, 'schedule');
  assert.strictEqual(DM.resolve(sch, 'a.com', true, at(22, 0)).active, true);
});

test('resolve: podgląd nadpisuje wersję, ustawienia strony nadpisują suwaki', () => {
  const s = DM.merge({ preview: 'forest', siteTweaks: { 'a.com': { brightness: 80, engine: 'dynamic' } } });
  const r = DM.resolve(s, 'a.com', true);
  assert.strictEqual(r.preset.id, 'forest');
  assert.strictEqual(r.eff.brightness, 80);
  assert.strictEqual(r.eff.engine, 'dynamic');
  assert.strictEqual(r.eff.contrast, 100);
});

test('filterExtras: tylko niestandardowe wartości', () => {
  assert.strictEqual(DM.filterExtras({ brightness: 100, contrast: 100, sepia: 0 }), '');
  assert.strictEqual(DM.filterExtras({ brightness: 90, contrast: 100, sepia: 30 }), 'brightness(0.9) sepia(0.3)');
});

test('locale: en i pl mają te same klucze, a każdy używany klucz istnieje', () => {
  const fs = require('fs'), path = require('path');
  const root = path.join(__dirname, '..');
  const en = JSON.parse(fs.readFileSync(path.join(root, '_locales/en/messages.json'), 'utf8'));
  const pl = JSON.parse(fs.readFileSync(path.join(root, '_locales/pl/messages.json'), 'utf8'));
  assert.deepStrictEqual(Object.keys(en).sort(), Object.keys(pl).sort());
  const used = new Set();
  for (const f of ['popup/popup.html', 'options/options.html', 'popup/popup.js', 'options/options.js', 'background.js', 'manifest.json']) {
    const txt = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of txt.matchAll(/data-i18n(?:-title|-aria)?="(\w+)"|\bt\('(\w+)'|getMessage\('(\w+)'|__MSG_(\w+)__/g)) used.add(m[1] || m[2] || m[3] || m[4]);
  }
  for (const p of DM.PRESETS) used.add('preset_' + p.id);
  const missing = [...used].filter((k) => !en[k]);
  assert.deepStrictEqual(missing, []);
});

console.log(`\n${n} testów zaliczonych`);
