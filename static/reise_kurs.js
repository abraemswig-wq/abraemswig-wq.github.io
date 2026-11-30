// Customer Journey in der Kursansicht (an kurs.html angehängt): Weitermachen, Fortschritt in UE, offene Pflichtteile
(async()=>{ if((new URLSearchParams(location.search).get('id')||'kgg')!=='kgg') return;
  const ST=await holen('/api/reise/stand'); if(ST._status!==200||!ST.eingeschrieben) return;
  const m=document.querySelector('#inhalt'); if(!m) return;
  for(let i=0;i<40&&!m.querySelector('.held');i++) await new Promise(r=>setTimeout(r,100));
  if(!document.querySelector('link[href="/static/reise.css"]')){ const l=document.createElement('link'); l.rel='stylesheet'; l.href='/static/reise.css'; document.head.append(l) }
  const P=ST.pflicht||{}, LE=P.lerneinheiten||{fertig:0,gesamt:0,prozent:0};
  const box=el('section','reise-zwei'); box.style.marginBottom='18px';
  const f=el('div','karte'); f.append(el('div','kicker','Ihr Fortschritt'));
  const z=el('div','reise-fortschritt'); [[(P.ue_erreicht||0)+' / '+(P.ue_gesamt||40)+' UE',(P.ue_prozent||0)+' % · Live-Abende und Präsenztage'],[LE.prozent+' %','Lerneinheiten '+LE.fertig+' von '+LE.gesamt]].forEach(([w,t])=>{ const d=el('div'); d.append(el('b',null,w), el('span','leise klein',t)); z.append(d) });
  const b=el('div','balken'); b.style.marginTop='12px'; const i=el('i'); i.style.width=(P.ue_prozent||0)+'%'; b.append(i);
  f.append(z,b, el('p','leise klein','Auf die 40 UE zählen die Live-Online-Abende und die Präsenztage. Die Lerneinheiten bereiten sie vor und sind Pflicht für das Zertifikat.'));
  const o=el('div','karte'); o.append(el('div','kicker','Offene Pflichtteile')); const ul=el('ul','reise-liste');
  const O=P.offen||[]; if(!O.length) ul.append(el('li','erledigt','Alles erfüllt.'));
  O.slice(0,5).forEach(x=>{ const li=el('li',x.ueberfaellig?'ueberfaellig':''); li.append(el('span','ico',x.ueberfaellig?'!':'')); const d=el('div'); const a=el('a',null,x.text); a.href=x.link; d.append(a); if(x.frist_text) d.append(el('div','leise klein',x.frist_text)); li.append(d); ul.append(li) });
  if(O.length>5) ul.append(el('li','leise klein','… und '+(O.length-5)+' weitere'));
  const t=el('a',null,'Termine und Fristen →'); t.href='/termine'; t.className='klein'; o.append(ul,t);
  box.append(f,o); m.querySelector('.held').after(box);
  if(ST.weiter){ const w=el('div','reise-weiter'); const tx=el('div','was'); tx.append(el('span','leise',ST.weiter.begonnen?'Weitermachen mit':'Als Nächstes'), el('b',null,ST.weiter.text));
    const a=el('a','knopf','Weitermachen mit Einheit '+String(ST.weiter.nr).padStart(2,'0')); a.href=ST.weiter.link; w.append(tx,a); m.append(w) }
})();
