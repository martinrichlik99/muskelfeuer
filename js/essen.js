// Essen: Tagebuch, Suche, Barcode, Fotos, Rezepte
const EINHEIT = { g: 'g', ml: 'ml', piece: 'Stück' };
const jetztMahl = () => { const h = new Date().getHours(); return h < 10 ? 'frueh' : h >= 11 && h < 15 ? 'mittag' : h >= 17 ? 'abend' : 'snack'; };
const mahlWahl = m => `<label class="feld">Mahlzeit<select data-wechsel="mahl" id="mahl">${Object.entries(MAHLZEITEN).map(([k, t]) => `<option value="${k}" ${k === m ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const feld = (id, titel, wert, art = 'decimal') => `<label class="feld">${titel}<input id="${id}" autocomplete="off" ${art ? `inputmode="${art}"` : 'maxlength="120"'} data-tippt="blatt" data-feld="${id}" value="${esc(typeof wert === 'number' ? kg(wert).replace(/\./g, '') : wert ?? '')}"></label>`;

// ---------- Übersicht: Teller und Makros ----------
const rund = n => kg(Math.round(n));
// Der Tellerrand füllt sich, jede Mahlzeit ist ein eigenes Stück
function teller(l, s) {
  const ziel = profil.kcal, rest = Math.round(ziel - s.kcal), ganz = Math.max(ziel, s.kcal);
  const teile = Object.keys(MAHLZEITEN).map(m => summe(l.filter(x => x.mahl === m)).kcal).filter(k => k > 0);
  let ab = 0;
  const rand = teile.map(k => { const w = k / ganz * 100, stueck = `<circle class="gegessen" cx="120" cy="120" r="101" pathLength="100" stroke-dasharray="${Math.max(.6, w - (teile.length > 1 ? .8 : 0)).toFixed(2)} 100" stroke-dashoffset="${(-ab).toFixed(2)}"/>`; ab += w; return stueck; }).join('');
  return `<div class="tisch">
  <svg class="besteck" viewBox="0 0 30 150" aria-hidden="true"><path d="M5 6v30a10 10 0 0 0 20 0V6M15 6v138"/></svg>
  <div class="teller"><svg viewBox="0 0 240 240" role="img" aria-label="${rund(s.kcal)} von ${kg(ziel)} Kilokalorien gegessen"><circle class="rand" cx="120" cy="120" r="101"/><g transform="rotate(-90 120 120)">${rand}</g><circle class="mulde" cx="120" cy="120" r="82"/></svg>
   <p><b class="zahl">${rund(Math.abs(rest))}</b><span>${rest >= 0 ? 'kcal übrig' : 'kcal über dem Ziel'}</span><small class="zahl">${rund(s.kcal)} von ${kg(ziel)} gegessen</small></p></div>
  <svg class="besteck" viewBox="0 0 30 150" aria-hidden="true"><path d="M11 144V6c11 6 14 34 13 74H11"/></svg></div>`;
}
const makros = s => `<div class="makros">${[['e', 'Eiweiß'], ['k', 'Kohlenhydrate'], ['f', 'Fett']].map(([m, name]) => {
  const ziel = profil[m], rest = Math.round(ziel) - Math.round(s[m]);
  return `<div class="makro ${m}"><strong>${name}</strong><span class="zahl">${rund(s[m])} g gegessen</span><span class="zahl uebrig">${rest >= 0 ? `${kg(rest)} g übrig` : `${kg(-rest)} g über dem Ziel`}</span><div class="balken"><i style="width:${Math.min(100, s[m] / ziel * 100).toFixed(1)}%"></i></div></div>`;
}).join('')}</div>`;
const WEG = { foto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', zuletzt: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', suche: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 5 5"/>', barcode: '<path d="M4 6v12M8 6v12M11 6v12M15 6v12M17.5 6v12M20 6v12"/>' };
const wegBild = w => `<svg viewBox="0 0 24 24" aria-hidden="true">${WEG[w]}</svg>`;
const essenZeile = x => `<button class="posten" data-a="${x.offen ? 'schaetzen' : 'eintragAuf'}" data-w="${esc(x.id)}">${x.foto ? `<img data-foto="${esc(x.id)}" alt="">` : ''}<span><strong>${esc(x.offen ? x.notiz || 'Foto ohne Notiz' : x.name)}</strong>${x.offen ? '<small class="eintragen">Werte eintragen</small>' : `<small>${x.einheit === 'piece' && x.menge === 1 ? '' : `${kg(x.menge)} ${EINHEIT[x.einheit]}, `}${kg(x.e)} g Eiweiß</small>`}</span>${x.offen ? '' : `<span class="zahl">${x.ca ? 'ca. ' : ''}${kg(x.kcal)} kcal</span>`}</button>`;
const essenGruppen = l => Object.entries(MAHLZEITEN).map(([m, name]) => {
  const teil = l.filter(x => x.mahl === m), kcal = summe(teil).kcal;
  return teil.length ? `<section class="gang"><h3><span>${name}</span>${kcal ? `<span class="zahl">${rund(kcal)} kcal</span>` : ''}</h3>${teil.map(essenZeile).join('')}</section>` : '';
}).join('');

SEITEN.essen = () => {
  const tag = zustand.tag, l = essenAm(tag), s = summe(l), offen = liste('essen').filter(x => x.offen), heute = tag === isoTag(), offenHeute = l.filter(x => x.offen).length;
  return `<div class="essen">
  <div class="kopf tagwahl"><button data-a="tag" data-w="-1" aria-label="Tag davor">‹</button><div><h1>${heute ? 'Heute' : datumText(tag, { weekday: 'long' })}</h1><p class="leise klein">${heute ? datumText(tag) : datumText(tag, { day: 'numeric', month: 'long' })}</p></div><button data-a="tag" data-w="1" aria-label="Tag danach" ${heute ? 'disabled' : ''}>›</button></div>
  <div class="block uebersicht">${teller(l, s)}${offenHeute ? `<p class="offen klein">${mehrzahl(offenHeute, 'Foto zählt', 'Fotos zählen')} noch nicht mit</p>` : ''}${makros(s)}</div>
  <div class="wege"><label class="foto datei"><span>${wegBild('foto')}${breit.matches ? 'Foto hinzufügen' : 'Essen fotografieren'}</span><input type="file" accept="image/*" data-datei="foto"></label><button data-a="sucheEssen" data-w="zuletzt">${wegBild('zuletzt')}Zuletzt</button><button data-a="sucheEssen" data-w="suche">${wegBild('suche')}Suchen</button><button data-a="scanne">${wegBild('barcode')}Barcode</button></div>
  <div class="rechts block"><h2>${heute ? 'Heute gegessen' : 'An diesem Tag gegessen'}</h2>
  ${essenGruppen(l) || '<p class="leise" style="margin-top:10px">Noch nichts eingetragen. Du musst auch nicht.</p>'}
  ${offen.length && breit.matches ? `<div class="stapel" style="border-top:1px solid var(--linie);padding-top:14px"><button class="knopf" data-a="bereitlegen">${mehrzahl(offen.length, 'Foto', 'Fotos')} für Claude bereitlegen</button><label class="knopf zweit datei">Schätzung einlesen<input type="file" accept=".json,application/json" data-datei="schaetzung"></label><p class="leise klein">Für mehrere Fotos auf einmal: Leg sie in den Ordner „Essensfotos“, bitte Claude um die Schätzung und lies dann die Datei schaetzung.json ein. Einzelne Fotos trägst du direkt oben ein.</p></div>` : ''}
  </div></div>`;
};

// ---------- Suchen ----------
let netz = { begriff: '', l: [], text: '' }, gefunden = [];
const eigeneFoods = () => liste('lebensmittel').map(x => ({ ...x.food, satz: x.id }));
function zuletztGegessen() {
  const m = new Map();
  [...liste('essen')].filter(x => !x.offen).sort((a, b) => b.zeit - a.zeit).forEach(x => { if (!m.has(x.name)) m.set(x.name, alsLebensmittel(x)); });
  return [...m.values()].slice(0, 40);
}
function foodTreffer(b) {
  const t = b.q.trim().toLowerCase();
  if (!t) return b.reiter === 'favoriten' ? liste('favorit').map(x => x.food) : b.reiter === 'eigene' ? eigeneFoods() : zuletztGegessen();
  const eigen = [...eigeneFoods(), ...liste('favorit').map(x => x.food), ...zuletztGegessen()].filter(f => f.name.toLowerCase().includes(t)), namen = new Set();
  return [...eigen, ...FoodsDE.search(t), ...(netz.begriff === t ? netz.l : [])].filter(f => !namen.has(f.name) && namen.add(f.name));
}
function foodListe(b) {
  gefunden = foodTreffer(b);
  const t = b.q.trim();
  return gefunden.map((f, i) => `<button class="posten" data-a="waehle" data-w="${i}"><span><strong>${esc(f.name)}</strong><small>${f.rezept ? 'Rezept, ' : ''}${kg(f.calories)} kcal je ${f.unit === 'piece' ? 'Stück' : `100 ${f.unit}`}, ${kg(f.protein)} g Eiweiß</small></span></button>`).join('') + (gefunden.length ? '' : `<p class="leise" style="padding:14px 0">${t ? 'Nichts gefunden.' : { favoriten: 'Noch keine Favoriten. Tippe beim Eintragen auf „Als Favorit merken“.', eigene: 'Noch keine eigenen Lebensmittel oder Rezepte.' }[b.reiter] || 'Hier steht, was du zuletzt gegessen hast.'}</p>`)
    + (t && !b.zutat ? `<div class="stapel" style="margin-top:14px"><button class="knopf zweit" data-a="netzsuche">Fertigprodukte im Netz suchen</button>${netz.text ? `<p class="leise klein">${esc(netz.text)}</p>` : ''}</div>` : '');
}
BLAETTER.sucheEssen = b => blattHtml('Essen suchen', `<h2>${b.zutat ? 'Zutat wählen' : b.fuer ? 'Ähnliches wählen' : 'Essen eintragen'}</h2><input class="suche" style="margin:0;flex:none" id="foodsuche" type="search" data-tippt="foodSuche" placeholder="Zum Beispiel Skyr" aria-label="Lebensmittel suchen" value="${esc(b.q)}">
 <div class="chips">${[['zuletzt', 'Zuletzt'], ['favoriten', 'Favoriten'], ['eigene', 'Eigene']].map(([k, t]) => `<button data-a="reiter" data-w="${k}" aria-pressed="${!b.q && b.reiter === k}">${t}</button>`).join('')}</div>
 <div class="rollt" id="foodliste">${foodListe(b)}</div>
 ${b.zutat ? '<button class="knopf zweit" data-a="zumRezept">Zurück zum Rezept</button>' : b.fuer ? '<button class="knopf zweit" data-a="zumFood">Zurück</button>' : '<div class="zwei" style="flex:none"><button class="knopf zweit" data-a="neuesFood">Selbst anlegen</button><button class="knopf zweit" data-a="neuesRezept">Neues Rezept</button></div><button class="knopf zweit" data-a="zu">Schließen</button>'}`, 'hoch');

// ---------- Portion ----------
BLAETTER.portion = b => {
  const f = b.food, w = naehrwerte(f, zahl(b.menge)), fav = hole('fav:' + f.id), stufen = f.unit === 'piece' ? [1, 2, 3] : [...new Set(f.unit === 'ml' ? [f.portion, 125, 200, 250, 330, 500] : [f.portion, 50, 100, 150, 200, 250])].filter(Boolean).slice(0, 6);
  return blattHtml(f.name, `<h2>${esc(f.name)}</h2><div class="stapel">
  ${feld('menge', f.unit === 'piece' ? 'Stück' : `Menge in ${f.unit === 'ml' ? 'Milliliter' : 'Gramm'}`, b.menge)}
  <div class="chips">${stufen.map(n => `<button data-a="menge" data-w="${n}">${kg(n)}${f.unit === 'piece' ? '' : ' ' + f.unit}</button>`).join('')}</div>
  ${mahlWahl(b.mahl)}
  <div class="block" style="background:var(--grund)" id="naehr">${naehrHtml(w)}</div>
  <button class="knopf" data-a="speichereEssen">${b.id ? 'Änderung speichern' : 'Eintragen'}</button>
  <button class="knopf zweit" data-a="favorit">${fav ? 'Aus Favoriten nehmen' : 'Als Favorit merken'}</button>
  ${f.satz ? `<button class="knopf zweit" data-a="foodAuf">${f.rezept ? 'Rezept' : 'Lebensmittel'} bearbeiten</button>` : ''}
  <button class="knopf zweit" data-a="zu">Abbrechen</button>
  ${b.id ? '<button class="loesch" data-a="essenweg">Eintrag löschen</button>' : ''}</div>`);
};
const naehrHtml = w => `<b class="zahl gross">${kg(w.kcal)}</b> kcal<p class="leise klein">${kg(w.e)} g Eiweiß, ${kg(w.k)} g Kohlenhydrate, ${kg(w.f)} g Fett</p>`;
const portion = (food, mehr = {}) => zeige('portion', { food, menge: food.portion || 100, mahl: jetztMahl(), ...mehr });

BLAETTER.food = b => blattHtml('Eigenes Lebensmittel', `<h2>${b.satz ? 'Lebensmittel bearbeiten' : 'Eigenes Lebensmittel'}</h2><div class="stapel">
 ${b.barcode && !b.satz ? `<p class="leise klein">${b.vorlage ? `Vorausgefüllt mit den Werten von „${esc(b.vorlage)}“. Vergleiche sie mit der Packung.` : `${b.name ? 'Zu diesem Produkt stehen im Netz keine Kalorien.' : 'Dieses Produkt ist noch nicht bekannt.'} Trag sie von der Packung ein oder nimm die Werte von etwas Ähnlichem.`} Beim nächsten Mal findet es der Barcode.</p>` : ''}
 ${feld('name', 'Name', b.name, '')}
 <label class="feld">Werte gelten für<select data-wechsel="einheit"><option value="g" ${b.unit === 'g' ? 'selected' : ''}>100 Gramm</option><option value="ml" ${b.unit === 'ml' ? 'selected' : ''}>100 Milliliter</option><option value="piece" ${b.unit === 'piece' ? 'selected' : ''}>1 Stück oder Portion</option></select></label>
 <div class="felder">${feld('calories', 'Kalorien (kcal)', b.calories)}${feld('protein', 'Eiweiß (g)', b.protein)}${feld('carbs', 'Kohlenhydrate (g)', b.carbs)}${feld('fat', 'Fett (g)', b.fat)}</div>
 ${b.satz ? '' : '<button class="knopf zweit" data-a="aehnliches">Werte von etwas Ähnlichem nehmen</button>'}
 <button class="knopf" data-a="speichereFood">${b.satz ? 'Speichern' : 'Weiter zur Menge'}</button><button class="knopf zweit" data-a="zu">Abbrechen</button>${b.satz ? '<button class="loesch" data-a="foodweg">Löschen</button>' : ''}</div>`);
BLAETTER.rezept = b => {
  const ok = b.zutaten.some(z => z.menge > 0), w = ok && rezeptWerte(b.name, Math.max(1, zahl(b.portionen)), b.zutaten.filter(z => z.menge > 0));
  return blattHtml('Rezept', `<h2>${b.satz ? 'Rezept bearbeiten' : 'Neues Rezept'}</h2><div class="stapel">${feld('name', 'Name', b.name, '')}${feld('portionen', 'Portionen', b.portionen, 'numeric')}
  <div>${b.zutaten.map((z, i) => `<div class="posten"><span><strong>${esc(z.name)}</strong></span><label class="feld" style="display:flex;align-items:center;gap:6px"><input style="width:84px" inputmode="decimal" aria-label="Gramm ${esc(z.name)}" data-tippt="zutat" data-wechsel="neuRechnen" data-i="${i}" value="${kg(z.menge).replace(/\./g, '')}"> g</label><button class="warn" style="min-height:44px" data-a="zutatweg" data-w="${i}">Weg</button></div>`).join('') || '<p class="leise">Noch keine Zutat.</p>'}</div>
  <button class="knopf zweit" data-a="zutat">Zutat hinzufügen</button>
  ${ok ? `<p class="klein">Eine Portion hat ${kg(w.portion)} g und ${kg(naehrwerte(w, w.portion).kcal)} kcal.</p>` : ''}
  <button class="knopf" data-a="speichereRezept">Rezept speichern</button><button class="knopf zweit" data-a="zu">Abbrechen</button>${b.satz ? '<button class="loesch" data-a="foodweg">Rezept löschen</button>' : ''}</div>`);
};

// ---------- Fotos ----------
BLAETTER.foto = b => blattHtml('Foto merken', `<h2>Foto merken</h2><div class="stapel"><img class="vorschau" src="${b.daten}" alt="Dein Essen">
 ${feld('notiz', 'Notiz, hilft beim Schätzen', b.notiz, '')}${mahlWahl(b.mahl)}
 <button class="knopf" data-a="speichereFoto">Speichern, später schätzen</button><button class="knopf zweit" data-a="zu">Verwerfen</button></div>`);
BLAETTER.schaetzen = b => blattHtml('Werte eintragen', `<h2>Werte eintragen</h2><div class="stapel"><img class="vorschau" data-foto="${esc(b.id)}" alt="Dein Essen">
 ${breit.matches ? '' : `<p class="klein">Du kennst die Werte? Trag sie unten ein. Sonst frag Claude:</p>
 <button class="knopf zweit" data-a="frageClaude">Foto an Claude schicken</button>`}
 <label class="feld">Antwort von Claude hier einfügen<textarea id="antwort" rows="2" autocomplete="off" data-tippt="antwort" placeholder="150 kcal, 19 g Eiweiß, 1 g Kohlenhydrate, 8 g Fett">${esc(b.antwort)}</textarea></label>
 <p class="leise klein" id="antwortstand" role="status">${esc(antwortText(b))}</p>
 ${feld('name', 'Was war es?', b.name, '')}<div class="felder">${feld('kcal', 'Kalorien (kcal)', b.kcal)}${feld('e', 'Eiweiß (g)', b.e)}${feld('k', 'Kohlenhydrate (g)', b.k)}${feld('f', 'Fett (g)', b.f)}</div>
 <button class="knopf" data-a="speichereSchaetzung">Übernehmen</button><button class="knopf zweit" data-a="zu">Später</button><button class="loesch" data-a="essenweg">Foto löschen</button></div>`);
const antwortText = b => !b.antwort?.trim() ? 'Die Felder darunter füllen sich dann von selbst.' : leseWerte(b.antwort) ? 'Werte erkannt. Prüfe sie und tippe auf „Übernehmen“.' : 'Darin finde ich keine Kalorien. Trag die Werte unten ein.';
BLAETTER.geschaetzt = b => blattHtml('Schätzung prüfen', `<h2>Schätzung prüfen</h2><p class="leise klein">Es zählt erst, wenn du übernimmst.</p>
 ${b.werte.map((w, i) => `<div class="posten"><img data-foto="${esc(w.id)}" alt=""><span><strong>${esc(w.name)}</strong><small>ca. ${kg(w.e)} g Eiweiß${w.hinweis ? `. ${esc(w.hinweis)}` : ''}</small></span><label class="feld" style="width:96px"><input inputmode="numeric" aria-label="Kalorien ${esc(w.name)}" data-tippt="geschaetzt" data-i="${i}" value="${w.kcal}"></label></div>`).join('')}
 <div class="stapel" style="margin-top:14px"><button class="knopf" data-a="uebernimmSchaetzung">Übernehmen</button><button class="knopf zweit" data-a="zu">Abbrechen</button></div>`);
async function kleinesBild(datei) {
  const b = await createImageBitmap(datei, { imageOrientation: 'from-image' }), f = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = b.width * f; c.height = b.height * f; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}
async function gibAus(dateien) { // teilen am Handy, sonst herunterladen
  if (!breit.matches && navigator.canShare?.({ files: dateien })) return navigator.share({ files: dateien }).then(() => true, e => { if (e.name !== 'AbortError') melde('Teilen hat nicht geklappt: ' + e.message); return false; });
  for (const f of dateien) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
  return true;
}
Object.assign(DATEI, {
  foto: async ([f]) => { try { zeige('foto', { daten: await kleinesBild(f), notiz: '', mahl: jetztMahl() }); } catch { melde('Dieses Bild kann der Browser nicht öffnen. Nimm ein JPG.'); } },
  schaetzung: async ([f]) => {
    const l = leseSchaetzung(await f.text()), werte = (l || []).filter(w => hole(w.id)?.offen);
    if (!l) return melde('Das ist keine Schätzung. Nimm die Datei schaetzung.json.');
    werte.length ? zeige('geschaetzt', { werte }) : melde('Zu diesen Fotos gibt es hier keine offene Mahlzeit.');
  }
});

// ---------- Barcode ----------
const OFF_FELDER = 'code,product_name,product_name_de,brands,nutriments,nutrition,quantity,product_quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,categories_tags';
const wieVorlage = f => ({ vorlage: f.name, unit: f.unit, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat });
async function ausBarcode(code) {
  const da = [...liste('lebensmittel'), ...liste('favorit')].find(x => x.food.barcode === code);
  if (da) return portion(da.typ === 'lebensmittel' ? { ...da.food, satz: da.id } : da.food);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FELDER}`);
    if (!r.ok && r.status !== 404) throw 0;
    const d = await r.json(), f = d.status === 1 && ausOFF({ ...d.product, code });
    if (f && f.calories !== null) { const { aehnlich: _, ...food } = f; return portion(food); }
    if (!f) return zeige('food', { barcode: code, unit: 'g', name: '' });
    const v = f.aehnlich && FoodsDE.search(f.aehnlich.toLowerCase()).find(y => y.name === f.aehnlich);
    zeige('food', { barcode: code, unit: f.unit, name: f.name, portion: f.portion, ...(v ? wieVorlage(v) : { protein: f.protein || '', carbs: f.carbs || '', fat: f.fat || '' }) });
  } catch { zustand.blatt = null; melde('Keine Verbindung. Versuch den Barcode später noch einmal.'); }
}
let leser;
function stoppeScanner() { leser?.reset(); leser = null; }
BLAETTER.scanner = b => blattHtml('Barcode scannen', `<h2>Barcode scannen</h2><div class="stapel"><video class="scanner" id="video" muted playsinline></video><p class="leise" id="scantext">${esc(b.text)}</p><label class="feld">Oder Nummer eintippen<input id="barcode" inputmode="numeric" autocomplete="off" data-wechsel="barcode"></label><button class="knopf zweit" data-a="zu">Schließen</button></div>`);
async function starteScanner() {
  try {
    if (!window.ZXing) await new Promise((ja, nein) => { const s = document.createElement('script'); s.src = 'daten/zxing.min.js'; s.onload = ja; s.onerror = nein; document.head.append(s); });
    if (zustand.blatt?.art !== 'scanner') return;
    leser = new ZXing.BrowserMultiFormatReader();
    await leser.decodeFromVideoDevice(null, 'video', async r => { if (r && leser) { stoppeScanner(); await ausBarcode(r.getText()); male(); } });
  } catch { const t = document.getElementById('scantext'); if (t) t.textContent = 'Die Kamera ist nicht erreichbar. Erlaube sie im Browser oder tippe die Nummer ein.'; }
}

// ---------- Aktionen ----------
const blattWerte = (b, namen) => Object.fromEntries(namen.map(n => [n, Math.max(0, r1(zahl(b[n])))]));
const essenWegMitZurueck = x => { loesche(x.id); zustand.blatt = null; melde('Eintrag gelöscht', () => setze(x)); };
Object.assign(FELD, {
  mahl: v => { zustand.blatt.mahl = v; },
  einheit: v => { zustand.blatt.unit = v; },
  neuRechnen: () => {},
  barcode: async v => { const c = v.replace(/\D/g, ''); if (c.length < 8) return melde('Ein Barcode hat mindestens 8 Ziffern.'); stoppeScanner(); await ausBarcode(c); male(); },
  blatt: (v, el) => { const b = zustand.blatt; b[el.dataset.feld] = v; if (b.art === 'portion') document.getElementById('naehr').innerHTML = naehrHtml(naehrwerte(b.food, zahl(v))); },
  foodSuche: v => { zustand.blatt.q = v; netz.text = ''; document.getElementById('foodliste').innerHTML = foodListe(zustand.blatt); },
  zutat: (v, el) => { zustand.blatt.zutaten[el.dataset.i].menge = Math.max(0, zahl(v)); },
  antwort: v => {
    const b = zustand.blatt, w = leseWerte(v); b.antwort = v;
    if (w) for (const k of ['kcal', 'e', 'k', 'f']) { b[k] = w[k] ?? ''; document.querySelector(`[data-feld="${k}"]`).value = w[k] === undefined ? '' : String(w[k]).replace('.', ','); }
    document.getElementById('antwortstand').textContent = antwortText(b);
  },
  geschaetzt: (v, el) => { zustand.blatt.werte[el.dataset.i].kcal = Math.max(0, Math.round(zahl(v))); }
});
Object.assign(tun, {
  tag: w => { const n = tagPlus(zustand.tag, +w); if (n <= isoTag()) zustand.tag = n; },
  sucheEssen: w => { zeige('sucheEssen', { q: '', reiter: 'zuletzt' }); if (w === 'suche') setTimeout(() => document.getElementById('foodsuche')?.focus()); },
  reiter: w => { zustand.blatt.reiter = w; zustand.blatt.q = ''; },
  waehle: w => {
    const f = gefunden[w], b = zustand.blatt;
    if (b.fuer) { zustand.blatt = { ...b.fuer, ...wieVorlage(f) }; return; }
    if (!b.zutat) return portion(f);
    if (f.unit === 'piece') return melde('Zutaten brauchen Werte je 100 Gramm.');
    b.zutat.zutaten.push({ name: f.name, menge: f.portion || 100, calories: f.calories, protein: f.protein, carbs: f.carbs, fat: f.fat }); zustand.blatt = b.zutat;
  },
  netzsuche: async () => {
    const t = zustand.blatt.q.trim().toLowerCase(); netz = { begriff: t, l: [], text: 'Suche läuft …' };
    try {
      const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(t)}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FELDER}`);
      if (!r.ok) throw 0;
      const l = (await r.json()).products.map(ausOFF).filter(f => f.calories !== null).map(({ aehnlich: _, ...f }) => f); netz = { begriff: t, l, text: l.length ? `${mehrzahl(l.length, 'Produkt', 'Produkte')} aus Open Food Facts, siehe Ende der Liste.` : 'Auch im Netz nichts gefunden.' };
    } catch { netz.text = 'Die Datenbank antwortet gerade nicht. Versuch es in einer Minute noch einmal.'; }
    if (zustand.blatt?.art === 'sucheEssen') male();
  },
  scanne: () => { zeige('scanner', { text: 'Halte den Barcode ruhig vor die Kamera.' }); setTimeout(starteScanner); },
  menge: w => { zustand.blatt.menge = +w; },
  eintragAuf: w => { const x = hole(w); portion(alsLebensmittel(x), { id: w, menge: x.menge, mahl: x.mahl }); },
  speichereEssen: () => {
    const b = zustand.blatt, menge = zahl(b.menge), f = b.food, alt = b.id ? hole(b.id) : { id: neueId(), typ: 'essen', datum: zustand.tag, zeit: Date.now() };
    if (menge <= 0) return melde('Trag eine Menge ein.');
    setze({ ...alt, mahl: b.mahl, name: f.name, menge, einheit: f.unit, ...naehrwerte(f, menge), foodId: f.id }); zustand.blatt = null;
  },
  essenweg: () => { const x = hole(zustand.blatt.id); essenWegMitZurueck(x); },
  favorit: () => { const { satz: _, ...food } = zustand.blatt.food, id = 'fav:' + food.id; hole(id) ? loesche(id) : setze({ id, typ: 'favorit', food }); },
  neuesFood: () => zeige('food', { name: zustand.blatt.q, unit: 'g' }),
  aehnliches: () => zeige('sucheEssen', { q: '', reiter: 'zuletzt', fuer: zustand.blatt }),
  zumFood: () => { zustand.blatt = zustand.blatt.fuer; },
  foodAuf: () => { const f = zustand.blatt.food; f.rezept ? zeige('rezept', { satz: f.satz, name: f.name, ...structuredClone(f.rezept) }) : zeige('food', { ...f }); },
  speichereFood: () => {
    const b = zustand.blatt, name = String(b.name || '').trim(), w = blattWerte(b, ['calories', 'protein', 'carbs', 'fat']);
    if (!name || String(b.calories ?? '').trim() === '') return melde('Name und Kalorien fehlen noch.');
    const id = b.satz || 'lm:' + neueId(), food = { id: hole(id)?.food.id || id, name, unit: b.unit, portion: b.portion && b.unit !== 'piece' ? b.portion : b.unit === 'piece' ? 1 : 100, ...w, ...(b.barcode ? { barcode: b.barcode } : {}) };
    setze({ id, typ: 'lebensmittel', food }); portion({ ...food, satz: id });
  },
  foodweg: () => { const alt = loesche(zustand.blatt.satz); zustand.blatt = null; melde(alt.food.name + ' gelöscht', () => setze(alt)); },
  neuesRezept: () => zeige('rezept', { name: zustand.blatt.q, portionen: 1, zutaten: [] }),
  zutat: () => zeige('sucheEssen', { q: '', reiter: 'zuletzt', zutat: zustand.blatt }),
  zutatweg: w => { zustand.blatt.zutaten.splice(w, 1); },
  zumRezept: () => { zustand.blatt = zustand.blatt.zutat; },
  speichereRezept: () => {
    const b = zustand.blatt, name = String(b.name || '').trim(), z = b.zutaten.filter(x => x.menge > 0);
    if (!name || !z.length) return melde('Name und mindestens eine Zutat fehlen noch.');
    const id = b.satz || 'lm:' + neueId(), food = { id: hole(id)?.food.id || id, ...rezeptWerte(name, Math.max(1, zahl(b.portionen)), z) };
    setze({ id, typ: 'lebensmittel', food }); portion({ ...food, satz: id });
  },
  speichereFoto: async () => {
    const b = zustand.blatt, id = neueId(); zustand.blatt = null;
    try { await setzeFoto(id, b.daten); } catch { return; }
    setze({ id, typ: 'essen', datum: zustand.tag, zeit: Date.now(), mahl: b.mahl, name: '', notiz: b.notiz.trim(), foto: true, offen: true, menge: 1, einheit: 'piece', kcal: 0, e: 0, k: 0, f: 0, foodId: null }); male();
  },
  schaetzen: w => {
    zeige('schaetzen', { id: w, name: hole(w).notiz });
    // Bild schon jetzt laden: Teilen klappt am iPhone nur unmittelbar nach dem Tippen
    const b = zustand.blatt; holeFoto(w).then(d => { if (d) b.datei = new File([vonB64(d.split(',')[1])], 'essen.jpg', { type: 'image/jpeg' }); }).catch(() => {});
  },
  frageClaude: () => {
    const b = zustand.blatt, notiz = b.name?.trim();
    if (!b.datei) return melde('Das Foto ist auf diesem Gerät nicht vorhanden.');
    const text = `Schätze die Nährwerte dieser Mahlzeit${notiz ? ` (${notiz})` : ''}. Antworte nur mit einer Zeile in dieser Form, mit deinen Zahlen statt X: X kcal, X g Eiweiß, X g Kohlenhydrate, X g Fett`;
    if (navigator.canShare?.({ files: [b.datei], text })) navigator.share({ files: [b.datei], text }).catch(e => { if (e.name !== 'AbortError') { melde('Teilen hat nicht geklappt: ' + e.message); } });
    else gibAus([b.datei]);
  },
  speichereSchaetzung: () => {
    const b = zustand.blatt, w = blattWerte(b, ['kcal', 'e', 'k', 'f']);
    if (!w.kcal) return melde('Trag die Kalorien ein.');
    uebernimm([{ ...w, id: b.id, name: b.name?.trim() || 'Mahlzeit', menge: 1, einheit: 'piece' }]);
  },
  uebernimmSchaetzung: () => uebernimm(zustand.blatt.werte),
  bereitlegen: async () => {
    const l = liste('essen').filter(x => x.offen), dateien = [];
    for (const x of l) { const d = await holeFoto(x.id); if (d) dateien.push(new File([await (await fetch(d)).blob()], x.id + '.jpg', { type: 'image/jpeg' })); }
    const angaben = JSON.stringify({ muskelfeuer: 1, art: 'fotos', fotos: l.map(x => ({ id: x.id, datei: x.id + '.jpg', datum: x.datum, mahlzeit: MAHLZEITEN[x.mahl], notiz: x.notiz })) }, null, 2);
    if (breit.matches && window.showDirectoryPicker) {
      try {
        const o = await showDirectoryPicker({ id: 'essensfotos', mode: 'readwrite' });
        for (const f of [...dateien, new File([angaben], 'fotos.json')]) { const s = await (await o.getFileHandle(f.name, { create: true })).createWritable(); await s.write(f); await s.close(); }
        melde(`${mehrzahl(dateien.length, 'Foto liegt', 'Fotos liegen')} im Ordner „${o.name}“`);
      } catch (e) { if (e.name !== 'AbortError') melde('Ablegen hat nicht geklappt: ' + e.message); }
    } else if (await gibAus([...dateien, new File([angaben], 'fotos.json', { type: 'application/json' })])) melde('Fotos weitergegeben');
  }
});
function uebernimm(werte) {
  setzeViele(werte.map(({ hinweis, ...w }) => ({ ...hole(w.id), ...w, ca: true, offen: false, foto: false })));
  werte.forEach(w => loescheFoto(w.id));
  zustand.blatt = null; melde(mehrzahl(werte.length, 'Mahlzeit', 'Mahlzeiten') + ' übernommen, Foto gelöscht');
}
