// Eigene Videos zu einem Plan oder einer Übung. Sie liegen nur auf diesem Gerät: nicht im Abgleich, nicht in der Sicherung, nicht im Netz.
// Topf „sonst“: „videos“ = Liste { id, ziel, name }, dazu je Video ein Eintrag „video:“ + id mit dem Blob
let videos = [];
const videoUrls = new Map();
const videosVon = ziel => videos.filter(v => v.ziel === ziel);
const sichereVideos = () => setzeSonst('videos', videos);

async function ladeVideos() {
  videos = (await holeSonst('videos') || []).map(v => v.ziel === 'plan-kettlebell-2' ? { ...v, ziel: 'plan-kettlebell' } : v) /* Plan aufgegangen in „Kettlebell“ */.filter(v => !D.get(v.ziel)?.geloescht);
  // Entfernte Videos erst beim nächsten Start wirklich löschen, bis dahin geht „Rückgängig“
  const da = new Set(videos.map(v => 'video:' + v.id)), topf = () => db.transaction('sonst', 'readwrite').objectStore('sonst');
  (await warte(topf().getAllKeys())).filter(k => k.startsWith('video:') && !da.has(k)).forEach(k => topf().delete(k));
}
async function videoUrl(id) {
  if (!videoUrls.has(id)) { const b = await holeSonst('video:' + id); if (!b) return ''; videoUrls.set(id, URL.createObjectURL(b)); }
  return videoUrls.get(id);
}
// Nach jedem Zeichnen: #t zeigt ein Standbild als Vorschau, ohne dass das Video läuft
function fuelleVideos(app) {
  app.querySelectorAll('video[data-video]').forEach(async v => {
    const url = await videoUrl(v.dataset.video); if (!url) return;
    if (v.controls) { v.src = url; v.play().catch(() => {}); } else v.src = url + '#t=2';
  });
}
const videoReihe = ziel => `<div class="videos">${videosVon(ziel).map(v => `<button class="clip" data-a="video" data-w="${v.id}" aria-label="${esc(v.name)} ansehen"><video data-video="${v.id}" muted playsinline preload="metadata" tabindex="-1"></video><i aria-hidden="true"></i><span>${esc(v.name)}</span></button>`).join('')}</div>`;
const videoTeil = (ziel, klasse = 'block') => `<section class="${klasse} stapel"><h2>Videos</h2>${videosVon(ziel).length ? videoReihe(ziel) : ''}
  <label class="knopf zweit datei">Video hinzufügen<input type="file" accept="video/*" multiple data-datei="video" data-ziel="${esc(ziel)}"></label><p class="leise klein">Aus deinem Fitness-Ordner: „Datei auswählen“, iCloud Drive, Fitness. Das Video bleibt nur auf diesem Gerät.</p></section>`;

BLAETTER.video = b => { const v = videos.find(x => x.id === b.id); return blattHtml(v.name, `<div class="stapel"><video class="film" data-video="${v.id}" controls muted loop playsinline></video>
  <label class="feld">Name<input id="videoname" data-wechsel="videoname" maxlength="60" autocomplete="off" value="${esc(v.name)}"></label>
  <button class="knopf zweit" data-a="videozu">Schließen</button><button class="loesch" data-a="videoweg">Video entfernen</button></div>`); };
FELD.videoname = v => { const x = videos.find(y => y.id === zustand.blatt?.id); if (x && v.trim()) { x.name = v.trim(); sichereVideos().catch(() => {}); } };
DATEI.video = async (dateien, feld) => {
  const ziel = feld.dataset.ziel; let n = 0;
  for (const d of dateien) {
    const id = neueId();
    try { await setzeSonst('video:' + id, new Blob([await d.arrayBuffer()], { type: d.type || 'video/mp4' })); } catch { continue; /* Meldung kommt von schreibe() */ }
    let i = 1; while (videosVon(ziel).some(v => v.name === 'Video ' + i)) i++;
    videos.push({ id, ziel, name: 'Video ' + i }); n++;
    await sichereVideos().catch(() => {});
  }
  if (n) melde(n > 1 ? n + ' Videos hinzugefügt' : 'Video hinzugefügt');
};
Object.assign(tun, {
  video: w => zeige('video', { id: w, vorher: zustand.blatt }),
  videozu: () => { zustand.blatt = zustand.blatt.vorher; },
  videoweg: () => {
    const alt = videos, b = zustand.blatt; videos = videos.filter(v => v.id !== b.id); zustand.blatt = b.vorher;
    sichereVideos().catch(() => {}); melde('Video entfernt', () => { videos = alt; sichereVideos().catch(() => {}); });
  }
});
