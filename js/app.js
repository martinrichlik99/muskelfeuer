// Gerüst: Zustand, Zeichnen, Klicks, Blätter, Startseite
const VERSION = '0.9.9';
const IMG = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const zustand = { seite: 'heute', tag: isoTag(), blatt: null, puls: [], meldung: null };
const tun = {}, BLAETTER = {}, SEITEN = {}, DATEI = {}, FELD = {};
let profil, woche = {}, vorschau = null, laufend = null;

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kg = n => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
const breit = matchMedia('(min-width:800px)');
const datumText = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(iso + 'T12:00').toLocaleDateString('de-AT', o);
const mehrzahl = (n, eins, viele) => `${kg(n)} ${n === 1 ? eins : viele}`;

const UEB = new Proxy({}, { get: (o, id) => o[id] || { id, n: 'Unbekannte Übung', m: 'Eigene', g: '', s: [], p: [], h: [] } });
const baueUebungen = () => [...UEBUNGEN, ...liste('uebung')].forEach(e => UEB[e.id] = uebungAus(e));
const ohneBild = e => !!e.keinBild || (e.id.startsWith('ue:') && !e.bildVon);
const bild = (e, n = 0, alt = '') => ohneBild(e) ? `<span class="ohnebild" aria-hidden="true">${esc(e.n[0])}</span>` : `<img crossorigin="anonymous" loading="lazy" draggable="false" src="${esc(IMG + (e.bildVon || e.id))}/${n}.jpg" alt="${esc(alt)}">`;

// ---------- Muskelkarte ----------
const hitze = m => vorschau ? Math.min(1, (vorschau[m] || 0) / 4) : Math.min(1, (woche[m] || 0) / ZIEL[m]);
const STUFEN = [[0, [72, 98, 124]], [.2, [122, 72, 58]], [.45, [205, 84, 28]], [.75, [255, 128, 32]], [1, [255, 188, 66]]];
const farbe = t => { const i = Math.max(1, STUFEN.findIndex(s => s[0] >= t)), [a, x] = STUFEN[i - 1], [b, y] = STUFEN[i]; return 'rgb(' + x.map((v, j) => Math.round(v + (y[j] - v) * (t - a) / (b - a))) + ')'; };
const koerper = (v = null) => { vorschau = v; const h = `<div class="koerper">${figur('a', 'Muskelkarte von vorne')}${figur('p', 'Muskelkarte von hinten')}</div>`; vorschau = null; return h; };
const erledigt = u => u.map(x => ({ id: x.id, s: (x.fertig || x.saetze).length }));
function berechneWoche() {
  const ab = tagPlus(isoTag(), -6);
  woche = deckung([...liste('training').filter(t => t.datum >= ab).flatMap(t => erledigt(t.u)), ...(laufend ? erledigt(laufend.u) : [])], UEB);
}

// ---------- Letzte Leistungen ----------
let sitzKarte, sitzQuelle;
function sitzungen(id) {
  const q = liste('training');
  if (q !== sitzQuelle) {
    sitzQuelle = q; sitzKarte = new Map();
    const dazu = (k, x) => sitzKarte.has(k) ? sitzKarte.get(k).push(x) : sitzKarte.set(k, [x]);
    [...q].sort((a, b) => b.start - a.start).forEach(t => t.u.forEach(x => dazu(x.id, { ...x, datum: t.datum })));
    liste('letzte').forEach(l => { if (!sitzKarte.has(l.uebId)) dazu(l.uebId, l); });
  }
  return sitzKarte.get(id) || [];
}
const satzText = (s, e) => s.kg ? `${kg(s.kg)} kg × ${s.wdh}${e?.sek ? ' s' : ''}` : `${s.wdh} ${e?.sek ? 'Sek.' : 'Wdh.'}`;
const zuletzt = id => { const l = sitzungen(id)[0]; return l ? `<em class="zahl">zuletzt ${satzText(besterSatz(l.saetze, UEB[id]), UEB[id])}${UEB[id].hilfe ? ', mit Hilfe' : ''}</em>` : '<span class="leise">noch nie gemacht</span>'; };

// ---------- Pläne im Wechsel ----------
const plaene = () => liste('plan').sort((a, b) => !!b.wechsel - !!a.wechsel || a.pos - b.pos);
const letztesTraining = () => liste('training').reduce((a, t) => !a || t.start > a.start ? t : a, null);
function naechsterPlan() {
  const w = plaene().filter(p => p.wechsel && p.u.length), l = liste('training').filter(t => w.some(p => p.id === t.planId)).reduce((a, t) => !a || t.start > a.start ? t : a, null);
  return l ? w[(w.findIndex(p => p.id === l.planId) + 1) % w.length] : w[0] || plaene().find(p => p.u.length);
}

// ---------- Tag ----------
const essenAm = tag => liste('essen').filter(x => x.datum === tag).sort((a, b) => a.zeit - b.zeit);
const summe = l => l.filter(x => !x.offen).reduce((a, x) => ({ kcal: a.kcal + x.kcal, e: a.e + x.e, k: a.k + x.k, f: a.f + x.f }), { kcal: 0, e: 0, k: 0, f: 0 });
const satzZahl = u => u.reduce((a, x) => a + (x.fertig || x.saetze).length, 0);
function wertVon(tag) {
  const t = liste('training').filter(x => x.datum === tag);
  let anteil = t.length ? Math.min(1, Math.max(...t.map(x => satzZahl(x.u) / (x.geplant || 1)))) : null;
  if (laufend && tag === isoTag()) anteil = Math.max(anteil || 0, satzZahl(laufend.u) / laufend.u.reduce((a, x) => a + x.s, 0));
  return tageswert({ training: anteil, ...summe(essenAm(tag)) }, profil);
}
function essenKurz(tag) {
  const l = essenAm(tag), s = summe(l), offen = l.filter(x => x.offen).length;
  return `<div class="rest"><div><b class="zahl">${kg(s.kcal)}</b> <span class="leise" style="margin-left:6px">von ${kg(profil.kcal)} kcal</span></div></div>
  <div class="balken"><i style="width:${Math.min(100, s.kcal / profil.kcal * 100)}%"></i></div>
  <p class="leise klein">${kg(Math.round(s.e))} von ${kg(profil.e)} g Eiweiß${l.length > offen ? `, ${kg(Math.round(s.k))} g Kohlenhydrate, ${kg(Math.round(s.f))} g Fett` : ''}. ${offen ? `<span class="offen">${mehrzahl(offen, 'Foto', 'Fotos')} noch zu schätzen</span>` : ''}</p>`;
}

function satzDesTages(plan, heute) {
  if (laufend) return `${esc(laufend.name)} läuft.`;
  if (heute) return `${esc(heute.name)} ist geschafft.`;
  if (!plan) return 'Leg deinen ersten Plan an.';
  const kopf = `${letztesTraining()?.datum === tagPlus(isoTag(), -1) ? 'Als Nächstes' : 'Heute'} ${esc(plan.name)}.`;
  const m = [...new Set(plan.u.flatMap(x => UEB[x.id].p))].sort((a, b) => hitze(a) - hitze(b))[0];
  return !m || hitze(m) >= .5 ? kopf : `${kopf} ${NAME[m]} ${MEHRZAHL.includes(m) ? 'sind' : 'ist'} noch kalt.`;
}
SEITEN.heute = () => {
  const heute = liste('training').filter(t => t.datum === isoTag()).at(-1), plan = naechsterPlan(), wert = wertVon(isoTag()), u = laufend?.u || plan?.u || [];
  const w = liste('training').filter(t => t.datum >= tagPlus(isoTag(), -6)).length;
  return `<div class="heute">
  <div class="kopf"><div class="kopfzeile"><p class="leise">${datumText(isoTag())}</p><button class="rund nurhandy" data-a="seite" data-w="ich" aria-label="Profil und Daten"><svg viewBox="0 0 24 24">${ICON.ich}</svg></button></div><h1>${satzDesTages(plan, heute)}</h1></div>
  <div class="mitte">${koerper()}<div class="legende">kalt <i></i> glüht</div></div>
  <div class="seite" style="display:grid;gap:16px">
    ${laufend ? '<button class="knopf" data-a="seite" data-w="training">Training fortsetzen</button>' : plan ? `<button class="knopf ${heute ? 'zweit' : ''}" data-a="starte" data-w="${esc(plan.id)}">${esc(plan.name)} starten</button>` : '<button class="knopf" data-a="seite" data-w="plaene">Zu den Plänen</button>'}
    ${u.length ? `<div class="block"><h2>${heute && !laufend ? 'Als Nächstes ' : ''}${mehrzahl(u.length, 'Übung', 'Übungen')}, etwa ${minuten(u, UEB, (laufend || plan)?.pause || profil.pause)} Minuten</h2><ul class="plan">${u.map(x => `<li><span>${esc(UEB[x.id].n)}</span><span class="leise zahl">${x.fertig?.length ? `${x.fertig.length} von ${x.s} Sätzen` : mehrzahl(x.s, 'Satz', 'Sätze')}</span></li>`).join('')}</ul></div>` : ''}
    <button class="block" data-a="essentag" data-w="${isoTag()}">${essenKurz(isoTag())}</button>
    <div class="block wert"><b class="zahl">${wert ?? '–'}</b><p class="leise klein">${wert === null ? 'Tageswert. Heute ist noch nichts eingetragen, und das ist in Ordnung.' : 'Tageswert aus dem, was du heute eingetragen hast.'} ${w ? mehrzahl(w, 'Training', 'Trainings') + ' in den letzten 7 Tagen.' : ''}</p></div>
  </div></div>`;
};

// ---------- Zeichnen ----------
const ICON = { plaene: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>', heute: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 2 1 3 2 3 4 1-2 1-5 0-8z"/>', training: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>', essen: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-8c-3-1-3-9 0-10z"/>', ich: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>' };
const TITEL = { heute: 'Heute', training: 'Training', plaene: 'Pläne', essen: 'Essen', ich: 'Ich' };
const blattHtml = (titel, inhalt, klasse = '') => `<div class="schleier" data-a="zu"><div class="blatt ${klasse}" role="dialog" aria-modal="true" aria-label="${esc(titel)}" tabindex="-1">${inhalt}</div></div>`;
let gezeichnet = '', blattVorher = null;
// Solange die Maustaste (oder der Finger) gedrückt ist, nicht neu zeichnen: sonst verschwindet der Knopf vor dem Loslassen und der Klick geht verloren
let gedrueckt = false, malOffen = false;
const losgelassen = () => { gedrueckt = false; if (malOffen) setTimeout(() => { if (malOffen) male(); }); };
// Auswahllisten verschlucken das Loslassen
document.addEventListener('mousedown', e => { gedrueckt = e.button === 0 && !e.target.closest('select'); }, true);
['mouseup', 'dragend', 'contextmenu'].forEach(a => document.addEventListener(a, losgelassen, true));
addEventListener('blur', losgelassen);

function male() {
  if (gedrueckt) { malOffen = true; return; }
  malOffen = false;
  const app = document.getElementById('app'), akt = document.activeElement, alt = { ...akt?.dataset }, id = akt?.id;
  const rolle = document.querySelector('main')?.scrollTop || 0, rollt = [...document.querySelectorAll('.rollt,.bibliothek,.blatt')].map(x => x.scrollTop);
  berechneWoche();
  const reiter = Object.keys(TITEL).filter(s => s !== 'ich' || breit.matches), b = zustand.blatt;
  app.className = breit.matches ? 'mac' : 'handy';
  app.innerHTML = `<div class="app" ${b ? 'inert' : ''}><main>${SEITEN[zustand.seite]()}</main><nav aria-label="Bereiche"><span class="marke">Muskelfeuer</span>${reiter.map(s => `<button data-a="seite" data-w="${s}" ${zustand.seite === s ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[s]}</svg>${TITEL[s]}</button>`).join('')}</nav></div>${b ? BLAETTER[b.art](b) : ''}<div role="status">${zustand.meldung ? `<div class="meldung"><span>${esc(zustand.meldung.text)}</span>${zustand.meldung.zurueck ? '<button data-a="zurueckholen">Rückgängig</button>' : '<button data-a="meldungweg">OK</button>'}</div>` : ''}</div>`;
  if (gezeichnet === zustand.seite) document.querySelector('main').scrollTop = rolle;
  if (b?.art === blattVorher) document.querySelectorAll('.rollt,.bibliothek,.blatt').forEach((x, i) => x.scrollTop = rollt[i] || 0);
  const ziel = (id && document.getElementById(id)) || (alt.a && [...app.querySelectorAll(`[data-a="${alt.a}"]`)].find(x => x.dataset.w === alt.w));
  if (b && b.art !== blattVorher) app.querySelector('.blatt').focus({ preventScroll: true });
  else ziel?.focus({ preventScroll: true });
  gezeichnet = zustand.seite; blattVorher = b?.art; zustand.puls = [];
  app.querySelectorAll('[data-foto]').forEach(async i => { const d = await holeFoto(i.dataset.foto); if (d) i.src = d; });
  fuelleVideos(app); bleibWach();
}
let meldungUhr;
function melde(text, zurueck) {
  clearTimeout(meldungUhr);
  zustand.meldung = { text, zurueck };
  meldungUhr = setTimeout(() => { zustand.meldung = null; document.querySelector('.meldung')?.remove(); }, 7000);
  if (document.querySelector('main')) male();
}
const oben = () => { gezeichnet = ''; };
const zeige = (art, mehr = {}) => { zustand.blatt = { art, ...mehr }; };

Object.assign(tun, {
  seite: w => { zustand.seite = w; oben(); if (w === 'plaene') bau.offen = null; if (w === 'essen') zustand.tag = isoTag(); },
  zu: () => { stoppeScanner(); zustand.blatt = null; },
  zurueckholen: () => { zustand.meldung.zurueck(); zustand.meldung = null; },
  meldungweg: () => { zustand.meldung = null; },
  essentag: w => { zustand.seite = 'essen'; zustand.tag = w; oben(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || (b.classList.contains('schleier') && e.target !== b)) return;
  tun[b.dataset.a](b.dataset.w, b);
  male();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && zustand.blatt) { tun.zu(); male(); } });
document.addEventListener('change', async e => {
  const d = e.target.dataset;
  if (d.datei) { const f = [...e.target.files]; e.target.value = ''; if (f.length) { await DATEI[d.datei](f, e.target); male(); } }
  else if (d.wechsel) { FELD[d.wechsel](e.target.value, e.target); male(); }
});
document.addEventListener('input', e => { const d = e.target.dataset; if (d.tippt) FELD[d.tippt](e.target.value, e.target); });
breit.addEventListener('change', () => male());

// Kleine Verlaufskurve, punkte: [{datum,wert}] älteste zuerst
function kurve(punkte, einheit) {
  if (punkte.length < 2) return '<p class="leise klein">Ab zwei Einträgen siehst du hier deinen Verlauf.</p>';
  const w = punkte.map(p => p.wert), lo = Math.min(...w), hi = Math.max(...w), x = i => 8 + i / (w.length - 1) * 484, y = v => 118 - (v - lo) / (hi - lo || 1) * 90, d = i => datumText(punkte[i].datum, { day: 'numeric', month: 'short' });
  return `<svg class="kurve" viewBox="0 0 500 150" role="img" aria-label="Verlauf von ${kg(w[0])} auf ${kg(w.at(-1))} ${einheit}"><polyline points="${w.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="#eff4f8" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(w.length - 1)}" cy="${y(w.at(-1))}" r="6" fill="#eff4f8"/><text x="8" y="146">${d(0)}, ${kg(w[0])} ${einheit}</text><text x="492" y="146" text-anchor="end">${d(w.length - 1)}, ${kg(w.at(-1))} ${einheit}</text></svg>`;
}
