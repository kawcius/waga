import './style.css';

const DB_NAME = 'waga-kalendarz-db';
const STORE = 'measurements';
const app = document.querySelector('#app');

let db;
let entries = new Map();
let shownMonth = new Date();
shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth(), 1);
let selectedDate = dateKey(new Date());

const monthNames = ['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const weekdays = ['PN','WT','ŚR','CZ','PT','SB','ND'];

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}
function addDays(date, amount) {
  const d = new Date(date);
  d.setDate(d.getDate() + amount);
  return d;
}
function formatWeight(value) {
  return Number(value).toFixed(2).replace('.', ',');
}
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: 'date' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function readAll() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function saveEntry(date, weight) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ date, weight: Number(weight) });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
function deleteEntry(date) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(date);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}
function refreshMap(rows) {
  entries = new Map(rows.map(row => [row.date, Number(row.weight)]));
}
function weekStats(monday) {
  const values = [];
  for (let i = 0; i < 7; i++) {
    const key = dateKey(addDays(monday, i));
    if (entries.has(key)) values.push(entries.get(key));
  }
  const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const previousMonday = addDays(monday, -7);
  const previousValues = [];
  for (let i = 0; i < 7; i++) {
    const key = dateKey(addDays(previousMonday, i));
    if (entries.has(key)) previousValues.push(entries.get(key));
  }
  const previousAverage = previousValues.length ? previousValues.reduce((a, b) => a + b, 0) / previousValues.length : null;
  return { average, count: values.length, delta: average !== null && previousAverage !== null ? average - previousAverage : null };
}
function render() {
  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();
  const first = new Date(year, month, 1);
  const gridStart = mondayOf(first);
  const last = new Date(year, month + 1, 0);
  const gridEnd = addDays(mondayOf(last), 6);
  const weeks = [];
  for (let cursor = new Date(gridStart); cursor <= gridEnd; cursor = addDays(cursor, 7)) weeks.push(new Date(cursor));

  app.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <div class="brand"><span class="mark"></span><span>WAGA / DZIENNIK</span></div>
        <div class="top-actions">
          <button class="text-button" id="export-json">EKSPORT JSON</button>
          <button class="text-button" id="export-csv">EKSPORT CSV</button>
          <button class="text-button" id="import-button">IMPORT</button>
          <input type="file" id="import-file" accept=".json,.csv,application/json,text/csv" hidden>
        </div>
      </header>

      <section class="intro">
        <div>
          <p class="eyebrow">REJESTR POMIARÓW / KG</p>
          <h1>KALENDARZ<br><span>WAGI.</span></h1>
        </div>
        <p class="intro-note">Twoje pomiary. Twoje urządzenie.<br>Dane pozostają lokalnie.</p>
      </section>

      <section class="calendar-panel">
        <div class="monthbar">
          <button class="arrow" id="prev-month" aria-label="Poprzedni miesiąc">←</button>
          <h2>${monthNames[month]} <span>${year}</span></h2>
          <button class="arrow" id="next-month" aria-label="Następny miesiąc">→</button>
          <button class="today-button" id="go-today">DZISIAJ</button>
        </div>
        <div class="calendar-head">
          <div class="day-heads">${weekdays.map(day => `<span>${day}</span>`).join('')}</div>
          <div class="stats-head">ŚREDNIA<br>TYGODNIOWA</div>
        </div>
        <div class="weeks">
          ${weeks.map((monday, index) => {
            const stat = weekStats(monday);
            const delta = stat.delta === null ? '—' : `${stat.delta > 0 ? '+' : ''}${stat.delta.toFixed(2).replace('.', ',')} kg`;
            const deltaClass = stat.delta === null ? '' : stat.delta > 0 ? 'up' : stat.delta < 0 ? 'down' : 'flat';
            return `<div class="week-row">
              <div class="days">
                ${Array.from({length: 7}, (_, i) => {
                  const date = addDays(monday, i);
                  const key = dateKey(date);
                  const inMonth = date.getMonth() === month;
                  const value = entries.has(key) ? formatWeight(entries.get(key)) : '';
                  const today = key === dateKey(new Date());
                  return `<button class="day ${inMonth ? '' : 'outside'} ${today ? 'today' : ''} ${selectedDate === key ? 'selected' : ''} ${value ? 'has-value' : ''}" data-date="${key}" aria-label="${key}${value ? `, ${value} kg` : ''}">
                    <span class="day-number">${date.getDate()}</span>
                    ${value ? `<strong>${value}</strong><small>kg</small>` : '<span class="empty-mark">+</span>'}
                  </button>`;
                }).join('')}
              </div>
              <aside class="week-stat">
                <span class="week-label">TYDZ. ${String(index + 1).padStart(2, '0')}</span>
                <strong>${stat.average === null ? '—' : `${formatWeight(stat.average)} <small>kg</small>`}</strong>
                <span class="week-delta ${deltaClass}">${delta}</span>
                <span class="week-count">${stat.count}/7 POMIARÓW</span>
              </aside>
            </div>`;
          }).join('')}
        </div>
      </section>

      <section class="bottomline">
        <div><span class="eyebrow">WYBRANY DZIEŃ</span><strong id="selected-label">${selectedDate}</strong></div>
        <button class="primary-button" id="edit-selected">WPISZ / EDYTUJ WAGĘ <span>↗</span></button>
      </section>
      <footer><span>WAGA / 01</span><span>PRZECHOWYWANIE LOKALNE · BEZ KONTA</span></footer>
    </main>
    <dialog id="entry-dialog">
      <form method="dialog" id="entry-form">
        <div class="dialog-top"><span class="eyebrow">NOWY POMIAR / EDYCJA</span><button class="close" value="cancel" aria-label="Zamknij">×</button></div>
        <h3 id="dialog-date"></h3>
        <label for="weight-input">WAGA <span>KG</span></label>
        <div class="input-wrap"><input id="weight-input" inputmode="decimal" autocomplete="off" placeholder="np. 72,40"><span>KG</span></div>
        <p class="hint">Wpisz wartość z kropką lub przecinkiem.</p>
        <div class="dialog-actions">
          <button type="button" class="delete-button" id="delete-entry">USUŃ WPIS</button>
          <button type="submit" class="primary-button">ZAPISZ <span>↗</span></button>
        </div>
        <p class="error" id="form-error" aria-live="polite"></p>
      </form>
    </dialog>
  `;

  document.querySelector('#prev-month').addEventListener('click', () => { shownMonth = new Date(year, month - 1, 1); render(); });
  document.querySelector('#next-month').addEventListener('click', () => { shownMonth = new Date(year, month + 1, 1); render(); });
  document.querySelector('#go-today').addEventListener('click', () => { const now = new Date(); shownMonth = new Date(now.getFullYear(), now.getMonth(), 1); selectedDate = dateKey(now); render(); });
  document.querySelectorAll('.day').forEach(button => button.addEventListener('click', () => {
    selectedDate = button.dataset.date;
    render();
    openEditor();
  }));
  document.querySelector('#edit-selected').addEventListener('click', openEditor);
  document.querySelector('#export-json').addEventListener('click', exportJSON);
  document.querySelector('#export-csv').addEventListener('click', exportCSV);
  document.querySelector('#import-button').addEventListener('click', () => document.querySelector('#import-file').click());
  document.querySelector('#import-file').addEventListener('change', importFile);
  document.querySelector('#entry-form').addEventListener('submit', saveFromDialog);
  document.querySelector('#delete-entry').addEventListener('click', removeFromDialog);
}
function openEditor() {
  const dialog = document.querySelector('#entry-dialog');
  document.querySelector('#dialog-date').textContent = selectedDate;
  document.querySelector('#weight-input').value = entries.has(selectedDate) ? String(entries.get(selectedDate)).replace('.', ',') : '';
  document.querySelector('#form-error').textContent = '';
  document.querySelector('#delete-entry').style.visibility = entries.has(selectedDate) ? 'visible' : 'hidden';
  dialog.showModal();
  document.querySelector('#weight-input').focus();
}
async function saveFromDialog(event) {
  event.preventDefault();
  const raw = document.querySelector('#weight-input').value.trim().replace(',', '.');
  const value = Number(raw);
  if (!raw || !Number.isFinite(value) || value <= 0 || value > 1000 || !/^\d{1,3}(\.\d{1,2})?$/.test(raw)) {
    document.querySelector('#form-error').textContent = 'Podaj poprawną wagę (np. 72,40).';
    return;
  }
  await saveEntry(selectedDate, value);
  entries.set(selectedDate, value);
  document.querySelector('#entry-dialog').close();
  render();
}
async function removeFromDialog() {
  await deleteEntry(selectedDate);
  entries.delete(selectedDate);
  document.querySelector('#entry-dialog').close();
  render();
}
function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function exportJSON() {
  const data = [...entries].sort(([a], [b]) => a.localeCompare(b)).map(([date, weight]) => ({ date, weight }));
  downloadFile('waga-pomiary.json', JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), entries: data }, null, 2), 'application/json');
}
function csvEscape(value) {
  const text = String(value);
  return /[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
function exportCSV() {
  const rows = [['date', 'weight_kg'], ...[...entries].sort(([a], [b]) => a.localeCompare(b)).map(([date, weight]) => [date, weight.toFixed(2)])];
  downloadFile('waga-pomiary.csv', '\uFEFF' + rows.map(row => row.map(csvEscape).join(';')).join('\n'), 'text/csv;charset=utf-8');
}
function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
  if (!lines.length) throw new Error('Plik CSV jest pusty.');
  return lines.slice(1).map(line => {
    const delimiter = line.includes(';') ? ';' : ',';
    const parts = line.split(delimiter);
    return { date: parts[0]?.trim().replace(/^"|"$/g, ''), weight: Number(parts[1]?.trim().replace(/^"|"$/g, '').replace(',', '.')) };
  });
}
async function importFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    let rows;
    if (file.name.toLowerCase().endsWith('.csv')) rows = parseCSV(text);
    else {
      const parsed = JSON.parse(text);
      rows = Array.isArray(parsed) ? parsed : parsed.entries;
    }
    if (!Array.isArray(rows)) throw new Error('Nieprawidłowy format pliku.');
    const valid = rows.filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(Number(row.weight)) && Number(row.weight) > 0 && Number(row.weight) <= 1000);
    if (!valid.length) throw new Error('Nie znaleziono poprawnych pomiarów.');
    if (!confirm(`Zaimportować ${valid.length} pomiarów? Istniejące wpisy o tych samych datach zostaną zastąpione.`)) return;
    for (const row of valid) await saveEntry(row.date, Number(row.weight));
    refreshMap(await readAll());
    render();
    alert(`Zaimportowano ${valid.length} pomiarów.`);
  } catch (error) {
    alert(`Nie udało się zaimportować pliku: ${error.message}`);
  } finally {
    event.target.value = '';
  }
}

async function start() {
  try {
    db = await openDatabase();
    refreshMap(await readAll());
    render();
  } catch (error) {
    app.innerHTML = `<main class="fatal"><h1>BŁĄD BAZY DANYCH</h1><p>Nie można uruchomić lokalnego zapisu w tej przeglądarce.</p><code>${String(error)}</code></main>`;
  }
}
start();
