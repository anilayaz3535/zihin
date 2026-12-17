/* Şövalye Tacı — kristal taşlı altın taç. Kodla kurulur.
   buildTac(THREE): birim kafatası küresi (yarıçap 0.5) merkezi orijinde; ileri +X, yukarı +Y, sağ +Z.
   Sivri uçlar önde ve arkada; yanlar alçak (kulaklara yer kalır). */
export function buildTac(THREE) {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xf4b62a, metalness: 1.0, roughness: 0.22 });
  const goldD = new THREE.MeshStandardMaterial({ color: 0xc98a12, metalness: 1.0, roughness: 0.3 });
  const ruby = new THREE.MeshPhysicalMaterial({ color: 0xff3a52, emissive: 0xd0102a, emissiveIntensity: 1.3, roughness: 0.05, transmission: 0.45, ior: 1.75, thickness: 0.04 });
  const sapph = new THREE.MeshPhysicalMaterial({ color: 0x46a8ff, emissive: 0x1a6dff, emissiveIntensity: 1.3, roughness: 0.05, transmission: 0.45, ior: 1.75, thickness: 0.04 });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  const by = 0.02, R = 0.5;

  // taç bandı: hafif konik altın şerit + iki kenar halkası
  add(new THREE.CylinderGeometry(R + 0.005, R + 0.025, 0.11, 48, 1, true), gold, 0, by, 0);
  add(new THREE.TorusGeometry(R + 0.027, 0.014, 8, 48), goldD, 0, by - 0.055, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(R + 0.008, 0.012, 8, 48), goldD, 0, by + 0.055, 0, Math.PI / 2);

  // uçlar: önde büyük, yanlarda kısalan; tam yanlarda (kulak hizası) uç yok
  const spike = (h, w) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0); s.quadraticCurveTo(-w * 0.35, h * 0.45, 0, h); s.quadraticCurveTo(w * 0.35, h * 0.45, w, 0); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.006, bevelThickness: 0.006 });
    geo.translate(0, 0, -0.007);
    return geo;
  };
  const spikes = [[0, 0.24, 0.07], [0.5, 0.15, 0.055], [-0.5, 0.15, 0.055], [0.95, 0.1, 0.045], [-0.95, 0.1, 0.045],
    [Math.PI, 0.17, 0.06], [Math.PI - 0.55, 0.12, 0.05], [Math.PI + 0.55, 0.12, 0.05]];
  for (const [a, h, w] of spikes) {
    const x = Math.cos(a) * (R + 0.012), z = Math.sin(a) * (R + 0.012);
    add(spike(h, w), gold, x, by + 0.05, z, 0, -a + Math.PI / 2, 0);
    // uç başlarında küçük inci
    add(new THREE.SphereGeometry(0.018, 10, 8), goldD, Math.cos(a) * (R + 0.014), by + 0.05 + h, Math.sin(a) * (R + 0.014));
  }
  // bant üstünde parlayan taşlar: önde büyük yakut, çevrede yakut/safir sırası
  const big = add(new THREE.OctahedronGeometry(0.055, 0), ruby, R + 0.035, by + 0.005, 0);
  big.scale.set(0.45, 1.2, 0.85); big.userData.glow = 1;
  add(new THREE.TorusGeometry(0.055, 0.01, 6, 20), goldD, R + 0.03, by + 0.005, 0, 0, Math.PI / 2);
  for (let i = 1; i < 12; i++) {
    const a = i * Math.PI * 2 / 12; if (Math.abs(Math.sin(a)) > 0.97) continue;
    const m = add(new THREE.OctahedronGeometry(0.022, 0), i % 2 ? sapph : ruby, Math.cos(a) * (R + 0.03), by, Math.sin(a) * (R + 0.03), 0, -a, 0);
    m.scale.set(0.5, 1.1, 1); m.userData.glow = 1;
  }
  return g;
}
