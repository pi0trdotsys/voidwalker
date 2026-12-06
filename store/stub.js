// Atrapa API rozszerzeń do generowania zrzutów ekranu poza Chrome.
// Ustawienia z hasha adresu, np. #preset=midnight&engine=dynamic
(function () {
  const q = new URLSearchParams(location.hash.slice(1));
  const store = { preset: q.get('preset') || 'graphite', engine: q.get('engine') || 'filter', skipDark: false, enabled: true };
  const listeners = [];
  window.chrome = {
    runtime: { lastError: null, sendMessage: (m, cb) => cb && cb({ ok: false }), openOptionsPage() {} },
    tabs: { query: async () => [{ url: 'https://example.com/artykul' }] },
    storage: {
      local: {
        get: (k, cb) => { const v = JSON.parse(JSON.stringify(store)); return cb ? cb(v) : Promise.resolve(v); },
        set: (p) => { Object.assign(store, p); listeners.forEach((l) => l(p, 'local')); return Promise.resolve(); },
        remove: () => Promise.resolve()
      },
      onChanged: { addListener: (l) => listeners.push(l) }
    }
  };
})();
