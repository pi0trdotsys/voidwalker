<div align="center">

<img src="icons/icon128.png" width="96" alt="">

# Voidwalker

**Dark mode for every website, in 11 color versions, for Chrome and Thorium.**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![CI](https://github.com/pi0trdotsys/voidwalker/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/voidwalker/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/pi0trdotsys/voidwalker)](https://github.com/pi0trdotsys/voidwalker/releases/latest)
![Chrome 119+](https://img.shields.io/badge/Chrome-119%2B-4285F4?logo=googlechrome&logoColor=white)
[![License](https://img.shields.io/github/license/pi0trdotsys/voidwalker)](LICENSE)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/voidwalker)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/voidwalker)

[**Download**](https://github.com/pi0trdotsys/voidwalker/releases/latest) · [Privacy policy](https://pi0trdotsys.github.io/voidwalker/store/privacy-policy.html) · [Report a problem](https://github.com/pi0trdotsys/voidwalker/issues)

</div>

Many websites have only a bright version, which is hard on the eyes at night. Voidwalker turns them dark and lets you choose the look: pure black, graphite, a warm evening tone or your own two colors. Photos and videos keep their natural colors, and every site can have its own settings. It has no tracking and no third-party code.

## Screenshots

| Midnight | Forest |
|---|---|
| ![A news article in the Midnight version: navy background, light blue text, the picture in its natural colors](store/screenshots/1-polnoc-1280x800.png) | ![The same article in the Forest version, on a dark green background](store/screenshots/3-las-1280x800.png) |
| **Warm evening** | **The popup with all versions and sliders** |
| ![The same article in the Warm evening version, on a dark brown background](store/screenshots/4-cieply-1280x800.png) | ![Voidwalker popup: 11 color swatches, engine choice, brightness, contrast and warmth sliders](store/screenshots/5-popup-1280x800.png) |

## Features

- **11 color versions.** Classic, OLED, Graphite, Dimmed, Midnight, Forest, Plum, Warm evening, High contrast, Void and Custom, where you pick the background and text color.
- **Live preview.** Hover a swatch in the popup and the open page changes at once.
- **Two engines.** *Filter* is fast and suits almost any page. *Dynamic* recolors element by element, so parts that are already dark stay dark and colors are more accurate.
- **Settings for each site.** Version, engine, brightness, contrast, warmth and image brightness can differ from site to site, or you can turn a site off.
- **Natural pictures, readable logos.** Photos and videos keep their colors, and black SVG logos turn light, so they do not vanish on a dark page.
- **No white flash.** The page gets a dark background before its first paint, and scrollbars are dark too.
- **Knows when to step aside.** Skips pages that are already dark, and editors and maps where recoloring looks bad (Google Docs, Figma, OpenStreetMap and others).
- **Dark only when you want it.** During chosen hours, or only when the system theme is dark.
- **Shortcuts and a context menu.** `Alt+Shift+D` turns dark mode on or off, `Alt+Shift+N` picks the next version. The popup works with the keyboard as well.
- **Backup and two languages.** Export settings to a file and load them on another computer. The interface is in English or Polish, following the browser.

## Getting started

### Install

1. Download `voidwalker-<version>.zip` from the [latest release](https://github.com/pi0trdotsys/voidwalker/releases/latest) and unpack it to a folder you will keep.
2. Open `chrome://extensions` (in Thorium: `thorium://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the Voidwalker icon (purple eyes) to the toolbar.

You can also load a clone of this repository the same way: there is no build step.

### Update

Replace the files in the same folder with the new version and click the reload icon on the Voidwalker card in `chrome://extensions`. Keep the folder where it was, because the browser ties your settings to its path. To be safe, save them first with **Backup settings…** in the popup.

### Build the package

```bash
node tools/pack.js    # creates dist/voidwalker-<version>.zip, no dependencies to install
```

## How it works

- **Filter** puts one SVG `feColorMatrix` filter on the whole page. It flips brightness, keeps hues and maps white to the background color and black to the text color of the chosen version. Pictures and videos are then flipped back.
- **Dynamic** does the same math in JavaScript for each element. It also covers `::before` and `::after`, gradients, inline SVG, open Shadow DOM and iframes.

## Privacy

Voidwalker does not collect or send any data. Settings stay in the browser (`chrome.storage.local`). The only network requests are for SVG images already used on the page you are visiting, sent without cookies, to check whether a logo is dark.

The extension needs access to all websites because it changes their colors. Each permission is explained in [STORE.md](STORE.md), and the full text is in the [privacy policy](https://pi0trdotsys.github.io/voidwalker/store/privacy-policy.html).

## Tech stack

- Plain JavaScript, no build step and no dependencies
- Chrome Extension Manifest V3: `chrome.storage`, `chrome.scripting`, `chrome.contextMenus`
- SVG `feColorMatrix` filter

## Development

```bash
node tools/test-core.js        # unit tests, also run by CI
node tools/e2e.js              # end-to-end test in a real browser; --shots also retakes the screenshots
node tools/realsites.js        # checks both engines on real websites, results in dist/realsites/
```

The last two need Thorium or Chromium. Give its path in the `E2E_BROWSER` variable if it is not found.

| Path | What is inside |
|---|---|
| `shared/core.js` | color versions, color math and settings rules |
| `content/` | both engines, running on the page |
| `popup/`, `options/` | popup and the settings backup page |
| `background.js` | shortcuts, context menu, dark background before the first paint |
| `_locales/` | English and Polish texts |
| `store/`, `STORE.md` | Chrome Web Store texts, graphics and the privacy policy |
| `tools/`, `test/` | tests, packaging, icon generator |

Pushing a `v*` tag that matches the version in `manifest.json` builds the ZIP and publishes a release.

## Project status

Active. Known limits:

- The dark background before the first paint is off when dark mode depends on the hours or on the system theme, so a white flash is possible then.
- The browser does not let extensions run on its own pages, such as `chrome://` addresses and the Chrome Web Store.

## License

[MIT](LICENSE)

**{N.} NULLPOINTER STUDIO**
