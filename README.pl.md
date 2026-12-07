# Voidwalker (voidwalker)

**Custom dark mode extension for Chrome and Thorium · Własny tryb ciemny do Chrome i Thorium**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![License](https://img.shields.io/github/license/pi0trdotsys/voidwalker)](LICENSE)

Tryb ciemny dla każdej strony w **11 wersjach kolorystycznych** (Klasyczny, OLED, Grafit, Przygaszony, Północ, Las, Śliwka, Ciepły wieczór, Wysoki kontrast, Pustka i Własny). Manifest V3, bez śledzenia i bez zewnętrznego kodu.

## Zrzuty

![Północ](store/screenshots/1-polnoc-1280x800.png)
![Popup](store/screenshots/5-popup-1280x800.png)

## Funkcje

- podgląd na żywo: najedź na kafelek w popupie, by zobaczyć wersję na stronie,
- dwa silniki: **Filtr** (szybki, uniwersalny) i **Dynamiczny** (ciemne elementy zostają ciemne, dokładniejsze kolory),
- ustawienia per witryna: wersja, silnik, jasność, kontrast, ocieplenie, jasność zdjęć,
- brak białego błysku przy ładowaniu, ciemne paski przewijania,
- ciemne logo SVG pozostają czytelne, zdjęcia i wideo zachowują naturalne kolory,
- menu kontekstowe i skróty: **Alt+Shift+D** włącz/wyłącz, **Alt+Shift+N** następna wersja,
- eksport i import ustawień, pomijanie stron już ciemnych,
- harmonogram (tylko o wybranych godzinach) i wbudowana lista wyjątków dla edytorów i map (Google Docs, Figma, …),
- silnik dynamiczny obsługuje też otwarty Shadow DOM, pseudo-elementy i ramki iframe; popup obsługiwany z klawiatury,
- interfejs po angielsku i po polsku (zgodnie z językiem przeglądarki).

## Tech stack

Czysty JavaScript (bez kroku budowania), Chrome Extension Manifest V3, filtr SVG `feColorMatrix`, `chrome.storage`, `chrome.scripting`.

## Jak zacząć

1. Otwórz `thorium://extensions` (lub `chrome://extensions`) i włącz **Tryb programisty**.
2. Kliknij **Załaduj rozpakowane** i wskaż folder z `manifest.json`.
3. Przypnij ikonę Voidwalker (fioletowe oczy) do paska narzędzi.

Paczkę do Chrome Web Store zbudujesz poleceniem `node tools/pack.js` (wynik w `dist/`). Teksty do sklepu i uzasadnienia uprawnień są w `STORE.md`, polityka prywatności w `store/privacy-policy.html`.

## Status projektu

Aktywny

## Licencja

MIT - zobacz [LICENSE](LICENSE)

---

**{N.} NULLPOINTER STUDIO**
