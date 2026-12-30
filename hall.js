// The room around the heart: whatever cables were at hand, hanging and swaying, the dim machine hall behind it, a little dust
// and steam, sparks, and the loading bar as a glass tube fed by one cable.
const HALL = (() => {
  const { T, P2: PRE, S, metal, lin, rng, clamp, lerp, ss } = FX, { V, TAU, turn, band, hoop, gear, windows, merge, at, inst, add, raw, BRASS, BRONZE, STEEL, IRON, dirs, belt, RB } = HEART, NP = dirs.length;
  const R = rng(5), scene = new T.Scene(), back = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60);
  scene.fog = new T.FogExp2(lin('#02060f'), .045); back.fog = new T.FogExp2(lin('#03080f'), .062); back.background = lin('#010308');
  scene.add(HEART.group);
  const warm = new T.PointLight(lin('#ffd9b0'), 4.2, 16, 2); warm.position.set(-3.2, 3.6, 4.6); scene.add(warm);
  const warm2 = new T.PointLight(lin('#cfe2ff'), 3.2, 16, 2); warm2.position.set(4.2, 2.8, 4.2); scene.add(warm2);

  // ---------- cables: every one is a curve worked out on the graphics card, so they can sway and pop loose
  const bar = { x: 2.3, y: -2.3, z: .6 };
  const INK = { black: '#23262d', red: '#e0342c', mustard: '#e8a31f', cream: '#e2d3b0', grey: '#707784', copper: '#c98350', tapeB: '#101216', tapeS: '#c3c9d1', tapeY: '#ffcf33', brass: '#d9a954' };
  // k: which socket (-1 is loose), end: what sits on it, r: thickness, p2 and p3: where it goes, tape: how far along, how wide, which colour
  const CN = [
    { k: 0, end: 'nut', r: .050, col: 'copper', p2: [-2.0, 2.15, .9], p3: [-4.6, 3.3, .2], tape: [1.30, .035, 'brass'], hose: 1 },
    { k: 1, end: 'aux', steel: 1, r: .028, col: 'red', p2: [-3.1, 1.15, .9], p3: [-5.9, -.5, 1.8], tape: [1.55, .13, 'tapeS'] },
    { k: 2, end: 'phone', r: .019, col: 'black', p2: [-.55, 2.35, -.2], p3: [.5, 3.6, -.7], tape: [9, .1, 'tapeB'], coil: 27, amp: .062 },
    { k: 3, end: 'clip', r: .0125, col: 'mustard', p2: [1.75, 2.35, -.6], p3: [6.6, 1.0, -1.7], tape: [9, .1, 'tapeB'], coil: 34, amp: .0145, braid: 1 },
    { k: 3, r: .0125, col: 'cream', p2: [1.75, 2.35, -.6], p3: [6.6, 1.0, -1.7], tape: [9, .1, 'tapeB'], coil: 34, amp: .0145, turn: Math.PI, braid: 1, twin: 1 },
    { k: 4, end: 'aux', r: .027, col: 'black', p2: [3.0, 1.35, 1.4], p3: [5.9, -1.9, 1.8], tape: [.95, .15, 'tapeY'], braid: 1 },
    { k: 5, end: 'mil', r: .036, col: 'black', p2: [3.4, -1.9, .8], p3: [2.4, -2.3, .6], tape: [1.5, .035, 'brass'], feed: 1 },
    { k: -1, end: 'aux', steel: 1, r: .022, col: 'grey', p0: [2.06, .12, 1.0], p1: [2.10, .66, .95], p2: [2.55, 1.5, .6], p3: [2.2, 3.6, .3], tape: [.62, .07, 'tapeY'] }];
  CN.forEach(c => { c.p2 = V(...c.p2); c.p3 = V(...c.p3); if (c.p0) { c.p0 = V(...c.p0); c.p1 = V(...c.p1); } c.ph = R() * 6.28; c.sp = .35 + R() * .5; }); CN[4].ph = CN[3].ph;
  const surge = { value: 0 };
  const RUBBER = metal({ color: '#ffffff', rough: .42, metalness: 0, grime: .12, patina: '#050506', mirror: .8, env: .75, key: 'aux', side: T.DoubleSide, patch: s => {
    s.uniforms.uSurge = surge; s.uniforms.uT = S.uT; s.uniforms.uWave = S.uWave; s.uniforms.uBeat = S.uBeat;
    s.vertexShader = `attribute vec3 p0,p1,p2,p3,aCol,aTc;attribute vec4 aC,aM;varying vec4 vC;varying vec3 vCol,vTan;varying vec2 vK;\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', `float t=position.x,an=position.y,u=1.-t;vec3 ctr=u*u*u*p0+3.*u*u*t*p1+3.*u*t*t*p2+t*t*t*p3;vec3 d1=3.*u*u*(p1-p0)+6.*u*t*(p2-p1)+3.*t*t*(p3-p2);float sp=max(length(d1),1e-4);vec3 tg=d1/sp;
        vec3 rf=normalize(cross(p1-p0,p3-p0)+vec3(1e-4,2e-4,0.));vec3 Nn=normalize(cross(rf,tg)),Bn=cross(tg,Nn);float len=distance(p0,p1)*.8+distance(p1,p2)*.8+distance(p2,p3)*.8,x=t*len;
        float tw=aC.z*t*6.2831+aC.w,amp=aC.y*clamp(t*18.,0.,1.)*clamp((1.-t)*18.,0.,1.);vec3 rad=Nn*cos(tw)+Bn*sin(tw);ctr+=rad*amp;tg=normalize(tg*sp+(Bn*cos(tw)-Nn*sin(tw))*amp*aC.z*6.2831);Nn=normalize(rad-tg*dot(rad,tg));Bn=cross(tg,Nn);
        float tp=1.-smoothstep(aM.y-.012,aM.y+.012,abs(x-aM.x));float hs=step(1.5,aM.z);float wr=aC.x*(1.+tp*mix(.50+.05*sin(x*46.+an*2.),.16,hs))*(1.+hs*(1.-tp)*.13*sin(x*118.));
        vec3 objectNormal=Nn*cos(an)+Bn*sin(an);vC=vec4(x,an,tp,t);vCol=mix(aCol,aTc,step(.5,tp));vK=aM.zw;vTan=normalize(normalMatrix*tg);`)
      .replace('#include <begin_vertex>', 'vec3 transformed=ctr+objectNormal*wr;').replace(' vObj=position;', ' vObj=vec3(vC.x*1.3,cos(an)*.2,sin(an)*.2)+aM.w;').replace('vObj+=instanceMatrix[3].xyz*3.7;', '');
    s.fragmentShader = `varying vec4 vC;varying vec3 vCol,vTan;varying vec2 vK;uniform float uSurge,uT,uWave;\n` + s.fragmentShader
      .replace('#include <metalnessmap_fragment>', `float hs=step(1.5,vK.x),bd=vK.x*(1.-hs);float metalnessFactor=mix(metalness,.92,hs);float br=sin(vC.x*150.+vC.y*3.)*sin(vC.x*150.-vC.y*3.);diffuseColor.rgb*=vCol*(1.+bd*(1.-vC.z)*(br*.9+.5))*(1.-hs*(1.-vC.z)*(.38-.38*sin(vC.x*118.)));roughnessFactor=mix(roughnessFactor,mix(.32,.24,hs),max(vC.z,hs));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal+vTan*(vC.z*(1.-hs)*(sin(vC.x*46.+vC.y*2.)*.16)+bd*(1.-vC.z)*br*.25-hs*(1.-vC.z)*cos(vC.x*118.)*.75));`)
      .replace('vec3 totalEmissiveRadiance = emissive;', `vec3 totalEmissiveRadiance = emissive+vCol*vCol*.055;
        {float w=exp(-P2((vC.x-(uWave-1.)*3.2)*1.6))*step(.95,uWave)*step(uWave,5.)*1.1+uSurge*(.35+.65*pow(.5+.5*sin(vC.x*4.-uT*24.),5.));totalEmissiveRadiance+=vec3(.03,.36,1.6)*w*.55*uPow+vec3(.02,.24,1.1)*exp(-vC.x*3.4)*(.05+uBeat*.35)*uPow;}`);
  } });
  const lay = (list, SEG, RAD) => { const g = new T.InstancedBufferGeometry(), p = [], I = [], n = list.length; for (let i = 0; i <= SEG; i++) for (let j = 0; j <= RAD; j++) { p.push(i / SEG, j / RAD * TAU, 0); if (i < SEG && j < RAD) { const k = i * (RAD + 1) + j; I.push(k, k + RAD + 1, k + 1, k + 1, k + RAD + 1, k + RAD + 2); } }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); const A = {};
    for (const [k, m] of [['p0', 3], ['p1', 3], ['p2', 3], ['p3', 3], ['aCol', 3], ['aTc', 3], ['aC', 4], ['aM', 4]]) { A[k] = new T.InstancedBufferAttribute(new Float32Array(n * m), m); if (k[0] === 'p') A[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, A[k]); }
    list.forEach((c, i) => { const a = lin(INK[c.col]), b = lin(INK[c.tape[2]]); A.aCol.setXYZ(i, a.r, a.g, a.b); A.aTc.setXYZ(i, b.r, b.g, b.b); A.aC.setXYZW(i, c.r, c.amp || 0, c.coil || 0, c.turn || 0); A.aM.setXYZW(i, c.tape[0], c.tape[1], c.hose ? 2 : c.braid ? 1 : 0, c.ph); c.A = A; c.i = i; });
    g.instanceCount = n; const m = new T.Mesh(g, RUBBER); m.frustumCulled = false; scene.add(m); return A; };
  const sets = [lay(CN.filter(c => !c.coil && !c.hose), 96, 9), lay(CN.filter(c => c.coil), 620, 7), lay(CN.filter(c => c.hose), 680, 14)];

  // ---------- what sits on the ends. First the audio plugs: a gold tip, a collar, a grip and a rubber sleeve
  const PL = CN.filter(c => c.end === 'aux'), gold = inst(turn([[.0, -.205], [.012, -.188], [.0175, -.165], [.011, -.150], [.0165, -.138], [.0165, -.100], [.0145, -.098], [.0145, -.088], [.0165, -.086], [.0165, -.055], [.0145, -.053], [.0145, -.043], [.0165, -.041], [.0165, .03]], 16, false), metal({ color: '#f2cf86', rough: .2, grime: .3, env: 1.4 }), PL.length),
    chrome = inst(turn([[.016, .028], [.040, .028], [.043, .034], [.043, .062], [.038, .068], [.02, .068]], 24), metal({ color: '#a8b0ba', rough: .24, grime: .5, env: 1.3 }), PL.length);
  const gripGeo = merge([[turn([[.02, .066], [.044, .066], [.050, .074], [.050, .150], [.046, .158], [.046, .176], [.050, .184], [.049, .236], [.040, .250], [.034, .250], [.034, .268], [.029, .270], [.029, .282], [.033, .284], [.032, .300], [.027, .302], [.027, .314], [.031, .316], [.030, .332], [.024, .340], [.018, .340]], 24), null], ...Array.from({ length: 6 }, (_, i) => [new T.BoxGeometry(.006, .010, .066), at(Math.cos(i / 6 * TAU) * .050, Math.sin(i / 6 * TAU) * .050, .112, 0, 0, i / 6 * TAU)])]);
  const GRIPB = metal({ color: '#17191d', rough: .42, metalness: .1, grime: .4, mirror: .9, env: .9 }), GRIPM = metal({ color: '#8a929d', rough: .3, grime: .8, env: 1.2 }), grips = [inst(gripGeo, GRIPB, PL.length), inst(gripGeo, GRIPM, PL.length)]; scene.add(gold, chrome, ...grips);
  // and then everything that is not an audio plug; each lies along z, from the socket (0) to the cable (.334)
  const COPPER = metal({ color: '#d08a55', rough: .3, grime: .6, patina: '#2a1408', env: 1.4 }), BAKE = metal({ color: '#6a2c17', rough: .26, metalness: .1, grime: .35, patina: '#1c0a05', env: 1.0 }), BOOT = metal({ color: '#a51f1a', rough: .5, metalness: 0, grime: .3, patina: '#1a0504', env: .7 }), OLIVE = metal({ color: '#3b4038', rough: .42, metalness: .8, grime: .7, patina: '#0b0c0a', env: 1.2 });
  const hexa = (r, z, h) => { const g = new T.CylinderGeometry(r, r, h, 6); g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; };
  const knurl = (r, z0, z1, n) => { const p = new T.Shape(Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, q = r * (i % 2 ? 1 : .93); return new T.Vector2(Math.cos(a) * q, Math.sin(a) * q); })), g = new T.ExtrudeGeometry(p, { depth: z1 - z0, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); g.translate(0, 0, z0); return g; };
  const jaw = s => { const p = [[-.03, .010], [-.03, .034], [.05, .058], [.15, .046], [.19, .040], [.31, .078], [.318, .070], [.20, .016], [.12, .012], [.10, .004], [.085, .014], [.07, .003], [.055, .014], [.04, .003], [.025, .014], [.01, .003], [-.008, .014]], g = new T.ExtrudeGeometry(new T.Shape(p.map(q => new T.Vector2(q[0], q[1] * s))), { depth: .058, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); g.translate(0, 0, -.029); g.rotateY(-Math.PI / 2); return g; };
  const ENDS = {
    nut: [[merge([[hexa(.118, .055, .085), null], [turn([[.05, -.02], [.100, -.02], [.104, -.008], [.104, .012], [.05, .012]], 36), null], [turn([[.05, .098], [.096, .098], [.100, .106], [.100, .122], [.086, .130], [.072, .150], [.05, .150]], 36), null]]), BRASS], [merge([[turn([[.04, .14], [.070, .14], [.070, .334], [.04, .334]], 32), null], [turn(band(.066, .080, .028, .004), 32), at(0, 0, .20)], [turn(band(.066, .080, .028, .004), 32), at(0, 0, .29)], [new T.BoxGeometry(.03, .034, .026), at(0, .086, .20)], [new T.BoxGeometry(.03, .034, .026), at(0, .086, .29)]]), BRONZE]],
    phone: [[turn([[.02, .0], [.074, .0], [.086, .010], [.088, .050], [.080, .095], [.060, .140], [.046, .165], [.046, .190], [.052, .197], [.052, .215], [.044, .222], [.040, .30], [.032, .334], [.018, .334]], 36, true), BAKE], [turn(band(.080, .094, .022, .004), 36), BRASS]],
    mil: [[merge([[knurl(.108, .0, .10, 26), null], [turn(band(.05, .100, .018, .004), 32), at(0, 0, .118)]]), STEEL], [merge([[turn([[.03, .12], [.084, .12], [.084, .20], [.074, .212], [.074, .25], [.060, .262], [.060, .285], [.050, .295], [.050, .334], [.03, .334]], 32), null], [new T.BoxGeometry(.022, .05, .07), at(0, .088, .165)]]), OLIVE], [turn(band(.080, .092, .016, .003), 32), BRASS]],
    clip: [[merge([[jaw(1), null], [jaw(-1), null], [new T.CylinderGeometry(.014, .014, .082, 10), at(0, 0, .155, 0, 0, Math.PI / 2)], [new T.TorusGeometry(.024, .007, 6, 16), at(-.036, 0, .155, 0, Math.PI / 2, 0)], [new T.TorusGeometry(.024, .007, 6, 16), at(.036, 0, .155, 0, Math.PI / 2, 0)]]), COPPER], [merge([[turn([[.016, .215], [.040, .215], [.052, .235], [.050, .30], [.030, .334], [.016, .334]], 20), null]]), BOOT]] };
  ENDS.phone[1][0].translate(0, 0, .022); ENDS.mil[2][0].translate(0, 0, .232);
  CN.forEach(c => { if (!ENDS[c.end]) return; c.g = new T.Group(); ENDS[c.end].forEach(([g, m]) => add(c.g, g, m)); scene.add(c.g); });
  // a clothes peg keeps one cable out of the way
  const peg = new T.Group(); scene.add(peg); { const WOOD = metal({ color: '#b58550', rough: .72, metalness: 0, grime: .5, patina: '#2a1a0c', mirror: .7, env: .7 }); add(peg, merge([[new T.BoxGeometry(.034, .36, .062), at(-.026, -.10, 0, 0, 0, .055)], [new T.BoxGeometry(.034, .36, .062), at(.026, -.10, 0, 0, 0, -.055)]]), WOOD); add(peg, merge([[new T.CylinderGeometry(.021, .021, .074, 12), at(0, -.10, 0, Math.PI / 2)], [new T.CylinderGeometry(.008, .008, .12, 6), at(.03, -.045, .036, 0, 0, .35)], [new T.CylinderGeometry(.008, .008, .12, 6), at(-.03, -.045, -.036, 0, 0, -.35)]]), STEEL); }

  const freed = Array(NP).fill(-1), side = dirs.map(d => V().crossVectors(d, V(.2, .3, 1)).normalize());
  const tmp = V(), tmp2 = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), one = V(1, 1, 1), none = V(0, 0, 0), P0 = V(), P1 = V(), P2 = V(), e = V(), jolt = { v: 0 };
  const moveCables = t => {
    CN.forEach(c => { const w = t * .37 + c.ph; e.copy(c.p3); P2.copy(c.p2); P2.x += Math.sin(w) * .10; P2.y += Math.sin(w * 1.31 + 1) * .09; P2.z += Math.cos(w * .9) * .10; const sh = Math.sin(t * 34 + c.ph * 3) * jolt.v;
      if (c.k >= 0) { const d = dirs[c.k], f = freed[c.k]; P0.copy(d).multiplyScalar(1.385); P1.copy(d).multiplyScalar(2.0); P1.y -= .10; P1.addScaledVector(side[c.k], sh * .16); P2.addScaledVector(side[c.k], -sh * .22); P2.y += sh * .14;
        if (c.feed) { e.set(bar.x + .13, bar.y, bar.z); P2.set(bar.x + 4.1 + Math.sin(w) * .05, bar.y + 1.05 + Math.sin(w * 1.3) * .04, bar.z + .1); P1.x += .30; P1.y += .10; } // the only one from below goes round the letters to the loading bar
        if (f >= 0) { const s = f, out = 1 - Math.exp(-s * 4.6), whip = Math.sin(s * 9.5 + c.k) * Math.exp(-s * 1.7) * .5; P0.addScaledVector(d, out * .85).addScaledVector(side[c.k], whip * out); P0.y -= Math.min(2.6, s * s * 1.15); P1.copy(P0).addScaledVector(d, .62).addScaledVector(side[c.k], -whip * .6); P1.y += .30 - Math.min(.9, s * .45); P2.y -= Math.min(.9, s * s * .4); } }
      else if (c.k === -1) { const a = Math.sin(t * .83) * .10 + Math.sin(t * 1.37 + 1) * .05 + sh * .5; P0.copy(c.p0); P0.x += a; P0.z += Math.sin(t * .71 + 2) * .08; P0.y += Math.abs(a) * .12; P1.copy(c.p1); P1.x += a * .55; P2.x += a * .1; }
      else { P0.copy(c.p0); P1.copy(c.p1); P1.y += Math.sin(w) * .06; }
      const A = c.A, i = c.i; A.p0.setXYZ(i, P0.x, P0.y, P0.z); A.p1.setXYZ(i, P1.x, P1.y, P1.z); A.p2.setXYZ(i, P2.x, P2.y, P2.z); A.p3.setXYZ(i, e.x, e.y, e.z);
      if (c.end) { const j = PL.indexOf(c); tmp.copy(P1).sub(P0).normalize(); q.setFromUnitVectors(tmp2.set(0, 0, 1), tmp); tmp2.copy(P0).addScaledVector(tmp, -.334); if (c.g) { c.g.position.copy(tmp2); c.g.quaternion.copy(q); } else { m4.compose(tmp2, q, one); gold.setMatrixAt(j, m4); chrome.setMatrixAt(j, m4); const s = c.steel ? 1 : 0; grips[s].setMatrixAt(j, m4); m4.compose(tmp2, q, none); grips[1 - s].setMatrixAt(j, m4); } }
      if (c.k === 4) { const u = .40, v = 1 - u; tmp.set(0, 0, 0).addScaledVector(P0, v * v * v).addScaledVector(P1, 3 * v * v * u).addScaledVector(P2, 3 * v * u * u).addScaledVector(e, u * u * u); peg.position.copy(tmp); peg.position.y += .045; peg.rotation.set(.1 + Math.sin(w * 1.7) * .06, -.5, .16 + Math.sin(w * 1.2) * .10 + sh * .6); } });
    for (const A of sets) for (const k of ['p0', 'p1', 'p2', 'p3']) A[k].needsUpdate = true; for (const m of [gold, chrome, ...grips]) m.instanceMatrix.needsUpdate = true;
  };

  // ---------- the loading bar: a glass tube of light between two brass caps
  const tube = new T.Group(); scene.add(tube);
  const capGeo = merge([[turn([[.02, -.30], [.07, -.30], [.075, -.24], [.10, -.23], [.10, -.17], [.082, -.16], [.082, -.11], [.145, -.10], [.15, -.085], [.15, .02], [.145, .035], [.125, .04], [.125, .07], [.09, .07]], 40), at(0, 0, 0, 0, -Math.PI / 2, 0)], ...Array.from({ length: 8 }, (_, i) => [new T.CylinderGeometry(.012, .012, .02, 6), at(-.108 + .0, Math.cos(i / 8 * TAU) * .118, Math.sin(i / 8 * TAU) * .118, 0, 0, Math.PI / 2)])]);
  const capL = add(tube, capGeo, BRASS), capR = add(tube, capGeo, BRASS); capL.rotation.y = Math.PI; capL.scale.setScalar(.74); capR.scale.setScalar(.74);
  const cyl = new T.CylinderGeometry(1, 1, 1, 28, 1, true); cyl.rotateZ(-Math.PI / 2);
  const fill = add(tube, cyl, raw({ depthWrite: true, side: T.DoubleSide, uniforms: { uLen: { value: 4 }, uDrain: { value: 0 } }, vertexShader: 'uniform float uLen;varying vec3 vP;varying float f;void main(){vP=vec3((position.x+.5)*uLen,position.yz);vec3 n=normalize(normalMatrix*vec3(0.,position.yz));vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform highp sampler3D tN;uniform float uLen,uPct,uT,uPow,uBeat,uDrain;varying vec3 vP;varying float f;void main(){float x=vP.x,e=uPct*uLen;e*=1.-uDrain;
     float n=texture(tN,vec3(x*.55-uT*.22,vP.y*.16,vP.z*.16+uT*.05)).r,n2=texture(tN,vec3(x*1.3-uT*.5,vP.y*.3,uT*.08)).g;float edge=e+(n2-.5)*.05;float on=smoothstep(edge+.012,edge-.012,x);
     float tick=step(fract(x/uLen*20.+.02),.04);vec3 c=mix(vec3(.004,.012,.03)+vec3(.02,.06,.13)*tick,(vec3(.0,.035,.40)*(.30+n*1.1)+vec3(.001,.075,.42)*pow(f,4.)*(.1+n2*1.3))*(.8+uBeat*.9),on);
     c+=vec3(.6,1.7,3.)*exp(-P2((x-edge)*17.))*(.9+.4*sin(uT*3.))*(1.-uDrain)*step(.0005,e);c+=vec3(.25,1.2,2.6)*uDrain*on*1.5;gl_FragColor=vec4(c*uPow,1.);}` }));
  const shellT = add(tube, cyl, raw({ vertexShader: 'varying vec3 n,m;void main(){n=normalize(normalMatrix*vec3(0.,position.yz));vec4 v=modelViewMatrix*vec4(position,1.);m=v.xyz;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float uPow;varying vec3 n,m;void main(){vec3 N=normalize(n),E=normalize(-m),r=reflect(-E,N);float f=pow(1.-clamp(dot(N,E),0.,1.),3.);float h=smoothstep(.93,.985,dot(r,normalize(vec3(0.,.80,.60))))*.42;gl_FragColor=vec4(vec3(.10,.32,.75)*f*.55*uPow+vec3(.9,.95,1.)*h*.55,1.);}' }), 6);
  const rodGeo = new T.CylinderGeometry(.008, .008, 1, 8); rodGeo.rotateZ(Math.PI / 2); const rods = [0, 1, 2].map(i => { const m = add(tube, rodGeo, BRONZE); const a = [Math.PI * .5, Math.PI * 1.18, Math.PI * 1.82][i]; m.position.set(0, Math.sin(a) * .100, Math.cos(a) * .100); return m; });
  const collars = inst(turn(band(.071, .084, .022, .003), 32), BRONZE, 9); tube.add(collars);
  const setBar = (w, y, z = .6) => { const h = w / 2 - .12; bar.x = h + .06; bar.y = y; bar.z = z; tube.position.set(0, y, z); capL.position.x = -h - .03; capR.position.x = h + .03; const L = h * 2; fill.scale.set(L, .050, .050); fill.material.uniforms.uLen.value = L; shellT.scale.set(L, .068, .068); rods.forEach(r => r.scale.x = L + .1); for (let i = 0; i < 9; i++) { m4.compose(tmp.set(-h + L * (i + 1) / 10, 0, 0), q.setFromAxisAngle(tmp2.set(0, 1, 0), Math.PI / 2), one); collars.setMatrixAt(i, m4); } collars.instanceMatrix.needsUpdate = true; };

  // ---------- the hall behind: wheels, pipes, lamps (drawn separately and softly out of focus)
  const blue = new T.PointLight(0xffffff, 3.2, 22, 1.6); blue.color.setRGB(.14, .5, 1.35); back.add(blue);
  const amber = new T.PointLight(lin('#ff8a3c'), 1.3, 7.5, 2); amber.position.set(-5.6, 2.4, -2.4); back.add(amber); const amber2 = amber.clone(); amber2.position.set(5.8, -1.6, -2.6); back.add(amber2);
  const OLD = metal({ color: '#1d2129', rough: .42, metalness: .7, grime: .8, patina: '#050608', mirror: 1.4, env: .8 }), OLDB = metal({ color: '#6b4123', rough: .4, metalness: .75, grime: .8, patina: '#0a0705', mirror: 1, env: 1.2 });
  const wheels = []; const wheel = (r, teeth, x, y, z, spokes, dir, mat = OLD) => { const m = add(back, gear({ r, teeth, h: .17, hole: r * .16, depth: .42, bevel: .03, seg: 48, holes: windows(spokes, r * .34, r * .80, .13 * Math.sqrt(r)) }), mat); m.position.set(x, y, z); wheels.push({ m, v: dir * 4.6 / r * .035 }); add(back, turn(band(r * .16, r * .24, .62, .04), 48), OLDB).position.set(x, y, z); return m; };
  wheel(4.6, 72, 0, .1, -5.6, 10, 1);
  { const p = (r, a) => [Math.cos(a) * (4.77 + r), .1 + Math.sin(a) * (4.77 + r)]; let [x, y] = p(2.3, 2.75); wheel(2.3, 36, x, y, -5.6, 6, -1).rotation.z = .06; [x, y] = p(1.6, .42); wheel(1.6, 25, x, y, -5.6, 5, -1, OLDB); [x, y] = p(3.0, -.62); wheel(3.0, 47, x, y, -5.6, 8, -1).rotation.z = .03; [x, y] = p(1.9, 3.85); wheel(1.9, 30, x, y, -5.6, 6, -1, OLDB); }
  wheel(3.4, 52, -3.2, 4.4, -8.5, 7, -1); wheel(4.2, 64, 4.6, 4.0, -9.5, 9, 1);
  { const L = []; const pipe = (x, z, r, y0 = -9, y1 = 9) => { L.push([new T.CylinderGeometry(r, r, y1 - y0, 20, 1), at(x, (y0 + y1) / 2, z)]); for (let y = y0 + R() * 1.4; y < y1; y += 1.7 + R() * .8) L.push([new T.CylinderGeometry(r * 1.32, r * 1.32, .16, 20), at(x, y, z)]); };
    pipe(-6.9, -3.6, .34); pipe(-6.1, -4.2, .16); pipe(-7.8, -3.0, .22); pipe(6.7, -3.9, .30); pipe(7.5, -3.2, .19); pipe(5.95, -4.5, .13); pipe(-4.7, -7.2, .4); pipe(4.2, -7.4, .34);
    L.push([new T.TorusGeometry(3.0, .15, 12, 48, Math.PI), at(-4.2, 2.6, -4.4, 0, 0, 0)], [new T.TorusGeometry(2.4, .11, 12, 48, Math.PI), at(4.6, 2.9, -4.5, 0, 0, .2)]); add(back, merge(L), OLDB);
    // a riveted arch frames the wheel
    const arch = gear({ r: 6.5, teeth: 40, h: .001, hole: 5.7, depth: .5, bevel: .05, seg: 96, holes: Array.from({ length: 40 }, (_, i) => ({ x: Math.cos(i / 40 * TAU) * 6.1, y: Math.sin(i / 40 * TAU) * 6.1, r: .1, n: 10 })) }); add(back, arch, OLD).position.set(0, .1, -7.0); }
  const lamps = [[-6.35, 1.9, -2.9], [6.2, .7, -3.1], [3.7, 4.0, -4.7], [-7.2, -2.7, -2.5], [2.2, -3.7, -4.6]];
  const bulbs = inst(new T.SphereGeometry(.085, 12, 8), new T.ShaderMaterial({ uniforms: S, vertexShader: 'varying float k;void main(){k=instanceMatrix[3].x*3.1+instanceMatrix[3].y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT;varying float k;void main(){float f=.75+.25*sin(uT*(1.1+fract(k)*2.)+k);f*=step(.04,fract(sin(floor(uT*9.+k))*431.7));gl_FragColor=vec4(vec3(3.4,1.35,.35)*f,1.);}' }), lamps.length); lamps.forEach((p, i) => bulbs.setMatrixAt(i, at(...p))); back.add(bulbs);
  // the glow behind the wheel, so the spokes stand out
  const veil = add(back, new T.PlaneGeometry(34, 24), new T.ShaderMaterial({ uniforms: S, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: PRE + `uniform highp sampler3D tN;uniform float uT,uPow,uBeat;varying vec2 p;void main(){float r=length(p*vec2(.86,1.));float n=texture(tN,vec3(p*.045+vec2(0.,-uT*.006),uT*.008)).r,m=texture(tN,vec3(p*.10+vec2(uT*.008,0.),uT*.013)).g;float f=smoothstep(.25,.95,n*.7+m*.45);
     vec3 c=vec3(.004,.038,.185)*exp(-r*r*.021)*(.30+f*1.1)*(.8+uBeat*.7)*uPow+vec3(.05,.022,.008)*f*smoothstep(3.,11.,abs(p.x))*.6;gl_FragColor=vec4(c+vec3(.0007,.0014,.003),1.);}` })); veil.position.z = -11;

  // ---------- steam: a few soft puffs that rise and drift, and a wisp of smoke where a plug pops out
  const puff = (n, seedf) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = [], b = []; for (let i = 0; i < n; i++) { const [p, q] = seedf(i); a.push(...p); b.push(...q); } g.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = n; return g; };
  const smokeF = `uniform highp sampler3D tN;uniform float uPow,uBeat;varying vec2 vQ;varying vec4 vA;varying vec3 vL;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=texture(tN,vec3(vQ*.32+vA.xy,vA.z)).r,m=texture(tN,vec3(vQ*.74-vA.yx,vA.z*1.7)).g;float d=smoothstep(.30,.95,n*.75+m*.45+(1.-r)*.32-.2)*(1.-r)*(1.-r);gl_FragColor=vec4(vL*d*vA.w,1.);}`;
  const smoke = new T.Mesh(puff(11, i => { const s = R() < .5 ? -1 : 1; return [[s * (2.6 + R() * 4.6), -4.4 - R() * .8, -2.8 + R() * 3.4, R()], [.032 + R() * .03, 1.2 + R() * 1.5, R() * 6.28, .5 + R() * .5]]; }), raw({ vertexShader: `uniform float uT,uPow,uBeat;attribute vec4 aP,aQ;varying vec2 vQ;varying vec4 vA;varying vec3 vL;void main(){float f=fract(uT*aQ.x+aP.w);vec3 p=aP.xyz+vec3(sin(f*3.+aQ.z)*.7,f*6.2,cos(f*2.+aQ.z)*.4);float s=aQ.y*(.7+f*1.5);vec4 m=modelViewMatrix*vec4(p,1.);float a=aQ.z+f*1.3;vQ=position.xy;m.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;
     float d=length(p);vL=vec3(.05,.24,.75)*uPow*(1.+uBeat*1.4)*4./(d*d+2.)+vec3(.20,.085,.03)*smoothstep(2.5,6.,abs(p.x));vA=vec4(aP.w*7.,aQ.z,f*.8+aP.w,smoothstep(0.,.18,f)*smoothstep(1.,.45,f)*aQ.w*.17);gl_Position=projectionMatrix*m;}`, fragmentShader: smokeF })); smoke.frustumCulled = false; smoke.renderOrder = 8; scene.add(smoke);
  const jetT = { value: Array(NP).fill(-1) };
  const jets = new T.Mesh(puff(NP * 11, i => [[i / 11 | 0, R(), R(), R()], [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1, .5 + R() * .5]]), raw({ uniforms: { uJ: jetT, uD: { value: dirs } }, defines: { NP }, vertexShader: `uniform float uJ[NP];uniform vec3 uD[NP];uniform float uPow;attribute vec4 aP,aQ;varying vec2 vQ;varying vec4 vA;varying vec3 vL;void main(){int k=int(aP.x+.5);float t=0.;vec3 d=vec3(0.);for(int i=0;i<NP;i++)if(i==k){t=uJ[i];d=uD[i];}
     float s=t-aP.y*.34;float f=clamp(s/(.7+aP.z*.8),0.,1.);vec3 v=normalize(d+aQ.xyz*.34);float go=(1.-exp(-s*3.4));vec3 p=d*1.08+v*go*(.45+aP.w*.8)+vec3(0.,s*s*.18,0.);float z=.05+go*.42*aQ.w;vec4 m=modelViewMatrix*vec4(p,1.);vQ=position.xy;m.xy+=position.xy*z;
     vL=vec3(.20,.46,.95)*(1.+3.*exp(-s*5.));vA=vec4(aP.zw*6.,s*.5+aP.y,(t<0.||s<0.)?0.:smoothstep(0.,.05,f)*pow(1.-f,1.5)*.30);gl_Position=projectionMatrix*m;}`, fragmentShader: smokeF })); jets.frustumCulled = false; jets.renderOrder = 9; scene.add(jets);

  // ---------- dust rises from the ground and is drawn into the heart: the osmosis part of its name
  const pts = (n, attrs) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const a = []; for (let i = 0; i < n; i++) a.push(...attrs(i)); g.setAttribute('aS', new T.Float32BufferAttribute(a, 4)); return g; };
  const dot = 'varying vec4 vC;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(vC.rgb*(exp(-r*5.)+.25*(1.-r)*(1.-r))*vC.a,1.);}';
  const px = { value: 700 };
  const motes = new T.Points(pts(270, () => [R(), R(), R(), R()]), raw({ uniforms: { uPx: px }, vertexShader: `uniform highp sampler3D tN;uniform float uT,uPx,uPow,uWave;attribute vec4 aS;varying vec4 vC;void main(){float f=fract(uT*(.018+aS.w*.02)+aS.x);float an=aS.y*6.28318,R0=2.5+aS.z*6.;vec3 a=vec3(cos(an)*R0,-4.4+aS.w*1.4,sin(an)*R0*.8-1.);
      float e=f*f*(3.-2.*f);vec3 n=textureLod(tN,a*.07+uT*.004+f*.25,0.).rgb-.5;float sw=e*(2.2+aS.w*2.2);vec3 b=a;float c=cos(sw),s=sin(sw);b.xz=mat2(c,s,-s,c)*b.xz;b.y+=e*(1.6+aS.y*3.6);vec3 p=mix(b,normalize(b)*.9,pow(e,2.6))+n*2.2*(1.-e);
      float d=length(p);p+=normalize(p)*exp(-P2((d-uWave*1.6)*1.4))*.35;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(uPx*(.010+.018*aS.z*aS.z)/-m.z*3.,1.2,26.);
      vec3 col=mix(vec3(.7,.36,.16),vec3(.20,.75,1.8),smoothstep(4.6,1.9,d));vC=vec4(col*(.25+1.0*smoothstep(3.6,1.,d)),smoothstep(0.,.12,f)*smoothstep(1.,.965,f)*(.35+.65*aS.w)*uPow);gl_Position=projectionMatrix*m;}`, fragmentShader: dot })); motes.frustumCulled = false; motes.renderOrder = 7; scene.add(motes);
  // sparks from a socket that tears loose
  const sparks = new T.Points(pts(NP * 34, i => [i / 34 | 0, R(), R(), R()]), raw({ uniforms: { uPx: px, uJ: jetT, uD: { value: dirs } }, defines: { NP }, vertexShader: `uniform float uJ[NP];uniform vec3 uD[NP];uniform float uPx;attribute vec4 aS;varying vec4 vC;void main(){int k=int(aS.x+.5);float t=-1.;vec3 d=vec3(0.);for(int i=0;i<NP;i++)if(i==k){t=uJ[i];d=uD[i];}float l=.35+aS.y*.75,f=t/l;
      float a=aS.z*6.28318,u=aS.w*2.-1.;vec3 r=vec3(cos(a)*sqrt(1.-u*u),sin(a)*sqrt(1.-u*u),u);vec3 v=(d*1.6+r*1.5)*(1.2+aS.y*2.6);vec3 p=d*1.15+v*(1.-exp(-t*2.2))/2.2-vec3(0.,2.6*t*t,0.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(uPx*.034/-m.z*(1.-f*.6),1.,9.);vC=vec4(mix(vec3(5.,3.2,1.4),vec3(3.,.8,.12),f),(t<0.||f>1.)?0.:1.);gl_Position=projectionMatrix*m;}`, fragmentShader: dot })); sparks.frustumCulled = false; sparks.renderOrder = 9; scene.add(sparks);

  // ---------- lightning that leaps from the ball into the air
  const AS = 18, arcs = [0, 1, 2, 3].map(() => { const g = new T.BufferGeometry(), I = [], u = []; for (let i = 0; i <= AS; i++) { u.push(i / AS, 0, i / AS, 1); if (i < AS) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } g.setAttribute('position', new T.BufferAttribute(new Float32Array((AS + 1) * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(I); const k = { value: 0 }; const m = add(scene, g, raw({ side: T.DoubleSide, uniforms: { uK: k }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uK;varying vec2 u;void main(){float x=u.y*2.-1.;x*=x;gl_FragColor=vec4((vec3(1.6,2.4,3.4)*exp(-x*40.)+vec3(.08,.5,1.7)*exp(-x*5.)*.55)*uK*smoothstep(0.,.06,u.x)*smoothstep(1.,.35,u.x),1.);}' }), 9); m.frustumCulled = false; m.visible = false; return { m, k, life: 0, dur: 1, a: V(), b: V(), next: 0 }; });
  const strike = (a, b, dur = .22) => { const x = arcs.find(x => x.life <= 0); if (!x) return false; x.a.copy(a); x.b.copy(b); x.life = x.dur = dur; x.next = 0; x.m.visible = true; return true; };
  const shape = x => { const p = x.m.geometry.attributes.position, d = V().subVectors(x.b, x.a), L = d.length(), n1 = V().crossVectors(d, V(.3, .8, .5)).normalize(), n2 = V().crossVectors(d, n1).normalize(), ax = Math.random() * 6, C = V(); const E = V(), sd = V(), prev = V().copy(x.a);
    for (let i = 0; i <= AS; i++) { const t = i / AS, env = Math.sin(Math.PI * t), j = env * L * .11; C.copy(x.a).addScaledVector(d, t).addScaledVector(n1, (Math.sin(t * 9 + ax) * .7 + (Math.random() - .5) * 1.5) * j).addScaledVector(n2, (Math.cos(t * 11 + ax) * .7 + (Math.random() - .5) * 1.5) * j); E.copy(cam.position).sub(C).normalize(); sd.copy(C).sub(prev); if (sd.lengthSq() < 1e-8) sd.copy(d); sd.cross(E).normalize().multiplyScalar(.04); p.setXYZ(i * 2, C.x - sd.x, C.y - sd.y, C.z - sd.z); p.setXYZ(i * 2 + 1, C.x + sd.x, C.y + sd.y, C.z + sd.z); prev.copy(C); } p.needsUpdate = true; };
  const randomStrike = dur => { const a = Math.random() * TAU, s = V(Math.cos(a), Math.sin(a), Math.random() * .7 - .1).normalize().multiplyScalar(1.02), b = s.clone().multiplyScalar(1.38 + Math.random() * .45).add(V(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(.5)); return strike(s, b, dur); };

  // ---------- frame
  const view = { yaw: 0, pitch: 0, dist: 9.4, lift: -.62, shake: 0, roll: 0, x: 0 }; let next = 3.5, onArc = null;
  const update = (dt, pct) => {
    HEART.update(dt); const t = HEART.st.t; S.uPct.value = pct; jolt.v *= Math.exp(-dt * 5.5); moveCables(t);
    wheels.forEach(w => w.m.rotation.z += w.v * dt * (1 + (HEART.st.spin - 1) * .35)); blue.intensity = 2.0 * HEART.st.power * (1 + S.uBeat.value * .9);
    for (let i = 0; i < NP; i++) { if (freed[i] >= 0) freed[i] += dt; if (jetT.value[i] >= 0) jetT.value[i] += dt; }
    if ((next -= dt) < 0) { next = 3.5 + Math.random() * 6; if (randomStrike(.14 + Math.random() * .16) && onArc) onArc(); }
    for (const x of arcs) if (x.life > 0) { x.life -= dt; if ((x.next -= dt) < 0) { shape(x); x.next = .034; } x.k.value = Math.max(0, x.life / x.dur) * (.45 + Math.random() * .5); if (x.life <= 0) x.m.visible = false; }
    const s = view.shake, n = (f, p) => Math.sin(t * f + p) * .6 + Math.sin(t * f * 1.83 + p * 2.1) * .4;
    const yaw = view.yaw + Math.sin(t * .11) * .04 + n(33, 1) * s * .010, pitch = view.pitch + Math.sin(t * .083 + 1) * .018 + n(29, 4) * s * .010;
    cam.position.set(view.x + Math.sin(yaw) * Math.cos(pitch) * view.dist, view.lift + Math.sin(pitch) * view.dist, Math.cos(yaw) * Math.cos(pitch) * view.dist); cam.up.set(Math.sin(view.roll + n(23, 7) * s * .006), 1, 0); cam.lookAt(view.x, view.lift, 0); cam.updateMatrixWorld();
  };
  const reset = () => { freed.fill(-1); jetT.value.fill(-1); surge.value = 0; jolt.v = 0; fill.material.uniforms.uDrain.value = 0; belt.align = 0; HEART.charge.value = 0; Object.assign(HEART.st, { power: 1, spin: 1, thread: 1, orbit: 1 }); Object.assign(view, { yaw: 0, pitch: 0, dist: base.dist, lift: base.lift, shake: 0, roll: 0, x: 0 }); };
  const base = { dist: 9.4, lift: -.62 };
  // fit the picture to any window; barW and barY are where the page wants the bar (in pixels)
  const layout = (w, h, barW, barY) => { cam.aspect = w / h; px.value = h * FX.scale; const wide = w / h; // world height that must fit
    const need = wide > 1.2 ? 5.15 : Math.max(5.15, Math.min(8.4, 3.35 / wide)); base.dist = need / 2 / Math.tan(cam.fov * Math.PI / 360); base.lift = wide > 1.2 ? -.66 : -.66 - (need - 5.15) * .15; view.dist = base.dist; view.lift = base.lift; cam.updateProjectionMatrix();
    const z = .6, upp = 2 * Math.tan(cam.fov * Math.PI / 360) * (base.dist - z) / h; setBar(barW * upp, base.lift + (h / 2 - barY) * upp, z); };
  setBar(4.4, -2.3);
  const rescale = h => { px.value = h * FX.scale; };
  return { scene, back, cam, view, base, layout, rescale, update, reset, freed, jetT, surge, jolt, fill, strike, randomStrike, tube, bar, set onArc(f) { onArc = f; }, warm, warm2, motes, release(k) { freed[k] = 0; jetT.value[k] = 0; } };
})();
