# Materiały do Chrome Web Store / Chrome Web Store listing

Paczkę `.zip` przygotujesz poleceniem `node tools/pack.js` (powstaje w `dist/`).
Wysyłka odbywa się w panelu <https://chrome.google.com/webstore/devconsole> (konto deweloperskie, jednorazowa opłata).
Poniżej gotowe teksty do formularza, po polsku i po angielsku.

## Polski

### Krótki opis (do 132 znaków)

Własny tryb ciemny dla każdej strony: 11 wersji kolorystycznych, dwa silniki, ustawienia per witryna.

### Opis

Voidwalker przyciemnia dowolną stronę internetową i pozwala wybrać wersję kolorystyczną:
Klasyczny, OLED, Grafit, Przygaszony, Północ, Las, Śliwka, Ciepły (wieczór), Wysoki kontrast,
Pustka albo własne kolory tła i tekstu.

- podgląd wersji na żywo po najechaniu na kafelek,
- dwa silniki: szybki filtr oraz dynamiczny (dokładniejsze kolory),
- ustawienia osobno dla każdej strony (wersja, silnik, jasność, kontrast, ocieplenie),
- pomijanie stron, które już są ciemne, oraz tryb zależny od motywu systemu,
- harmonogram (ciemny tryb tylko o wybranych godzinach) i lista wyjątków dla edytorów i map,
- zdjęcia i wideo zachowują naturalne kolory, ciemne logo SVG pozostają czytelne,
- brak białego błysku przy ładowaniu, ciemne paski przewijania,
- skróty klawiszowe i menu kontekstowe, eksport i import ustawień.

### Cel pojedynczy (single purpose)

Zmiana kolorów wyświetlanych stron na ciemne zgodnie z wyborem użytkownika.

## English

### Short description (max 132 characters)

Custom dark mode for every site: 11 color versions, two engines, per-site settings, no tracking.

### Description

Voidwalker turns any website dark and lets you pick the look: Classic, OLED, Graphite, Dimmed,
Midnight, Forest, Plum, Warm evening, High contrast, Void, or your own background and text colors.

- live preview: hover a swatch to see the version on the page,
- two engines: a fast filter and a dynamic one with more accurate colors,
- per-site settings (version, engine, brightness, contrast, warmth),
- skips pages that are already dark, optional "only when the OS is dark" mode,
- schedule (only during chosen hours) and a skip list for editors and maps,
- photos and videos keep natural colors, dark SVG logos stay readable,
- no white flash while loading, dark scrollbars,
- keyboard shortcuts, context menu, settings export and import.

### Single purpose

Change the colors of displayed web pages to a dark theme chosen by the user.

## Uzasadnienie uprawnień / Permission justifications

| Uprawnienie / Permission | PL | EN |
|---|---|---|
| `host_permissions: <all_urls>` / content script | Nałożenie ciemnych kolorów na każdą odwiedzaną stronę oraz pobranie pliku SVG użytego na stronie, by sprawdzić, czy jest ciemny. | Apply dark colors to every visited page and fetch SVG images used on the page to check whether they are dark. |
| `storage` | Zapis ustawień użytkownika lokalnie w przeglądarce. | Store the user's settings locally in the browser. |
| `scripting` | Rejestracja ciemnego tła stosowanego przed pierwszym malowaniem strony (brak białego błysku). | Register a dark background applied before the first paint (no white flash). |
| `contextMenus` | Pozycje menu: wyłączenie na bieżącej stronie, następna wersja, włącz/wyłącz. | Menu items: disable on the current site, next version, toggle on/off. |

## Prywatność / Privacy

Rozszerzenie nie zbiera, nie wysyła i nie sprzedaje żadnych danych. Ustawienia są przechowywane
wyłącznie lokalnie (`chrome.storage.local`). Jedyne żądania sieciowe to pobranie obrazów SVG
znajdujących się na odwiedzanej stronie (bez ciasteczek), wykonywane w celu analizy ich kolorów.

The extension does not collect, send or sell any data. Settings are stored locally only
(`chrome.storage.local`). The only network requests are downloads of SVG images found on the
visited page (without cookies), made to analyze their colors.

Adres polityki prywatności (do zakładki „Prywatność”):
`https://pi0trdotsys.github.io/voidwalker/store/privacy-policy.html`

## Zasoby graficzne (folder `store/`)

- `icons/icon128.png` – ikona 128×128 (fioletowe oczy),
- `store/screenshots/1…4-*-1280x800.png` – prawdziwe zrzuty ekranu z rozszerzenia działającego w Thorium (Północ, Pustka, Las, Ciepły),
- `store/screenshots/5-popup-1280x800.png` – popup (prawdziwy kod interfejsu z atrapą API),
- `store/screenshots/kafelek-440x280.png` – mały kafelek promocyjny,
- `store/privacy-policy.html` – polityka prywatności (PL + EN).

Odtwarzanie: `node tools/e2e.js --shots` (zrzuty 1–4 + testy, wymaga Thorium/Chromium),
`node store/build.js` (popup i kafelek, wymaga Chrome lub Edge).

## Języki / Languages

Interfejs rozszerzenia jest dwujęzyczny (`_locales/en`, `_locales/pl`; domyślny: angielski). W panelu sklepu ustaw
angielski jako język domyślny listingu i dodaj polskie tłumaczenie z sekcji „Polski” powyżej.
Zrzuty: `5-popup-1280x800.png` (EN) i `5-popup-pl-1280x800.png` (PL); zrzuty 1–4 mają angielską stronę demo.

The UI is bilingual (`_locales/en`, `_locales/pl`; default: English). Set English as the default store listing language
and add the Polish translation from the section above.

## Czego nie da się zautomatyzować / Manual steps

- założenie konta deweloperskiego i opłata rejestracyjna,
- zdjęcie profilu i dane kontaktowe w panelu,
- kliknięcie „Prześlij do recenzji”.
