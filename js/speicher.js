// Speicher: ein Topf aus Datensätzen { id, typ, geaendertAm, geloescht? } in IndexedDB, komplett im Arbeitsspeicher gespiegelt.
// Gelöscht wird nur per Vermerk, damit der Abgleich Löschungen übertragen kann.
const D = new Map();
let db, nachTyp = {};
const warte = r => new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
function speicherFehler(e) { melde('Speichern fehlgeschlagen: ' + (e?.message || 'unbekannter Fehler') + '. Mach bitte eine Sicherung.'); }

async function ladeSpeicher() {
  const r = indexedDB.open('muskelfeuer', 1);
  r.onupgradeneeded = () => ['daten', 'fotos', 'sicherung', 'sonst'].forEach(n => r.result.createObjectStore(n, { keyPath: 'id' }));
  db = await warte(r);
  for (const x of await warte(db.transaction('daten').objectStore('daten').getAll())) D.set(x.id, x);
  navigator.storage?.persist?.();
}
function schreibe(topf, liste) {
  return new Promise((ja, nein) => {
    const t = db.transaction(topf, 'readwrite');
    liste.forEach(x => t.objectStore(topf).put(x));
    t.oncomplete = ja; t.onabort = t.onerror = () => { speicherFehler(t.error); nein(t.error); };
  });
}
function setzeViele(liste, zeit = Date.now()) {
  const neu = liste.map(x => ({ ...x, geaendertAm: Math.max(zeit, (D.get(x.id)?.geaendertAm || 0) + 1) })) /* auch bei falsch gehender Uhr neuer als der letzte Stand */;
  neu.forEach(x => D.set(x.id, x));
  nachTyp = {}; syncBald();
  return schreibe('daten', neu).catch(() => {});
}
function setze(x) { setzeViele([x]); return D.get(x.id); }
function loesche(id) { const x = D.get(id); setze({ id, typ: x.typ, geloescht: true }); return x; }
const hole = id => { const x = D.get(id); return x && !x.geloescht ? x : null; };
const liste = typ => nachTyp[typ] ||= [...D.values()].filter(x => x.typ === typ && !x.geloescht);
const neueId = () => crypto.randomUUID();

const holeFoto = async id => (await warte(db.transaction('fotos').objectStore('fotos').get(id)))?.daten;
const setzeFoto = (id, daten) => schreibe('fotos', [{ id, daten }]);
const loescheFoto = id => { db.transaction('fotos', 'readwrite').objectStore('fotos').delete(id); };
const holeSonst = async id => (await warte(db.transaction('sonst').objectStore('sonst').get(id)))?.wert;
const setzeSonst = (id, wert) => schreibe('sonst', [{ id, wert }]);

const alleSicherungen = async () => (await warte(db.transaction('sicherung').objectStore('sicherung').getAll())).sort((a, b) => b.zeit - a.zeit);
async function sichere(id) {
  const saetze = [...D.values()], fotos = [];
  for (const x of saetze) if (x.offen) { const daten = await holeFoto(x.id); if (daten) fotos.push({ id: x.id, daten }); }
  await schreibe('sicherung', [{ id, zeit: Date.now(), saetze, fotos }]);
}
async function tagesSicherung() {
  const id = 'tag-' + isoTag(), da = (await alleSicherungen()).filter(s => s.id.startsWith('tag-'));
  if (!D.size || da.some(s => s.id === id)) return;
  await sichere(id);
  const t = db.transaction('sicherung', 'readwrite').objectStore('sicherung');
  da.slice(6).forEach(s => t.delete(s.id));
}
// Stand ersetzen: was in der Sicherung fehlt, bekommt einen Löschvermerk
async function stelleHer(saetze) {
  await sichere('vorher');
  const drin = new Set(saetze.map(x => x.id));
  await setzeViele([...saetze, ...[...D.values()].filter(x => !drin.has(x.id)).map(x => ({ id: x.id, typ: x.typ, geloescht: true }))]);
}
