/* Filmstreifen „So läuft der Kurs“: macht aus der Folienliste eine Bühne, Folie für Folie.
   Ohne JavaScript bleibt die Liste lesbar (Suchmaschinen, KI-Sammler, Screenreader). */
(function () {
  var f = document.querySelector('.film');
  if (!f) return;
  var liste = f.querySelector('.film__folien'), folien = [].slice.call(f.querySelectorAll('.film__folie'));
  if (folien.length < 2) return;
  var b = document.createElement('div'); b.className = 'film__buehne';
  b.setAttribute('role', 'region'); b.setAttribute('aria-roledescription', 'Bildfolge'); b.setAttribute('aria-label', 'So läuft der Kurs');
  liste.parentNode.insertBefore(b, liste); b.appendChild(liste);
  var balken = document.createElement('div'); balken.className = 'film__balken';
  folien.forEach(function () { var i = document.createElement('i'); i.appendChild(document.createElement('b')); balken.appendChild(i); });
  var nr = document.createElement('div'); nr.className = 'film__nr'; nr.setAttribute('aria-hidden', 'true');
  function knopf(cls, label, text) { var x = document.createElement('button'); x.type = 'button'; x.className = cls; x.setAttribute('aria-label', label); if (text) x.textContent = text; return x; }
  var l = knopf('film__tipp film__tipp--l', 'Vorheriges Bild'), r = knopf('film__tipp film__tipp--r', 'Nächstes Bild');
  var st = document.createElement('div'); st.className = 'film__steuer';
  var zb = knopf('', 'Zurück', '←'), wb = knopf('', 'Weiter', '→'); st.appendChild(zb); st.appendChild(wb);
  [balken, nr, l, r, st].forEach(function (x) { b.appendChild(x); });
  f.classList.add('film--an');
  var i = 0;
  function zeige(n) {
    i = Math.max(0, Math.min(folien.length - 1, n));
    folien.forEach(function (x, k) { x.classList.toggle('an', k === i); x.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    [].forEach.call(balken.children, function (x, k) { x.className = k < i ? 'fertig' : k === i ? 'jetzt' : ''; });
    nr.textContent = (i < 9 ? '0' : '') + (i + 1); zb.disabled = i === 0; wb.disabled = i === folien.length - 1;
    var img = folien[i].querySelector('img'), nx = folien[i + 1] && folien[i + 1].querySelector('img');
    if (img) img.loading = 'eager'; if (nx) nx.loading = 'eager';
  }
  l.onclick = zb.onclick = function () { zeige(i - 1); };
  r.onclick = wb.onclick = function () { zeige(i + 1); };
  var x0 = null;
  b.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  b.addEventListener('pointerup', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 50) zeige(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  b.tabIndex = 0;
  b.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') zeige(i + 1); if (e.key === 'ArrowLeft') zeige(i - 1); });
  zeige(0);
})();
