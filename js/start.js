(async () => {
  try { await ladeSpeicher(); } catch (e) { document.getElementById('app').textContent = 'Der Speicher des Browsers lässt sich nicht öffnen (' + e.message + '). Im privaten Modus funktioniert die App nicht.'; return; }
  // Startdaten mit Zeit 1: jede echte Änderung ist neuer
  setzeViele([{ ...PROFIL_STANDARD }, { id: 'plan-a', typ: 'plan', name: 'Trainer A', pos: 1, wechsel: true, u: PLAN_A }, { id: 'plan-b', typ: 'plan', name: 'Trainer B', pos: 2, wechsel: true, u: PLAN_B }].filter(x => !D.has(x.id)), 1);
  profil = hole('profil'); laufend = await holeSonst('laufend') || null;
  baueUebungen(); male(); tagesSicherung().catch(speicherFehler); starteSync().catch(speicherFehler);
  const fotos = await warte(db.transaction('fotos').objectStore('fotos').getAllKeys());
  fotos.filter(id => !hole(id)?.offen).forEach(loescheFoto);
})();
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
