(async () => {
  try { await ladeSpeicher(); } catch (e) { document.getElementById('app').textContent = 'Der Speicher des Browsers lässt sich nicht öffnen (' + e.message + '). Im privaten Modus funktioniert die App nicht.'; return; }
  // Startdaten mit Zeit 1: jede echte Änderung ist neuer
  setzeViele([{ ...PROFIL_STANDARD }, { id: 'plan-a', typ: 'plan', name: 'Trainer A', pos: 1, wechsel: true, u: PLAN_A }, { id: 'plan-b', typ: 'plan', name: 'Trainer B', pos: 2, wechsel: true, u: PLAN_B }].filter(x => !D.has(x.id)), 1);
  profil = hole('profil'); laufend = await holeSonst('laufend') || null;
  baueUebungen(); male(); if (navigator.standalone) leisteUnten(); tagesSicherung().catch(speicherFehler); starteSync().catch(speicherFehler);
  const fotos = await warte(db.transaction('fotos').objectStore('fotos').getAllKeys());
  fotos.filter(id => !hole(id)?.offen).forEach(loescheFoto);
})();
// iPhone-Fehler (WebKit 313800): Vom Startbildschirm geöffnet meldet iOS die Seite um die Statusleiste zu kurz, unter der
// Leiste bleibt ein Streifen. Ob dort gezeichnet werden darf, verrät iOS nicht. Deshalb einmal ausprobieren und fragen.
async function leisteUnten() {
  const wurzel = document.documentElement, tippt = () => document.activeElement?.matches('input,select,textarea');
  let passt = await holeSonst('leiste').catch(() => null), frage = null, frist, gefragt = false;
  const fehlt = () => { const d = screen.height - innerHeight; return innerWidth === screen.width && d > 20 && d < 100 ? d : 0; };
  const stelle = () => {
    if (tippt()) return; // die Tastatur verkürzt nur vorübergehend
    const d = fehlt();
    wurzel.style.setProperty('--fehlt', (passt || frage ? d : 0) + 'px');
    wurzel.classList.toggle('kurz', !!d && passt === false);
    if (d && passt == null && !gefragt) frageNach();
  };
  const ende = wert => { clearTimeout(frist); frage?.remove(); frage = null; if (wert != null) { passt = wert; setzeSonst('leiste', wert).catch(() => {}); } stelle(); };
  function frageNach() {
    gefragt = true;
    frage = document.createElement('div'); frage.className = 'banner probe'; frage.setAttribute('role', 'status');
    frage.innerHTML = '<span>Sitzt die Leiste jetzt ganz unten und ist sie ganz zu sehen?</span><button>Ja</button><button>Nein</button>';
    const [ja, nein] = frage.querySelectorAll('button'); ja.onclick = () => ende(true); nein.onclick = () => ende(false);
    document.body.prepend(frage); frist = setTimeout(ende, 30000); stelle();
  }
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
