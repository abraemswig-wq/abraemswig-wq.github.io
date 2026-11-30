// Customer Journey: gemeinsame Helfer (setzt gemeinsam.js voraus)
const MONATE=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'];
const dIso=s=>new Date(s);
const datumKurz=s=>{const d=dIso(s);return WT[d.getDay()]+', '+String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()};
const uhrzeit=s=>s.slice(11,16);
function beispielMarke(an){ const s=el('span','reise-beispiel','Beispiel, noch nicht festgelegt'); s.title='Es gibt noch keine echten Termine. Diese Daten dienen nur zum Ausprobieren.'; if(!an) s.hidden=true; return s }
function datumKachel(s){ const d=dIso(s), k=el('div','reise-datum'); k.append(el('span',null,WT[d.getDay()]), el('b',null,String(d.getDate())), el('span',null,MONATE[d.getMonth()]+' '+String(d.getFullYear()).slice(2))); return k }
// Countdown relativ zur Serverzeit (Prototyp-Uhr der Betreuung wird berücksichtigt)
function countdown(ziel, zielTs, jetztTs){ const versatz=jetztTs*1000-Date.now(); ziel.innerHTML='';
  const teile=[['tage','Tage'],['std','Std'],['min','Min'],['sek','Sek']].map(([k,t])=>{const d=el('div');const b=el('b',null,'–');d.append(b,el('span',null,t));ziel.append(d);return b});
  const tick=()=>{ let r=Math.max(0,Math.floor((zielTs*1000-(Date.now()+versatz))/1000));
    const w=[Math.floor(r/86400),Math.floor(r%86400/3600),Math.floor(r%3600/60),r%60]; teile.forEach((b,i)=>b.textContent=i?String(w[i]).padStart(2,'0'):w[i]) };
  tick(); clearInterval(ziel._t); ziel._t=setInterval(tick,1000) }
function uhrHinweis(d){ if(!d||!d.uhr_versetzt) return; if(document.querySelector('.reise-uhr')) return;
  const u=el('div','reise-uhr','Prototyp-Uhr: Die Plattform tut so, als wäre es '+datumKurz(d.jetzt)+', '+uhrzeit(d.jetzt)+' Uhr (in der Betreuung eingestellt).'); document.body.prepend(u) }
function kopfSetzen(aktiv){ const k=$('#kopf'); if(k) k.outerHTML=KOPF_HTML; if(aktiv) kursleiste(aktiv) }
function pille(text,art){ return el('span','reise-pille '+(art||''),text) }

// ---------- Filmstreifen: Folien {bild, kick, titel, text, fakten[], beispiel, knopf:{text,href}} ----------
function filmstreifen(ziel, folien){
  const F=el('div','film zeigt'); F.setAttribute('role','region'); F.setAttribute('aria-roledescription','Bildfolge'); F.setAttribute('aria-label','So läuft Ihr Kurs');
  folien.forEach((f,n)=>{ const d=el('div','fbild'); const i=el('img'); i.src='/static/bilder/'+f.bild+'-1600.webp'; i.srcset=`/static/bilder/${f.bild}-900.webp 900w,/static/bilder/${f.bild}-1600.webp 1600w`;
    i.sizes='(max-width:1100px) 100vw,1100px'; i.alt=''; i.loading=n<2?'eager':'lazy'; d.append(i); F.append(d) });
  F.append(el('div','fschleier'));
  const bal=el('div','fbalken'); folien.forEach(()=>bal.append(el('i',null,'<b></b>'))); F.append(bal);
  const l=el('button','ftipp l'), r=el('button','ftipp r'); l.setAttribute('aria-label','Vorheriges Bild'); r.setAttribute('aria-label','Nächstes Bild'); F.append(l,r);
  const nr=el('div','fnr'); nr.setAttribute('aria-hidden','true'); F.append(nr);
  const tx=el('div','ftext'); tx.setAttribute('aria-live','polite'); F.append(tx);
  const st=el('div','fsteuer'); const zb=el('button',null,'←'), wb=el('button',null,'→'); zb.setAttribute('aria-label','Zurück'); wb.setAttribute('aria-label','Weiter'); st.append(zb,wb); F.append(st);
  let i=0, t0;
  const zeige=(n,sofort)=>{ i=Math.max(0,Math.min(folien.length-1,n)); const f=folien[i];
    F.querySelectorAll('.fbild').forEach((b,k)=>b.classList.toggle('an',k===i));
    bal.querySelectorAll('i').forEach((b,k)=>b.className=k<i?'fertig':k===i?'jetzt':'');
    nr.textContent=String(i+1).padStart(2,'0'); zb.disabled=i===0; wb.disabled=i===folien.length-1;
    F.classList.remove('zeigt'); clearTimeout(t0);
    t0=setTimeout(()=>{ tx.innerHTML=''; tx.append(el('div','kicker',f.kick)); const h=el('h2','ftitel',f.titel); tx.append(h, el('p',null,f.text));
      const fk=el('div','ffakten'); (f.fakten||[]).forEach(x=>fk.append(el('span',null,x))); if(f.beispiel) fk.append(beispielMarke(true));
      if(f.knopf){ const a=el('a','knopf',f.knopf.text); a.href=f.knopf.href; if(f.knopf.klick) a.addEventListener('click',f.knopf.klick); fk.append(a) }
      else if(i<folien.length-1){ const w=el('button','knopf zweit','Weiter →'); w.type='button'; w.onclick=()=>zeige(i+1); fk.append(w) }
      tx.append(fk); requestAnimationFrame(()=>F.classList.add('zeigt')) }, sofort?0:240) };
  l.onclick=zb.onclick=()=>zeige(i-1); r.onclick=wb.onclick=()=>zeige(i+1);
  let x0=null; F.addEventListener('pointerdown',e=>{ if(e.target.closest('a,.ffakten button')) return; x0=e.clientX });
  F.addEventListener('pointerup',e=>{ if(x0!=null&&Math.abs(e.clientX-x0)>50) zeige(i+(e.clientX<x0?1:-1)); x0=null });
  document.addEventListener('keydown',e=>{ if(e.target.closest&&e.target.closest('input,textarea,select')) return;
    if(e.key==='ArrowRight') zeige(i+1); if(e.key==='ArrowLeft') zeige(i-1) });
  ziel.append(F); zeige(0,true); return {zeige} }

// ---------- Streckenplan: Kursverlauf als Linie mit Haltestellen, aus /api/reise/stand ----------
const LIVE_BILD=['unterricht','belege','selbst','naehe'], PRAESENZ_BILD=['messen','geraete','fuehren'];
const PRAESENZ_TITEL=['Erst messen. Dann dosieren.','Gerät für Gerät. Region für Region.','Vom Fall zum Plan.'];
const PRAESENZ_TEXT=['Funktionsuntersuchung praktisch: Sie messen sich gegenseitig doppelt und erleben den eigenen Messfehler. Danach Eigenerfahrung am Gerät.',
  'Ausstattung beurteilen, Geräte einstellen, Übungen je Region ableiten. In Kleingruppen, mit direkter Korrektur.',
  'Fälle von der Verordnung bis zum Heimprogramm. Zum Schluss stellen Sie einen eigenen Fall vor und bekommen Rückmeldung.'];
function streckenplan(ziel, ST){
  const T=(ST.termine&&ST.termine.termine)||[], FR=(ST.termine&&ST.termine.fristen)||[], P=ST.pflicht||{}, LE=P.lerneinheiten||{fertig:0,gesamt:0};
  const bsp=!!(ST.termine&&ST.termine.durchgang&&ST.termine.durchgang.beispiel);
  const H=[{kurz:'Buchung',bild:'auswahl',kick:'Platz gesichert',titel:'Sie sind dabei.',text:'Buchung, Nachweis und Freischaltung sind erledigt.',datum:'erledigt',fertig:true},
    {kurz:'Willkommen',bild:'erklaeren',kick:'Ankommen',titel:'Ein Plan, kein Stapel PDFs.',text:'Ablauf, Zeitaufwand, Termine und Technik-Check auf einer Seite.',datum:'',fertig:!ST.willkommen_offen,knopf:['Willkommensseite','/willkommen']}];
  T.forEach(t=>{ const live=t.art==='live', n=t.nr||1, f=FR.find(x=>x.termin===t.id);
    const s={kurz:live?'Live '+n:'Präsenztag '+n, bild:live?LIVE_BILD[(n-1)%4]:PRAESENZ_BILD[(n-1)%3], kick:(live?n+'. Live-Abend':n+'. Präsenztag')+' · '+t.datum_text,
      titel:live?(n===1?'Der erste Abend. Live.':n===4?'Der letzte Abend vor der Praxis.':'Live. Mit Ihren Fragen.'):PRAESENZ_TITEL[(n-1)%3],
      text:live?'Vier Unterrichtseinheiten, '+t.zeit_text+'. Fragen sammeln Sie vorher im Board; die Teilnahme wird automatisch erfasst.':PRAESENZ_TEXT[(n-1)%3]+' '+t.zeit_text+', Friedrich-Ebert-Straße 127.',
      datum:t.datum_text.replace(/^\w+,\s*/,'').replace(/\d{4}$/,''), termin:t, frist:f,
      fertig:t.zustand==='vorbei', fehlt:t.zustand==='vorbei'&&t.erfuellt===false,
      knopf:live?['Live-Seite','/live/'+t.id]:['Präsenz vorbereiten','/praesenz']};
    H.push(s) });
  H.push({kurz:'Zertifikat',bild:'anleiten',kick:'Abschluss',titel:'Etwas in der Hand.',text:ST.zertifikat?'Ihr Zertifikat ist ausgestellt. Die Abrechnungserlaubnis beantragen Sie bei der Arbeitsgemeinschaft nach § 124 Abs. 2 SGB V.':'Nach vollständiger Teilnahme an allen 40 UE stellt die Academy Ihr Zertifikat nach Anlage 7 aus.',datum:ST.zertifikat?'ausgestellt':'nach Tag 3',fertig:!!ST.zertifikat,knopf:ST.zertifikat?['Zertifikat ansehen','/zertifikat?nr='+ST.zertifikat.nr]:null});
  H.push({kurz:'Danach',bild:'baukasten',kick:'Nach dem Kurs',titel:'Wir lassen Sie nicht allein.',text:'Wissensbereich, Lernkarten und Fragefunktion bleiben offen. Nach drei und sechs Monaten kommt eine kurze Auffrischung.',datum:'Alumni',fertig:false,knopf:ST.alumni?['Auffrischung','/auffrischung']:null});
  let akt=H.findIndex(h=>!h.fertig); if(akt<0) akt=H.length-1;
  const W=el('section','strecke'); W.setAttribute('aria-label','Ihr Kursverlauf');
  const B=el('div','strecke-buehne'); H.forEach(h=>{ const d=el('div','sbild'); const i=el('img'); i.src='/static/bilder/'+h.bild+'-1600.webp'; i.srcset=`/static/bilder/${h.bild}-900.webp 900w,/static/bilder/${h.bild}-1600.webp 1600w`; i.sizes='(max-width:1100px) 100vw,1100px'; i.alt=''; i.loading='lazy'; d.append(i); B.append(d) });
  B.append(el('div','sschleier')); const tx=el('div','stext'); tx.setAttribute('aria-live','polite'); B.append(tx);
  const L=el('nav','strecke-linie'); L.setAttribute('aria-label','Haltestellen des Kurses'); const ol=el('ol'); L.append(ol);
  H.forEach((h,n)=>{ const li=el('li'); const b=el('button'); b.type='button';
    b.append(el('span','punkt',h.fehlt?'!':h.fertig?'✓':String(n+1)), el('span','name',h.kurz), el('span','datum',h.datum||'')); b.onclick=()=>wahl(n); li.append(b); ol.append(li) });
  ol.style.setProperty('--fort',`calc(${akt/(H.length-1)*100}% - ${akt?17:0}px)`);
  function wahl(n){ const h=H[n];
    B.querySelectorAll('.sbild').forEach((b,k)=>b.classList.toggle('an',k===n));
    ol.querySelectorAll('li').forEach((l,k)=>{ l.className=[H[k].fehlt?'fehlt':H[k].fertig?'erledigt':'',k===akt?'aktuell':'',k===n?'gewaehlt':''].join(' ');
      l.querySelector('button').setAttribute('aria-current',k===akt?'step':'false') });
    tx.innerHTML='';
    tx.append(n===akt?el('span','shier','Sie sind hier'):el('div','kicker',h.kick));
    if(n===akt) tx.append(el('div','kicker',h.kick));
    tx.append(el('h2',null,h.titel), el('p',null,h.text));
    if(h.fehlt) tx.append(el('span','shinweis','Ihre Teilnahme ist nicht vollständig erfasst. Bitte melden Sie sich bei der Academy.'));
    if(h.frist&&!h.fertig){ tx.append(el('span','shinweis',`Bis dahin: Lerneinheiten Block ${h.frist.bloecke.join(', ')} · ${h.frist.fertig} von ${h.frist.gesamt} erledigt`)) }
    if(n===akt&&h.termin&&h.termin.zustand!=='vorbei'){ const cd=el('div','reise-countdown'); tx.append(cd); countdown(cd,h.termin.beginn_ts,ST.jetzt_ts) }
    const k=el('div','sknoepfe');
    if(n===akt&&ST.weiter&&LE.fertig<LE.gesamt){ const a=el('a','knopf','Weitermachen mit Einheit '+String(ST.weiter.nr).padStart(2,'0')); a.href=ST.weiter.link; k.append(a) }
    if(h.knopf){ const a=el('a','knopf zweit',h.knopf[0]); a.href=h.knopf[1]; k.append(a) }
    if(h.termin&&bsp) k.append(beispielMarke(true));
    if(k.children.length) tx.append(k);
    const li=ol.children[n]; if(li&&L.scrollWidth>L.clientWidth) L.scrollTo({left:li.offsetLeft-L.clientWidth/2+60,behavior:'smooth'}) }
  W.append(B,L); ziel.append(W); wahl(akt); return {wahl} }
