/* Login-Knopf in den Teilnehmerbereich (Lernplattform).
   Solange die Plattform nicht in Betrieb ist, bleibt der Knopf ausgeblendet
   (Stilregel html:not(.plattform-an) …). In der lokalen Vorschau ist er sichtbar
   und zeigt auf die lokal laufende Plattform. Zum Start: PLATTFORM_LIVE = true. */
(function () {
  var PLATTFORM_LIVE = true;
  var lokal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!(lokal || PLATTFORM_LIVE)) return;
  document.documentElement.classList.add('plattform-an');
  document.querySelectorAll('a[data-plattform]').forEach(function (a) {
    a.href = '/uebersicht';
  });
})();
