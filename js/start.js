(async () => {
  try { await ladeSpeicher(); } catch (e) { document.getElementById('app').textContent = 'Der Speicher des Browsers lässt sich nicht öffnen (' + e.message + '). Im privaten Modus funktioniert die App nicht.'; return; }
  // Startdaten mit Zeit 1: jede echte Änderung ist neuer
  setzeViele([{ ...PROFIL_STANDARD }, { id: 'plan-a', typ: 'plan', name: 'Trainer A', pos: 1, wechsel: true, u: PLAN_A }, { id: 'plan-b', typ: 'plan', name: 'Trainer B', pos: 2, wechsel: true, u: PLAN_B }].filter(x => !D.has(x.id)), 1);
  profil = hole('profil'); laufend = await holeSonst('laufend') || null;
  baueUebungen(); male(); tagesSicherung().catch(speicherFehler); starteSync().catch(speicherFehler);
  const fotos = await warte(db.transaction('fotos').objectStore('fotos').getAllKeys());
  fotos.filter(id => !hole(id)?.offen).forEach(loescheFoto);
})();
// iPhone-Fehler in Apps vom Startbildschirm: Nach der ersten Tastatur bleibt die Seite um die Höhe der Statusleiste zu kurz,
// unter der Leiste klafft ein Streifen. Einmal aus- und einblenden lässt iOS neu messen.
if (navigator.standalone) {
  let faellig = true, uhr;
  const tippt = () => document.activeElement?.matches('input,select,textarea');
  const pruefe = () => {
    if (!faellig || tippt() || document.hidden || document.getElementById('video') || innerWidth !== screen.width || innerHeight >= screen.height - 4) return;
    faellig = false; // nur ein Versuch je Tastatur
    const rollt = [...document.querySelectorAll('main,.blatt,.rollt,.bibliothek')].map(x => [x, x.scrollTop]);
    document.body.style.display = 'none'; void document.body.offsetHeight; document.body.style.display = '';
    rollt.forEach(([x, y]) => { x.scrollTop = y; });
  };
  const bald = () => { clearTimeout(uhr); uhr = setTimeout(pruefe, 200); };
  document.addEventListener('focusin', () => { if (tippt()) faellig = true; });
  document.addEventListener('focusout', bald); document.addEventListener('click', bald); document.addEventListener('visibilitychange', bald);
  visualViewport?.addEventListener('resize', bald); bald();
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
