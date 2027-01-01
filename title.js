// The name of the AI, hidden in a stream of letters and digits that run through each other. Now and then an A, a T, an O or an M
// comes by, in gold. The name itself is spelled out only once, when the protocol has been activated.
const TITLE = (() => {
  const cv = document.getElementById('rain'), c = cv.getContext('2d'), h1 = document.querySelector('#long'), TXT = [], calm = matchMedia('(prefers-reduced-motion:reduce)').matches, GOLD = 'ATOM', F = '012345678901234567890123456789BCDEFGHIJKLNPQRSUVWXYZ'; // the four letters of the name are never in the ordinary stream
  // the real text stays in the page, unseen: it gives every letter its place for when the time has come
  h1.querySelectorAll('span').forEach(sp => { const t = sp.textContent; sp.textContent = ''; [...t].forEach((ch, i) => { const e = document.createElement('i'); e.textContent = ch === ' ' ? '\u00a0' : ch; sp.append(e); if (ch !== ' ') TXT.push({ e, ch, head: i === 0 || t[i - 1] === ' ' }); }); });
  const N = TXT.length, rnd = (a, b) => a + Math.random() * (b - a), any = () => F[Math.random() * F.length | 0], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  let W = 1, H = 1, D = 1, fs = 20, row = 26, atlas = null, gw = 0, gh = 0, t = 0, fly = null, dirty = null, away = false, level = 0, named = false, lockAt = 0;
  // how often a letter that comes to rest is one of the four: rare at first, a little more often after each touch
  const CHANCE = [.022, .050, .125];
  const G = {}, SKIN = ['#f2fbff', '#9ddbff', '#3f9ff0', '#ffffff', '#ffdf9c'], GLOW = ['#49b2ffcc', '#2f8fffa0', '#1b63d850', '#8fdcff', '#ff9d2ecc'];
  TXT.forEach((l, i) => Object.assign(l, { i, x: 0, y: 0, w: 0, gx: 0, g: any(), gold: false, force: false, run: rnd(.1, 1.2), hold: 0, next: 0, wake: -1, flash: 0, at: 1e9, set: false, col: Array.from({ length: 6 }, any), off: rnd(0, 1), v: rnd(4.5, 8), idle: 9 }));
  // every glyph is drawn once, with its glow, and then only copied
  const make = () => { const a = document.createElement('canvas'), x = a.getContext('2d'), set = [...new Set([...F, ...GOLD, '.'])]; gw = Math.ceil(fs * 1.9 * D); gh = Math.ceil(fs * 2.2 * D); a.width = gw * set.length; a.height = gh * SKIN.length; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${fs * D}px ${getComputedStyle(h1).fontFamily}`;
    SKIN.forEach((s, r) => set.forEach((g, i) => { G[g] = i; const X = (i + .5) * gw, Y = r * gh + gh * .68; x.save(); x.beginPath(); x.rect(i * gw, r * gh, gw, gh); x.clip(); x.fillStyle = s; x.shadowColor = GLOW[r]; x.shadowBlur = fs * D * (r === 3 ? .62 : r === 0 ? .42 : .3); x.fillText(g, X, Y); if (r === 0 || r > 2) { x.shadowBlur = fs * D * .14; x.fillText(g, X, Y); } x.restore(); })); atlas = a; };
  const size = () => { W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * D); cv.height = Math.round(H * D); fs = parseFloat(getComputedStyle(h1).fontSize); row = fs * 1.12; TXT.forEach(l => { const r = l.e.getBoundingClientRect(); l.w = r.width; l.x = r.left + r.width / 2 - fs * .075; l.y = r.bottom - r.height * .285; });
    // in the stream the signs stand at equal distances, so nothing shows where the words begin and end
    const rows = {}, high = Math.min(...TXT.map(l => l.y)) + 6; TXT.forEach(l => { l.top = l.y < high; }); TXT.forEach(l => (rows[Math.round(l.y / 4)] = rows[Math.round(l.y / 4)] || []).push(l)); for (const k in rows) { const L = rows[k], a = Math.min(...L.map(l => l.x - l.w / 2)), b = Math.max(...L.map(l => l.x + l.w / 2)); L.forEach((l, j) => { l.gx = a + (j + .5) / L.length * (b - a); }); } make(); };
  const put = (g, x, y, skin, a, k = 1) => { if (a < .012 || !(g in G)) return; c.globalAlpha = Math.min(1, a); const w = gw / D * k, h = gh / D * k; c.drawImage(atlas, G[g] * gw, skin * gh, gw, gh, x - w / 2, y - h * .68, w, h); };
  // one of the four, but never so that the letters in gold read as the name from left to right
  const golden = l => { const L = [...GOLD].sort(() => Math.random() - .5); for (const g of L) { const s = TXT.map(o => o === l ? g : o.gold ? o.g : '').join(''); let j = 0; for (const ch of s) if (ch === GOLD[j]) j++; if (j < 4) return g; } return L[0]; };
  // k is how hard the heart was touched: a wave runs through the stream, and behind it more letters of gold stay lying
  const scramble = (k = 1, from = .5) => { level = Math.min(2, k); TXT.forEach(l => { l.wake = t + Math.abs(l.gx / W - from) * .55; l.gold = false; l.force = false; }); for (let n = 0; n < [0, 2, 4][level]; n++) TXT[Math.random() * N | 0].force = true; };
  const clear = () => { fly = null; away = true; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = null; };
  const toHeart = (x, y) => { away = true; fly = { x, y, t: 0, p: TXT.flatMap(l => Array.from({ length: 3 }, (_, j) => ({ x: l.gx, y: l.y, g: j ? any() : l.g, d: .02 + Math.abs(l.gx - x) / W * .5 + j * .09 + rnd(0, .05), v: rnd(.62, .86), b: rnd(-1, 1), s: j ? 1 : l.gold ? 4 : 0 }))) }; };
  const back = () => { fly = null; away = named = false; t = level = 0; h1.setAttribute('aria-hidden', 'true'); h1.removeAttribute('aria-label'); TXT.forEach(l => Object.assign(l, { gold: false, force: false, set: false, at: 1e9, run: rnd(.1, 1.2), hold: 0, wake: -1, flash: 0 })); };
  // the stream comes to rest. Each of the four letters in gold falls at a moment of its own, and its word opens behind it in so many seconds
  const reveal = (heads, open) => { back(); named = true; let k = -1, j = 0; TXT.forEach(l => { if (l.head) { k++; j = 0; } l.at = heads[k] + (j ? .05 + open * j / 9 : 0); j++; l.idle = rnd(7, 20); }); lockAt = Math.max(...heads) + open; h1.removeAttribute('aria-hidden'); h1.setAttribute('role', 'img'); h1.setAttribute('aria-label', TXT.map((l, i) => (l.head && i ? ' ' : '') + l.ch).join('')); };
  const draw = (dt, { dx = 0, dy = 0, show = 1, beat = 0 }) => {
    if (dirty) { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]); dirty = null; } if (!atlas || show < .01) return; t += dt; c.setTransform(D, 0, 0, D, 0, 0);
    if (fly) { fly.t += dt; c.clearRect(0, 0, W, H); dirty = [0, 0, W, H]; let alive = 0; for (const p of fly.p) { const u = clamp((fly.t - p.d) / p.v); if (u >= 1) continue; alive++; const e = u * u * (1.7 * u - .7), k = Math.max(0, e), x = p.x + (fly.x - p.x) * k + Math.sin(u * Math.PI) * p.b * 46, y = p.y + (fly.y - p.y) * k; if (p.s === 1 && Math.random() < .25) p.g = any(); put(p.g, x, y, u > .75 && p.s < 4 ? 3 : p.s, (1 - u * u * u) * (u > 0 ? 1 : p.s === 1 ? 0 : 1), 1 - .45 * k); } c.globalAlpha = 1; if (!alive) fly = null; return; }
    if (away) return; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; const sweep = (t * .30) % 1.5 - .2;
    for (const l of TXT) {
      const X = l.gx + (l.x - l.gx) * (named ? ease((t - l.at + .7) / .6) : 0) + dx, Y = l.y + dy; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      if (l.wake >= 0 && t >= l.wake) { l.wake = -1; l.run = rnd(.45, .8) + level * .2; l.flash = .8; }
      if (named && !l.set && t >= l.at) { l.set = true; l.g = l.ch; l.flash = 1; }
      if (l.set) { if (t > lockAt + 2 && !l.head && !calm) { if ((l.idle -= dt) < 0) l.idle = rnd(9, 26); l.g = l.idle < .16 ? any() : l.ch; } }
      else if (named || l.run > 0) { l.run -= dt; if ((l.next -= dt) < 0) { l.next = calm ? rnd(.8, 2) : rnd(.045, .10); l.g = any(); l.gold = false; } if (!named && l.run <= 0) { if (l.force || Math.random() < CHANCE[level]) { l.force = false; l.g = golden(l); l.gold = true; l.flash = .7; l.hold = rnd(.8, 1.6); } else l.hold = rnd(.12, 1.1); } }
      else if ((l.hold -= dt) < 0) { l.run = calm ? .01 : rnd(.25, 1.1); l.next = 0; l.gold = false; }
      const runs = !l.set && l.run > 0; l.flash = Math.max(0, l.flash - dt * 2.4); l.off += dt * l.v * (l.set ? .10 : runs ? 1 : .35); while (l.off >= 1) { l.off -= 1; l.col.pop(); l.col.unshift(any()); }
      const S = clamp(1 - Math.abs(X / W - sweep) * 7), rain = l.set ? (l.top ? .08 + .14 * S : 0) : (runs ? .40 : .17) + .22 * S; // the column above a sign: bright while it runs, a drizzle when it rests
      for (let j = 0; j < 5; j++) { const v = j + l.off, a = Math.sin(clamp(1 - v / 5.2) * Math.PI / 2) ** 2; put(l.col[j], X, Y - (4.2 - v) * row * .92 + row * .1, v > 3.4 && runs ? 1 : 2, rain * clamp(v * 1.4) * (.3 + .7 * clamp(v / 3)) * clamp((3.75 - v) * 1.6), .72); }
      if (l.set) { put(l.g, X, Y, l.head ? 4 : 0, (l.head ? 1 : .86) + S * .3 + beat * .3, 1 + l.flash * (l.head ? .30 : .08)); if (l.flash > 0) put(l.g, X, Y, 3, l.flash, 1 + l.flash * (l.head ? .30 : .08)); }
      else if (l.gold) { put(l.g, X, Y, 4, 1); if (l.flash > 0) put(l.g, X, Y, 3, l.flash * .8); }
      else { put(l.g, X, Y, runs && Math.random() < .10 ? 3 : 1, (runs ? .74 : .92) + S * .3); if (l.flash > 0) put(l.g, X, Y, 3, l.flash); }
    }
    c.globalAlpha = 1; const m = fs * 1.9; dirty = [x0 - m, y0 - row * 4.6 - m, x1 - x0 + 2 * m, y1 - y0 + row * 5 + 2 * m];
  };
  back(); return { size, draw, scramble, toHeart, back, clear, reveal, get named() { return named; } };
})();
