<div align="center">

<img src="icons/icon128.png" width="96" alt="">

# Voidwalker

**Tryb ciemny dla każdej strony, w 11 wersjach kolorystycznych, do Chrome i Thorium.**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![CI](https://github.com/pi0trdotsys/voidwalker/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/voidwalker/actions/workflows/ci.yml)
[![Wydanie](https://img.shields.io/github/v/release/pi0trdotsys/voidwalker)](https://github.com/pi0trdotsys/voidwalker/releases/latest)
![Chrome 119+](https://img.shields.io/badge/Chrome-119%2B-4285F4?logo=googlechrome&logoColor=white)
[![Licencja](https://img.shields.io/github/license/pi0trdotsys/voidwalker)](LICENSE)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/voidwalker)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/voidwalker)

[**Pobierz**](https://github.com/pi0trdotsys/voidwalker/releases/latest) · [Polityka prywatności](https://pi0trdotsys.github.io/voidwalker/store/privacy-policy.html) · [Zgłoś problem](https://github.com/pi0trdotsys/voidwalker/issues)

</div>

Wiele stron ma tylko jasną wersję, która wieczorem męczy oczy. Voidwalker je przyciemnia i pozwala wybrać wygląd: czystą czerń, grafit, ciepły ton na wieczór albo dwa własne kolory. Zdjęcia i filmy zachowują naturalne barwy, a każda strona może mieć osobne ustawienia. Nic nie śledzi i nie zawiera cudzego kodu.

## Zrzuty ekranu

| Północ | Las |
|---|---|
| ![Artykuł w wersji Północ: granatowe tło, jasnoniebieski tekst, obraz w naturalnych kolorach](store/screenshots/1-polnoc-1280x800.png) | ![Ten sam artykuł w wersji Las, na ciemnozielonym tle](store/screenshots/3-las-1280x800.png) |
| **Ciepły (wieczór)** | **Okienko z wersjami i suwakami** |
| ![Ten sam artykuł w wersji Ciepły, na ciemnobrązowym tle](store/screenshots/4-cieply-1280x800.png) | ![Okienko Voidwalkera: 11 kafelków z kolorami, wybór silnika, suwaki jasności, kontrastu i ocieplenia](store/screenshots/5-popup-pl-1280x800.png) |

## Funkcje

- **11 wersji kolorystycznych.** Klasyczny, OLED, Grafit, Przygaszony, Północ, Las, Śliwka, Ciepły (wieczór), Wysoki kontrast, Pustka i Własny, w którym sam wybierasz kolor tła i tekstu.
- **Podgląd na żywo.** Najedź na kafelek, a otwarta strona od razu zmieni kolory.
- **Dwa silniki.** *Filtr* jest szybki i pasuje do prawie każdej strony. *Dynamiczny* zmienia kolory element po elemencie, więc to, co już jest ciemne, zostaje ciemne, a barwy są dokładniejsze.
- **Osobne ustawienia dla strony.** Wersja, silnik, jasność, kontrast, ocieplenie i jasność zdjęć mogą być na każdej stronie inne. Możesz też wyłączyć tryb ciemny tylko na jednej.
- **Naturalne zdjęcia, czytelne logo.** Zdjęcia i filmy zachowują kolory, a czarne logo SVG robią się jasne, więc nie znikają na ciemnym tle.
- **Bez białego błysku.** Strona dostaje ciemne tło, zanim przeglądarka ją narysuje. Ciemne są też paski przewijania.
- **Wie, kiedy nie przeszkadzać.** Pomija strony, które już są ciemne, oraz edytory i mapy, które po zmianie kolorów wyglądają źle (Google Docs, Figma, OpenStreetMap i inne).
- **Ciemno tylko wtedy, gdy chcesz.** W wybranych godzinach albo tylko przy ciemnym motywie systemu.
- **Skróty i menu kontekstowe.** `Alt+Shift+D` włącza i wyłącza tryb ciemny, `Alt+Shift+N` wybiera następną wersję. Okienko da się też obsłużyć z klawiatury.
- **Kopia ustawień i dwa języki.** Zapisz ustawienia do pliku i wczytaj je na innym komputerze. Interfejs jest po polsku albo po angielsku, zależnie od języka przeglądarki.

## Jak zacząć

### Instalacja

1. Pobierz `voidwalker-<wersja>.zip` z [najnowszego wydania](https://github.com/pi0trdotsys/voidwalker/releases/latest) i rozpakuj do folderu, którego nie będziesz usuwać.
2. Otwórz `chrome://extensions` (w Thorium: `thorium://extensions`) i włącz **Tryb dewelopera**.
3. Kliknij **Załaduj rozpakowane** i wskaż folder, w którym jest `manifest.json`.
4. Przypnij ikonę Voidwalkera (fioletowe oczy) do paska narzędzi.

Tak samo możesz wczytać sklonowane repozytorium: niczego nie trzeba budować.

### Aktualizacja

Podmień pliki w tym samym folderze na nową wersję i kliknij ikonę odświeżania na karcie Voidwalkera w `chrome://extensions`. Nie przenoś folderu, bo przeglądarka wiąże ustawienia z jego ścieżką. Na wszelki wypadek zapisz je wcześniej przyciskiem **Kopia ustawień…** w okienku.

### Budowanie paczki

```bash
node tools/pack.js    # tworzy dist/voidwalker-<wersja>.zip, bez instalowania zależności
```

## Jak to działa

- **Filtr** nakłada na całą stronę jeden filtr SVG `feColorMatrix`. Odwraca on jasność, zachowuje odcienie i zamienia biel na kolor tła, a czerń na kolor tekstu wybranej wersji. Zdjęcia i filmy są potem odwracane z powrotem.
- **Dynamiczny** liczy to samo w JavaScripcie dla każdego elementu. Obejmuje też `::before` i `::after`, gradienty, SVG w treści strony, otwarty Shadow DOM i ramki iframe.

## Prywatność

Voidwalker nie zbiera i nie wysyła żadnych danych. Ustawienia zostają w przeglądarce (`chrome.storage.local`). Jedyne zapytania sieciowe dotyczą obrazów SVG, które i tak są na odwiedzanej stronie. Są wysyłane bez ciasteczek i służą do sprawdzenia, czy logo jest ciemne.

Rozszerzenie potrzebuje dostępu do wszystkich stron, bo zmienia ich kolory. Każde uprawnienie jest wyjaśnione w [STORE.md](STORE.md), a pełna treść jest w [polityce prywatności](https://pi0trdotsys.github.io/voidwalker/store/privacy-policy.html).

## Technologie

- Czysty JavaScript, bez kroku budowania i bez zależności
- Rozszerzenie Chrome w Manifest V3: `chrome.storage`, `chrome.scripting`, `chrome.contextMenus`
- Filtr SVG `feColorMatrix`

## Dla deweloperów

```bash
node tools/test-core.js        # testy jednostkowe, uruchamia je też CI
node tools/e2e.js              # test w prawdziwej przeglądarce; --shots robi też nowe zrzuty ekranu
node tools/realsites.js        # sprawdza oba silniki na prawdziwych stronach, wyniki w dist/realsites/
```

Dwa ostatnie wymagają Thorium albo Chromium. Jeśli skrypt nie znajdzie przeglądarki, podaj ścieżkę do niej w zmiennej `E2E_BROWSER`.

| Ścieżka | Co tam jest |
|---|---|
| `shared/core.js` | wersje kolorystyczne, obliczanie kolorów i reguły ustawień |
| `content/` | oba silniki, działające na stronie |
| `popup/`, `options/` | okienko rozszerzenia i strona kopii ustawień |
| `background.js` | skróty, menu kontekstowe, ciemne tło przed narysowaniem strony |
| `_locales/` | teksty po polsku i po angielsku |
| `store/`, `STORE.md` | teksty i grafiki do Chrome Web Store oraz polityka prywatności |
| `tools/`, `test/` | testy, pakowanie, generator ikon |

Wypchnięcie tagu `v*` zgodnego z wersją w `manifest.json` buduje plik ZIP i publikuje wydanie.

## Status projektu

Projekt aktywny. Znane ograniczenia:

- Ciemne tło przed narysowaniem strony jest wyłączone, gdy tryb ciemny zależy od godzin albo od motywu systemu, więc wtedy może pojawić się biały błysk.
- Przeglądarka nie pozwala rozszerzeniom działać na jej własnych stronach, na przykład `chrome://` i Chrome Web Store.

## Licencja

[MIT](LICENSE)

**{N.} NULLPOINTER STUDIO**
