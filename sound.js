// Sound. Made for this page: the film has its own score, and every button, room and footstep has a sound of its own.
// Browsers only allow sound after a first click or key, so nothing plays before that.
const SOUND = (() => {
  const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const POS = {"beat":[0.3,2.2],"click":[2.62,0.368],"hover":[3.1075,0.14],"back":[3.3675,0.7],"view":[4.1875,1.0],"ratchet":[5.3075,0.12],"hiss":[5.5475,1.416],"shut":[7.0831,3.0],"unlatch":[10.2031,2.2],"engine":[12.5231,2.6],"stop":[15.2431,3.4],"step0":[18.7631,1.9],"step1":[20.7831,1.9],"step2":[22.8031,1.9],"step3":[24.8231,1.9],"lift0":[26.8431,1.0],"lift1":[27.9631,1.0],"lift2":[29.0831,1.0],"paper":[30.2031,3.2],"digital":[33.5231,2.4],"reset":[36.0431,2.6],"zap0":[38.7631,1.316],"zap1":[40.1986,1.322],"zap2":[41.6406,1.4],"room0":[43.1606,2.16],"room1":[45.4401,3.211],"room2":[48.7709,3.065],"room3":[51.9562,1.69],"room4":[53.7659,3.04],"room5":[56.9257,4.196],"pulse1":[61.2419,3.4],"pulse2":[64.7619,4.0],"openup":[68.8819,3.4],"close":[72.4019,1.5],"gearin":[74.0219,3.0],"panel":[77.1419,3.2],"leave":[80.4619,4.2],"arrive":[84.7819,5.6]};
  const LOOP = { hall: 32, menu: 32 }, BAR = 2.6, ROUND = 16 * BAR, buf = {}, loops = {}; let ctx = null, master, bus = {}, on = true, scene = 'hall', filmAt = 0, film = [], roomS = null, lastHover = 0, march = null, marchAt = -1, marchG = 1, bed = 1, first = null;
  const now = () => ctx.currentTime, ready = () => ctx && ctx.state === 'running' && on && !document.hidden;
  const ramp = (p, v, d) => { const t = now(); p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + d); };
  // the files are fetched and unpacked right away, so they are ready at the first press
  const load = async k => { try { const el = document.getElementById('mp3-' + k); let a; if (el) { a = Uint8Array.from(atob(el.textContent.trim()), c => c.charCodeAt(0)).buffer; el.remove(); } else { const r = await fetch(k + '.mp3'); if (!r.ok) throw new Error(k + ' ' + r.status); a = await r.arrayBuffer(); }
      const o = new OC(2, 1, 48000), b = await new Promise((ok, no) => { const p = o.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); });
      // a decoder may add a little silence in front; the marker in the file shows how much
      let skip = 0; if (!LOOP[k]) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .3 | 0); let i = 0; while (i < n && Math.abs(d[i]) < .3) i++; skip = i < n ? i / b.sampleRate - .05004 : 0; } buf[k] = { b, skip };
      if (k === 'film') { if (scene === 'film') startFilm(); } else if (k === 'march') startMarch(); else settle(1.5); } catch (e) { console.warn('Sound not loaded:', e.message); } };
  const source = (b, to, g = 1, pan = 0) => { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; v.gain.value = g; s.connect(v); let end = v; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; v.connect(end); } end.connect(to); s.v = v; s.onended = () => end.disconnect(); return s; };
  // ---- one sound from the big file
  const play = (k, { gain = 1, rate = 1, pan = 0 } = {}) => {
    // the very first press also has to wake the sound, and on some phones that takes a moment: what it asked for follows right after
    if (on && ctx && ctx.state !== 'running' && !/hover|zap|beat/.test(k)) first = { k, o: { gain, rate, pan }, t: performance.now() };
    if (!ready() || !buf.sfx) return null; if (k === 'hover') { const t = performance.now(); if (t - lastHover < 45) return null; lastHover = t; rate *= .94 + Math.random() * .12; } if (k === 'zap') k += Math.random() * 3 | 0;
    const p = POS[k]; if (!p) return null; const s = source(buf.sfx.b, bus.sfx, gain, pan); s.playbackRate.value = rate; s.start(0, p[0] + buf.sfx.skip, p[1]); return s; };
  // ---- background that never ends
  const loop = (k, g, d) => { let l = loops[k]; if (!ctx) return; if (!l) { if (!g || !buf[k]) return; const s = source(buf[k].b, bus.amb, 0); s.loop = true; s.loopStart = .8; s.loopEnd = .8 + LOOP[k]; s.start(0, .8); l = loops[k] = { s, g: 0 }; } if (l.g === g) return; l.g = g; ramp(l.s.v.gain, g, d); if (!g) { delete loops[k]; try { l.s.stop(now() + d + .1); } catch (e) { /* already stopped */ } } };
  const settle = d => { if (!ctx || ctx.state !== 'running') return; loop('hall', scene === 'hall' ? 1 : 0, d); loop('menu', scene === 'menu' ? bed : 0, d); };
  // ---- the film: the score runs on the same clock as the picture
  const stopFilm = (d = .2) => { film.forEach(s => { try { ramp(s.v.gain, 0, d); s.stop(now() + d + .05); } catch (e) { /* not started yet */ } }); film = []; };
  const startFilm = () => { if (!ctx || ctx.state !== 'running' || scene !== 'film' || !buf.film) return; stopFilm(.03); const lag = Math.min(.12, ctx.outputLatency || ctx.baseLatency || 0), late = (performance.now() - filmAt) / 1000 + lag, f = buf.film, s = source(f.b, bus.film), at = f.skip + .25, t = now();
    if (late < .30) { s.playbackRate.setValueAtTime(1 + late / 2.8, t); s.playbackRate.setValueAtTime(1, t + 2.8); s.start(t, at); } // a hair late: catch up unnoticed before the flash
    else if (at + late < f.b.duration) { s.v.gain.setValueAtTime(0, t); s.v.gain.linearRampToValueAtTime(1, t + .06); s.start(t, at + late); } else return; film.push(s); };
  // ---- the march: its first beat falls on the first step, and after the opening bar it goes round for ever
  const stopMarch = (d = .5) => { if (!march) return; const s = march; march = null; try { ramp(s.v.gain, 0, d); s.stop(now() + d + .05); } catch (e) { /* not started yet */ } };
  const startMarch = () => { if (marchAt < 0 || !buf.march || !ctx || ctx.state !== 'running') return; stopMarch(.03); const f = buf.march, at = f.skip + .25, lag = Math.min(.12, ctx.outputLatency || ctx.baseLatency || 0), t = now(); let p = performance.now() / 1000 - marchAt + lag; if (p > 2 * BAR + ROUND) p = 2 * BAR + (p - 2 * BAR) % ROUND;
    const s = march = source(f.b, bus.film, marchG); s.loop = true; s.loopStart = at + 2 * BAR; s.loopEnd = at + 2 * BAR + ROUND; if (p < .05) s.start(Math.max(t, t - p), at); else { s.v.gain.setValueAtTime(0, t); s.v.gain.linearRampToValueAtTime(marchG, t + .05); s.start(t, at + p); } };
  const volume = d => { if (ctx) ramp(master.gain, on && !document.hidden ? .86 : 0, d); };
  const awake = () => { const f = first; first = null; volume(.12); if (f && performance.now() - f.t < 600) play(f.k, f.o); if (scene === 'film') { if (!film.length) startFilm(); } else settle(2); if (marchAt >= 0 && !march) startMarch(); };
  const unlock = () => { if (!AC || !on || document.hidden) return; if (!ctx) { try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; } if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { /* only on some phones */ }
      master = ctx.createGain(); master.gain.value = 0; const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -2; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = .002; safe.release.value = .14; master.connect(safe); safe.connect(ctx.destination); for (const k of ['amb', 'sfx', 'film']) { bus[k] = ctx.createGain(); bus[k].connect(master); }
      ctx.onstatechange = () => { if (ctx.state === 'running') awake(); }; if (ctx.state === 'running') awake(); }
    if (ctx.state !== 'running') { const p = ctx.resume(); if (p) p.catch(() => {}); } };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { volume(.25); setTimeout(() => { if (document.hidden) { stopFilm(.01); stopMarch(.01); ctx.suspend(); } }, 320); } else if (on) { if (ctx.state === 'running') { stopFilm(.02); stopMarch(.02); awake(); } else ctx.resume().catch(() => {}); } });
  if (AC && OC) (async () => { await load('film'); await Promise.all([load('sfx'), load('hall')]); await Promise.all([load('march'), load('menu')]); })();
  return { unlock, play, buf, get ctx() { return ctx; }, get out() { return master; }, get state() { return { scene, on, film: film.length, march: !!march, loops: Object.keys(loops) }; },
    enable(v, byHand) { on = v; if (v && byHand) unlock(); volume(.15); },
    beat(g) { play('beat', { gain: g, rate: .98 + Math.random() * .04 }); },
    film() { scene = 'film'; filmAt = performance.now(); unlock(); if (ctx && ctx.state === 'running') { startFilm(); const h = loops.hall; if (h) { delete loops.hall; const t = now(), g = h.s.v.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setValueAtTime(g.value, t + 2.4); g.linearRampToValueAtTime(0, t + 4.3); h.s.stop(t + 4.4); } } },
    // the crawler stands: the score rings out while the tour begins
    tour() { scene = 'menu'; marchG = 1; bed = 2.2; settle(4); },
    march(go, at, quiet) { if (go) { marchAt = at; startMarch(); } else { marchAt = -1; if (ctx) stopMarch(quiet ? .25 : .5); if (!quiet) play('stop'); } },
    panel() { play('panel'); bed = 1; settle(4); marchG = .6; if (march && ctx) ramp(march.v.gain, marchG, 4); },
    menu(early) { scene = 'menu'; if (early) { if (ctx) stopFilm(.22); play('arrive'); } settle(early ? 2.5 : 5); },
    leave() { play('leave'); scene = 'hall'; marchAt = -1; if (ctx) { stopFilm(.4); stopMarch(.4); loop('menu', 0, .5); } },
    heart() { scene = 'hall'; settle(2.2); },
    room(i) { if (roomS) { try { ramp(roomS.v.gain, 0, .18); roomS.stop(now() + .22); } catch (e) { /* finished */ } } roomS = play('room' + i, { gain: .9 }); },
    step(rear, side) { play('step' + (Math.random() * 4 | 0), { gain: side > 0 ? .95 : .72, rate: .95 + Math.random() * .1, pan: rear ? .32 : -.38 }); },
    lift(rear, side) { play('lift' + (Math.random() * 3 | 0), { gain: side > 0 ? .8 : .55, rate: .94 + Math.random() * .12, pan: rear ? .32 : -.38 }); } };
})();
