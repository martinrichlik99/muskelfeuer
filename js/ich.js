// Ich: Gewicht, Ziele, Datenübernahme, Sicherung
const wahlFeld = (id, titel, o) => `<label class="feld">${titel}<select data-wechsel="profil" data-feld="${id}">${Object.entries(o).map(([k, t]) => `<option value="${k}" ${profil[id] === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const zahlFeld = (id, titel) => `<label class="feld">${titel}<input id="p-${id}" inputmode="decimal" autocomplete="off" data-wechsel="profil" data-feld="${id}" value="${kg(profil[id]).replace(/\./g, '')}"></label>`;

// Maße für die Fehlersuche an der unteren Leiste
function anzeige() {
  const p = document.createElement('i'); p.style.cssText = 'position:fixed;visibility:hidden;box-sizing:border-box;height:100dvh;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'; document.body.append(p);
  const c = getComputedStyle(p), t = `${innerWidth} × ${innerHeight}, ${p.offsetHeight} von ${screen.height}, Rand ${parseFloat(c.paddingTop)} und ${parseFloat(c.paddingBottom)}`; p.remove(); return t;
}

SEITEN.ich = () => {
  const g = liste('gewicht').sort((a, b) => a.datum.localeCompare(b.datum));
  return `<div class="stapel ich"><h1 class="breit">Profil und Daten</h1>
  <div class="block stapel"><h2>Gewicht</h2>${kurve(g.slice(-60).map(x => ({ datum: x.datum, wert: x.kg })), 'kg')}
   <label class="feld">Heute (kg)<input id="gewicht" inputmode="decimal" autocomplete="off" data-wechsel="gewicht" placeholder="zuletzt ${kg(g.at(-1)?.kg || profil.gewicht)}" value="${hole('gewicht:' + isoTag()) ? kg(hole('gewicht:' + isoTag()).kg) : ''}"></label></div>
  <div class="block stapel"><h2>Alte Apps übernehmen</h2>
   <ol class="schritte klein"><li>In Kinetic Pulse im Profil auf „Exportieren“ tippen und die Datei sichern.</li><li>Im Kalorientracker im Profil auf „Vollständige Sicherung erstellen“ tippen.</li><li>Beide Dateien hier auswählen. Du siehst zuerst, was übernommen wird.</li></ol>
   <label class="knopf datei">Dateien auswählen<input type="file" multiple accept=".json,application/json" data-datei="import"></label></div>
  <div class="block stapel"><h2>Tagesziele</h2><div class="felder">${zahlFeld('kcal', 'Kalorien')}${zahlFeld('e', 'Eiweiß (g)')}${zahlFeld('k', 'Kohlenhydrate (g)')}${zahlFeld('f', 'Fett (g)')}</div>
   <h3 style="margin:6px 0 0">Aus deinen Angaben berechnen</h3>
   <div class="felder">${zahlFeld('gewicht', 'Gewicht (kg)')}${zahlFeld('groesse', 'Größe (cm)')}${zahlFeld('alter', 'Alter')}${wahlFeld('geschlecht', 'Geschlecht', { male: 'Mann', female: 'Frau' })}
   ${wahlFeld('aktivitaet', 'Alltag', { sedentary: 'Viel sitzen', light: 'Leicht aktiv', moderate: 'Mäßig aktiv', active: 'Sehr aktiv', very_active: 'Extrem aktiv' })}${wahlFeld('ziel', 'Ziel', { lose: 'Abnehmen', maintain: 'Halten', gain: 'Zunehmen' })}${profil.ziel === 'maintain' ? '' : wahlFeld('tempo', 'Tempo', { gentle: 'Langsam', steady: 'Mittel', aggressive: 'Schnell' })}</div>
   <button class="knopf zweit" data-a="berechne">Ziele berechnen</button></div>
  ${syncBlock()}
  <div class="block stapel"><h2>Sicherung</h2><p class="leise klein">${sync ? 'Der Abgleich ersetzt keine Sicherung. Speichere ab und zu eine Datei.' : 'Deine Daten liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung.'}</p>
   <button class="knopf zweit" data-a="exportiere">Sicherung speichern</button>
   <label class="knopf zweit datei">Sicherung laden<input type="file" accept=".json,application/json" data-datei="import"></label>
   <button class="knopf zweit" data-a="staende">Früheren Tag zurückholen</button></div>
  <p class="leise klein breit">Version ${VERSION}, Anzeige ${anzeige()}. Übungsbilder: free-exercise-db (Unlicense). Lebensmittel: BLS 4.0, Max Rubner-Institut (CC BY 4.0), Schweizer Nährwertdatenbank (BLV), Open Food Facts (ODbL).</p></div>`;
};

const ARTEN = { plan: ['Plan', 'Pläne'], training: ['Training', 'Trainings'], letzte: ['Übung mit letztem Gewicht', 'Übungen mit letztem Gewicht'], gewicht: ['Gewichtseintrag', 'Gewichtseinträge'], essen: ['Tagebucheintrag', 'Tagebucheinträge'], lebensmittel: ['eigenes Lebensmittel oder Rezept', 'eigene Lebensmittel und Rezepte'], favorit: ['Favorit', 'Favoriten'] };
const zaehl = l => Object.entries(ARTEN).map(([t, [e, v]]) => { const n = l.filter(x => x.typ === t && !x.geloescht).length; return n ? `<li>${mehrzahl(n, e, v)}</li>` : ''; }).join('');
BLAETTER.uebernahme = b => blattHtml('Daten übernehmen', `<h2>Das wird übernommen</h2><div class="stapel">
 ${b.neu.length ? `<ul class="schritte">${zaehl(b.neu)}${b.neu.some(x => x.typ === 'profil') ? '<li>Profil und Tagesziele</li>' : ''}</ul>` : '<p>Alles aus diesen Dateien ist schon da.</p>'}
 ${b.da ? `<p class="leise klein">${mehrzahl(b.da, 'Eintrag ist schon vorhanden oder wurde', 'Einträge sind schon vorhanden oder wurden')} hier gelöscht. Daran ändert sich nichts.</p>` : ''}
 ${b.fehler.map(f => `<p class="warn klein">${esc(f)}</p>`).join('')}
 ${b.uebungen.some(u => !u.sicher) ? `<div><h3 style="margin:0 0 6px">Diese Übungen kennt die Bibliothek nicht</h3><p class="leise klein">Stimmt der Hauptmuskel?</p>${b.uebungen.map((u, i) => u.sicher ? '' : `<div class="posten"><span><strong>${esc(u.n)}</strong></span><label class="feld"><select aria-label="Muskel ${esc(u.n)}" data-wechsel="neuMuskel" data-i="${i}">${GRUPPEN.map(m => `<option value="${m}" ${u.pm[0] === m ? 'selected' : ''}>${NAME[m]}</option>`).join('')}</select></label></div>`).join('')}</div>` : ''}
 ${b.neu.length ? '<button class="knopf" data-a="uebernehmen">Übernehmen</button>' : ''}<button class="knopf zweit" data-a="zu">${b.neu.length ? 'Abbrechen' : 'Schließen'}</button></div>`);
BLAETTER.laden = b => blattHtml('Sicherung laden', `<h2>Diesen Stand laden?</h2><div class="stapel"><ul class="schritte">${zaehl(b.saetze)}</ul><p>Der Stand auf diesem Gerät${sync ? ' und auf allen verbundenen Geräten' : ''} wird dadurch ersetzt. Vorher wird er gesichert, du findest ihn unter „Früheren Tag zurückholen“.</p><button class="knopf" data-a="ladeStand">Stand laden</button><button class="knopf zweit" data-a="zu">Abbrechen</button></div>`);
BLAETTER.staende = b => blattHtml('Frühere Stände', `<h2>Früheren Tag zurückholen</h2>${b.l.map((s, i) => `<button class="posten" data-a="waehleStand" data-w="${i}"><span><strong>${s.id === 'vorher' ? 'Vor dem letzten Laden oder Verbinden' : datumText(s.id.slice(4))}</strong><small>${mehrzahl(s.saetze.filter(x => x.typ === 'training' && !x.geloescht).length, 'Training', 'Trainings')}, ${mehrzahl(s.saetze.filter(x => x.typ === 'essen' && !x.geloescht).length, 'Mahlzeit', 'Mahlzeiten')}</small></span></button>`).join('') || '<p class="leise" style="margin-top:10px">Noch kein früherer Stand vorhanden.</p>'}<button class="knopf zweit" style="margin-top:18px" data-a="zu">Schließen</button>`);

DATEI.import = async dateien => {
  const saetze = [], uebungen = [], fehler = [];
  const texte = await Promise.all(dateien.map(async f => ({ name: f.name, text: await f.text() })));
  // Die Datei mit dem Verlauf zuerst: nur sie verrät, ob Klimmzüge mit Unterstützung gemacht werden
  texte.sort((a, b) => b.text.includes('kp_lastSets') - a.text.includes('kp_lastSets'));
  let hilfe = liste('uebung').some(u => u.hilfe);
  for (const f of texte) {
    let r; try { r = leseDatei(f.text, UEBUNGEN, hilfe); } catch { r = { fehler: 'Die Datei ist beschädigt.' }; }
    hilfe ||= !!r.neu?.some(u => u.hilfe);
    if (r.fehler) fehler.push(`${f.name}: ${r.fehler}`);
    else if (r.art === 'muskelfeuer') return zeige('laden', { saetze: r.saetze, fotos: r.fotos });
    else { saetze.push(...r.saetze); uebungen.push(...r.neu.filter(u => !D.has(u.id) && !uebungen.some(y => y.id === u.id))); }
  }
  // Einmal übernommen bleibt unangetastet, nur das unberührte Startprofil wird ersetzt
  const frei = x => !D.has(x.id) || (x.typ === 'profil' && D.get(x.id).geaendertAm === 1), neu = [...new Map(saetze.filter(frei).sort((a, b) => !!a.wechsel - !!b.wechsel).map(x => [x.id, x])).values()];
  zeige('uebernahme', { neu, uebungen, fehler, da: saetze.filter(x => !frei(x)).length });
};
Object.assign(FELD, {
  neuMuskel: (v, el) => { zustand.blatt.uebungen[el.dataset.i].pm = [v]; },
  gewicht: v => { const k = zahl(v); if (k < 30 || k > 300) return melde('Trag ein Gewicht zwischen 30 und 300 kg ein.'); setze({ id: 'gewicht:' + isoTag(), typ: 'gewicht', datum: isoTag(), kg: k }); profil = setze({ ...profil, gewicht: k }); melde(`${kg(k)} kg gespeichert`); },
  profil: (v, el) => { const f = el.dataset.feld, wert = el.tagName === 'SELECT' ? v : zahl(v); if (!wert || wert < 0) return melde('Trag eine Zahl größer als null ein.'); profil = setze({ ...profil, [f]: wert }); }
});
Object.assign(tun, {
  berechne: () => { const { kcal, e, k, f, verbrauch } = ziele(profil); profil = setze({ ...profil, kcal, e, k, f }); melde(`Ziele berechnet, dein Verbrauch liegt bei etwa ${kg(verbrauch)} kcal`); },
  uebernehmen: () => { const b = zustand.blatt, start = b.neu.some(x => x.wechsel) ? plaene().filter(p => p.geaendertAm === 1).map(p => ({ ...p, wechsel: false })) : [];
    setzeViele([...b.uebungen, ...b.neu, ...start]); baueUebungen(); profil = hole('profil'); zustand.blatt = null; melde(mehrzahl(b.neu.length, 'Eintrag', 'Einträge') + ' übernommen'); },
  exportiere: async () => {
    const fotos = []; for (const x of liste('essen').filter(x => x.offen)) fotos.push({ id: x.id, daten: await holeFoto(x.id) });
    if (await gibAus([new File([JSON.stringify({ muskelfeuer: 1, exportiert: new Date().toISOString(), saetze: [...D.values()], fotos })], `muskelfeuer-sicherung-${isoTag()}.json`, { type: 'application/json' })])) melde('Sicherung gespeichert');
  },
  staende: async () => { const l = await alleSicherungen(); zeige('staende', { l }); male(); },
  waehleStand: w => { const s = zustand.blatt.l[w]; zeige('laden', { saetze: s.saetze, fotos: s.fotos || [] }); },
  ladeStand: async () => {
    const b = zustand.blatt; zustand.blatt = null;
    try { await stelleHer(b.saetze.filter(x => x && typeof x.id === 'string' && x.typ)); for (const f of b.fotos) if (f.daten?.startsWith('data:image/')) await setzeFoto(f.id, f.daten); } catch { return; }
    baueUebungen(); profil = hole('profil') || setze(PROFIL_STANDARD); melde('Stand geladen');
  }
});
