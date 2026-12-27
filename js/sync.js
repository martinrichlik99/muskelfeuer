// Abgleich zwischen Geräten: Firestore speichert nur Chiffretext, der Schlüssel verlässt das Gerät nie.
// apiKey und projectId sind öffentliche Angaben, den Zugriff regeln Anmeldung und firestore.rules.
const FIREBASE = { apiKey: 'AIzaSyDFMvN9bbTZDkaYZ4bTR-dqhj6h83xyH3M', projectId: 'muskelfeuer' };
const ANMELDUNG = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword', ERNEUERN = 'https://securetoken.googleapis.com/v1/token', FIRESTORE = 'https://firestore.googleapis.com/v1/';

// ---------- Verschlüsselung ----------
const zuB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const vonB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const bytes = t => new TextEncoder().encode(t);
async function leiteSchluesselAb(kennwort, uid) {
  const roh = await crypto.subtle.importKey('raw', bytes(kennwort.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: bytes('muskelfeuer:' + uid), iterations: 600000 }, roh, 512);
  return {
    aes: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.importKey('raw', b.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  };
}
// Auch die Kennungen verraten etwas (Datum, Lebensmittel), deshalb steht in der Cloud nur ihr HMAC
const wolkenId = async (s, id) => [...new Uint8Array(await crypto.subtle.sign('HMAC', s.mac, bytes(id)))].map(x => x.toString(16).padStart(2, '0')).join('');
async function verschluessle(s, wid, wert) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytes(wid) }, s.aes, bytes(JSON.stringify(wert)))), raus = new Uint8Array(12 + c.length);
  raus.set(iv); raus.set(c, 12);
  return raus;
}
const entschluessle = async (s, wid, b64) => { const b = vonB64(b64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: bytes(wid) }, s.aes, b.subarray(12)))); };

// Neuer gewinnt. Bei gleicher Zeit entscheidet der Inhalt, damit beide Geräte dasselbe wählen
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const gewinnt = (fremd, eigen) => !eigen || fremd.geaendertAm > eigen.geaendertAm || (fremd.geaendertAm === eigen.geaendertAm && JSON.stringify(fremd) > JSON.stringify(eigen));

// ---------- Verbindung ----------
let sync = null, zugang = null, laeuft = false, nochmal = false, bald, syncFehler = '';
const wurzel = () => `projects/${FIREBASE.projectId}/databases/(default)/documents`;
async function ruf(url, koerper, token) {
  const r = await fetch(url, { method: koerper ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(60000), headers: { ...(koerper ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: koerper && JSON.stringify(koerper) }).catch(() => { throw Object.assign(new Error('offline'), { netz: true }); });
  const d = await r.json();
  if (!r.ok) { const f = (Array.isArray(d) ? d[0] : d).error; throw Object.assign(new Error(f?.message || 'Fehler ' + r.status), { code: r.status }); }
  return d;
}
function fehlerText(e) {
  const m = e.message || '';
  if (e.netz) return 'Keine Verbindung. Der Abgleich läuft weiter, sobald das Internet da ist.';
  if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|MISSING_PASSWORD/.test(m)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/TOO_MANY_ATTEMPTS/.test(m)) return 'Zu viele Versuche. Warte ein paar Minuten.';
  if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(m)) return 'Die Anmeldung ist abgelaufen. Trenne den Abgleich und verbinde neu.';
  if (e.code === 429) return 'Das kostenlose Tageskontingent ist aufgebraucht. Morgen geht es weiter.';
  if (e.code === 403) return 'Firebase lehnt den Zugriff ab. Prüfe die Firestore-Regeln.';
  if (e.name === 'OperationError') return 'Die Daten in der Cloud lassen sich mit diesem Kennwort nicht lesen.';
  return 'Der Abgleich hat nicht geklappt: ' + m;
}
async function holeToken(s) {
  if (zugang?.uid === s.uid && zugang.bis > Date.now()) return zugang.token;
  const d = await ruf(`${ERNEUERN}?key=${FIREBASE.apiKey}`, { grant_type: 'refresh_token', refresh_token: s.refresh });
  s.refresh = d.refresh_token;
  zugang = { uid: s.uid, token: d.id_token, bis: Date.now() + (d.expires_in - 300) * 1000 };
  return zugang.token;
}

// ---------- Abgleich ----------
// Nie in eine offene Eingabe hineinladen: Fremdes wartet, Eigenes geht trotzdem hinaus
const frei = () => !zustand.blatt && !zieht && !(zustand.seite === 'plaene' && bau.offen) && !document.activeElement?.matches('input,select,textarea');
const merke = async s => { if (sync === s) await setzeSonst('sync', s); };

async function holeFremdes(s) {
  // Eine Minute Überlappung, weil Schreibzeit und Sichtbarkeit am Server leicht auseinanderliegen
  const ab = s.cursor ? new Date(Date.parse(s.cursor) - 60000).toISOString() : '1970-01-01T00:00:00Z';
  const antwort = await ruf(`${FIRESTORE}${wurzel()}/nutzer/${s.uid}:runQuery`, { structuredQuery: { from: [{ collectionId: 'saetze' }], where: { fieldFilter: { field: { fieldPath: 'zeit' }, op: 'GREATER_THAN', value: { timestampValue: ab } } }, orderBy: [{ field: { fieldPath: 'zeit' }, direction: 'ASCENDING' }] } }, await holeToken(s));
  const fremd = await Promise.all(antwort.filter(x => x.document).map(x => entschluessle(s, x.document.name.split('/').pop(), x.document.fields.c.bytesValue)));
  for (const x of fremd) { if (x._bild) await setzeFoto(x.id, x._bild); delete x._bild; }
  let neu = fremd.filter(x => gewinnt(x, D.get(x.id)));
  const wartet = new Set(neu.length && !frei() ? neu.map(x => x.id) : []);
  if (wartet.size) neu = [];
  if (neu.length) {
    await schreibe('daten', neu);
    neu.filter(x => gewinnt(x, D.get(x.id))).forEach(x => D.set(x.id, x));
    nachTyp = {}; profil = hole('profil') || profil; baueUebungen();
  }
  for (const x of fremd) if (!wartet.has(x.id)) s.basis[x.id] = gleich(x, D.get(x.id)) ? x.geaendertAm : 0;
  if (!wartet.size) s.cursor = antwort.at(-1).readTime;
  await merke(s);
  if (neu.length && frei()) male();
  return wartet;
}
async function schickeEigenes(s, wartet) {
  // Startdaten (Zeit 1) hat jedes Gerät selbst
  const offen = [...D.values()].filter(x => x.geaendertAm > 1 && s.basis[x.id] !== x.geaendertAm && !wartet.has(x.id));
  while (offen.length) {
    const writes = [], stand = {};
    for (let groesse = 0; offen.length && writes.length < 200 && groesse < 4e6;) {
      const x = offen.shift(), wid = await wolkenId(s, x.id), foto = x.offen && await holeFoto(x.id);
      let c = await verschluessle(s, wid, foto ? { ...x, _bild: foto } : x);
      if (c.length > 1e6) c = await verschluessle(s, wid, x); // Firestore nimmt höchstens 1 MB je Dokument
      const b = zuB64(c); groesse += b.length; stand[x.id] = x.geaendertAm;
      writes.push({ update: { name: `${wurzel()}/nutzer/${s.uid}/saetze/${wid}`, fields: { c: { bytesValue: b } } }, updateTransforms: [{ fieldPath: 'zeit', setToServerValue: 'REQUEST_TIME' }] });
    }
    await ruf(`${FIRESTORE}${wurzel()}:commit`, { writes }, await holeToken(s));
    Object.assign(s.basis, stand);
    await merke(s);
  }
}
async function gleicheAb() {
  if (!sync) return;
  if (laeuft) { nochmal = true; return; }
  laeuft = true; clearTimeout(bald); zeigeStand();
  const s = sync;
  try {
    do { nochmal = false; await schickeEigenes(s, await holeFremdes(s)); } while (nochmal && sync === s);
    s.zuletzt = Date.now(); syncFehler = ''; await merke(s);
  } catch (e) {
    if (e.code === 401) zugang = null;
    syncFehler = fehlerText(e);
  }
  laeuft = false; zeigeStand();
  if (sync && sync !== s) gleicheAb();
}
function syncBald() { if (sync) { clearTimeout(bald); bald = setTimeout(gleicheAb, 2000); } }
async function starteSync() {
  if (!FIREBASE) return;
  sync = await holeSonst('sync') || null;
  setInterval(() => { if (!document.hidden) gleicheAb(); }, 60000);
  document.addEventListener('visibilitychange', gleicheAb);
  addEventListener('online', gleicheAb);
  gleicheAb();
}

// ---------- Oberfläche ----------
const standText = () => laeuft ? 'Gleicht gerade ab …' : syncFehler || (sync.zuletzt ? `Zuletzt abgeglichen am ${new Date(sync.zuletzt).toLocaleString('de-AT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Noch nicht abgeglichen.');
function zeigeStand() { const el = document.getElementById('syncstand'); if (el && sync) el.textContent = standText(); }
const syncBlock = () => !FIREBASE ? '' : `<div class="block stapel"><h2>Abgleich zwischen Geräten</h2>${sync
  ? `<p class="klein">Verbunden als ${esc(sync.mail)}</p><p class="leise klein" id="syncstand" role="status">${esc(standText())}</p>
   <button class="knopf zweit" data-a="abgleich">Jetzt abgleichen</button><button class="loesch" data-a="trennen">Abgleich trennen</button>`
  : `<p class="leise klein">Mac und Handy halten sich gegenseitig aktuell. Deine Daten werden vorher auf dem Gerät verschlüsselt. Ein laufendes Training wandert erst mit, wenn du es speicherst.</p>
   <button class="knopf zweit" data-a="verbinden">Abgleich einrichten</button>`}</div>`;

const geheim = (id, titel, wert, art) => `<label class="feld">${titel}<input id="s-${id}" type="password" autocomplete="${art}" value="${esc(wert)}"></label>`;
BLAETTER.verbinden = b => blattHtml('Abgleich einrichten', `<h2>${b.konto ? b.neu ? 'Kennwort festlegen' : 'Kennwort eingeben' : 'Anmelden'}</h2><div class="stapel" style="margin-top:14px">
 ${!b.konto ? `<label class="feld">E-Mail<input id="s-mail" type="email" autocomplete="username" autocapitalize="off" value="${esc(b.mail)}"></label>${geheim('passwort', 'Passwort', b.passwort, 'current-password')}`
  : b.neu ? `<p class="leise klein">Mit diesem Kennwort werden deine Daten verschlüsselt. Nimm einen Satz mit mindestens 12 Zeichen, nicht das Passwort von eben. Schreib ihn auf: Niemand kann ihn zurücksetzen.</p>${geheim('kennwort', 'Kennwort', b.kennwort, 'off')}${geheim('nochmal', 'Kennwort wiederholen', b.nochmal, 'off')}`
  : `<p class="leise klein">Gib das Kennwort ein, das du auf dem ersten Gerät festgelegt hast. Einträge von beiden Geräten werden zusammengeführt, bei doppelten gilt der neuere.</p>${geheim('kennwort', 'Kennwort', b.kennwort, 'off')}`}
 ${b.fehler ? `<p class="warn klein" role="alert">${esc(b.fehler)}</p>` : ''}
 <button class="knopf" data-a="${b.konto ? 'kennwort' : 'anmelden'}" ${b.warte ? 'disabled' : ''}>${b.warte ? 'Einen Moment …' : b.konto ? 'Verbinden' : 'Weiter'}</button>
 <button class="knopf zweit" data-a="zu">Abbrechen</button></div>`);
BLAETTER.trennen = () => blattHtml('Abgleich trennen', `<h2>Abgleich trennen?</h2><div class="stapel" style="margin-top:14px"><p>Deine Daten bleiben auf diesem Gerät und verschlüsselt in der Cloud. Neue Einträge werden nicht mehr übertragen.</p><button class="knopf" data-a="trenneJetzt">Trennen</button><button class="knopf zweit" data-a="zu">Abbrechen</button></div>`);

async function schritt2(b, felder, f) {
  felder.forEach(x => { b[x] = document.getElementById('s-' + x).value; });
  b.fehler = ''; b.warte = true;
  try { await f(); } catch (e) { b.fehler = e.eigen ? e.message : fehlerText(e); }
  b.warte = false;
  if (zustand.blatt === b || !zustand.blatt) male();
}
const halt = text => { throw Object.assign(new Error(text), { eigen: true }); };
const probeUrl = uid => `${FIRESTORE}${wurzel()}/nutzer/${uid}`;
Object.assign(tun, {
  abgleich: () => { gleicheAb(); },
  verbinden: () => zeige('verbinden', { mail: '', passwort: '', kennwort: '', nochmal: '' }),
  anmelden: () => { const b = zustand.blatt; schritt2(b, ['mail', 'passwort'], async () => {
    b.mail = b.mail.trim();
    const d = await ruf(`${ANMELDUNG}?key=${FIREBASE.apiKey}`, { email: b.mail, password: b.passwort, returnSecureToken: true });
    const probe = await ruf(probeUrl(d.localId), null, d.idToken).catch(e => { if (e.code !== 404) throw e; });
    zugang = { uid: d.localId, token: d.idToken, bis: Date.now() + (d.expiresIn - 300) * 1000 };
    b.neu = !probe; b.probe = probe?.fields.probe.bytesValue; b.konto = { uid: d.localId, mail: b.mail, refresh: d.refreshToken };
  }); },
  kennwort: () => { const b = zustand.blatt; schritt2(b, b.neu ? ['kennwort', 'nochmal'] : ['kennwort'], async () => {
    if (b.neu) {
      if (b.kennwort.length < 12) halt('Das Kennwort braucht mindestens 12 Zeichen.');
      if (b.kennwort === b.passwort) halt('Nimm ein anderes Kennwort als das Passwort der Anmeldung. Das kennt Google.');
      if (b.kennwort !== b.nochmal) halt('Die beiden Kennwörter sind verschieden.');
    }
    const s = { ...b.konto, ...await leiteSchluesselAb(b.kennwort, b.konto.uid), cursor: null, basis: {}, zuletzt: 0 };
    if (b.neu) await ruf(`${FIRESTORE}${wurzel()}/nutzer?documentId=${s.uid}`, { fields: { probe: { bytesValue: zuB64(await verschluessle(s, 'probe', 'muskelfeuer')) } } }, await holeToken(s));
    else await entschluessle(s, 'probe', b.probe).catch(() => halt('Das Kennwort stimmt nicht.'));
    if (zustand.blatt !== b) return;
    await sichere('vorher'); await setzeSonst('sync', s);
    sync = s; zustand.blatt = null; syncFehler = ''; gleicheAb();
  }); },
  trennen: () => zeige('trennen'),
  trenneJetzt: () => { sync = zugang = null; syncFehler = ''; setzeSonst('sync', null); zustand.blatt = null; }
});
