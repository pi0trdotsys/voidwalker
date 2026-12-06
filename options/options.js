(function () {
  'use strict';

  const status = document.getElementById('status');
  const say = (text, cls) => { status.textContent = text; status.className = cls || ''; };

  document.getElementById('export').addEventListener('click', async () => {
    const settings = DM.merge(await chrome.storage.local.get(null));
    delete settings.preview;
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mroczny-tryb-ustawienia.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    say('Zapisano plik mroczny-tryb-ustawienia.json.', 'ok');
  });

  document.getElementById('file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) { say('Plik jest zbyt duży.', 'err'); return; }
    try {
      const raw = JSON.parse(await file.text());
      const clean = DM.sanitize(raw);
      if (!Object.keys(clean).length) throw new Error('empty');
      const settings = DM.merge(clean);
      delete settings.preview;
      await chrome.storage.local.clear();
      await chrome.storage.local.set(settings);
      say('Zaimportowano ustawienia.', 'ok');
    } catch (err) {
      say('Nieprawidłowy plik ustawień.', 'err');
    }
  });
})();
