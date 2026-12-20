import './style.css';

const DB='waga-kalendarz-db', STORE='measurements';
const app=document.querySelector('#app');
const months=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];
const shortMonths=['STY','LUT','MAR','KWI','MAJ','CZE','LIP','SIE','WRZ','PAŹ','LIS','GRU'];
const days=['PN','WT','ŚR','CZ','PT','SB','ND'];
let db, entries=new Map(), shown=new Date(new Date().getFullYear(),new Date().getMonth(),1), selected=key(new Date());
function key(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function plus(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function monday(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x}
function fmt(v){return Number(v).toFixed(2).replace('.',',')}
function weekValues(m){return Array.from({length:7},(_,i)=>entries.has(key(plus(m,i)))?entries.get(key(plus(m,i))):null)}
function stats(m){const a=weekValues(m).filter(v=>v!==null),b=weekValues(plus(m,-7)).filter(v=>v!==null);return {avg:a.length?a.reduce((x,y)=>x+y,0)/a.length:null,count:a.length,delta:a.length&&b.length?a.reduce((x,y)=>x+y,0)/a.length-b.reduce((x,y)=>x+y,0)/b.length:null}}
function delta(v){if(v===null)return '—';const n=Math.abs(v)<.005?0:v;return (n>0?'+':'')+fmt(n)+' kg'}
function spark(values){const valid=values.map((v,i)=>v===null?null:{v,i}).filter(Boolean);if(!valid.length)return '<div class="chart-empty">BRAK DANYCH</div>';const lo=Math.min(...valid.map(x=>x.v)),hi=Math.max(...valid.map(x=>x.v));const y=v=>hi===lo?19:34-(v-lo)/(hi-lo)*27,x=i=>6+i*16.2;return '<svg class="spark" viewBox="0 0 110 40" aria-label="Wykres tygodnia"><line x1="4" y1="36" x2="106" y2="36" class="base"/>'+(valid.length>1?'<polyline class="trend-line" points="'+valid.map(p=>x(p.i)+','+y(p.v)).join(' ')+'"/>':'')+valid.map(p=>'<circle cx="'+x(p.i)+'" cy="'+y(p.v)+'" r="'+(p.i===6?3.5:3)+'" class="dot"/>').join('')+'</svg>'}
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'date'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function all(){return new Promise((ok,no)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function write(row){return new Promise((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(row);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
function erase(k){return new Promise((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).delete(k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
function render(){
 const y=shown.getFullYear(),m=shown.getMonth(),first=new Date(y,m,1),last=new Date(y,m+1,0),start=monday(first),end=plus(monday(last),6),weeks=[];
 for(let d=new Date(start);d<=end;d=plus(d,7))weeks.push(new Date(d));
 app.innerHTML=\`
 <main class="shell">
  <header class="topbar"><div class="brand"><img src="/kawci-mark.svg" alt="" class="logo"><span>KAWCI</span></div>
   <details class="menu"><summary aria-label="Menu"><i></i><i></i><i></i></summary><nav class="menu-pop">
    <button id="json-out">EKSPORT JSON</button><button id="csv-out">EKSPORT CSV</button><button id="import-open">IMPORT DANYCH</button><input id="import-file" type="file" accept=".json,.csv,application/json,text/csv" hidden>
   </nav></details>
  </header>
  <section class="month-hero" id="swipe-zone" aria-label="Przesuń nagłówek miesiąca w lewo lub w prawo">
   <div class="month-word">\${shortMonths[m]}</div><div class="year-word">\${y}</div>
   <div class="swipe-note"><span></span> PRZESUŃ, ABY ZMIENIĆ MIESIĄC <span></span></div>
  </section>
  <section class="calendar">
   <div class="calendar-title"><span>\${months[m].toUpperCase()} / \${y}</span><button id="today">DZIŚ ↗</button></div>
   <div class="calendar-head"><div class="weekday-heads">\${days.map(d=>'<span>'+d+'</span>').join('')}</div><div class="trend-heading">ŚREDNIA<br>TYGODNIOWA</div></div>
   <div class="weeks">\${weeks.map((mon,wi)=>{const s=stats(mon),vals=weekValues(mon);return \`<div class="week-row"><div class="days">\${Array.from({length:7},(_,i)=>{const d=plus(mon,i),k=key(d),v=entries.get(k),has=entries.has(k),outside=d.getMonth()!==m;return \`<button class="day \${outside?'outside':''} \${k===key(new Date())?'today':''} \${selected===k?'selected':''} \${has?'has-value':''}" data-date="\${k}"><span class="date-num">\${d.getDate()}</span>\${has?'<strong>'+fmt(v)+'</strong><small>kg</small>':'<span class="empty"></span>'}</button>\`}).join('')}</div>
    <aside class="week-stat"><div class="avg-label">ŚREDNIA TYG.</div><strong class="avg-value">\${s.avg===null?'—':fmt(s.avg)+'<small> kg</small>'}</strong><div class="trend-area"><div class="chart-box">\${spark(vals)}<div class="chart-days">\${days.map(d=>'<span>'+d+'</span>').join('')}</div></div><b class="week-delta \${s.delta===null?'neutral':s.delta>.005?'up':s.delta<-.005?'down':'neutral'}">\${delta(s.delta)}</b></div></aside>
   </div>\`}).join('')}</div>
  </section>
  <section class="selected-bar"><div><span class="eyebrow">WYBRANY DZIEŃ</span><strong>\${selected}</strong></div><button id="edit-selected">\${entries.has(selected)?'EDYTUJ POMIAR':'DODAJ POMIAR'} <span>＋</span></button></section>
  <footer><span>KAWCI / WAGA</span><span>DANE TYLKO NA TYM URZĄDZENIU</span></footer>
 </main>
 <dialog id="editor"><form id="entry-form"><div class="dialog-top"><span class="eyebrow">POMIAR / KG</span><button type="button" id="close" aria-label="Zamknij">×</button></div><h2>\${selected}</h2><label for="weight">TWOJA WAGA</label><div class="input-line"><input id="weight" inputmode="decimal" placeholder="00,00" autocomplete="off"><span>KG</span></div><p class="hint">Wpisz wartość z kropką lub przecinkiem.</p><p id="error" class="error" aria-live="polite"></p><div class="dialog-actions"><button type="button" id="delete" class="delete">USUŃ WPIS</button><button type="submit" class="save">ZAPISZ POMIAR ↗</button></div></form></dialog>\`;
 document.querySelectorAll('.day').forEach(b=>b.onclick=()=>{selected=b.dataset.date;render();editorOpen()});
 document.querySelector('#edit-selected').onclick=editorOpen;
 document.querySelector('#close').onclick=()=>document.querySelector('#editor').close();
 document.querySelector('#entry-form').onsubmit=saveFromEditor;
 document.querySelector('#delete').onclick=deleteFromEditor;
 document.querySelector('#today').onclick=()=>{const n=new Date();shown=new Date(n.getFullYear(),n.getMonth(),1);selected=key(n);render()};
 document.querySelector('#json-out').onclick=exportJSON;document.querySelector('#csv-out').onclick=exportCSV;
 document.querySelector('#import-open').onclick=()=>document.querySelector('#import-file').click();
 document.querySelector('#import-file').onchange=importFile;
 const zone=document.querySelector('#swipe-zone');let sx=null,sy=null;
 zone.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});
 zone.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.25){shown=new Date(y,m+(dx<0?1:-1),1);render()}sx=sy=null});
 zone.addEventListener('pointercancel',()=>{sx=sy=null});
}
function editorOpen(){const d=document.querySelector('#editor');document.querySelector('#weight').value=entries.has(selected)?String(entries.get(selected)).replace('.',','):'';document.querySelector('#error').textContent='';document.querySelector('#delete').hidden=!entries.has(selected);d.showModal();document.querySelector('#weight').focus()}
async function saveFromEditor(e){e.preventDefault();const raw=document.querySelector('#weight').value.trim().replace(',','.');const v=Number(raw);if(!raw||!Number.isFinite(v)||v<=0||v>1000||!/^\\d{1,3}(\\.\\d{1,2})?$/.test(raw)){document.querySelector('#error').textContent='WPISZ POPRAWNĄ WARTOŚĆ, NP. 72,40.';return}await write({date:selected,weight:v});entries.set(selected,v);document.querySelector('#editor').close();render()}
async function deleteFromEditor(){await erase(selected);entries.delete(selected);document.querySelector('#editor').close();render()}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
function exportJSON(){download('kawci-pomiary.json',JSON.stringify({version:1,entries:[...entries].sort(([a],[b])=>a.localeCompare(b)).map(([date,weight])=>({date,weight}))},null,2),'application/json')}
function exportCSV(){const rows=[['date','weight_kg'],...[...entries].sort(([a],[b])=>a.localeCompare(b)).map(([d,w])=>[d,w.toFixed(2)])];download('kawci-pomiary.csv','\\uFEFF'+rows.map(r=>r.join(';')).join('\\n'),'text/csv;charset=utf-8')}
function parseCSV(t){const lines=t.replace(/^\\uFEFF/,'').split(/\\r?\\n/).filter(Boolean);return lines.slice(1).map(l=>{const p=l.split(';');return {date:p[0]?.trim().replace(/^"|"$/g,''),weight:Number(p[1]?.trim().replace(/^"|"$/g,'').replace(',','.'))}})}
async function importFile(e){const f=e.target.files?.[0];if(!f)return;try{const t=await f.text(),parsed=f.name.toLowerCase().endsWith('.csv')?parseCSV(t):JSON.parse(t),rows=Array.isArray(parsed)?parsed:parsed.entries;if(!Array.isArray(rows))throw Error('Nieprawidłowy format pliku.');const valid=rows.filter(r=>/^\\d{4}-\\d{2}-\\d{2}$/.test(r.date)&&Number.isFinite(Number(r.weight))&&Number(r.weight)>0&&Number(r.weight)<=1000);if(!valid.length)throw Error('Brak poprawnych pomiarów.');if(!confirm('Zaimportować '+valid.length+' pomiarów? Istniejące wpisy o tych samych datach zostaną zastąpione.'))return;for(const r of valid)await write({date:r.date,weight:Number(r.weight)});entries=new Map((await all()).map(r=>[r.date,Number(r.weight)]));render();alert('Zaimportowano '+valid.length+' pomiarów.')}catch(err){alert('Import nie powiódł się: '+err.message)}finally{e.target.value=''}}
async function start(){try{db=await openDB();entries=new Map((await all()).map(r=>[r.date,Number(r.weight)]));render()}catch(e){app.innerHTML='<main class="fatal"><h1>KAWCI</h1><p>Nie udało się otworzyć lokalnej bazy pomiarów.</p></main>'}}
start();