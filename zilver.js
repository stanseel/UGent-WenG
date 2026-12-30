/* Zilver: zet elke foto om naar hetzelfde zilverige zwart-wit.
   1 kleurzweem weg, 2 mengen zoals een film met lichte geelfilter, 3 zwart- en witpunt,
   4 licht en detail apart behandelen, 5 zachte S-curve, 6 fijne scherpte en korrel.
   bereid() is het zware werk (één keer per foto), ontwikkel() is snel (bij elke schuif). */
window.Zilver = (() => {
  const kl = (v, a, b) => v < a ? a : v > b ? b : v;

  /* vakgemiddelde met straal r, in twee richtingen */
  function vervaag(a, w, h, r) {
    const t = new Float32Array(a.length), u = new Float32Array(a.length);
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0; for (let x = -r; x <= r; x++) s += a[o + kl(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { t[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0; for (let y = -r; y <= r; y++) s += t[kl(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { u[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
    }
    return u;
  }
  function kleiner(a, w, h, W, H) {
    const u = new Float32Array(W * H), m = new Float32Array(W * H);
    for (let y = 0; y < h; y++) { const o = Math.min(H - 1, y * H / h | 0) * W; for (let x = 0; x < w; x++) { const i = o + Math.min(W - 1, x * W / w | 0); u[i] += a[y * w + x]; m[i]++; } }
    for (let i = 0; i < u.length; i++) u[i] /= m[i] || 1;
    return u;
  }
  const percentiel = (hist, tot, q) => { let s = 0, v = 0; while (v < hist.length - 1 && (s += hist[v]) < q * tot) v++; return v / (hist.length - 1); };

  function bereid(beeld) {
    const { width: w, height: h, data: d } = beeld, N = w * h;
    const hs = [0, 1, 2].map(() => new Uint32Array(256)), som = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) { hs[c][d[i + c]]++; som[c] += d[i + c]; }
    /* kleurzweem: half op de lichtste delen, half op het gemiddelde */
    const wit = hs.map((x, c) => Math.max(.05, .5 * percentiel(x, N, .97) + .5 * som[c] / N / 255)), ref = (wit[0] + wit[1] + wit[2]) / 3;
    const g = wit.map(v => kl((ref / v) ** .7, .65, 1.6)), m = [.42 * g[0] / 255, .43 * g[1] / 255, .15 * g[2] / 255];
    const L = new Float32Array(N), hist = new Uint32Array(1024);
    for (let i = 0, j = 0; j < N; i += 4, j++) { const v = Math.min(1.2, d[i] * m[0] + d[i + 1] * m[1] + d[i + 2] * m[2]); L[j] = v; hist[Math.min(1023, v / 1.2 * 1023 | 0)]++; }
    let lo = percentiel(hist, N, .005) * 1.2, hi = percentiel(hist, N, .995) * 1.2;
    if (hi - lo < .3) { const c = (hi + lo) / 2; lo = Math.max(0, c - .15); hi = lo + .3; }
    for (let j = 0; j < N; j++) L[j] = kl((L[j] - lo) / (hi - lo), 0, 1);

    /* licht (grote vlakken) losmaken van detail, met behoud van randen (guided filter) */
    const s = Math.min(1, 420 / Math.max(w, h)), W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)), r = Math.max(2, Math.round(Math.max(W, H) * .05));
    const k = kleiner(L, w, h, W, H), gem = vervaag(k, W, H, r), kw = vervaag(k.map(v => v * v), W, H, r);
    let a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) { const va = Math.max(0, kw[i] - gem[i] * gem[i]); a[i] = va / (va + .012); b[i] = gem[i] * (1 - a[i]); }
    a = vervaag(a, W, H, r); b = vervaag(b, W, H, r);
    const licht = new Float32Array(N);
    for (let y = 0, j = 0; y < h; y++) {
      const fy = kl((y + .5) * H / h - .5, 0, H - 1), y0 = fy | 0, y1 = Math.min(H - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++, j++) {
        const fx = kl((x + .5) * W / w - .5, 0, W - 1), x0 = fx | 0, x1 = Math.min(W - 1, x0 + 1), tx = fx - x0;
        const p = q => (q[y0 * W + x0] * (1 - tx) + q[y0 * W + x1] * tx) * (1 - ty) + (q[y1 * W + x0] * (1 - tx) + q[y1 * W + x1] * tx) * ty;
        licht[j] = kl(p(a) * L[j] + p(b), 0, 1);
      }
    }
    /* belichting: kijk vooral naar het midden, waar de gast zit */
    let sw = 0, sv = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x / W - .5) / .42, dy = (y / H - .45) / .48, q = .25 + Math.exp(-(dx * dx + dy * dy)); sw += q; sv += q * k[y * W + x]; }
    const midden = kl(sv / sw, .06, .92);
    /* maar corrigeer slechts deels, zodat een donkere huid donker mag blijven */
    const gamma = kl(1 + .85 * (Math.log(.54) / Math.log(midden) - 1), .55, 1.02);
    /* tegenlicht: is het gezicht zelf te donker, dan mogen enkel de schaduwen open */
    const fh = new Uint32Array(256); let fn = 0;
    for (let y = H * .28 | 0; y < H * .58; y++) for (let x = W * .36 | 0; x < W * .64; x++) { fh[k[y * W + x] * 255 | 0]++; fn++; }
    const open = kl((.3 - percentiel(fh, fn, .62)) / .2, 0, 1);

    const zacht = vervaag(vervaag(L, w, h, Math.max(1, Math.round(Math.max(w, h) / 1400))), w, h, 1), fijn = new Float32Array(N);
    let z = 20261230; const rnd = () => ((z = Math.imul(z ^ z >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
    let vorig = 0;
    for (let j = 0; j < N; j++) {
      const e = L[j] - zacht[j], t = Math.abs(e) < .012 ? 0 : e - Math.sign(e) * .012;
      const korrel = rnd() + rnd() - 1; fijn[j] = kl(t, -.09, .09) * .55; zacht[j] = (korrel + vorig * .5) * .03; vorig = korrel;
    }
    return { w, h, L, licht, fijn, korrel: zacht, gamma, open };
  }

  /* licht en contrast: -1 tot 1, 0 is de automatische stand */
  function ontwikkel(p, uit, licht = 0, contrast = 0) {
    const d = uit.data, g = p.gamma * 2 ** (-licht * .9), S = .34 + contrast * .42, D = 1.26 + contrast * .25, n = 2048;
    /* zachte S-curve rond het midden, met uitloop in de lichtste tonen */
    const tab = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) { const v = i / n, s = v * v * (3 - 2 * v); tab[i] = 9 + 236 * (v + (s - v) * S); }
    const toon = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const v = i / n, q = p.open * (1 - v) ** 2; toon[i] = v ** g * (1 - q) + v ** (g * .52) * q; }
    for (let j = 0, i = 0; j < p.L.length; j++, i += 4) {
      const l = p.licht[j], t = toon[l * n + .5 | 0], lift = l > .02 ? kl(t / l, .6, 1.9) : 1.6;
      let v = .5 + (t - .5) * .95 + (p.L[j] - l) * D * lift ** .7 + p.fijn[j];
      v = kl(v, 0, 1); v = tab[v * n + .5 | 0] + p.korrel[j] * 255 * (.35 + 2.4 * v * (1 - v));
      d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v; d[i + 3] = 255;
    }
    return uit;
  }
  return { bereid, ontwikkel };
})();
