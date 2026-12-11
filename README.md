# Voidwalker (voidwalker)

**Custom dark mode extension for Chrome and Thorium · Własny tryb ciemny do Chrome i Thorium**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![License](https://img.shields.io/github/license/pi0trdotsys/voidwalker)](LICENSE)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/voidwalker)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/voidwalker)

Dark mode for any website, in **11 color versions** (Classic, OLED, Graphite, Dimmed, Midnight, Forest, Plum, Warm evening, High contrast, Void and Custom). Manifest V3, no tracking, no external code.

## Screenshots

![Midnight](store/screenshots/1-polnoc-1280x800.png)
![Popup](store/screenshots/5-popup-1280x800.png)

## Features

- live preview: hover a swatch in the popup to see the version on the page,
- two engines: **Filter** (fast, universal) and **Dynamic** (dark elements stay dark, more accurate colors),
- per-site settings: version, engine, brightness, contrast, warmth, image brightness,
- no white flash on load, dark scrollbars,
- dark SVG logos stay readable, photos and video keep natural colors,
- context menu and shortcuts: **Alt+Shift+D** toggle, **Alt+Shift+N** next version,
- settings export and import, skips pages that are already dark,
- schedule (dark mode only during chosen hours) and a built-in skip list for editors and maps (Google Docs, Figma, …),
- Dynamic engine also handles open Shadow DOM, pseudo-elements and iframes; keyboard-accessible popup,
- interface in English and Polish (follows the browser language).

## Tech stack

Plain JavaScript (no build step), Chrome Extension Manifest V3, SVG `feColorMatrix` filter, `chrome.storage`, `chrome.scripting`.

## Getting started

1. Open `thorium://extensions` (or `chrome://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select the folder with `manifest.json`.
3. Pin the Voidwalker icon (purple eyes) to the toolbar.

Build a package for the Chrome Web Store with `node tools/pack.js` (output in `dist/`). Store texts and permission justifications are in `STORE.md`, the privacy policy in `store/privacy-policy.html`.

## Project status

Active

## License

MIT - see [LICENSE](LICENSE)

---

**{N.} NULLPOINTER STUDIO**
