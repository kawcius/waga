import './style.css';

const DB_NAME='waga-kalendarz-db', STORE='measurements';
const app=document.querySelector('#app');
const monthNames=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const monthShort=['STY','LUT','MAR','KWI','MAJ','CZE','LIP','SIE','WRZ','PAŹ','LIS','GRU'];
const weekdays=['PN','WT','ŚR','CZ','PT','SB','ND'];
let db, entries=new Map(), shownMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1), selectedDate=dateKey(new Date());
function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
function mondayOf(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x;}
function fmt(v){return Number(v).toFixed(2).replace('.',',');}
function openDatabase(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'date'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function readAll(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function saveEntry(date,weight){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put({date,weight:Number(weight)});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
function deleteEntry(date){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(date);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
function weekValues(monday){return Array.from({length:7},(_,i)=>entries.get(dateKey(addDays(monday,i)))??null);}
function weekStats(monday){const vals=weekValues(monday).filter(v=>v!==null),prev=weekValues(addDays(monday,-7)).filter(v=>v!==null);const average=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,old=prev.length?prev.reduce((a,b)=>a+b,0)/prev.length:null;return{average,count:vals.length,delta:average!==null&&old!==null?average-old:null};}
function sparkline(values){
 const points=values.map((v,i)=>v===null?null:{v,i}).filter(Boolean),nums=points.map(p=>p.v);
 if(!nums.length)return '<div class="chart-empty">BRAK DANYCH</div>';
 const min=Math.min(...nums),max=Math.max(...nums),x=i=>8+i*15.7,y=v=>max===min?18:33-((v-min)/(max-min))*26;
 const coords=points.map(p=>`${x(p.i)},${y(p.v)}`).join(' ');
 return `<svg class="sparkline" viewBox="0 0 110 40" aria-label="Wykres tygodnia"><line x1="5" y1="36" x2="105" y2="36" class="chart-base"/>${points.length>1?`<polyline points="${coords}" class="chart-line"/>`:''}${points.map(p=>`<circle cx="${x(p.i)}" cy="${y(p.v)}" r="2.7"/>`).join('')}</svg>`;
}
function deltaLabel(v){if(v===null)return'—';const n=Math.abs(v)<.005?0:v;return `${n>0?'+':''}${fmt(n)} kg`;}
function render(){
 const y=shownMonth.getFullYear(),m=shownMonth.getMonth(),first=new Date(y,m,1),last=new Date(y,m+1,0),start=mondayOf(first),end=addDays(mondayOf(last),6),weeks=[];
 for(let d=new Date(start);d<=end;d=addDays(d,7))weeks.push(new Date(d));
 app.innerHTML=`
 <main class="shell">
  <header class="topbar"><div class="brand"><img class="brand-mark" src="/kawci-mark.svg" alt=""><span>KAWCI</span></div>
   <details class="menu"><summary aria-label="Menu"><i></i><i></i><i></i></summary><nav class="menu-pop">
    <button id="export-json">EKSPORT JSON</button><button id="export-csv">EKSPORT CSV</button><button id="import-button">IMPORT DANYCH</button><input id="import-file" type="file" accept=".json,.csv,application/json,text/csv" hidden>
   </nav></details>
  </header>
  <section class="month-hero" id="month-swipe" aria-label="Przesuń, aby zmienić miesiąc">
   <div class="month-word">${monthShort[m]}</div><div class="year-word">${y}</div>
   <div class="swipe-hint"><span></span> PRZESUŃ W LEWO LUB PRAWO <span></span></div>
  </section>
  <section class="calendar-panel">
   <div class="calendar-title"><span>${monthNames[m].toUpperCase()} / ${y}</span><button id="go-today">DZISIAJ ↗</button></div>
   <div class="calendar-head"><div class="day-heads">${weekdays.map(d=>`<span>${d}</span>`).join('')}</div><div class="stats-head">TREND<br>TYGODNIA</div></div>
   <div class="weeks">${weeks.map((monday,index)=>{const s=weekStats(monday),values=weekValues(monday);return `<div class="week-row"><div class="days">${Array.from({length:7},(_,i)=>{const date=addDays(monday,i),key=dateKey(date),value=entries.get(key),outside=date.getMonth()!==m,today=key===dateKey(new Date());return `<button class="day ${outside?'outside':''} ${today?'today':''} ${selectedDate===key?'selected':''} ${value!==undefined?'has-value':''}" data-date="${key}" aria-label="${key}${value!==undefined?', '+fmt(value)+' kg':''}"><span class="day-number">${date.getDate()}</span>${value!==undefined?`<span class="weight-value">${fmt(value)}<small>kg</small></span>`:'<span class="empty-mark"></span>'}</button>`;}).join('')}</div>
    <aside class="week-stat"><span class="week-label">ŚREDNIA TYG.</span><strong>${s.average===null?'—':`${fmt(s.average)}<small> kg</small>`}</strong><div class="trend-content"><div class="chart-area">${sparkline(values)}<div class="chart-days">${weekdays.map(d=>`<span>${d[0]}</span>`).join('')}</div></div><span class="week-delta ${s.delta===null?'flat':s.delta>0.005?'up':s.delta<-.005?'down':'flat'}">${deltaLabel(s.delta)}</span></div><span class="week-count">${s.count}/7 POMIARÓW</span></aside>
   </div>`;}).join('')}</div>
  </section>
  <section class="bottomline"><div><span class="eyebrow">WYBRANY DZIEŃ</span><strong id="selected-label">${selectedDate}</strong></div><button class="primary-button" id="edit-selected">${entries.has(selectedDate)?'EDYTUJ POMIAR':'DODAJ POMIAR'} <span>＋</span></button></section>
  <footer><span>KAWCI / WAGA</span><span>DANE TYLKO NA TYM URZĄDZENIU</span></footer>
 </main>
 <dialog id="entry-dialog"><form id="entry-form"><div class="dialog-top"><span class="eyebrow">POMIAR / KG</span><button type="button" class="close" id="close-dialog">×</button></div><h3 id="dialog-date"></h3><label for="weight-input">TWOJA WAGA</label><div class="input-wrap"><input id="weight-input" inputmode="decimal" autocomplete="off" placeholder="00,0"><span>KG</span></div><p class="hint">Możesz użyć kropki lub przecinka.</p><p class="error" id="form-error" aria-live="polite"></p><div class="dialog-actions"><button type="button" class="delete-button" id="delete-entry">USUŃ WPIS</button><button type="submit" class="primary-button">ZAPISZ POMIAR ↗</button></div></form></dialog>`;
 document.querySelectorAll('.day').forEach(b=>b.addEventListener('click',()=>{selectedDate=b.dataset.date;render();openEditor();}));
 document.querySelector('#edit-selected').addEventListener('click',openEditor);
 document.querySelector('#go-today').addEventListener('click',()=>{const n=new Date();shownMonth=new Date(n.getFullYear(),n.getMonth(),1);selectedDate=dateKey(n);render();});
 document.querySelector('#close-dialog').addEventListener('click',()=>document.querySelector('#entry-dialog').close());
 document.querySelector('#entry-form').addEventListener('submit',saveFromDialog);
 document.querySelector('#delete-entry').addEventListener('click',removeFromDialog);
 document.querySelector('#export-json').addEventListener('click',exportJSON);
 document.querySelector('#export-csv').addEventListener('click',exportCSV);
 document.querySelector('#import-button').addEventListener('click',()=>document.querySelector('#import-file').click());
 document.querySelector('#import-file').addEventListener('change',importFile);
 setupSwipe();
}
function setupSwipe(){const el=document.querySelector('#month-swipe');let sx=null,sy=null;el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;});el.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.25){shownMonth=new Date(shownMonth.getFullYear(),shownMonth.getMonth()+(dx<0?1:-1),1);render();}sx=null;sy=null;});el.addEventListener('pointercancel',()=>{sx=null;sy=null;});}
function openEditor(){const d=document.querySelector('#entry-dialog');document.querySelector('#dialog-date').textContent=selectedDate;document.querySelector('#weight-input').value=entries.has(selectedDate)?String(entries.get(selectedDate)).replace('.',','):'';document.querySelector('#form-error').textContent='';document.querySelector('#delete-entry').hidden=!entries.has(selectedDate);d.showModal();document.querySelector('#weight-input').focus();}
async function saveFromDialog(e){e.preventDefault();const raw=document.querySelector('#weight-input').value.trim().replace(',','.'),v=Number(raw);if(!raw||!Number.isFinite(v)||v<=0||v>1000||!/^\d{1,3}(\.\d{1,2})?$/.test(raw)){document.querySelector('#form-error').textContent='WPISZ POPRAWNĄ WARTOŚĆ, NP. 72,40.';return;}await saveEntry(selectedDate,v);entries.set(selectedDate,v);document.querySelector('#entry-dialog').close();render();}
async function removeFromDialog(){await deleteEntry(selectedDate);entries.delete(selectedDate);document.querySelector('#entry-dialog').close();render();}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function exportJSON(){const rows=[...entries].sort(([a],[b])=>a.localeCompare(b)).map(([date,weight])=>({date,weight}));download('kawci-pomiary.json',JSON.stringify({version:1,exportedAt:new Date().toISOString(),entries:rows},null,2),'application/json');}
function exportCSV(){const rows=[['date','weight_kg'],...[...entries].sort(([a],[b])=>a.localeCompare(b)).map(([date,weight])=>[date,weight.toFixed(2)])];download('kawci-pomiary.csv','\uFEFF'+rows.map(r=>r.join(';')).join('\n'),'text/csv;charset=utf-8');}
function parseCSV(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);return lines.slice(1).map(line=>{const p=line.split(';');return{date:p[0]?.trim().replace(/^"|"$/g,''),weight:Number(p[1]?.trim().replace(/^"|"$/g,'').replace(',','.'))};});}
async function importFile(e){const file=e.target.files?.[0];if(!file)return;try{const text=await file.text(),parsed=file.name.toLowerCase().endsWith('.csv')?parseCSV(text):JSON.parse(text),rows=Array.isArray(parsed)?parsed:parsed.entries;if(!Array.isArray(rows))throw new Error('Nieprawidłowy format pliku.');const valid=rows.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Number(r.weight))&&Number(r.weight)>0&&Number(r.weight)<=1000);if(!valid.length)throw new Error('Brak poprawnych pomiarów.');if(!confirm(`Zaimportować ${valid.length} pomiarów? Wpisy z tymi samymi datami zostaną zastąpione.`))return;for(const r of valid)await saveEntry(r.date,Number(r.weight));entries=new Map((await readAll()).map(r=>[r.date,Number(r.weight)]));render();alert(`Zaimportowano ${valid.length} pomiarów.`);}catch(err){alert(`Import nie powiódł się: ${err.message}`);}finally{e.target.value='';}}
async function start(){try{db=await openDatabase();entries=new Map((await readAll()).map(r=>[r.date,Number(r.weight)]));render();}catch(err){app.innerHTML=`<main class="fatal"><h1>KAWCI</h1><p>Nie udało się uruchomić lokalnej bazy danych.</p><code>${String(err)}</code></main>`;}}
start();
