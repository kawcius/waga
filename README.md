# KAWCI — Waga
Aplikacja do lokalnego zapisywania pomiarów wagi w kalendarzu.

## Funkcje
- Kalendarz miesięczny, zmiana miesiąca gestem swipe na dużym nagłówku GRU / 2026.
- Edycja pomiarów w kg, przecinek i kropka.
- Średnia tygodniowa, porównanie do poprzedniego tygodnia, miniwykres z siedmioma punktami.
- IndexedDB z zachowaniem istniejącej bazy `waga-kalendarz-db`.
- Import i eksport JSON/CSV.
- Interfejs KAWCI: czarne tło, jasny panel, krwisty czerwony akcent.

## Uruchomienie
```bash
npm install
npm run dev
```

## Android APK
```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
W Android Studio wybierz Build > Build Bundle(s) / APK(s) > Build APK(s). GitHub Actions buduje debug APK z workflow Build Android APK.

Dane pozostają lokalnie na urządzeniu. Odinstalowanie aplikacji lub wyczyszczenie jej danych może je usunąć — regularnie eksportuj JSON.
