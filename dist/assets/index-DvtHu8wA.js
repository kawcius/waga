(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))a(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const r of s.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&a(r)}).observe(document,{childList:!0,subtree:!0});function t(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function a(o){if(o.ep)return;o.ep=!0;const s=t(o);fetch(o.href,s)}})();const z="waga-kalendarz-db",m="measurements",E=document.querySelector("#app");let h,c=new Map,u=new Date;u=new Date(u.getFullYear(),u.getMonth(),1);let l=y(new Date);const F=["styczeń","luty","marzec","kwiecień","maj","czerwiec","lipiec","sierpień","wrzesień","październik","listopad","grudzień"],M=["PN","WT","ŚR","CZ","PT","SB","ND"];function y(n){const e=n.getFullYear(),t=String(n.getMonth()+1).padStart(2,"0"),a=String(n.getDate()).padStart(2,"0");return`${e}-${t}-${a}`}function v(n){const e=new Date(n.getFullYear(),n.getMonth(),n.getDate()),t=(e.getDay()+6)%7;return e.setDate(e.getDate()-t),e}function f(n,e){const t=new Date(n);return t.setDate(t.getDate()+e),t}function S(n){return Number(n).toFixed(2).replace(".",",")}function I(){return new Promise((n,e)=>{const t=indexedDB.open(z,1);t.onupgradeneeded=()=>{const a=t.result;a.objectStoreNames.contains(m)||a.createObjectStore(m,{keyPath:"date"})},t.onsuccess=()=>n(t.result),t.onerror=()=>e(t.error)})}function k(){return new Promise((n,e)=>{const a=h.transaction(m,"readonly").objectStore(m).getAll();a.onsuccess=()=>n(a.result),a.onerror=()=>e(a.error)})}function N(n,e){return new Promise((t,a)=>{const o=h.transaction(m,"readwrite");o.objectStore(m).put({date:n,weight:Number(e)}),o.oncomplete=t,o.onerror=()=>a(o.error)})}function R(n){return new Promise((e,t)=>{const a=h.transaction(m,"readwrite");a.objectStore(m).delete(n),a.oncomplete=e,a.onerror=()=>t(a.error)})}function $(n){c=new Map(n.map(e=>[e.date,Number(e.weight)]))}function W(n){const e=[];for(let r=0;r<7;r++){const i=y(f(n,r));c.has(i)&&e.push(c.get(i))}const t=e.length?e.reduce((r,i)=>r+i,0)/e.length:null,a=f(n,-7),o=[];for(let r=0;r<7;r++){const i=y(f(a,r));c.has(i)&&o.push(c.get(i))}const s=o.length?o.reduce((r,i)=>r+i,0)/o.length:null;return{average:t,count:e.length,delta:t!==null&&s!==null?t-s:null}}function p(){const n=u.getFullYear(),e=u.getMonth(),t=new Date(n,e,1),a=v(t),o=new Date(n,e+1,0),s=f(v(o),6),r=[];for(let i=new Date(a);i<=s;i=f(i,7))r.push(new Date(i));E.innerHTML=`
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
          <h2>${F[e]} <span>${n}</span></h2>
          <button class="arrow" id="next-month" aria-label="Następny miesiąc">→</button>
          <button class="today-button" id="go-today">DZISIAJ</button>
        </div>
        <div class="calendar-head">
          <div class="day-heads">${M.map(i=>`<span>${i}</span>`).join("")}</div>
          <div class="stats-head">ŚREDNIA<br>TYGODNIOWA</div>
        </div>
        <div class="weeks">
          ${r.map((i,x)=>{const d=W(i),O=d.delta===null?"—":`${d.delta>0?"+":""}${d.delta.toFixed(2).replace(".",",")} kg`,j=d.delta===null?"":d.delta>0?"up":d.delta<0?"down":"flat";return`<div class="week-row">
              <div class="days">
                ${Array.from({length:7},(U,q)=>{const b=f(i,q),g=y(b),L=b.getMonth()===e,w=c.has(g)?S(c.get(g)):"",P=g===y(new Date);return`<button class="day ${L?"":"outside"} ${P?"today":""} ${l===g?"selected":""} ${w?"has-value":""}" data-date="${g}" aria-label="${g}${w?`, ${w} kg`:""}">
                    <span class="day-number">${b.getDate()}</span>
                    ${w?`<strong>${w}</strong><small>kg</small>`:'<span class="empty-mark">+</span>'}
                  </button>`}).join("")}
              </div>
              <aside class="week-stat">
                <span class="week-label">TYDZ. ${String(x+1).padStart(2,"0")}</span>
                <strong>${d.average===null?"—":`${S(d.average)} <small>kg</small>`}</strong>
                <span class="week-delta ${j}">${O}</span>
                <span class="week-count">${d.count}/7 POMIARÓW</span>
              </aside>
            </div>`}).join("")}
        </div>
      </section>

      <section class="bottomline">
        <div><span class="eyebrow">WYBRANY DZIEŃ</span><strong id="selected-label">${l}</strong></div>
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
  `,document.querySelector("#prev-month").addEventListener("click",()=>{u=new Date(n,e-1,1),p()}),document.querySelector("#next-month").addEventListener("click",()=>{u=new Date(n,e+1,1),p()}),document.querySelector("#go-today").addEventListener("click",()=>{const i=new Date;u=new Date(i.getFullYear(),i.getMonth(),1),l=y(i),p()}),document.querySelectorAll(".day").forEach(i=>i.addEventListener("click",()=>{l=i.dataset.date,p(),D()})),document.querySelector("#edit-selected").addEventListener("click",D),document.querySelector("#export-json").addEventListener("click",Y),document.querySelector("#export-csv").addEventListener("click",K),document.querySelector("#import-button").addEventListener("click",()=>document.querySelector("#import-file").click()),document.querySelector("#import-file").addEventListener("change",B),document.querySelector("#entry-form").addEventListener("submit",C),document.querySelector("#delete-entry").addEventListener("click",T)}function D(){const n=document.querySelector("#entry-dialog");document.querySelector("#dialog-date").textContent=l,document.querySelector("#weight-input").value=c.has(l)?String(c.get(l)).replace(".",","):"",document.querySelector("#form-error").textContent="",document.querySelector("#delete-entry").style.visibility=c.has(l)?"visible":"hidden",n.showModal(),document.querySelector("#weight-input").focus()}async function C(n){n.preventDefault();const e=document.querySelector("#weight-input").value.trim().replace(",","."),t=Number(e);if(!e||!Number.isFinite(t)||t<=0||t>1e3||!/^\d{1,3}(\.\d{1,2})?$/.test(e)){document.querySelector("#form-error").textContent="Podaj poprawną wagę (np. 72,40).";return}await N(l,t),c.set(l,t),document.querySelector("#entry-dialog").close(),p()}async function T(){await R(l),c.delete(l),document.querySelector("#entry-dialog").close(),p()}function A(n,e,t){const a=new Blob([e],{type:t}),o=URL.createObjectURL(a),s=document.createElement("a");s.href=o,s.download=n,s.click(),URL.revokeObjectURL(o)}function Y(){const n=[...c].sort(([e],[t])=>e.localeCompare(t)).map(([e,t])=>({date:e,weight:t}));A("waga-pomiary.json",JSON.stringify({version:1,exportedAt:new Date().toISOString(),entries:n},null,2),"application/json")}function Z(n){const e=String(n);return/[;"\n]/.test(e)?`"${e.replaceAll('"','""')}"`:e}function K(){const n=[["date","weight_kg"],...[...c].sort(([e],[t])=>e.localeCompare(t)).map(([e,t])=>[e,t.toFixed(2)])];A("waga-pomiary.csv","\uFEFF"+n.map(e=>e.map(Z).join(";")).join(`
`),"text/csv;charset=utf-8")}function G(n){const e=n.replace(/^\uFEFF/,"").split(/\r?\n/).filter(t=>t.trim());if(!e.length)throw new Error("Plik CSV jest pusty.");return e.slice(1).map(t=>{var s,r;const a=t.includes(";")?";":",",o=t.split(a);return{date:(s=o[0])==null?void 0:s.trim().replace(/^"|"$/g,""),weight:Number((r=o[1])==null?void 0:r.trim().replace(/^"|"$/g,"").replace(",","."))}})}async function B(n){var t;const e=(t=n.target.files)==null?void 0:t[0];if(e)try{const a=await e.text();let o;if(e.name.toLowerCase().endsWith(".csv"))o=G(a);else{const r=JSON.parse(a);o=Array.isArray(r)?r:r.entries}if(!Array.isArray(o))throw new Error("Nieprawidłowy format pliku.");const s=o.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(Number(r.weight))&&Number(r.weight)>0&&Number(r.weight)<=1e3);if(!s.length)throw new Error("Nie znaleziono poprawnych pomiarów.");if(!confirm(`Zaimportować ${s.length} pomiarów? Istniejące wpisy o tych samych datach zostaną zastąpione.`))return;for(const r of s)await N(r.date,Number(r.weight));$(await k()),p(),alert(`Zaimportowano ${s.length} pomiarów.`)}catch(a){alert(`Nie udało się zaimportować pliku: ${a.message}`)}finally{n.target.value=""}}async function J(){try{h=await I(),$(await k()),p()}catch(n){E.innerHTML=`<main class="fatal"><h1>BŁĄD BAZY DANYCH</h1><p>Nie można uruchomić lokalnego zapisu w tej przeglądarce.</p><code>${String(n)}</code></main>`}}J();
