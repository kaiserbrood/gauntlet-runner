// The Gauntlet Crawler as a line drawing in 3D. Metres; x runs nose to tail, y up, +z is port.
// Every loose piece knows where it belongs and when it lands, so the whole machine can put itself together.
const CRAWLER = (() => {
  const { T, P2: PRE, lin, clamp, lerp, ss } = FX, V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
  const scene = new T.Scene(), model = new T.Group(); model.position.x = -8.1; scene.add(model);
  const cam = new T.PerspectiveCamera(16, 1, 1, 200);
  const BEAT = 60 / 112;                       // the score of the build runs at 112 beats a minute
  const HEART_AT = V(8.1, 3.30, 0);

  // ---------- materials
  const G = { uAsm: { value: 99 }, uRes: { value: new T.Vector2(1, 1) }, uNear: { value: 1 }, uWaveR: { value: -9 }, uWaveK: { value: 1 }, uHeart: { value: V(0, 3.3, 0) }, uHeat: { value: new T.Color(.5, 1.5, 3) }, uSun: { value: V(-.5, 1, .7).normalize() }, uGlow: { value: 0 }, uVizTime:{value:0}, uVizAlt:{value:0} };
  const FLY = `uniform float uAsm,uWaveR,uWaveK;uniform vec3 uHeart;attribute vec4 aC,aD;varying float vHeat;
    vec3 turnBy(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
    float flight(){return uAsm>60.?1.:clamp((uAsm-aC.w)/.62+1.,0.,1.);}
    vec3 fly(vec3 p){if(uAsm>60.)return p;float f=flight(),e=f*f*(1.6-.6*f),o=1.-e;bool roll=aD.w>9.;float a=(roll?aD.w-10.:aD.w)*o;vec3 k=roll?vec3(1.,0.,0.):normalize(cross(aD.xyz,vec3(.31,.9,.2))+vec3(.001));
      float s=uAsm-aC.w;float jolt=s>0.?sin(s*46.)*exp(-s*9.)*.035:0.;return aC.xyz+turnBy((p-aC.xyz)*smoothstep(0.,.22,f),k,a)+aD.xyz*o-normalize(aD.xyz+.001)*jolt;}
    vec3 fdir(vec3 n){if(uAsm>60.)return n;float f=flight(),o=1.-f*f*(1.6-.6*f);bool roll=aD.w>9.;float a=(roll?aD.w-10.:aD.w)*o;vec3 k=roll?vec3(1.,0.,0.):normalize(cross(aD.xyz,vec3(.31,.9,.2))+vec3(.001));return turnBy(n,k,a);}
    float heat(vec3 w){float h=0.;if(uAsm<60.){float s=uAsm-aC.w;h=s<0.?.45:exp(-s*2.6)*1.6;}return h+exp(-P2((distance(w,uHeart)-uWaveR)*.95))*uWaveK;}\n`;
  const fillMat = (k, o = {}) => new T.ShaderMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, ...o, uniforms: { ...G, uCol: { value: new T.Color() }, uA: { value: 1 }, uFlat: { value: k === 'glow' ? 1 : 0 } },
    vertexShader: PRE + FLY + 'varying vec3 vN,vW;void main(){vec3 p=fly(position);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*fdir(normal));vHeat=heat(w.xyz);gl_Position=flight()<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}',
    fragmentShader: PRE + 'uniform vec3 uCol,uSun,uHeat;uniform float uA,uFlat,uGlow,uVizTime,uVizAlt;varying vec3 vN,vW;varying float vHeat;void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 v=normalize(cameraPosition-vW);float fres=pow(1.-abs(dot(n,v)),2.3);float nd=max(0.,dot(n,uSun));float sweep=exp(-pow((fract(vW.y*.11-uVizTime*.19)-.5)*15.,2.));float scan=.8+.2*sin(vW.y*68.);vec3 k=mix(vec3(.08,.4,.95),vec3(.06,.9,.64),uVizAlt);vec3 c=uCol*(.46+.65*nd)*scan+k*(fres*.42+sweep*.24);c=mix(c,uCol*(.62+.80*pow(abs(dot(n,v)),1.6))*(1.+uGlow),uFlat);c+=uHeat*min(vHeat,1.6)*.08;gl_FragColor=vec4(c,min(1.,uA+fres*.10+sweep*.12+vHeat*.035));}' });
  const lineMat = (w, a = 1) => new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...G, uCol: { value: new T.Color() }, uA: { value: a }, uW: { value: w } },
    vertexShader: PRE + FLY + `uniform vec2 uRes;uniform float uW,uNear;attribute vec3 iA,iB;void main(){vec3 a=fly(iA),b=fly(iB);vec4 wa=modelMatrix*vec4(a,1.),wb=modelMatrix*vec4(b,1.);vHeat=heat(position.y<.5?wa.xyz:wb.xyz);
      vec4 s=viewMatrix*wa,e=viewMatrix*wb;float n=-uNear*1.02;if(flight()<=0.||(s.z>n&&e.z>n)){gl_Position=vec4(2.,2.,2.,1.);return;}if(s.z>n)s.xyz=mix(s.xyz,e.xyz,(s.z-n)/(s.z-e.z));else if(e.z>n)e.xyz=mix(e.xyz,s.xyz,(e.z-n)/(e.z-s.z));
      vec4 cs=projectionMatrix*s,ce=projectionMatrix*e;float asp=uRes.x/uRes.y;vec2 d=ce.xy/ce.w-cs.xy/cs.w;d.x*=asp;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);float w=uW*(1.+min(vHeat,1.6)*.55)/uRes.y;vec2 o=vec2(-d.y,d.x)*position.x*w+d*(position.y*2.-1.)*w*.35;o.x/=asp;vec4 c=position.y<.5?cs:ce;c.xy+=o*c.w;gl_Position=c;}`,
    fragmentShader: 'uniform vec3 uCol,uHeat;uniform float uA;varying float vHeat;void main(){float h=min(vHeat,1.8);gl_FragColor=vec4(mix(uCol,uHeat,clamp(h,0.,1.))*(1.+h*.35),min(1.,uA+h));}' });
  const M = { solid: fillMat('solid'), shell: fillMat('shell', { transparent: true, depthWrite: false }), glow: fillMat('glow', { polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), inSolid: fillMat('solid'), inShell: fillMat('shell', { transparent: true, depthWrite: false }) };
  const L = { solid: lineMat(1.35), shell: lineMat(1.5, .44), glow: lineMat(1.6), dim: lineMat(1.2, .68), hi: lineMat(3), inSolid: lineMat(1.2), inShell: lineMat(1.1, .3) };

  // ---------- a part collects pieces; "unit" keeps everything drawn inside it together as one flying piece
  const KS = ['solid', 'shell', 'glow'], part = () => ({ f: { solid: [], shell: [], glow: [] }, l: { solid: [], shell: [], glow: [] }, el: [], cur: null, deep: 0 });
  const unit = (p, f, tag) => { if (p.deep++ === 0) { p.cur = { s: [0, 0, 0], n: 0, tag, i: p.el.length }; p.el.push(p.cur); } f(); p.deep--; };
  const mark = (p, x, y, z) => { const c = p.cur; c.s[0] += x; c.s[1] += y; c.s[2] += z; c.n++; };
  const fill = (p, g, k) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position.array, n = q.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { p.f[k].push([a[i], a[i + 1], a[i + 2], n[i], n[i + 1], n[i + 2], p.cur]); mark(p, a[i], a[i + 1], a[i + 2]); } };
  const seg = (p, a, b, k) => { p.l[k].push([a[0], a[1], a[2], b[0], b[1], b[2], p.cur]); mark(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
  const edge = (p, g, k, deg = 20) => { const a = new T.EdgesGeometry(g, deg).attributes.position.array; for (let i = 0; i < a.length; i += 6) seg(p, [a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]], k); };
  const poly = (p, pts, k, close) => unit(p, () => { const n = pts.length; for (let i = 0; i < n - (close ? 0 : 1); i++) seg(p, pts[i], pts[(i + 1) % n], k); });
  const both = (p, g, k, deg) => unit(p, () => { fill(p, g, k); edge(p, g, k, deg); });
  const box = (p, x0, x1, y0, y1, z0, z1, k = 'solid') => { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); both(p, g, k); };
  const tube = (p, a, b, r0, r1 = r0, s = 8, k = 'solid') => { const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r1, r0, d.length(), s); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()))); const c = A.add(B).multiplyScalar(.5); g.translate(c.x, c.y, c.z); both(p, g, k, s > 14 ? 30 : 1); };
  const ball = (p, x, y, z, r, k = 'solid') => { const g = new T.IcosahedronGeometry(r, 0); g.translate(x, y, z); both(p, g, k, 1); };
  // prism: an outline in x,y pushed through z, with an optional bend of the finished points
  const prism = (p, pts, z0, z1, k = 'solid', bend) => { const s = new T.Shape(pts.map(q => new T.Vector2(q[0], q[1]))), g = new T.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); if (bend) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...bend(a.getX(i), a.getY(i), a.getZ(i))); g.computeVertexNormals(); } both(p, g, k); };
  const gearPts = (cx, cy, r, n) => { const o = []; for (let i = 0; i < n; i++) for (const [d, q] of [[-.28, 1], [.28, 1], [.4, .8], [.6, .8]]) { const a = (i + d) * TAU / n; o.push([cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q]); } return o; };
  const gear = (p, cx, cy, r, z, t, n = 10) => unit(p, () => { prism(p, gearPts(cx, cy, r, n), z, z + t); tube(p, [cx, cy, z - .06], [cx, cy, z + t + .06], r * .3, r * .3, 10); }, 'gear');
  const crate = (p, x, y, z, w, h, d) => unit(p, () => { box(p, x, x + w, y, y + h, z, z + d); const m = .07; for (const Z of [z - .004, z + d + .004]) { poly(p, [[x + m, y + m, Z], [x + w - m, y + h - m, Z]], 'solid'); poly(p, [[x + w - m, y + m, Z], [x + m, y + h - m, Z]], 'solid'); poly(p, [[x + m, y + m, Z], [x + w - m, y + m, Z], [x + w - m, y + h - m, Z], [x + m, y + h - m, Z]], 'solid', 1); } const Y = y + h + .004; poly(p, [[x, Y, z], [x + w, Y, z + d]], 'solid'); poly(p, [[x + w, Y, z], [x, Y, z + d]], 'solid'); }, 'crate');
  const barrel = (p, x, y, z, h = .72) => unit(p, () => { tube(p, [x, y, z], [x, y + h / 2, z], .24, .31, 10); tube(p, [x, y + h / 2, z], [x, y + h, z], .31, .24, 10); }, 'crate');
  const ladder = (p, x, z, y0, y1, k = 'solid') => unit(p, () => { for (const d of [-.2, .2]) poly(p, [[x, y0, z + d], [x, y1, z + d]], k); for (let y = y0 + .2; y < y1; y += .27) poly(p, [[x, y, z - .2], [x, y, z + .2]], k); });

  // When and from where each piece arrives. Times are in beats of the score.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = (name, c, e) => {
    const [x, y, z] = c, j = rnd(), sg = z < 0 ? -1 : 1; let t = 6, d = [0, 5, 0], s = (rnd() - .5) * 5;
    if (name === 'hull') { if (e.tag && e.tag[0] === 'ring') { t = 8 + e.tag[1] * .25; d = [-13, 0, 0]; s = 12.6; } else { t = 10.2 + (7 - x) * .09 + (y - 6) * .22; d = [(rnd() - .5) * 3, 5 + rnd() * 3, (rnd() - .5) * 4]; } }
    else if (name === 'low') { t = 7.5 + j * .3; d = y < 1.97 && x > 7 ? [0, -4, 0] : x < 3 ? [-6, -1, 0] : [0, -4.5, 0]; s = 0; }
    else if (name === 'inside') {
      if (e.i < 2) { t = 1.5 + e.i * .5; d = e.i ? [9, 0, 0] : [-9, 0, 0]; s = 0; }
      else if (x > 7 && x < 8.97) { t = 3 + (z < 0 ? j * .5 : z > .6 ? 1.0 + (x - 7.35) / .42 * .333 : .4 + j * .4); d = [(rnd() - .5) * 2, 1 + rnd() * 2, sg * (4 + rnd() * 2)]; }
      else { t = (x < 2.65 ? 5 : x < 6.2 ? 5.5 : x < 7.1 ? 6 : x < 11.86 ? 6.5 : 7) - .1 + j * .45; d = [(x - 7) * .55, 2.5 + rnd() * 3 + (sg > 0 ? 2.5 : 0), sg > 0 ? .5 + rnd() : -2.5 - rnd() * 4]; }
    } else if (name === 'deck') {
      if (e.tag === 'canvas') { t = 12; d = [-1.5, 3.4, 0]; s = .5; }
      else if (e.tag === 'crate') { t = 11 + (x - 8) * .13 + (y > 5 ? .5 : 0); d = [0, 9, 0]; s = (rnd() - .5) * 3; }
      else if (e.tag === 'fin') { t = sg < 0 ? 11.5 : 12; d = [2.5, 1.5, sg * 6]; s = 2.4; }
      else if (y < 4.3) { t = 9 + (x - 7) * .10; d = [0, 6, 0]; s = 0; }
      else { t = 10 + (x - 7) * .16 + j * .2; d = [(rnd() - .5) * 3, 5 + rnd() * 2, sg * 2]; }
    } else if (name === 'ramp') { t = 10.5; d = [5, 0, 0]; s = 0; }
    else { const k = +name[1], own = 12.5 + [0, 1, .5, 1.5][k]; t = own - (name[0] === 'u' ? .5 : name[0] === 's' ? .25 : 0); const sd = k < 2 ? -1 : 1; d = name[0] === 'f' ? [0, 5, sd * 2] : [0, 1.5, sd * 5]; s = name[0] === 'f' ? 0 : 1.2; }
    return [t * BEAT, d, s];
  };
  const objs = {}, landings = [];
  const build = (name, p, parent = model) => {
    const g0 = new T.Group();
    p.el.forEach(e => { const c = e.n ? e.s.map(v => v / e.n) : [0, 0, 0], [t, d, s] = plan(name, c, e); e.c = [...c, t]; e.d = [...d, s]; landings.push({ name, c, t, n: e.n, tag: e.tag }); });
    const own = k => name === 'inside' && k !== 'glow' ? 'in' + k[0].toUpperCase() + k.slice(1) : k;
    for (const k of KS) {
      if (p.f[k].length) { const n = p.f[k].length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 4), D = new Float32Array(n * 4); p.f[k].forEach((v, i) => { P.set([v[0], v[1], v[2]], i * 3); N.set([v[3], v[4], v[5]], i * 3); C.set(v[6].c, i * 4); D.set(v[6].d, i * 4); });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aC', new T.BufferAttribute(C, 4)); g.setAttribute('aD', new T.BufferAttribute(D, 4)); const m = new T.Mesh(g, M[own(k)]); m.frustumCulled = false; m.renderOrder = k === 'shell' ? 2 : 0; g0.add(m); }
      if (p.l[k].length) { const m = lines(p.l[k].map(v => [v, v[6].c, v[6].d]), L[own(k)]); m.renderOrder = k === 'shell' ? 3 : 1; g0.add(m); }
    }
    parent.add(g0); return objs[name] = g0;
  };
  function lines(list, mat) { const n = list.length, A = new Float32Array(n * 3), B = new Float32Array(n * 3), C = new Float32Array(n * 4), D = new Float32Array(n * 4); list.forEach(([v, c, d], i) => { A.set([v[0], v[1], v[2]], i * 3); B.set([v[3], v[4], v[5]], i * 3); C.set(c || [0, 0, 0, -9], i * 4); D.set(d || [0, 1, 0, 0], i * 4); });
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new T.InstancedBufferAttribute(A, 3)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 3)); g.setAttribute('aC', new T.InstancedBufferAttribute(C, 4)); g.setAttribute('aD', new T.InstancedBufferAttribute(D, 4)); g.instanceCount = n; const m = new T.Mesh(g, mat); m.frustumCulled = false; return m; }

  // ---- front hull: dome, cone, cylinder, collar, plus what sits on its roof. Each stretch between two hoops is one ring that slides on from the front.
  { const p = part(), cy = 4.38, prof = [[.1, .02], [.16, .42], [.42, .8], [.85, 1.06], [1.45, 1.18], [2.65, 1.72], [6.15, 1.74], [6.2, 1.86], [7, 1.86]], N = 48;
    const ring = (x, r) => { const o = []; for (let i = 0; i < N; i++) { const a = i / N * TAU; o.push([x, cy + Math.cos(a) * r, Math.sin(a) * r]); } poly(p, o, 'shell', 1); };
    const at = x => { for (let i = 1; i < prof.length; i++) if (x <= prof[i][0] + 1e-6) { const a = prof[i - 1], b = prof[i], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 1.86; };
    const span = [[6.15, 7, [6.15, 6.2, 7]], [4.4, 6.15, [4.4, 6, 6.15]], [2.65, 4.4, [2.65, 2.8, 4.4]], [1.45, 2.65, [1.45, 1.55, 2.55, 2.65]], [.85, 1.45, [.85, 1.45]], [.42, .85, [.42, .85]], [.1, .42, [.1, .16, .42]]];
    span.forEach(([a, b, xs], i) => unit(p, () => { const g = new T.LatheGeometry(xs.map(x => new T.Vector2(at(x), x)), N); g.rotateZ(-Math.PI / 2); g.translate(0, cy, 0); g.computeVertexNormals(); fill(p, g, 'shell');
      xs.forEach(x => { if (x > .12 && x !== 4.4) ring(x, at(x)); }); for (let k = 0; k < 12; k++) { const q = (k + .5) / 12 * TAU; poly(p, xs.map(x => [x, cy + Math.cos(q) * at(x), Math.sin(q) * at(x)]), 'shell'); } }, ['ring', i]));
    unit(p, () => tube(p, [4.1, 6.08, 0], [4.1, 6.2, 0], .5, .42, 16));                      // roof hatch
    unit(p, () => { tube(p, [3.1, 6.08, 0], [3.1, 6.4, 0], .07); tube(p, [2.75, 6.68, 0], [3.3, 6.68, 0], .33, .25, 14); }); // searchlight
    for (const z of [-.55, .55]) { tube(p, [5.3, 6, z], [5.6, 7.05, z * .8], .06); tube(p, [6.7, 6.1, z], [6.3, 7.05, z * .8], .06); tube(p, [3.8, 6.12, z * 1.4], [6.9, 6.12, z * 1.4], .06); }
    unit(p, () => { tube(p, [5.95, 7.05, 0], [5.95, 7.18, 0], .85, .85, 16);                 // lookout
      const o = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; o.push([5.95 + Math.cos(a) * .85, 7.55, Math.sin(a) * .85]); if (i % 2) poly(p, [[o[i][0], 7.18, o[i][2]], o[i]], 'solid'); } poly(p, o, 'solid', 1); });
    unit(p, () => { tube(p, [5.6, 7.18, 0], [5.6, 7.4, 0], .22, .18, 10); tube(p, [5.6, 7.4, 0], [5.6, 7.95, 0], .12, .12, 8); });
    unit(p, () => { tube(p, [6.3, 7.18, 0], [6.3, 7.9, 0], .05); tube(p, [6.3, 7.9, 0], [6.3, 8.34, 0], .02, .02, 5); ball(p, 6.3, 8.36, 0, .05); });
    build('hull', p); }

  // ---- lower hull, stays in place
  { const p = part(); unit(p, () => { box(p, 7, 14.88, 1.98, 3.97, -1.62, 1.62, 'shell');
      for (const x of [8.98, 11.86]) for (const z of [-1.62, 1.62]) poly(p, [[x, 1.98, z], [x, 3.97, z]], 'shell');
      for (const y of [2.5, 3.45]) for (const z of [-1.62, 1.62]) poly(p, [[7, y, z], [14.88, y, z]], 'shell'); });
    for (const z of [-1, 1]) { box(p, 7.1, 8, 1.65, 1.98, z - .3, z + .3); box(p, 8.6, 9.4, 1.72, 1.98, z - .3, z + .3); }
    unit(p, () => { for (const z of [-.6, .6]) tube(p, [2.5, 3.25, z], [.6, 2.6, z], .07); tube(p, [.6, 2.6, -.8], [.6, 2.6, .8], .09); // bumper and lamps
      for (const z of [-.7, .7]) { poly(p, [[.6, 2.5, z], [.6, 2.3, z]], 'solid'); tube(p, [.6, 2.3, z], [.6, 1.75, z], .15, .15, 8); } });
    build('low', p); }

  // ---- inside
  { const p = part(), K = 'shell';
    { const s = [[.55, -.35], [1.2, -.78], [2.65, -1.36], [7, -1.45], [7, 1.45], [2.65, 1.36], [1.2, .78], [.55, .35]], g = new T.ExtrudeGeometry(new T.Shape(s.map(q => new T.Vector2(...q))), { depth: .07, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 3.36, 0); both(p, g, 'solid'); }
    box(p, 7, 14.88, 1.98, 2.05, -1.6, 1.6);
    const wall = (x, y0, y1, w) => unit(p, () => { box(p, x - .05, x + .05, y0, y1, -w, -.38, K); box(p, x - .05, x + .05, y0, y1, .38, w, K); box(p, x - .05, x + .05, y0 + 1.72, y1, -.38, .38, K); });
    wall(2.65, 3.36, 5.5, 1.28); wall(6.2, 3.36, 5.5, 1.28); wall(8.98, 2.05, 3.95, 1.58); wall(11.86, 2.05, 3.95, 1.58);
    // 1 cockpit
    unit(p, () => { prism(p, [[1, 3.36], [1.45, 3.36], [1.45, 3.85], [1.2, 4.12], [.95, 3.98]], -.62, .62); for (const z of [-.4, -.13, .13, .4]) tube(p, [1.31, 4.01, z], [1.34, 4.04, z], .09, .09, 10, 'glow'); });
    for (const z of [-.72, .72]) unit(p, () => { tube(p, [1.55, 3.36, z], [1.72, 4.05, z], .03, .03, 5); ball(p, 1.72, 4.08, z, .07, 'glow'); });
    unit(p, () => { tube(p, [2.02, 3.36, 0], [2.02, 3.72, 0], .08); box(p, 1.78, 2.3, 3.72, 3.86, -.28, .28); prism(p, [[2.2, 3.86], [2.34, 3.86], [2.5, 4.75], [2.36, 4.78]], -.27, .27); for (const z of [-.36, .36]) box(p, 1.85, 2.28, 4.08, 4.14, z - .05, z + .05); });
    // 5 pods, stove, lockers
    for (const s of [-1, 1]) for (const y of [3.4, 4.42]) unit(p, () => { const a = .48, b = 1.32, z0 = s < 0 ? -b : a, z1 = s < 0 ? -a : b;
      box(p, 2.86, 5, y, y + .94, z0, z1, K); box(p, 2.92, 4.94, y + .04, y + .2, z0 + .06, z1 - .06); box(p, 2.98, 3.35, y + .2, y + .32, z0 + .14, z1 - .14);
      prism(p, [[3.55, y + .2], [4.9, y + .2], [4.9, y + .34], [3.6, y + .4]], z0 + .08, z1 - .08);
      const z = s * a - s * .012, o = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * TAU, c = Math.cos(t), q = Math.sin(t); o.push([3.93 + Math.sign(c) * Math.abs(c) ** .45 * .9, y + .5 + Math.sign(q) * Math.abs(q) ** .45 * .34, z]); } poly(p, o, 'solid'); });
    for (const s of [-1, 1]) ladder(p, 5.12, s * .75, 3.36, 5.3);
    unit(p, () => { box(p, 5.4, 5.9, 3.48, 4.02, -1.15, -.62); box(p, 5.5, 5.8, 3.6, 3.84, -.62, -.6, 'glow'); tube(p, [5.65, 4.02, -.9], [5.65, 5.6, -.9], .07); });
    unit(p, () => { box(p, 5.35, 6.1, 3.36, 4.5, .95, 1.35); poly(p, [[5.72, 3.4, .945], [5.72, 4.46, .945]], 'solid'); }); tube(p, [5.45, 3.36, .55], [5.45, 3.72, .55], .14, .17, 10);
    // hall: ladder up, steps down
    ladder(p, 6.6, -1, 3.36, 5.7); box(p, 6.35, 6.9, 3.36, 4.1, .8, 1.35);
    unit(p, () => { for (let i = 0; i < 4; i++) box(p, 7.05 + i * .17, 7.05 + (i + 1) * .17, 2.05, 3.1 - i * .26, -.4, .4); });
    // 3 engine room
    unit(p, () => { tube(p, [8.3, 2.3, -1], [8.3, 3.4, -1], .48, .48, 16); tube(p, [8.3, 3.4, -1], [8.3, 3.62, -1], .48, .2, 16); for (const y of [2.55, 3.15]) tube(p, [8.3, y, -1], [8.3, y + .06, -1], .51, .51, 16);
      for (const [dx, dz] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) poly(p, [[8.3 + dx, 2.05, -1 + dz], [8.3 + dx, 2.3, -1 + dz]], 'solid'); box(p, 8.12, 8.48, 2.7, 2.98, -.53, -.5, 'glow'); });
    unit(p, () => { tube(p, [8.3, 3.6, -1], [8.3, 3.8, -1], .09); tube(p, [8.3, 3.78, -1], [7.3, 3.78, -1], .08); });
    gear(p, 7.5, 2.95, .46, -1.05, .14); gear(p, 7.86, 3.52, .22, -1.02, .12, 8);
    for (let i = 0; i < 3; i++) unit(p, () => { const x = 7.35 + i * .42; tube(p, [x, 2.05, 1.15], [x, 2.15, 1.15], .18, .18, 10); tube(p, [x, 2.15, 1.15], [x, 2.85, 1.15], .14, .14, 10, 'glow'); tube(p, [x, 2.85, 1.15], [x, 2.97, 1.15], .18, .18, 10); poly(p, [[x, 2.97, 1.15], [x, 3.3, 1.15], [8.3, 3.3, 1.15], [8.3, 3.78, 1.15]], 'solid'); });
    // the cables that hold the heart
    for (const [a, b] of [[[8.3, 3.62, -.8], [8.12, 3.52, -.3]], [[8.3, 3.78, 1.1], [8.12, 3.52, .3]], [[7.35, 3.92, 0], [7.86, 3.5, 0]], [[8.85, 3.92, 0], [8.34, 3.5, 0]]]) poly(p, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * .09, a[2] + (b[2] - a[2]) * t]; }), 'solid');
    // 4 storage
    unit(p, () => { for (const y of [2.75, 3.4]) box(p, 9.15, 10.6, y, y + .04, -1.55, -.95); for (const x of [9.15, 10.6]) for (const z of [-1.55, -.95]) poly(p, [[x, 2.05, z], [x, 3.8, z]], 'solid'); });
    for (const [x, y, w, h] of [[9.2, 2.05, .6, .55], [9.95, 2.05, .55, .45], [9.25, 2.79, .45, .4], [9.85, 2.79, .6, .45], [9.3, 3.44, .5, .36], [10.05, 3.44, .42, .32]]) crate(p, x, y, -1.5, w, h, .5);
    barrel(p, 11.05, 2.05, -1.22); barrel(p, 11.5, 2.05, -.98); barrel(p, 11.2, 2.77, -1.15);
    crate(p, 9.15, 2.05, .85, .7, .7, .68); crate(p, 9.95, 2.05, .95, .52, .52, .55); crate(p, 9.25, 2.75, .95, .45, .42, .45);
    // 6 spare room
    for (const z of [-1.54, 1.54]) unit(p, () => { tube(p, [12, 3.4, z], [14.75, 3.4, z], .03, .03, 5); for (let x = 12.2; x < 14.7; x += .4) poly(p, [[x, 3.4, z], [x, 3.24, z * .97], [x, 3.3, z * .93]], 'solid'); });
    unit(p, () => { poly(p, [[13.4, 3.95, 0], [13.4, 3.72, 0]], 'solid'); tube(p, [13.4, 3.42, 0], [13.4, 3.7, 0], .11, .11, 8, 'glow'); });
    build('inside', p); }

  // ---- deck, canvas, fins: lifts off
  { const p = part();
    box(p, 7.1, 14.9, 4.02, 4.2, -2, 2, 'shell'); for (let x = 7.75; x < 14.8; x += .65) poly(p, [[x, 4.205, -2], [x, 4.205, 2]], 'shell');
    unit(p, () => { box(p, 10.75, 11.6, 4.2, 4.26, .55, 1.4); poly(p, [[10.75, 4.27, .55], [11.6, 4.27, 1.4]], 'solid'); poly(p, [[11.6, 4.27, .55], [10.75, 4.27, 1.4]], 'solid'); });
    for (const z of [-1.95, 1.95]) { tube(p, [7, 4.1, z], [15.2, 4.1, z], .12, .12, 8); unit(p, () => { tube(p, [8.7, 4.78, z], [14.4, 4.78, z], .035, .035, 5); for (let x = 8.7; x < 14.5; x += 1.14) poly(p, [[x, 4.2, z], [x, 4.78, z]], 'solid'); }); }
    const px = [9.7, 11.75], py = [7.75, 6.75]; px.forEach((x, i) => { for (const z of [-1.5, 1.5]) unit(p, () => { tube(p, [x, 4.2, z], [x, py[i] + .12, z], .075, .06, 8); ball(p, x, py[i] + .18, z, .1); }); });
    // canvas
    const U = 20, W = 8, at = (i, j) => { const x = 6.75 + (11.75 - 6.75) * i / U, v = j / W * 2 - 1; let a, b, t; if (x < 9.7) { a = 7.1; b = 7.75; t = (x - 6.75) / 2.95; } else { a = 7.75; b = 6.75; t = (x - 9.7) / 2.05; } return [x, a + (b - a) * t - Math.sin(Math.PI * t) * .34 - (1 - v * v) * .22, v * 1.5]; };
    unit(p, () => { const f = []; for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) f.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); fill(p, g, 'shell');
      for (let j = 0; j <= W; j += 2) poly(p, Array.from({ length: U + 1 }, (_, i) => at(i, j)), 'shell'); for (let i = 0; i <= U; i += 2) poly(p, Array.from({ length: W + 1 }, (_, j) => at(i, j)), 'shell'); }, 'canvas');
    for (const z of [-1.5, 1.5]) poly(p, [[11.75, 6.9, z], [13.6, 5.1, z * 1.25]], 'solid');
    for (const [x, y, z, w, h, d] of [[9.55, 4.2, -1.4, 1.05, .95, 1.1], [8.35, 4.2, -1.35, .75, .95, .85], [9.75, 5.15, -1.25, .75, .6, .8], [12, 4.2, -1.3, .95, .8, 1], [13.05, 4.2, -1.1, .7, .42, .7], [9.6, 4.2, .75, .85, .8, .85]]) crate(p, x, y, z, w, h, d);
    unit(p, () => { tube(p, [8.6, 4.2, 1.25], [8.6, 4.55, 1.25], .36, .3, 12); tube(p, [8.6, 4.55, 1.25], [8.6, 4.68, 1.25], .12, .12, 8); }); // winch
    // outside ladder up to the lookout
    unit(p, () => { for (const z of [-.45, .45]) tube(p, [8.2, 4.25, z], [7.15, 6.1, z], .06, .06, 6); for (let i = 1; i < 7; i++) { const t = i / 7; poly(p, [[8.2 - 1.05 * t, 4.25 + 1.85 * t, -.45], [8.2 - 1.05 * t, 4.25 + 1.85 * t, .45]], 'solid'); } });
    // fins
    for (const s of [-1, 1]) unit(p, () => { const bend = (x, y, z) => [x, y, s * (1.95 + (y - 4.6) * .2) + z];
      prism(p, [[13.95, 5.25], [14.8, 8.05], [16.1, 8.3], [15.75, 6.4], [14.9, 5.1]], -.05, .05, 'solid', bend); prism(p, gearPts(15.15, 7.35, .42, 8), -.065, .065, 'solid', bend);
      for (const x of [13.4, 14.3]) tube(p, [x, 4.2, s * 1.95], [14.05, 5.35, s * 2.05], .07); tube(p, [14.05, 5.35, s * 1.85], [14.05, 5.35, s * 2.3], .17, .17, 10);
      poly(p, [[15.2, 4.1, s * 1.95], [15.2, 3.7, s * 1.95]], 'solid'); tube(p, [15.2, 3.7, s * 1.95], [15.2, 3.15, s * 1.95], .13, .05, 8); }, 'fin');
    build('deck', p); }

  // ---- tail ramp, hinged
  const ramp = new T.Group(); ramp.position.set(14.9, 2.02, 0); model.add(ramp);
  { const p = part(); unit(p, () => { box(p, 0, .08, 0, 1.8, -.95, .95); for (let y = .3; y < 1.7; y += .3) poly(p, [[-.005, y, -.8], [-.005, y, .8]], 'solid'); }); build('ramp', p, ramp); }

  // ---- legs: thigh, shin and foot, each turning on its own joint
  const legs = [];
  for (const s of [-1, 1]) for (const rear of [0, 1]) {
    const h = rear ? [11.8, 2.55] : [6.3, 2.35], k = rear ? [12.9, 2.15] : [5.2, 1.75], a = rear ? [13.5, .98] : [5.25, .78], z = v => s * v, n = legs.length;
    const U = new T.Group(), S = new T.Group(), F = new T.Group(), p = part(), c = part(), q = part(), lo = s < 0 ? -3.88 : 3.05, hi = s < 0 ? -3.05 : 3.88;
    const K = [k[0] - h[0], k[1] - h[1]], A = [a[0] - k[0], a[1] - k[1]], R = o => o.map(v => [v[0] - a[0], v[1] - a[1]]);
    unit(p, () => { tube(p, [0, 0, z(1.55)], [0, 0, z(2.15)], rear ? .42 : .72, rear ? .42 : .72, 16); tube(p, [0, 0, z(2.15)], [0, 0, z(2.25)], .3, .3, 12); tube(p, [0, 0, z(2)], [K[0], K[1], z(2.75)], .3, .26, 6); }); build('u' + n, p, U);
    unit(c, () => { tube(c, [0, 0, z(2.5)], [0, 0, z(3)], .33, .33, 12); tube(c, [0, 0, z(2.8)], [A[0], A[1], z(3.4)], .26, .24, 6); }); build('s' + n, c, S);
    const sets = rear ? [[[11, 0], [11.2, .25], [12.7, 1.2], [13.05, 1.15], [13.15, .3], [13, 0]], [[14, .75], [14.45, .85], [15.6, .08], [15.6, 0], [14.4, 0]]] : [[[2.75, 0], [2.95, .25], [4.2, 1.15], [4.75, 1.1], [4.9, .35], [4.7, 0]], [[5.65, .65], [6, .72], [6.95, .08], [6.95, 0], [5.95, 0]]];
    unit(q, () => { tube(q, [0, 0, z(2.98)], [0, 0, z(3.86)], rear ? .62 : .44, rear ? .62 : .44, 16); tube(q, [0, 0, z(3.86)], [0, 0, z(3.9)], .22, .22, 10); for (const o of sets) prism(q, R(o), lo, hi); }); build('f' + n, q, F);
    model.add(U, S, F);
    legs.push({ U, S, F, h, a, z: z(3.4), mid: rear ? -.25 : 0, l1: Math.hypot(...K), l2: Math.hypot(...A), r1: Math.atan2(K[1], K[0]), r2: Math.atan2(A[1], A[0]), side: Math.sign(K[0] * (a[1] - h[1]) - K[1] * (a[0] - h[0])), phase: (rear ? 0 : .25) + (s > 0 ? .5 : 0), land: (12.5 + [0, 1, .5, 1.5][n]) * BEAT });
  }
  // One foot is in the air at a time. A planted foot moves back exactly as fast as the ground.
  const STEP = 1, DUTY = .75, CYCLE = 2.6;
  const stride = u => { if (u < DUTY) return { x: -STEP / 2 + STEP * u / DUTY, y: 0, r: 0 };
    const t = (u - DUTY) / (1 - DUTY), e = t * t * t * (t * (6 * t - 15) + 10); return { x: STEP / 2 - STEP * e, y: .42 * Math.sin(Math.PI * t) ** 1.4, r: .07 * Math.sin(TAU * t) * Math.sin(Math.PI * t) }; };
  const pose = (l, phase, amp, sink) => { const g = stride((phase + l.phase) % 1), ax = l.a[0] + (l.mid + g.x) * amp, ay = l.a[1] + g.y * amp - sink;
    const dx = ax - l.h[0], dy = ay - l.h[1], d = Math.min(l.l1 + l.l2 - .002, Math.hypot(dx, dy)), b = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l.l1 ** 2 + d * d - l.l2 ** 2) / (2 * l.l1 * d))));
    const t1 = b - l.side * c, kx = l.h[0] + Math.cos(t1) * l.l1, ky = l.h[1] + Math.sin(t1) * l.l1;
    l.U.position.set(l.h[0], l.h[1], 0); l.U.rotation.z = t1 - l.r1; l.S.position.set(kx, ky, 0); l.S.rotation.z = Math.atan2(ay - ky, ax - kx) - l.r2; l.F.position.set(ax, ay, 0); l.F.rotation.z = g.r * amp; };

  // ---- ground: a 1.5 m grid that can spread out from the middle and ripple where a foot comes down
  const rip = { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 99, 0)) }; let ripN = 0;
  const ground = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...G, uCol: { value: new T.Color() }, uA: { value: .14 }, uOff: { value: 0 }, uGrow: { value: 99 }, uRip: rip, uFar: { value: 15.75 } },
    vertexShader: 'varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: PRE + `uniform vec3 uCol,uHeat;uniform float uA,uOff,uGrow,uFar,uWaveR,uWaveK;uniform vec4 uRip[4];varying vec2 vP;void main(){vec2 p=vP-vec2(uOff,0.),w=max(fwidth(p),1e-5),g=abs(fract(p/1.5-.5)-.5)*1.5/w;float l=1.-min(min(g.x,g.y),1.);float r=length(vP);float edge=smoothstep(uFar+7.,uFar-3.,r)*smoothstep(uGrow,uGrow-3.,r);float hot=exp(-P2((r-uGrow+1.)*.8))*step(uGrow,60.);
      hot+=exp(-P2((r-uWaveR)*.7))*uWaveK*.8;for(int i=0;i<4;i++){float d=distance(vP,uRip[i].xy),t=uRip[i].z;hot+=exp(-P2((d-t*5.5)*1.5))*exp(-t*2.6)*uRip[i].w;}
      float a=l*(uA+min(hot,1.5)*.55)*edge+min(hot,1.2)*.05*edge;if(a<.002)discard;gl_FragColor=vec4(mix(uCol,uHeat,clamp(hot,0.,1.)),a);}` })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.012; ground.renderOrder = -1; scene.add(ground);
  const ripple = (x, z, k = 1) => { rip.value[ripN++ % 4].set(x, z, 0, k); };

  // ---- dimensions
  const dl = [], D = (...v) => dl.push([v]); D(-8.1, .02, 4.9, 8.1, .02, 4.9); for (const x of [-8.1, 8.1]) D(x, .02, 4.4, x, .02, 5.3); D(-9.4, .02, -3.9, -9.4, .02, 3.9); for (const z of [-3.9, 3.9]) D(-9.8, .02, z, -8.9, .02, z); D(8.9, 0, -3.9, 8.9, 8.4, -3.9); for (const y of [0, 8.4]) D(8.5, y, -3.9, 9.3, y, -3.9);
  const dim = lines(dl, L.dim); dim.renderOrder = 1; scene.add(dim);

  // ---- room highlight
  const hi = new T.Group(), hiFill = new T.MeshBasicMaterial({ transparent: true, opacity: .06, depthWrite: false, side: T.DoubleSide }); hi.visible = false; model.add(hi);
  { const g = new T.BoxGeometry(1, 1, 1), m = new T.Mesh(g, hiFill); m.renderOrder = 4; hi.add(m); const a = new T.EdgesGeometry(g).attributes.position.array, l = []; for (let i = 0; i < a.length; i += 6) l.push([[...a.slice(i, i + 6)]]); const e = lines(l, L.hi); e.renderOrder = 5; hi.add(e); }

  // ---- flashes where pieces lock in, the searchlight beam, puffs from the boiler, and lines rushing by on the way in
  const flash = (() => { const E = landings.filter(e => e.n > 3), n = E.length, g = new T.BufferGeometry(), P = [], A = []; const off = { r: ramp.position }; E.forEach(e => { let [x, y, z] = e.c; if (e.name === 'ramp') { x += 14.9; y += 2.02; } if (/^[usf]\d$/.test(e.name)) { const l = legs[+e.name[1]], b = e.name[0] === 'u' ? l.h : l.a; x += b[0]; y += b[1]; } P.push(x, y, z); A.push(e.t, Math.min(1.7, .35 + e.n * .004)); });
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(A, 2)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { ...G, uPx: { value: 700 } }, vertexShader: 'uniform float uAsm,uPx;attribute vec2 aL;varying float k;void main(){float s=uAsm-aL.x;k=s<0.||s>.5?0.:exp(-s*11.);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=k<=0.?0.:min(uPx*aL.y*(.5+s*2.)*projectionMatrix[1][1]/-m.z,260.);gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}', fragmentShader: 'varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float c=exp(-r*14.)*2.2+exp(-abs(p.y)*26.)*(1.-abs(p.x))*.7+exp(-r*3.)*.10*(1.-r);gl_FragColor=vec4(vec3(.35,1.05,2.4)*c*k,1.);}' })); m.frustumCulled = false; m.renderOrder = 9; model.add(m); return m; })();
  const beam = (() => { const g = new T.CylinderGeometry(2.4, .3, 15, 40, 1, true); g.translate(0, 7.5, 0); g.rotateZ(Math.PI / 2); const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying float f,x;void main(){vec3 n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(n,normalize(-m.xyz)));x=-position.x/15.;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float uK;varying float f,x;void main(){float a=f*f*exp(-x*3.2)*(1.-x);gl_FragColor=vec4(vec3(1.2,1.05,.7)*a*uK,1.);}' })); m.position.set(2.75, 6.68, 0); m.renderOrder = 8; m.visible = false; objs.hull.add(m); return m; })();
  const warp = (() => { const l = [], r = FX.rng(3); for (let i = 0; i < 260; i++) { const a = r() * TAU, q = 1.6 + r() * r() * 11, z = 4 + r() * 90, len = 1.5 + r() * 9; l.push([[Math.cos(a) * q, Math.sin(a) * q, z, Math.cos(a) * q, Math.sin(a) * q, z + len]]); }
    for (let k = 0; k < 15; k++) { const z = 7 + k * 5.6, q = 3.6 + (k % 3) * .5, n = 72; for (let i = 0; i < n; i++) if ((i * 7 + k * 5) % 24 > 3) { const a = i / n * TAU, b = (i + 1) / n * TAU; l.push([[Math.cos(a) * q, Math.sin(a) * q, z, Math.cos(b) * q, Math.sin(b) * q, z]]); if (i % 6 === 0) l.push([[Math.cos(a) * q, Math.sin(a) * q, z, Math.cos(a) * (q + .5), Math.sin(a) * (q + .5), z]]); } }
    const mat = lineMat(1.8); mat.blending = T.AdditiveBlending; mat.depthWrite = false; mat.uniforms.uCol.value.setRGB(.10, .62, 1.9); const m = lines(l, mat); m.visible = false; scene.add(m); return m; })();

  // ---------- colours: the dark start, blueprint blue, and parchment. Moving between them is a slow mix, not a jump.
  const pal = (o) => ({ ...o, bg: lin(o.bg), ink: lin(o.ink), solid: lin(o.solid), shell: lin(o.shell), closed: lin(o.closed), hot: lin(o.hot) });
  const PAL = {
    void: pal({ bg: '#020a18', ink: '#7fd0ff', solid: '#04162e', shell: '#3f9be0', closed: '#06203f', hot: '#ffd98a', sa: .035, la: .5, ga: .10, da: 0, ha: .06 }),
    blue: pal({ bg: '#070d28', ink: '#84e7ff', solid: '#274c80', shell: '#9072ee', closed: '#3b3e88', hot: '#f0b5ff', sa: .15, la: .64, ga: .20, da: .45, ha: .14 }),
    sepia: pal({ bg: '#041e30', ink: '#a4ffe2', solid: '#1f6060', shell: '#2cb5ab', closed: '#1d5562', hot: '#bbffda', sa: .15, la: .70, ga: .18, da: .50, ha: .13 }) };
  const now = { ...PAL.void, bg: PAL.void.bg.clone(), ink: PAL.void.ink.clone(), solid: PAL.void.solid.clone(), shell: PAL.void.shell.clone(), hot: PAL.void.hot.clone() }; let shut = 0, shutTo = 0, reveal = 1; const bg = new T.Color(); scene.background = bg;
  const tint = (p, k) => { for (const c of ['bg', 'ink', 'solid', 'hot']) now[c].lerp(p[c], k); now.shell.lerp(shutTo ? p.closed : p.shell, k); for (const c of ['sa', 'la', 'ga', 'da', 'ha']) now[c] = lerp(now[c], p[c], k);
    shut = lerp(shut, shutTo, k); bg.copy(now.bg); for (const m of [L.solid, L.shell, L.glow, L.dim, L.inSolid, L.inShell]) m.uniforms.uCol.value.copy(now.ink); L.hi.uniforms.uCol.value.copy(now.hot); hiFill.color.copy(now.hot); hiFill.opacity = now.ha; M.solid.uniforms.uCol.value.copy(now.solid); M.shell.uniforms.uCol.value.copy(now.shell); M.glow.uniforms.uCol.value.copy(now.hot); ground.material.uniforms.uCol.value.copy(now.ink); ground.material.uniforms.uA.value = now.ga;
    M.shell.uniforms.uA.value = lerp(now.sa, 1, shut); const s = shut > .97; if (M.shell.depthWrite !== s) { M.shell.depthWrite = s; M.shell.transparent = !s; M.shell.needsUpdate = true; } L.shell.uniforms.uA.value = lerp(now.la, .84, shut); L.solid.uniforms.uA.value = .92;
    { const r = reveal; L.inSolid.uniforms.uA.value = lerp(.34, .92, r); L.inShell.uniforms.uA.value = lerp(.14, now.la, r); M.inSolid.uniforms.uCol.value.copy(now.solid).multiplyScalar(lerp(.52, 1, r)); M.inShell.uniforms.uCol.value.copy(now.shell); M.inShell.uniforms.uA.value = lerp(.35, 1, r) * now.sa; }
    L.dim.uniforms.uA.value = now.da * (dim.userData.k ?? 1); };

  return { kit: { part, unit, tube, both, poly, build }, scene, cam, model, G, M, L, objs, legs, ramp, ground, rip, ripple, dim, hi, flash, beam, warp, landings, pose, PAL, now, tint, BEAT, HEART_AT, CYCLE, STEP, DUTY, set closed(v) { shutTo = v ? 1 : 0; }, get closed() { return shutTo; }, set reveal(v) { reveal = v; }, get reveal() { return reveal; } };
})();
