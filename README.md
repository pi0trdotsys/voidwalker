# Mroczny Tryb – rozszerzenie do Chrome / Thorium (Manifest V3)

Własny tryb ciemny dla dowolnej strony, w **10 wersjach kolorystycznych**:
Klasyczny, OLED (czerń), Grafit, Przygaszony, Północ, Las, Śliwka, Ciepły (wieczór),
Wysoki kontrast, Pustka oraz Własny (dowolne kolory tła i tekstu).

## Instalacja w Thorium

1. Otwórz `thorium://extensions`.
2. Włącz **Tryb programisty**.
3. **Załaduj rozpakowane** i wskaż ten folder (ten, w którym leży `manifest.json`).
4. Po aktualizacji plików kliknij w kafelku rozszerzenia przycisk odświeżania.

Skróty klawiszowe zmienisz w `thorium://extensions/shortcuts`.

## Funkcje

- podgląd wersji na żywo po najechaniu na kafelek w popupie,
- dwa silniki: **Filtr** (szybki, uniwersalny) i **Dynamiczny** (ciemne elementy zostają ciemne, dokładniejsze kolory),
- ustawienia per witryna: wersja, silnik, jasność, kontrast, ocieplenie, jasność zdjęć,
- brak białego błysku przy ładowaniu (ciemne tło wstrzykiwane przed malowaniem),
- ciemne logo SVG w `<img>` są odwracane razem ze stroną, białe zostają białe,
- ciemny pasek przewijania,
- menu kontekstowe (prawy przycisk na stronie lub ikonie): wyłącz na tej stronie, następna wersja, włącz/wyłącz,
- skróty: **Alt+Shift+D** (włącz/wyłącz), **Alt+Shift+N** (następna wersja),
- eksport i import ustawień (popup -> „Kopia ustawień…”),
- pomijanie stron już ciemnych (mediana z kilku punktów ekranu), tryb „tylko przy ciemnym systemie”.

## Pakowanie

```
node tools/pack.js      # -> dist/mroczny-tryb-<wersja>.zip
```
Teksty i uzasadnienia uprawnień do Chrome Web Store: `STORE.md`.

## Ograniczenia

- Silnik filtra odwraca też elementy, które były już ciemne (np. ciemny pasek nawigacji) – wtedy użyj silnika dynamicznego.
- Silnik dynamiczny nie przekolorowuje pseudo-elementów (`::before`/`::after`) ani obrazków-teł.
- Uprawnienie „wszystkie strony” jest konieczne do działania na każdej witrynie.

## Struktura

```
manifest.json        konfiguracja MV3
background.js        skróty, menu, pre-paint, pobieranie SVG
shared/core.js       wersje kolorystyczne, ustawienia, macierz filtra
content/content.js   oba silniki
content/pre.css      ciemne tło przed malowaniem
popup/  options/     interfejs i kopia ustawień
icons/               ikony (generator: node tools/make-icons.js)
tools/pack.js        pakowanie do .zip
test/harness.html    strona testowa z atrapą API (serwuj przez http, nie file://)
```
