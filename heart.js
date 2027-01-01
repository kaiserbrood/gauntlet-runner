// The AI in its first stage: a small blue atom in a glass ball, one arcane band around it, and a handful of
// audio cables somebody plugged in by hand. Everything here is geometry and shaders; no pictures are loaded.
const HEART = (() => {
  const { T, P2, S, metal, lin, rng, clamp, lerp, ss, N3, ENV } = FX;
  const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, R = rng(20);
  const Z = V(0, 0, 1);
  const add = (parent, geo, mat, order = 0) => { const m = new T.Mesh(geo, mat); m.renderOrder = order; parent.add(m); return m; };
  const raw = o => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o, vertexShader: P2 + o.vertexShader, fragmentShader: P2 + o.fragmentShader, uniforms: { ...S, ...(o.uniforms || {}) } });

  // ---------- geometry helpers
  // Turn a profile [r, z] around the z axis. Each profile piece keeps its own flat normal, so edges stay crisp.
  const turn = (prof, seg = 96, smooth = false) => {
    const P = [], N = [], U = [], I = []; let k = 0;
    const nrm = prof.slice(1).map((b, i) => { const a = prof[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
    prof.slice(1).forEach((b, i) => { const a = prof[i];
      let na = nrm[i], nb = nrm[i]; if (smooth) { const mix = (p, q) => { const x = p[0] + q[0], y = p[1] + q[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; if (i) na = mix(nrm[i - 1], nrm[i]); if (i < nrm.length - 1) nb = mix(nrm[i], nrm[i + 1]); }
      for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, c = Math.cos(t), s = Math.sin(t); P.push(a[0] * c, a[0] * s, a[1], b[0] * c, b[0] * s, b[1]); N.push(na[0] * c, na[0] * s, na[1], nb[0] * c, nb[0] * s, nb[1]); U.push(j / seg, i / prof.length, j / seg, (i + 1) / prof.length); if (j < seg) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); k += 2; } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  };
  const band = (r0, r1, w, b = .012) => [[r0, -w / 2 + b], [r0 + b, -w / 2], [r1 - b, -w / 2], [r1, -w / 2 + b], [r1, w / 2 - b], [r1 - b, w / 2], [r0 + b, w / 2], [r0, w / 2 - b], [r0, -w / 2 + b]];
  const hoop = (r, t, n = 8, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = -i / n * TAU; return [r + Math.cos(a) * t, z - Math.sin(a) * t]; });
  // A gear cut from a plate: teeth outside, round hole inside, optional windows.
  const gear = ({ r, teeth, h, hole, depth, holes = [], bevel = .01, seg = 128, inner = 0 }) => {
    const pts = []; for (let i = 0; i < teeth; i++) for (const [d, q] of [[-.32, 0], [-.18, 1], [.18, 1], [.32, 0]]) { const a = (i + d) / teeth * TAU; pts.push(new T.Vector2(Math.cos(a) * (r + h * q), Math.sin(a) * (r + h * q))); }
    const s = new T.Shape(pts), circ = (x, y, q, n) => new T.Path(Array.from({ length: n }, (_, i) => new T.Vector2(x + Math.cos(-i / n * TAU) * q, y + Math.sin(-i / n * TAU) * q)));
    if (hole) { if (inner) { const o = []; for (let i = 0; i < inner; i++) for (const [d, q] of [[-.32, 0], [-.18, 1], [.18, 1], [.32, 0]]) { const a = -(i + d) / inner * TAU; o.push(new T.Vector2(Math.cos(a) * (hole - h * q), Math.sin(a) * (hole - h * q))); } s.holes.push(new T.Path(o)); } else s.holes.push(circ(0, 0, hole, seg)); }
    holes.forEach(o => s.holes.push(o.pts ? new T.Path(o.pts.map(p => new T.Vector2(...p))) : circ(o.x, o.y, o.r, o.n || 14)));
    const g = new T.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -depth / 2 + bevel);
    const p = g.attributes.position, n = g.attributes.normal; // round the inner wall
    if (hole && !inner) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), l = Math.hypot(x, y); if (l < hole + bevel * 1.6 && Math.abs(n.getZ(i)) < .35) n.setXYZ(i, -x / l, -y / l, 0); }
    return g;
  };
  // windows between the spokes of a big wheel
  const windows = (n, r0, r1, web) => Array.from({ length: n }, (_, i) => { const a0 = (i + .5) / n * TAU, half = Math.PI / n, pts = [], m = 9, d0 = half - web / r0, d1 = half - web / r1; for (let k = 0; k <= m; k++) { const a = a0 - d1 + 2 * d1 * k / m; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let k = 0; k <= m; k++) { const a = a0 + d0 - 2 * d0 * k / m; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return { pts: pts.reverse() }; });
  const inst = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; return m; };
  const merge = list => { const P = [], N = []; for (const [g, m] of list) { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(s, s, s));

  // ---------- metals
  const BRASS = metal({ color: '#ecb35c', rough: .22, grime: .7, patina: '#241a0c', mirror: .8, env: 1.55 });
  const BRONZE = metal({ color: '#b9713a', rough: .3, grime: .8, patina: '#1a110a', mirror: .8, env: 1.4 });
  const STEEL = metal({ color: '#6d7682', rough: .36, grime: .9, patina: '#0d0f12' });
  const IRON = metal({ color: '#2c3037', rough: .5, grime: .8, patina: '#07080a', mirror: .8 });

  // Three bands lie round the ball like the orbits in the sign of an atom. The first is broad and carries the script.
  const TILT = 66 * Math.PI / 180, orbitOf = deg => { const a = deg * Math.PI / 180; return V(-Math.cos(a) * Math.sin(TILT), -Math.sin(a) * Math.sin(TILT), Math.cos(TILT)); }, PLANES = [orbitOf(-14), orbitOf(106), orbitOf(226)];
  // Where the sockets sit: in the openings between the bands. The last one is empty.
  const dirs = [[-.63, .68, .39], [-.97, .21, -.11], [-.20, .98, -.08], [.65, .75, .12], [.89, .42, -.16], [.23, -.96, .15], [-.35, .55, .75]].map(d => V(...d).normalize()), NP = dirs.length;

  const group = new T.Group();

  // ---------- the ball: glowing gas, drawn on the far half of the sphere so the atom can float in front of it
  const hold = { value: 1 }, eye = { value: V(0, 0, 9) }, touch = { value: new T.Vector4(0, 0, 1, 0) };
  const gas = add(group, new T.SphereGeometry(1, 64, 40), new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...S, uEye: eye },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: P2 + `uniform highp sampler3D tN;uniform vec3 uEye;uniform float uT,uBeat,uWave,uPow;varying vec3 vP;
     float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     vec3 rot(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
     void main(){vec3 v=normalize(vP-uEye);float b=dot(vP,v);vec3 n=normalize(vP-v*2.*b);
      vec3 rd=refract(v,n,.84);float L=-2.*dot(n,rd),dt=L/18.,j=h(gl_FragCoord.xy+floor(fract(uT)*60.)*vec2(5.,11.));vec3 c=vec3(0.);float A=1.;
      for(int i=0;i<18;i++){vec3 p=n+rd*dt*(float(i)+j);float r=length(p);
       vec3 q=rot(p,uT*.09+(1.-r)*1.5);
       vec3 w=texture(tN,q*.33+vec3(0.,-uT*.018,uT*.011)).rgb-.5;
       float a=texture(tN,q*.46+w*.42+vec3(uT*.013,0.,0.)).r,e=texture(tN,q*.95-w*.6+vec3(0.,uT*.03,.4)).g;
       float cl=smoothstep(.44,.8,a*.62+e*.42),vein=pow(1.-abs(e*2.-1.),7.)*smoothstep(1.,.4,r);
       float wv=exp(-P2((r-uWave)*5.));
       float core=.0085/(r*r+.020);
       vec3 em=mix(vec3(.004,.016,.15),vec3(.012,.17,1.05),cl)*(.16+cl*1.25)+vec3(.03,.32,1.5)*vein*.62;
       em+=vec3(.05,.42,1.6)*core*(.85+uBeat*.65);em+=vec3(.05,.44,1.8)*wv*(.25+cl)*.9*step(uWave,1.4);
       em*=smoothstep(1.,.86,r)*.75+.25;
       c+=em*A*dt*uPow*(1.+uBeat*.30);A*=exp(-dt*(.35+cl*1.5));}
      float up=smoothstep(-.35,1.,dot(n,normalize(vec3(-.42,.78,.10))));c*=.78+up*.42;c+=vec3(.06,.34,.95)*up*up*.30*uPow;
      for(int k=0;k<3;k++){float s=float(k);vec3 q=rot(n,uT*(.06+s*.03)*(s>.5&&s<1.5?-1.:1.)+s*2.1);vec3 w=texture(tN,q*.17+vec3(s*.31,uT*.012,0.)).rgb-.5;float g=texture(tN,q*(.15+s*.05)+w*.42+vec3(0.,-uT*.014,s*.4)).r;
       float z=(g-.5)*(5.+s*2.),fw=max(fwidth(z),1e-4),l=abs(fract(z)-.5)/fw;float ln=(1.-smoothstep(.2,1.5,l))+exp(-l*.32)*.16;float pick=smoothstep(.40,.72,texture(tN,q*.33+w*.2+s*.37).g)*smoothstep(.9,.3,fw);c+=vec3(.14,.52,1.25)*ln*pick*(.16+up*.34)*uPow*(1.+uBeat*.9);}
      gl_FragColor=vec4(c+vec3(.001,.003,.014),1.);}` }));

  // ---------- the atom: a soft blue orb with three electrons
  const core = add(group, new T.SphereGeometry(.17, 48, 32), new T.ShaderMaterial({ uniforms: S,
    vertexShader: P2 + `uniform highp sampler3D tN;uniform float uT,uBeat;varying vec3 vN,vM,vO;void main(){vO=position/.17;float n=textureLod(tN,vO*.22+vec3(0.,uT*.05,0.),0.).r-.5;vec3 p=position*(1.+n*(.10+uBeat*.22));vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(p,1.);vM=m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: P2 + `uniform highp sampler3D tN;uniform float uT,uBeat,uPow;varying vec3 vN,vM,vO;void main(){vec3 N=normalize(vN),E=normalize(-vM);float f=clamp(dot(N,E),0.,1.);
     vec3 q=vO*.34;vec3 w=texture(tN,q+vec3(uT*.03,0.,uT*.02)).rgb-.5;float a=texture(tN,q*1.5+w*.9+vec3(0.,-uT*.05,0.)).r,b=texture(tN,q*3.1-w*1.3+uT*.04).g;
     float cl=smoothstep(.34,.72,a*.65+b*.4);vec3 c=mix(vec3(.010,.085,.62),vec3(.10,.72,2.0),cl*(.35+f*.75));c+=vec3(.55,1.35,2.2)*pow(f,5.)*(.55+cl*.5);c+=vec3(.05,.55,1.9)*pow(1.-f,2.4)*.9;
     gl_FragColor=vec4(c*(.72+uBeat*.55)*uPow,1.);}` }));
  const NE = 3, orbits = PLANES.map((n, i) => { const u = V(0, 0, 1).cross(n).normalize(), w = V().crossVectors(n, u), off = i ? 0 : -.235; return { n, u, w, c: n.clone().multiplyScalar(off), r: Math.sqrt(1.075 ** 2 - off * off), v: [1.05, -1.45, 1.75][i], a: i * 2.2 + .6 }; });
  const eA = { value: new T.Vector3() }, eS = { value: new T.Vector3(1, -1, 1) }, eL = { value: 1 };
  { const SEG = 140, p = [], I = []; for (let i = 0; i <= SEG; i++) { p.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); const U = [], W = [], O = []; orbits.forEach((o, i) => { U.push(o.u.x, o.u.y, o.u.z, o.r); W.push(o.w.x, o.w.y, o.w.z, i); O.push(o.c.x, o.c.y, o.c.z); }); g.setAttribute('aO', new T.InstancedBufferAttribute(new Float32Array(O), 3)); g.setAttribute('aU', new T.InstancedBufferAttribute(new Float32Array(U), 4)); g.setAttribute('aW', new T.InstancedBufferAttribute(new Float32Array(W), 4)); g.instanceCount = NE;
    add(group, g, raw({ side: T.DoubleSide, uniforms: { uEye: eye, uA: eA, uS: eS, uL: eL }, vertexShader: `uniform vec3 uEye,uA,uS;attribute vec4 aU,aW;attribute vec3 aO;varying vec2 vU;void main(){float a=position.x*6.28318;vec3 p=aO+(aU.xyz*cos(a)+aW.xyz*sin(a))*aU.w,d=aW.xyz*cos(a)-aU.xyz*sin(a);vec3 s=normalize(cross(d,normalize(uEye-p)));int k=int(aW.w+.5);float ea=k==0?uA.x:(k==1?uA.y:uA.z),dr=k==0?uS.x:(k==1?uS.y:uS.z);vU=vec2(position.y,fract((ea-a)*dr/6.28318));float w=.010+.020*pow(1.-vU.y,6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+s*position.y*w,1.);}`,
      fragmentShader: 'uniform float uPow,uBeat,uL;varying vec2 vU;void main(){float x=vU.x*vU.x,t=pow(1.-vU.y,mix(7.,1.2,clamp(uL-1.,0.,1.)));gl_FragColor=vec4((vec3(.10,.55,1.7)*(.10+t*1.5)+vec3(.9,1.6,2.2)*pow(t,3.)*.9)*exp(-x*3.5)*uPow*(.8+uBeat*.8)*min(uL,1.4),1.);}' }), 3).frustumCulled = false; }
  const electrons = orbits.map(() => add(group, new T.SphereGeometry(.034, 20, 14), raw({ depthWrite: true, blending: T.NoBlending, vertexShader: 'varying float f;void main(){vec3 n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);f=max(dot(n,normalize(-m.xyz)),0.);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float uPow,uBeat;varying float f;void main(){gl_FragColor=vec4(mix(vec3(.08,.6,2.),vec3(1.5,2.3,2.9),f*f)*uPow*(.9+uBeat*.8),1.);}' }), 2));

  // ---------- lightning threads from the orb to the glass
  const threads = (() => {
    const N = 15, SEG = 34, p = [], I = []; for (let i = 0; i <= SEG; i++) { p.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I);
    const a = [], b = []; for (let i = 0; i < N; i++) { const t = i / 3 | 0, y = 1 - 2 * (t + .5) / 5, q = t * 2.399, s = Math.sqrt(1 - y * y); a.push(Math.cos(q) * s, y, Math.sin(q) * s, t * 1.7); b.push(i % 3, .34 + R() * .24, R() * 6.28, .5 + R() * .5); }
    g.setAttribute('aD', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('aK', new T.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = N;
    const m = add(group, g, raw({ side: T.DoubleSide, uniforms: { uTouch: touch, uEye: eye, uAmp: { value: 1 } }, vertexShader: `uniform highp sampler3D tN;uniform float uT,uBeat,uWave;uniform vec4 uTouch;uniform vec3 uEye;attribute vec4 aD,aK;varying float vS,vL,vK;
      vec3 path(float t){float s=aD.w;vec3 d=aD.xyz;float a=uT*.11+s;d=normalize(d+.55*vec3(sin(a*1.3+s),cos(a*1.1+s*2.),sin(a*.9-s)));
       d=normalize(mix(d,uTouch.xyz+.30*vec3(sin(aK.z*3.),cos(aK.z*5.),sin(aK.z*7.)),uTouch.w*step(fract(s*.618),.45)));
       vec3 lo=textureLod(tN,d*.31+vec3(t*.42,s,uT*.16),0.).rgb-.5,hi=textureLod(tN,vec3(t*1.35+uT*.55,s*.37+aK.x*.03,uT*.9),0.).gba-.5;
       float br=smoothstep(aK.y,1.,t)*step(.5,aK.x);vec3 off=lo*1.15*t+hi*.5*t*(1.2-t);off+=br*.62*vec3(sin(aK.z),cos(aK.z*1.7),sin(aK.z*2.3+1.));
       return normalize(d+off)*mix(.17,.985,t);}
      void main(){float t=position.x;vec3 p=path(t),q=path(min(t+.02,1.02));vec3 dir=normalize(q-p),E=normalize(uEye-p),s=normalize(cross(dir,E));
       float w=(.044-.026*t)*(aK.x>.5?.7:1.)*(1.+uBeat*.5);p+=s*position.y*w;vS=position.y;vL=t;
       vK=aK.w*(.55+.45*sin(uT*(3.+aK.w*5.)+aK.z*9.))*(aK.x>.5?smoothstep(aK.y-.05,aK.y+.1,t)*.75:1.)*(1.+2.6*exp(-P2((length(p)-uWave)*4.5)));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float uPow,uBeat,uAmp;varying float vS,vL,vK;void main(){float x=vS*vS;float c=exp(-x*42.),g=exp(-x*5.)-.0067;vec3 k=vec3(.45,1.1,2.0)*c*1.25+vec3(.02,.22,1.2)*g*.45;gl_FragColor=vec4(k*vK*uPow*uAmp*(.62+uBeat*.8)*smoothstep(0.,.08,vL)*(1.-.35*vL),1.);}` }), 3);
    m.frustumCulled = false; return m;
  })();

  // ---------- the glass: rim light, a soft reflection, and a thin circle around every jack
  const glass = add(group, new T.SphereGeometry(1.004, 96, 64), raw({ uniforms: { uEye: eye, uSock: { value: dirs }, uTouch: touch, uHold: hold }, defines: { NP },
    vertexShader: 'varying vec3 vP,vN,vM;void main(){vP=normalize(position);vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vM=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 uSock[NP];uniform vec4 uTouch;uniform float uT,uBeat,uPow,uHold;varying vec3 vP,vN,vM;
     float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.6,abs(d));}
     void main(){vec3 N=normalize(vN),E=normalize(-vM),r=reflect(-E,N);float nv=clamp(dot(N,E),0.,1.),f=pow(1.-nv,3.4);
      vec3 c=vec3(.015,.24,1.15)*f*1.2*uPow+vec3(.2,.7,1.5)*pow(1.-nv,9.)*.8*uPow;
      float w2=smoothstep(.05,.0,abs(dot(r,normalize(vec3(.9,.05,-.42)))))*smoothstep(.55,.8,dot(r,normalize(vec3(.4,.1,.9))))*.14;
      c+=vec3(.6,.9,1.4)*w2*.6;
      float g=0.;for(int i=0;i<NP;i++){float a=acos(clamp(dot(vP,uSock[i]),-1.,1.));g+=ln(a-.20,.0016)*.8;}g*=uHold;
      c+=vec3(.05,.42,1.45)*min(g,1.2)*(.10+f*.9+uBeat*.9)*uPow*.8;
      c+=vec3(.5,1.2,2.)*exp(-P2(acos(clamp(dot(vP,uTouch.xyz),-1.,1.))*9.))*uTouch.w*.55;
      gl_FragColor=vec4(c,1.);}` }), 5);

  // ---------- the jacks: a washer, a hex nut and a dark hole, with a little light leaking out
  const socks = new T.Group(); group.add(socks); let nut, glow; const q0 = new T.Quaternion(), jackAt = dirs.map(d => new T.Matrix4().compose(d.clone().multiplyScalar(1.0), q0.setFromUnitVectors(Z, d).clone(), V(1, 1, 1)));
  {
    const hex = new T.CylinderGeometry(.078, .082, .042, 6); hex.rotateX(Math.PI / 2); hex.translate(0, 0, .034);
    nut = inst(merge([[turn([[.045, .0], [.112, -.004], [.115, .008], [.108, .016], [.045, .016]], 32), null], [hex, null], [turn([[.024, .05], [.050, .05], [.050, .078], [.024, .078], [.024, .0]], 24), null]]), BRASS, NP); glow = inst(turn([[.052, .057], [.056, .057], [.056, .061], [.052, .061], [.052, .057]], 28), raw({ depthWrite: true, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uPow,uBeat;void main(){gl_FragColor=vec4(vec3(.12,.7,2.0)*uPow*(.5+uBeat*2.2),1.);}' }), NP);
    jackAt.forEach((m, i) => { nut.setMatrixAt(i, m); glow.setMatrixAt(i, m); }); socks.add(nut); socks.add(glow);
  }
  // when the heart is set free, they are shot away one by one
  const shot = Array(NP).fill(-1), sm = new T.Matrix4(), sq = new T.Quaternion(), sv = V(), sz = V(), sa = V(), shoot = k => { shot[k] = 0; }, seat = () => { shot.fill(-1); jackAt.forEach((m, i) => { nut.setMatrixAt(i, m); glow.setMatrixAt(i, m); }); nut.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; },
    fling = dt => { let any = false; for (let i = 0; i < NP; i++) { if (shot[i] < 0) continue; any = true; const s = shot[i] += dt, d = dirs[i]; sv.copy(d).multiplyScalar(1 + (1 - Math.exp(-s * 1.5)) * 6.2); sv.y -= s * s * 1.5; sq.setFromAxisAngle(sa.set(d.y, -d.x, .5).normalize(), s * (8 + i * 1.3)); q0.setFromUnitVectors(Z, d).premultiply(sq); sm.compose(sv, q0, sz.setScalar(s > 1.6 ? 0 : 1)); nut.setMatrixAt(i, sm); glow.setMatrixAt(i, sm); } if (any) nut.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; };

  // ---------- the script
  // The script on the band. Every letter is a small atom: one curling pen stroke, with a nucleus and electrons for dots.
  // Strokes are drawn with a broad pen held at a slant and then hollowed out, so each one reads as a glowing outline.
  const RUNE = (() => {
    const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, D = Math.PI / 180;
    const arc = (x, y, rx, ry, a, b, n = 14, turn = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * D, p = C(t) * rx, q = S(t) * ry; return [x + p * C(turn * D) - q * S(turn * D), y + p * S(turn * D) + q * C(turn * D)]; });
    const curl = (x, y, r0, r1, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, t = (a + (b - a) * u) * D, r = r0 + (r1 - r0) * u; return [x + C(t) * r, y + S(t) * r]; });
    const G = { // strokes, then dots [x, y, r]; the box is 160 by 160
      A: [[[...arc(76, 80, 48, 50, -42, -318, 22)]], [[82, 80, 11], [120, 66, 6.5], [122, 94, 6.5]]],
      U: [[[[20, 46], [18, 82], [34, 110], [58, 108], [72, 82], [76, 56], [83, 86], [98, 110], [122, 106], [138, 78], [132, 46], [110, 32]]], [[76, 28, 7.5]]],
      G: [[[...curl(74, 94, 6, 43, 540, 0, 36), [118, 64], [106, 34], [78, 22], [56, 32]]], [[34, 54, 7.5]]],
      M: [[Array.from({ length: 73 }, (_, i) => { const t = (i / 72 + .04) * TAU; return [80 + 17 * (S(t) + 2 * S(2 * t)), 82 - 17 * (C(t) - 2 * C(2 * t))]; })], [[80, 82, 9]]],
      E: [[[[70, 24], [58, 60], [54, 100], [60, 136]], [[110, 24], [98, 60], [94, 100], [100, 136]]], [[28, 58, 8], [134, 104, 8]]],
      N: [[[...curl(68, 58, 5, 32, 230, 720, 32), [99, 92], [90, 124], [62, 144], [34, 132]]], [[126, 52, 8]]],
      T: [[[...arc(80, 80, 62, 27, 24, 384, 34, -38)]], [[80, 80, 13], [131, 38, 9]]],
      D: [[[...arc(80, 80, 52, 56, -66, 66, 14)], [...arc(80, 80, 52, 56, 114, 246, 14)]], [[80, 80, 14]]],
      R: [[[...curl(40, 92, 4, 24, -170, 270, 24), [62, 76], [80, 100], [98, 76], ...curl(120, 92, 24, 4, 270, 710, 24)]], [[80, 52, 8.5]]],
      I: [[[[104, 58], [120, 40], [104, 20], [74, 22], [58, 46], [72, 72], [94, 92], [104, 118], [86, 142], [54, 140], [42, 120], [58, 104]]], [[40, 66, 8], [122, 88, 8]]],
      ' ': [[[...arc(80, 80, 21, 21, 0, 360, 24)]], [[80, 80, 6]]]
    };
    // a smooth line through the points, cut into equal steps so the pen moves evenly
    const smooth = p => { const n = p.length, at = i => p[Math.max(0, Math.min(n - 1, i))], q = [], o = []; for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < 40; j++) { const t = j / 40, u = t * t, v = u * t, f = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * v); q.push([f(0), f(1)]); } } q.push(p[n - 1]);
      let l = 0; q.forEach((c, i) => { if (i) l += Math.hypot(c[0] - q[i - 1][0], c[1] - q[i - 1][1]); if (!i || l >= .55) { o.push(c); l = 0; } }); return o; };
    const pen = (x, q, w, h, tilt) => q.forEach(([a, b], i) => { const e = Math.min(1, i / 34, (q.length - 1 - i) / 34), k = .26 + .74 * Math.sqrt(e); x.beginPath(); x.ellipse(a, b, Math.max(.1, w * k), Math.max(.1, h * k), tilt, 0, 7); x.fill(); });
    // draws one letter with its middle at X, Y; size is the height of its box in pixels
    const draw = (x, ch, X, Y, size, ink = '#fff') => { const g = G[ch]; if (!g) return; const k = size / 160, c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * 1.2); const y = c.getContext('2d'), sep = ch === ' '; y.translate(c.width / 2 - 80 * k, c.height / 2 - 80 * k); y.scale(k, k);
      y.fillStyle = ink; const L = g[0].map(smooth); L.forEach(q => pen(y, q, sep ? 4 : 11.5, sep ? 3 : 4.6, -.75));
      if (!sep) { y.globalCompositeOperation = 'destination-out'; L.forEach(q => pen(y, q, 7.2, 1.2, -.75)); y.globalCompositeOperation = 'destination-over'; y.globalAlpha = .016; L.forEach(q => pen(y, q, 9, 3, -.75)); y.globalAlpha = 1; y.globalCompositeOperation = 'source-over'; }
      for (const [a, b, r] of g[1]) { y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); } x.drawImage(c, X - c.width / 2, Y - c.height / 2); };
    return { draw, G };
  })();

  // ---------- the bands: flat straps that follow the ball
  const TEXT = 'AUGMENTED TERRAIN ', RB = 1.045, BW = .46;
  const runeTex = (() => { const c = document.createElement('canvas'), W = 4096, H = 256, n = TEXT.length, w = W / n; c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) RUNE.draw(x, TEXT[i], (i + .5) * w, H / 2, 256, `rgb(255,${Math.round(i / n * 255)},0)`);
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; })();
  const cap = (R, w, k = 1, m = 12) => Array.from({ length: m + 1 }, (_, i) => { const z = k * (i / m - .5) * w; return [Math.sqrt(R * R - z * z), z]; }); // the cross-section of a strap, curved like the ball
  const strap = (R0, R1, w, b = .009) => { const o = cap(R1, w - 2 * b), i = cap(R0, w, -1, 6), e = o[o.length - 1], f = o[0]; return merge([[turn(o, 200, true), null], [turn([e, [e[0] - b, w / 2], i[0]], 200), null], [turn([i[i.length - 1], [f[0] - b, -w / 2], f], 200), null], [turn(i, 120, true), null]]); };
  // a thin skin over a strap, with u along the band and v across it
  const skin = (R, w, seg = 200, m = 10) => { const P = [], U = [], I = []; for (let i = 0; i <= seg; i++) for (let j = 0; j <= m; j++) { const t = i / seg * TAU, z = (j / m - .5) * w, r = Math.sqrt(R * R - z * z); P.push(Math.cos(t) * r, Math.sin(t) * r, z); U.push(i / seg, j / m); if (i < seg && j < m) { const k = i * (m + 1) + j; I.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
  const gone = { value: 0 }, BURN = 'float bn=clamp((texture(tN,vObj*.62).r*.55+texture(tN,vObj*1.9+.4).g*.45-.30)/.40,0.,1.);if(uGone>.001&&bn<uGone*1.02)discard;float be=uGone>.001?sst(uGone+.18,uGone,bn):0.;'; // 0: whole, 1: nothing left
  const ENAMEL = metal({ color: '#0a1a4a', rough: .37, metalness: .4, grime: .16, patina: '#050b1e', mirror: .5, env: 1.5, cap: 1.5, key: 'burn', patch: s => { s.uniforms.uGone = gone; s.fragmentShader = 'uniform float uGone;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', BURN).replace('k.b>0.?min(k.b,uCap):0.);}', 'k.b>0.?min(k.b,uCap):0.);gl_FragColor.rgb+=vec3(.35,1.5,3.6)*be;}'); } });
  const belt = { g: new T.Group(), n: PLANES[0].clone(), now: V(0, 1, 0), spin: .4, rate: .085, align: 0, loose: 0 }, cage = new T.Group(); group.add(belt.g, cage);
  add(belt.g, strap(1.010, RB, BW), ENAMEL);
  const charge = { value: 0 }, pulse = { value: 9 }, from = { value: 0 };
  const runeMat = raw({ blending: T.NormalBlending, side: T.DoubleSide, uniforms: { t: { value: runeTex }, uLit: { value: 0 }, uCharge: charge, uRun: pulse, uFrom: from, uGone: gone }, vertexShader: 'varying vec3 vObj;varying vec2 vU;varying float vF;void main(){vObj=position;vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vF=dot(normalize(normalMatrix*position),normalize(-m.xyz));gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform highp sampler3D tN;uniform float uGone;varying vec3 vObj;uniform sampler2D t;uniform float uPow,uBeat,uT,uPct,uLit,uCharge,uRun,uFrom;varying vec2 vU;varying float vF;void main(){${BURN}float side=smoothstep(.06,.34,abs(vF));vec2 q=vec2(vU.x,clamp((vU.y-.5)*1.10+.5,0.,1.));vec2 a=texture2D(t,q).rg;float m=a.r,cell=m>.02?a.g/m:vU.x,halo=texture2D(t,q,3.8).r;
     float ed=min(vU.y,1.-vU.y),rim=exp(-ed*34.)+smoothstep(.030,.0,abs(ed-.085))*.55;                                                                                   // light along both edges
     float d=abs(fract(vU.x-uFrom+.5)-.5)*2.,front=uRun*1.25,run=exp(-P2((d-front)*7.))*exp(-uRun*1.1)*3.2+exp(-uRun*3.5)*1.1;            // a wave that starts where the ball was touched
     float on=max(smoothstep(.02,-.02,abs(fract(cell-uFrom+.5)-.5)*2.-uCharge/3.),uLit),idle=.42+.22*pow(.5+.5*sin(cell*12.57-uT*.9),6.)+.30*step(cell,uPct);
     float k=mix(idle,1.05+.25*sin(uT*2.1+cell*40.),on)*(1.+uBeat*(.9+on*1.2))+run;
     vec3 c=vec3(.42,1.12,2.1)*m*k*1.5+vec3(.01,.17,1.0)*halo*k*.9+vec3(.03,.34,1.35)*rim*(.45+k*.35);c+=vec3(.8,1.1,1.2)*m*max(k-1.6,0.)*.5;if(!(c.r<1e3&&c.g<1e3&&c.b<1e3))discard;gl_FragColor=vec4(c*uPow*side+vec3(.35,1.5,3.6)*be*.6,clamp(m*.95+halo*.45+rim*.5,0.,1.)*side);}` });
  add(belt.g, skin(RB + .002, BW - .012), runeMat, 1); add(belt.g, skin(1.008, BW - .012), runeMat, 1);
  // the two narrow orbits, each with a groove of light for its electron
  const grooveMat = raw({ blending: T.AdditiveBlending, uniforms: { uGone: gone }, vertexShader: 'varying vec3 vObj;varying vec2 vU;varying float vF;void main(){vObj=position;vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vF=dot(normalize(normalMatrix*position),normalize(-m.xyz));gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform highp sampler3D tN;uniform float uGone;varying vec3 vObj;uniform float uPow,uBeat;varying vec2 vU;varying float vF;void main(){' + BURN + 'float e=max(min(vU.y,1.-vU.y),0.),y=abs(vU.y-.5);vec3 c=(vec3(.03,.34,1.35)*exp(-e*16.)*.8+vec3(.03,.38,1.4)*exp(-P2(y*15.))*.55)*uPow*(.7+uBeat*1.1)*smoothstep(.03,.3,vF);if(!(c.r<1e3&&c.g<1e3&&c.b<1e3))discard;gl_FragColor=vec4(c,1.);}' });
  PLANES.slice(1).forEach((n, i) => { const g = new T.Group(); g.quaternion.setFromUnitVectors(Z, n); add(g, strap(1.010, 1.036 + i * .005, .088, .007), ENAMEL); add(g, skin(1.038 + i * .005, .080, 200, 4), grooveMat, 1); cage.add(g); });
  // the far side of the bands, seen through the glowing gas
  const farMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...S, uEye: eye, uW: { value: 1 }, uGone: gone }, vertexShader: 'varying vec3 vObj;varying vec2 vU;varying vec3 vP;uniform vec3 uEye;varying float f;void main(){vObj=position;vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;vec4 m=modelViewMatrix*vec4(position,1.),o=modelViewMatrix*vec4(0.,0.,0.,1.);f=dot(normalize(m.xyz-o.xyz),normalize(-m.xyz));gl_Position=projectionMatrix*m;}', fragmentShader: P2 + 'uniform highp sampler3D tN;uniform float uGone;varying vec3 vObj;uniform float uPow;varying vec2 vU;varying float f;void main(){if(!(f<-.02))discard;' + BURN + 'float e=max(min(vU.y,1.-vU.y),0.);vec3 c=mix(vec3(.002,.012,.075),vec3(.02,.20,.95)*uPow,exp(-e*18.)*.55);if(!(c.r<1e3&&c.g<1e3&&c.b<1e3))discard;gl_FragColor=vec4(c,smoothstep(0.,.10,e)*.52*smoothstep(-.02,-.25,f));}' });
  add(belt.g, skin(.985, BW), farMat, 1); cage.children.forEach(g => add(g, skin(.985, .088, 200, 2), farMat, 1));
  // where on the band is this point (0..1)? The wave of light starts there.
  const beltAt = p => { const v = belt.g.worldToLocal(p.clone()); return (Math.atan2(v.y, v.x) / TAU + 1) % 1; };

  // ---------- a circle of runes that spreads out from the band when the heart is touched, and is gone again in a second
  const circles = [0, 1, 2].map(() => { const k = { value: 9 }, m = add(group, new T.RingGeometry(.2, 1, 160, 1), raw({ side: T.DoubleSide, uniforms: { t: { value: runeTex }, uK: k, uG: { value: 1 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float uK,uG,uT;varying vec2 vP;float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.6,abs(d));}void main(){float r=length(vP),a=atan(vP.y,vP.x)/6.28318;float c=ln(r-.975,.002)+ln(r-.80,.0014)*.7;
      float v=(r-.815)/.145;if(v>0.&&v<1.)c+=texture2D(t,vec2(a*2.+uT*.02,v),0.).r*.9;c+=smoothstep(.55,.97,r)*step(r,.975)*.10;float e=clamp(uK,0.,1.);gl_FragColor=vec4(vec3(.06,.50,1.7)*c*P2(1.-e)*uG*smoothstep(0.,.08,e),1.);}` }), 6); m.visible = false; return { m, k, t: 9, dur: 1 }; });
  const ring = (g = 1, size = 3.1, dur = 1.25, wait = 0) => { const c = circles.reduce((a, b) => b.t / b.dur > a.t / a.dur ? b : a); c.t = -wait; c.dur = dur; c.size = size; c.m.material.uniforms.uG.value = g; };

  // ---------- motion of the heart itself, shared by the hall and the crawler
  const lamp = new T.PointLight(0x4fb8ff, 2.0, 16, 2); group.add(lamp); lamp.color.copy(new T.Color(.16, .56, 1.5));
  const AX1 = V(.30, .92, .25).normalize(), AX2 = V(.86, .18, -.48).normalize(), q = new T.Quaternion(), qz = new T.Quaternion(), v1 = V(), v2 = V(), inv = new T.Matrix4();
  const beats = []; // moments of heart strokes: {t, k}
  const st = { t: 0, power: 1, spin: 1, thread: 1, orbit: 1, free: 0, wide: 0, gyro: 0 }; // free: how much of bolts and bands is gone; wide, gyro: how far the bands stand off, and how far they have tumbled
  const beat = (k = 1) => { beats.push({ t: st.t, k }, { t: st.t + .235, k: k * .55 }); if (beats.length > 12) beats.splice(0, 2); };
  const update = dt => {
    st.t += dt; const t = st.t; let e = 0, w = 9;
    for (const b of beats) { const s = t - b.t; if (s < 0 || s > 2.5) continue; e += b.k * Math.min(1, s / .035) * Math.exp(-s * 6.2); if (b.k > .5 * .56 && s < 1.6) w = Math.min(w, s * 1.9 + .15); }
    S.uBeat.value = e; S.uWave.value = w; S.uT.value = t; S.uPow.value = st.power;
    const sc = 1 + e * .04; gas.scale.setScalar(sc); glass.scale.setScalar(sc); threads.scale.setScalar(sc); socks.scale.setScalar(sc); cage.scale.setScalar(sc); belt.loose += ((Math.min(charge.value, 2) * .022 + ss(0, .55, belt.align) * .27) - belt.loose) * (1 - Math.exp(-dt * 9)); belt.g.scale.setScalar(sc * (1 + belt.loose + st.wide));
    core.scale.setScalar(1 + e * .32); core.rotation.set(t * .21, t * .34, t * .13);
    orbits.forEach((o, i) => { o.a += dt * o.v * st.orbit * (1 + e * 1.4); eA.value.setComponent(i, o.a); eS.value.setComponent(i, Math.sign(o.v)); electrons[i].position.copy(o.c).addScaledVector(o.u, Math.cos(o.a) * o.r).addScaledVector(o.w, Math.sin(o.a) * o.r); }); { const w = hold.value = 1 - Math.max(st.free, clamp(st.gyro * .8)), on = st.free < .999; eL.value = (1 + clamp((st.orbit - 2) / 8)) * w; electrons.forEach(m => { m.visible = w > .01; m.scale.setScalar(w); }); gone.value = st.free; belt.g.visible = cage.visible = socks.visible = on; if (on) fling(dt); cage.scale.setScalar(sc * (1 + st.wide * .8)); cage.quaternion.setFromAxisAngle(AX1, -st.gyro * .9); }
    { const p = .025 * (1 - belt.align); v1.copy(belt.n); v1.x += Math.sin(t * .33) * p; v1.z += Math.cos(t * .27) * p; v1.normalize(); if (belt.align > 0) v1.lerp(Z, belt.align).normalize(); belt.now.copy(v1); belt.spin += dt * belt.rate * st.spin * (1 + e * 1.6); q.setFromUnitVectors(Z, v1); qz.setFromAxisAngle(Z, belt.spin); belt.g.quaternion.copy(q).multiply(qz); if (st.gyro) belt.g.quaternion.premultiply(qz.setFromAxisAngle(AX2, st.gyro)); }
    pulse.value += dt; circles.forEach(c => { c.t += dt; const k = c.t / c.dur; c.m.visible = k > 0 && k < 1; if (c.m.visible) { c.k.value = k; c.m.scale.setScalar(lerp(1.08, c.size, 1 - (1 - k) ** 2.2)); q.setFromUnitVectors(Z, belt.now); c.m.quaternion.copy(q); } });
    threads.material.uniforms.uAmp.value = st.thread;
    lamp.intensity = 2.0 * st.power * (1 + e * .6);
  };
  // call right before drawing: tells the shaders where the ball is as seen by this camera
  const look = cam => { group.updateMatrixWorld(); const s = group.getWorldScale(v2).x; v1.setFromMatrixPosition(group.matrixWorld); S.uOrbR.value = s; S.uOrbV.value.copy(v1).applyMatrix4(cam.matrixWorldInverse); inv.copy(group.matrixWorld).invert(); eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); return v1.project(cam); };

  return { group, shoot, seat, dirs, belt, runeMat, glass, touch, st, beat, ring, update, look, charge, pulse, from, beltAt, RB, V, TAU, turn, band, hoop, gear, windows, merge, at, inst, add, raw, BRASS, BRONZE, STEEL, IRON, lamp, beats };
})();
