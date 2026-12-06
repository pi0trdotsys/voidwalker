# Materiały do Chrome Web Store

Paczkę `.zip` przygotujesz poleceniem `node tools/pack.js` (powstaje w `dist/`).
Publikacja wymaga konta deweloperskiego (jednorazowa opłata rejestracyjna) i wysłania pliku w panelu
<https://chrome.google.com/webstore/devconsole>. Poniżej gotowe teksty do formularza.

## Krótki opis (do 132 znaków)

Własny tryb ciemny dla każdej strony: 10 wersji kolorystycznych, dwa silniki, ustawienia per witryna.

## Opis

Mroczny Tryb przyciemnia dowolną stronę internetową i pozwala wybrać wersję kolorystyczną:
Klasyczny, OLED, Grafit, Przygaszony, Północ, Las, Śliwka, Ciepły (wieczór), Wysoki kontrast
albo własne kolory tła i tekstu.

- podgląd wersji na żywo po najechaniu na kafelek,
- dwa silniki: szybki filtr oraz dynamiczny (dokładniejsze kolory),
- ustawienia osobno dla każdej strony (wersja, jasność, kontrast, ocieplenie),
- pomijanie stron, które już są ciemne, oraz tryb zależny od motywu systemu,
- zdjęcia i wideo zachowują naturalne kolory, ciemne logo SVG pozostają czytelne,
- skróty klawiszowe i menu kontekstowe, eksport i import ustawień.

## Cel pojedynczy (single purpose)

Zmiana kolorów wyświetlanych stron na ciemne zgodnie z wyborem użytkownika.

## Uzasadnienie uprawnień

| Uprawnienie | Po co |
|---|---|
| `host_permissions: <all_urls>` / skrypt treści | Nałożenie ciemnych kolorów na każdą odwiedzaną stronę oraz pobranie pliku SVG użytego na stronie, by sprawdzić, czy jest ciemny. |
| `storage` | Zapis ustawień użytkownika lokalnie w przeglądarce. |
| `scripting` | Rejestracja ciemnego tła stosowanego przed pierwszym malowaniem strony (brak białego błysku). |
| `contextMenus` | Pozycje menu: wyłączenie na bieżącej stronie, następna wersja, włącz/wyłącz. |

## Prywatność

Rozszerzenie nie zbiera, nie wysyła i nie sprzedaje żadnych danych. Ustawienia są przechowywane
wyłącznie lokalnie (`chrome.storage.local`). Jedyne żądania sieciowe to pobranie obrazów SVG
znajdujących się na odwiedzanej stronie (bez ciasteczek), wykonywane w celu analizy ich kolorów.

## Zasoby graficzne

- Ikona 128×128: `icons/icon128.png`
- Zrzuty ekranu (1280×800) i mały kafelek promocyjny (440×280) trzeba wykonać samodzielnie.

## Gotowe zasoby (folder `store/`)

- `store/screenshots/1…5-*-1280x800.png` – zrzuty ekranu (4 wersje kolorystyczne + popup),
- `store/screenshots/kafelek-440x280.png` – mały kafelek promocyjny,
- `store/privacy-policy.html` – polityka prywatności (PL + EN). Adres kontaktowy jest już wpisany; sprawdź go przed publikacją
  i umieść plik pod publicznym adresem URL
  (np. GitHub Pages). Ten adres wklejasz w zakładce „Prywatność” w panelu sklepu.
- Zrzuty odtworzysz poleceniem `node store/build.js` (wymaga zainstalowanego Chrome lub Edge).
