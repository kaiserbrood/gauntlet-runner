// Sound. The film has only the sounds of the machine; when she is finished the march falls in with her first step and goes round without a seam,
// and from then on everything keeps its time by it: her steps, and the plates that click shut. Browsers only allow sound after a first touch or key, so nothing plays before that.
const SOUND = (() => {
  const AC = window.AudioContext || window.webkitAudioContext, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const POS = {"beat":[0.3,2.2],"tick":[2.62,0.16],"push":[2.9,0.458],"digital":[3.4784,2.4],"scan2":[5.9984,2.2],"engine":[8.3184,2.6],"stop":[11.0384,3.4],"step0":[14.5584,1.9],"step1":[16.5784,1.9],"step2":[18.5984,1.9],"step3":[20.6184,1.9],"lift0":[22.6384,1.0],"lift1":[23.7584,1.0],"lift2":[24.8784,1.0],"zap0":[25.9984,1.316],"zap1":[27.4339,1.322],"zap2":[28.8758,1.4],"room0":[30.3958,2.16],"room1":[32.6754,3.211],"room2":[36.0061,3.065],"room3":[39.1914,1.69],"room4":[41.0011,3.04],"room5":[44.1609,4.196],"pulse1":[48.4772,3.4],"pulse2":[51.9972,4.0],"leave":[56.1172,4.2],"small0":[60.4372,0.8],"small1":[61.3572,0.8],"small2":[62.2772,0.8],"small3":[63.1972,0.8],"small4":[64.1172,0.8],"plate0":[65.0372,1.3],"plate1":[66.4572,1.3],"plate2":[67.8772,1.3],"plate3":[69.2972,1.3],"plate4":[70.7172,1.3],"big0":[72.1372,2.2],"big1":[74.4572,2.2],"big2":[76.7772,2.2],"big3":[79.0972,2.2],"pipe0":[81.4172,1.2],"pipe1":[82.7372,1.2],"pipe2":[84.0572,1.2],"wood0":[85.3772,0.7],"wood1":[86.1972,0.7],"wood2":[87.0172,0.7],"wood3":[87.8372,0.7],"gear0":[88.6572,1.4],"gear1":[90.1772,1.4],"glass0":[91.6972,1.8],"cloth0":[93.6172,1.0],"apart":[94.7372,3.0],"latch":[97.8572,1.6]};
  const HALL = 32, BEAT = .681898, INTRO = 8 * BEAT, ROUND = 64 * BEAT, LEAD = .25, GAIN = { free: .94, room: .74 }, buf = {}; let ctx = null, master, bus = {}, on = true, scene = 'hall', part = 'film', filmAt = 0, songAt = 0, bed = null, song = null, hall = null, roomS = null, first = null, inside = false, ref = null; const last = [];
  const now = () => ctx.currentTime, running = () => ctx && ctx.state === 'running', ready = () => running() && on && !document.hidden, lag = () => Math.min(.12, ctx.outputLatency || ctx.baseLatency || 0);
  const ramp = (p, v, d) => { const t = now(); p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + d); };
  // the files are fetched and unpacked right away, so they are ready at the first touch
  const load = async k => { try { const el = document.getElementById('mp3-' + k); let a; if (el) { a = Uint8Array.from(atob(el.textContent.trim()), c => c.charCodeAt(0)).buffer; el.remove(); } else { const r = await fetch(k + '.mp3', { cache: 'no-cache' }); if (!r.ok) throw new Error(k + ' ' + r.status); a = await r.arrayBuffer(); }
      const o = new OC(2, 1, 48000), b = await new Promise((ok, no) => { const p = o.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); });
      // a decoder may add a little silence in front; the marker in the file shows how much
      let skip = 0; if (k !== 'hall') { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .3 | 0); let i = 0; while (i < n && Math.abs(d[i]) < .3) i++; skip = i < n ? i / b.sampleRate - .05004 : 0; } buf[k] = { b, skip };
      if (k === part) startBed(); else if (k === 'march') startSong(); else if (k === 'hall') settle(1.5); } catch (e) { console.warn('Sound not loaded:', e.message); } };
  const source = (b, to, g = 1, pan = 0) => { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = b; v.gain.value = g; s.connect(v); let end = v; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; v.connect(end); } end.connect(to); s.v = v; s.onended = () => end.disconnect(); return s; };
  // ---- one sound from the big file, now or a moment from now
  const play = (k, { gain = 1, rate = 1, pan = 0, at = 0 } = {}) => {
    // the very first touch also has to wake the sound, and on some phones that takes a moment: what it asked for follows right after
    if (on && ctx && ctx.state !== 'running' && !/tick|zap|beat/.test(k)) first = { k, o: { gain, rate, pan }, t: performance.now() };
    if (!ready() || !buf.sfx) return null; if (k === 'zap') k += Math.random() * 3 | 0; const p = POS[k]; if (!p) return null; const s = source(buf.sfx.b, bus.sfx, gain, pan); s.playbackRate.value = rate; s.start(at ? now() + at : 0, p[0] + buf.sfx.skip, p[1]); return s; };
  const drop = (s, d) => { if (s) try { ramp(s.v.gain, 0, d); s.stop(now() + d + .05); } catch (e) { /* not started yet, or finished */ } };
  // ---- the hall of the heart never falls silent
  const settle = d => { if (!running()) return; const to = scene === 'hall' ? 1 : scene === 'film' ? .45 : 0; if (to) { if (!hall && buf.hall) { hall = source(buf.hall.b, bus.amb, 0); hall.loop = true; hall.loopStart = .8; hall.loopEnd = .8 + HALL; hall.start(0, .8); } if (hall) ramp(hall.v.gain, to, d); } else if (hall) { drop(hall, d); hall = null; } };
  // ---- the film (cables, plates, feet) and the protocol: each in one piece, on the same clock as the picture
  const stopBed = (d = .2) => { drop(bed, d); bed = null; };
  const startBed = () => { if (!running() || !buf[part] || !filmAt) return; const late = (performance.now() - filmAt) / 1000 + lag(), f = buf[part], at = f.skip + .25, t = now(); if (at + late > f.b.duration - .3) return; stopBed(.03); const s = source(f.b, bus.film); if (late < .06) s.start(t, at + late); else { s.v.gain.setValueAtTime(0, t); s.v.gain.linearRampToValueAtTime(1, t + .04); s.start(t, at + late); } bed = s; };
  // ---- the march. It starts at a moment that is known beforehand and then goes round; when the sound comes back from somewhere, it falls in at the right place
  const stopSong = (d = .5) => { drop(song, d); song = null; };
  const level = d => { if (ctx) ramp(bus.music.gain, inside ? GAIN.room : GAIN.free, d); };
  const startSong = () => { if (!songAt || !buf.march || !running()) return; stopSong(.03); const f = buf.march, a = f.skip + .25 + LEAD, t = now(), p = (performance.now() - songAt) / 1000 + lag(), w = Math.max(0, -p), s = source(f.b, bus.music); s.loop = true; s.loopStart = a + INTRO; s.loopEnd = a + INTRO + ROUND; s.v.gain.setValueAtTime(0, t + w); s.v.gain.linearRampToValueAtTime(1, t + w + (p < .5 ? .008 : .25)); s.start(t + w, a + (p < INTRO + ROUND ? Math.max(0, p) : INTRO + (p - INTRO) % ROUND)); song = s; ref = { t, p, lag: lag() }; };
  const volume = d => { if (ctx) ramp(master.gain, on && !document.hidden ? .86 : 0, d); };
  const awake = () => { const f = first; first = null; volume(.12); if (f && performance.now() - f.t < 600) play(f.k, f.o); if (!bed) startBed(); settle(2); if (songAt && !song) startSong(); };
  const unlock = () => { if (!AC || !on || document.hidden) return; if (!ctx) { try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; } if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { /* only on some phones */ }
      master = ctx.createGain(); master.gain.value = 0; const safe = ctx.createDynamicsCompressor(); safe.threshold.value = -2; safe.knee.value = 0; safe.ratio.value = 20; safe.attack.value = .002; safe.release.value = .14; master.connect(safe); safe.connect(ctx.destination); for (const k of ['amb', 'sfx', 'film', 'music']) { bus[k] = ctx.createGain(); bus[k].connect(master); } bus.music.gain.value = GAIN.free;
      ctx.onstatechange = () => { if (ctx.state === 'running') awake(); }; if (ctx.state === 'running') awake(); }
    if (ctx.state !== 'running') { const p = ctx.resume(); if (p) p.catch(() => {}); } };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { volume(.25); setTimeout(() => { if (document.hidden) { stopBed(.01); stopSong(.01); ctx.suspend(); } }, 320); } else if (on) { if (ctx.state === 'running') { stopBed(.02); stopSong(.02); awake(); } else ctx.resume().catch(() => {}); } });
  if (AC && OC) (async () => { await Promise.all([load('film'), load('sfx')]); await Promise.all([load('march'), load('hall')]); await load('protocol'); })();
  // the metal, wood and glass of the pieces that fall home; a few at a time, or it becomes noise
  const SETS = { small: 5, plate: 5, big: 4, pipe: 3, wood: 4, gear: 2, glass: 1, cloth: 1 };
  return { unlock, play, buf, get ctx() { return ctx; }, get master() { return master; }, get state() { return { scene, on, bed: !!bed, song: !!song, hall: !!hall, songAt }; },
    /** when the song began, in seconds on the clock of the page, measured by what the speakers do now: the two clocks run apart a little in the long run */
    began() { return song && ref && running() ? performance.now() / 1000 - ref.p - (now() - ref.t) + ref.lag : null; },
    set(v) { on = v; if (v) unlock(); volume(.15); },
    beat(g) { play('beat', { gain: g, rate: .98 + Math.random() * .04 }); },
    /** wait: how many seconds from now the song may begin */
    film(wait) { scene = part = 'film'; filmAt = performance.now(); songAt = filmAt + wait * 1000; unlock(); if (running()) { startBed(); startSong(); settle(2); } },
    skip(wait) { stopBed(.3); filmAt = 0; scene = 'free'; songAt = performance.now() + wait * 1000; startSong(); settle(1); },
    free() { scene = 'free'; filmAt = 0; settle(1.5); },
    /** the last button: the song runs down like a record on a dying motor, and everything after it lies in one piece under the picture. at: where in that piece the picture begins */
    protocol(at) { part = 'protocol'; filmAt = performance.now() - at * 1000; songAt = 0; inside = false; scene = at > 5 ? 'hall' : 'dark'; unlock(); if (!running()) return; const t = now(); drop(roomS, .3); roomS = null; if (song) { const r = song.playbackRate; r.setValueAtTime(1, t); r.exponentialRampToValueAtTime(.10, t + 1.5); ramp(song.v.gain, 0, 1.55); song.stop(t + 1.6); song = null; } startBed(); settle(3); },
    hum() { if (scene === 'dark') { scene = 'hall'; settle(3.5); } },
    away() { play('leave', { gain: .7 }); filmAt = 0; stopBed(.4); scene = 'free'; settle(.6); },
    walk(go) { play(go ? 'engine' : 'stop', { gain: .55 }); },
    heart() { play('leave'); scene = 'hall'; songAt = filmAt = 0; inside = false; if (ctx) { stopBed(.4); stopSong(.9); } settle(2.2); },
    room(i) { drop(roomS, .2); roomS = i ? play('room' + [0, 0, 5, 2, 3, 1, 4][i], { gain: .6 }) : null; inside = i > 0 && i !== 2; if (scene === 'free') level(.8); },
    unlatch(n) { play(n > 12 ? 'apart' : 'latch', { gain: .8 }); },
    click(kind, s, { pan = 0, size = 1 } = {}) { if (!ready()) return; const t = now() + s; while (last.length && last[0] < t - .4) last.shift(); if (last.filter(q => Math.abs(q - t) < .028).length >= 2 || last.filter(q => Math.abs(q - t) < .10).length >= 5) return; last.push(t); const k = kind + (Math.random() * (SETS[kind] || 1) | 0); play(k, { gain: Math.min(1.1, .50 + size * .28), rate: .94 + Math.random() * .12, pan, at: Math.max(0, s - lag()) }); },
    step(rear, side) { play('step' + (Math.random() * 4 | 0), { gain: side > 0 ? .42 : .30, rate: .95 + Math.random() * .1, pan: rear ? .32 : -.38 }); },
    lift(rear, side) { play('lift' + (Math.random() * 3 | 0), { gain: side > 0 ? .26 : .18, rate: .94 + Math.random() * .12, pan: rear ? .32 : -.38 }); } };
})();
