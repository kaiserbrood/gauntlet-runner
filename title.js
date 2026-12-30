// The name of the AI, always half loaded: every letter has its own little column of falling digits.
// Digits run through the letters, settle, and start again; the longer the session, the more letters stay put.
const TITLE = (() => {
  const cv = document.getElementById('rain'), c = cv.getContext('2d'), h1 = document.querySelector('#plate h1'), TXT = [], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, F = '0123456789';
  // the real text stays in the page (for screen readers and for its place); the drawing happens on top of it
  h1.querySelectorAll('span').forEach(sp => { const t = sp.textContent; sp.textContent = ''; [...t].forEach((ch, i) => { const e = document.createElement('i'); e.textContent = ch === ' ' ? '\u00a0' : ch; sp.append(e); if (ch !== ' ') TXT.push({ e, ch, head: i === 0 || t[i - 1] === ' ' }); }); });
  h1.setAttribute('aria-label', 'AUGMENTED. TERRAIN. OSMOSIS. MECHANISM');
  const N = TXT.length, rnd = (a, b) => a + Math.random() * (b - a), dig = () => F[Math.random() * 10 | 0], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  let W = 1, H = 1, D = 1, fs = 20, row = 26, atlas = null, gw = 0, gh = 0, t = 0, fly = null, dirty = null, seen = 0, away = false;
  const G = {}, SKIN = ['#f2fbff', '#9ddbff', '#3f9ff0', '#ffffff', '#ffdf9c'], GLOW = ['#49b2ffcc', '#2f8fffa0', '#1b63d850', '#8fdcff', '#ff9d2ecc'];
  TXT.forEach((l, i) => Object.assign(l, { i, x: 0, y: 0, w: 0, on: 0, flash: 0, at: 0, end: rnd(1.0, 1.5) + i / N * 1.9, g: dig(), next: 0, col: Array.from({ length: 6 }, dig), off: rnd(0, 1), v: rnd(4.5, 8), idle: rnd(2, 8) }));
  // every glyph is drawn once, with its glow, and then only copied
  const make = () => { const a = document.createElement('canvas'), x = a.getContext('2d'), set = [...new Set([...F, ...TXT.map(l => l.ch)])]; gw = Math.ceil(fs * 1.9 * D); gh = Math.ceil(fs * 2.2 * D); a.width = gw * set.length; a.height = gh * SKIN.length; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 ${fs * D}px Cinzel,Georgia,serif`;
    SKIN.forEach((s, r) => set.forEach((g, i) => { G[g] = i; const X = (i + .5) * gw, Y = r * gh + gh * .68; x.save(); x.beginPath(); x.rect(i * gw, r * gh, gw, gh); x.clip(); x.fillStyle = s; x.shadowColor = GLOW[r]; x.shadowBlur = fs * D * (r === 3 ? .62 : r === 0 ? .42 : .3); x.fillText(g, X, Y); if (r === 0 || r > 2) { x.shadowBlur = fs * D * .14; x.fillText(g, X, Y); } x.restore(); })); atlas = a; };
  const size = () => { W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * D); cv.height = Math.round(H * D); fs = parseFloat(getComputedStyle(h1).fontSize); row = fs * 1.12; TXT.forEach(l => { const r = l.e.getBoundingClientRect(); l.w = r.width; l.x = r.left + r.width / 2 - fs * .075; l.y = r.bottom - r.height * .285; }); make(); };
  const put = (g, x, y, skin, a, k = 1) => { if (a < .012 || !(g in G)) return; c.globalAlpha = Math.min(1, a); const w = gw / D * k, h = gh / D * k; c.drawImage(atlas, G[g] * gw, skin * gh, gw, gh, x - w / 2, y - h * .68, w, h); };
  // k is how hard the heart was touched
  const scramble = (k = 1, from = .5) => { TXT.forEach(l => { const d = Math.abs(l.x / W - from); l.on = 0; l.at = t + d * .55; l.end = l.at + rnd(.45, .8) + k * .25; }); };
  const clear = () => { fly = null; away = true; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = null; };
  const toHeart = (x, y) => { away = true; fly = { x, y, t: 0, p: TXT.flatMap(l => Array.from({ length: 3 }, (_, j) => ({ x: l.x, y: l.y, g: j ? dig() : l.ch, d: .02 + Math.abs(l.x - x) / W * .5 + j * .09 + rnd(0, .05), v: rnd(.62, .86), b: rnd(-1, 1), s: j ? 1 : 0 }))) }; };
  const back = () => { fly = null; away = false; t = 0; TXT.forEach(l => { l.on = 0; l.at = 0; l.end = rnd(.6, 1.0) + l.i / N * 1.2; }); };
  const draw = (dt, { pct = 0, dx = 0, dy = 0, show = 1, beat = 0 }) => {
    if (dirty) { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]); dirty = null; } if (!atlas || show < .01) return; t += dt; c.setTransform(D, 0, 0, D, 0, 0);
    if (fly) { fly.t += dt; c.clearRect(0, 0, W, H); dirty = [0, 0, W, H]; let alive = 0; for (const p of fly.p) { const u = clamp((fly.t - p.d) / p.v); if (u >= 1) continue; alive++; const e = u * u * (1.7 * u - .7 + .0), k = Math.max(0, e), x = p.x + (fly.x - p.x) * k + Math.sin(u * Math.PI) * p.b * 46, y = p.y + (fly.y - p.y) * k; if (p.s && Math.random() < .25) p.g = dig(); put(p.g, x, y, u > .75 ? 3 : p.s, (1 - u * u * u) * (u > 0 ? 1 : p.s ? 0 : 1), 1 - .45 * k); } c.globalAlpha = 1; if (!alive) fly = null; return; }
    if (away) return; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const sweep = (t * .30) % 1.5 - .2; seen += dt;
    for (const l of TXT) {
      const loaded = l.i / N < pct, X = l.x + dx, Y = l.y + dy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      if (l.on && !calm && (l.idle -= dt) < 0) { l.idle = loaded ? rnd(14, 34) : rnd(2.4, 9); l.on = 0; l.at = t; l.end = t + rnd(.5, 1.1); } // now and then a letter loads again
      if (!l.on && t >= l.end) { l.on = 1; l.flash = 1; } l.flash = Math.max(0, l.flash - dt * 2.6);
      l.off += dt * l.v * (l.on ? .10 : 1); while (l.off >= 1) { l.off -= 1; l.col.pop(); l.col.unshift(dig()); } if ((l.next -= dt) < 0) { l.next = rnd(.04, .09); l.g = dig(); }
      const live = l.on ? 0 : clamp((t - l.at) / .12), S = clamp(1 - Math.abs(X / W - sweep) * 7), rain = l.on ? .10 + .16 * S : .62 * live; // the column above the letter: bright while it loads, a faint drizzle when it rests
      for (let j = 0; j < 5; j++) { const v = j + l.off, a = Math.sin(clamp(1 - v / 5.2) * Math.PI / 2) ** 2; put(l.col[j], X, Y - (4.2 - v) * row * .92 + row * .1, l.on ? 2 : (v > 3.4 ? 1 : 2), rain * clamp(v * 1.4) * (.3 + .7 * clamp(v / 3)) * clamp((3.75 - v) * 1.6), .72); }
      if (l.on) { const base = (loaded || l.head ? 1 : .80) + S * .4 + beat * .3; put(l.ch, X, Y, l.head ? 4 : loaded ? 0 : 1, base); if (l.flash > 0) put(l.ch, X, Y, 3, l.flash); }
      else put(l.g, X, Y, live > .5 && Math.random() < .3 ? 3 : 1, .95);
    }
    c.globalAlpha = 1; const m = fs * 1.6; dirty = [x0 - m, y0 - row * 4.6 - m, x1 - x0 + 2 * m, y1 - y0 + row * 5 + 2 * m];
  };
  if (calm) TXT.forEach(l => l.on = 1);
  return { size, draw, scramble, toHeart, back, clear };
})();
