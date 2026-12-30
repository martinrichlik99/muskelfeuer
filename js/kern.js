// Rechenlogik ohne Oberfläche und Speicher. Test: node test.js
const M = m => ({ 'middle back': 'lats', abductors: 'glutes', neck: 'traps' })[m] || m;
const NAME = { chest: 'Brust', abdominals: 'Bauch', biceps: 'Bizeps', triceps: 'Trizeps', shoulders: 'Schultern', quadriceps: 'Oberschenkel', calves: 'Waden', forearms: 'Unterarme', traps: 'Nacken', lats: 'Rücken', 'lower back': 'Unterer Rücken', glutes: 'Po', adductors: 'Adduktoren', hamstrings: 'Beinbeuger' };
const MEHRZAHL = ['shoulders', 'quadriceps', 'calves', 'forearms', 'adductors', 'hamstrings'];
const GRUPPEN = ['chest', 'lats', 'shoulders', 'quadriceps', 'hamstrings', 'glutes', 'biceps', 'triceps', 'calves', 'abdominals'];
// Sätze pro Woche, ab denen ein Muskel voll glüht
const ZIEL = { chest: 9, abdominals: 6, biceps: 6, triceps: 6, shoulders: 9, quadriceps: 9, calves: 6, forearms: 5, traps: 5, lats: 9, 'lower back': 5, glutes: 8, adductors: 4, hamstrings: 7 };
const BEREICHE = [['Schwer', 5, 8], ['Mittel', 8, 12], ['Leicht', 12, 15]];
const MAHLZEITEN = { frueh: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Zwischendurch' };

const isoTag = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tagPlus = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoTag(d); };
const zahl = v => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : 0; };
const r1 = n => Math.round(n * 10) / 10;

const uebungAus = e => { const p = [...new Set(e.pm.map(M))]; return { ...e, p, h: [...new Set(e.sm.map(M))].filter(m => !p.includes(m)) }; };
const istKlein = e => e.h.length < 2 || ['biceps', 'triceps', 'calves', 'abdominals', 'forearms'].includes(e.p[0]);
// Sekunden. Ohne eigene Wahl richtet sich die Pause nach der Übung
const PAUSEN = [60, 90, 120, 150, 180, 240];
const pauseFuer = (e, wahl) => wahl || (istKlein(e) ? 75 : 120);
// Satz 40 s plus Pause, Gerätewechsel 2 min, 5 min Aufwärmen, Aufwärmsätze für zwei Übungen. Kettlebell: nur 30 s zum Umstellen
// Eine Übung aus mehreren Teilen (takt = Sekunden je Teil) dauert je Satz länger
const rundeSek = e => e.teile ? e.teile.length * e.takt : 0;
const minuten = (u, UEB, pause) => u.length ? Math.round((u.reduce((a, x) => a + x.s * ((rundeSek(UEB[x.id]) || 40) + pauseFuer(UEB[x.id], pause)) + (UEB[x.id].g === 'Kettlebell' ? 30 : 120), 300) + Math.min(2, u.filter(x => UEB[x.id].g !== 'Kettlebell').length) * 180) / 300) * 5 : 0;
function deckung(u, UEB) {
  const d = {};
  for (const x of u) {
    for (const m of UEB[x.id].p) d[m] = (d[m] || 0) + x.s;
    for (const m of UEB[x.id].h) d[m] = (d[m] || 0) + x.s / 2;
  }
  return d;
}

const schritt = e => e.g === 'Kurzhantel' ? 2 : 2.5;
// Martins verstellbare Kettlebell kennt nur diese Gewichte
const KB_STUFEN = [2, 5, 8, 11, 14, 17, 20];
const kgWeiter = (e, kg, r) => Math.max(0, e.g !== 'Kettlebell' ? kg + r * schritt(e) : r > 0 ? KB_STUFEN.find(k => k > kg) ?? kg + 3 : KB_STUFEN.filter(k => k < kg).at(-1) ?? 0);
// Aufwärmsätze zum Ankreuzen, zwei oder drei. Sie zählen nirgends mit: nicht als Satz, nicht in der Muskelkarte, nicht in der Steigerung
function aufwaermsaetze(e, kg) {
  const s = schritt(e), min = e.g === 'Langhantel' ? 20 : s, l = [];
  if (kg && !e.hilfe) for (const [teil, wdh] of istKlein(e) ? [[.5, 10], [.75, 5]] : [[.4, 8], [.6, 5], [.8, 3]]) {
    const k = e.g === 'Kettlebell' ? KB_STUFEN.filter(y => y <= Math.max(2, kg * teil)).at(-1) : Math.max(min, Math.round(kg * teil / s) * s);
    if (k < kg && !l.some(x => x.kg === k)) l.push({ kg: k, wdh });
  }
  // Ohne oder mit sehr wenig Gewicht bleibt es beim lockeren Bewegen
  return [{ kg: 0, wdh: 8 }, { kg: 0, wdh: 5 }].slice(0, Math.max(0, 2 - l.length)).concat(l);
}
// Bei Übungen mit Unterstützung (hilfe) ist weniger Gewicht die bessere Leistung
const besterSatz = (l, e) => l.reduce((a, s) => (e.hilfe ? s.kg < a.kg : s.kg > a.kg) || (s.kg === a.kg && s.wdh > a.wdh) ? s : a);
// sitzungen: neueste zuerst, je { von, bis, plan, saetze:[{kg,wdh}] }
function vorschlag(x, e, sitzungen) {
  const l = sitzungen[0];
  if (!l) return { saetze: [], kg: 0, wdh: x.von, grund: `Noch nie gemacht. Such ein Gewicht, mit dem du ${x.von} saubere Wiederholungen schaffst.` };
  const max = besterSatz(l.saetze, e).kg;
  // Der Timer läuft immer durch, deshalb entscheidet Martin selbst über mehr Gewicht
  if (e.teile) return { saetze: [], kg: l.saetze.at(-1).kg, wdh: x.bis, grund: 'Gewicht vom letzten Mal. Waren alle Runden sauber, nimm eine Stufe mehr.' };
  const gleich = { saetze: l.saetze, kg: l.saetze.at(-1).kg, wdh: l.saetze.at(-1).wdh };
  const alle = l.saetze.length >= Math.min(l.plan, x.s) && l.saetze.every(s => s.wdh >= x.bis);
  if (alle && max > 0 && e.hilfe) return { saetze: [], kg: Math.max(0, max - schritt(e)), wdh: x.von, grund: `Letztes Mal überall ${x.bis} oder mehr geschafft, heute ${String(schritt(e)).replace('.', ',')} kg weniger Unterstützung.` };
  if (alle && max === 20 && e.g === 'Kettlebell') return { ...gleich, grund: 'Alles geschafft, schwerer geht deine Kettlebell nicht. Senk 3 Sekunden lang ab.' };
  if (alle && max > 0) return { saetze: [], kg: kgWeiter(e, max, 1), wdh: x.von, grund: `Letztes Mal überall ${x.bis} oder mehr geschafft, heute ${String(r1(kgWeiter(e, max, 1) - max)).replace('.', ',')} kg mehr.` };
  const verfehlt = s => s.saetze.length < s.plan || s.saetze.some(y => y.wdh < s.von);
  if (!e.hilfe && max > 0 && sitzungen.length >= 3 && sitzungen.slice(0, 3).every(s => verfehlt(s) && Math.max(...s.saetze.map(y => y.kg)) === max)) // gleiches Gewicht, sonst zählen Versuche vor der Entlastung mit
    return { saetze: [], kg: e.g === 'Kettlebell' ? kgWeiter(e, max, -1) || max : Math.round(max * .9 * 2) / 2, wdh: x.von, grund: `Dreimal nicht geschafft. Heute ${e.g === 'Kettlebell' ? 'eine Stufe' : '10 Prozent'} leichter, dafür sauber.` };
  return { ...gleich, grund: alle ? 'Alle Wiederholungen geschafft. Versuch eine mehr.' : `Ziel sind ${x.bis} Wiederholungen in jedem Satz.` };
}

const AKTIV = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
// Mifflin-St-Jeor, übernommen aus dem Kalorientracker
function ziele(p) {
  const w = p.geschlecht === 'female';
  const grund = 10 * p.gewicht + 6.25 * p.groesse - 5 * p.alter + (w ? -161 : 5);
  const verbrauch = grund * AKTIV[p.aktivitaet];
  let kcal = verbrauch;
  if (p.ziel === 'lose') kcal = Math.max(verbrauch - p.gewicht * { gentle: .005, steady: .0075, aggressive: .01 }[p.tempo] * 1100, w ? 1200 : 1500);
  if (p.ziel === 'gain') kcal = verbrauch + { gentle: 250, steady: 325, aggressive: 400 }[p.tempo];
  kcal = Math.round(kcal / 10) * 10;
  const e = Math.round(p.gewicht * (p.ziel === 'lose' || p.aktivitaet === 'very_active' ? 2.2 : 1.8)), f = Math.round(p.gewicht * .8);
  return { kcal, e, f, k: Math.max(0, Math.round((kcal - e * 4 - f * 9) / 4)), verbrauch: Math.round(verbrauch) };
}

// Nur zählen, was erfasst wurde. null = nichts erfasst.
function tageswert({ training, kcal, e }, profil) {
  const t = [];
  if (training !== null) t.push(training);
  if (kcal > 0) t.push(kcal <= profil.kcal ? kcal / profil.kcal : Math.max(0, 2 - kcal / profil.kcal), Math.min(1, e / profil.e));
  return t.length ? Math.round(t.reduce((a, x) => a + x, 0) / t.length * 100) : null;
}

const naehrwerte = (food, menge) => { const f = food.unit === 'piece' ? menge : menge / 100; return { kcal: Math.round(food.calories * f), e: r1(food.protein * f), k: r1(food.carbs * f), f: r1(food.fat * f) }; };
// Produkt aus Open Food Facts. calories ist null, wenn dort keine Kalorien stehen (0 ist ein echter Wert, etwa bei Wasser)
const GATTUNG = [['en:non-alcoholic-beers', 'Bier, alkoholfrei'], ['en:beers', 'Bier (5%)'], ['en:colas', 'Cola'], ['en:sodas', 'Limonade, mit Aroma, gezuckert']];
function ausOFF(p) {
  const alt = p.nutriments || {}, satz = p.nutrition?.aggregated_set, neu = satz?.per === 'serving' ? {} : satz?.nutrients || {};
  const wert = k => { const v = alt[k + '_100g'] ?? neu[k]?.value; return v === undefined || v === null || v === '' ? null : zahl(v); };
  const kj = wert('energy-kj') ?? wert('energy'), kcal = wert('energy-kcal') ?? (kj === null ? null : Math.round(kj / 4.184));
  const arten = p.categories_tags || [], packung = zahl(p.product_quantity), marke = p.brands?.split(',')[0], name = p.product_name_de || p.product_name || 'Produkt ohne Namen';
  const ml = [p.product_quantity_unit, p.serving_quantity_unit].includes('ml') || /\d\s*(ml|cl|dl|l|liter)\b/i.test(p.quantity || '') || (!p.product_quantity_unit && arten.includes('en:beverages'));
  return { id: String(p.code), name: name + (marke && marke.toLowerCase() !== name.toLowerCase() ? ` (${marke})` : ''), calories: kcal === null ? null : r1(kcal), protein: r1(wert('proteins') || 0), carbs: r1(wert('carbohydrates') || 0), fat: r1(wert('fat') || 0),
    portion: r1(zahl(p.serving_quantity)) || (ml ? (packung > 0 && packung <= 500 ? packung : 250) : 100), unit: ml ? 'ml' : 'g', barcode: String(p.code), aehnlich: GATTUNG.find(([t]) => arten.includes(t))?.[1] };
}
const alsLebensmittel = x => { const t = x.einheit === 'piece' ? x.menge : x.menge / 100; return { id: x.foodId || x.name, name: x.name, unit: x.einheit, portion: x.menge, calories: r1(x.kcal / t), protein: r1(x.e / t), carbs: r1(x.k / t), fat: r1(x.f / t) }; };

// ---------- Übernahme aus den alten Apps ----------
const RATEN = [[/trizeps|triceps|dips|skull/i, 'triceps'], [/bizeps|curl/i, 'biceps'], [/wade/i, 'calves'], [/beinbeuger|kreuzheb/i, 'hamstrings'], [/knie|bein|squat/i, 'quadriceps'], [/rudern|lat|klimm|(?<!d)rücken/i, 'lats'], [/schulter|seitheb|frontheb|nacken/i, 'shoulders'], [/brust|bank|butterfly|flye|liegest/i, 'chest'], [/bauch|crunch|plank|sit/i, 'abdominals'], [/po|glute|hip/i, 'glutes']];
const rateMuskel = n => (RATEN.find(([r]) => r.test(n)) || [0, 'chest'])[1];
const bereichFuer = w => [Math.max(1, w - 3), w];
// Gleiche Übung unter anderem Namen
const GLEICH = { 'butterfly': 'Butterfly', 'hyperextension': 'Hyperextensions_Back_Extensions', 'schulterdrücken maschine': 'Machine_Shoulder_Military_Press', 'bizeps-curls kabel': 'Standing_Biceps_Cable_Curl', 'latziehen eng': 'Close-Grip_Front_Lat_Pulldown', 'trizepsdrücken kabel': 'Triceps_Pushdown', 'rudern seilzug eng': 'Seated_Cable_Rows' };
// Eigene Übung, die Muskeln (und wo es passt das Bild) von einer Bibliotheksübung nimmt
const VORLAGE = { 'schrägbankdrücken maschine': ['Machine_Bench_Press', false], 'schrägbankdrücken multi': ['Barbell_Incline_Bench_Press_-_Medium_Grip', true], 'seitheben maschine': ['Side_Lateral_Raise', false], 'rudern maschine weit': ['Seated_Cable_Rows', false], 'rudern eng': ['Seated_Cable_Rows', true], 'klimmzüge (mit unterstützung)': ['Pullups', true] };
const ausJson = t => { try { return JSON.parse(t); } catch { return null; } };

function leseKinetic(datei, uebungen, hilfeBekannt) {
  const d = k => ausJson(datei.daten[k] || 'null');
  const nachName = new Map(uebungen.map(e => [e.n.toLowerCase(), e.id])), neu = new Map(), saetze = [];
  // Klimmzüge mit Kilo sind in Kinetic Pulse die Unterstützung der Maschine
  const alleSaetze = [...(d('kp_activityHistory') || []).flatMap(h => h.uebungsDaten || []), ...Object.entries(d('kp_lastSets') || {}).map(([name, saetze]) => ({ name, saetze }))];
  const hilfe = hilfeBekannt || alleSaetze.some(x => x.name === 'Klimmzüge' && (x.saetze || []).some(s => zahl(s.kg) > 0));
  const idVon = n => {
    let k = String(n).trim(); if (hilfe && k === 'Klimmzüge') k = 'Klimmzüge (mit Unterstützung)';
    const s = k.toLowerCase(), [vorlage, mitBild] = VORLAGE[s] || [], v = uebungen.find(e => e.id === vorlage);
    if (GLEICH[s]) return GLEICH[s];
    if (nachName.has(s)) return nachName.get(s);
    if (!neu.has(s)) neu.set(s, { id: 'ue:' + s.replace(/[^a-z0-9äöüß]+/g, '-'), typ: 'uebung', n: k, m: 'Eigene', g: 'Eigene Übung', s: [], pm: v ? v.pm : [rateMuskel(k)], sm: v ? v.sm : [], ...(v ? { sicher: true, s: mitBild ? v.s : [], g: 'Maschine' } : {}), ...(mitBild ? { bildVon: vorlage } : {}), ...(s.includes('unterstützung') ? { hilfe: true } : {}) });
    return neu.get(s).id;
  };
  const satz = l => (Array.isArray(l) ? l : []).filter(s => s.done).map(s => ({ kg: zahl(s.kg), wdh: Math.round(zahl(s.wdh)) })).filter(s => s.wdh > 0);
  const ziel = l => { const [von, bis] = bereichFuer(zahl(l?.[0]?.ziel) || 10); return { von, bis }; };
  const raus = [];
  (d('kp_plaene') || []).forEach((p, i) => raus.push({
    id: 'kp-plan-' + (p.id ?? i), typ: 'plan', name: String(p.name || 'Plan'), pos: 100 + i, wechsel: false,
    u: (p.uebungen || []).filter(u => u.name).map(u => { const [von, bis] = bereichFuer(zahl(u.wdh) || 10); return { id: idVon(u.name), s: Math.min(8, Math.max(1, Math.round(zahl(u.saetze)) || 3)), von, bis }; })
  }));
  (d('kp_activityHistory') || []).forEach((h, i) => {
    const z = h.datum ? new Date(h.datum) : new Date(String(h.date).split('.').reverse().join('-') + 'T12:00');
    if (isNaN(z)) return;
    const u = (h.uebungsDaten || []).map(x => ({ id: idVon(x.name), saetze: satz(x.saetze), plan: (x.saetze || []).length, ...ziel(x.saetze) })).filter(x => x.saetze.length);
    raus.push({ id: 'kp-t-' + (h.datum || h.date + '-' + i), typ: 'training', datum: isoTag(z), start: z.getTime(), dauer: h.datum ? zahl(h.dauer) : zahl(h.dauer) * 60, planId: null, name: String(h.name || 'Training'), geplant: u.reduce((a, x) => a + x.plan, 0), u, alle: [...new Set((h.uebungsDaten || []).map(x => idVon(x.name)))].sort().join() });
  });
  // Kinetic Pulse merkt sich den Plan nicht: gleiche Übungen heißt gleicher Plan
  const satzVon = u => [...new Set(u.map(x => x.id))].sort().join();
  raus.filter(x => x.typ === 'training').forEach(t => { const p = raus.find(x => x.typ === 'plan' && satzVon(x.u) === t.alle); if (p) { t.planId = p.id; t.name = p.name; p.wechsel = true; } delete t.alle; });
  Object.entries(d('kp_lastSets') || {}).forEach(([n, l]) => { const s = satz(l); if (s.length) raus.push({ id: 'letzte:' + idVon(n), typ: 'letzte', uebId: idVon(n), saetze: s, plan: l.length, ...ziel(l) }); });
  (d('kp_gewicht_hist') || []).forEach(g => { if (/^\d{4}-\d\d-\d\d$/.test(g.date) && zahl(g.val)) raus.push({ id: 'gewicht:' + g.date, typ: 'gewicht', datum: g.date, kg: zahl(g.val) }); });
  return { saetze: raus, neu: [...neu.values()] };
}

const MAHL = { breakfast: 'frueh', lunch: 'mittag', dinner: 'abend', snack: 'snack' };
const PROFIL_STANDARD = { id: 'profil', typ: 'profil', gewicht: 80, groesse: 180, alter: 40, geschlecht: 'male', aktivitaet: 'moderate', ziel: 'maintain', tempo: 'steady', kcal: 2200, e: 140, k: 230, f: 70 };
const leseFood = f => ({ id: String(f.id ?? f.name), name: String(f.name), calories: zahl(f.calories), protein: zahl(f.protein), carbs: zahl(f.carbs), fat: zahl(f.fat), portion: zahl(f.serving || f.portion) || (f.unit === 'piece' ? 1 : 100), unit: ['g', 'ml', 'piece'].includes(f.unit) ? f.unit : 'g', ...(f.barcode ? { barcode: String(f.barcode) } : {}), ...(f.recipe ? { rezept: { portionen: zahl(f.recipe.portions) || 1, zutaten: (f.recipe.ingredients || []).map(i => ({ name: String(i.name), menge: zahl(i.grams), calories: zahl(i.calories), protein: zahl(i.protein), carbs: zahl(i.carbs), fat: zahl(i.fat) })) } } : {}) });
function leseKalorien(d) {
  const raus = [], p = d.profile;
  if (p) {
    const wahl = (w, l, s) => l.includes(w) ? w : s;
    raus.push({ ...PROFIL_STANDARD, gewicht: zahl(p.weight) || 80, groesse: zahl(p.height) || 180, alter: zahl(p.age) || 40, geschlecht: wahl(p.sex, ['male', 'female'], 'male'), aktivitaet: wahl(p.activityLevel, Object.keys(AKTIV), 'moderate'), ziel: wahl(p.goal, ['lose', 'maintain', 'gain'], 'maintain'), tempo: wahl(p.pace, ['gentle', 'steady', 'aggressive'], 'steady'), kcal: zahl(p.dailyCalorieTarget) || 2200, e: zahl(p.proteinTarget) || 140, k: zahl(p.carbsTarget) || 230, f: zahl(p.fatTarget) || 70 });
  }
  for (const x of d.diary || []) if (/^\d{4}-\d\d-\d\d$/.test(x.date)) raus.push({ id: 'kt-' + x.id, typ: 'essen', datum: x.date, zeit: zahl(x.timestamp), mahl: MAHL[x.mealType] || 'snack', name: String(x.foodName), menge: zahl(x.portion) || 1, einheit: ['g', 'ml', 'piece'].includes(x.unit) ? x.unit : 'g', kcal: zahl(x.calories), e: zahl(x.protein), k: zahl(x.carbs), f: zahl(x.fat), foodId: x.foodId ? String(x.foodId) : null });
  for (const f of d.customFoods || []) raus.push({ id: 'lm:' + f.id, typ: 'lebensmittel', food: leseFood(f) });
  for (const f of d.favorites || []) raus.push({ id: 'fav:' + f.id, typ: 'favorit', food: leseFood(f) });
  return raus;
}
// Erkennt die Datei. Fehler = Text für den Nutzer.
function leseDatei(text, uebungen, hilfeBekannt) {
  const d = ausJson(text);
  if (d?.muskelfeuer === 1 && Array.isArray(d.saetze)) return { art: 'muskelfeuer', saetze: d.saetze, fotos: d.fotos || [], neu: [] };
  if (d?.daten && Object.keys(d.daten).some(k => k.startsWith('kp_'))) return { art: 'kinetic', ...leseKinetic(d, uebungen, hilfeBekannt) };
  if (d?.backupVersion && Array.isArray(d.diary)) return { art: 'kalorien', saetze: leseKalorien(d), neu: [] };
  if (d?.days) return { fehler: 'Das ist der Export fürs Fitness-Dashboard. Nimm im Kalorientracker unter Profil die Sicherung.' };
  return { fehler: 'Diese Datei stammt aus keiner der beiden Apps.' };
}

function rezeptWerte(name, portionen, zutaten) {
  const g = zutaten.reduce((a, z) => a + z.menge, 0), je = f => r1(zutaten.reduce((a, z) => a + z[f] * z.menge / 100, 0) / g * 100);
  return { name, unit: 'g', portion: Math.round(g / portionen), calories: je('calories'), protein: je('protein'), carbs: je('carbs'), fat: je('fat'), rezept: { portionen, zutaten } };
}
// Von Claude geschriebene schaetzung.json: { muskelfeuer: 1, art: 'schaetzung', werte: [{ id, name, menge, kcal, e, k, f, hinweis }] }
function leseSchaetzung(text) {
  const d = ausJson(text);
  if (d?.art !== 'schaetzung' || !Array.isArray(d.werte)) return null;
  return d.werte.filter(w => w.id && zahl(w.kcal) > 0).map(w => ({ id: String(w.id), name: String(w.name || 'Mahlzeit'), menge: zahl(w.menge) || 1, einheit: zahl(w.menge) ? 'g' : 'piece', kcal: Math.round(zahl(w.kcal)), e: r1(zahl(w.e)), k: r1(zahl(w.k)), f: r1(zahl(w.f)), hinweis: String(w.hinweis || '') }));
}

// Liest Nährwerte aus einer frei formulierten Antwort, z. B. „150 kcal, 19 g Eiweiß, 1 g KH, 8 g Fett“ oder „Eiweiß: 19 g“
const WERT_WORT = { kcal: 'kcal|kalorien', e: 'eiweiß|eiweiss|proteine?', k: 'kohlenhydraten?|kohlenhydrate|khs?|carbs', f: 'fett' };
function leseWerte(text) {
  const t = String(text).replace(/[*_|]/g, ' ').replace(/(\d)[.\u00a0\u202f](\d{3})(?!\d)/g, '$1$2'), Z = '(\\d+(?:[.,]\\d+)?)', ENDE = '(?![a-zäöüß])';
  const aus = s => {
    const wortZuerst = new RegExp(`^[^\\d]*(?:${Object.values(WERT_WORT).join('|')})${ENDE}`, 'i').test(s), w = {};
    for (const [k, wort] of Object.entries(WERT_WORT)) {
      const davor = new RegExp(`${Z}[ \\t]*(?:g|gramm)?[ \\t]*(?:${wort})${ENDE}`, 'i'), danach = new RegExp(`(?<![a-zäöüß])(?:${wort})${ENDE}[^\\d\\n,;]{0,20}${Z}`, 'i');
      const m = (wortZuerst ? danach : davor).exec(s) || (wortZuerst ? davor : danach).exec(s);
      if (m) w[k] = zahl(m[1]);
    }
    return w;
  };
  // Bei einer Aufstellung zählt die Zeile mit der Summe
  const summe = t.split('\n').filter(z => /gesamt|summe/i.test(z)).map(aus).find(w => w.kcal && Object.keys(w).length > 1), w = summe || aus(t);
  return w.kcal ? w : null;
}

if (typeof module !== 'undefined') module.exports = { KB_STUFEN, rundeSek, kgWeiter, ausOFF, pauseFuer, aufwaermsaetze, leseWerte, besterSatz, uebungAus, minuten, deckung, vorschlag, ziele, tageswert, naehrwerte, alsLebensmittel, leseDatei, leseSchaetzung, rezeptWerte, isoTag, tagPlus, zahl, bereichFuer, rateMuskel, PROFIL_STANDARD };
