(async () => {
  try { await ladeSpeicher(); } catch (e) { document.getElementById('app').textContent = 'Der Speicher des Browsers lässt sich nicht öffnen (' + e.message + '). Im privaten Modus funktioniert die App nicht.'; return; }
  // Startdaten mit Zeit 1: jede echte Änderung ist neuer
  setzeViele([{ ...PROFIL_STANDARD }, { id: 'plan-a', typ: 'plan', name: 'Trainer A', pos: 1, wechsel: true, u: PLAN_A }, { id: 'plan-b', typ: 'plan', name: 'Trainer B', pos: 2, wechsel: true, u: PLAN_B }].filter(x => !D.has(x.id)), 1);
  profil = hole('profil'); laufend = await holeSonst('laufend') || null;
  baueUebungen(); male(); if (navigator.standalone) leisteUnten(); tagesSicherung().catch(speicherFehler); starteSync().catch(speicherFehler);
  const fotos = await warte(db.transaction('fotos').objectStore('fotos').getAllKeys());
  fotos.filter(id => !hole(id)?.offen).forEach(loescheFoto);
})();
// iPhone-Fehler (WebKit 313800): Vom Startbildschirm geöffnet meldet iOS die Seite um die Statusleiste zu kurz. Mal ist der Streifen
// darunter sichtbar, mal nicht, messen lässt sich das nicht. Bedienbares bleibt deshalb immer innerhalb der gemeldeten Höhe,
// in den Streifen reicht nur die Hintergrundfarbe.
function leisteUnten() {
  const stelle = () => {
    if (document.activeElement?.matches('input,select,textarea')) return; // die Tastatur verkürzt nur vorübergehend
    const d = screen.height - innerHeight;
    document.documentElement.classList.toggle('kurz', innerWidth === screen.width && d > 20 && d < 100);
  };
  addEventListener('resize', stelle); document.addEventListener('focusout', () => setTimeout(stelle, 300));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(stelle, 300); });
  stelle();
}
let heuteWar = isoTag();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (isoTag() !== heuteWar) { if (zustand.tag === heuteWar) zustand.tag = isoTag(); heuteWar = isoTag(); if (!zustand.blatt) male(); }
  bleibWach();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(reg => {
  const banner = () => {
    if (document.querySelector('.banner')) return;
    const b = document.createElement('div'); b.className = 'banner'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>Neue Version verfügbar</span><button>Jetzt laden</button>';
    b.querySelector('button').onclick = () => location.reload();
    document.body.prepend(b);
  };
  if (reg.waiting && navigator.serviceWorker.controller) banner();
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) banner(); }); });
});
