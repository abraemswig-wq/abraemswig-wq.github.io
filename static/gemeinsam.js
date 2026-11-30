// Gemeinsame Bausteine: Hilfen, Kopfzeile, Fragen mit Rückmeldung, Chat.
const $=s=>document.querySelector(s);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
// 401 im Hintergrund (Sitzung abgelaufen) → Dialog „neu anmelden“ statt stiller Fehler
const antwort=async r=>{const d=await r.json().catch(()=>({}));d._status=r.status;if(r.status===401&&window.R5_ANGEMELDET&&!/\/api\/(ich|abmelden|link)$/.test(new URL(r.url).pathname))sitzungAbgelaufen();return d};
const post=(u,b)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}).then(antwort);
const holen=u=>fetch(u).then(antwort);
function sitzungAbgelaufen(){
  if(document.querySelector('#sitzungsdialog')) return;
  const d=el('dialog','dialog'); d.id='sitzungsdialog'; d.setAttribute('aria-labelledby','sitzungstitel');
  const h=el('h2',null,'Sitzung abgelaufen'); h.id='sitzungstitel';
  d.append(el('div','kicker','Anmeldung'), h, el('p','leise','Sie sind nicht mehr angemeldet. Ihr bisheriger Fortschritt ist gespeichert. Bitte melden Sie sich neu an, um weiterzulernen.'));
  const k=el('div','knoepfe'); const a=el('a','knopf','Neu anmelden'); a.href='/'; const x=el('button','knopf zweit','Schließen'); x.type='button'; x.onclick=()=>d.close();
  k.append(a,x); d.append(k); document.body.append(d); d.showModal?d.showModal():d.setAttribute('open',''); a.focus() }
const fmt=t=>{t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function melde(t){const m=$('#meldung');if(!m)return;m.textContent=t;clearTimeout(melde.t);melde.t=setTimeout(()=>m.textContent='',4500)}

async function anmeldungPruefen(){
  const d=await holen('/api/ich'); if(!d.angemeldet){location.href='/';return null}
  window.R5_ANGEMELDET=true; // ab jetzt heißt 401: Sitzung im Hintergrund abgelaufen
  const wer=$('#wer'); if(wer) wer.textContent=d.name; return d;
}
// Nach dem Abmelden eine Bestätigung im Plattform-Design (die Startseite bleibt unverändert)
async function abmelden(){ window.R5_ANGEMELDET=false; await post('/api/abmelden');
  document.body.innerHTML=''; const m=el('main','meldeseite'); m.id='hauptinhalt'; m.tabIndex=-1;
  const k=el('div','knoepfe'); const a=el('a','knopf','Wieder anmelden'); a.href='/'; k.append(a);
  m.append(el('div','kicker','Abgemeldet'), el('h1',null,'Sie sind abgemeldet'), el('p','leise','Ihr Lernstand ist gespeichert. Auf geteilten Geräten schließen Sie am besten noch das Browserfenster.'), k);
  m.setAttribute('role','status'); document.body.append(m); document.title='Abgemeldet · REHAB FIVE ACADEMY'; m.focus() }

function frageBauen(q, ziel, name){
  const box=el('div','frage'); box.append(el('div','kicker',q.thema||'Frage'), el('h3',null,q.frage));
  const live=el('div','urteil-live'); live.setAttribute('aria-live','polite'); live.setAttribute('role','status'); box.append(live); // Rückmeldung wird vorgelesen
  if(q.typ==='multi') box.append(el('p','leise klein','Mehrere Antworten können richtig sein.'));
  q.optionen.forEach((t,i)=>{ const lab=el('label','opt'); const inp=el('input'); inp.type=q.typ==='multi'?'checkbox':'radio'; inp.name=name; inp.value=i;
    const txt=el('div'); txt.append(el('div',null,t), el('div','begr')); lab.append(inp,txt); box.append(lab) });
  ziel.append(box); return box;
}
// loesung/begr = null → nur richtig/falsch melden, Lösung bleibt verborgen (Abschlusstest vor dem 2. Fehlversuch)
function rueckmeldung(box, ok, loesung, begr){
  if(loesung) box.classList.add('zeige');
  box.querySelectorAll('.opt').forEach((o,i)=>{ const inp=o.querySelector('input'); const gew=inp.checked; inp.disabled=true;
    if(!loesung) return; if(loesung.includes(i)) o.classList.add('richtig'); else if(gew) o.classList.add('falsch'); o.querySelector('.begr').textContent=begr[i] });
  const live=box.querySelector('.urteil-live'); const t=ok?'Richtig':'Nicht ganz';
  if(live){ live.className='urteil-live urteil '+(ok?'ok':'nein'); live.textContent=t } else box.insertBefore(el('div','urteil '+(ok?'ok':'nein'),t), box.children[2]);
}
const STUDIENLAGE_TEXT={'gut belegt':'Studienlage: gut belegt','eingeschränkt':'Studienlage: eingeschränkt','Expertenmeinung':'Studienlage: Expertenmeinung'};
const gewaehlt=box=>[...box.querySelectorAll('input:checked')].map(i=>+i.value);

// Abschlusstest in ein Element rendern
// Fragen werden je Versuch neu aus dem Pool der Einheit gezogen, Optionen gemischt.
// Lösungen erst nach Bestehen oder ab dem zweiten Fehlversuch; nach einem Fehlversuch kurze Sperre.
function testSperreText(sek){ const m=Math.ceil(sek/60); return 'Nächster Versuch in '+m+(m===1?' Minute':' Minuten')+' möglich. Nutzen Sie die Zeit, um die Folien zu den falschen Fragen noch einmal anzusehen.' }
async function testStarten(einheit, ziel, fertig){
  const d=await holen('/api/test/'+einheit); ziel.innerHTML='';
  const status=el('div','testmeldung'); status.setAttribute('role','status'); status.setAttribute('aria-live','polite'); ziel.append(status);
  if(d._status===429){ status.className='testmeldung hinweis'; status.textContent=testSperreText(d.warten||60); return }
  if(d._status!==200){ status.textContent='Der Test ist noch gesperrt.'; return }
  ziel.append(el('p','leise klein','Die Fragen werden bei jedem Versuch neu zusammengestellt. Bestanden ab zwei Dritteln richtiger Antworten.'));
  const boxen=d.fragen.map((q,i)=>{ const b=frageBauen(q,ziel,'t'+i); b.dataset.id=q.id; b.style.marginTop='18px'; return b });
  const ab=el('button','knopf','Test abgeben'); ab.style.marginTop='12px'; ziel.append(ab);
  ab.onclick=async()=>{ const antworten={}; boxen.forEach(b=>antworten[b.dataset.id]=gewaehlt(b));
    if(Object.values(antworten).some(a=>!a.length)){ status.className='testmeldung hinweis'; status.textContent='Bitte jede Frage beantworten.'; return }
    ab.disabled=true; const e=await post('/api/test/'+einheit,{antworten});
    if(e._status!==200){ ab.disabled=false; status.className='testmeldung hinweis'; status.textContent=e.fehler||'Abgabe nicht möglich.'; return }
    e.einzel.forEach((x,i)=>rueckmeldung(boxen[i],x.richtig,e.loesungen?x.loesung:null,e.loesungen?x.begruendungen:null));
    ab.remove();
    status.className='testmeldung urteil '+(e.bestanden?'ok':'nein');
    status.textContent=e.punkte+' von '+e.von+' richtig — '+(e.bestanden?'bestanden. Die Einheit ist abgeschlossen.':'nicht bestanden.');
    if(!e.bestanden){ const h=el('p','hinweis');
      h.textContent=(e.loesungen?'Die Lösungen mit Begründung stehen jetzt bei den Fragen. ':'Die Lösungen zeigen wir nach dem Bestehen oder nach dem zweiten Fehlversuch — so bleibt der nächste Versuch aussagekräftig. ')+(e.warten?testSperreText(e.warten):'');
      status.after(h) }
    if(fertig) fertig(e) };
}

// Chat: einheit = ID der aktuellen Einheit, stelle() = Text für "wo war ich"
let LETZTE_FRAGE='';
// Evidenzkennzeichen je Quelle (nach dem Vorbild der Evidenzgrade bei OpenEvidence): woher stammt die Aussage, wie geprüft ist sie?
// Für Lernende nur die verständliche Studienlage (der Server setzt q.studienlage), keine internen Prüfvermerke
function evidenz(q){
  if(q.typ==='praxis') return [q.kennzeichnung||'Patienteninformation der Praxis','neutral'];
  if(q.typ==='academy') return ['Academy-Tageskurs','neutral'];
  const studie=q.quelle==='Studienkarte'||q.quelle==='Literaturverzeichnis', s=q.studienlage;
  const farbe={'gut belegt':'gruen','eingeschränkt':'gelb','Expertenmeinung':'gelb'}[s]||'neutral';
  if(s) return [(studie?'Studie · ':'Kursmaterial · ')+'Studienlage: '+s, farbe];
  return [studie?'Studie':'Kursmaterial', studie?'neutral':'gruen'] }
// Antworttext ohne Markdown-Sternchen/-Unterstriche (immer als Text, nie als HTML)
const ohneMarkdown=t=>String(t??'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/__(.+?)__/g,'$1').replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s).,;:!?]|$)/g,'$1$2').replace(/^\s*[*-]\s+/gm,'• ').replace(/\*{2,}/g,'');
// Belegstelle mit optionalem Feld ziel_url → Link „Zur Folie“ (nur Pfade dieser Plattform)
function zielLink(q){ const u=q&&q.ziel_url; if(typeof u!=='string'||!/^\/(?!\/)/.test(u)) return null;
  const l=el('div','qu links'); const a=el('a',null,'Zur Folie'); a.href=u; l.append(a); return l }
// Quellenzeile für Lernende: keine internen Folien-IDs und keine Personennamen aus dem Arbeitsskript
const quellZeile=s=>String(s??'').replace(/Skript\s+[A-ZÄÖÜ][a-zäöüß]+\s+\d{4}/g,'Kursskript').replace(/\bFolie\s+[A-Z]{1,3}\d*[-‐][0-9A-Za-z]+\s*·\s*/g,'').replace(/\s*·\s*$/,'');
function evidenzPille(q){ const [t,f]=evidenz(q); return el('span','evi '+f,t) }
function chatLeiste(){
  const k=$('#chatknopf'), c=$('#chat'), zu=$('#chatzu'); if(!k||!c) return;
  const setze=an=>{ c.classList.toggle('offen',an); document.body.classList.toggle('chat-offen',an); k.setAttribute('aria-expanded',String(an));
    if(an) setTimeout(()=>$('#ct').focus(),50); else k.focus() };
  k.onclick=()=>setze(!c.classList.contains('offen')); zu.onclick=()=>setze(false);
  // Liegt die Steuerleiste (Zurück/Weiter) im Bild, sitzt der Chat-Knopf in der Leiste statt schwebend darüber —
  // so verdeckt er nie „Weiter“ oder den Hinweis darunter.
  const st=document.querySelector('.steuer, .leiste'); if(st && 'IntersectionObserver' in window){
    const ik=el('button','knopf zweit chatknopf-inline','Fragen'); ik.type='button'; ik.setAttribute('aria-controls','chat'); ik.setAttribute('aria-label','Fragen zum Inhalt (Chat öffnen)');
    ik.onclick=()=>setze(true); st.append(ik);
    const sg=document.querySelector('#sperrgrund');
    const io=new IntersectionObserver(es=>{ const an=es.some(x=>x.isIntersecting); document.body.classList.toggle('steuer-im-bild',an) },{threshold:0});
    io.observe(st); if(sg) io.observe(sg) }
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&c.classList.contains('offen')&&matchMedia('(max-width:980px)').matches) setze(false) }) }
function chatStarten(einheit, stelle){
  const verlauf=$('#verlauf'); chatLeiste();
  const blase=wer=>{const b=el('div','bl '+wer); verlauf.append(b); verlauf.scrollTop=1e9; return b};
  blase('bot').textContent='Fragen Sie zum Inhalt. Ich zeige Ihnen die Stelle im Kursmaterial, an der es steht — oder sage, dass ich keine finde.';
  // „War das hilfreich?“ — eine Bewertung je Antwort; bei Daumen runter optional ein Satz, was gefehlt hat
  const bewertung=(b,frage,r)=>{ const z=el('div','bewertung'); z.append(el('span','leise klein','War das hilfreich?'));
    const meta={frage,einheit,antwortart:r.modus==='bibliothek'?(r.typ||'kurs'):(r.praxis?'praxis':r.modus),eintrag:r.eintrag||null,
      quellen:(r.quellen||[]).map(q=>q.quelle+' · '+q.abschnitt)};
    const senden=async(gut,kommentar)=>{ await post('/api/bewertung',{...meta,gut,kommentar:kommentar||''}); z.innerHTML='';
      z.append(el('span','leise klein',gut?'Danke für die Rückmeldung.':'Danke. Die Fachlehrkraft sieht, welche Antworten nicht geholfen haben. Für eine persönliche Antwort: weiterleiten.')) };
    const hoch=el('button','daumen','👍'), runter=el('button','daumen','👎'); hoch.type=runter.type='button';
    hoch.setAttribute('aria-label','Ja, hilfreich'); runter.setAttribute('aria-label','Nein, nicht hilfreich');
    hoch.onclick=()=>senden(true);
    runter.onclick=()=>{ z.innerHTML=''; const t=el('input','feld'); t.placeholder='Was hat gefehlt? (optional, ohne Patientendaten)'; t.maxLength=500;
      const s1=el('button','knopf zweit klein','Absenden'); s1.type='button'; s1.onclick=()=>senden(false,t.value.trim());
      t.addEventListener('keydown',ev=>{ if(ev.key==='Enter'){ ev.preventDefault(); s1.click() } });
      z.append(el('span','leise klein','Was hat gefehlt?'),t,s1); t.focus() };
    z.append(hoch,runter); b.append(z) };
  const weiter=(b,frage,text)=>{ const k=el('button','knopf zweit',text||'An die Fachlehrkraft weiterleiten'); b.append(k);
    k.onclick=async()=>{ k.disabled=true; const r=await post('/api/ticket',{frage,einheit,position:stelle()});
      blase('bot').textContent='Weitergeleitet als Frage #'+r.id+'. '+r.an+' bekommt eine E-Mail; die Antwort erscheint unten unter „Meine Fragen“ und kommt auch per Mail.'; tickets() } };
  $('#cf').onsubmit=async ev=>{ ev.preventDefault(); const frage=$('#ct').value.trim(); if(frage.length<3) return; $('#ct').value='';
    blase('ich').textContent=frage; const b=blase('bot'); b.textContent='…';
    const r=await post('/api/chat',{frage,einheit,folie:window.AKTUELLE_FOLIE||null,vorher:LETZTE_FRAGE}); b.textContent=''; LETZTE_FRAGE=frage;
    if(r.bezug) b.append(el('div','leise klein','Verstanden als Anschluss an: „'+r.bezug+'“'));
    if(r.art==='beleg' && (r.modus==='claude'||r.modus==='bibliothek') && r.segmente){
      const a=el('div','ki-antwort'); r.segmente.forEach(sg=>{ a.append(document.createTextNode(ohneMarkdown(sg.text))); sg.fn.forEach(n=>{const x=el('sup','fn','['+n+']'); a.append(x)}) }); b.append(a);
      b.append(el('div','leise klein', r.modus==='bibliothek'
        ? (r.typ==='lehrkraft' ? 'Antwort der Fachlehrkraft'+(r.geprueft_von?' ('+r.geprueft_von+')':'')+' — zu einer Frage, die schon einmal gestellt wurde. Passt sie nicht, leiten Sie bitte weiter.'
          : r.typ==='lexikon' ? (r.status==='freigegeben'?'Allgemeine Begriffserklärung aus dem Fachlexikon — nicht aus dem Kursskript, von der Fachlehrkraft freigegeben'+(r.geprueft_von?' ('+r.geprueft_von+(r.freigabe_art?', '+r.freigabe_art:'')+')':'')+'. Sätze mit Fußnote geben wieder, was der Kurs dazu sagt.':'ENTWURF aus dem Fachlexikon — noch nicht von der Fachlehrkraft geprüft.')
          : r.status==='freigegeben' ? 'Geprüfte Antwort aus der Kursbibliothek'+(r.geprueft_von?' · freigegeben von '+r.geprueft_von:'')+'. Passt sie nicht zu Ihrer Frage, leiten Sie bitte weiter.'
                                   : 'ENTWURF aus der Kursbibliothek — noch nicht von der Fachlehrkraft geprüft.')
        : 'KI-formuliert, nur aus diesen Fundstellen. Sätze ohne Beleg wurden entfernt.'));
      if(r.am_geraet){ const g=el('div','amgeraet'); g.append(el('div','kicker','So sieht das bei uns am Gerät aus'), el('div',null,ohneMarkdown(r.am_geraet.text)));
        const l=el('div','qu links'); r.am_geraet.uebungen.forEach(u=>{ const x=el('a',null,'Gerätekarte: '+u.name); x.href='/uebung?id='+encodeURIComponent(u.id); x.target='_blank'; l.append(x) }); g.append(l);
        g.append(el('div','leise klein','Beispiel aus den Gerätekarten des Kurses'+(r.am_geraet.status!=='freigegeben'?' · ENTWURF, noch nicht von der Fachlehrkraft geprüft':''))); b.append(g) }
      r.fussnoten.forEach(f=>{ const d=el('div','fussnote'); const fz=el('div','qu',quellZeile('['+f.n+'] '+f.quelle+' · '+f.abschnitt+(f.verweis&&f.quelle!=='Studienkarte'?' · Beleg: '+f.verweis:''))); fz.prepend(evidenzPille(f)); d.append(fz);
        (f.stellen||[]).slice(0,2).forEach(t=>d.append(el('blockquote',null,ohneMarkdown(t)))); const zl=zielLink(f); if(zl) d.append(zl);
        if(f.doi||f.pmid){ const l=el('div','qu links'); if(f.doi){const x=el('a',null,'DOI');x.href='https://doi.org/'+f.doi;x.target='_blank';x.rel='noopener';l.append(x)} if(f.pmid){const x=el('a',null,'PubMed');x.href='https://pubmed.ncbi.nlm.nih.gov/'+f.pmid+'/';x.target='_blank';x.rel='noopener';l.append(x)} d.append(l) }
        b.append(d) });
      bewertung(b,frage,r); weiter(b,frage,'Beantwortet meine Frage nicht → weiterleiten');
    } else if(r.art==='beleg'){
      const nurAbstract=r.quellen.every(q=>q.quelle==='Studienkarte'&&/^Laut Abstract/.test(q.auszug||''));
      b.append(el('div',null, r.modus==='claude'?ohneMarkdown(r.antwort):(r.praxis?'Im Kursskript steht dazu nichts. Aus den Patienteninformationen der Praxis REHAB FIVE (Blog und Website, nicht Teil des Kursskripts):':r.academy?'Im KGG-Kurs steht dazu nichts. Aus den Tageskursen der REHAB FIVE ACADEMY:':(nurAbstract?'Im Kursmaterial selbst steht dazu nichts; zur Studie gibt es diese Zusammenfassung:':'Dazu steht im Kursmaterial:'))));
      const zusammen=r.modus!=='claude'&&r.antwort&&!r.praxis&&!r.academy;
      if(zusammen){ const a=el('p','antworttext',ohneMarkdown(r.antwort)); b.append(a) }
      r.quellen.forEach(q=>{ if(r.modus!=='claude'&&!zusammen) b.append(el('blockquote',null,ohneMarkdown(q.auszug)));
        const qz=el('div','qu',quellZeile(q.quelle+' · '+q.abschnitt+(q.verweis&&q.quelle!=='Studienkarte'&&q.quelle!=='Literaturverzeichnis'?' · Beleg: '+q.verweis:''))); qz.prepend(evidenzPille(q)); b.append(qz);
        if(q.hinweis) b.append(el('div','leise klein',q.hinweis));
        const zl=zielLink(q); if(zl) b.append(zl);
        if(q.doi||q.pmid){ const l=el('div','qu links'); if(q.doi){const a=el('a',null,'DOI');a.href='https://doi.org/'+q.doi;a.target='_blank';a.rel='noopener';l.append(a)} if(q.pmid){const a=el('a',null,'PubMed');a.href='https://pubmed.ncbi.nlm.nih.gov/'+q.pmid+'/';a.target='_blank';a.rel='noopener';l.append(a)} b.append(l) }
        if(q.uebung){ const l=el('div','qu links'); const x=el('a',null,'Gerätekarte öffnen (Fotos, Einstellung, Dosis)'); x.href='/uebung?id='+encodeURIComponent(q.uebung); x.target='_blank'; l.append(x); b.append(l) }
        if(q.typ==='praxis'){ const l=el('div','qu links'); if(q.url){const x=el('a',null,'Artikel öffnen');x.href=q.url;x.target='_blank';x.rel='noopener';l.append(x)} l.append(el('span','leise',' Patienteninformation der Praxis, nicht Kursskript'+(q.stand?' · Stand '+q.stand:''))); b.append(l) }
      });
      if(r.hinweis) b.append(el('div','leise klein',r.hinweis));
      bewertung(b,frage,r); weiter(b,frage,'Beantwortet meine Frage nicht → weiterleiten');
    } else if(r.art==='organisatorisch'){ b.append(el('div',null,'Termine, Gebühren, Anmeldung und Abrechnung beantworte ich nicht — das klärt die Academy persönlich.')); weiter(b,frage);
    } else if(r.art==='einzelfall'){ b.append(el('div',null,'Das klingt nach einem konkreten Fall. Dazu antworte ich nicht mit einem Textauszug — das gehört zur Fachlehrkraft. Bitte keine Namen oder Daten, an denen man die Person erkennen kann.')); weiter(b,frage);
    } else if(r.art==='keine_belegstelle'){ b.append(el('div',null,r.meldung||'Dazu finde ich im Kursmaterial keine tragfähige Belegstelle. Ich rate nicht.'));
      if(r.vorschlaege&&r.vorschlaege.length){ b.append(el('div','leise klein','Meinten Sie vielleicht:')); const v=el('div','vorschlaege');
        r.vorschlaege.forEach(x=>{ const k=el('button','knopf zweit klein',x.frage); k.type='button'; k.onclick=()=>{ $('#ct').value=x.frage; $('#cf').requestSubmit() }; v.append(k) }); b.append(v) }
      weiter(b,frage);
    } else b.textContent='Bitte eine etwas längere Frage stellen.';
    if(r.art==='beleg') begriffeVerlinken(b, r.typ==='lexikon'?r.eintrag:null);
    verlauf.scrollTop=1e9; ansagen('Antwort des Assistenten: '+(b.innerText||'').slice(0,600)) };
  const ansagen=t=>{ const l=$('#chatlive'); if(!l) return; l.textContent=''; setTimeout(()=>l.textContent=t,60) };
  $('#ct').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#cf').requestSubmit()} });
  async function tickets(){
    const ts=await holen('/api/meine-tickets'); const t=$('#tickets'); t.innerHTML='';
    if(!Array.isArray(ts)||!ts.length) return; t.append(el('div','kicker','Meine Fragen an die Fachlehrkraft'));
    ts.forEach(x=>{ const d=el('div','ticket'); d.append(el('div','st','#'+x.id+' · '+(x.status==='offen'?'offen':'beantwortet')), el('div',null,x.frage));
      if(x.antwort){ const a=el('blockquote',null,x.antwort); a.style.cssText='margin:6px 0 0;padding:6px 10px;border-left:2px solid var(--gut)'; d.append(a) } t.append(d) });
  }
  tickets(); setInterval(tickets,15000);
}
// Am Handy (≤ 980 px) liegt der Chat als Leiste hinter einem schwebenden Knopf, statt ganz unten auf der Seite
const CHAT_HTML=`<button class="chatknopf" id="chatknopf" type="button" aria-controls="chat" aria-expanded="false" aria-label="Fragen zum Inhalt (Chat öffnen)">Fragen</button>
<aside class="karte chat" id="chat" aria-label="Fragen zum Inhalt">
  <div class="chatkopf"><div class="kicker">Fragen zum Inhalt</div><button class="knopf zweit klein chatzu" id="chatzu" type="button" aria-label="Chat schließen">Schließen</button></div>
  <p class="hinweis klein" style="margin:0 0 10px">Hier antwortet ein <b>automatischer Assistent, kein Mensch</b>. Er antwortet nur mit Fundstellen aus dem Kursmaterial. Findet er keine, leitet er Ihre Frage an die Fachlehrkraft weiter.</p>
  <div class="verlauf" id="verlauf" role="log" aria-label="Verlauf"></div>
  <div class="nurvorleser" id="chatlive" aria-live="polite" role="status"></div>
  <form class="eingabe" id="cf"><textarea class="feld" id="ct" placeholder="Frage zum Inhalt …" aria-label="Frage"></textarea><button class="knopf" type="submit">Senden</button></form>
  <div class="tickets" id="tickets"></div></aside>`;
const WEBSITE=window.R5_WEBSITE||'https://academy.rehab-five.com/';
const KOPF_HTML=`<a class="sprung" href="#hauptinhalt">Zum Inhalt springen</a><header class="kopf"><a class="marke" href="${WEBSITE}" title="Zur Website der REHAB FIVE ACADEMY"><img src="/static/logo.webp" alt="REHAB FIVE"><span class="wort">Academy</span></a>
  <nav><a href="${WEBSITE}">Website</a><a href="/uebersicht">Meine Kurse</a>${(()=>{try{return sessionStorage.getItem('r5k')?'<a href="/betreuung">Betreuung</a>':''}catch(e){return ''}})()}<span id="wer" class="leise"></span><button onclick="abmelden()">Abmelden</button></nav></header>`;

/* ---------- Fachbegriffe verlinken (Fachlexikon) ----------
   Begriffe aus dem freigegebenen Lexikon werden in Erläuterungen, Zusammenfassungen und Bot-Antworten
   unterlegt; ein Klick zeigt die Kurzerklärung. Je Textblock jeder Begriff nur beim ersten Vorkommen,
   höchstens 8 Begriffe — sonst wird der Text unruhig. Alltagswörter werden nie verlinkt. */
const BEGRIFF_NIE=new Set(['kraft','muskelkraft','satz','wiederholung','schmerz','band','sehne','becken','volumen','intensität','frequenz',
  'leistung','power','regeneration','erholung','puls','akut','subakut','chronisch','symptom','syndrom','indikation','lagerung','ausdauer',
  'koordination','ermüdung','beweglichkeit','mobilität','balance','gleichgewicht','training','hantel','fragebogen','therapieziel','hausbesuch',
  'inspektion','palpation','anamnese','progression','reflex','faszie','ligament','tendo','pelvis','patella','femur','tibia','fibula','humerus','talus',
  'verordnung','schwellung','lähmung','bluterguss','rückfall','begleiterkrankung','schmerzmittel','kortison','beugung','streckung','abspreizen',
  'heranführen','innendrehung','außendrehung','leistungsbeschreibung','blutdruck','herzfrequenz','assessment','dehnung','placebo',
  'krankengymnastik','kg-gerät','gerätegestützte krankengymnastik']);
let BEGRIFFE=null, BEGRIFF_RE=null, BEGRIFF_NAME={};
async function begriffeLaden(){
  if(BEGRIFFE) return BEGRIFFE;
  const l=await holen('/api/begriffe'); BEGRIFFE=Array.isArray(l)?l:[];
  const namen=[];
  BEGRIFFE.forEach(b=>b.namen.forEach(n=>{ n=(n||'').trim(); if(n.length<2||BEGRIFF_NIE.has(n.toLowerCase())) return;
    const abk=/^[A-ZÄÖÜ0-9][A-ZÄÖÜ0-9\-]{1,5}$/.test(n); if(!abk && n.length<5) return;
    const k=abk?n:n.toLowerCase(); if(!BEGRIFF_NAME[k]){ BEGRIFF_NAME[k]=b; namen.push(n) } }));
  if(!namen.length) return BEGRIFFE;
  namen.sort((a,b)=>b.length-a.length);
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+');
  BEGRIFF_RE=new RegExp('(?<![\\p{L}\\d-])('+namen.map(esc).join('|')+')(?:e|en|n|s|es)?(?![\\p{L}\\d])','giu');
  return BEGRIFFE }
function begriffFinden(treffer){ return BEGRIFF_NAME[treffer] || BEGRIFF_NAME[treffer.toLowerCase().replace(/\s+/g,' ')] }
async function begriffeVerlinken(wurzel, ausser){
  if(!wurzel) return; await begriffeLaden(); if(!BEGRIFF_RE) return;
  const gesehen=new Set(ausser?[ausser]:[]); let anzahl=0;
  const gehen=document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, {acceptNode:n=>n.parentElement.closest('a,button,.begriff,textarea,input,summary,h1,sup')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const knoten=[]; while(gehen.nextNode()) knoten.push(gehen.currentNode);
  for(const t of knoten){ if(anzahl>=8) break;
    const text=t.nodeValue; BEGRIFF_RE.lastIndex=0; let m, pos=0; const teile=[];
    while((m=BEGRIFF_RE.exec(text)) && anzahl<8){
      const b=begriffFinden(m[1]); if(!b || gesehen.has(b.id)) continue;
      const abk=/^[A-ZÄÖÜ0-9][A-ZÄÖÜ0-9\-]{1,5}$/.test(m[1]); if(abk && !BEGRIFF_NAME[m[1]]) continue; // Kürzel nur in exakter Schreibweise
      gesehen.add(b.id); anzahl++;
      teile.push(document.createTextNode(text.slice(pos,m.index)));
      const k=el('button','begriff',m[0]); k.type='button'; k.dataset.id=b.id; k.setAttribute('aria-haspopup','dialog'); k.title='Begriff erklären';
      k.onclick=ev=>{ ev.stopPropagation(); begriffZeigen(k,b) }; teile.push(k); pos=m.index+m[0].length }
    if(teile.length){ teile.push(document.createTextNode(text.slice(pos))); t.replaceWith(...teile) } } }
function begriffZeigen(anker,b){
  document.querySelectorAll('.begriffkarte').forEach(x=>x.remove());
  const k=el('div','begriffkarte'); k.setAttribute('role','dialog'); k.setAttribute('aria-label',b.begriff);
  k.append(el('div','kicker',b.begriff), el('p',null,b.text||'—'),
    el('div','leise klein','Fachlexikon — allgemeine Begriffserklärung, nicht aus dem Kursskript'+(b.status!=='freigegeben'?' · ENTWURF':'')));
  const zeile=el('div'); zeile.style.cssText='display:flex;gap:8px;margin-top:8px';
  if(document.querySelector('#ct')){ const f=el('button','knopf zweit klein','Im Chat nachfragen'); f.type='button';
    f.onclick=()=>{ k.remove(); const t=$('#ct'); t.closest('details')?.setAttribute('open',''); t.value=b.frage; $('#cf').requestSubmit() }; zeile.append(f) }
  const x=el('button','knopf zweit klein','Schließen'); x.type='button'; x.onclick=()=>{ k.remove(); anker.focus() }; zeile.append(x); k.append(zeile);
  document.body.append(k);
  const r=anker.getBoundingClientRect(), w=Math.min(360, innerWidth-24);
  k.style.width=w+'px'; k.style.left=Math.max(12, Math.min(innerWidth-w-12, r.left+scrollX))+'px';
  const unten=r.bottom+scrollY+8, hoch=k.offsetHeight;
  k.style.top=(r.bottom+hoch+16>innerHeight && r.top>hoch+16 ? r.top+scrollY-hoch-8 : unten)+'px'; x.focus() }
document.addEventListener('click',ev=>{ if(!ev.target.closest('.begriffkarte,.begriff')) document.querySelectorAll('.begriffkarte').forEach(x=>x.remove()) });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') document.querySelectorAll('.begriffkarte').forEach(x=>x.remove()) });

/* Einblenden beim Scrollen — ohne clip-path (der würde den Observer blockieren), mit Zeitversatz je Zeile */
function einblenden(wurzel){
  const els=[...(wurzel||document).querySelectorAll('.einblenden:not(.da)')];
  if(!('IntersectionObserver' in window)){ els.forEach(e=>e.classList.add('da')); return }
  const io=new IntersectionObserver(es=>es.forEach(x=>{ if(x.isIntersecting){ x.target.classList.add('da'); io.unobserve(x.target) } }),{rootMargin:'0px 0px -6% 0px',threshold:0.01});
  els.forEach((e,i)=>{ e.style.transitionDelay=Math.min(i%4,3)*70+'ms'; io.observe(e) });
  setTimeout(()=>els.forEach(e=>e.classList.add('da')),2500); // Sicherheitsnetz, falls ein Element nie gemeldet wird
}
function bild(src,alt){ const i=el('img'); i.src=src+'-900.webp'; i.srcset=src+'-900.webp 900w, '+src+'-1800.webp 1800w'; i.sizes='(max-width:760px) 100vw, 50vw'; i.alt=alt||''; i.loading='lazy'; i.decoding='async'; return i }


/* Kursraum-Leiste: alles, was zum KGG-Kurs gehört, liegt hier — nicht im globalen Kopf */
const KURSRAUM={kgg:{titel:'KG-Gerät',links:[['kurs','Kursübersicht','/kurs?id=kgg'],['uebung','Gerätekarten','/uebung'],['lernkarten','Lernkarten','/lernkarten'],['fall','Fälle','/fall'],['lernpfad','Lernpfad','/lernpfad']]}};
function kursleiste(aktiv,kurs){ const K=KURSRAUM[kurs||'kgg']; const kopf=document.querySelector('.kopf'); if(!K||!kopf) return;
  const n=el('nav','kursleiste'); n.setAttribute('aria-label','Kursraum '+K.titel); n.append(el('span','kurstitel',K.titel));
  K.links.forEach(([id,t,h])=>{ const a=el('a',null,t); a.href=h; if(id===aktiv){ a.setAttribute('aria-current','page') } n.append(a) });
  kopf.after(n) }

/* Seitenkopf mit Foto für die Unterseiten des Kursraums */
function seitenkopf(kicker,titel,bildpfad){ const h=el('header','held'); h.style.minHeight='clamp(200px,28vh,300px)'; const i=el('img'); i.src=bildpfad+'-1800.webp'; i.alt='';
  const t=el('div','inhalt'); t.append(el('div','kicker',kicker), el('h1',null,titel)); h.append(i,t); return h }

/* „Zum Inhalt springen“: Ziel ist der Hauptbereich der Seite (main oder die erste Spalte des Lernrasters) */
document.addEventListener('DOMContentLoaded',()=>{
  const z=document.querySelector('#hauptinhalt')||document.querySelector('main')||document.querySelector('.raster>section');
  if(!z) return; if(!z.id) z.id='hauptinhalt'; if(!z.hasAttribute('tabindex')) z.tabIndex=-1;
  document.querySelectorAll('a.sprung').forEach(a=>a.href='#'+z.id) });
/* ---------- Customer Journey (reise): Termine/Präsenz im Kursraum, Hilfe und Konto im Kopf ---------- */
KURSRAUM.kgg.links.splice(1,0,['termine','Termine','/termine'],['praesenz','Präsenz','/praesenz']);
document.addEventListener('DOMContentLoaded',()=>{ const n=document.querySelector('.kopf nav'); if(!n||n.querySelector('.reise-nav')) return;
  const wer=n.querySelector('#wer'); [['Hilfe','/hilfe'],['Konto','/konto']].forEach(([t,h])=>{ const a=el('a','reise-nav',t); a.href=h; n.insertBefore(a,wer) }) });
