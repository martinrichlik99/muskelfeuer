// Pläne: Übersicht, neuer Plan, Bearbeiten
const satz = (id, s, von, bis) => ({ id, s, von, bis });
const PLAN_A = [satz('Barbell_Squat', 3, 5, 8), satz('Barbell_Bench_Press_-_Medium_Grip', 3, 5, 8), satz('Seated_Cable_Rows', 3, 8, 12), satz('Side_Lateral_Raise', 3, 12, 15), satz('Lying_Leg_Curls', 2, 8, 12), satz('Triceps_Pushdown', 2, 8, 12), satz('Cable_Crunch', 2, 12, 15)];
const PLAN_B = [satz('Romanian_Deadlift', 3, 8, 12), satz('Wide-Grip_Lat_Pulldown', 3, 8, 12), satz('Dumbbell_Shoulder_Press', 3, 8, 12), satz('Leg_Press', 3, 8, 12), satz('Incline_Dumbbell_Press', 3, 8, 12), satz('Standing_Calf_Raises', 3, 12, 15), satz('Dumbbell_Bicep_Curl', 2, 8, 12)];
// Für die Kettlebell daheim, etwa 30 Minuten: eigene Satzpause im Plan, start = geschätztes erstes Gewicht. Das Schwierige zuerst, solange man frisch ist
const kbPlan = l => l.map(([id, s, von, bis, start]) => ({ ...satz(id, s, von, bis), start }));
const PLAN_KB = kbPlan([['Kettlebell_Turkish_Get-Up', 2, 2, 3, 5], ['Kettlebell_Clean_and_Press', 2, 6, 8, 8], ['Goblet_Squat', 2, 10, 12, 17], ['One-Arm_Kettlebell_Row', 2, 10, 12, 17], ['Kettlebell_Deadlift', 2, 10, 12, 20], ['Kettlebell_Rear_Lunge', 2, 8, 10, 11], ['Kettlebell_Swing', 2, 12, 15, 14], ['Kettlebell_Suitcase_Carry', 2, 30, 40, 20]]);
const PLAN_ZEUS = kbPlan([['Zeus_Complex', 4, 105, 105, 8]]), PLAN_FULL = kbPlan([['Full_Body_Runde', 3, 135, 135, 8]]);
// Einmalig (0.9.9): die beiden Kettlebell-Pläne werden einer. Der erste behält seine Kennung, daran hängen Martins Videos.
// Zeitstempel nur eins höher, damit spätere Änderungen auf einem anderen Gerät gewinnen
function mischeKettlebell() {
  const a = hole('plan-kettlebell'), b = hole('plan-kettlebell-2');
  if (a && !a.fassung) setzeViele([{ ...a, name: 'Kettlebell', u: PLAN_KB, fassung: 2 }], 1);
  if (b) setzeViele([{ id: b.id, typ: 'plan', geloescht: true }], 1);
}
// Stufen: je Training nur eine davon, gezählt wird nur, was begonnen wurde
const PLAN_FLOW = kbPlan([['Flow_Stufe_1', 3, 90, 90, 2], ['Flow_Stufe_2', 3, 90, 90, 2], ['Flow_Stufe_3', 3, 90, 90, 2], ['Flow_Ganz', 3, 180, 180, 5]]);
const PLAN_ZEHN = kbPlan([['Runde_8x10', 3, 360, 360, 8]]);
const VORSCHLAG = [satz('Leg_Press', 3, 8, 12), satz('Dumbbell_Bench_Press', 3, 8, 12), satz('One-Arm_Dumbbell_Row', 3, 8, 12), satz('Seated_Leg_Curl', 3, 8, 12), satz('Side_Lateral_Raise', 3, 12, 15), satz('Hammer_Curls', 2, 8, 12), satz('Triceps_Pushdown', 2, 8, 12), satz('Cable_Crunch', 2, 12, 15)];
const bau = { offen: null, zeile: null, muskel: 'chest', suche: '' };
const planMin = p => p.stufen && p.u.length ? Math.max(...p.u.map(x => minuten([x], UEB, p.pause || profil.pause))) : minuten(p.u, UEB, p.pause || profil.pause);
const planKurz = (u, pause, stufen) => stufen ? `${mehrzahl(u.length, 'Stufe', 'Stufen')}, je Training nur eine, höchstens ${planMin({ u, pause, stufen })} Minuten` : `${mehrzahl(u.length, 'Übung', 'Übungen')}, etwa ${minuten(u, UEB, pause || profil.pause)} Minuten`;

SEITEN.plaene = () => bau.offen && hole(bau.offen) ? planbau(hole(bau.offen)) : uebersicht();

function uebersicht() {
  const dran = naechsterPlan();
  return `<div class="kopf planzeile"><h1>Deine Pläne</h1><button class="knopf" data-a="neuerPlan">Neuer Plan</button></div>
  <div class="karten">${plaene().map(p => `<article class="block karte">
   <div><div class="titel"><h2>${esc(p.name)}</h2>${p === dran ? '<span class="dran">Als Nächstes</span>' : ''}</div><p class="leise klein">${planKurz(p.u, p.pause, p.stufen)}</p></div>
   ${koerper(deckung(p.u, UEB))}
   <p class="leise klein namen">${p.u.map(x => esc(UEB[x.id].n)).join(', ')}</p>
   <div class="zwei"><button class="knopf zweit" data-a="bearbeite" data-w="${esc(p.id)}">Bearbeiten</button><button class="knopf zweit" data-a="starte" data-w="${esc(p.id)}" ${p.u.length ? '' : 'disabled'}>Starten</button></div>
  </article>`).join('') || '<div class="leer"><strong>Noch kein Plan</strong><p class="leise">Tippe auf „Neuer Plan“, der Trainer hat einen Vorschlag für dich.</p></div>'}</div>`;
}

function planbau(p) {
  const min = planMin(p), d = deckung(p.u, UEB), fehlt = GRUPPEN.filter(m => (d[m] || 0) < 1.5);
  return `<div class="bau">
  ${breit.matches ? `<aside class="bibliothek block">${bibliothek(p)}</aside>` : ''}
  <div class="kopf"><button class="zurueck" data-a="seite" data-w="plaene">Alle Pläne</button>
   <input class="planname" id="planname" data-wechsel="planname" maxlength="60" value="${esc(p.name)}" aria-label="Name des Plans"></div>
  <section class="planteil">
   <div class="uebungen">${p.u.map((x, i) => zeile(x, i, p.u.length)).join('') || '<div class="leer"><strong>Noch keine Übung</strong><p class="leise">Tippe an der Figur auf einen Muskel, dann siehst du passende Übungen.</p></div>'}</div>
   <button class="knopf dazu" data-a="uebungsblatt">Übung hinzufügen</button>
   ${videoTeil(p.id)}
   <button class="schalter" data-a="imWechsel" aria-pressed="${!!p.wechsel}"><span>Im Wechsel trainieren<span class="leise klein" style="display:block;font-weight:400">Die App schlägt diese Pläne abwechselnd vor.</span></span><i></i></button>
   <button class="loesch" data-a="planweg">Plan löschen</button>
  </section>
  <aside class="stand block">
   <div class="figurwahl">${koerper(d)}</div>
   <div><p><b class="zahl gross">${min}</b> <span class="leise">von 90 Minuten</span></p>
   <div class="balken"><i class="${min > 90 ? 'ueber' : 'zeit'}" style="width:${Math.min(100, min / 90 * 100)}%"></i></div>
   ${min > 90 ? `<p class="klein warn">${min - 90} Minuten zu lang. Nimm bei kleinen Übungen einen Satz weg.</p>` : ''}</div>
   <div class="fehlt">${fehlt.length ? `<p class="klein">Noch nicht dabei</p><div class="chips">${fehlt.map(m => `<button data-a="muskel" data-w="${m}">${NAME[m]}</button>`).join('')}</div>` : '<p class="klein gut">Alle Muskelgruppen sind dabei.</p>'}</div>
  </aside></div>`;
}

function zeile(x, i, n) {
  const e = UEB[x.id], auf = bau.zeile === i;
  return `<div class="zeile ${auf ? 'auf' : ''}" data-i="${i}">
  <button class="zkopf" data-a="zeile" data-w="${i}" aria-expanded="${auf}">${bild(e)}<span><strong>${esc(e.n)}</strong><span class="klein leise">${e.teile ? `${mehrzahl(x.s, 'Runde', 'Runden')}, ${e.teile.length} ${e.mal ? `Übungen je ${e.mal} Mal` : `Bewegungen je ${e.takt} Sekunden`}` : `${mehrzahl(x.s, 'Satz', 'Sätze')}, ${x.von === x.bis ? x.bis : `${x.von} bis ${x.bis}`} ${e.sek ? 'Sekunden' : 'Wiederholungen'}${e.je ? ' je Seite' : ''}`}</span><span class="klein">${zuletzt(x.id)}</span></span></button>
  ${auf ? `<div class="zmehr"><div class="reihe"><span>${e.teile ? 'Runden' : 'Sätze'}</span><div class="pmk"><button data-a="saetze" data-w="-1" aria-label="Ein Satz weniger">−</button><b class="zahl">${x.s}</b><button data-a="saetze" data-w="1" aria-label="Ein Satz mehr">+</button></div></div>
  ${e.teile ? '' : `<div class="wahl" role="group" aria-label="Wiederholungen">${BEREICHE.map(([t, a, b], k) => `<button data-a="bereich" data-w="${k}" aria-pressed="${x.von === a && x.bis === b}">${t}<small class="zahl">${a} bis ${b}</small></button>`).join('')}</div>`}
  <div class="drei"><button class="knopf zweit" data-a="schieb" data-w="-1" ${i ? '' : 'disabled'}>Nach oben</button><button class="knopf zweit" data-a="schieb" data-w="1" ${i < n - 1 ? '' : 'disabled'}>Nach unten</button><button class="knopf zweit" data-a="uebweg">Entfernen</button></div>
  <button class="knopf zweit" style="margin-top:8px;background:none" data-a="info" data-w="${esc(x.id)}">So geht die Übung</button></div>` : ''}
  </div>`;
}

function treffer() {
  const t = bau.suche.trim().toLowerCase();
  return Object.values(UEB).filter(e => t ? e.n.toLowerCase().includes(t) : e.p.includes(bau.muskel) && !['Ausdauer', 'Dehnen'].includes(e.m))
    .sort((a, b) => !!sitzungen(b.id).length - !!sitzungen(a.id).length || a.n.localeCompare(b.n, 'de'));
}
function trefferHtml(p) {
  const drin = new Set(p.u.map(x => x.id)), t = bau.suche.trim();
  return treffer().map(e => `<div class="treffer"><button class="guck" data-a="info" data-w="${esc(e.id)}" aria-label="${esc(e.n)} ansehen">${bild(e)}</button><button class="ersatz" data-a="${drin.has(e.id) ? 'raus' : 'dazu'}" data-w="${esc(e.id)}"><span><strong>${esc(e.n)}</strong><span class="klein">${zuletzt(e.id)}</span><span class="klein leise">${esc(e.g)}</span></span><i class="${drin.has(e.id) ? 'drin' : ''}">${drin.has(e.id) ? 'Dabei' : 'Dazu'}</i></button></div>`).join('')
    + (t ? `<button class="start" data-a="eigene"><strong>„${esc(t)}“ selbst anlegen</strong><span class="leise klein">Eigene Übung für ${NAME[bau.muskel]}, ohne Bild</span></button>` : '');
}
const bibliothek = p => `<h2>Übung hinzufügen</h2><input class="suche" id="suche" type="search" data-tippt="uebSuche" placeholder="Übung suchen" aria-label="Übung suchen" value="${esc(bau.suche)}">
 <div class="chips">${GRUPPEN.map(m => `<button data-a="muskel" data-w="${m}" aria-pressed="${!bau.suche && bau.muskel === m}">${NAME[m]}</button>`).join('')}</div><div id="treffer">${trefferHtml(p)}</div>`;

BLAETTER.uebung = () => { const p = hole(bau.offen); return blattHtml('Übung hinzufügen', `<div class="rollt">${bibliothek(p)}</div><button class="knopf" data-a="zu">Fertig, ${mehrzahl(p.u.length, 'Übung', 'Übungen')} im Plan</button>`, 'hoch'); };
BLAETTER.neuerPlan = () => blattHtml('Neuer Plan', `<h2>Neuer Plan</h2>
 <button class="start" data-a="neu" data-w="vorschlag"><strong>Vorschlag vom Trainer</strong><span class="leise klein">Ganzkörper, ${planKurz(VORSCHLAG)}. Danach tauschst du, was dir nicht gefällt.</span></button>
 <button class="start" data-a="neu" data-w="leer"><strong>Leer beginnen</strong><span class="leise klein">Muskel antippen, Übung wählen, fertig.</span></button>
 ${plaene().length ? `<h3>Oder einen Plan kopieren</h3>${plaene().map(p => `<button class="start" data-a="neu" data-w="${esc(p.id)}"><strong>${esc(p.name)}</strong><span class="leise klein">${planKurz(p.u, p.pause, p.stufen)}</span></button>`).join('')}` : ''}
 <button class="knopf zweit" style="margin-top:18px" data-a="zu">Abbrechen</button>`);

const aendere = f => { const p = structuredClone(hole(bau.offen)); f(p.u, p); setze(p); };
const mitZurueck = (text, f) => { const alt = hole(bau.offen); f(); melde(text, () => { setze(alt); bau.offen = alt.id; }); };
const verschiebe = (von, nach) => aendere(u => u.splice(nach, 0, u.splice(von, 1)[0]));
const zuPlan = id => { Object.assign(bau, { offen: id, zeile: null, suche: '' }); zustand.blatt = null; oben(); };

Object.assign(FELD, {
  planname: v => { if (v.trim()) aendere((_, p) => p.name = v.trim()); },
  uebSuche: v => { bau.suche = v; document.getElementById('treffer').innerHTML = trefferHtml(hole(bau.offen)); }
});
Object.assign(tun, {
  neuerPlan: () => zeige('neuerPlan'),
  uebungsblatt: () => zeige('uebung'),
  bearbeite: zuPlan,
  neu: w => {
    const q = w === 'vorschlag' ? { name: 'Ganzkörper', u: VORSCHLAG } : w === 'leer' ? { name: 'Neuer Plan', u: [] } : { name: hole(w).name + ' Kopie', u: hole(w).u, pause: hole(w).pause, stufen: hole(w).stufen };
    let name = q.name, i = 2; while (plaene().some(p => p.name === name)) name = `${q.name} ${i++}`;
    zuPlan(setze({ id: neueId(), typ: 'plan', name, pos: Date.now(), wechsel: false, ...(q.pause ? { pause: q.pause } : {}), ...(q.stufen ? { stufen: true } : {}), u: structuredClone(q.u) }).id);
  },
  zeile: w => { bau.zeile = bau.zeile === +w ? null : +w; },
  saetze: w => aendere(u => { const x = u[bau.zeile]; x.s = Math.min(8, Math.max(1, x.s + +w)); }),
  bereich: w => aendere(u => { [, u[bau.zeile].von, u[bau.zeile].bis] = BEREICHE[w]; }),
  schieb: w => { verschiebe(bau.zeile, bau.zeile + +w); bau.zeile += +w; },
  uebweg: () => { mitZurueck(UEB[hole(bau.offen).u[bau.zeile].id].n + ' entfernt', () => aendere(u => u.splice(bau.zeile, 1))); bau.zeile = null; },
  dazu: w => { aendere(u => u.push(UEB[w].teile ? { ...satz(w, 2, rundeSek(UEB[w]), rundeSek(UEB[w])), start: 8 } : satz(w, istKlein(UEB[w]) ? 2 : 3, 8, 12))); },
  raus: w => { mitZurueck(UEB[w].n + ' entfernt', () => aendere(u => u.splice(u.findIndex(x => x.id === w), 1))); bau.zeile = null; },
  muskel: w => { bau.muskel = w; bau.suche = ''; if (!breit.matches) zeige('uebung'); },
  eigene: () => {
    const e = setze({ id: 'ue:' + neueId(), typ: 'uebung', n: bau.suche.trim(), m: 'Eigene', g: 'Eigene Übung', s: [], pm: [bau.muskel], sm: [] });
    baueUebungen(); bau.suche = ''; tun.dazu(e.id);
  },
  imWechsel: () => aendere((_, p) => { p.wechsel = !p.wechsel; }),
  planweg: () => { mitZurueck(hole(bau.offen).name + ' gelöscht', () => loesche(bau.offen)); bau.offen = null; oben(); }
});

document.addEventListener('click', e => { const m = e.target.closest('.figurwahl [data-m]')?.dataset.m; if (GRUPPEN.includes(m)) { tun.muskel(m); male(); } });
// Ziehen mit der Maus; am Handy gibt es „Nach oben“ und „Nach unten“
let zieht = null, ebenGezogen = false;
document.addEventListener('click', e => { if (ebenGezogen) e.stopPropagation(); }, true);
const zeileBei = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.zeile');
document.addEventListener('pointerdown', e => { const r = e.target.closest('.zkopf')?.parentElement; if (r && e.pointerType === 'mouse' && e.button === 0) zieht = { r, y: e.clientY, los: false }; });
document.addEventListener('pointermove', e => {
  if (!zieht || (!zieht.los && Math.abs(e.clientY - zieht.y) < 8)) return;
  zieht.los = true; zieht.r.classList.add('gezogen');
  document.querySelector('.zeile.ziel')?.classList.remove('ziel'); zeileBei(e)?.classList.add('ziel');
});
document.addEventListener('pointerup', e => {
  const z = zieht, ziel = zeileBei(e); zieht = null;
  if (!z?.los) return;
  ebenGezogen = true; setTimeout(() => { ebenGezogen = false; });
  if (ziel && ziel !== z.r) { verschiebe(+z.r.dataset.i, +ziel.dataset.i); bau.zeile = null; }
  male();
});
