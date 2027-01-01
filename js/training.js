// Training: Einheit führen, Übung tauschen, Verlauf
const minSek = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const uhrText = () => minSek(Math.max(0, Math.ceil((laufend.pauseBis - Date.now()) / 1000)));
const seitText = () => `seit ${Math.floor(Math.max(0, Date.now() - laufend.start) / 60000)} Min.`;
const AUFWAERMPAUSE = 90;
// Ein Plan kann eine eigene Satzpause haben, dann gilt sie statt der allgemeinen
const laufPause = () => laufend.pause || profil.pause;
// Der Ton braucht eine Berührung, deshalb wird er hier schon geweckt
function pausiere(sek, warm = false) {
  laufend.pauseAb = Date.now(); laufend.pauseBis = laufend.pauseAb + sek * 1000; laufend.pauseWarm = warm;
  ton ||= new AudioContext(); ton.resume();
}
const sichereLauf = () => setzeSonst('laufend', laufend).catch(() => {});
const akt = () => laufend.u[laufend.i];
let ton, wach = null, wachFragt = false;

function eintrag(x) {
  const v = vorschlag(x, UEB[x.id], sitzungen(x.id));
  if (x.start && !sitzungen(x.id).length) { v.kg = x.start; v.grund = `Geschätztes Startgewicht. Es passt, wenn du ${UEB[x.id].mal ? 'alle 8 Übungen sauber schaffst' : UEB[x.id].sek ? 'die Zeit gerade sauber schaffst' : 'am Ende noch etwa 2 schaffen würdest'}.`; }
  return { id: x.id, s: x.s, von: x.von, bis: x.bis, kg: v.saetze[0]?.kg ?? v.kg, wdh: v.saetze[0]?.wdh ?? v.wdh, vor: v.saetze, grund: v.grund, fertig: [] };
}
// Dort weitermachen, wo zuletzt geübt wurde
function letzteStufe(p) {
  const t = liste('training').filter(x => x.planId === p.id).sort((a, b) => b.start - a.start)[0];
  return Math.max(0, p.u.findIndex(x => x.id === t?.u.at(-1)?.id));
}
// Läuft bei jedem Zeichnen, fragt aber nur, wenn die Sperre fehlt
async function bleibWach() {
  const soll = () => laufend && zustand.seite === 'training' && !document.hidden;
  if (soll() && !wachFragt && (!wach || wach.released)) {
    wachFragt = true;
    try { wach = await navigator.wakeLock?.request('screen') || null; } catch { /* Akku schwach: Bildschirm darf ausgehen */ }
    wachFragt = false;
  }
  if (!soll() && wach) { wach.release().catch(() => {}); wach = null; }
}

SEITEN.training = () => laufend ? einheit() : ohneEinheit();

function ohneEinheit() {
  const p = naechsterPlan(), t = [...liste('training')].sort((a, b) => b.start - a.start);
  return `<div class="stapel" style="max-width:760px"><h1>Training</h1>
  ${p ? `<button class="knopf" data-a="starte" data-w="${esc(p.id)}">${esc(p.name)} starten</button>` : ''}
  <button class="knopf zweit" data-a="seite" data-w="plaene">Anderen Plan wählen</button>
  <div class="block"><h2>Bisher gemacht</h2>${t.map(x => `<button class="posten" data-a="einheit" data-w="${esc(x.id)}"><span><strong>${esc(x.name)}</strong><small>${datumText(x.datum, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</small></span><span class="leise klein zahl">${mehrzahl(satzZahl(x.u), 'Satz', 'Sätze')}${x.dauer ? `<br>${Math.round(x.dauer / 60)} Min.` : ''}</span></button>`).join('') || '<p class="leise" style="margin-top:10px">Nach dem ersten Training steht es hier.</p>'}</div></div>`;
}

// Verschwindet nach dem ersten Arbeitssatz
function aufwaermen(x, e) {
  const l = aufwaermsaetze(e, x.kg);
  return l.length ? `<div class="warm" role="group" aria-label="Aufwärmsätze, zählen nicht mit"><span class="leise">Aufwärmen</span>${l.map((s, i) => `<button class="zahl" data-a="warm" data-w="${i}" aria-pressed="${!!x.warm?.[i]}"><i aria-hidden="true"></i>${s.kg ? `${kg(s.kg)} kg × ${s.wdh}` : `locker × ${s.wdh}`}</button>`).join('')}</div>` : '';
}
// Timer für eine Übung aus mehreren Teilen: laufend.takt = Beginn des ersten Teils, davor 5 Sekunden zum Aufnehmen
const VORLAUF = 5;
// Bei e.mal läuft nichts von selbst weiter: laufend.teil ist die Übung, laufend.takt ihr Beginn nach der Pause
const taktStand = e => { const t = (Date.now() - laufend.takt) / 1000; if (e.mal) return { i: laufend.teil, vor: t < 0, halb: false, rest: t < 0 ? Math.ceil(-t) : Math.floor(t) }; const i = Math.floor(t / e.takt); return { i: Math.max(-1, i), halb: t >= 0 && !!UEB[e.teile[i]]?.halb && t % e.takt >= e.takt / 2, rest: Math.max(1, Math.ceil(t < 0 ? -t : (i + 1) * e.takt - t)) }; };
// Nur bei Lernübungen: die Schritte der laufenden Bewegung zum Mitlesen, im Vorlauf schon die der ersten
const anleitung = (e, i) => (e.insta || e.mal) && e.teile[i] ? `${e.mal && !ohneBild(UEB[e.teile[i]]) ? `<button class="taktbild" data-a="info" data-w="${e.teile[i]}" aria-label="So geht ${esc(UEB[e.teile[i]].n)}">${bild(UEB[e.teile[i]], 0)}${bild(UEB[e.teile[i]], 1)}</button>` : ''}<ol class="schritte taktschritte">${UEB[e.teile[i]].s.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : '';
// Stufenplan: geplant ist nur, was begonnen wurde
const geplant = () => (laufend.stufen ? laufend.u.filter((x, i) => x.fertig.length || (i === laufend.i && !satzZahl(laufend.u))) : laufend.u).reduce((a, x) => a + x.s, 0);
function taktListe(x, e) {
  const t = laufend.takt ? taktStand(e) : null;
  return `<div class="takt" id="takt">${t ? `<p class="taktjetzt"><b class="zahl">${t.rest}</b><strong>${t.i < 0 ? 'Kettlebell aufnehmen' : e.mal && t.vor ? `${t.i ? 'Pause' : 'Kettlebell aufnehmen'}, gleich:<br>` + esc(UEB[e.teile[t.i]].n) : esc(UEB[e.teile[t.i]]?.n || '')}${e.mal ? `<small>${e.mal} Mal, Übung ${t.i + 1} von ${e.teile.length}</small>` : ''}${t.halb ? `<small>${esc(UEB[e.teile[t.i]].halb)}</small>` : ''}</strong></p>${anleitung(e, Math.max(0, t.i))}` : ''}
  ${e.mal && t ? `<p class="leise klein danach">${e.teile[t.i + 1] ? `Danach: ${esc(UEB[e.teile[t.i + 1]].n)}` : 'Letzte Übung der Runde'}</p>` : e.teile.map((id, i) => `<button data-a="info" data-w="${id}" class="${t && i < t.i ? 'weg' : ''}" ${t && i === t.i ? 'aria-current="step"' : ''} aria-label="So geht ${esc(UEB[id].n)}"><span>${i + 1}. ${esc(UEB[id].n)}</span><span class="zahl">${e.mal ? `${e.mal} ×` : `${e.takt} s`}</span></button>`).join('')}</div>`;
}
function piep(...wann) {
  if (ton) wann.forEach(t => { const o = ton.createOscillator(), g = ton.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g).connect(ton.destination); o.start(ton.currentTime + t); o.stop(ton.currentTime + t + .15); });
}
let taktTeil = null;
setInterval(() => {
  if (!laufend?.takt) { taktTeil = null; return; }
  const x = akt(), e = UEB[x.id], { i, halb, vor } = taktStand(e), teil = i + (halb || vor ? .5 : 0);
  if (i >= e.teile.length) {
    // War die App lange zu, zählt die Runde nicht
    const zuSpaet = Date.now() - laufend.takt > (rundeSek(e) + 20) * 1000;
    laufend.takt = 0; piep(0, .25);
    if (zuSpaet) { sichereLauf(); melde('Runde nicht gezählt, die App war zu.'); } else { x.wdh = rundeSek(e); laufend.korr = null; tun.satz(); male(); }
    return;
  }
  if (taktTeil !== null && teil !== taktTeil && !vor) piep(0);
  taktTeil = teil;
  const el = document.getElementById('takt'); if (el) { const h = taktListe(x, e); if (el.outerHTML !== h && !gedrueckt) {
    // Nur die Zahl tauschen, solange sonst alles gleich ist: sonst flackern die Bilder
    const b = el.querySelector('.taktjetzt b'), rest = taktStand(e).rest; if (b) b.textContent = rest;
    if (el.outerHTML !== h) { if (e.mal) male(); else el.outerHTML = h; }
  } }
}, 250);
// Steht immer da, damit beim Start der Pause nichts verrutscht
const pausenLeiste = () => laufend.pauseBis > Date.now()
  ? `<div class="pause"><button class="dauer" data-a="pausenwahl" aria-label="Pausenlänge ändern">Pause <span class="zahl" id="uhr">${uhrText()}</span></button><button data-a="weiter">Pause beenden</button></div>`
  : `<div class="pause"><span>Satzpause</span><button class="zahl" data-a="pausenwahl" aria-label="Pausenlänge ändern, jetzt ${minSek(pauseFuer(UEB[akt().id], laufPause()))} Minuten">${minSek(pauseFuer(UEB[akt().id], laufPause()))} Min.</button></div>`;
function einheit() {
  const x = akt(), e = UEB[x.id], alle = x.fertig.length >= x.s, k = laufend.korr, offen = !laufend.stufen && laufend.u.some(y => y.fertig.length < y.s && y !== x);
  return `<div class="training ${e.teile ? 'mittakt' : ''} ${laufend.takt ? 'laeuft' : ''}">
  <div class="liste"><h2 style="padding:0 14px 10px">${esc(laufend.name)}</h2>${laufend.u.map((y, i) => `<button data-a="gehe" data-w="${i}" class="${y.fertig.length >= y.s ? 'voll' : ''}" ${i === laufend.i ? 'aria-current="step"' : ''}>${esc(UEB[y.id].n)}<small>${y.fertig.length} von ${y.s} Sätzen</small></button>`).join('')}</div>
  <div class="uebkopf"><div><div class="blaettern leise klein"><button data-a="gehe" data-w="${laufend.i - 1}" aria-label="Vorige Übung" ${laufend.i ? '' : 'disabled'}>‹</button><button class="zahl" data-a="uebungen" aria-label="Alle Übungen, jetzt ${laufend.i + 1} von ${laufend.u.length}">${laufend.i + 1} von ${laufend.u.length}</button><button data-a="gehe" data-w="${laufend.i + 1}" aria-label="Nächste Übung ansehen" ${laufend.i < laufend.u.length - 1 ? '' : 'disabled'}>›</button><span class="zahl" id="seit">${seitText()}</span></div><h1>${esc(e.n)}</h1></div><button class="knopf zweit" style="width:auto" data-a="beenden">Beenden</button></div>
  ${e.teile ? taktListe(x, e) : `<div class="neben"><button class="bild" data-a="info" data-w="${esc(x.id)}" aria-label="So geht ${esc(e.n)}">${bild(e, 0)}${ohneBild(e) ? '' : bild(e, 1)}</button>${koerper()}</div>`}
  ${e.teile || x.fertig.length || (laufend.pause && laufend.i) ? '' : aufwaermen(x, e)}
  <div class="saetze zahl">${Array.from({ length: Math.max(x.s, x.fertig.length) }, (_, i) => x.fertig[i] ? `<button class="fertig ${k === i ? 'korr' : ''}" data-a="korrigiere" data-w="${i}" aria-label="Satz ${i + 1} ändern, ${satzText(x.fertig[i], e)}">${kg(x.fertig[i].kg)} ${e.teile ? 'kg' : `× ${x.fertig[i].wdh}`}</button>` : `<span class="${i === x.fertig.length ? 'jetzt' : ''}">${e.teile ? 'Runde' : 'Satz'} ${i + 1}</span>`).join('')}</div>
  <div class="stell ${e.teile ? 'eins' : ''}"><div><label class="leise klein" for="kg">${e.hilfe ? "Kilo Unterstützung" : "Kilo"}</label><input id="kg" inputmode="decimal" autocomplete="off" data-tippt="satzKg" value="${kg(x.kg)}"><div class="pm"><button data-a="kg" data-w="-1" aria-label="Weniger Kilo">−</button><button data-a="kg" data-w="1" aria-label="Mehr Kilo">+</button></div></div>
  ${e.teile ? '' : `<div><label class="leise klein" for="wdh">${e.sek ? 'Sek.' : 'Wdh.'}${e.je ? ' je Seite' : ''}, ${e.je ? '' : 'Ziel '}${x.von === x.bis ? x.bis : `${x.von} bis ${x.bis}`}</label><input id="wdh" inputmode="numeric" autocomplete="off" data-tippt="satzWdh" value="${x.wdh}"><div class="pm"><button data-a="wdh" data-w="-1" aria-label="Eine Wiederholung weniger">−</button><button data-a="wdh" data-w="1" aria-label="Eine Wiederholung mehr">+</button></div></div>`}</div>
  <p class="leise klein">${esc(x.grund)}</p>
  ${pausenLeiste()}
  ${k != null ? `<button class="knopf" data-a="satz">Satz ${k + 1} ändern</button><button class="knopf zweit" data-a="satzweg">Satz ${k + 1} löschen</button>`
    : alle ? `<button class="knopf" data-a="${offen ? 'naechste' : 'beenden'}">${offen ? 'Nächste Übung' : 'Training abschließen'}</button>` : e.mal && laufend.takt ? `<button class="knopf" data-a="taktweiter">${taktStand(e).vor ? 'Pause überspringen' : 'Fertig'}</button>` : e.teile ? `<button class="knopf" data-a="${laufend.takt ? 'taktstopp' : 'taktstart'}">${laufend.takt ? 'Runde abbrechen' : `Runde ${x.fertig.length + 1} starten`}</button>` : `<button class="knopf" data-a="satz">Satz ${x.fertig.length + 1} fertig</button>`}
  <div class="zwei">${alle ? (e.teile ? '<button class="knopf zweit" data-a="taktstart">Noch eine Runde</button>' : '<button class="knopf zweit" data-a="satz">Satz anhängen</button>') : e.mal && laufend.takt ? '<button class="knopf zweit" data-a="taktstopp">Abbrechen</button>' : '<button class="knopf zweit" data-a="tausch">Übung tauschen</button>'}<button class="knopf zweit" data-a="naechste">${alle ? 'Weiter' : 'Später machen'}</button></div>
  ${e.insta && !laufend.takt ? `<a class="knopf zweit" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/reel/${e.insta}/">Video auf Instagram ansehen</a>` : ''}
  ${e.teile && !laufend.takt ? videoTeil(x.id) : ''}</div>`;
}

BLAETTER.tausch = b => {
  const x = akt(), m = UEB[x.id].p[0], imPlan = new Set(laufend.u.map(y => y.id)), frei = Object.values(UEB).filter(e => !imPlan.has(e.id) && !['Ausdauer', 'Dehnen'].includes(e.m));
  const passt = frei.filter(e => e.p.includes(m)); if (passt.length < 4) passt.push(...frei.filter(e => e.h.includes(m) && !passt.includes(e)));
  const plan = e => plaene().find(p => p.id !== laufend.planId && p.u.some(y => y.id === e.id)), meine = passt.filter(plan), rest = passt.filter(e => !plan(e)).sort((a, c) => !!sitzungen(c.id).length - !!sitzungen(a.id).length);
  const zeile = e => { const p = plan(e), l = sitzungen(e.id)[0]; return `<button class="ersatz" data-a="nimm" data-w="${esc(e.id)}">${bild(e)}<span><strong>${esc(e.n)}</strong>${l ? `<em class="zahl">${l.saetze.length} × ${besterSatz(l.saetze, e).wdh} mit ${kg(besterSatz(l.saetze, e).kg)} kg${e.hilfe ? ' Hilfe' : ''}</em><br>` : ''}<span class="leise klein">${p ? `aus „${esc(p.name)}“` : l ? 'schon gemacht' : 'Noch nie gemacht'}</span></span></button>`; };
  return blattHtml('Übung tauschen', `<h2>${esc(UEB[x.id].n)} tauschen</h2>
  ${hole(laufend.planId) ? `<div class="wahl"><button data-a="dauer" data-w="" aria-pressed="${!b.immer}">Nur heute</button><button data-a="dauer" data-w="1" aria-pressed="${!!b.immer}">Immer im Plan</button></div>` : ''}
  ${meine.length ? `<h3>Aus deinen anderen Plänen</h3>${meine.map(zeile).join('')}` : ''}
  ${rest.length ? `<h3>Aus der Bibliothek</h3>${rest.slice(0, 12).map(zeile).join('')}` : ''}
  <button class="knopf zweit" style="margin-top:18px" data-a="zu">Abbrechen</button>`);
};
// Zurückblättern: alle Übungen dieser Einheit mit den gemachten Sätzen
BLAETTER.uebungen = () => blattHtml('Alle Übungen', `<h2>${esc(laufend.name)}</h2>
  ${laufend.u.map((y, i) => `<button class="posten" data-a="gehe" data-w="${i}" ${i === laufend.i ? 'aria-current="step"' : ''}><span><strong>${i + 1}. ${esc(UEB[y.id].n)}</strong><small class="zahl">${y.fertig.map(s => satzText(s, UEB[y.id])).join(', ') || 'Noch kein Satz'}</small></span><span class="leise klein zahl">${y.fertig.length} von ${y.s}</span></button>`).join('')}
  ${videosVon(laufend.planId).length ? `<h3>Videos zum Plan</h3>${videoReihe(laufend.planId)}` : ''}
  <button class="knopf zweit" style="margin-top:14px" data-a="zu">Schließen</button>`);
BLAETTER.pause = () => blattHtml('Pausenlänge', `<h2>Pause zwischen den Sätzen</h2><div class="stapel">
  <div class="wahl pausen">${(laufend.pause ? [45, ...PAUSEN] : PAUSEN).map(s => `<button class="zahl" data-a="pause" data-w="${s}" aria-pressed="${laufPause() === s}">${minSek(s)}</button>`).join('')}${laufend.pause ? '' : `<button data-a="pause" data-w="0" aria-pressed="${!profil.pause}">Nach Übung</button>`}</div>
  <p class="leise klein">${laufend.pause ? `Gilt nur für den Plan „${esc(laufend.name)}“, auch beim nächsten Mal.</p>` : `Gilt für alle Übungen, auch in der nächsten Einheit. „Nach Übung“ heißt 2:00 bei großen und 1:15 bei kleinen Übungen. Nach Aufwärmsätzen sind es immer ${minSek(AUFWAERMPAUSE)}.</p>`}
  <button class="knopf zweit" data-a="zu">Schließen</button></div>`);
BLAETTER.info = b => {
  const e = UEB[b.id], v = sitzungen(b.id).filter(s => s.datum).slice(0, 20).reverse().map(s => ({ datum: s.datum, wert: besterSatz(s.saetze, e).kg })), eigen = ohneBild(e);
  return blattHtml(e.n, `<h2>${esc(e.n)}</h2><div class="stapel">${eigen ? '' : `<div class="ablauf">${[0, 1].map(i => `<figure>${bild(e, i, `${e.n}, Position ${i + 1}`)}<figcaption>Position ${i + 1}</figcaption></figure>`).join('')}</div>`}
  <p class="klein"><strong>${e.p.map(m => NAME[m]).join(', ')}</strong>${e.h.length ? `<span class="leise">, hilft mit: ${e.h.map(m => NAME[m]).join(', ')}</span>` : ''}<br><span class="leise">${esc(e.g)}</span></p>
  ${e.teile ? `<ol class="schritte">${e.teile.map(id => `<li><strong>${esc(UEB[id].n)}</strong>, ${e.mal ? `${e.mal} Mal` : `${e.takt} Sekunden`}</li>`).join('')}</ol>` : ''}
  ${e.s.length ? `<ol class="schritte">${e.s.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
  ${e.insta ? `<a class="knopf zweit" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/reel/${e.insta}/">Video auf Instagram ansehen</a>` : `<a class="knopf zweit" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/${e.yt ? `watch?v=${e.yt}` : `results?search_query=${encodeURIComponent(e.n + ' richtige Ausführung')}`}">${e.yt ? 'Video auf YouTube ansehen' : 'Bewegung auf YouTube suchen'}</a>`}
  <h3 style="margin:0">Dein Verlauf</h3><p class="klein">${zuletzt(b.id)}</p>${v.some(p => p.wert) ? kurve(v, 'kg') : ''}
  ${videoTeil(b.id, '')}
  <button class="knopf zweit" data-a="zu">Schließen</button></div>`);
};
BLAETTER.beenden = () => {
  const n = satzZahl(laufend.u), g = geplant();
  return blattHtml('Training beenden', `<h2>${n >= g ? 'Alles geschafft' : `${n} von ${g} Sätzen gemacht`}</h2><div class="stapel">
  <p class="leise">${n ? 'Gespeichert wird, was du gemacht hast. Fehlende Übungen sind kein Problem.' : 'Du hast noch keinen Satz eingetragen.'}</p>
  ${n ? '<button class="knopf" data-a="speichere">Training speichern</button>' : ''}
  <button class="knopf zweit" data-a="zu">Weiter trainieren</button><button class="loesch" data-a="verwirf">Training verwerfen</button></div>`);
};
BLAETTER.geschafft = b => { const t = hole(b.id); return blattHtml('Geschafft', `<h2>${esc(t.name)} ist geschafft</h2><div class="stapel">
  <div class="koerper" style="height:240px">${koerper(deckung(erledigt(t.u), UEB)).replace(/^<div[^>]*>|<\/div>$/g, '')}</div>
  <p>${mehrzahl(satzZahl(t.u), 'Satz', 'Sätze')} in ${mehrzahl(Math.max(1, Math.round(t.dauer / 60)), 'Minute', 'Minuten')}.</p>
  ${b.mehr.length ? `<div><strong>Stärker als beim letzten Mal</strong>${b.mehr.map(m => `<p class="dran">${esc(m)}</p>`).join('')}</div>` : ''}
  <button class="knopf" data-a="seite2">Fertig</button></div>`); };
BLAETTER.einheit = b => { const t = hole(b.id); return blattHtml(t.name, `<h2>${esc(t.name)}</h2><p class="leise">${datumText(t.datum, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${t.dauer ? `, ${mehrzahl(Math.max(1, Math.round(t.dauer / 60)), 'Minute', 'Minuten')}` : ''}</p>
  ${t.u.map(x => `<div class="posten"><span><strong>${esc(UEB[x.id].n)}</strong><small class="zahl">${x.saetze.map(s => satzText(s, UEB[x.id])).join(', ')}</small></span></div>`).join('')}
  <div class="stapel" style="margin-top:14px"><button class="knopf zweit" data-a="zu">Schließen</button><button class="loesch" data-a="einheitweg" data-w="${esc(t.id)}">Training löschen</button></div>`); };

const beiAkt = f => { f(akt()); sichereLauf(); };
Object.assign(FELD, {
  satzKg: v => beiAkt(x => x.kg = Math.min(999, Math.max(0, zahl(v)))),
  satzWdh: v => beiAkt(x => x.wdh = Math.min(999, Math.max(0, Math.round(zahl(v)))))
});
function setzeNaechsten(x) { const v = x.vor[x.fertig.length]; if (v) { x.kg = v.kg; x.wdh = v.wdh; } }
Object.assign(tun, {
  starte: w => {
    zustand.seite = 'training'; oben(); zustand.blatt = null;
    if (laufend) { if (laufend.planId !== w) melde(`${laufend.name} läuft noch. Beende es zuerst.`); return; }
    const p = hole(w);
    if (!p.u.length) { zustand.seite = 'plaene'; return melde('In diesem Plan ist noch keine Übung.'); }
    laufend = { start: Date.now(), planId: p.id, name: p.name, ...(p.pause ? { pause: p.pause } : {}), ...(p.stufen ? { stufen: true } : {}), i: p.stufen ? letzteStufe(p) : 0, pauseBis: 0, korr: null, u: p.u.map(eintrag) };
    sichereLauf();
  },
  taktstart: () => {
    if (!akt().kg) return melde('Stell zuerst das Gewicht ein.');
    pausiere(0); laufend.pauseBis = 0; laufend.korr = null; laufend.teil = 0; laufend.takt = Date.now() + VORLAUF * 1000; sichereLauf(); oben();
  },
  taktweiter: () => {
    if (!laufend.takt) return;
    const x = akt(), e = UEB[x.id];
    if (taktStand(e).vor) laufend.takt = Date.now();
    else if (laufend.teil < e.teile.length - 1) { laufend.teil++; laufend.takt = Date.now() + e.rast * 1000; }
    else { laufend.takt = 0; x.wdh = rundeSek(e); piep(0, .25); return tun.satz(); }
    sichereLauf(); oben();
  },
  taktstopp: () => { laufend.takt = 0; sichereLauf(); },
  gehe: w => { laufend.takt = 0; laufend.i = +w; laufend.korr = null; zustand.blatt = null; oben(); sichereLauf(); },
  uebungen: () => zeige('uebungen'),
  kg: w => beiAkt(x => x.kg = kgWeiter(UEB[x.id], x.kg, +w)),
  wdh: w => beiAkt(x => x.wdh = Math.max(1, x.wdh + +w)),
  satz: () => {
    const x = akt(), e = UEB[x.id];
    if (!x.kg && !e.hilfe && ['Langhantel', 'Kurzhantel', 'SZ-Stange', 'Kabelzug', 'Maschine', 'Kettlebell'].includes(e.g)) return melde('Stell zuerst das Gewicht ein.');
    if (x.wdh < 1) return melde('Trag mindestens eine Wiederholung ein.');
    if (laufend.korr != null) { x.fertig[laufend.korr] = { kg: x.kg, wdh: x.wdh }; laufend.korr = null; setzeNaechsten(x); }
    else {
      x.fertig.push({ kg: x.kg, wdh: x.wdh }); setzeNaechsten(x);
      zustand.puls = [...e.p, ...e.h];
      pausiere(pauseFuer(e, laufPause()));
    }
    sichereLauf();
  },
  korrigiere: w => beiAkt(x => { if (laufend.korr === +w) { laufend.korr = null; return; } laufend.korr = +w; Object.assign(x, x.fertig[w]); }),
  satzweg: () => beiAkt(x => { x.fertig.splice(laufend.korr, 1); laufend.korr = null; }),
  warm: w => beiAkt(x => {
    x.warm = [0, 1, 2].map(i => !!x.warm?.[i] !== (i === +w));
    if (x.warm[w]) pausiere(Math.min(AUFWAERMPAUSE, laufend.pause || AUFWAERMPAUSE), true); else if (laufend.pauseWarm) laufend.pauseBis = 0;
  }),
  naechste: () => {
    const n = laufend.u.length; laufend.takt = 0;
    for (let j = 1; j <= n; j++) { const k = (laufend.i + j) % n; if (laufend.u[k].fertig.length < laufend.u[k].s) { laufend.i = k; break; } }
    laufend.korr = null; laufend.pauseBis = 0; oben(); sichereLauf();
  },
  weiter: () => { laufend.pauseBis = 0; sichereLauf(); },
  pausenwahl: () => zeige('pause'),
  pause: w => {
    const p = hole(laufend.planId);
    if (laufend.pause) { laufend.pause = +w; if (p?.pause) setze({ ...p, pause: +w }); sichereLauf(); } else profil = setze({ ...profil, pause: +w });
    zustand.blatt = null;
    // Eine laufende Pause bekommt die neue Länge, gezählt ab dem Satz
    if (laufend.pauseBis > Date.now() && laufend.pauseAb && !laufend.pauseWarm) { laufend.pauseBis = laufend.pauseAb + pauseFuer(UEB[akt().id], +w) * 1000; sichereLauf(); }
  },
  tausch: () => zeige('tausch'),
  dauer: w => { zustand.blatt.immer = !!w; },
  nimm: w => {
    const x = akt(), p = hole(laufend.planId);
    if (zustand.blatt.immer && p) setze({ ...p, u: p.u.map(y => y.id === x.id ? { ...y, id: w, start: 0 } : y) });
    const neu = eintrag({ ...x, id: w });
    if (x.fertig.length) { x.plan ??= x.s; /* sonst gilt ein Satz als ganze Übung */ x.s = x.fertig.length; neu.s = Math.max(1, neu.s - x.fertig.length); laufend.u.splice(++laufend.i, 0, neu); } else laufend.u[laufend.i] = neu;
    laufend.takt = 0; laufend.pauseBis = 0; zustand.blatt = null; sichereLauf();
  },
  info: w => zeige('info', { id: w }),
  beenden: () => { laufend.takt = 0; zeige('beenden'); },
  verwirf: () => { const alt = laufend; laufend = null; sichereLauf(); zustand.blatt = null; melde('Training verworfen', () => { laufend = alt; sichereLauf(); }); },
  speichere: () => {
    const u = laufend.u.filter(x => x.fertig.length).map(x => ({ id: x.id, saetze: x.fertig, plan: x.plan ?? x.s, von: x.von, bis: x.bis }));
    const mehr = u.flatMap(x => { const l = sitzungen(x.id)[0]; if (!l) return []; const e = UEB[x.id], a = besterSatz(l.saetze, e), b = besterSatz(x.saetze, e); return (e.hilfe ? b.kg < a.kg : b.kg > a.kg) || (b.kg === a.kg && b.wdh > a.wdh) ? [`${UEB[x.id].n}: ${satzText(b, e)}`] : []; });
    const t = setze({ id: neueId(), typ: 'training', datum: isoTag(new Date(laufend.start)), start: laufend.start, dauer: Math.round((Date.now() - laufend.start) / 1000), planId: laufend.planId, name: laufend.name, geplant: geplant(), u });
    laufend = null; sichereLauf(); zeige('geschafft', { id: t.id, mehr });
  },
  seite2: () => { zustand.blatt = null; zustand.seite = 'heute'; oben(); },
  einheit: w => zeige('einheit', { id: w }),
  einheitweg: w => { const alt = loesche(w); zustand.blatt = null; melde('Training gelöscht', () => setze(alt)); }
});
setInterval(() => {
  const seit = laufend && document.getElementById('seit'); if (seit && seit.textContent !== seitText()) seit.textContent = seitText();
  if (!laufend?.pauseBis) return;
  if (Date.now() < laufend.pauseBis) { const el = document.getElementById('uhr'); if (el) el.textContent = uhrText(); return; }
  laufend.pauseBis = 0; sichereLauf();
  piep(0, .25);
  const leiste = document.querySelector('.pause'); if (leiste) leiste.outerHTML = pausenLeiste();
}, 500);
