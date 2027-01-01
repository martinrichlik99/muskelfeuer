(async () => {
  try { await ladeSpeicher(); } catch (e) { document.getElementById('app').textContent = 'Der Speicher des Browsers lässt sich nicht öffnen (' + e.message + '). Im privaten Modus funktioniert die App nicht.'; return; }
  // Startdaten mit Zeit 1: jede echte Änderung ist neuer
  setzeViele([{ ...PROFIL_STANDARD }, { id: 'plan-a', typ: 'plan', name: 'Trainer A', pos: 1, wechsel: true, u: PLAN_A }, { id: 'plan-b', typ: 'plan', name: 'Trainer B', pos: 2, wechsel: true, u: PLAN_B }, { id: 'plan-kettlebell', typ: 'plan', name: 'Kettlebell', pos: 3, wechsel: false, pause: 45, fassung: 2, u: PLAN_KB }, { id: 'plan-zeus', typ: 'plan', name: 'Zeus Complex', pos: 5, wechsel: false, pause: 90, u: PLAN_ZEUS }, { id: 'plan-fullbody', typ: 'plan', name: 'Full Body', pos: 6, wechsel: false, pause: 90, u: PLAN_FULL }, { id: 'plan-flow', typ: 'plan', name: 'Kettlebell-Ablauf lernen', pos: 7, wechsel: false, pause: 60, stufen: true, u: PLAN_FLOW }, { id: 'plan-zehn', typ: 'plan', name: 'Kettlebell 8 × 10', pos: 8, wechsel: false, pause: 90, u: PLAN_ZEHN }].filter(x => !D.has(x.id)), 1);
  mischeKettlebell();
  profil = hole('profil'); laufend = await holeSonst('laufend') || null;
  await ladeVideos().catch(speicherFehler);
  baueUebungen(); male(); if (navigator.standalone) leisteUnten(); tagesSicherung().catch(speicherFehler); starteSync().catch(speicherFehler);
  const fotos = await warte(db.transaction('fotos').objectStore('fotos').getAllKeys());
  fotos.filter(id => !hole(id)?.offen).forEach(loescheFoto);
})();
// iPhone-Fehler (WebKit 313800): Vom Startbildschirm geöffnet meldet iOS die Seite oft um die Statusleiste zu kurz.
// Deshalb gilt die Bildschirmhöhe, nicht die gemeldete (in 0.9.1 kam der Zuschlag obendrauf, das schob die Leiste aus dem Bild).
// Zeichnet iOS den Streifen einmal nicht, ist von der Leiste nur der obere Rand zu sehen: Ein Tipp darauf holt sie ganz hoch.
function leisteUnten() {
  const wurzel = document.documentElement;
  let hoch = false;
  const stelle = () => {
    if (document.activeElement?.matches('input,select,textarea')) return; // die Tastatur verkürzt nur vorübergehend
    const d = screen.height - innerHeight, kurz = innerWidth === screen.width && d > 20 && d < 100;
    wurzel.classList.toggle('kurz', kurz && hoch);
    if (kurz && !hoch) wurzel.style.setProperty('--hoehe', screen.height + 'px'); else wurzel.style.removeProperty('--hoehe');
  };
  document.addEventListener('click', e => { if (!hoch && wurzel.style.getPropertyValue('--hoehe') && e.clientY > 0 && e.clientY <= innerHeight && e.target.closest('nav')) { hoch = true; stelle(); } }, true);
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
