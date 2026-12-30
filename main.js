// Direction: 1 the heart (three touches), 2 the film in which the crawler builds itself, 3 the tour, 4 the controls.
(() => {
  const $ = id => document.getElementById(id), body = document.body, root = document.documentElement;
  const sorry = e => { console.error(e); $('ember').remove(); body.classList.add('sorry'); $('msg').hidden = false; $('msg').textContent = 'The 3D view could not start in this browser. Try another browser or device.'; };
  try { FX; HEART; HALL; CRAWLER; COG; TITLE; } catch (e) { sorry(e); return; }
  const { T, look, shocks, clamp, lerp, ss } = FX, H = HEART, C = CRAWLER, TAU = Math.PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), clock = () => performance.now() / 1000;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } } };
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) body.classList.add('tabbing'); }); addEventListener('pointerdown', () => body.classList.remove('tabbing'), true); // a focus ring only for people who use the keyboard
  const buzz = p => { if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* not allowed here */ } };

  // ---------- the loading bar for a whole session: about 30% after 1 hour, 65% after 3, 86% after 6. It creeps toward 95% and never gets there.
  // The start time is remembered, so a reload carries on; after 12 hours it counts as a new session.
  const KEY = 'atom-atlas-start', HOUR = 36e5; let t0 = +store.get(KEY) || 0, pct = 0;
  const begin = () => { t0 = Date.now(); store.set(KEY, t0); };
  const tick = () => { const v = Math.min(94.9, Math.floor(95 * (1 - Math.exp(-Math.max(0, Date.now() - t0) / (2.6 * HOUR))) * 10) / 10); pct = v / 100; $('fill').style.width = v + '%'; $('pct').textContent = $('pct0').textContent = v.toFixed(1) + '%'; $('track').setAttribute('aria-valuenow', v); };
  if (!t0 || t0 > Date.now() || Date.now() - t0 > 12 * HOUR) begin();
  tick(); setInterval(tick, 2000);

  // ---------- rooms, views and the keys on the display
  const ROOMS = [
    { n: 1, name: 'Cockpit', size: '2.5 x 2.9 m', at: [1.7, 4.7, 0], box: [.35, 2.6, 3.33, 5.7, -1.3, 1.3], text: 'One pilot chair behind the glass dome. Levers, gauges and a speaking tube to the rest of the crawler.' },
    { n: 2, name: 'Deck', size: '7.8 x 4.0 m', at: [10.9, 6.1, 0], box: [7.1, 14.9, 4.25, 6.3, -2, 2], deck: 1, text: 'Open air under the canvas, up the ladder from the hall. Straps for cargo and a climb to the lookout.' },
    { n: 3, name: 'Engine room', size: '1.7 x 2.9 m', at: [8.0, 2.42, .75], box: [7.05, 8.95, 2.02, 3.95, -1.58, 1.58], text: 'The heart hangs between the boiler, the main gear and three arcane batteries. Hot, loud and a tight squeeze.' },
    { n: 4, name: 'Storage', size: '2.7 x 2.9 m', at: [10.4, 3.3, 0], box: [9, 11.8, 2.02, 3.95, -1.58, 1.58], text: 'Racks, crates and barrels. A ceiling hatch with a hoist opens to the deck.' },
    { n: 5, name: 'Sleeping pods', size: '3.5 x 2.9 m', at: [4.4, 4.6, 0], box: [2.7, 6.2, 3.33, 5.7, -1.35, 1.35], text: 'Four closed pods, stacked two by two, with lockers, a stove and a stool.' },
    { n: 6, name: 'Spare room', size: '2.9 x 2.9 m', at: [13.4, 3.1, 0], box: [11.92, 14.85, 2.02, 3.95, -1.58, 1.58], text: 'Bare floor, wall rails, one lantern and its own tail ramp. Yours to fit out.' }];
  const VIEWS = [['3D', [-.82, .57, 1], 24], ['Side', [0, 0, 1], 14], ['Top', [0, 1, .0001], 14], ['Front', [-1, 0, 0], 14]];
  const SPECS = '16.2 m long, 7.8 m wide, 8.4 m high. One pilot, sleeps 4, 2.0 tons of cargo, 6 km/h.';
  { let k = 0; const key = (id, text, more = '', cls = '') => `<button type="button" id="${id}" class="key${cls}" style="--k:${k++}" ${more}>${text}</button>`, off = 'aria-pressed="false"';
    const group = (title, n, html, cls = '') => `<section class="group ${cls}">${title && `<h2>${title}</h2>`}<div style="--n:${n}">${html}</div></section>`;
    $('keys').innerHTML = group('Compartments', 2, ROOMS.map((r, i) => key('room' + r.n, `<i>${r.n}</i><span>${r.name}</span>`, `data-i="${i}" ${off} aria-label="${r.name}"`, ' room')).join(''), 'rooms') +
      group('View', 4, VIEWS.map((v, i) => key('view' + i, v[0], `data-v="${i}"`)).join(''), 'half plain') +
      group('Mechanism', 3, key('solid', 'Hull', off) + key('lift', 'Open', off) + key('walk', 'Walk', off), 'half plain') +
      group('Presentation', 2, key('tour', 'Tour') + key('orbit', 'Orbit', off) + key('paper', 'Spectrum', off) + key('clean', 'Showcase'), 'half plain duo') +
      group('', 1, key('ai', 'Awaken A.T.O.M.'), 'solo'); }
  const tags = ROOMS.map((r, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'tag' + r.n; b.dataset.i = i; b.textContent = r.n; b.title = r.name; b.setAttribute('aria-label', r.name); b.setAttribute('aria-pressed', 'false'); b.hidden = true; b.style.setProperty('--d', .7 + i * .06 + 's'); $('tags').append(b); return b; });
  const notes = [['16.2 m', V(0, 0, 4.9)], ['7.8 m', V(-9.4, 0, 0)], ['8.4 m', V(8.9, 4.2, -3.9)]].map(([t, v]) => { const e = document.createElement('span'); e.textContent = t; e.hidden = true; $('tags').append(e); return { e, v }; });
  const read = (title, text) => { const b = document.createElement('b'); b.textContent = title; $('read').replaceChildren(b, text); };
  const cap = (title, text = '') => { $('cap').classList.toggle('on', !!title); if (title) { $('cap').children[0].textContent = title; $('cap').children[1].textContent = text; } };

  // ---------- window
  let W = 1, Hh = 1, stage = { x: 0, y: 0, w: 1, h: 1 }, half = 7.2, slotY = 0;
  const size = () => {
    W = innerWidth; Hh = innerHeight; FX.resize(W, Hh); C.G.uRes.value.set(W, Hh);
    $('plate').style.transform = ''; const s = $('slot').getBoundingClientRect(); slotY = s.top + s.height / 2; HALL.layout(W, Hh, s.width, slotY); TITLE.size();
    const clean=body.dataset.clean==='true', rail=W>700&&!clean; const c=clean?0:$('panel').offsetHeight+18; stage={x:0,y:0,w:rail? Math.max(220,W-$('panel').offsetWidth-28):W,h:rail?Hh:Math.max(120,Hh-c)}; half=Math.max(8.1,(W<700?9.5:10.1)*stage.h/stage.w);
    const r = clamp(Math.min(stage.h * .115, stage.w * .11), 38, 84), x = stage.w-r*.86, y = stage.h * (W < 700 ? .82 : .78); // upright phones have room below the crawler
     COG.layout(W, Hh, x, y, r); Object.assign($('cog').style, { left: x - r * 1.05 + 'px', top: y - r * 1.05 + 'px', width: r * 2.1 + 'px', height: r * 2.1 + 'px' }); Object.assign($('turn').style, { left: x - r * 1.2 + 'px', top: y + 'px' });
  };

  // ---------- where the heart lives: in the hall, or in the engine room of the crawler
  const toHall = () => { HALL.scene.add(H.group); H.group.position.set(0, 0, 0); H.group.scale.setScalar(1); };
  const toCrawler = () => { C.model.add(H.group); H.group.position.copy(C.HEART_AT); H.group.scale.setScalar(.27); };

  // ---------- looks
  const LOOK = {
    hall: { cine: 1, bloom: .05, rays: .16, streak: .12, ca: .003, vig: .55, grain: .03, knee: 1.1, expo: 1, hall: .15, scan: 0, fade: 1, flash: 0, zoom: 0 },
    build: { cine: 1, bloom: .08, rays: 0, streak: .2, ca: .004, vig: .55, grain: .03, knee: .9, expo: 1, scan: 0, fade: 1, flash: 0, zoom: 0 },
    blue: { cine: .35, bloom: .11, rays: 0, streak: .04, ca: .0008, vig: .24, grain: .005, knee: .98, expo: 1.0, scan: .2, fade: 1, flash: 0, zoom: 0 },
    sepia: { cine: .3, bloom: .10, rays: 0, streak: .04, ca: .0006, vig: .22, grain: .004, knee: 1.05, expo: 1.0, scan: .3, fade: 1, flash: 0, zoom: 0 } };
  const blend = (a, b, k) => { for (const p in a) look[p] = lerp(a[p], b[p], k); };
  const shockAt = []; const shock = k => { shockAt.push({ t: 0, k, x: look.center.x, y: look.center.y }); if (shockAt.length > 3) shockAt.shift(); };
  const runShocks = dt => { shocks.forEach((s, i) => { const q = shockAt[i]; if (!q) { s.w = 0; return; } q.t += dt; s.set(q.x, q.y, q.t * .95, q.k * .05 * Math.exp(-q.t * 2.8)); }); };

  // ---------- pointer
  const ptr = { x: 0, y: 0, px: -1, py: -1, on: false }, par = { x: 0, y: 0 }; let lastMove = 0;
  addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = 1 - e.clientY / Hh * 2; ptr.px = e.clientX; ptr.py = e.clientY; ptr.on = e.pointerType === 'mouse' || e.buttons > 0; lastMove = performance.now(); }, { passive: true });
  document.addEventListener('pointerleave', () => ptr.on = false);
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'click']) addEventListener(ev, () => { lastMove = performance.now(); SOUND.unlock(); }, { capture: true, passive: true });

  // =====================================================================  1. the heart: touch it three times
  let mode = 'heart', wake = 0, nextBeat = 2.6, hot = 0, orb = { x: 0, y: 0, r: 100 }, touched = 0, lastTouch = 0, push = 0, jolt = 0, burst = 0;
  const RATE = [2.6, 1.5, .92], ray = new T.Raycaster(), ball = new T.Sphere(V(0, 0, 0), 1), hit = V(), ndc = new T.Vector2(), v = V(), v2 = V();
  const syncOrb = () => { const c = H.look(HALL.cam); look.center.set(c.x * .5 + .5, c.y * .5 + .5); orb.x = look.center.x * W; orb.y = (1 - look.center.y) * Hh; const d = HALL.cam.position.length(); orb.r = Hh / 2 / Math.tan(HALL.cam.fov * Math.PI / 360) / Math.sqrt(Math.max(.05, d * d - 1)); };
  const plate = () => { v.set(0, HALL.bar.y, HALL.bar.z).project(HALL.cam); const x = v.x / 2 * W, y = (1 - v.y) / 2 * Hh - slotY; $('plate').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; return [x, y]; };
  const low = k => HALL.base.lift + k * (HALL.bar.y - HALL.base.lift); // come closer, but keep the loading bar where it is
  const heartFrame = dt => {
    wake = Math.min(1, wake + dt / (calm ? .4 : 3.2)); const w = wake, st = H.st; Object.assign(look, LOOK.hall);
    // it lights up from the inside out: a spark, the atom, the gas, then the hall
    st.power = ss(.05, .75, w) * (1 + .08 * Math.sin(st.t * .7)) * (.92 + touched * .07); st.thread = ss(.35, .9, w) * (.85 + touched * .22); look.flash = burst; burst *= Math.exp(-dt * 6.5); look.fade = ss(0, .35, w); look.expo = lerp(.35, 1, ss(.1, 1, w)); look.bloom = lerp(.14, LOOK.hall.bloom + touched * .006, ss(.2, 1, w));
    par.x += ((ptr.on ? ptr.x : 0) - par.x) * (1 - Math.exp(-dt * 2.2)); par.y += ((ptr.on ? ptr.y : 0) - par.y) * (1 - Math.exp(-dt * 2.2));
    const near = ptr.on && Math.hypot(ptr.px - orb.x, ptr.py - orb.y) < orb.r * 1.02; hot += ((near ? 1 : 0) - hot) * (1 - Math.exp(-dt * 7)); push += (touched * .034 - push) * (1 - Math.exp(-dt * 3)); jolt *= Math.exp(-dt * 5);
    HALL.view.yaw = -par.x * .17; HALL.view.pitch = -par.y * .08; HALL.view.dist = HALL.base.dist * (1 - .02 * hot - push); HALL.view.lift = low(push); HALL.view.shake = jolt;
    st.spin += (1 + hot * .8 + touched * 2.2 - st.spin) * (1 - Math.exp(-dt * 3)); st.orbit += (1 + hot * .5 + touched * 1.1 - st.orbit) * (1 - Math.exp(-dt * 3)); H.charge.value += (touched - H.charge.value) * (1 - Math.exp(-dt * 4.5)); HALL.surge.value *= Math.exp(-dt * 2.6);
    if (near) { ndc.set(ptr.x, ptr.y); ray.setFromCamera(ndc, HALL.cam); if (ray.ray.intersectSphere(ball, hit)) { hit.normalize(); v.set(H.touch.value.x, H.touch.value.y, H.touch.value.z).lerp(hit, 1 - Math.exp(-dt * 12)).normalize(); H.touch.value.set(v.x, v.y, v.z, hot); } } else H.touch.value.w = hot;
    if ((nextBeat -= dt) < 0) { nextBeat = RATE[touched]; H.beat(.45 + touched * .16); SOUND.beat(.42 + touched * .16); if (touched) H.pulse.value = Math.max(H.pulse.value, 0); }
    HALL.update(dt, pct * ss(.55, 1, w)); syncOrb(); runShocks(dt);
    const hb = $('heart').style; hb.left = orb.x + 'px'; hb.top = orb.y + 'px'; hb.width = hb.height = orb.r * 2.06 + 'px'; const [x, y] = plate();
    TITLE.draw(dt, { pct, dx: x, dy: y, show: ss(.3, .6, w), beat: S.uBeat.value }); FX.draw(HALL.scene, HALL.cam, HALL.back, st.t);
  };
  const S = FX.S, lamps = n => [...$('lamps').children].forEach((l, i) => l.classList.toggle('on', i < n));
  const touch = e => {
    if (mode !== 'heart' || performance.now() - lastTouch < 380) return; lastTouch = performance.now(); wake = Math.max(wake, .85); touched++; lamps(touched);
    // the runes light up from the side where the ball was touched
    const px = e && e.clientX ? e.clientX : orb.x, py = e && e.clientX ? e.clientY : orb.y; ndc.set(px / W * 2 - 1, 1 - py / Hh * 2); ray.setFromCamera(ndc, HALL.cam); if (!ray.ray.intersectSphere(ball, hit)) hit.set(0, 0, 1); if (hit.lengthSq() && Math.hypot(hit.x, hit.y) < .2) hit.set(-.1, -.4, 1); if (touched === 1) H.from.value = H.beltAt(hit.normalize());
    if (touched >= 3) { startFilm(); return; }
    H.pulse.value = 0; H.beat(1 + touched * .12); H.ring(1, 2.7 + touched * .5, 1.3); if (touched === 2) { H.ring(.8, 4.2, 1.6, .16); HALL.release(3); burst = .09; }
    shock(.45 + touched * .25); jolt = .5 + touched * .5; HALL.jolt.v = .5 + touched * .4; HALL.surge.value = .5 + touched * .25; for (let i = 0; i < touched; i++) HALL.randomStrike(.3); TITLE.scramble(touched, px / W); nextBeat = 1.15; SOUND.play('pulse' + touched); buzz([50, 170, 30]);
  };

  // =====================================================================  2. the film
  // seconds after the third touch
  const STROKES = [0, .80, 1.42, 1.90, 2.28, 2.58, 2.82], LOOSE = [[.50, 1], [.78, 4], [1.04, 0], [1.26, 5], [1.42, 2]], LOCK = 2.5, FLASH = 3.2, INIT = 3.95, B = C.BEAT;
  // the camera while the crawler builds itself; seconds after INIT
  const SHOTS = [
    [-.4, { x: 0, y: 3.3, z: 0, th: -1.15, ph: 1.40, sz: 1.25, fov: 50, roll: .08 }],
    [.7, { x: 0, y: 3.3, z: 0, th: -.92, ph: 1.36, sz: 1.75, fov: 48, roll: .04 }],
    [1.9, { x: .1, y: 3.25, z: 0, th: -.52, ph: 1.24, sz: 4.6, fov: 46, roll: 0 }],
    [3.0, { x: -.6, y: 3.4, z: 0, th: -.42, ph: 1.16, sz: 9.0, fov: 46, roll: 0 }],
    [3.9, { x: -2.4, y: 3.9, z: 0, th: -.78, ph: 1.24, sz: 10.5, fov: 50, roll: 0 }],
    [5.0, { x: -1.8, y: 4.2, z: 0, th: -1.10, ph: 1.33, sz: 11.5, fov: 52, roll: -.03 }],
    [6.1, { x: .6, y: 4.6, z: 0, th: -.62, ph: 1.20, sz: 15, fov: 40, roll: 0 }],
    [7.1, { x: 0, y: 3.3, z: 0, th: -.90, ph: 1.53, sz: 13.5, fov: 47, roll: .02 }],
    [8.2, { x: 0, y: 3.5, z: 0, th: -.80, ph: 1.50, sz: 14.5, fov: 42, roll: 0 }],
    [9.6, { x: 0, y: 4.0, z: 0, th: -.60, ph: 1.30, sz: 18, fov: 26, roll: 0 }],
    [11, { x: 0, y: 3.9, z: 0, th: -.555, ph: 1.169, sz: 18, fov: 16, roll: 0 }]];
  const track = (key, t) => { const K = SHOTS, n = K.length; if (t <= K[0][0]) return K[0][1][key]; if (t >= K[n - 1][0]) return K[n - 1][1][key]; let i = 0; while (t > K[i + 1][0]) i++;
    const f = j => K[j][1][key], x = j => K[j][0], m = j => j === 0 || j === n - 1 ? 0 : ((f(j + 1) - f(j)) / (x(j + 1) - x(j)) * (x(j) - x(j - 1)) + (f(j) - f(j - 1)) / (x(j) - x(j - 1)) * (x(j + 1) - x(j))) / (x(j + 1) - x(j - 1));
    const h = x(i + 1) - x(i), u = (t - x(i)) / h, a = f(i), b = f(i + 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * b + (u3 - u2) * h * m(i + 1); };
  const SAY = 'CRAWLER MECHANISM INITIALIZING', LOG = [[1.2, 'Heart linked'], [3.3, 'Boiler lit'], [4.8, 'Arcane batteries 3 of 3'], [7.2, 'Rooms in place'], [9.6, 'Hull closed'], [11.9, 'Deck secured'], [14.0, 'Legs 4 of 4'], [15.0, 'Standing up']];
  $('log').innerHTML = LOG.map(l => `<li>${l[1]}</li>`).join(''); $('meter').innerHTML = '<i></i>'.repeat(16);
  let film = null;
  const startFilm = () => {
    mode = 'film'; body.dataset.mode = 'film'; film = { t0: clock(), stroke: 0, loose: 0, lock: 0, land: 0, scene: 0, said: -1, shake: 0 }; HALL.view.shake = 0; H.pulse.value = 0; H.ring(1, 4.4, 1.5);
    TITLE.toHeart(orb.x, orb.y); $('plate').classList.add('gone'); wake = 1; SOUND.film(); buzz([70, 150, 40]);
    if (calm) film.t0 -= INIT - .2;
  };
  const enterBuild = () => { film.scene = 1; TITLE.clear(); toCrawler(); HALL.reset(); touched = 0; push = 0; C.G.uAsm.value = -5; C.tint(C.PAL.void, 1); C.closed = false; C.ground.material.uniforms.uGrow.value = -9; C.ground.material.uniforms.uFar.value = 26; C.warp.visible = true; C.dim.userData.k = 0; C.G.uWaveR.value = -9; C.beam.visible = true; shockAt.length = 0; H.belt.align = 1; Object.assign(H.st, { spin: 13, power: 1.2, orbit: 9 }); H.runeMat.uniforms.uLit.value = 1; };
  const filmFrame = dt => {
    const f = film, t = clock() - f.t0, st = H.st;
    f.shake *= Math.exp(-dt * 5);
    if (t < FLASH) { // ---- the heart wakes: it races, plugs pop out, the band swings round, and we dive in
      while (f.stroke < STROKES.length && t >= STROKES[f.stroke]) { H.beat(.95 + f.stroke * .04); shock(.8 - f.stroke * .07); f.shake += .38; HALL.randomStrike(.25); if (f.stroke > 0) buzz(50); f.stroke++; }
      while (f.loose < LOOSE.length && t >= LOOSE[f.loose][0]) { HALL.release(LOOSE[f.loose][1]); HALL.jolt.v = .5; f.shake += .16; f.loose++; }
      { const p = clamp((t - LOCK + .75) / .75); H.belt.align = p * p * p; if (p >= 1 && !f.lock) { f.lock = 1; f.shake += .6; shock(.4); } }
      const rise = ss(2.1, FLASH, t), breath = ss(2.92, 3.04, t) * (1 - ss(3.10, 3.18, t)); Object.assign(look, LOOK.hall);
      H.runeMat.uniforms.uLit.value = ss(0, .35, t); H.charge.value = 3; st.power = 1.1 + .10 * ss(0, 2, t) + 1.2 * ss(2.6, FLASH, t) ** 2; st.spin = 5 + 3 * ss(.1, 1.6, t) + 13 * ss(1.8, 3, t); st.orbit = 3 + 14 * ss(.3, 2.9, t); st.thread = 1.2 + ss(.3, 2.8, t) * .4;
      HALL.surge.value = Math.max(0, ...STROKES.map(b => t >= b ? Math.exp(-(t - b) * 3.4) : 0)) * .8; HALL.fill.material.uniforms.uDrain.value = ss(.10, 1.05, t) ** 1.5;
      const near = clamp((t - 1.85) / (FLASH - 1.85)), d0 = HALL.base.dist * .932; par.x *= Math.exp(-dt * 2); par.y *= Math.exp(-dt * 2); HALL.view.yaw = -par.x * .17; HALL.view.pitch = -par.y * .08;
      HALL.view.dist = lerp(d0 * (1 - .13 * ss(0, 1.9, t)), 1.55, near * near * near); HALL.view.lift = lerp(low(.068), 0, ss(.5, 2.6, t)); HALL.view.roll = .35 * near * near * near; HALL.view.shake = f.shake * 1.3 + rise * 1.2;
      look.bloom = .05 + .035 * ss(2.6, FLASH, t); look.rays = .16 + .22 * ss(.8, 3, t); look.ca = .003 + .009 * rise + f.shake * .004; look.zoom = .17 * ss(2.4, 3.1, t); look.expo = lerp(1, .03, breath); look.flash = 4.5 * ss(3.14, FLASH, t); look.streak = .12 + .3 * rise;
      HALL.update(dt, pct); syncOrb(); runShocks(dt); $('plate').style.transform = ''; TITLE.draw(dt, { pct }); FX.draw(HALL.scene, HALL.cam, HALL.back, st.t); return;
    }
    // ---- through the light, and the crawler builds itself around the heart
    if (!f.scene) enterBuild();
    const a = t - INIT, k = ss(8.8, 10.3, a), late = ss(8.3, 10.2, a); C.G.uAsm.value = a > 11.4 ? 99 : a;
    blend(LOOK.build, LOOK.blue, late); look.flash = 6 * Math.exp(-(t - FLASH) * 7.5); look.tunnel = ss(FLASH, FLASH + .22, t) * (1 - ss(INIT, INIT + .5, t)); look.zoom = .3 * Math.exp(-(t - FLASH) * 2.6); look.ca += .014 * Math.exp(-(t - FLASH) * 2.2) + f.shake * .007 * (1 - late);
    C.reveal = 1 - late; C.tint(a < 8.05 ? C.PAL.void : C.PAL.blue, a < 8.05 ? 1 : 1 - Math.exp(-dt * 2.3));
    const un = ss(.2, 2.2, a); H.belt.align = 1 - un; st.spin = lerp(13, 1.4, ss(0, 2.4, a)); st.orbit = lerp(9, 1.4, ss(0, 2.4, a)); st.power = lerp(1.2, 1, ss(8, 10, a)); st.thread = 1; H.runeMat.uniforms.uLit.value = 1 - ss(8, 10, a);
    const beatNo = Math.floor(a / B); if (a > 0 && beatNo !== f.pulse) { f.pulse = beatNo; if (beatNo % 2 === 0) H.beat(.75); }
    C.warp.material.uniforms.uA.value = 1 - ss(INIT - .15, INIT + .65, t); C.warp.visible = t < INIT + .65; C.ground.material.uniforms.uGrow.value = a < 8 ? (a - .15) * 8 : 99; C.ground.material.uniforms.uFar.value = lerp(26, 15.75, late);
    // feet slam down one by one, then it stands up
    while (f.land < 4) { const l = C.legs.slice().sort((p, q) => p.land - q.land)[f.land]; if (a < l.land) break; C.ripple(l.a[0] - 8.1, l.z, 1.5); f.shake += .9; f.land++; }
    C.rip.value.forEach(r => r.z += dt); const up = clamp((a - 15 * B) / 1.35), rise = up * up * (3 - 2 * up), settle = a > 15 * B + 1.35 ? Math.sin((a - 15 * B - 1.35) * 9) * Math.exp(-(a - 15 * B - 1.35) * 4) * .06 : 0;
    const sink = -1.28 * (1 - rise) + settle; C.model.position.y = sink; C.legs.forEach(l => C.pose(l, 0, 0, sink));
    const wv = a - 14.2 * B; C.G.uWaveR.value = wv < 0 ? -9 : wv * 8.5; C.G.uWaveK.value = .95 * (1 - ss(.8, 1.9, wv)); C.G.uGlow.value = 1.1 * ss(0, .3, wv) * (1 - ss(1.6, 2.8, wv));
    C.beam.material.uniforms.uK.value = wv < 0 ? 0 : (wv < .22 ? (Math.sin(wv * 90) > 0 ? .8 : 0) : 1) * .9 * (1 - ss(1.4, 2.5, wv)); C.beam.rotation.y = Math.sin(wv * 1.7) * .32; C.beam.rotation.z = .10;
    const cam = {}; for (const q of ['x', 'y', 'z', 'th', 'ph', 'sz', 'fov', 'roll']) cam[q] = track(q, a); { const portrait = clamp(1.5 / (W / Hh), 1, 2.4); cam.sz *= lerp(1, portrait, ss(.8, 3.5, a)); }
    if (t < INIT + 1) { const far = 92 * Math.exp(-(t - FLASH) * 5.0); cam.sz += 2 * Math.tan(cam.fov * Math.PI / 360) * far; cam.th -= .25 * Math.exp(-(t - FLASH) * 3); v.setFromSphericalCoords(1, cam.ph, cam.th); C.warp.position.set(0, 3.3 + sink, 0); C.warp.quaternion.setFromUnitVectors(v2.set(0, 0, 1), v); }
    const h = home(); cam.x = lerp(cam.x, h.x, k); cam.y = lerp(cam.y + sink * lerp(1, .3, ss(1.6, 3.6, a)), h.y, k); cam.z = lerp(cam.z, h.z, k); cam.th = lerp(cam.th, h.th, k); cam.ph = lerp(cam.ph, h.ph, k); cam.sz = Math.exp(lerp(Math.log(cam.sz), Math.log(h.sz), k)); cam.fov = Math.exp(lerp(Math.log(cam.fov), Math.log(h.fov), k)); cam.roll = lerp(cam.roll, 0, k);
    const q = f.shake * .011 * (1 - k); cam.th += Math.sin(t * 61) * q; cam.ph += Math.sin(t * 53 + 1) * q; cam.roll += Math.sin(t * 47 + 2) * q * .7; aim(cam, 0, .075 * ss(.9, 2.6, a) * (1 - k) + .045 * k);
    H.update(dt); const c = H.look(C.cam); look.center.set(c.x * .5 + .5, c.y * .5 + .5); runShocks(dt); EDITION.update(st.t,dt,0,0,a>6.4,false,ss(6.4,9,a)); FX.draw(C.scene, C.cam, null, st.t);
    // words
    $('boot').classList.toggle('on', a > -.15 && a < 8.0);
    const n = Math.max(0, Math.min(18, Math.floor((a - .14) / .07) + 1)) + Math.max(0, Math.min(12, Math.floor((a - 1.8) / .0875) + 1)); // in step with the ticks in the score
    if (n !== f.said) { f.said = n; const s = W <= 820 && Hh > 520 && n > 17 ? SAY.slice(0, 17) + '<br>' + SAY.slice(18, n) : SAY.slice(0, n); $('line').innerHTML = s + '<u></u>'; }
    const u = $('line').querySelector('u'); if (u) u.style.opacity = n < SAY.length || Math.sin(t * 9) > 0 ? 1 : 0;
    [...$('meter').children].forEach((m, i) => m.classList.toggle('on', a > i * B)); [...$('log').children].forEach((l, i) => l.classList.toggle('on', a > LOG[i][0] * B));
    if (a > 8.45 && !f.card) { f.card = 1; const n = $('name'); n.style.setProperty('transition', 'none', 'important'); n.style.transform = 'none'; const r = n.getBoundingClientRect(), s = Math.min(3, W * .84 / r.width); n.style.transform = `translate(${W / 2 - r.width * s / 2 - r.left}px,${Hh * .84 - r.height * s / 2 - r.top}px) scale(${s})`; n.getBoundingClientRect(); n.style.transition = ''; body.classList.add('card'); }
    if (a > 10.6) startTour();
  };
  // everything in its place, as it is when the film is over
  const stand = () => {
    if (film && !film.scene) enterBuild(); film = null; body.classList.add('card'); $('boot').classList.remove('on'); $('name').style.transform = 'none';
    C.reveal = 0; C.G.uAsm.value = 99; C.G.uWaveR.value = -9; C.G.uGlow.value = 0; C.beam.visible = C.warp.visible = false; C.beam.material.uniforms.uK.value = 0; C.ground.material.uniforms.uGrow.value = 99; C.ground.material.uniforms.uFar.value = 15.75; H.belt.align = 0; H.runeMat.uniforms.uLit.value = 0; H.charge.value = 0; Object.assign(H.st, { spin: 1.4, power: 1, thread: 1, orbit: 1.2 }); shockAt.length = 0; shocks.forEach(s => s.w = 0); look.tunnel = 0;
  };
  const rest = () => { const h = home(); Object.assign(rig, h, { roll: 0 }); Object.assign(goal, h); for (const q in vel) vel[q] = 0; tgt.copy(HOME); zoom = 1; fov = VIEWS[0][2]; view = 0; spinV.th = spinV.ph = 0; };

  // =====================================================================  3. the tour: first the ship, then what it can do
  const BAR = C.CYCLE, TW = 20.2; // the crawler starts walking, and the march starts with it; one bar is one round of four steps
  const bar = n => TW + n * BAR; let tour = null, drift = 0, dims = 1, marchAt = 0;
  const visit = (i, dir, z) => { sel = i; const r = ROOMS[i], b = r.box; mark(); go(dir, V((b[0] + b[1]) / 2 - 8.1, (b[2] + b[3]) / 2, 0), z, 15, 3.4); SOUND.room(i); cap(`${r.n}  ${r.name}`, r.text.split('. ')[0].replace(/\.$/, '') + '.'); };
  const TOUR = [
    [0, () => { $('name').style.transform = 'none'; drift = .06; dims = 0; }],
    [1.2, () => { drift = 0; dims = 1; go(VIEWS[1][1], HOME, 1, VIEWS[1][2], 3.6); SOUND.play('view'); cap('Side', '16.2 m from nose to ramp'); }],
    [3.9, () => { go(VIEWS[3][1], HOME, 1, VIEWS[3][2], 3.6); SOUND.play('view', { rate: 1.06 }); cap('Front', '7.8 m wide, 8.4 m high'); }],
    [6.5, () => { setPaper(true); cap('Spectrum', 'Alternate arcane projection'); }],
    [7.9, () => { dims = 0; go(VIEWS[0][1], HOME, 1.08, VIEWS[0][2], 2.8); drift = .05; SOUND.play('view', { rate: .95, gain: .6 }); }],
    [10.0, () => { setPaper(false); cap('3D', 'Return to the primary view'); }],
    [11.5, () => { drift = .035; visit(0, [-1, .42, .85], 2.6); }],
    [13.9, () => visit(4, [-.5, .62, 1], 2.3)],
    [16.3, () => visit(2, [-.30, .20, 1], 3.3)],
    [18.9, () => { sel = -1; mark(); go([-.86, .13, .78], V(0, 3.3, 0), 1.16, 30, 2.8); drift = .02; SOUND.play('engine'); cap('Walk', 'Four legs, 6 km/h'); }],
    [bar(0), () => { setWalk(true); }],
    [bar(1.4), () => { go([-.22, .09, 1], V(-.3, 3.2, 0), 1.3, 24, 1.5); cap(''); }],
    [bar(3), () => { go([.95, .26, 1], V(0, 3.5, 0), 1.12, 22, 1.4); drift = .10; }],
    [bar(5), () => { slow = .95; setOpen(1); drift = -.05; go([-.62, .60, 1], V(0, 4.4, 0), .84, 20, 2.0); SOUND.play('openup'); cap('Open', 'Deck and hull lift off'); }],
    [bar(7) - 1.06, () => { setOpen(0); }],
    [bar(7), () => { shut(true); go(VIEWS[0][1], HOME, 1, VIEWS[0][2], 2.2); drift = 0; cap('Closed', 'Every plate back in place'); }],
    [bar(7.75), () => { cogTo = 1; SOUND.play('gearin'); cap('The gear', 'Turn it to open and close the crawler'); }],
    [bar(8.3), () => { slow = .55; closed(false); setOpen(.5); }],
    [bar(8.8), () => { setOpen(0); }],
    [bar(9.25), () => endTour()]];
  const startTour = again => { press('orbit', false); if (again) go(VIEWS[0][1], HOME, 1, VIEWS[0][2], 3); else { stand(); rest(); } mode = 'tour'; body.dataset.mode = 'tour'; $('menu').inert = true; tour = { t0: clock(), i: 0 }; cogTo = 0; slow = 1.5; SOUND.tour(); };
  const tourFrame = dt => { const t = clock() - tour.t0; while (tour && tour.i < TOUR.length && t >= TOUR[tour.i][0]) TOUR[tour.i++][1](); menuFrame(dt); };
  const endTour = () => { // hand over the controls
    tour = null; mode = 'menu'; body.dataset.mode = 'menu'; body.classList.add('been'); $('menu').inert = false; cap(''); drift = 0; dims = 1; slow = 1.5; cogTo = 1; stiff = 3; tgt.copy(HOME); zoom = 1; read('Gauntlet Runner', SPECS); SOUND.panel(); $('turn').classList.add('on'); setTimeout(() => $('turn').classList.remove('on'), 6000);
  };
  const replay = () => { if (mode !== 'menu') return; if (walk) setWalk(false); shut(false, true); setOpen(0); sel = -1; mark(); setPaper(false, true); startTour(true); };
  const skip = () => { // from any moment straight to the controls
    if (mode !== 'film' && mode !== 'tour') return; const early = mode === 'film'; if (early) { stand(); C.tint(C.PAL[paper()], 1); } sel = -1; mark(); setOpen(0); shut(false, true); if (walk) setWalk(false, true); setPaper(false, true); rest(); if (early) cogShow = 0; endTour(); SOUND.menu(true);
  };

  // =====================================================================  4. the controls
  const paper = () => root.dataset.paper === 'sepia' ? 'sepia' : 'blue';
  const rig = { x: 0, y: 3.9, z: 0, th: -.555, ph: 1.169, sz: 18, fov: 15, roll: 0 }, goal = { ...rig }, vel = { x: 0, y: 0, z: 0, th: 0, ph: 0, sz: 0, fov: 0 }, HOME = V(0, 3.9, 0);
  let zoom = 1, view = 0, tgt = V(0, 3.9, 0), fov = 15, open = 0, openTo = 0, openV = 0, slow = 1.5, back = 0, sel = -1, walk = 0, amp = 0, phase = 0, stiff = 6, shake = 0, ui = 1, cogTo = 0, cogShow = 0, held = false; const spinV = { th: 0, ph: 0 };
  const dirOf = d => { const l = Math.hypot(...d); return { th: Math.atan2(d[0], d[2]), ph: clamp(Math.acos(d[1] / l), .0015, Math.PI * .62) }; };
  const home = () => ({ x: 0, y: 3.9, z: 0, ...dirOf(VIEWS[0][1]), sz: 2 * half * Hh / stage.h, fov: VIEWS[0][2] });
  const up = V(), aim = (c, u, raise = 0) => { const m = C.cam; m.fov = c.fov; m.aspect = W / Hh; const d = c.sz / 2 / Math.tan(c.fov * Math.PI / 360); m.near = Math.max(.12, d - 75); m.far = d + 130; C.G.uNear.value = m.near; m.setViewOffset(W, Hh, (W/2-stage.x-stage.w/2)*u, (Hh / 2 - stage.y - stage.h / 2) * u + raise * Hh, W, Hh);
    v.setFromSphericalCoords(d, c.ph, c.th); m.position.set(c.x, c.y, c.z).add(v); if (c.ph < .02) m.up.set(-Math.sin(c.th), 0, -Math.cos(c.th)); else m.up.set(0, 1, 0); if (c.roll) m.up.applyAxisAngle(v.normalize(), c.roll); m.lookAt(c.x, c.y, c.z); m.updateMatrixWorld(); m.updateProjectionMatrix(); };
  const go = (dir, target, z, f, s = 5.2) => { if (dir) { const d = dirOf(dir); let dt = d.th - goal.th; dt -= Math.round(dt / TAU) * TAU; goal.th += dt; goal.ph = d.ph; } tgt.copy(target); zoom = z; if (f) fov = f; spinV.th = spinV.ph = 0; stiff = s; };
  const press = (id, on) => $(id).setAttribute('aria-pressed', !!on);
  const mark = () => { ROOMS.forEach((r, i) => { tags[i].setAttribute('aria-pressed', i === sel); press('room' + r.n, i === sel); }); C.hi.visible = sel >= 0; if (sel >= 0) read(ROOMS[sel].name, `${ROOMS[sel].size}. ${ROOMS[sel].text}`); else read('Gauntlet Runner', SPECS); };
  const setOpen = v => { openTo = clamp(v); press('lift',openTo>.5); $('cog').setAttribute('aria-valuenow', Math.round(openTo * 100)); };
  const closed = on => { press('solid', on); C.closed = on; }, shut = (on, quiet) => { if (C.closed === !!on && quiet) return; closed(!!on); if (!quiet) { SOUND.play(on ? 'shut' : 'unlatch'); shake = on ? .5 : .15; } };
  const setPaper = (on, quiet) => { if ((paper() === 'sepia') === !!on) return; press('paper', on); root.dataset.paper = on ? 'sepia' : 'blue'; if (!quiet) SOUND.play('digital', { rate: on ? 1 : .9 }); requestAnimationFrame(size); };
  const setWalk = (on, quiet, wait = 0) => { walk = on ? 1 : 0; press('walk', on); if (on) { if (amp < .05) phase = 0; marchAt = clock() + wait - phase * BAR; SOUND.march(true, marchAt); } else SOUND.march(false, 0, quiet); };
  const pick = i => { $('turn').classList.remove('on'); if (sel === i) { sel = -1; mark(); go(null, HOME, 1, fov); SOUND.play('back'); return; } sel = i; const r = ROOMS[i]; SOUND.room(i); if (!r.deck && openTo < .6) setOpen(1); if (r.deck) setOpen(0); if (!r.deck && C.closed) closed(false);
    mark(); const b = r.box; go([-.55, .8, 1], V((b[0] + b[1]) / 2 - 8.1, (b[2] + b[3]) / 2, 0), r.deck ? 1.5 : 2.9, 15); };
  $('tags').onclick = e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); };
  $('keys').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) pick(+b.dataset.i); else if (b.dataset.v) { if (sel >= 0) { sel = -1; mark(); } const w = VIEWS[b.dataset.v]; go(w[1], HOME, 1, w[2]); SOUND.play('view', { rate: 1 + b.dataset.v * .06 }); } };
  $('solid').onclick = () => shut(!C.closed); $('walk').onclick = () => { if (walk) { setWalk(false); return; } SOUND.play('engine', { gain: .8 }); setWalk(true, false, 1.3); /* the engine turns over, then the first step */ }; $('paper').onclick = () => setPaper(paper() === 'blue'); $('tour').onclick = e => { e.stopPropagation(); replay(); };
  $('ai').onclick=()=>toHeart();$('lift').onclick=()=>{sel=-1;mark();go(null,HOME,1,VIEWS[0][2]);setOpen(openTo>.5?0:1);};
   $('orbit').onclick=()=>{drift=drift?0:.19;press('orbit',!!drift);};
   const cleanView=v=>{body.dataset.clean=String(v);size();};
   $('clean').onclick=()=>cleanView(true);$('showui').onclick=()=>cleanView(false);addEventListener('keydown',e=>{if(e.key==='Escape'&&body.dataset.clean==='true')cleanView(false);});
   for(const id of ['crew1','crew2']){const el=$(id);el.value=store.get(KEY+'-'+id)||'';el.oninput=()=>store.set(KEY+'-'+id,el.value);}
   $('again').onclick = () => { begin(); tick(); SOUND.play('reset'); }; $('core').onclick = () => toHeart();
  // what a key does, on the display, while the mouse is on it
  const HINT = { view0: ['Three quarter', 'The whole machine at an angle.'], view1: ['Side', 'Straight from the side.'], view2: ['Top', 'Straight from above.'], view3: ['Front', 'Head on.'], solid: ['Hull', 'Close the plates, or look right through them.'], lift: ['Open', 'Lift the deck and the hull off the machine.'], walk: ['Walk', 'Start the legs, and the music.'], tour: ['Tour', 'See the tour again.'], orbit: ['Orbit', 'Let the camera circle the machine.'], paper: ['Spectrum', 'Switch the energy from violet to emerald.'], clean: ['Showcase', 'Hide the controls and just look.'], ai: ['A.T.O.M.', 'Go to the heart and wake it with three touches.'] };
  $('keys').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (!b || e.pointerType !== 'mouse') return; if (b.dataset.i) { const r = ROOMS[b.dataset.i]; read(r.name, `${r.size}. ${r.text}`); } else if (HINT[b.id]) read(...HINT[b.id]); }); $('keys').addEventListener('pointerleave', () => mark());

  // ---- the gear: drag it round, tap it, scroll on it or use the arrow keys
  const cog = $('cog'); let grab = null; const angle = e => Math.atan2(e.clientY - COG.st.y, e.clientX - COG.st.x), nudge = d => { openV = 0; setOpen(openTo + d); slow = 2.2; };
  cog.addEventListener('pointerdown', e => { cog.setPointerCapture(e.pointerId); grab = { a: angle(e), t: performance.now(), moved: 0, v: 0, last: performance.now() }; held = true; openV = 0; $('turn').classList.remove('on'); });
  cog.addEventListener('pointermove', e => { if (!grab) return; let d = angle(e) - grab.a; d -= Math.round(d / TAU) * TAU; grab.a += d; grab.moved += Math.abs(d); const n = performance.now(), s = Math.max(.008, (n - grab.last) / 1000); grab.last = n; grab.v = lerp(grab.v, d / COG.TURN / s, .4); setOpen(openTo + d / COG.TURN); });
  const drop = e => { if (!grab) return; held = false; if (e.type === 'pointerup' && grab.moved < .05 && performance.now() - grab.t < 350) { setOpen(openTo > .5 ? 0 : 1); slow = .9; } else openV = performance.now() - grab.last < 60 ? clamp(grab.v, -2.5, 2.5) : 0; grab = null; }; cog.addEventListener('pointerup', drop); cog.addEventListener('pointercancel', drop);
  cog.addEventListener('wheel', e => { e.preventDefault(); nudge(-e.deltaY * (e.deltaMode ? .03 : .0011)); }, { passive: false }); cog.addEventListener('pointerenter', () => COG.st.over = 1); cog.addEventListener('pointerleave', () => COG.st.over = 0);
  cog.addEventListener('keydown', e => { const k = { ArrowUp: .05, ArrowRight: .05, ArrowDown: -.05, ArrowLeft: -.05, PageUp: .25, PageDown: -.25, Home: -1, End: 1 }[e.key]; if (k) nudge(k); else if (e.key === 'Enter' || e.key === ' ') { setOpen(openTo > .5 ? 0 : 1); slow = .9; } else return; e.preventDefault(); });

  // ---- drag to turn, wheel or pinch to zoom, right button or two fingers to move
  const st = $('stage'), fingers = new Map(); let pinch = 0, mid = null; const own = e => !e.target.closest('button');
  st.addEventListener('pointerdown', e => { if (!own(e) || mode !== 'menu') return; $('helptext').classList.add('done'); st.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey }); spinV.th = spinV.ph = 0; pinch = 0; mid = null; });
  const pan = (dx, dy) => { const k = goal.sz / Hh; up.set(0, 1, 0).applyQuaternion(C.cam.quaternion); v.set(1, 0, 0).applyQuaternion(C.cam.quaternion); tgt.addScaledVector(v, -dx * k).addScaledVector(up, dy * k); };
  st.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; stiff = 20;
    if (fingers.size === 1) { if (f.pan) pan(dx, dy); else { const k = TAU / stage.h; goal.th -= dx * k; goal.ph = clamp(goal.ph - dy * k, .0015, Math.PI * .62); spinV.th = -dx * k * 60; spinV.ph = -dy * k * 60; if (fov < 6) fov = 15; } }
    else { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (pinch) { zoom = clamp(zoom * d / pinch, .5, 7); pan(m.x - mid.x, m.y - mid.y); } pinch = d; mid = m; } });
  const lift = e => { fingers.delete(e.pointerId); pinch = 0; mid = null; }; st.addEventListener('pointerup', lift); st.addEventListener('pointercancel', lift); st.addEventListener('contextmenu', e => e.preventDefault());
  st.addEventListener('wheel', e => { if (mode !== 'menu') return; e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0014)), .5, 7); stiff = 12; }, { passive: false });
  st.addEventListener('keydown', e => { if (e.target !== st) return; const k = { ArrowLeft: [.18, 0], ArrowRight: [-.18, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { goal.th += k[0]; goal.ph = clamp(goal.ph + k[1], .0015, Math.PI * .62); if (fov < 6) fov = 15; } else if (e.key === '+' || e.key === '=') zoom = clamp(zoom * 1.2, .5, 7); else if (e.key === '-') zoom = clamp(zoom / 1.2, .5, 7); else return; e.preventDefault(); stiff = 8; });

  const place = (e, p, show) => { v.copy(p).project(C.cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * Hh, ok = show && x > 10 && x < stage.w - 10 && y > 10 && y < Hh - 10; if (e.hidden === ok) e.hidden = !ok; if (ok) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; };
  const labels = (sink, e, dim) => { ROOMS.forEach((r, i) => place(tags[i], v2.set(r.at[0] - 8.1, r.at[1] + sink + (r.deck ? e * 4.4 : 0), r.at[2]), mode === 'menu' && (!r.deck || C.objs.deck.visible)));
    v2.setFromSphericalCoords(1, rig.ph, rig.th); const d = [Math.abs(v2.x) < .95, Math.abs(v2.z) < .97, v2.y < .95]; notes.forEach((n, i) => place(n.e, n.v, dim && d[i])); };
  let nextM = .6, toothWas = 0;
  const menuFrame = dt => {
    const hs = H.st, touring = mode === 'tour'; // springs: every camera value eases to its goal
    if (drift) goal.th += drift * dt; if (!fingers.size && (Math.abs(spinV.th) > .01 || Math.abs(spinV.ph) > .01)) { goal.th += spinV.th * dt; goal.ph = clamp(goal.ph + spinV.ph * dt, .0015, Math.PI * .62); const k = Math.exp(-dt * 4.5); spinV.th *= k; spinV.ph *= k; } else if (fingers.size) { const k = Math.exp(-dt * 14); spinV.th *= k; spinV.ph *= k; }
    // the gear runs on a little after you let go
    if (Math.abs(openV) > .02 && !held) { const n = openTo + openV * dt; setOpen(n); openV *= Math.exp(-dt * 3.2); if (n <= 0 || n >= 1) openV = 0; }
    if (open !== openTo) { const was = open; open = calm ? openTo : open + Math.sign(openTo - open) * Math.min(Math.abs(openTo - open), dt * (held || openV ? 6 : slow)); if (was > 0 && open === 0 && mode === 'menu') { SOUND.play('close'); shake = .3; } }
    const tooth = Math.round(open * COG.TEETH * .75); if (tooth !== toothWas) { toothWas = tooth; if (cogShow > .5) SOUND.play('ratchet', { rate: .82 + open * .45, gain: .8 }); }
    const e = open * open * (3 - 2 * open), backTo = sel < 0 ? open : 0; back += (backTo - back) * (1 - Math.exp(-dt * (touring ? 2.2 : 5))); ui += ((mode === 'menu' ? 1 : 0) - ui) * (1 - Math.exp(-dt * 3.2)); if (mode === 'menu' && ui > .999) ui = 1;
    up.set(0, 1, 0).applyQuaternion(C.cam.quaternion); goal.x = tgt.x + up.x * back * 2.3; goal.y = tgt.y + up.y * back * 2.3; goal.z = tgt.z + up.z * back * 2.3; goal.sz = 2 * half * Hh / stage.h * (1 + .3 * back) / zoom; goal.fov = fov;
    for (const q in vel) { const lg = q === 'sz' || q === 'fov', cur = lg ? Math.log(rig[q]) : rig[q], g = lg ? Math.log(goal[q]) : goal[q], w = calm ? 60 : stiff, n = Math.max(1, Math.ceil(dt * w / .5)), h = dt / n; let c = cur, s = vel[q]; for (let i = 0; i < n; i++) { s += ((g - c) * w * w - 2 * w * s) * h; c += s * h; } vel[q] = s; rig[q] = lg ? Math.exp(c) : c; }
    const going = walk && clock() >= marchAt; if (going || amp) { amp = clamp(amp + (going ? dt : -dt) * 1.4); const was = phase; phase = going ? ((clock() - marchAt) / BAR) % 1 : (phase + dt / BAR * amp) % 1; // the legs follow the clock of the music
      C.legs.forEach(l => { const a = (was + l.phase) % 1, b = (phase + l.phase) % 1; if (b < a && amp > .4) { C.ripple(l.a[0] - 8.1 - .5, l.z, .9); shake = Math.max(shake, .2); SOUND.step(l.a[0] < 8 ? 0 : 1, l.z > 0 ? 1 : -1); } if (a < C.DUTY && b >= C.DUTY && amp > .3) SOUND.lift(l.a[0] < 8 ? 0 : 1, l.z > 0 ? 1 : -1); }); }
    // the body rides a little lower and dips once per footfall; negative sink puts it below its standing height
    const ez = amp * amp * (3 - 2 * amp), sink = -ez * (.17 + .035 * Math.cos(phase * 8 * Math.PI)); C.model.position.y = sink; C.legs.forEach(l => C.pose(l, phase, ez, sink)); C.rip.value.forEach(r => r.z += dt);
    if (amp) { const u = C.ground.material.uniforms.uOff; u.value = (u.value + dt / BAR * C.STEP / C.DUTY * ez) % 1.5; }
    const inside = sel >= 0 && !ROOMS[sel].deck; C.objs.deck.position.y = e * 4.4; C.objs.hull.position.y = e * 3.1; C.ramp.rotation.z = -open * 2.02; C.objs.deck.visible = C.objs.hull.visible = !(inside && (open > .97 || touring));
    if (sel >= 0) { const b = ROOMS[sel].box, y = ROOMS[sel].deck ? e * 4.4 : 0; C.hi.position.set((b[0] + b[1]) / 2, (b[2] + b[3]) / 2 + y, (b[4] + b[5]) / 2); C.hi.scale.set(b[1] - b[0], b[3] - b[2], b[5] - b[4]); }
    if ((nextM -= dt) < 0) { nextM = walk ? BAR / 2 : 1.5; H.beat(.7); if (sel === 2) SOUND.beat(.55); else if (!walk) SOUND.beat(.10); } hs.spin = lerp(hs.spin, walk ? 3 : 1.4, 1 - Math.exp(-dt * 2));
    C.reveal = lerp(C.reveal, sel >= 0 || open > .03 ? 1 : 0, calm ? 1 : 1 - Math.exp(-dt * 4)); C.tint(C.PAL[paper()], calm ? 1 : 1 - Math.exp(-dt * 5)); const L = LOOK[paper()], q = 1 - Math.exp(-dt * 6); for (const p in L) look[p] = lerp(look[p], L[p], q);
    shake *= Math.exp(-dt * 7); const c = { ...rig, y: rig.y + (calm ? 0 : Math.sin(hs.t * 57) * shake * .06), roll: 0 }; const dim = sel < 0 && !amp && dims > 0 && open < .02 && body.dataset.clean!=='true'; C.dim.userData.k = lerp(C.dim.userData.k ?? 1, dim ? 1 : 0, 1 - Math.exp(-dt * 8));
    look.flash = burst; look.zoom = burst * .05; aim(c, ui, .075 * (1 - ui)); H.update(dt); const o = H.look(C.cam); look.center.set(o.x * .5 + .5, o.y * .5 + .5); runShocks(dt);
    cogShow = clamp(cogShow + (cogTo ? dt / 1.15 : -dt / .5)); COG.st.show = cogShow; COG.st.open = open; COG.st.hover += (((COG.st.over || held) ? 1 : 0) - COG.st.hover) * (1 - Math.exp(-dt * 10));
    C.G.uVizTime.value=hs.t;C.G.uVizAlt.value=paper()==='sepia'?1:0;
     { const s = walk ? 'Travelling at 6 km/h' : openTo > .1 ? 'Hull open' : 'Standby'; if ($('status-label').textContent !== s) $('status-label').textContent = s; }
     EDITION.update(hs.t,dt,paper()==='sepia'?1:0,amp,true,sel>=0||open>.1);
     if(body.dataset.clean==='true') cogShow=0;
     FX.draw(C.scene, C.cam, null, hs.t, body.dataset.clean==='true'?null:COG.over); labels(sink,e,dim);
  };

  // ---------- back to the heart, through a flash of light
  let jump = null;
  const toHeart = () => { if (mode !== 'menu' || jump) return; if (walk) setWalk(false, true); SOUND.leave(); jump = { t: 0 }; sel = -1; mark(); go([-.62, .28, 1], V(0, 3.3, 0), 7, 34); stiff = 8.5; cogTo = 0; $('menu').inert = true; body.classList.remove('card'); body.dataset.mode = 'leave'; };
  const jumpFrame = dt => { jump.t += dt; if (jump.t < .5) { burst = 1.7 * ss(.24, .5, jump.t) ** 2; menuFrame(dt); return; }
    jump = null; mode = 'heart'; body.dataset.mode = 'heart'; setOpen(0); open = 0; closed(false); setPaper(false, true); amp = 0; toHall(); HALL.reset(); touched = 0; lamps(0); push = 0; H.runeMat.uniforms.uLit.value = 0; $('plate').classList.remove('gone'); if (!calm && $('plate').animate) $('plate').animate([{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1 }], { duration: 1300, easing: 'ease-out' }); TITLE.back(); wake = .45; burst = 4; nextBeat = 1.2; tgt.copy(HOME); zoom = 1; fov = 15; cogShow = 0; $('heart').focus({ preventScroll: true }); SOUND.heart(); };

  // ---------- buttons that are always there
  $('heart').onclick = touch; $('quick').onclick=()=>{if(mode==='heart'){startFilm();skip();shut(false,true);}}; $('skip').onclick = () => { SOUND.play('click'); skip(); };
  addEventListener('keydown', e => { if ((mode === 'film' || mode === 'tour') && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); skip(); } });
  const setSound = (on, byHand) => { press('sound', on); SOUND.enable(on, byHand); }; $('sound').onclick = () => { const on = $('sound').getAttribute('aria-pressed') !== 'true'; setSound(on, true); store.set('atom-sound', on ? '1' : '0'); if (on) SOUND.play('click'); }; setSound(store.get('atom-sound') !== '0');
  if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = async () => { SOUND.play('click'); try { if (document.fullscreenElement) await document.exitFullscreen(); else await root.requestFullscreen(); } catch (e) { $('full').hidden = true; } }; }
  // a small sound for every button without its own
  body.addEventListener('pointerover', e => { const b = e.target.closest?.('button,#cog'); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) SOUND.play(b.id === 'heart' ? 'zap' : 'hover', b.id === 'heart' ? { gain: .22 } : {}); });

  // ---------- run
  let prev = 0, n = 0;
  const frame = now => { requestAnimationFrame(frame); let dt = (now - prev) / 1000 || 0;
    // when nobody touches anything for a while, half the frames are enough
    const idle = (mode === 'heart' || mode === 'menu') && now - lastMove > (mode === 'heart' ? 9e4 : 8e3) && !walk && !amp && !jump; if (idle && dt < .026) return; prev = now; if (!idle) FX.pace(dt, (mode === 'menu' || mode === 'tour') && !jump); dt = Math.min(dt, .05);
    if (jump) jumpFrame(dt); else if (mode === 'heart') heartFrame(dt); else if (mode === 'film') filmFrame(dt); else if (mode === 'tour') tourFrame(dt); else menuFrame(dt);
    if (n++ === 1) body.classList.add('live'); };
  FX.onScale = () => { HALL.rescale(Hh); C.flash.material.uniforms.uPx.value = Hh * FX.scale * .5; };
  // The page always opens on the heart, and only the three touches lead on to the film, the tour and the controls.
  toHall(); size(); mark(); let rs = 0; new ResizeObserver(() => { cancelAnimationFrame(rs); rs = requestAnimationFrame(size); }).observe(root); if (document.fonts) document.fonts.ready.then(size);
  HALL.onArc = () => { if (mode === 'heart') SOUND.play('zap', { gain: .22, pan: Math.random() - .5 }); };
  // While the ember glows, the crawler and the gear are drawn once in the dark, so nothing stutters later in the film.
  const warmUp = () => {
    toCrawler(); aim(rig, 0); EDITION.update(0, 0, 0, 0, true, false); C.warp.visible = C.beam.visible = true; COG.st.show = 1; look.fade = 0;
    try { FX.renderer.compile(C.scene, C.cam); FX.draw(C.scene, C.cam, null, 0, COG.over); } catch (e) { console.warn(e); }
    COG.st.show = 0; C.warp.visible = C.beam.visible = false; toHall();
  };
  setTimeout(() => { warmUp(); requestAnimationFrame(frame); }, 60);
})();
