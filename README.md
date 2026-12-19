# Waga — kalendarz (Android / Capacitor)

Lekka aplikacja do zapisywania pomiarów masy ciała. Interfejs działa offline, a pomiary są przechowywane lokalnie w IndexedDB na urządzeniu. Nie ma konta, serwera ani analityki.

## Wymagania
- Node.js 22+
- npm
- Android Studio + Android SDK (do lokalnego budowania APK)
- JDK 21

## Uruchomienie w przeglądarce
```bash
npm install
npm run dev
```

## Budowanie APK lokalnie
```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
W Android Studio wybierz **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Plik debug APK znajdziesz w `android/app/build/outputs/apk/debug/app-debug.apk`.

## Budowanie przez GitHub Actions
1. Utwórz repozytorium GitHub i wypchnij do niego cały projekt.
2. Otwórz zakładkę **Actions** i uruchom workflow **Build Android APK** przez **Run workflow** (albo wypchnij commit na `main`).
3. Po zakończeniu pobierz `waga-kalendarz-debug-apk` z sekcji **Artifacts** danego uruchomienia.

Workflow tworzy debug APK do testów i instalacji ręcznej. Do publikacji w Google Play przygotuj podpisany build release i klucz podpisujący; nie używaj debug APK jako wydania produkcyjnego.

## Dane i import/eksport
- Pomiary: IndexedDB, lokalnie w danych aplikacji.
- JSON: obiekt `{ version, exportedAt, entries: [{ date: "YYYY-MM-DD", weight: 72.4 }] }`.
- CSV: nagłówki `date;weight_kg`, daty ISO i wartości liczbowe.
- Import zastępuje wpisy dla tych samych dat; pozostałe pomiary pozostają bez zmian.
- Odinstalowanie aplikacji lub wyczyszczenie jej danych może usunąć lokalne pomiary. Eksportuj kopię zapasową.

## Uwagi
Średnia tygodniowa liczona jest z istniejących pomiarów w tygodniu poniedziałek–niedziela. Różnica porównuje średnią z poprzednim tygodniem; gdy brakuje danych w jednym z tygodni, wyświetlane jest `—`.
