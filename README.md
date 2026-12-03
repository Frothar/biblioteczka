# Biblioteczka

Aplikacja kliencka do ewidencjonowania własnych książek, zbudowana w Angularze.
Projekt zaliczeniowy z przedmiotu „Języki programowania JavaScript”, **wariant I: aplikacja kliencka**,
temat nr 19 z listy: _aplikacja wspierająca ewidencjonowanie komiksów, książek lub płyt_.

**Wersja online:** https://frothar.github.io/biblioteczka/

## Specyfikacja

### Opis projektu

Biblioteczka pozwala wyszukać dowolną książkę w otwartym katalogu Open Library (ponad 20 mln
pozycji), obejrzeć jej szczegóły i odłożyć ją na własną półkę ze statusem czytania. Na półce
można oceniać książki, dopisywać notatki, filtrować i sortować zbiór oraz śledzić statystyki.
Moduł wypożyczeń zapisuje, komu i do kiedy pożyczyliśmy książkę, i ostrzega o przekroczonych
terminach. Półka jest zapisywana w przeglądarce, więc działa także bez internetu.

### Potencjalni odbiorcy

1. **Czytelnicy z domową biblioteczką**, którzy chcą wiedzieć, co mają, co czytają i co chcą
   przeczytać.
2. **Kolekcjonerzy książek i komiksów**, którzy prowadzą spis kolekcji i oceniają pozycje.
3. **Kluby książki i małe biblioteki szkolne**, które pożyczają egzemplarze i muszą pilnować zwrotów.

### Korzyści dla użytkowników

1. **Szybkie dodawanie bez przepisywania**: tytuł, autor, rok i okładka pochodzą z Open Library.
2. **Kontrola nad pożyczonymi książkami**: wiadomo, kto ma książkę i kiedy powinien ją oddać.
3. **Porządek w czytaniu**: statusy, oceny, notatki i statystyki w jednym miejscu.
4. **Działanie offline i prywatność**: dane półki zostają w przeglądarce użytkownika, bez kont i
   serwera.

### Wymagania funkcjonalne

| ID  | Wymaganie                                                                                                                                                                | Realizacja w kodzie                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| FR1 | Użytkownik wyszukuje książki po tytule lub autorze; widzi listę wyników z okładką, autorem, rokiem i liczbą wydań, z podziałem na strony.                                | `pages/catalog`, `services/open-library-api.ts` (`searchBooks`)                               |
| FR2 | Użytkownik otwiera szczegóły książki: opis, tematy, okładkę, autorów i datę pierwszego wydania.                                                                          | `pages/book-details`, `OpenLibraryApi.getBookDetails`                                         |
| FR3 | Użytkownik dodaje książkę na półkę z jednym ze statusów (_Chcę przeczytać_, _Czytam_, _Przeczytane_), zmienia status, ocenia w skali 1–5, pisze notatkę i usuwa książkę. | `services/shelf-store.ts`, `components/shelf-item`, panel „Moja półka” w `pages/book-details` |
| FR4 | Użytkownik przegląda półkę: filtruje po statusie i tekście (bez względu na polskie znaki), sortuje i widzi statystyki.                                                   | `pages/shelf`, `logic/shelf-query.ts`, `components/shelf-stats-panel`                         |
| FR5 | Użytkownik rejestruje wypożyczenie książki z półki (komu, termin zwrotu), oznacza zwrot, usuwa wpisy i widzi wypożyczenia po terminie.                                   | `pages/loans`, `services/loans-store.ts`, `services/loans-api.ts`, `mock-api/`                |

### Wymagania pozafunkcjonalne

| ID   | Wymaganie                                                                                                                                                                                                | Realizacja                                                                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR1 | **Responsywność**: każdy ekran jest użyteczny od 360 px szerokości. Progi: telefon `< 768 px`, tablet `≥ 768 px`, desktop `≥ 1200 px` (szczegóły niżej).                                                 | Media queries w CSS komponentów (`shelf-page.css`, `book-details-page.css`, `loans-page.css`), siatka Bootstrapa w katalogu, menu mobilne w `app.html`          |
| NFR2 | **Odporność na błędy sieci**: każde żądanie ma stan ładowania, czytelny komunikat błędu po polsku i przycisk ponowienia; żądania do Open Library mają limit czasu 15 s; półka działa offline.            | `logic/load-state.ts`, `errors/http-error-message.ts`, `components/load-error`, `timeout()` w `open-library-api.ts`, przełącznik awarii 503 w widoku wypożyczeń |
| NFR3 | **Dostępność**: semantyczny HTML, etykiety formularzy, komunikaty w `role="status"`/`role="alert"`, obsługa klawiaturą, link „Przejdź do treści”, teksty alternatywne okładek, `prefers-reduced-motion`. | Szablony komponentów; reguły `templateAccessibility` w ESLint                                                                                                   |

### Stos technologiczny

| Element                                | Rola                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------- |
| **Angular 22** (standalone, sygnały)   | Komponenty, routing, `HttpClient`, interceptory, formularze reaktywne  |
| **TypeScript 6** (tryb `strict`)       | Typy modeli, kontrakty JSON, kompilacja szablonów (`strictTemplates`)  |
| **RxJS 7**                             | Strumienie żądań HTTP, debounce wyszukiwania, anulowanie (`switchMap`) |
| **Bootstrap 5.3**                      | Siatka, komponenty formularzy, punkty przełamania                      |
| **Vitest 5 + jsdom**                   | Testy jednostkowe i integracyjne (`ng test`)                           |
| **ESLint (angular-eslint) + Prettier** | Konwencje nazewnicze, dostępność szablonów, formatowanie               |
| **GitHub Actions + GitHub Pages**      | Ciągła weryfikacja i publikacja wersji online                          |

Wersje są zgodne z repozytorium laboratoriów prowadzącego (Angular 22.3.0, Bootstrap 5.3.9,
Vitest 5.1.1).

## Jak to działa

### Komunikacja z REST API (Open Library)

Publiczne API bez klucza, CORS dozwolony. Wszystkie wywołania są w `src/app/services/open-library-api.ts`.

| Metoda | Endpoint                                                 | Użycie                                        |
| ------ | -------------------------------------------------------- | --------------------------------------------- |
| GET    | `https://openlibrary.org/search.json`                    | Wyszukiwanie (`q`, `page`, `limit`, `fields`) |
| GET    | `https://openlibrary.org/works/{id}.json`                | Szczegóły książki (opis, tematy, okładki)     |
| GET    | `https://openlibrary.org/authors/{id}.json`              | Imiona i nazwiska autorów w szczegółach       |
| GET    | `https://covers.openlibrary.org/b/id/{id}-{S\|M\|L}.jpg` | Okładki (obrazy)                              |

Odpowiedzi JSON są opisane interfejsami w `models/book.ts` i mapowane na modele widoku czystymi
funkcjami z `logic/book-mappers.ts` (również czyszczenie opisów z Markdownu).

### Zamockowane API wypożyczeń (punkty dodatkowe)

Interceptor `mock-api/loans-mock-backend.interceptor.ts` przechwytuje żądania do `/api/loans` i
odpowiada jak serwer REST, z opóźnieniem 400 ms. „Baza” serwera to osobny wpis w `localStorage`
(`mock-api/loans-mock-database.ts`). Żądania do innych adresów idą do sieci bez zmian.

| Metoda | Endpoint          | Odpowiedzi                                                                       |
| ------ | ----------------- | -------------------------------------------------------------------------------- |
| GET    | `/api/loans`      | `200` lista wypożyczeń                                                           |
| POST   | `/api/loans`      | `201` + nagłówek `Location`; `400` błąd walidacji; `409` książka już pożyczona   |
| GET    | `/api/loans/{id}` | `200`; `404`                                                                     |
| PATCH  | `/api/loans/{id}` | `200` oznaczenie zwrotu (`{"returned": true}`); `400`; `404`; `409` już zwrócona |
| DELETE | `/api/loans/{id}` | `204`; `404`                                                                     |
| inne   | `/api/loans…`     | `405` + nagłówek `Allow`                                                         |

Przełącznik „Symuluj awarię serwera” w widoku wypożyczeń wymusza odpowiedzi `503`, co pozwala
pokazać obsługę błędów na żywo.

### Trwałość danych po stronie klienta

| Klucz `localStorage`             | Zawartość                               |
| -------------------------------- | --------------------------------------- |
| `biblioteczka.shelf.v1`          | Półka: książki, statusy, oceny, notatki |
| `biblioteczka.mock-api.loans.v1` | Dane zamockowanego serwera wypożyczeń   |

Odczyt jest odporny na uszkodzone dane i zablokowany storage (`services/json-storage.ts`);
nieudany zapis wyświetla ostrzeżenie na półce.

### Routing

Zdefiniowany w `src/app/app.routes.ts`, każdy widok ładowany leniwie (`loadComponent`).

| Ścieżka               | Widok                                                    |
| --------------------- | -------------------------------------------------------- |
| `/`                   | przekierowanie do `/katalog`                             |
| `/katalog?q=&strona=` | wyszukiwarka; zapytanie i strona są w adresie URL        |
| `/katalog/:workId`    | szczegóły książki; guard `workIdGuard` odrzuca błędne id |
| `/polka`              | moja półka                                               |
| `/wypozyczenia`       | wypożyczenia (`?ksiazka=` wybiera książkę w formularzu)  |
| `/o-projekcie`        | opis projektu                                            |
| `**`                  | strona 404                                               |

### Responsywność

| Ekran        | Telefon `< 768 px`                                                   | Tablet `≥ 768 px`                          | Desktop `≥ 1200 px`                 |
| ------------ | -------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------- |
| Nawigacja    | menu zwijane przyciskiem                                             | menu w jednej linii                        | menu w jednej linii                 |
| Katalog      | 2 kolumny kart; przycisk „Szukaj” pod polem (`< 576 px`)             | 3 kolumny                                  | 4 kolumny                           |
| Moja półka   | filtry nad listą, zakładki statusów przewijane w poziomie, 1 kolumna | filtry jako boczny panel, 2 kolumny        | 3 kolumny, statystyki obok nagłówka |
| Szczegóły    | wszystko w jednej kolumnie                                           | okładka obok opisu, panel półki pod opisem | 3 kolumny, przyklejony panel półki  |
| Wypożyczenia | formularz nad listą, akcje pod wpisem                                | akcje obok wpisu                           | formularz i lista obok siebie       |

### Separacja logiki od widoku

```
src/app/
├── models/      interfejsy i stałe (kontrakty JSON, modele widoku)
├── logic/       czyste funkcje bez Angulara: mapowanie, filtrowanie, daty, stany ładowania
├── services/    stan i I/O: HttpClient, localStorage, sygnały (ShelfStore, LoansStore)
├── mock-api/    zamockowany backend (interceptor + "baza")
├── guards/      guard trasy
├── errors/      komunikaty błędów HTTP
├── components/  komponenty prezentacyjne: dane przez input(), zdarzenia przez output()
└── pages/       komponenty routowane: łączą serwisy z komponentami prezentacyjnymi
```

Komponenty prezentacyjne (np. `BookCard`, `ShelfItem`) nie znają serwisów, a cała logika
biznesowa jest w funkcjach z `logic/` i serwisach, które da się testować bez widoku.

### Konwencje i formatowanie

- Nazewnictwo według przewodnika stylu Angulara: pliki `kebab-case`, klasy `PascalCase`, selektory
  z prefiksem `app-`, stałe `UPPER_CASE`; reguła `@typescript-eslint/naming-convention` pilnuje
  tego automatycznie.
- Formatowanie Prettierem (`.prettierrc`: 100 znaków, pojedyncze cudzysłowy), `.editorconfig`.
- Kod i identyfikatory po angielsku, interfejs użytkownika po polsku.

## Mapa kryteriów oceny (wariant I)

| Kryterium                                    | Gdzie to pokazać                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1. Specyfikacja                              | sekcja „Specyfikacja” powyżej                                                       |
| 2. Wymagania funkcjonalne i pozafunkcjonalne | tabele FR1–FR5 i NFR1–NFR3 z kolumną „Realizacja”                                   |
| 3. Komunikacja z REST API                    | `services/open-library-api.ts`: 3 endpointy GET Open Library                        |
| 3.ii Mock endpointów (dodatkowe)             | `mock-api/loans-mock-backend.interceptor.ts`: GET, POST, PATCH, DELETE `/api/loans` |
| 4. Trwałość danych                           | `services/shelf-store.ts` + `services/json-storage.ts` (`localStorage`)             |
| 5. Routing                                   | `app.routes.ts`, nawigacja w `app.html`, `routerLink` w kartach, guard              |
| 6.i Responsywność                            | tabela „Responsywność”; najlepiej widać na ekranie „Moja półka”                     |
| 6.ii Separacja logiki od widoku              | katalogi `logic/`, `services/` vs `components/`, `pages/`                           |
| 7. Konwencje i formatowanie                  | `eslint.config.js`, `.prettierrc`, `npm run lint`, `npm run format:check`           |
| 9. Publikacja (dodatkowe)                    | https://frothar.github.io/biblioteczka/, `.github/workflows/deploy.yml`             |

## Uruchomienie

Wymagany Node.js 22 lub nowszy (sprawdzono na Node.js 24 w CI i 26 lokalnie).

```sh
npm ci            # instalacja dokładnych wersji z package-lock.json
npm start         # serwer deweloperski: http://localhost:4200
npm run test:ci   # testy (Vitest), jednorazowo
npm run lint      # ESLint
npm run format:check
npm run build     # build produkcyjny do dist/
```

## Testy

`npm run test:ci` uruchamia 9 plików testów (39 testów): mapowanie danych Open Library,
filtrowanie półki, daty, komunikaty błędów, zapis półki w `localStorage`, wszystkie endpointy
zamockowanego API z kodami odpowiedzi, komponent `BookCard` oraz integrację routingu (przekierowania,
guard, 404, wyszukiwanie z parametru URL).

## Publikacja

Workflow `.github/workflows/deploy.yml` przy każdym pushu na `main` uruchamia lint, formatowanie,
testy i build, a potem publikuje aplikację na GitHub Pages (`--base-href /biblioteczka/`). Główne
trasy dostają własne kopie `index.html`, a pozostałe adresy (np. szczegóły książki) obsługuje
`404.html`, więc odświeżenie dowolnej podstrony otwiera aplikację.

## Źródła danych

Dane katalogowe i okładki: [Open Library](https://openlibrary.org/) (Internet Archive).
