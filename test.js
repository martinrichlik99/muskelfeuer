// node test.js
const a = require('assert'), fs = require('fs'), K = require('./js/kern.js');
const U = new Function(fs.readFileSync('daten/uebungen.js', 'utf8') + ';return UEBUNGEN')(), UEB = Object.fromEntries(U.map(e => [e.id, K.uebungAus(e)]));
const x = { id: 'Barbell_Squat', s: 3, von: 5, bis: 8 }, e = UEB.Barbell_Squat, sitz = (w, kg = 60) => ({ plan: 3, von: 5, bis: 8, saetze: w.map(wdh => ({ kg, wdh })) });
// Steigerung
a.equal(K.vorschlag(x, e, []).wdh, 5);
a.deepEqual([K.vorschlag(x, e, [sitz([8, 8, 8])]).kg, K.vorschlag(x, e, [sitz([8, 8, 8])]).wdh], [62.5, 5]);
a.equal(K.vorschlag(x, e, [sitz([8, 7, 6])]).saetze.length, 3);
a.equal(K.vorschlag(x, e, [sitz([4, 4, 4]), sitz([4, 4, 4]), sitz([4, 4, 4])]).kg, 54);
a.equal(K.vorschlag(x, e, [sitz([4, 4, 4], 54), sitz([4, 4, 4]), sitz([4, 4, 4])]).kg, 54, 'Nach der Entlastung wieder drei Versuche');
a.equal(K.vorschlag(x, e, [sitz([8])]).kg, 60, 'Ein Satz von dreien steigert nicht');
a.equal(K.vorschlag(x, e, [sitz([8, 8, 8], 0)]).kg, 0);
// Aufwärmsätze: höchstens drei, immer leichter als der Arbeitssatz
{ // Open Food Facts: altes und neues Format, Getränke in ml, fehlende Kalorien sind nicht 0
  const bier = K.ausOFF({ code: 1, product_name: 'Puntigamer', brands: 'Puntigamer', quantity: '0,5 l', product_quantity: '500', product_quantity_unit: 'ml', categories_tags: ['en:beverages', 'en:beers'] });
  a.deepEqual([bier.name, bier.calories, bier.unit, bier.portion, bier.aehnlich], ['Puntigamer', null, 'ml', 500, 'Bier (5%)']);
  a.equal(K.ausOFF({ code: 1, nutriments: { 'energy-kcal_100g': 0 } }).calories, 0); a.equal(K.ausOFF({ code: 1, nutriments: { energy_100g: 180 } }).calories, 43);
  const neu = K.ausOFF({ code: 1, product_name: 'Skyr', quantity: '450 g', nutrition: { aggregated_set: { per: '100g', nutrients: { 'energy-kcal': { value: 63 }, proteins: { value: 11 } } } } }); a.deepEqual([neu.calories, neu.protein, neu.unit, neu.portion], [63, 11, 'g', 100]);
}
a.deepEqual(K.aufwaermsaetze(e, 60), [{ kg: 25, wdh: 8 }, { kg: 35, wdh: 5 }, { kg: 47.5, wdh: 3 }]);
a.deepEqual(K.aufwaermsaetze(e, 20), [{ kg: 0, wdh: 8 }, { kg: 0, wdh: 5 }]); a.equal(K.aufwaermsaetze(e, 0)[0].kg, 0); a.deepEqual(K.aufwaermsaetze(UEB.Triceps_Pushdown, 30), [{ kg: 15, wdh: 10 }, { kg: 22.5, wdh: 5 }]);
for (const u of Object.values(UEB)) for (let k = 0; k <= 200; k += 2.5) { const l = K.aufwaermsaetze(u, k); a.ok(l.length >= 2 && l.length <= 3 && l.every(s => !k || s.kg < k), u.id + k); }
// Tageswert
const p = { kcal: 2000, e: 100 };
a.equal(K.tageswert({ training: null, kcal: 0, e: 0 }, p), null);
a.equal(K.tageswert({ training: 1, kcal: 0, e: 0 }, p), 100);
a.equal(K.tageswert({ training: null, kcal: 2000, e: 100 }, p), 100);
a.equal(K.tageswert({ training: .5, kcal: 1000, e: 50 }, p), 50);
// Nährwerte und Rückrechnung
const f = { id: 'q', name: 'Quark', calories: 67, protein: 12, carbs: 4, fat: .2, unit: 'g' }, n = K.naehrwerte(f, 250);
a.deepEqual(n, { kcal: 168, e: 30, k: 10, f: .5 });
a.equal(K.naehrwerte(K.alsLebensmittel({ name: 'Quark', menge: 250, einheit: 'g', ...n }), 250).kcal, 168);
// Tage über Zeitumstellung und Jahreswechsel
a.equal(K.tagPlus('2026-12-31', 1), '2027-01-01'); a.equal(K.tagPlus('2027-03-29', -1), '2027-03-28');
// Zielrechnung von Hand: 10*80+6,25*180-5*40+5 = 1730, *1,55 = 2681,5
a.equal(K.ziele({ ...K.PROFIL_STANDARD }).kcal, 2680);
// Kinetic Pulse
const kp = { herkunft: 'x', daten: {
  kp_plaene: JSON.stringify([{ id: 1, name: 'Kraft & <b>Masse</b>', uebungen: [{ name: 'Seitheben', saetze: '3', wdh: '12' }, { name: 'Bankdrücken', saetze: '2', wdh: '8' }, { name: 'Meine Trizeps-Maschine', saetze: '', wdh: '' }] }]),
  kp_activityHistory: JSON.stringify([{ datum: '2026-12-20T23:30:00.000Z', dauer: 3600, name: 'Training', uebungsDaten: [{ name: 'Bankdrücken', saetze: [{ kg: 65, wdh: 8, done: true, ziel: 8 }, { kg: 65, wdh: 5, done: false, ziel: 8 }] }, { name: 'Dips', saetze: [], uebersprungen: true }] }, { date: 'kaputt' }]),
  kp_lastSets: JSON.stringify({ Seitheben: [{ kg: 9, wdh: 12, done: true, ziel: 12 }] }), kp_gewicht_hist: JSON.stringify([{ date: '2026-12-01', val: 81.5 }]) } };
const r = K.leseDatei(JSON.stringify(kp), U), von = t => r.saetze.filter(s => s.typ === t);
a.equal(r.art, 'kinetic'); a.equal(von('plan')[0].u.length, 3); a.deepEqual(r.neu.map(u => [u.n, u.pm[0]]), [['Meine Trizeps-Maschine', 'triceps']]);
a.equal(von('training').length, 1); a.deepEqual(von('training')[0].u[0].saetze, [{ kg: 65, wdh: 8 }]); a.equal(von('training')[0].u.length, 1);
a.equal(von('letzte')[0].saetze[0].kg, 9); a.deepEqual([K.rateMuskel('Schulterdrücken X'), K.rateMuskel('Brustdrücken'), K.rateMuskel('Rückenzug')], ['shoulders', 'chest', 'lats']); a.deepEqual([von('plan')[0].u[1].von, von('plan')[0].u[1].bis], [5, 8]);
// Klimmzüge mit Unterstützung: weniger ist besser
const km = K.leseDatei(JSON.stringify({ daten: { kp_plaene: JSON.stringify([{ id: 2, name: 'Tag A', uebungen: [{ name: 'Klimmzüge', saetze: 1, wdh: 6 }] }]), kp_activityHistory: JSON.stringify([{ datum: '2026-12-20T10:00:00Z', dauer: 60, name: 'x', uebungsDaten: [{ name: 'Klimmzüge', saetze: [{ kg: 45, wdh: 6, done: true, ziel: 6 }] }] }]) } }), U), kt1 = km.saetze[1];
a.equal(km.neu[0].hilfe, true); a.deepEqual([kt1.name, kt1.planId], ['Tag A', 'kp-plan-2']);
a.equal(K.vorschlag(km.saetze[0].u[0], K.uebungAus(km.neu[0]), [kt1.u[0]]).kg, 42.5);
a.equal(von('gewicht')[0].kg, 81.5);
a.deepEqual(K.leseDatei(JSON.stringify(kp), U), r, 'Zweimal lesen gibt dieselben Kennungen');
// Kalorientracker
const kt = K.leseDatei(JSON.stringify({ backupVersion: 1, profile: { weight: 82, height: 183, age: 58, sex: 'male', activityLevel: 'moderate', goal: 'maintain', dailyCalorieTarget: 2400, proteinTarget: 150, carbsTarget: 250, fatTarget: 70 },
  diary: [{ id: 'a', date: '2026-12-20', timestamp: 5, mealType: 'lunch', foodName: 'Reis', portion: 200, unit: 'g', calories: 260, protein: 5, carbs: 56, fat: 1 }, { id: 'b', date: 'kaputt' }],
  favorites: [{ id: 'f', name: 'Skyr', calories: 63, protein: 11, carbs: 4, fat: .2 }], customFoods: [{ id: 'c', name: 'Gulasch', calories: 120, protein: 9, carbs: 5, fat: 6, unit: 'g', serving: 350, recipe: { portions: 4, ingredients: [{ name: 'Rind', grams: 800, calories: 150, protein: 21, carbs: 0, fat: 7 }] } }] }), U);
a.deepEqual(kt.saetze.map(s => s.typ), ['profil', 'essen', 'lebensmittel', 'favorit']); a.equal(kt.saetze[1].mahl, 'mittag'); a.equal(kt.saetze[2].food.rezept.zutaten[0].menge, 800); a.equal(kt.saetze[2].food.portion, 350);
a.ok(K.leseDatei('quatsch', U).fehler); a.ok(K.leseDatei('{"days":[]}', U).fehler);
// Schätzung, Rezept
a.equal(K.leseSchaetzung('{"art":"schaetzung","werte":[{"id":"1","kcal":"650","e":35},{"id":"2"}]}').length, 1); a.equal(K.leseSchaetzung('{}'), null);
a.equal(K.rezeptWerte('G', 4, [{ menge: 800, calories: 150, protein: 21, carbs: 0, fat: 7 }, { menge: 400, calories: 30, protein: 1, carbs: 6, fat: 0 }]).calories, 110);
// Antwort von Claude als Text
const W = { kcal: 150, e: 19, k: 1, f: 8 };
for (const t of ['150 kcal, 19 g Eiweiß, 1 g KH, 8 g Fett', 'Kalorien: ca. 150 kcal\nEiweiß: 19 g\nKohlenhydrate: 1 g\nFett: 8 g', '**Kalorien** 150 **Eiweiß** 19 **Kohlenhydrate** 1 **Fett** 8', '2 Eiklar mit Schinken: Kalorien: 150 kcal, Protein: 19 g, Kohlenhydrate: 1 g, Fett: 8 g', '| Kalorien | 150 kcal |\n| Eiweiß | 19 g |\n| Kohlenhydrate | 1 g |\n| Fett | 8 g |', 'Käse: 90 kcal, 6 g Eiweiß\nGesamt: 150 kcal, 19 g Eiweiß, 1 g Kohlenhydrate, 8 g Fett'])
  a.deepEqual(K.leseWerte(t), W, t);
a.equal(K.leseWerte('1.250 kcal, 40,5 g Eiweiß').kcal, 1250); a.equal(K.leseWerte('1.250 kcal, 40,5 g Eiweiß').e, 40.5); a.equal(K.leseWerte('Das kann ich nicht erkennen.'), null);
// Trainerpläne: höchstens 90 Minuten, alle Übungen vorhanden
const P = new Function('SEITEN', 'BLAETTER', 'document', 'FELD', 'tun', fs.readFileSync('js/plaene.js', 'utf8') + ';return {PLAN_A,PLAN_B,PLAN_KB,PLAN_ZEUS,PLAN_FULL,PLAN_FLOW,PLAN_ZEHN,VORSCHLAG}')({}, {}, { addEventListener() {} }, {}, {});
{ const gross = Object.values(UEB).find(e => K.pauseFuer(e) === 120), klein = Object.values(UEB).find(e => K.pauseFuer(e) === 75); a.ok(gross && klein); a.equal(K.pauseFuer(klein, 180), 180); a.equal(K.pauseFuer(gross, 0), 120); a.equal(K.minuten([{ id: gross.id, s: 10 }], UEB, 180) - K.minuten([{ id: gross.id, s: 10 }], UEB), 10); }
for (const [name, u] of Object.entries(P)) { a.ok(u.every(y => UEB[y.id]), name); a.ok(K.minuten(u, UEB) <= 90); console.log(name, K.minuten(u, UEB), 'Minuten'); }
// Kettlebell: nur die Stufen, die es gibt, und etwa 30 Minuten
{ const g = UEB.Goblet_Squat, x = { s: 3, von: 10, bis: 12 }, l = (kg, wdh) => [{ von: 10, bis: 12, plan: 3, saetze: [1, 2, 3].map(() => ({ kg, wdh })) }];
  a.deepEqual([K.kgWeiter(g, 14, 1), K.kgWeiter(g, 14, -1), K.kgWeiter(g, 12.5, 1), K.kgWeiter(g, 2, -1), K.kgWeiter(UEB.Barbell_Squat, 50, 1)], [17, 11, 14, 0, 52.5]);
  a.equal(K.vorschlag(x, g, l(17, 12)).kg, 20); a.match(K.vorschlag(x, g, l(17, 12)).grund, /3 kg mehr/); a.equal(K.vorschlag(x, g, l(20, 12)).kg, 20);
  a.equal(K.vorschlag(x, g, [...l(17, 7), ...l(17, 7), ...l(17, 7)]).kg, 14);
  a.deepEqual(K.aufwaermsaetze(g, 14).map(y => y.kg), [5, 8, 11]); a.equal(K.minuten(P.PLAN_KB, UEB, 45), 30); a.equal(K.minuten(P.PLAN_ZEUS, UEB, 90), 20); a.equal(new Set(P.PLAN_KB.map(y => y.id)).size, 8); for (const u of [P.PLAN_KB, P.PLAN_ZEUS]) a.ok(u.every(y => K.KB_STUFEN.includes(y.start)));
  for (const y of [...P.PLAN_ZEUS, ...P.PLAN_FULL, ...P.PLAN_FLOW, ...P.PLAN_ZEHN]) { const t = UEB[y.id]; a.equal(K.rundeSek(t), y.bis); a.ok(t.teile.every(id => UEB[id].s.length)); }
  a.deepEqual([...new Set(P.PLAN_FLOW.slice(0, 3).flatMap(y => UEB[y.id].teile))].sort(), [...UEB.Flow_Ganz.teile].sort());
  const z = UEB.Zeus_Complex; a.equal(K.rundeSek(z), 105); a.ok(z.teile.every(id => UEB[id])); a.equal(P.PLAN_ZEUS[0].bis, 105); a.equal(K.vorschlag(P.PLAN_ZEUS[0], z, [{ von: 105, bis: 105, plan: 4, saetze: [1, 2, 3, 4].map(() => ({ kg: 8, wdh: 105 })) }]).kg, 8); }
// Abgleich: Verschlüsselung und Vorrang
(async () => {
  const S = new Function('BLAETTER', 'tun', fs.readFileSync('js/sync.js', 'utf8') + ';return {leiteSchluesselAb,verschluessle,entschluessle,wolkenId,gewinnt,zuB64}')({}, {});
  const k1 = await S.leiteSchluesselAb('Übung macht den Meister', 'u1'), k2 = await S.leiteSchluesselAb('U\u0308bung macht den Meister', 'u1'), k3 = await S.leiteSchluesselAb('Übung macht den Meister', 'u2');
  const w = await S.wolkenId(k1, 'gewicht:2026-12-27'), wert = { id: 'gewicht:2026-12-27', kg: 81.5, t: 'ä'.repeat(1e5) }, c = S.zuB64(await S.verschluessle(k1, w, wert));
  a.match(w, /^[0-9a-f]{64}$/); a.equal(await S.wolkenId(k2, wert.id), w); a.notEqual(await S.wolkenId(k3, wert.id), w);
  a.deepEqual(await S.entschluessle(k2, w, c), wert); a.notEqual(S.zuB64(await S.verschluessle(k1, w, wert)), c);
  await a.rejects(S.entschluessle(k3, w, c)); await a.rejects(S.entschluessle(k1, 'anderes', c));
  const alt = { id: 'x', geaendertAm: 5, v: 1 }, neu = { id: 'x', geaendertAm: 6, v: 0 }, zwilling = { id: 'x', geaendertAm: 5, v: 2 };
  a.ok(S.gewinnt(neu, alt)); a.ok(!S.gewinnt(alt, neu)); a.ok(!S.gewinnt(alt, { ...alt })); a.ok(S.gewinnt(zwilling, alt) !== S.gewinnt(alt, zwilling));
  console.log('Alle Tests bestanden');
})().catch(e => { console.error(e); process.exit(1); });
