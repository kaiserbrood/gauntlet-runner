// How she comes apart and together. Every piece knows four places: home, just off home (where it waits before it clicks shut),
// pulled apart (the open drawing), and somewhere out in the dark, where it goes back to when she gives everything up. Time decides where it is; the clicks come out on the beat.
const PLATES = (() => {
  const { clamp, lerp, ss } = FX, P = HOLO.parts.filter(p => p), CY = 4.42, B = .681898, hash = i => { const x = Math.sin(i * 91.17 + 7.3) * 43758.5453; return x - Math.floor(x); };
  const is = (p, ...n) => n.some(k => p.name === k || (k.endsWith('*') && p.name.startsWith(k.slice(0, -1))));
  // brightness of a piece at rest
  const base = p => p.kind === 'shade' ? .46 : is(p, 'keel', 'rib', 'beam', 'axle') ? .62 : p.kind === 'cloth' ? .95 : 1;
  // where a piece goes when the drawing is pulled apart
  const apart = p => { const c = p.c, s = Math.sign(c.z) || 1, ry = c.y - CY, rz = c.z, l = Math.hypot(ry, rz) || 1, out = (k, x = 0) => [x, ry / l * k, rz / l * k];
    if (p.g) return [0, 0, [0, .75, 1.35, 1.9][(p.g - 1) % 3 + 1]];
    if (is(p, 'hip')) return [0, 0, s * .62];
    if (is(p, 'dome', 'dome frame', 'dome rim')) return [{ 'dome rim': -1.15, 'dome frame': -2.05, dome: -2.55 }[p.name], 0, 0];
    if (is(p, 'nose collar')) return [-.55, 0, s * 1.25]; if (is(p, 'latch')) return [-.35, 0, s * 1.75]; if (is(p, 'top latch')) return [-.5, 1.9, 0];
    if (is(p, 'nose plate', 'body plate', 'collar')) return out(1.45); if (is(p, 'band')) return [0, 0, s * 1.75]; if (is(p, 'mark', 'grip', 'clasp')) return [0, 0, s * 1.95];
    if (is(p, 'rear wall')) return [.45, .35, 0]; if (is(p, 'hatch')) return [0, 2.2, 0]; if (is(p, 'roof pipes')) return [0, 2.7, 0]; if (is(p, 'searchlight')) return [-.5, 2.9, .2]; if (is(p, 'turret struts')) return [0, 2.5, 0]; if (is(p, 'turret core')) return [0, 2.7, 0]; if (is(p, 'turret cog')) return [0, 3.0, 0]; if (is(p, 'platform')) return [0, 3.3, 0]; if (is(p, 'beacon')) return [0, 3.8, 0]; if (is(p, 'aerial')) return [.25, 3.4, 0];
    if (is(p, 'deck floor')) return [0, .95, 0]; if (is(p, 'tail plate')) return [.9, .75, 0]; if (is(p, 'steps')) return [.35, 1.5, .3]; if (is(p, 'roll')) return [.3, 1.9, 0]; if (is(p, 'crate', 'barrels', 'coil')) return [0, c.y > 5.2 ? 2.5 : 1.75, 0]; if (is(p, 'deck lamp')) return [0, 2.35, 0]; if (is(p, 'mast')) return [0, 1.75, 0]; if (is(p, 'pole')) return [0, 1.75, s * .35]; if (is(p, 'awning')) return [0, 2.6, 0]; if (is(p, 'ropes')) return [0, 2.6, 0]; if (is(p, 'fin foot')) return [.7, .6, s * .4]; if (is(p, 'fin arm')) return [1.0, 1.0, s * .75]; if (is(p, 'fin')) return [1.5, 1.35, s * 1.05];
    if (is(p, 'rail', 'rail end')) return [is(p, 'rail end') ? .55 : 0, 0, s * 1.0]; if (is(p, 'lower rail')) return [0, -.1, s * 1.15]; if (is(p, 'railing')) return [0, .5, s * 1.0]; if (is(p, 'chord*', 'truss*')) return [0, -.35, s * 1.3]; if (is(p, 'beam', 'tail beam')) return [0, .32, 0]; if (is(p, 'yard', 'tail lantern')) return [.8, 0, s * .8];
    if (is(p, 'engine plate', 'engine belly', 'engine band', 'engine arch', 'window')) return [0, 0, { 'engine plate': 1.75, 'engine belly': 1.6, 'engine band': 1.95, 'engine arch': 2.0, window: 2.35 }[p.name]]; if (is(p, 'engine far*')) return [0, 0, -1.5]; if (is(p, 'hold plate')) return [0, 0, 1.55]; if (is(p, 'far wall')) return [0, 0, -.9]; if (is(p, 'tail wall')) return [.6, 0, 0];
    if (is(p, 'belly box', 'hose')) return [0, -.75, 0]; if (is(p, 'keel', 'axle')) return [0, -.5, 0]; if (is(p, 'bumper', 'nose lantern')) return [-1.5, -.35, 0]; if (is(p, 'bumper pots', 'nose box')) return [-.9, -.6, 0]; return [0, 0, 0]; };
  // what kind of click it makes
  const voice = p => p.kind === 'glass' ? 'glass' : p.kind === 'cloth' ? 'cloth' : p.kind === 'wood' || p.kind === 'crate' ? 'wood' : p.kind === 'gear' ? 'gear' : p.kind === 'leg' ? 'big' : p.kind === 'pod' ? 'plate' : p.kind === 'small' || p.kind === 'mark' ? 'small' : p.kind === 'pipe' ? 'pipe' : p.size > 1.5 ? 'big' : p.size > .7 ? 'plate' : 'small';
  for (const p of P) { const i = p.i, r = k => hash(i * 7 + k); p.ex = apart(p); p.shell = Math.hypot(...p.ex) > .01; p.voice = voice(p); p.base = base(p);
    // a place out in the dark: a wide ring round the ship, some high, some low
    const a = r(1) * 6.283, d = 5.5 + r(2) * 7.5, far = p.g ? 1 : 1; p.off = [Math.cos(a) * d * 1.15 - (p.c.x - 8.1) * .35, (r(3) - .30) * 7.5, Math.sin(a) * d * .85 * far]; if (p.c.y + p.off[1] < .8 && !p.g) p.off[1] = .8 - p.c.y + r(4) * 2; if (p.g) { const sgn = 1; p.off = [(r(1) - .5) * 9, 1.5 + r(3) * 5, sgn * (4.5 + r(2) * 5)]; }
    p.rot = [(r(5) - .5) * 4.6, (r(6) - .5) * 4.6, (r(7) - .5) * 4.6]; p.sw = [r(8) * 6.28, .25 + r(9) * .35];
    p.lit = 0; p.fade = 1; p.flash = 0; p.h = 0; p.q = null; p.hid = 0; p.fill = 0; p.axis = { 'great wheel': [0, 0, 1], 'small wheel': [0, 0, -2.8], 'turret cog': [0, .55, 0] }[p.name] || null; }

  // ---------- the order of the film, in beats: when each piece clicks home, how long it hovers before that
  const plan = []; const add = (names, from, to, o = {}) => { const L = []; names.forEach((n, k) => P.forEach(p => { if (!p.used && is(p, n) && (!o.room || p.room === o.room) && (!o.g || (p.g - 1) % 3 + 1 === o.g)) { p.used = 1; L.push([p, k]); } })); const key = o.key || ((p, k) => k * 100 + p.c.x); L.sort((a, b) => key(...a) - key(...b)); const m = L.length; L.forEach(([p], i) => { const at = o.grid ? from + Math.round((to - from) * 4 * (m > 1 ? i / (m - 1) : 0)) / 4 + (o.roll ? (i % o.roll) * .055 : 0) : m > 1 ? lerp(from, to, i / (m - 1)) : from; p.at = at; p.wait = o.wait !== undefined ? (typeof o.wait === 'function' ? o.wait(p, at) : o.wait) : 0; p.fly = o.fly || 2.1; plan.push(p); }); };
  add(['engine floor', 'engine far belly', 'engine far plate', 'engine wall', 'boiler', 'great wheel', 'small wheel', 'batteries', 'cradle', 'engine lamp'], 6.5, 8.75, { grid: 1 });
  add(['keel', 'axle', 'beam', 'tail beam'], 8.5, 10, { fly: 1.8 });
  add(['storage floor', 'far wall', 'bulkhead', 'racks', 'rack goods', 'hold barrels', 'hold crates', 'sacks', 'hoist', 'storage lamp'], 9.75, 11.5, { grid: 1, room: 4 });
  add(['spare floor', 'far wall', 'tail wall', 'spare goods', 'spare lamp'], 11.75, 12.75, { grid: 1, room: 6 });
  add(['rib', 'pod floor'], 12.75, 13.5, { grid: 1 }); add(['pod wall', 'pod', 'ladder', 'table', 'stools', 'trunk', 'pod lamp'], 13.75, 15.75, { grid: 1, room: 5 });
  add(['cockpit floor', 'cockpit wall', 'console', 'seat', 'levers', 'wheel', 'cockpit lamp'], 16.25, 17.5, { grid: 1 });
  // the skin: every plate hangs ready round the frame, and then they shut from the nose to the tail
  const ready = 17.9, skin = { wait: (p, at) => at - ready + hash(p.i) * .3, fly: 3.0, grid: 1, key: p => p.c.x + (is(p, 'mark', 'grip', 'clasp', 'latch', 'top latch', 'window', 'engine arch', 'engine band') ? .9 : 0) + (is(p, 'dome', 'dome frame', 'dome rim') ? 1.4 : 0) };
  add(['nose collar', 'nose plate', 'band', 'body plate', 'collar', 'rear wall', 'dome rim', 'dome frame', 'dome', 'latch', 'top latch', 'mark', 'grip', 'clasp', 'engine plate', 'engine belly', 'engine band', 'engine arch', 'window', 'hold plate'], 18.25, 22.75, { ...skin, roll: 3 });
  add(['chord', 'chord 2', 'truss', 'truss 2', 'lower rail', 'belly box', 'hose', 'bumper', 'bumper pots', 'nose box', 'nose lantern'], 21.75, 23.25, { grid: 1, roll: 2 });
  add(['rail', 'deck floor', 'rail end', 'tail plate', 'steps', 'railing', 'yard', 'tail lantern'], 22.75, 24.25, { grid: 1, roll: 3 });
  add(['hatch', 'roof pipes', 'turret core', 'turret struts', 'turret cog', 'platform', 'searchlight', 'beacon', 'aerial'], 23.5, 25.25, { grid: 1 });
  add(['roll', 'crate', 'barrels', 'coil', 'mast', 'pole', 'deck lamp', 'awning', 'ropes'], 24, 26, { grid: 1, roll: 2 });
  add(['hip'], 26, 26.5, { grid: 1 }); { const legs = P.filter(p => p.g), ord = [[0, 1], [1, 0], [0, 0], [1, 1]]; for (const p of legs) { const rear = p.g > 3 ? 1 : 0, k = ord.findIndex(o => o[0] === rear && o[1] === (p.far ? 1 : 0)), j = (p.g - 1) % 3; p.used = 1; p.at = 26.75 + j * .5 + k * .25 + (j === 2 ? .5 : 0); p.wait = 0; p.fly = 2.2; plan.push(p); } }
  add(['fin foot', 'fin arm', 'fin'], 29.5, 30.5, { grid: 1, fly: 2.4 });
  P.forEach(p => { if (!p.used) { p.at = 24; p.wait = 0; p.fly = 2; plan.push(p); console.warn('zonder plaats', p.name); } });
  plan.sort((a, b) => a.at - b.at);

  const SLAM = .17; let ghost = .2, gear = 0, hits = null, room = 0, spread = 0, spreadTo = 0; const moving = new Set();
  // one step of a piece between home (0) and pulled apart (1): out with a spring, home with a slam
  const send = (p, to, t0, dur) => { p.q = { from: p.h, to, t0, dur, rung: false }; moving.add(p); };
  const arrive = (p, k = 1) => { p.flash = Math.max(p.flash, k); if (hits) hits(p, k); };

  // ---------- the film
  const xrayNow = () => { const k = HOLO.U.uWaveK.value + HOLO.U.uScanK.value * .5, x = k > .45 ? Math.min(.75, (k - .45) * .8) : 0; HOLO.ray(x > .012); return x; };
  const film = (t, dt, drift) => { // t in beats
    const xr = t > 26 ? xrayNow() : (HOLO.ray(false), 0);
    for (const p of P) { const T1 = p.at, S0 = T1 - SLAM / B, H0 = S0 - p.wait, F0 = H0 - p.fly, o = p.off, g = p.shell ? Math.min(1, .62 / Math.hypot(...p.ex)) : 0, gx = p.shell ? p.ex : [0, .5, 0], gg = p.shell ? g : .5; let x, y, z, rx = 0, ry = 0, rz = 0, fill = 0, b;
      const sw = p.sw[0] + drift * p.sw[1], wx = Math.sin(sw) * .35, wy = Math.sin(sw * .8 + 1.3) * .30, wz = Math.cos(sw * .9) * .35;
      if (t < F0) { x = o[0] + wx; y = o[1] + wy; z = o[2] + wz; const a = drift * p.sw[1] * .45; rx = p.rot[0] + a; ry = p.rot[1] + a * .7; rz = p.rot[2]; b = ghost; }
      else if (t < H0) { const u = (t - F0) / p.fly, e = u * u * u * (u * (6 * u - 15) + 10), w = Math.sin(u * Math.PI); x = lerp(o[0] + wx, gx[0] * gg, e); y = lerp(o[1] + wy, gx[1] * gg, e) + w * .5; z = lerp(o[2] + wz, gx[2] * gg, e); const a = drift * p.sw[1] * .45, q = (1 - e); rx = (p.rot[0] + a) * q; ry = (p.rot[1] + a * .7) * q; rz = p.rot[2] * q; b = lerp(ghost, .62, e); fill = ss(.75, 1, u) * .5; }
      else if (t < S0) { const w = Math.sin(drift * 2.1 + p.sw[0]) * .035; x = gx[0] * (gg + w); y = gx[1] * (gg + w); z = gx[2] * (gg + w); b = .66; fill = .5; }
      else if (t < T1) { const u = clamp((t - S0) / (T1 - S0)), e = 1 - u * u * u; x = gx[0] * gg * e; y = gx[1] * gg * e; z = gx[2] * gg * e; b = .8; fill = .5 + .5 * u; }
      else { x = y = z = 0; b = p.base; fill = 1; if (p.axis) { rx = p.axis[0] * gear; ry = p.axis[1] * gear; rz = p.axis[2] * gear; } }
      if (t >= T1 && !p.home) { p.home = true; if (t - T1 < .5) arrive(p); } p.flash *= Math.exp(-dt * 6.5); if (p.flash < .004) p.flash = 0;
      HOLO.set(p.i, x, y, z, fill); HOLO.turn(p.i, rx, ry, rz, p.flash); HOLO.light(p.i, b * p.fade, t >= T1 ? xr : 0, 0); }
    HOLO.commit(); };
  // ---------- and how she lets go of everything at the very end, in seconds: what came last goes first
  const SPAN = 2.5, AWAY = 1.5, UP = [0, .5, 0], A1 = plan[plan.length - 1].at, A0 = plan[0].at; let ink = 1; for (const p of P) p.let = (A1 - p.at) / (A1 - A0) * SPAN + hash(p.i * 3 + 1) * .14;
  const scatter = (s, dt) => { HOLO.ray(false); for (const p of P) { const a = s - p.let, X = p.ex, h = p.h, o = p.off, c = p.axis; let x = X[0] * h, y = X[1] * h, z = X[2] * h, rx = c ? c[0] * gear : 0, ry = c ? c[1] * gear : 0, rz = c ? c[2] * gear : 0, b = p.lit * ink, fill = p.fill > .985 ? 1 : p.fill;
      if (a > 0) { if (!p.gone) { p.gone = true; p.flash = .7; } const g = p.shell ? Math.min(1, .62 / Math.hypot(...X)) : .5, Y = p.shell ? X : UP, j = 1 - (1 - clamp(a / .18)) ** 3, u = clamp((a - .08) / AWAY), e = u * u * (.35 + .65 * u); x = lerp(x + Y[0] * g * j, o[0] * 1.3, e); y = lerp(y + Y[1] * g * j, o[1] * 1.3, e) + Math.sin(u * Math.PI) * .35; z = lerp(z + Y[2] * g * j, o[2] * 1.3, e); rx += p.rot[0] * e; ry += p.rot[1] * e; rz += p.rot[2] * e; b = lerp(b + .25 * j, 0, u * u); fill *= 1 - clamp(a / .5); }
      p.flash *= Math.exp(-dt * 6); if (p.flash < .004) p.flash = 0; HOLO.set(p.i, x, y, z, fill); HOLO.turn(p.i, rx, ry, rz, p.flash); HOLO.light(p.i, b, 0, 0); } HOLO.commit(); };
  const start = () => { for (const p of P) { p.gone = false; p.home = false; p.flash = 0; p.h = 0; p.q = null; p.fade = 1; } moving.clear(); spread = spreadTo = 0; room = 0; };
  const finish = () => { ink = 1; for (const p of P) { p.gone = false; p.home = true; p.h = 0; p.q = null; p.lit = p.base; p.hid = 0; p.fill = 1; } moving.clear(); };

  // ---------- open, shut and the rooms: from the beat of the song she shuts on sixteenths
  const SHUT = P.filter(p => p.shell).sort((a, b) => a.c.x + (a.g ? (a.g > 3 ? 11.8 : 6.3) : 0) - b.c.x - (b.g ? (b.g > 3 ? 11.8 : 6.3) : 0)); const covers = (p, r) => r && p.cover.includes(r) && !p.far;
  const slots = (L, now, beat, len) => { const g = B / 4, t0 = beat + Math.ceil((now + .30 - beat) / g) * g, n = Math.max(1, Math.round(len / g)); L.forEach((p, i) => { const k = Math.floor(i / L.length * n); send(p, 0, t0 + k * g + ((i * 7) % 4) * .021 - SLAM, SLAM); }); };
  const open = (on, now, beat) => { spreadTo = on ? 1 : 0; const L = SHUT.filter(p => !covers(p, room)); if (on) L.forEach((p, i) => { const k = Math.abs(p.c.x + (p.g ? 6 : 0) - 8) / 8; send(p, 1, now + k * .35 + hash(p.i) * .12, .95); }); else slots(L, now, beat, B * 4); };
  const show = (r, now, beat) => { const was = room; room = r; const go = [], back = []; for (const p of SHUT) { const a = covers(p, was), b = covers(p, r); if (a && !b && !spreadTo) back.push(p); if (b && !a && !spreadTo) go.push(p); } go.forEach((p, i) => send(p, .85, now + i * .035, .7)); if (back.length) slots(back, now, beat, Math.min(B * 1.5, back.length * .09 + .2)); return [go.length, back.length]; };
  const free = (now, dt) => { const k = 1 - Math.exp(-dt * 5), xr = room && room !== 2 ? 0 : xrayNow(); if (!xr) HOLO.ray(false);
    for (const p of moving) { const q = p.q, u = (now - q.t0) / q.dur; if (u <= 0) continue; if (q.to > 0) { const v = clamp(u), e = 1 - (1 - v) ** 3 * Math.cos(v * 1.2); if (!q.rung) { q.rung = true; if (hits) hits(p, -1); } p.h = lerp(q.from, q.to, e); if (u >= 1) { p.h = q.to; moving.delete(p); } } else { const v = clamp(u); p.h = q.from * (1 - v ** 2.6); if (u >= 1) { p.h = 0; moving.delete(p); arrive(p, .8); } } }
    let n = 0; for (const p of P) { const c = covers(p, room), mine = room && p.room === room, to = c ? 0 : room ? (mine ? 1.12 * Math.max(p.base, .8) : p.base * .34) : p.base; p.lit += (to - p.lit) * k; const ft = c ? 0 : 1; p.fill += (ft - p.fill) * (1 - Math.exp(-dt * (ft ? 9 : 7))); p.hid = xr * (1 - spreadTo); p.flash *= Math.exp(-dt * 6); if (p.flash < .004) p.flash = 0; const h = p.h; HOLO.set(p.i, p.ex[0] * h, p.ex[1] * h, p.ex[2] * h, p.fill > .985 ? 1 : p.fill); const a = p.axis; HOLO.turn(p.i, a ? a[0] * gear : 0, a ? a[1] * gear : 0, a ? a[2] * gear : 0, p.flash); HOLO.light(p.i, p.lit * ink, c ? 0 : p.hid, 0); n += h; }
    spread += (spreadTo - spread) * (1 - Math.exp(-dt * 3)); HOLO.commit(); };
  return { P, plan, film, scatter, END: SPAN + AWAY + .25, set ink(v) { ink = v; }, set ghost(v) { ghost = v; }, set gear(v) { gear = v; }, get gear() { return gear; }, start, finish, open, show, free, SLAM, B, get spread() { return spread; }, get isOpen() { return spreadTo > 0; }, get busy() { return moving.size; }, get room() { return room; }, set onHit(f) { hits = f; }, next: (now, horizon, f) => { for (const p of moving) if (p.q.to === 0 && !p.q.said && p.q.t0 + p.q.dur - now < horizon) { p.q.said = true; f(p, p.q.t0 + p.q.dur - now); } } };
})();
