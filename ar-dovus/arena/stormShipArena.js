// SABİT ARENA: fırtınalı denizde korsan gemisi güvertesi (gemi modeli + deniz + gökyüzü + yağmur + şimşek + fenerler)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SHIP_K = 22;          // model → dünya ölçeği (ön güverteye 2.6 yarıçaplı arena sığar)
const DECK_Z = 0.23;        // modelde arenanın ortası (ön güverte)
const DECK_Y = -0.1;        // güverte tahtaları arena yüzeyinin hemen altında
const SEA_Y = -1.25;
const HULL_L = [[-.138, -.21], [-.165, -.15], [-.168, -.11], [-.186, -.05], [-.168, -.01], [-.174, .05], [-.181, .11], [-.194, .19], [-.2, .23], [-.224, .26], [-.231, .3], [-.207, .33], [-.17, .37], [-.142, .41], [-.113, .45], [-.09, .475]];
const HULL_R = [[-.004, .475], [.018, .43], [.095, .41], [.17, .39], [.205, .37], [.213, .33], [.229, .3], [.223, .255], [.2, .23], [.195, .19], [.182, .11], [.173, .05], [.167, -.01], [.178, -.05], [.165, -.11], [.162, -.15], [.136, -.21]];
const LAMPS = [[-.182, .047, .112], [.182, .047, .112], [-.034, .052, -.225], [.034, .052, -.225]];

const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;
const HORIZON = 'vec3(.23,.29,.35)';

export function createStormShipArena({ scene, glbUrl, scale = 1, position = new THREE.Vector3(), rainCount = 900, onThunder = null }) {
  const root = new THREE.Group(); root.name = 'SABIT_ARENA'; root.position.copy(position); root.scale.setScalar(scale); scene.add(root);
  const deckGroup = new THREE.Group(); root.add(deckGroup);
  const env = new THREE.Group(); root.add(env); // deniz + gök: gemi sabit kalır, ufuk sallanır (dövüş alanı oynamaz)
  const trash = []; const keep = o => { trash.push(o); return o; };
  const uT = { value: 0 }, uF = { value: 0 };

  /* ışık: soğuk fırtına göğü + arkadan ay */
  const sky = new THREE.HemisphereLight(0x9fc0e6, 0x2b2620, .7); root.add(sky);
  const moon = new THREE.DirectionalLight(0xbfd6ff, 1.0); moon.position.set(5, 9, -6); root.add(moon, moon.target);

  /* gökyüzü */
  const skyMat = keep(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uT, uF },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vD; uniform float uT,uF; ${NOISE}
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.0); vec2 p=d.xz/(y+.16);
        float n=fbm(p*.9+vec2(uT*.035,uT*.012)), m=fbm(p*2.1-vec2(uT*.05,0.)+n);
        float c=smoothstep(.25,.8,n*.65+m*.45);
        vec3 col=mix(vec3(.045,.06,.085),vec3(.27,.32,.38),c);
        col=mix(${HORIZON},col,smoothstep(0.0,.3,y));
        float glow=exp(-pow(distance(d.xz,vec2(.32,-.9))*1.5,2.0));
        col+=vec3(.55,.62,.8)*uF*(.25+glow*1.3)*(.35+c);
        gl_FragColor=vec4(col,1.0); }`
  }));
  const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(46, 32, 20)), skyMat); dome.renderOrder = -10; dome.frustumCulled = false; env.add(dome);

  /* deniz */
  const seaGeo = keep(new THREE.RingGeometry(1.5, 45.5, 96, 60)); seaGeo.rotateX(-Math.PI / 2);
  { const p = seaGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = Math.pow(Math.max(0, r - 1.5) / 44, 1.7) * 44 + 1.5; p.setX(i, x / r * k); p.setZ(i, z / r * k); } } // yakında sık, uzakta seyrek örgü
  const seaMat = keep(new THREE.ShaderMaterial({
    uniforms: { uT, uF },
    vertexShader: `uniform float uT; varying vec3 vP; varying vec3 vN; varying float vH;
      void wave(vec2 d,float k,float a,float s,vec2 p,inout float h,inout vec2 g){ float f=dot(d,p)*k+uT*s; float e=exp(sin(f)-1.0); h+=a*e; g+=a*e*cos(f)*k*d; }
      void main(){ vec3 p=position; float h=0.; vec2 g=vec2(0.);
        wave(normalize(vec2(1.,.35)),.55,.95,1.35,p.xz,h,g); wave(normalize(vec2(.6,-1.)),.9,.5,1.7,p.xz,h,g);
        wave(normalize(vec2(-.3,1.)),1.7,.24,2.3,p.xz,h,g); wave(normalize(vec2(1.,.9)),3.1,.1,3.2,p.xz,h,g);
        p.y+=h-.45; vP=p; vN=normalize(vec3(-g.x,1.,-g.y)); vH=h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform float uT,uF; varying vec3 vP; varying vec3 vN; varying float vH; ${NOISE}
      void main(){ vec2 q=vP.xz; float r=length(q);
        float a=vn(q*3.0+uT*.9),b=vn(q*3.0+vec2(5.2,1.3)-uT*.8);
        vec3 n=normalize(vN+vec3(a-.5,0.,b-.5)*.55*exp(-r*.05));
        vec3 v=normalize(cameraPosition-vP); float fr=pow(1.0-max(dot(n,v),0.0),4.0);
        vec3 col=mix(vec3(.018,.05,.066),vec3(.05,.125,.145),smoothstep(.1,1.4,vH));
        col=mix(col,vec3(.27,.33,.39),fr*.75);
        vec3 l=normalize(vec3(.4,.55,-.75)); col+=vec3(.6,.7,.85)*pow(max(dot(reflect(-l,n),v),0.),60.)*.5;
        float f=fbm(q*1.6+vec2(uT*.25,-uT*.1)); float foam=smoothstep(.95,1.6,vH+f*.75)*smoothstep(.38,.62,f);
        col=mix(col,vec3(.62,.7,.75),foam*.75);
        col+=vec3(.3,.36,.45)*uF*(.25+fr);
        col=mix(col,${HORIZON}+vec3(.2,.23,.3)*uF,smoothstep(14.,44.,r));
        gl_FragColor=vec4(col,1.0); }`
  }));
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.position.y = SEA_Y; sea.frustumCulled = false; env.add(sea);

  /* gövde: modelin güvertesi altta kesik; suya kadar koyu ahşap gövde */
  {
    const pts = HULL_L.concat(HULL_R).map(([x, z]) => new THREE.Vector2(x * SHIP_K * .985, -(z - DECK_Z) * SHIP_K));
    const g = keep(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 2.6, bevelEnabled: false })); g.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(g, keep(new THREE.MeshStandardMaterial({ color: 0x0e0b09, roughness: 1 }))); hull.position.y = DECK_Y - 2.9; deckGroup.add(hull);
  }

  /* fener ışıltıları */
  const lamps = [];
  {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,225,160,1)'); r.addColorStop(.18, 'rgba(255,170,70,.7)'); r.addColorStop(.5, 'rgba(255,120,30,.18)'); r.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
    LAMPS.forEach(([x, y, z], i) => { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); s.position.set(x * SHIP_K, y * SHIP_K + DECK_Y, (z - DECK_Z) * SHIP_K); s.userData.b = i < 2 ? 1.5 : 1.2; deckGroup.add(s); lamps.push(s); });
  }

  /* yağmur: tüm hareket ekran kartında */
  {
    const g = keep(new THREE.BufferGeometry()), a = new Float32Array(rainCount * 6), e = new Float32Array(rainCount * 2);
    for (let i = 0; i < rainCount; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const m = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uF },
      vertexShader: `attribute float e; uniform float uT; varying float vA; void main(){ float sp=.85+fract(position.x*91.7)*.4; float y=1.0-fract(position.y+uT*sp*1.15);
        vec3 p=vec3((position.x-.5)*22.,y*12.-1.2,(position.z-.5)*20.+1.); p.x+=-p.y*.2; p+=vec3(-.13,.62,0.)*e*(.5+sp*.5); vA=mix(.42,.05,e); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
      fragmentShader: 'uniform float uF; varying float vA; void main(){ gl_FragColor=vec4(vec3(.72,.8,.9)+uF*.3,vA*(1.0+uF)); }' }));
    const rain = new THREE.LineSegments(g, m); rain.frustumCulled = false; rain.renderOrder = 20; root.add(rain);
  }

  /* gemi modeli */
  let dead = false;
  const drop = o => o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m.material[k]) m.material[k].dispose(); m.material.dispose(); } });
  let ship = null;
  const ready = new GLTFLoader().loadAsync(glbUrl).then(g => {
    if (dead) { drop(g.scene); return; }
    ship = g.scene; const w = new THREE.Group(); w.scale.setScalar(SHIP_K); w.position.set(0, DECK_Y, -DECK_Z * SHIP_K); w.add(ship); deckGroup.add(w);
    ship.traverse(m => { if (m.isMesh) { m.material.side = THREE.DoubleSide; m.material.color.setRGB(.86, .84, .82); if (m.material.map) m.material.map.anisotropy = 4; m.updateMatrixWorld(); } });
  });

  let next = 3 + Math.random() * 4, flash = 0, second = 0;
  const api = {
    root, deckGroup, ready, get flash() { return flash; },
    strike(k = 1) { flash = k; second = .11 + Math.random() * .1; if (onThunder) onThunder(k); },
    update(dt, t) {
      uT.value = t;
      env.rotation.z = Math.sin(t * .62) * .028; env.rotation.x = Math.sin(t * .47 + 1) * .014; sea.position.y = SEA_Y + Math.sin(t * .8) * .1;
      next -= dt; if (next <= 0) { next = 6 + Math.random() * 9; api.strike(.7 + Math.random() * .3); }
      if (second > 0) { second -= dt; if (second <= 0) flash = Math.max(flash, .8); }
      flash = Math.max(0, flash - dt * (flash > .3 ? 5 : 1.4)); uF.value = flash;
      sky.intensity = .7 + flash * 2.2; moon.intensity = 1.0 + flash * 2.5;
      lamps.forEach((s, i) => { s.scale.setScalar(s.userData.b * (.9 + .1 * Math.sin(t * 9 + i * 2) + .06 * Math.sin(t * 23 + i))); });
    },
    dispose() { dead = true; scene.remove(root); trash.forEach(o => o.dispose()); if (ship) drop(ship); }
  };
  return api;
}
