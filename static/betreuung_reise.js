// Betreuung: Customer Journey (Buchungen und Nachweise, Termine, Anwesenheit, Zertifikate, Erinnerungen, Feedback, Löschanträge)
(()=>{
const E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const K=()=>sessionStorage.getItem('r5k')||'';
const AG=u=>fetch(u,{headers:{'X-Admin':K()}}).then(async r=>{const d=await r.json().catch(()=>({}));d._status=r.status;return d});
const AP=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json','X-Admin':K()},body:JSON.stringify(b||{})}).then(async r=>{const d=await r.json().catch(()=>({}));d._status=r.status;return d});
const zeit=s=>s?String(s).replace('T',' ').slice(0,16):'–';
const css=document.createElement('link'); css.rel='stylesheet'; css.href='/static/reise.css'; document.head.append(css);
const sek=E('section','karte'); sek.id='reise-betreuung'; sek.hidden=true;
sek.innerHTML='<div class="kicker">Kursdurchgang KG-Gerät</div><h2 style="font-size:1.4rem">Customer Journey</h2><p class="leise klein">Von der Buchung bis zum Zertifikat. Prototyp: Termine sind Beispieltermine, Zahlungen simuliert.</p>';
const tabs=E('div','reise-tabs'); tabs.setAttribute('role','tablist'); const inhalt=E('div'); sek.append(tabs,inhalt);
const main=document.querySelector('main'); main.insertBefore(sek, document.querySelector('#vp'));
const REITER=[['buchungen','Buchungen & Nachweise',buchungen],['termine','Termine & Uhr',termineTab],['anwesenheit','Anwesenheit',anwesenheit],['zertifikate','Zertifikate',zertifikate],
  ['erinnerungen','Erinnerungen',erinnerungen],['feedback','Feedback',feedback],['loeschen','Löschanträge',loeschen]];
let aktiv='buchungen';
REITER.forEach(([id,t])=>{ const b=E('button',null,t); b.type='button'; b.setAttribute('role','tab'); b.dataset.id=id; b.onclick=()=>{ aktiv=id; zeichne() }; tabs.append(b) });
function zeichne(){ tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.id===aktiv))); inhalt.innerHTML='<p class="leise">Lädt …</p>'; REITER.find(r=>r[0]===aktiv)[2]() }
const tabelle=(kopf)=>{ const w=E('div','reise-scroll'); const t=E('table','reise-tabelle'); const h=E('tr'); kopf.forEach(k=>h.append(E('th',null,k))); const th=E('thead'); th.append(h); const tb=E('tbody'); t.append(th,tb); w.append(t); return [w,tb] };
const zelle=(tr,x)=>{ const td=E('td'); if(x instanceof Node) td.append(x); else td.textContent=x??''; tr.append(td); return td };
const knopf=(t,f,zweit)=>{ const b=E('button',zweit===false?'knopf':'knopf zweit',t); b.type='button'; b.style.cssText='min-height:32px;padding:4px 12px;font-size:.85rem;margin:2px 4px 2px 0'; b.onclick=f; return b };
const meldung=E('p','reise-fehler'); meldung.setAttribute('role','status');
async function csvLaden(url,name){ const r=await fetch(url,{headers:{'X-Admin':K()}}); const b=await r.blob(); const u=URL.createObjectURL(b); const a=E('a'); a.href=u; a.download=name; document.body.append(a); a.click(); a.remove() }

async function buchungen(){ const D=await AG('/api/betreuung/reise/buchungen'); inhalt.innerHTML='';
  const [w,tb]=tabelle(['#','Person','Durchgang','Status','Nachweis','Aktion']);
  if(!D.buchungen.length) inhalt.append(E('p','leise','Noch keine Buchungen.'));
  D.buchungen.forEach(b=>{ const tr=E('tr'); zelle(tr,String(b.id)); const p=E('div'); p.append(E('div',null,b.name), E('div','leise klein',b.email), E('div','leise klein',[b.angaben.beruf, b.angaben.geburtsdatum&&('geb. '+b.angaben.geburtsdatum.split('-').reverse().join('.')), b.angaben.taetigkeit==='angestellt'?'bei '+b.angaben.arbeitgeber:'selbstständig'].filter(Boolean).join(' · ')),
      E('div','leise klein','Rechnung an: '+(b.angaben.rechnung_an==='arbeitgeber'?(b.angaben.rechnung_firma||b.angaben.arbeitgeber)+', ':'')+b.angaben.strasse+', '+b.angaben.plz+' '+b.angaben.ort)); zelle(tr,p);
    zelle(tr,b.durchgang_titel||b.durchgang);
    const st=E('div'); st.append(E('span','reise-pille '+({freigeschaltet:'gut',nachweis_offen:'warn',gebucht:'rot'}[b.status]||''),D.status_namen[b.status]||b.status));
    st.append(E('div','leise klein','gebucht '+zeit(b.angelegt)), E('div','leise klein',b.verifiziert?'E-Mail bestätigt':'E-Mail noch nicht bestätigt')); if(b.notiz) st.append(E('div','leise klein','Vermerk: '+b.notiz)); if(b.geprueft_am) st.append(E('div','leise klein','geprüft '+zeit(b.geprueft_am))); zelle(tr,st);
    const nw=E('div'); const ni=b.nachweis_info;
    if(ni&&!ni.geloescht){ nw.append(E('div','klein',ni.name+' · '+Math.round(ni.groesse/1024)+' KB'), knopf('Ansehen',async()=>{ const r=await fetch('/api/betreuung/reise/nachweis/'+b.id,{headers:{'X-Admin':K()}}); const bl=await r.blob(); open(URL.createObjectURL(bl),'_blank') })) }
    else nw.append(E('span','leise klein',ni&&ni.geloescht?'Datei gelöscht (Löschfrist)':'kein Nachweis')); zelle(tr,nw);
    const ak=E('div'); const notiz=E('input','feld'); notiz.placeholder='Vermerk / Grund'; notiz.style.cssText='padding:6px 10px;font-size:.85rem;margin-bottom:4px';
    if(b.status==='nachweis_offen'){ ak.append(knopf('Nachweis ok · freischalten',async()=>{ const r=await AP('/api/betreuung/reise/buchung',{id:b.id,aktion:'freischalten',notiz:notiz.value}); if(!r.ok) alert(r.fehler); buchungen() },false), knopf('Nachweis ablehnen',async()=>{ const r=await AP('/api/betreuung/reise/buchung',{id:b.id,aktion:'ablehnen',notiz:notiz.value}); if(!r.ok) alert(r.fehler); buchungen() })) }
    if(b.status==='gebucht') ak.append(knopf('Ohne Datei freischalten',async()=>{ const r=await AP('/api/betreuung/reise/buchung',{id:b.id,aktion:'freischalten',ohne_datei:true,notiz:notiz.value}); if(!r.ok) alert(r.fehler); buchungen() }));
    if(b.status!=='storniert') ak.append(knopf('Stornieren',async()=>{ if(!confirm('Buchung #'+b.id+' stornieren? Die Einschreibung wird entfernt.')) return; await AP('/api/betreuung/reise/buchung',{id:b.id,aktion:'stornieren',notiz:notiz.value}); buchungen() }));
    const re=E('a','klein','Rechnungsvorschau'); re.href='/rechnung?b='+b.id+'&t='+b.zugang; re.target='_blank'; if(b.status!=='storniert'&&b.status!=='freigeschaltet') ak.prepend(notiz); ak.append(E('br'),re); zelle(tr,ak); tb.append(tr) });
  inhalt.append(w);
  if(D.interessiert.length){ inhalt.append(E('h3',null,'Interesse vorgemerkt (ohne Buchung)')); const [w2,tb2]=tabelle(['Person','E-Mail','seit']); D.interessiert.forEach(i=>{ const tr=E('tr'); zelle(tr,i.name); zelle(tr,i.email); zelle(tr,zeit(i.zeit)); tb2.append(tr) }); inhalt.append(w2) } }

async function termineTab(){ const D=await AG('/api/betreuung/reise/termine'); inhalt.innerHTML='';
  const u=E('div','karte'); u.style.marginBottom='14px'; u.append(E('div','kicker','Prototyp-Uhr'), E('p','leise klein','Lässt die Plattform so tun, als wäre es ein anderer Zeitpunkt: Countdown, Einchecken, Tagescodes, Fristen und Erinnerungen. Echte Zeit: '+zeit(D.echt)+' · Plattform-Zeit: '+zeit(D.jetzt)));
  const ein=E('input','feld'); ein.type='datetime-local'; ein.value=D.jetzt.slice(0,16); ein.style.cssText='width:auto;display:inline-block;margin-right:6px';
  u.append(ein, knopf('Uhr stellen',async()=>{ const r=await AP('/api/betreuung/reise/uhr',{zeit:ein.value}); if(!r.ok) alert(r.fehler); termineTab() },false), knopf('Echte Zeit',async()=>{ await AP('/api/betreuung/reise/uhr',{zuruecksetzen:true}); termineTab() }));
  inhalt.append(u, E('p','reise-entwurf',D.hinweis||''));
  D.durchgaenge.forEach(d=>{ const s=E('div'); s.style.marginTop='16px'; s.append(E('h3',null,d.titel+' · '+d.belegt+' von '+d.plaetze+' Plätzen belegt'+(d.beispiel?' · Beispiel':'')));
    const [w,tb]=tabelle(['Termin','Beginn','Ende','Beitritt / Ort','Tagescode','']);
    d.termine.forEach(t=>{ const tr=E('tr'); zelle(tr,t.titel+' ('+t.ue+' UE)'); const b=E('input','feld'); b.type='datetime-local'; b.value=t.beginn.slice(0,16); const e=E('input','feld'); e.type='datetime-local'; e.value=t.ende.slice(0,16);
      [b,e].forEach(x=>x.style.cssText='padding:5px 8px;font-size:.85rem'); zelle(tr,b); zelle(tr,e);
      const bt=E('input','feld'); bt.style.cssText='padding:5px 8px;font-size:.85rem'; if(t.art==='live'){ bt.value=t.beitritt||''; zelle(tr,bt) } else zelle(tr,t.ort);
      const c=E('div'); if(t.art==='praesenz'){ if(t.tagescode) c.append(E('b','reise-code',t.tagescode)); } zelle(tr,c);
      zelle(tr,knopf('Speichern',async()=>{ const r=await AP('/api/betreuung/reise/termin',{id:t.id,beginn:b.value,ende:e.value,beitritt:t.art==='live'?bt.value:undefined}); if(!r.ok) alert(r.fehler); else termineTab() })); tb.append(tr) });
    s.append(w); inhalt.append(s) });
  inhalt.append(E('br'), knopf('Beispieltermine aus termine.json neu laden',async()=>{ if(!confirm('Alle Termindaten auf daten/termine.json zurücksetzen? Buchungen und Anwesenheit bleiben.')) return; await AP('/api/betreuung/reise/termine-zuruecksetzen'); termineTab() })) }

async function anwesenheit(){ const D=await AG('/api/betreuung/reise/termine'); inhalt.innerHTML='';
  const sel=E('select','feld'); sel.style.cssText='width:auto;display:inline-block;margin-bottom:12px'; D.durchgaenge.forEach(d=>d.termine.forEach(t=>{ const o=E('option',null,d.titel+' · '+t.titel+' · '+t.datum_text); o.value=t.id; sel.append(o) }));
  const ziel=E('div'); inhalt.append(E('label','leise klein','Termin '),sel,ziel);
  const merk=sessionStorage.getItem('r5termin'); if(merk&&[...sel.options].some(o=>o.value===merk)) sel.value=merk;
  const laden=async()=>{ sessionStorage.setItem('r5termin',sel.value); const A=await AG('/api/betreuung/reise/anwesenheit/'+sel.value), t=A.termin; ziel.innerHTML='';
    ziel.append(E('p','leise klein',t.datum_text+', '+t.zeit_text+' · '+t.dauer_min+' Minuten · '+(t.art==='live'?'Live-Online: erfüllt ab Soll-Minuten (Dauer minus Toleranz) oder per namentlicher Bestätigung':'Präsenz: Tagescode oder Bestätigung durch die Fachlehrkraft')));
    if(t.art==='praesenz'){ const c=E('div','karte'); c.style.cssText='display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin-bottom:12px';
      const tc=D.durchgaenge.flatMap(d=>d.termine).find(x=>x.id===t.id); const txt=E('div'); txt.append(E('div','kicker','Tagescode'));
      if(tc.tagescode){ txt.append(E('div','reise-code',tc.tagescode), E('div','leise klein','erzeugt '+zeit(tc.code_erzeugt)+' · gilt nur am '+t.datum_text+' von 1 h vor Beginn bis Ende')); const q=E('div','reise-qr'); const img=E('img'); img.alt='QR-Code für den Tagescode'; q.append(img);
        fetch('/api/betreuung/reise/qr/'+t.id+'.svg',{headers:{'X-Admin':K()}}).then(r=>r.blob()).then(b=>img.src=URL.createObjectURL(b)); c.append(q) }
      else txt.append(E('p','leise','Noch kein Code erzeugt.'));
      txt.append(knopf(tc.tagescode?'Neuen Code erzeugen':'Tagescode erzeugen',async()=>{ await AP('/api/betreuung/reise/termin',{id:t.id,aktion:'code'}); anwesenheit() },false)); c.prepend(txt); ziel.append(c) }
    const [w,tb]=tabelle(t.art==='live'?['Person','Ein / Aus','Minuten','Status','Bestätigung']:['Person','Code eingegeben','Status','Bestätigung']);
    if(!A.zeilen.length) ziel.append(E('p','leise','Keine freigeschalteten Teilnehmenden in diesem Durchgang.'));
    A.zeilen.forEach(z=>{ const tr=E('tr'); const p=E('div'); p.append(E('div',null,z.name),E('div','leise klein',z.email)); zelle(tr,p);
      if(t.art==='live'){ zelle(tr,z.ein?zeit(z.ein)+' – '+zeit(z.aus).slice(11)+' ('+z.sitzungen+' Sitzung'+(z.sitzungen>1?'en':'')+')':'–'); const m=E('div'); m.append(E('b',null,z.minuten+' / '+z.soll)); zelle(tr,m) }
      else zelle(tr,z.zeit?zeit(z.zeit):'–');
      zelle(tr,E('span','reise-pille '+(z.erfuellt?'gut':'rot'),z.erfuellt?'erfüllt':'offen'));
      const g=E('div'); if(z.manuell){ g.append(E('div','klein','bestätigt: '+z.manuell.grund), knopf('Bestätigung zurücknehmen',async()=>{ await AP('/api/betreuung/reise/manuell',{person:z.person,termin:t.id,aus:true}); laden() })) }
      else { const i=E('input','feld'); i.placeholder='Grund, z. B. namentlicher Aufruf 3/3 bestätigt'; i.style.cssText='padding:5px 8px;font-size:.85rem'; g.append(i, knopf('Anwesenheit bestätigen',async()=>{ const r=await AP('/api/betreuung/reise/manuell',{person:z.person,termin:t.id,grund:i.value}); if(!r.ok) alert(r.fehler); laden() })) }
      zelle(tr,g); tb.append(tr) });
    ziel.append(w, knopf('Protokoll als CSV',()=>csvLaden('/api/betreuung/reise/anwesenheit/'+t.id+'.csv','anwesenheit-'+t.id+'.csv'),false));
    if(t.art==='live'){ ziel.append(E('h3',null,'Fragen-Board')); if(!A.fragen.length) ziel.append(E('p','leise klein','Keine Fragen.'));
      A.fragen.forEach(f=>{ const d=E('div','reise-tk'); d.append(E('div',null,f.text), E('div','leise klein',f.name+' · '+zeit(f.zeit)+' · +'+f.stimmen+(f.beantwortet?' · beantwortet':''))); d.append(knopf(f.beantwortet?'wieder offen':'als beantwortet markieren',async()=>{ await AP('/api/betreuung/reise/frage',{id:f.id,offen:!!f.beantwortet}); laden() })); ziel.append(d) }) } };
  sel.onchange=laden; laden() }

async function zertifikate(){ const Z=await AG('/api/betreuung/reise/zertifikate'); inhalt.innerHTML='';
  inhalt.append(E('p','leise klein','Ausstellen ist erst möglich, wenn Lerneinheiten, alle Live-Abende, alle Präsenztage und die Angaben für das Zertifikat vollständig sind.'));
  const [w,tb]=tabelle(['Person','UE','Lerneinheiten','Was fehlt','Zertifikat']); if(!Z.length) inhalt.append(E('p','leise','Keine freigeschalteten Teilnehmenden.'));
  Z.forEach(z=>{ const tr=E('tr'); const p=E('div'); p.append(E('div',null,z.name),E('div','leise klein',z.email+' · '+z.durchgang)); zelle(tr,p); zelle(tr,z.ue+' / '+z.ue_gesamt); zelle(tr,z.lerneinheiten.fertig+' / '+z.lerneinheiten.gesamt);
    const f=E('ul','klein'); f.style.cssText='margin:0;padding-left:16px'; z.fehlt.forEach(x=>f.append(E('li',null,x))); if(!z.fehlt.length) f.append(E('li','reise-ok','nichts')); zelle(tr,f);
    const a=E('div'); if(z.zertifikat){ const l=E('a',null,z.zertifikat); l.href='/zertifikat?nr='+z.zertifikat; l.target='_blank'; a.append(l) }
    else { const b=knopf('Zertifikat ausstellen',async()=>{ const r=await AP('/api/betreuung/reise/zertifikat',{person:z.person}); if(!r.ok) alert(r.fehler+':\n– '+(r.fehlt||[]).join('\n– ')); zertifikate() },false); b.disabled=!z.vollstaendig; a.append(b) }
    zelle(tr,a); tb.append(tr) }); inhalt.append(w) }

async function erinnerungen(){ const D=await AG('/api/betreuung/reise/erinnerungen'); inhalt.innerHTML='';
  inhalt.append(E('p','leise klein','Prüft alle freigeschalteten Buchungen zum Zeitpunkt '+zeit(D.jetzt)+' (Prototyp-Uhr): Willkommen, 7 und 1 Tag vor Live-Terminen, Frist in 3 Tagen, fällige Lernkarten, Präsenz-Vorbereitung 14 Tage vorher, Auffrischung nach 3 und 6 Monaten. Jede Erinnerung geht je Person nur einmal; die Mails landen im Postausgang.'));
  const b=knopf('Erinnerungen jetzt prüfen und senden',async()=>{ b.disabled=true; const r=await AP('/api/betreuung/reise/erinnerungen'); meldung.textContent=r.gesendet.length+' Erinnerung(en) gesendet.'; await erinnerungen(); inhalt.prepend(meldung) },false); inhalt.append(b);
  inhalt.append(E('h3',null,'Jetzt fällig ('+D.faellig.length+')')); const [w1,t1]=tabelle(['Person','Art','Betreff']); D.faellig.forEach(f=>{ const tr=E('tr'); zelle(tr,f.name); zelle(tr,f.art); zelle(tr,f.betreff); t1.append(tr) }); inhalt.append(w1);
  inhalt.append(E('h3',null,'Gesendet')); const [w2,t2]=tabelle(['Zeit','Person','Art','Schlüssel']); D.gesendet.forEach(f=>{ const tr=E('tr'); zelle(tr,zeit(f.zeit)); zelle(tr,f.name); zelle(tr,f.art); zelle(tr,f.schluessel); t2.append(tr) }); inhalt.append(w2) }

async function feedback(){ const F=await AG('/api/betreuung/reise/feedback'); inhalt.innerHTML='';
  inhalt.append(E('p','leise klein',F.anzahl+' Bogen. Inhalte ohne Personenbezug gespeichert (anonym oder mit selbst gewähltem Kürzel), nur mit Monat der Abgabe.'));
  Object.values(F.zusammenfassung).forEach(z=>{ const d=E('div','reise-tk'); d.append(E('b',null,z.text));
    if(z.mittel!==undefined) d.append(E('div',null,(z.mittel??'–')+' von 5 (n = '+z.n+') · '+Object.entries(z.verteilung).map(([k,v])=>k+': '+v).join(' · ')));
    else if(z.verteilung) d.append(E('div',null,Object.entries(z.verteilung).map(([k,v])=>k+': '+v).join(' · ')));
    else { const ul=E('ul','klein'); (z.texte||[]).forEach(t=>ul.append(E('li',null,t))); d.append(ul) } inhalt.append(d) }) }

async function loeschen(){ const L=await AG('/api/betreuung/reise/loeschantraege'); inhalt.innerHTML='';
  inhalt.append(E('p','leise klein','Frist: ein Monat (Art. 12 Abs. 3 DSGVO). Rechnungs- und Buchungsdaten sowie Teilnahmeprotokolle und Zertifikatsangaben (zehn Jahre) sperren statt löschen. Das Löschen selbst erfolgt im Prototyp von Hand.'));
  if(!L.length) inhalt.append(E('p','leise','Keine Anträge.'));
  L.forEach(a=>{ const d=E('div','reise-tk'); d.append(E('div','st',a.status+' · '+zeit(a.zeit)), E('div',null,a.name+' <'+a.email+'>'), E('div','leise klein','Grund: '+(a.grund||'–')));
    const n=E('input','feld'); n.placeholder='Vermerk (was gelöscht, was gesperrt)'; n.value=a.notiz||'';
    d.append(n, knopf(a.status==='offen'?'Als erledigt markieren':'Wieder öffnen',async()=>{ await AP('/api/betreuung/reise/loeschantrag',{id:a.id,erledigt:a.status==='offen',notiz:n.value}); loeschen() },a.status!=='offen')); inhalt.append(d) }) }

let gestartet=false;
async function start(){ if(gestartet||!K()) return; const r=await AG('/api/betreuung/reise/termine'); if(r._status!==200) return; gestartet=true; sek.hidden=false; zeichne() }
document.querySelector('#login')?.addEventListener('submit',()=>setTimeout(start,300));
start();
})();
