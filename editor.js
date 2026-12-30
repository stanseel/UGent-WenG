/* Editor voor de afleveringsbeelden van Wijs & Geletterd.
   Eén tekenfunctie (teken) maakt alle formaten; de knoppen passen enkel "staat" aan. */
{
const B = '#1E64C8', O = '#FFD200', W = '#fff', K = '#000';
const $ = id => document.getElementById(id);

const FORMATEN = {
  vierkant: { naam: 'Vierkant', b: 1500, h: 1500, uit: 3000 },
  story:    { naam: 'Story', b: 1080, h: 1920, uit: 1080 },
  liggend:  { naam: 'Liggend', b: 1200, h: 627, uit: 1200 }
};

const staat = { formaat: 'vierkant', voornaam: '', achternaam: '', onderwerp: '', gat: [1, 2], onder: 'ampersand',
                bron: null, foto: null, fb: 0, fh: 0, fx: .5, fy: .42, k: 1, licht: 0, contrast: 0,
                apart: {} /* formaten met een eigen fotoplaats: { story: { fx, fy, k } } */ };
const plek = f => staat.apart[f] || staat;

/* ---------- tekenen ---------- */
const n = v => +v.toFixed(2);
const vlak = (x, y, b, h, kl) => `<rect x="${n(x)}" y="${n(y)}" width="${n(b)}" height="${n(h)}" fill="${kl}"/>`;
const bol = (x, y, r, kl) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${kl}"/>`;
const lijn = (d, kl) => `<path d="${d}" fill="none" stroke="${kl}" stroke-width="30"/>`;
/* ingang: buitenring en binnenring altijd in dezelfde verhouding */
const bus = (x, y, r, kl = W) => bol(x, y, r, K) + bol(x, y, n(r * .46), kl);

const breedte = (F, t) => [...t].reduce((s, c) => s + (F.g[c] || F.g[' '])[0], 0);
const passend = (F, regels, H, b) => Math.min(H, b * F.cap / Math.max(1, ...regels.map(t => breedte(F, t))));
function tekst(F, regels, x, y, H, kl, lh, streep) {
  const k = H / F.cap; let o = '';
  regels.forEach((t, i) => {
    let X = x; const Y = y + H + i * H * lh;
    for (const c of t) {
      const [w, d] = F.g[c] || F.g[' '];
      if (d) o += `<path transform="translate(${n(X)} ${n(Y)}) scale(${k.toFixed(4)} ${(-k).toFixed(4)})" d="${d}" fill="${kl}"/>`;
      X += w * k;
    }
    if (streep && t) o += vlak(x + H * .05, Y + H * .15, X - x - H * .1, H * .09, kl);
  });
  return `<g>${o}</g>`;
}
function breek(t, H, b) {
  const F = LETTERS.normaal, uit = []; let r = '';
  for (const deel of t.split('\n')) {
    for (const w of deel.split(/\s+/).filter(Boolean)) {
      const p = r ? r + ' ' + w : w;
      if (r && breedte(F, p) * H / F.cap > b) { uit.push(r); r = w; } else r = p;
    }
    if (r) uit.push(r); r = '';
  }
  return uit;
}
/* onderwerp: zo groot mogelijk binnen breedte en hoogte */
function onderwerp(t, x, y, b, h, max, min, kl, lh) {
  const F = LETTERS.normaal; let H = max, r;
  const past = () => (r = breek(t, H, b), (r.length - 1) * H * lh + H <= h && r.every(z => breedte(F, z) * H / F.cap <= b));
  /* liever drie regels iets kleiner dan vier regels op volle grootte */
  for (const m of [3, 4]) for (H = max; H >= max * .7; H -= .5) if (past() && r.length <= m) return { svg: tekst(F, r, x, y, H, kl, lh), te: false };
  for (H = max; H >= min; H -= .5) if (past()) break;
  const te = H < min;
  if (te) { H = min; r = breek(t, H, b); r = r.slice(0, Math.floor((h - H) / (H * lh)) + 1); }
  return { svg: tekst(F, r, x, y, H, kl, lh), te };
}

function foto(f, x, y, b, h, H, cy) {
  if (!staat.foto) return `<g id="foto"><rect x="${x}" y="${y}" width="${b}" height="${h}" fill="#D9DEE6"/></g>`;
  const p = plaats(f, b, h, H, cy);
  return `<svg id="foto" x="${x}" y="${y}" width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" overflow="hidden"><image id="beeld" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.b)}" height="${n(p.h)}" preserveAspectRatio="none" href="${staat.foto}"/></svg>`
    + `<g class="hulp" fill="none" stroke="${O}" stroke-width="${n(b / 190)}" stroke-dasharray="${n(b / 60)} ${n(b / 80)}"><ellipse cx="${n(x + b / 2)}" cy="${n(y + h * cy)}" rx="${n(H * .36)}" ry="${n(H * .5)}"/><path d="M${n(x + b / 2 - H * .36)} ${n(y + h * cy - H * .03)}h${n(H * .72)}"/></g>`;
}
/* fx, fy: het punt van de foto dat in het midden van het gezichtsvak komt.
   Is er aan een kant te weinig foto, dan wordt ze net genoeg vergroot. */
function plaats(f, b, h, H, cy) {
  const { fb, fh } = staat, { fx, fy, k } = plek(f);
  const s = Math.max(b / fb, h / fh, k * H / 697.5, b / 2 / (fx * fb), b / 2 / ((1 - fx) * fb), h * cy / (fy * fh), h * (1 - cy) / ((1 - fy) * fh));
  return { s, b: fb * s, h: fh * s, x: b / 2 - fx * fb * s, y: h * cy - fy * fh * s };
}

function kolom(X, b, hoogPatch, hoogTotaal, bochten, a) {
  const k = b / 375, hp = hoogPatch / k, tot = hoogTotaal / k, [i, j0] = staat.gat;
  const m = hp > 400 ? Math.round(hp / 75) : 5, j = Math.round(j0 * (m - 1) / 4), oy = (hp - (m - 1) * 66) / 2;
  const px = 187.5 + (i - 2) * 66, py = oy + j * 66, x1 = 62.5, x2 = 312.5, re = i < 3, s = re ? 1 : -1;
  const ra = Math.min(a, re ? x2 - a - px : px - x1 - a), y0 = hp + 125; let y = y0, d = '';
  for (let q = 0; q < bochten; q++, y += 2 * a)
    d += (q % 2 === 0) === re ? `H${x2 - a}A${a} ${a} 0 0 1 ${x2 - a} ${n(y + 2 * a)}` : `H${x1 + a}A${a} ${a} 0 0 0 ${x1 + a} ${n(y + 2 * a)}`;
  let st = '', tik = '';
  for (let q = 0; q < 5; q++) for (let z = 0; z < m; z++) {
    const cx = 187.5 + (q - 2) * 66, cy = oy + z * 66;
    if (q !== i || z !== j) st += bol(cx, cy, 11, B);
    tik += `<circle class="tik" data-i="${q}" data-j="${Math.round(z * 4 / (m - 1))}" cx="${n(cx)}" cy="${n(cy)}" r="32" fill="transparent"/>`;
  }
  const icoon = ICONEN.find(t => t.id === staat.onder);
  const onder = icoon ? `<svg x="0" y="${n(tot - 375)}" width="375" height="375" viewBox="0 0 544 544" overflow="hidden">${icoon.svg}</svg>`
                      : `<g transform="translate(187.5 ${n(tot - 187.5)}) scale(.6) translate(-298 -293)">${AMPERSAND}</g>`;
  return `<g transform="translate(${n(X)} 0) scale(${k.toFixed(5)})">` + vlak(0, 0, 375, hp, W) + vlak(0, hp, 375, tot - hp, O) + st + bus(px, py, 40, O) + bus(187.5, n(y), 40)
    + lijn(`M${px} ${n(py)}V${n(hp + .5)}`, K) + bol(px, py, 15, K)
    + lijn(`M${px} ${n(hp)}V${n(y0 - ra)}A${n(ra)} ${n(ra)} 0 0 ${re ? 0 : 1} ${n(px + s * ra)} ${n(y0)}${d}H187.5`, B) + bol(187.5, y, 15, B) + onder + `<g class="tikken">${tik}</g></g>`;
}

const HOOFD = s => s.toLocaleUpperCase('nl').replace(/ẞ/g, 'SS');
const PODCAST = 'WIJS & GELETTERD';
const MAAT = { vierkant: { x: 0, y: 375, b: 1125, h: 1125, H: 697.5, cy: .42 }, story: { x: 0, y: 630, b: 810, h: 1020, H: 690, cy: .39 }, liggend: { x: 416.25, y: 0, b: 627, h: 627, H: 388.7, cy: .42 } };

function teken(f) {
  const { b, h } = FORMATEN[f], F = LETTERS.normaal, V = LETTERS.vet, z = MAAT[f];
  const naam = [HOOFD(staat.voornaam.trim()), HOOFD(staat.achternaam.trim())].filter(Boolean), on = HOOFD(staat.onderwerp);
  const ft = foto(f, z.x, z.y, z.b, z.h, z.H, z.cy); let o, t;
  if (f === 'vierkant') {
    t = onderwerp(on, 752, 88, 325, 205, 38, 24, W, 1.36);
    o = vlak(0, 0, 1125, 375, B) + ft + kolom(1125, 375, 375, 1500, 4, 62.5) + tekst(F, naam, 72, 84, passend(F, naam, 86, 620), W, 1.42, true) + t.svg;
  } else if (f === 'story') {
    t = onderwerp(on, 60, 466, 690, 130, 34, 24, W, 1.3);
    o = vlak(0, 0, 810, 630, B) + ft + kolom(810, 270, 630, 1650, 6, 68) + vlak(0, 1650, 1080, 270, B) + tekst(F, naam, 60, 226, passend(F, naam, 74, 690), W, 1.42, true) + t.svg + tekst(V, [PODCAST], 60, 1712, 62, O, 1);
  } else {
    t = onderwerp(on, 40, 215, 336, 250, 30, 18, W, 1.36);
    o = vlak(0, 0, 416.25, 627, B) + ft + kolom(1043.25, 156.75, 156.75, 627, 4, 62.5) + tekst(F, naam, 40, 44, passend(F, naam, 50, 336), W, 1.42, true) + t.svg + tekst(V, [PODCAST], 40, 560, 27, O, 1);
  }
  return { te: t.te, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}">${o}</svg>` };
}

/* ---------- foto: zwart-wit via zilver.js ---------- */
const grens = (v, a, b) => Math.min(b, Math.max(a, v));
let klaar = null, bronBeeld = null, doek = null, begin = {};
async function maakBeeld(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
async function laadFoto(src, extra = {}) {
  const im = await maakBeeld(src), s = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
  doek = document.createElement('canvas'); doek.width = Math.round(im.naturalWidth * s); doek.height = Math.round(im.naturalHeight * s);
  const x = doek.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, doek.width, doek.height);
  const b = doek.width, h = doek.height, bron = src.startsWith('data:') ? src : doek.toDataURL('image/jpeg', .92);
  klaar = Zilver.bereid(x.getImageData(0, 0, b, h));
  const min = 1125 / Math.min(b, h), k = extra.hoofd ? 697.5 / (extra.hoofd * h) : min * 1.04;
  /* beginplaats: gezicht iets boven het midden, zonder extra te moeten vergroten */
  const ruim = 1125 / (k * h);
  begin = { fx: extra.fx ?? .5, fy: extra.fy ?? grens(.38, ruim * .42, 1 - ruim * .58), k };
  Object.assign(staat, { bron, fb: b, fh: h, licht: 0, contrast: 0, apart: {} }, begin);
  await ontwikkel();
}
async function ontwikkel() {
  const x = doek.getContext('2d'), uit = x.createImageData(staat.fb, staat.fh);
  x.putImageData(Zilver.ontwikkel(klaar, uit, staat.licht, staat.contrast), 0, 0);
  staat.foto = doek.toDataURL('image/jpeg', .9); bronBeeld = await maakBeeld(staat.foto);
}
const minK = () => 1125 / Math.min(staat.fb, staat.fh);
const alsZoom = k => Math.round(Math.log(Math.max(1, k / minK())) / Math.log(4) * 100);

/* ---------- scherm ---------- */
const toon = f => { const t = teken(f); $('mini-' + f).innerHTML = t.svg; return t; };
function ververs() {
  const t = teken(staat.formaat); $('groot').innerHTML = t.svg; $('groot').dataset.formaat = staat.formaat;
  const w = FORMATEN[staat.formaat]; $('groot').style.setProperty('--v', w.b / w.h);
  let te = false; for (const f in FORMATEN) te = toon(f).te || te;
  $('telang').hidden = !te;
  zetSchuiven();
  document.querySelectorAll('[name=formaat]').forEach(e => e.checked = e.value === staat.formaat);
  document.querySelectorAll('[name=gat]').forEach(e => e.checked = e.value === staat.gat.join());
  document.querySelectorAll('[name=onder]').forEach(e => e.checked = e.value === staat.onder);
}
function zetSchuiven() {
  const p = plek(staat.formaat);
  $('zoom').value = alsZoom(p.k); $('hor').value = Math.round((1 - p.fx) * 100); $('ver').value = Math.round((1 - p.fy) * 100);
  $('licht').value = staat.licht * 100; $('contrast').value = staat.contrast * 100; $('apart').checked = !!staat.apart[staat.formaat];
  $('apartnaam').textContent = FORMATEN[staat.formaat].naam.toLowerCase();
}
function schuif() { /* enkel het beeld verplaatsen, zodat slepen vlot blijft */
  const z = MAAT[staat.formaat], p = plaats(staat.formaat, z.b, z.h, z.H, z.cy), e = $('groot').querySelector('#beeld');
  if (e) for (const [a, v] of [['x', p.x], ['y', p.y], ['width', p.b], ['height', p.h]]) e.setAttribute(a, n(v));
}
function vul(v) {
  Object.assign(staat, { voornaam: v.voornaam, achternaam: v.achternaam, onderwerp: v.onderwerp, gat: [...v.gat], onder: v.onder || 'ampersand' });
  for (const k of ['voornaam', 'achternaam', 'onderwerp']) $(k).value = staat[k];
}

$('gaten').innerHTML = Array.from({ length: 25 }, (_, q) => `<label title="Kolom ${q % 5 + 1}, rij ${(q / 5 | 0) + 1}"><input type="radio" name="gat" value="${q % 5},${q / 5 | 0}" aria-label="Kolom ${q % 5 + 1}, rij ${(q / 5 | 0) + 1}"><i></i></label>`).join('');
$('iconen').innerHTML = `<label title="Ampersand"><input type="radio" name="onder" value="ampersand" aria-label="Ampersand"><svg viewBox="0 0 544 544"><rect width="544" height="544" fill="${O}"/><g transform="translate(272 272) scale(.81) translate(-298 -293)">${AMPERSAND}</g></svg></label>`
  + ICONEN.map(t => `<label title="${t.naam}"><input type="radio" name="onder" value="${t.id}" aria-label="${t.naam}"><svg viewBox="0 0 544 544">${t.svg}</svg></label>`).join('');
$('formaten').innerHTML = Object.entries(FORMATEN).map(([f, w]) => `<label><input type="radio" name="formaat" value="${f}"><span id="mini-${f}" class="mini" aria-hidden="true"></span><b>${w.naam}</b><small>${w.uit} × ${Math.round(w.uit * w.h / w.b)}</small></label>`).join('');

for (const k of ['voornaam', 'achternaam', 'onderwerp']) $(k).addEventListener('input', e => { staat[k] = e.target.value; ververs(); });
document.addEventListener('change', e => {
  if (e.target.name === 'gat') staat.gat = e.target.value.split(',').map(Number);
  else if (e.target.name === 'onder') staat.onder = e.target.value;
  else if (e.target.name === 'formaat') staat.formaat = e.target.value;
  else return;
  ververs();
});
/* plaats van de foto: zoom, links-rechts, op-neer */
for (const id of ['zoom', 'hor', 'ver']) {
  $(id).addEventListener('input', e => {
    const p = plek(staat.formaat), v = +e.target.value;
    if (id === 'zoom') p.k = minK() * 4 ** (v / 100); else p[id === 'hor' ? 'fx' : 'fy'] = 1 - v / 100;
    $('groot').classList.add('stelt'); schuif();
  });
  $(id).addEventListener('change', () => { $('groot').classList.remove('stelt'); ververs(); });
}
$('apart').addEventListener('change', e => {
  const f = staat.formaat; if (e.target.checked) { const { fx, fy, k } = staat; staat.apart[f] = { fx, fy, k }; } else delete staat.apart[f];
  ververs();
});
/* licht en contrast */
let bezig = false, opnieuw = false;
async function stelBij() { if (bezig) { opnieuw = true; return; } bezig = true; do { opnieuw = false; await ontwikkel(); ververs(); } while (opnieuw); bezig = false; }
for (const id of ['licht', 'contrast']) $(id).addEventListener('input', e => { staat[id] = e.target.value / 100; stelBij(); });
$('herstel').addEventListener('click', () => { Object.assign(staat, begin, { apart: {}, licht: 0, contrast: 0 }); stelBij(); });

async function kies(bestand) {
  if (!bestand) return; melding('');
  const u = URL.createObjectURL(bestand);
  try { await laadFoto(u); ververs(); } catch { melding('Deze foto kan ik niet openen. Bewaar ze als JPG of PNG en probeer opnieuw.'); }
  URL.revokeObjectURL(u);
}
$('bestand').addEventListener('change', e => { kies(e.target.files[0]); e.target.value = ''; });
for (const t of ['dragover', 'drop']) document.addEventListener(t, e => { e.preventDefault(); if (t === 'drop') kies([...e.dataTransfer.files].find(f => f.type.startsWith('image/'))); });

/* slepen in de foto, klikken in het patchboard */
let greep = null, greepTijd;
$('groot').addEventListener('pointerdown', e => {
  const tik = e.target.closest('.tik');
  if (tik) { staat.gat = [+tik.dataset.i, +tik.dataset.j]; ververs(); return; }
  if (!e.target.closest('#foto') || !staat.foto) return;
  const z = MAAT[staat.formaat], q = plek(staat.formaat);
  greep = { x: e.clientX, y: e.clientY, z, q, schaal: $('groot').querySelector('svg').getBoundingClientRect().width / FORMATEN[staat.formaat].b };
  $('groot').setPointerCapture(e.pointerId); $('groot').classList.add('sleept');
});
$('groot').addEventListener('pointermove', e => {
  if (!greep) return; const { z, q, schaal } = greep, p = plaats(staat.formaat, z.b, z.h, z.H, z.cy);
  q.fx = grens(q.fx - (e.clientX - greep.x) / schaal / p.b, .1, .9); q.fy = grens(q.fy - (e.clientY - greep.y) / schaal / p.h, .1, .9);
  greep.x = e.clientX; greep.y = e.clientY; schuif();
});
/* knijpen op een trackpad, of ctrl + scrollen */
$('groot').addEventListener('wheel', e => {
  if (!e.ctrlKey || !e.target.closest('#foto')) return; e.preventDefault();
  const p = plek(staat.formaat); p.k = grens(p.k * Math.exp(-e.deltaY / 200), minK(), minK() * 4); schuif(); zetSchuiven(); clearTimeout(greepTijd); greepTijd = setTimeout(ververs, 200);
}, { passive: false });
for (const t of ['pointerup', 'pointercancel']) $('groot').addEventListener(t, () => { if (greep) { greep = null; $('groot').classList.remove('sleept'); ververs(); } });

/* ---------- bewaren ---------- */
let meldTijd; function melding(t) { $('melding').textContent = t; clearTimeout(meldTijd); if (t) meldTijd = setTimeout(() => $('melding').textContent = '', 9000); }
let bewaarder = null; if (window.claude?.use) window.claude.use('downloads').then(d => bewaarder = d);
async function bewaar(filename, data) {
  if (window.claude?.use) {
    bewaarder ??= await window.claude.use('downloads');
    if (!bewaarder) return melding('Bewaren lukt niet in dit venster.');
    try { await bewaarder.save({ filename, data }); melding(filename + ' is bewaard.'); } catch (e) { melding(e.code === 'declined' ? '' : 'Bewaren is niet gelukt. Probeer het opnieuw.'); }
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); melding(filename + ' is bewaard.');
  }
}
const stam = f => ['wijs-geletterd', staat.voornaam, staat.achternaam, f].join('-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function png(f) {
  const w = FORMATEN[f], s = w.uit / w.b, z = MAAT[f], c = document.createElement('canvas'); c.width = w.uit; c.height = Math.round(w.h * s);
  const x = c.getContext('2d'); x.scale(s, s);
  if (bronBeeld) { const p = plaats(f, z.b, z.h, z.H, z.cy); x.save(); x.beginPath(); x.rect(z.x, z.y, z.b, z.h); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(bronBeeld, z.x + p.x, z.y + p.y, p.b, p.h); x.restore(); }
  /* de foto staat al op het canvas; de rest komt er als vectorlaag bovenop */
  const doc = new DOMParser().parseFromString(teken(f).svg, 'image/svg+xml'); doc.getElementById('foto').remove(); for (const q of ['.tikken', '.hulp']) doc.querySelector(q)?.remove();
  doc.documentElement.setAttribute('width', c.width); doc.documentElement.setAttribute('height', c.height);
  const laag = await maakBeeld('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(doc)));
  x.drawImage(laag, 0, 0, w.b, w.h);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
/* eenvoudige zip zonder compressie (PNG is al gecomprimeerd) */
async function zip(bestanden) {
  const T = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? i >>> 1 ^ 0xEDB88320 : i >>> 1; return i; });
  const delen = [], index = []; let pos = 0; const d = new Date(), dt = (d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()), tm = d.getHours() << 11 | d.getMinutes() << 5;
  for (const [naam, blob] of bestanden) {
    const b = new Uint8Array(await blob.arrayBuffer()), nm = new TextEncoder().encode(naam); let c = -1; for (const v of b) c = T[(c ^ v) & 255] ^ c >>> 8; c = ~c >>> 0;
    const kop = centraal => { const v = new DataView(new ArrayBuffer(centraal ? 46 : 30)), o = centraal ? 2 : 0; v.setUint32(0, centraal ? 0x02014b50 : 0x04034b50, true); if (centraal) v.setUint16(4, 20, true); v.setUint16(4 + o, 20, true); v.setUint16(10 + o, tm, true); v.setUint16(12 + o, dt, true); v.setUint32(14 + o, c, true); v.setUint32(18 + o, b.length, true); v.setUint32(22 + o, b.length, true); v.setUint16(26 + o, nm.length, true); if (centraal) v.setUint32(42, pos, true); return new Uint8Array(v.buffer); };
    index.push(kop(true), nm); delen.push(kop(false), nm, b); pos += 30 + nm.length + b.length;
  }
  const il = index.reduce((s, a) => s + a.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, bestanden.length, true); e.setUint16(10, bestanden.length, true); e.setUint32(12, il, true); e.setUint32(16, pos, true);
  return new Blob([...delen, ...index, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
async function werk(knop, doe) { const alle = document.querySelectorAll('.bewaar button'); alle.forEach(b => b.disabled = true); melding('Even geduld…'); try { await doe(); } catch (e) { console.error(e); melding('Er liep iets mis bij het maken van het beeld. Probeer het opnieuw.'); } alle.forEach(b => b.disabled = false); }
$('alles').addEventListener('click', e => werk(e.target, async () => { const l = []; for (const f in FORMATEN) l.push([stam(f) + '.png', await png(f)]); await bewaar(stam('') + '.zip', await zip(l)); }));
$('een').addEventListener('click', e => werk(e.target, async () => bewaar(stam(staat.formaat) + '.png', await png(staat.formaat))));
$('vector').addEventListener('click', e => werk(e.target, async () => { const d = new DOMParser().parseFromString(teken(staat.formaat).svg, 'image/svg+xml'); for (const q of ['.tikken', '.hulp']) d.querySelector(q)?.remove(); await bewaar(stam(staat.formaat) + '.svg', new Blob([new XMLSerializer().serializeToString(d)], { type: 'image/svg+xml' })); }));

$('voorbeelden').addEventListener('click', async e => { const v = VOORBEELDEN.find(t => t.id === e.target.dataset.v); if (!v) return; vul(v); await laadFoto(v.foto, { fx: v.fx, fy: v.fy, hoofd: v.hoofd }); ververs(); });

$('merk').innerHTML = (() => { const F = LETTERS.vet, b = breedte(F, PODCAST) * 100 / F.cap; return `<svg viewBox="0 0 ${n(b)} 102" role="img" aria-label="Wijs &amp; Geletterd">${tekst(F, [PODCAST], 0, 1, 100, O, 1)}</svg>`; })();

/* ---------- start (en herstel na een nieuwe versie van de pagina) ---------- */
async function start(d) {
  const v = VOORBEELDEN[0]; vul(d?.voornaam !== undefined ? d : v);
  if (d?.bron) { const { formaat, fx, fy, k, licht, contrast, apart } = d; await laadFoto(d.bron); Object.assign(staat, { formaat, fx, fy, k, licht, contrast, apart }); if (licht || contrast) await ontwikkel(); }
  else await laadFoto(v.foto, { fx: v.fx, fy: v.fy, hoofd: v.hoofd });
  ververs();
}
const warm = window.claude?.hot; warm?.snapshot?.(() => ({ ...staat, foto: null }));
warm?.ready ? warm.ready(start) : start(warm?.data);
}
