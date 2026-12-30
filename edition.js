// Atmosphere built for this edition. All geometry and textures are generated locally.
const EDITION = (() => {
  const {T,lin,rng} = FX, C = CRAWLER, V = (x,y,z)=>new T.Vector3(x,y,z), R=rng(774), TAU=Math.PI*2;
  const g=new T.Group(); C.scene.add(g);
  const u={t:{value:0},alt:{value:0},walking:{value:0},fade:{value:1}}, lit=[];
  const mesh=(geo,mat,parent=g)=>{const m=new T.Mesh(geo,mat);parent.add(m);return m;};
  const shader=(geo,vertexShader,fragmentShader,opts={})=>mesh(geo,new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,...opts}));
  const vert='varying vec3 w; varying vec2 uv0; void main(){uv0=uv; w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}';
  const noise='float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);} float fb(vec2 p){return ns(p)*.54+ns(p*2.03)*.27+ns(p*4.06)*.13+ns(p*8.01)*.06;}';
  const isMarsh = false;
  let water, stars, orbit, cloud, markers=[], trees=[], hullDetail;
  if(isMarsh){
    const sky=shader(new T.SphereGeometry(95,40,28),vert,`
      varying vec3 w; uniform float t,alt; ${noise}
      void main(){
       vec3 d=normalize(w-cameraPosition); float h=d.y; float a=atan(d.z,d.x);
       vec3 sun=normalize(vec3(-.72,.16,-.67));
       float glow=pow(max(0.,dot(d,sun)),11.); float disc=smoothstep(.9983,.9991,dot(d,sun));
       vec3 top=mix(vec3(.015,.071,.085),vec3(.004,.012,.048),alt);
       vec3 horiz=mix(vec3(.28,.155,.067),vec3(.049,.095,.15),alt);
       vec3 col=mix(horiz,top,smoothstep(-.05,.65,h)); col+=glow*mix(vec3(.95,.29,.035),vec3(.05,.17,.48),alt)*.65;
       col+=disc*mix(vec3(3.2,1.48,.31),vec3(.3,.57,1.5),alt);
       float clouds=fb(vec2(a*3.1,h*16.)+vec2(t*.012,0.));col=mix(col,col*.36+vec3(.035,.024,.016),smoothstep(.46,.77,clouds)*smoothstep(.03,.16,h)*.8);
       for(int i=0;i<3;i++){float k=float(i);float rid=ns(vec2(a*(21.+k*13.),k*14.))* (.13-k*.028)+ns(vec2(a*80.,k*9.))*.045-.055-k*.012;
         float mask=1.-smoothstep(rid-.008,rid+.009,h);vec3 c=mix(vec3(.04,.085,.077),vec3(.004,.019,.023),k*.37);
         col=mix(col,mix(c,c*.54,alt),mask*.87);}
       gl_FragColor=vec4(col,1.);
      }`,{side:T.BackSide,depthWrite:false});sky.renderOrder=-20;sky.frustumCulled=false;
    // Layered tidal water, sun broken up by moving ripples, and grounding shadow.
    water=shader(new T.PlaneGeometry(180,180),vert,`
      varying vec3 w;uniform float t,alt,walking; ${noise}
      void main(){vec2 p=w.xz;float d=length(p);float n=fb(p*.17);float ripple=sin(p.x*3.4+p.y*1.1+t*.9+4.*n)*sin(p.y*4.3-t*.7+n*2.);
       vec3 c=mix(vec3(.024,.068,.063),vec3(.008,.025,.048),alt); c+=n*mix(vec3(.025,.055,.036),vec3(.012,.036,.069),alt);
       vec3 view=normalize(cameraPosition-w);float fres=pow(1.-max(view.y,0.),3.);c=mix(c,mix(vec3(.20,.105,.044),vec3(.036,.073,.15),alt),fres*.8);
       float streak=pow(max(0.,sin(p.x*2.+p.y*4.+t*.37+10.*n)),18.)*.55*exp(-abs(p.x+p.y*.85)*.12);c+=streak*mix(vec3(.32,.13,.022),vec3(.035,.14,.27),alt)*fres;
       c+=ripple*.011;
       float shadow=exp(-pow(p.x/7.7,2.)-pow(p.y/3.3,2.)); c*=1.-shadow*.83;
       for(int i=0;i<4;i++){float k=float(i);vec2 foot=vec2(i<2?-2.8:5.1,mod(k,2.)<.5?-3.4:3.4);float r=distance(p,foot);
         float rip=pow(.5+.5*cos(r*10.-t*2.5),12.)*exp(-r*.8)*(.2+.8*walking);c+=rip*vec3(.04,.10,.08);}
       float mist=smoothstep(22.,82.,length(w-cameraPosition));c=mix(c,mix(vec3(.13,.105,.061),vec3(.022,.052,.09),alt),mist*.69);
       gl_FragColor=vec4(c,1.);}`,{side:T.DoubleSide});
    water.rotation.x=-Math.PI/2;water.position.y=-.065;water.renderOrder=-8;
    // Clumps of reeds and weathered rocks occupy the banks, not the walking area.
    const mkInst=(geo,col,n)=>{let a=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:lin(col)}),n);g.add(a);return a;};
    const reed=mkInst(new T.ConeGeometry(.05,1,3),'#315a43',440),reed2=mkInst(new T.ConeGeometry(.06,1,3),'#647947',250);
    const rock=mkInst(new T.DodecahedronGeometry(1,0),'#42514b',75), dummy=new T.Object3D();
    let clumps=Array.from({length:46},()=>{let a=R()*TAU,r=12+R()*14;return [Math.cos(a)*r,Math.sin(a)*r];});
    [reed,reed2].forEach((m,j)=>{for(let i=0;i<m.count;i++){let p=clumps[i%clumps.length],h=.18+R()*.8;dummy.position.set(p[0]+(R()-.5)*1.5,h*.48,p[1]+(R()-.5)*1.5);dummy.rotation.set((R()-.5)*.8,R()*TAU,(R()-.5)*.9);dummy.scale.set(.55+R(),h,.6+R());dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}});
    for(let i=0;i<rock.count;i++){let a=R()*TAU,r=12+R()*24;dummy.position.set(Math.cos(a)*r,-.15,Math.sin(a)*r);dummy.rotation.set(R(),R()*TAU,R());dummy.scale.set(.25+R()*.9,.12+R()*.28,.2+R()*.9);dummy.updateMatrix();rock.setMatrixAt(i,dummy.matrix);}
    // Real 3D mangroves, hidden on the camera-facing bank so the machine stays unobstructed.
    const bark=new T.MeshBasicMaterial({color:lin('#22342b')}),leaf=new T.MeshBasicMaterial({color:lin('#233e31')}),leafLight=new T.MeshBasicMaterial({color:lin('#395344')});
    function branch(parent,a,b,r1,r2){let d=V(...b).sub(V(...a)),m=mesh(new T.CylinderGeometry(r2,r1,d.length(),7),bark,parent);m.position.copy(V(...a).add(V(...b)).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());}
    for(let i=0;i<16;i++){const a=i/16*TAU+R()*.16,r=16+R()*7,tree=new T.Group();tree.position.set(Math.cos(a)*r,-.15,Math.sin(a)*r);g.add(tree);trees.push(tree);let h=3.4+R()*3.5;
      branch(tree,[0,0,0],[.28,h*.85,.14],.35,.105);
      for(let j=0;j<5;j++){const v=j/5*TAU+R()*.4;branch(tree,[.10,h*.23,0],[Math.cos(v)*1.6,.02,Math.sin(v)*1.6],.15,.04);let ex=Math.cos(v)*(1.2+R()*.7),ez=Math.sin(v)*(1.2+R()*.7),ey=h*(.75+R()*.22);branch(tree,[.22,h*.58,.07],[ex,ey,ez],.11,.025);let l=mesh(new T.IcosahedronGeometry(1,1),j%2?leaf:leafLight,tree);l.position.set(ex,ey+.27,ez);l.scale.set(1.3+R()*.6,.44+R()*.35,1.1+R()*.6);l.rotation.y=R()*3;}
      const top=mesh(new T.IcosahedronGeometry(1,1),leaf,tree);top.position.set(.3,h,.1);top.scale.set(1.8,.65,1.55);
    }
    // Raised copper seams and glowing port lamps on the existing hull, moving with the original opening mechanism.
    hullDetail=new T.Group();C.objs.hull.add(hullDetail);
    const brass=new T.MeshStandardMaterial({color:lin('#aa8c50'),metalness:.76,roughness:.31,envMap:FX.ENV,envMapIntensity:1.55});
    const edge=new T.MeshStandardMaterial({color:lin('#574637'),metalness:.85,roughness:.38,envMap:FX.ENV,envMapIntensity:1.2});
    const lamp=new T.MeshBasicMaterial({color:lin('#ffc569').multiplyScalar(3.1)});
    for(const [x,r] of [[2.72,1.72],[4.42,1.75],[6.05,1.75]]){const band=mesh(new T.TorusGeometry(r,.052,8,56),brass,hullDetail);band.position.set(x,4.38,0);band.rotation.y=Math.PI/2;
      for(let j=0;j<12;j++){const a=j/12*TAU;const bolt=mesh(new T.SphereGeometry(.065,7,5),edge,hullDetail);bolt.position.set(x+.047,4.38+Math.cos(a)*(r+.04),Math.sin(a)*(r+.04));}}
    for(const z of [-.67,.67]){const m=mesh(new T.SphereGeometry(.12,12,8),lamp,hullDetail);m.position.set(.57,2.1,z);}
    // Golden motes drifting through the foreground and above the wetlands.
    let p=[],sz=[];for(let i=0;i<180;i++){let a=R()*TAU,r=4+R()*24;p.push(Math.cos(a)*r,.3+R()*6,Math.sin(a)*r);sz.push(R());}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('aSeed',new T.Float32BufferAttribute(sz,1));
    stars=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute float aSeed;uniform float t;varying float v;void main(){vec3 p=position;p.x+=sin(t*.19+aSeed*19.)*.7;p.y+=cos(t*.31+aSeed*32.)*.28;vec4 mv=modelViewMatrix*vec4(p,1.);v=.25+.75*pow(.5+.5*sin(t*.9+aSeed*52.),2.);gl_PointSize=clamp(85./-mv.z,1.,7.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vec3(1.9,1.0,.22)*v,exp(-r*r*5.)*v);}`}));
    g.add(stars);
  } else {
    // Astral void with a real view-dependent nebula rather than a static image.
    const sky=shader(new T.SphereGeometry(95,40,28),vert,`
      varying vec3 w;uniform float t,alt,fade; ${noise}
      void main(){vec3 d=normalize(w-cameraPosition);vec2 p=vec2(atan(d.z,d.x)*2.1,d.y*5.7);float f=fb(p*1.6+vec2(.1,t*.012));
      float cloud=pow(max(0.,f-.25),2.2);float wave=exp(-pow((d.y-.17*sin(p.x*1.5))/.29,2.));
      vec3 c=vec3(.004,.007,.026)+cloud*wave*mix(vec3(.24,.025,.51),vec3(.006,.4,.45),alt);
      float bare=max(0.,dot(d,normalize(vec3(-.5,.4,-.7))));c+=pow(bare,9.)*vec3(.035,.015,.11);
      vec2 st=vec2(atan(d.z,d.x),d.y)*300.;vec2 id=floor(st);float r=length(fract(st)-.5);float a=hash(id);c+=step(.984,a)*exp(-r*r*(34.+60.*hash(id+7.)))*(.35+1.1*hash(id+3.))*mix(vec3(.48,.73,1.1),vec3(1.,.86,.66),step(.8,hash(id+11.)));
      gl_FragColor=vec4(c,fade);}`,{side:T.BackSide,depthWrite:false,transparent:true});sky.renderOrder=-20;sky.frustumCulled=false;
    // Floating arcane inspection dais: concentric annuli, calibration markings and orbiting nodes.
    const disc=shader(new T.PlaneGeometry(70,70),vert,`
      varying vec3 w;uniform float t,alt,walking,fade; ${noise}
      void main(){vec2 p=w.xz;float r=length(p),a=atan(p.y,p.x);float fall=exp(-r*.13);vec3 c=mix(vec3(.003,.011,.036),vec3(.002,.027,.039),alt);
      vec3 k=mix(vec3(.15,.16,.74),vec3(.033,.53,.73),alt);
      float rings=0.;for(int i=0;i<6;i++){float rr=4.+float(i)*2.15;rings+=exp(-pow((r-rr)*30.,2.))*(.45+.35*sin(a*12.+float(i)));}
      float ticks=step(.93,fract(a*24./6.28318))*smoothstep(10.6,10.9,r)*(1.-smoothstep(11.5,11.9,r));
      float sectors=step(.965,fract(a*8./6.28318))*smoothstep(8.,8.3,r)*(1.-smoothstep(14.,15.,r));
      float scan=exp(-pow((r-mod(t*1.6,15.))*2.,2.));
      float grid=exp(-min(abs(fract(p.x*.5)-.5),abs(fract(p.y*.5)-.5))*85.);
      c+=k*(rings*.8+ticks*.7+sectors*.35+scan*.32+grid*.19)*fall*2.0;
      c+=k*.24*fall*exp(-r*.15);
      gl_FragColor=vec4(c,fade*(1.-smoothstep(12.,33.,r)));}`,{side:T.DoubleSide,transparent:true,depthWrite:false});disc.rotation.x=-Math.PI/2;disc.position.y=-.07;disc.renderOrder=-8;
    orbit=new T.Group();g.add(orbit);
    const mat=(color,opacity)=>{const m=new T.LineBasicMaterial({color:lin(color).multiplyScalar(1.6),transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});lit.push([m,opacity]);return m;};
    const addLine=(pts,m,parent=orbit)=>{const l=new T.Line(new T.BufferGeometry().setFromPoints(pts),m);parent.add(l);return l;};
    for(let j=0;j<3;j++){const o=new T.Group();orbit.add(o);o.rotation.set(.22+j*.52,.2+j*.7,.35+j*.85);
      let rad=12.4+j*.65;for(let k=0;k<8;k++){let pts=[];for(let i=0;i<=26;i++){let a=(k+.06+i/26*.78)/8*TAU;pts.push(V(Math.cos(a)*rad,0,Math.sin(a)*rad));}addLine(pts,mat(j===0?'#64eeff':'#aa83ff',.30-j*.045),o);}
      const node=mesh(new T.SphereGeometry(.10,16,12),new T.MeshBasicMaterial({color:lin(j===0?'#b4ffff':'#e7b6ff').multiplyScalar(2.2)}),o);node.position.set(rad,0,0);markers.push([o,node,rad,j]);}
    orbit.position.y=3.25;
    // Sparse points in the same 3D space as the walker.
    let p=[],s=[];for(let i=0;i<420;i++){const a=R()*TAU,r=12+R()*35;p.push(Math.cos(a)*r,(R()-.5)*24+6,Math.sin(a)*r);s.push(R());}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('aSeed',new T.Float32BufferAttribute(s,1));
    stars=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute float aSeed;uniform float t;varying float v;void main(){vec3 p=position;p.y+=sin(t*.15+aSeed*32.)*.8;vec4 mv=modelViewMatrix*vec4(p,1.);v=.2+.8*aSeed;gl_PointSize=clamp(70./-mv.z,1.,4.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.16,.68,1.7),vec3(.84,.24,1.35),v),exp(-r*r*4.)*.65);}`}));
    g.add(stars);
  }
  g.visible=false;
  return {update(time,dt,alt,walk,active,detail,fade=1){g.visible=active; if(!active)return;u.fade.value=fade;lit.forEach(([m,o])=>m.opacity=o*fade);if(stars)stars.visible=fade>.5;markers.forEach(m=>m[1].visible=fade>.5);u.t.value=time;u.alt.value+=(alt-u.alt.value)*Math.min(1,dt*3);u.walking.value=walk;
    if(hullDetail)hullDetail.visible=C.closed&&!detail&&C.G.uAsm.value>60;
    if(trees.length){const cp=C.cam.position;trees.forEach(o=>{o.visible=(o.position.x*cp.x+o.position.z*cp.z)<-15;});}
    if(orbit){orbit.visible=!detail;orbit.rotation.y=time*.035;markers.forEach(([o,n,r,j])=>{let a=time*(.17+j*.04)+j*2.; n.position.set(Math.cos(a)*r,0,Math.sin(a)*r);n.rotation.set(time*.4,time*.6,0);});}
  }};
})();
