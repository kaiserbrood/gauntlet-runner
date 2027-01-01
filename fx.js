// The film engine: one renderer, a few shared textures, and the look of the picture
// (glow, light shafts, streaks, shock waves, grain). Everything is drawn in linear HDR;
// "cine" blends between a filmic grade (1) and exact page colours for the blueprint menu (0).
const FX = (() => {
  const T = THREE;
  // Put in front of our own shaders: a square, a power that never sees a negative number, and a smooth step that may run backwards.
  const P2 = '#define P2(x) ((x)*(x))\n#define pow(a,b) pow(max(a,1e-7),b)\nfloat sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\n#define smoothstep sst\n';
  const canvas = document.getElementById('gl');
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  if (!renderer.capabilities.isWebGL2) throw new Error('WebGL 2 is needed');
  const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType;
  renderer.autoClear = true;
  renderer.setPixelRatio(1);

  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lin = hex => new T.Color(hex).convertSRGBToLinear();

  // A tiling block of soft 3D noise, four independent fields. Drives plasma, steam and worn metal.
  const N3 = (() => {
    const N = 64, d = new Uint8Array(N * N * N * 4), r = rng(7);
    [4, 8, 16, 8].forEach((f, ch) => {
      const g = new Float32Array(f * f * f * 3);
      for (let i = 0; i < f * f * f; i++) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); g[i * 3] = Math.cos(a) * s; g[i * 3 + 1] = Math.sin(a) * s; g[i * 3 + 2] = z; }
      const cell = N / f, fr = new Float32Array(cell), w = new Float32Array(cell);
      for (let i = 0; i < cell; i++) { const t = i / cell; fr[i] = t; w[i] = t * t * t * (t * (6 * t - 15) + 10); }
      const G = (x, y, z, a, b, c) => { const i = ((z % f) * f + y % f) * f + x % f; return g[i * 3] * a + g[i * 3 + 1] * b + g[i * 3 + 2] * c; };
      for (let z = 0; z < N; z++) { const Z = z / cell | 0, c = fr[z % cell], wz = w[z % cell];
        for (let y = 0; y < N; y++) { const Y = y / cell | 0, b = fr[y % cell], wy = w[y % cell];
          for (let x = 0; x < N; x++) { const X = x / cell | 0, a = fr[x % cell], wx = w[x % cell];
            const e = (p, q, t) => p + (q - p) * t;
            const v = e(e(e(G(X, Y, Z, a, b, c), G(X + 1, Y, Z, a - 1, b, c), wx), e(G(X, Y + 1, Z, a, b - 1, c), G(X + 1, Y + 1, Z, a - 1, b - 1, c), wx), wy),
              e(e(G(X, Y, Z + 1, a, b, c - 1), G(X + 1, Y, Z + 1, a - 1, b, c - 1), wx), e(G(X, Y + 1, Z + 1, a, b - 1, c - 1), G(X + 1, Y + 1, Z + 1, a - 1, b - 1, c - 1), wx), wy), wz);
            d[((z * N + y) * N + x) * 4 + ch] = clamp(.5 + v * .72) * 255; } } }
    });
    const t = new T.DataTexture3D(d, N, N, N);
    t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 4; t.needsUpdate = true; return t;
  })();

  // Reflections: a dark hall with a few warm and cold lights, so the brass has something to mirror.
  const ENV = (() => {
    const s = new T.Scene(), box = (w, h, d, x, y, z, c, k = 1) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    const room = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: P2 + 'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.012,.014,.022),vec3(.05,.036,.026),smoothstep(-.2,.9,d.y));c+=vec3(.03,.06,.13)*P2(max(0.,-d.z));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' }));
    s.add(room);
    box(7, 2.2, .1, -7, 9, 7, '#ffbe7a', 15); box(1.2, 9, .1, 11, 2, 5, '#ffd9ac', 9); box(1, 8, .1, -12, 0, 2, '#7fb4ff', 6);
    box(9, 1, .1, 0, -9, 7, '#ff8f45', 3.4); box(5, 5, .1, 5, 10, -8, '#6aa8ff', 5); box(.7, 6, .1, 5, 3, 12, '#ffffff', 6);
    const g = new T.PMREMGenerator(renderer), e = g.fromScene(s, .02).texture; g.dispose(); return e;
  })();

  // Uniforms that many materials share.
  const S = { tN: { value: N3 }, uT: { value: 0 }, uBeat: { value: 0 }, uWave: { value: 9 }, uPow: { value: 1 }, uPct: { value: 0 }, uOrbV: { value: new T.Vector3() }, uOrbR: { value: 1 }, uOrbC: { value: new T.Color(.10, .44, 1.75) } };

  // Worn metal: standard PBR, plus grime from the noise block and a true mirror image of the glowing orb.
  const metal = ({ color, rough = .3, metalness = 1, env = 1, grime = 1, patina = '#141a1c', scale = 1, mirror = 1, cap = 7, key = '', patch = null, ...rest }) => {
    const m = new T.MeshStandardMaterial({ color: lin(color), roughness: rough, metalness, envMap: ENV, envMapIntensity: env, ...rest });
    const own = { uGrime: { value: grime }, uPatina: { value: lin(patina) }, uScale: { value: scale }, uMirror: { value: mirror }, uCap: { value: cap } };
    m.userData.own = own;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, S, own);
      s.vertexShader = 'varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj=position;\n#ifdef USE_INSTANCING\n vObj+=instanceMatrix[3].xyz*3.7;\n#endif');
      s.fragmentShader = '#define P2(x) ((x)*(x))\nfloat sst(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\nvarying vec3 vObj;uniform highp sampler3D tN;uniform float uGrime,uScale,uMirror,uOrbR,uPow,uBeat,uCap;uniform vec3 uPatina,uOrbV,uOrbC;\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
          vec4 g1=texture(tN,vObj*.55*uScale),g2=texture(tN,vObj*vec3(2.1,2.3,1.9)*uScale+.3);
          float wear=smoothstep(.42,.68,g1.g*.6+g2.r*.5-.04),spot=smoothstep(.55,.72,g2.b*.55+g1.a*.5);
          roughnessFactor=clamp(roughnessFactor+uGrime*(wear*.3+(g2.b-.5)*.22),.06,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,uPatina,uGrime*(wear*.5+spot*.28));`)
        .replace('#include <dithering_fragment>', '{vec3 k=gl_FragColor.rgb;gl_FragColor.rgb=vec3(k.r>0.?min(k.r,uCap):0.,k.g>0.?min(k.g,uCap):0.,k.b>0.?min(k.b,uCap):0.);}') // no stray sparks along thin edges
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {vec3 V=normalize(vViewPosition),R=reflect(-V,normal),C=uOrbV+vViewPosition;float l=max(length(C),uOrbR*1.02),a=asin(uOrbR/l),h=acos(clamp(dot(C,R)/l,-1.,1.)),b=.04+roughnessFactor*.95;
          float hit=sst(a+b,a-b*.75,h)*mix(1.,a/(a+b),.72);vec3 F=mix(vec3(.05),diffuseColor.rgb,metalnessFactor);F+=(1.-F)*pow(1.-clamp(dot(normal,V),0.,1.),5.)*(1.-roughnessFactor)*.6;
          float wrap=max(dot(normal,C/l)*.5+.5,0.);
          totalEmissiveRadiance+=uMirror*uPow*(1.+uBeat*.9)*uOrbC*(F*hit*1.5+diffuseColor.rgb*(1.-metalnessFactor*.85)*wrap*wrap*.16*uOrbR*uOrbR*6./(l*l));}`);
      if (patch) patch(s);
    };
    m.customProgramCacheKey = () => 'metal' + key;
    return m;
  };

  // ---------- full-screen passes
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new T.Mesh(tri), qs = new T.Scene(), qc = new T.Camera(); quad.frustumCulled = false; qs.add(quad);
  const VS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const screen = (fragmentShader, uniforms) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: P2 + fragmentShader, depthTest: false, depthWrite: false });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, qc); };
  const target = (w, h, o = {}) => { const C = o.msaa ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget, r = new C(Math.max(2, w | 0), Math.max(2, h | 0), { type: HDR, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: !!o.depth, stencilBuffer: !!o.depth, generateMipmaps: false }); if (o.msaa) r.samples = 4; return r; };

  const V2 = () => ({ value: new T.Vector2() }), TX = () => ({ value: null }), F = v => ({ value: v });
  const mDown = screen(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first,knee;
    vec3 s(float x,float y){vec3 c=texture2D(t,vUv+px*vec2(x,y)).rgb;float m=c.r+c.g+c.b;return m>=0.&&m<1e4?min(c,vec3(60.)):vec3(0.);}
    float w(vec3 c){return first>.5?1./(1.+max(c.r,max(c.g,c.b))*.35):1.;}
    void main(){vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),k=s(1.,1.),l=s(-1.,-1.),m=s(1.,-1.);
     vec3 A=(a+b+d+e)*.25,B=(b+c+e+f)*.25,C=(d+e+g+h)*.25,D=(e+f+h+i)*.25,E=(j+k+l+m)*.25;float wa=w(A)*.125,wb=w(B)*.125,wc=w(C)*.125,wd=w(D)*.125,we=w(E)*.5;
     vec3 o=(A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we);
     if(first>.5){float m=max(o.r,max(o.g,o.b));o*=smoothstep(knee*.55,knee*1.6,m);}
     gl_FragColor=vec4(o,1.);}`, { t: TX(), px: V2(), first: F(0), knee: F(1) });
  const mUp = screen(`varying vec2 vUv;uniform sampler2D t,low;uniform vec2 px;uniform float k;
    void main(){vec3 o=texture2D(low,vUv).rgb*4.;o+=(texture2D(low,vUv+px*vec2(1.,0.)).rgb+texture2D(low,vUv-px*vec2(1.,0.)).rgb+texture2D(low,vUv+px*vec2(0.,1.)).rgb+texture2D(low,vUv-px*vec2(0.,1.)).rgb)*2.;
     o+=texture2D(low,vUv+px).rgb+texture2D(low,vUv-px).rgb+texture2D(low,vUv+px*vec2(1.,-1.)).rgb+texture2D(low,vUv+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(texture2D(t,vUv).rgb+o/16.*k,1.);}`, { t: TX(), low: TX(), px: V2(), k: F(1) });
  const mBlur = screen(`varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 o=texture2D(t,vUv).rgb*.1964826;
     o+=(texture2D(t,vUv+d*1.411765).rgb+texture2D(t,vUv-d*1.411765).rgb)*.2969069;o+=(texture2D(t,vUv+d*3.294118).rgb+texture2D(t,vUv-d*3.294118).rgb)*.09447039;o+=(texture2D(t,vUv+d*5.176471).rgb+texture2D(t,vUv-d*5.176471).rgb)*.01038136;gl_FragColor=vec4(o,1.);}`, { t: TX(), d: V2() });
  // light shafts: smear the bright picture away from the orb, in two rounds of twelve
  const mRay = screen(`varying vec2 vUv;uniform sampler2D t;uniform vec2 c;uniform float len,mask,asp,mr;
     void main(){vec2 d=(c-vUv)*len/12.;vec2 u=vUv;vec3 o=vec3(0.);float w=1.,W=0.;for(int i=0;i<12;i++){vec3 s=texture2D(t,clamp(u,.001,.999)).rgb;if(mask>.5){vec2 q=(u-c)*vec2(asp,1.);s*=smoothstep(.36*mr,.1*mr,length(q));}o+=s*w;W+=w;w*=.93;u+=d;}gl_FragColor=vec4(o/W,1.);}`, { t: TX(), c: V2(), len: F(.5), mask: F(0), asp: F(1), mr: F(1) });
  const mCopy = screen('varying vec2 vUv;uniform sampler2D t,r;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb+texture2D(r,vUv).rgb*k,1.);}', { t: TX(), r: TX(), k: F(1) });
  const mOut = screen(`varying vec2 vUv;uniform sampler2D t,tB,tR,tS;uniform vec2 res;uniform vec4 shock[3];uniform vec2 c;uniform vec3 tint,flashC;
     uniform float sat,cine,bloom,rays,streak,ca,vig,grain,time,flash,zoom,expo,fade,scan,tunnel;
     float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
     vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
     vec3 toS(vec3 x){return mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));}
     vec3 ok(vec3 k){return k.r+k.g+k.b<1e5?k:vec3(0.);}
     void main(){vec2 u=vUv;float asp=res.x/res.y;
      for(int i=0;i<3;i++){vec2 d=(u-shock[i].xy)*vec2(asp,1.);float l=length(d),w=exp(-P2((l-shock[i].z)/(.035+shock[i].z*.09)));u-=d/max(l,.001)/vec2(asp,1.)*w*shock[i].w;}
      vec2 r=u-.5;float R2=dot(r,r);vec3 o;
      if(zoom>.002){o=vec3(0.);float j=h(gl_FragCoord.xy+time);for(int i=0;i<10;i++){float k=1.-zoom*(float(i)+j)/10.;vec2 q=c+(u-c)*k;vec2 e=(q-.5)*(ca+zoom*.02);o+=ok(vec3(texture2D(t,q-e).r,texture2D(t,q).g,texture2D(t,q+e).b));}o/=10.;}
      else if(ca>.0001){vec2 e=r*(ca*(.35+R2*3.));o=vec3(texture2D(t,u-e).r,texture2D(t,u).g,texture2D(t,u+e).b);}
      else o=texture2D(t,u).rgb;
      o=ok(o);
      o+=texture2D(tB,u).rgb*bloom;
      if(rays>.001)o+=texture2D(tR,u).rgb*rays*tint;
      if(streak>.001){vec3 s=vec3(0.);for(int i=-9;i<=9;i++){float f=float(i);s+=texture2D(tS,u+vec2(f*.019,0.)).rgb*exp(-f*f*.030);}o+=s*streak*vec3(.25,.6,1.3)*.075;}
      o=max(vec3(0.),mix(vec3(dot(o,vec3(.2126,.7152,.0722))),o,sat));o*=expo;o+=flashC*flash*mix(1.,.06+R2*3.4,tunnel);
      float m=max(o.r,max(o.g,o.b));vec3 f=mix(o,vec3(m),clamp((m-1.)*.075,0.,.5));f=toS(aces(f*.92));
      vec3 p=toS(clamp(o,0.,1.));vec3 q=mix(p,f,cine);
      q*=1.-vig*smoothstep(.16,.95,R2*1.9);
      q+=(h(gl_FragCoord.xy+floor(fract(time)*60.)*vec2(17.,43.))-.5)*grain;
      q*=1.-scan*.05*(.5+.5*sin(gl_FragCoord.y*2.2));
      gl_FragColor=vec4(q*fade,1.);}`, { t: TX(), tB: TX(), tR: TX(), tS: TX(), res: V2(), c: V2(), shock: F([0, 1, 2].map(() => new T.Vector4(.5, .5, -9, 0))), tint: F(new T.Color(1, 1, 1)), flashC: F(new T.Color(.30, .72, 1.5)), cine: F(1), bloom: F(.1), rays: F(0), streak: F(0), ca: F(0), vig: F(0), grain: F(0), time: F(0), flash: F(0), zoom: F(0), expo: F(1), fade: F(1), scan: F(0), tunnel: F(0), sat: F(1) });

  // ---------- targets, sized to the window and to what this device can keep up with
  let W = 1, H = 1, scale = 1, msaa = true, R = null;
  const LV = 6;
  const alloc = () => {
    if (R) [R.main, R.bg, R.bg2, R.r1, R.r2, ...R.d, ...R.u].forEach(t => t.dispose());
    const w = Math.round(W * scale), h = Math.round(H * scale);
    renderer.setSize(w, h, false);
    R = { w, h, main: target(w, h, { msaa, depth: true }), bg: target(w * .5, h * .5, { depth: true }), bg2: target(w * .5, h * .5), r1: target(w / 4, h / 4), r2: target(w / 4, h / 4), d: [], u: [] };
    for (let i = 0; i < LV; i++) { const k = 2 ** (i + 1); R.d.push(target(w / k, h / k)); if (i < LV - 1) R.u.push(target(w / k, h / k)); }
    mOut.uniforms.res.value.set(w, h); if (FXO.onScale) FXO.onScale();
  };
  const BUDGET = 2.6e6;
  const best = () => Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(BUDGET / (W * H)));
  let ease = 1;
  const resize = (w, h) => { W = Math.max(1, w); H = Math.max(1, h); scale = Math.max(.45, best() * ease); alloc(); };
  // keep the picture smooth: when frames take too long, draw fewer pixels
  // The heart is heavy and may go far down; the blueprint is light, and thin lines need every pixel, so it keeps its own setting.
  let acc = 0, n = 0, wait = 0, fine = false, good = 0, up = 0, tries = 2; const kept = [1, 1];
  const pace = (dt, lines = false) => {
    if (lines !== fine) { const e = ease, m = msaa; kept[+fine] = ease; fine = lines; ease = kept[+fine]; msaa = fine || ease >= .6; acc = n = 0; wait = .8; if (e !== ease || m !== msaa) { scale = Math.max(.45, best() * ease); alloc(); } return; }
    if (dt > .2 || document.hidden) return; if (wait > 0) { wait -= dt; return; }
    acc += dt; if (++n < 45) return; const ms = acc / n * 1000, low = fine ? Math.min(1, 1 / best()) : .5; acc = n = 0;
    const set = v => { ease = v; msaa = fine || ease >= .5; scale = Math.max(.45, best() * ease); alloc(); wait = .6; good = 0; };
    if (ms > 25 && FXO.shed && FXO.shed()) { wait = .8; good = 0; return; } // first let go of an extra, and only then of sharpness
    if (ms > 25 && ease > low) { if (up) { up = 0; tries--; } set(Math.max(low, ease * (ms > 45 ? .66 : .82))); }
    else if (ms < 18.5 && ease < 1 && tries > 0) { if (++good > 5) { up = 1; set(Math.min(1, ease * 1.16)); } } else good = 0; // there is room again: a little sharper, and if that was too much, back for good
  };

  const look = { hall: .8, cine: 1, bloom: .1, rays: 0, streak: 0, ca: 0, vig: 0, grain: 0, flash: 0, zoom: 0, expo: 1, fade: 1, scan: 0, tunnel: 0, knee: 1, center: new T.Vector2(.5, .5), rayLen: .62, rayMask: 1, flashC: mOut.uniforms.flashC.value, tint: new T.Color(1, 1, 1), sat: 1 };
  const shocks = mOut.uniforms.shock.value;

  // Draw one frame. behind (optional) is { scene, cam, blur, pre, post }: a scene behind all others, out of focus as far as blur says (at half size);
  // mid (optional) is { scene, cam }, sharp, between the two.
  const draw = (scene, cam, behind, time, mid) => {
    if (behind && behind.blur > .02) {
      const b = Math.min(1, behind.blur); renderer.setRenderTarget(R.bg); if (behind.pre) behind.pre(R.bg.width, R.bg.height, .5); renderer.render(behind.scene, behind.cam); if (behind.post) behind.post(R.w, R.h);
      for (const k of [.9, 1.5, 2.1]) { mBlur.uniforms.t.value = R.bg.texture; mBlur.uniforms.d.value.set(k * b / R.bg.width, 0); pass(mBlur, R.bg2); mBlur.uniforms.t.value = R.bg2.texture; mBlur.uniforms.d.value.set(0, k * b / R.bg.height); pass(mBlur, R.bg); }
      mCopy.uniforms.t.value = R.bg.texture; mCopy.uniforms.r.value = R.bg.texture; mCopy.uniforms.k.value = 0; pass(mCopy, R.main); renderer.autoClear = false; renderer.clearDepth();
    } else if (behind) { renderer.setRenderTarget(R.main); if (behind.pre) behind.pre(R.w, R.h, 1); renderer.render(behind.scene, behind.cam); if (behind.post) behind.post(R.w, R.h); renderer.autoClear = false; renderer.clearDepth(); }
    renderer.setRenderTarget(R.main); if (mid) { renderer.render(mid.scene, mid.cam); renderer.autoClear = false; renderer.clearDepth(); } if (scene) renderer.render(scene, cam); renderer.autoClear = true;
    const U = mOut.uniforms;
    if (look.bloom > .001 || look.rays > .001) {
      let src = R.main; mDown.uniforms.knee.value = look.knee;
      R.d.forEach((t, i) => { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); mDown.uniforms.first.value = i ? 0 : 1; pass(mDown, t); src = t; });
      let low = R.d[LV - 1];
      for (let i = LV - 2; i >= 0; i--) { mUp.uniforms.t.value = R.d[i].texture; mUp.uniforms.low.value = low.texture; mUp.uniforms.px.value.set(1 / low.width, 1 / low.height); mUp.uniforms.k.value = .92; pass(mUp, R.u[i]); low = R.u[i]; }
      if (look.rays > .001) {
        mRay.uniforms.c.value.copy(look.center); mRay.uniforms.asp.value = W / H;
        mRay.uniforms.mr.value = look.rayMask; mRay.uniforms.t.value = R.d[1].texture; mRay.uniforms.mask.value = 1; mRay.uniforms.len.value = look.rayLen; pass(mRay, R.r1);
        mRay.uniforms.t.value = R.r1.texture; mRay.uniforms.mask.value = 0; mRay.uniforms.len.value = look.rayLen / 12; pass(mRay, R.r2);
      }
    }
    U.t.value = R.main.texture; U.tB.value = R.u[0].texture; U.tR.value = R.r2.texture; U.tS.value = R.u[3].texture;
    for (const k of ['cine', 'bloom', 'rays', 'streak', 'ca', 'vig', 'grain', 'flash', 'zoom', 'expo', 'fade', 'scan', 'tunnel']) U[k].value = look[k];
    U.c.value.copy(look.center); U.time.value = time % 97;
    U.tint.value.copy(look.tint); U.sat.value = look.sat; renderer.setRenderTarget(null); quad.material = mOut; renderer.render(qs, qc);
  };
  const FXO = { T, P2, renderer, N3, ENV, S, metal, lin, rng, clamp, lerp, ss, look, shocks, draw, resize, pace, get W() { return W; }, get H() { return H; }, get w() { return R.w; }, get h() { return R.h; }, get scale() { return scale; }, get ease() { return ease; }, set quality(q) { ease = q; msaa = q > .6; }, onScale: null, shed: null };
  return FXO;
})();
