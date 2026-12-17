/* Şövalye Miğferi — kulak boşluklu, sorguçlu açık yüz miğfer. Kodla kurulur.
   buildMigfer(THREE): birim kafatası küresi (yarıçap 0.5) merkezi orijinde; ileri +X, yukarı +Y, sağ +Z.
   Alın çemberi + ortadan geçen tepe bandı + sorguç; yanlar açık (kulaklar çember ile bant arasından çıkar). */
export function buildMigfer(THREE) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xd3dceb, metalness: 0.92, roughness: 0.24 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.24 });
  const enamel = new THREE.MeshStandardMaterial({ color: 0x2747b8, metalness: 0.55, roughness: 0.35 });
  const gem = new THREE.MeshPhysicalMaterial({ color: 0x46a8ff, emissive: 0x1a6dff, emissiveIntensity: 1.4, roughness: 0.05, transmission: 0.5, ior: 1.7, thickness: 0.05 });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  const by = -0.04; // alın çemberi yüksekliği
  const plate = new THREE.MeshStandardMaterial({ color: 0xd3dceb, metalness: 0.92, roughness: 0.24, side: THREE.DoubleSide });
  // kafatası plakaları (dilimli şövalye miğferi): alın dilimi ve ense dilimi; yan dilimler açık = kulak boşlukları
  // küre açısı: phi = π ön (+X), phi = ±π/2 yanlar (±Z)
  const th1 = Math.acos(by / 0.505);
  const sph = (R, p0, p1, t0, t1) => new THREE.SphereGeometry(R, 20, 10, p0, p1 - p0, t0, t1 - t0);
  const meridian = (R, phi, t0, t1, r) => {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = t0 + (t1 - t0) * i / 12; pts.push(new THREE.Vector3(-R * Math.cos(phi) * Math.sin(t), R * Math.cos(t), R * Math.sin(phi) * Math.sin(t))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 6, false);
  };
  for (const [p0, p1] of [[Math.PI - 0.62, Math.PI + 0.62], [-0.85, 0.85]]) {
    add(sph(0.505, p0, p1, 0.1, th1), plate);
    for (const ph of [p0, p1]) add(meridian(0.511, ph, 0.12, th1, 0.014), gold);
    // perçin sırası
    for (let i = 1; i <= 3; i++) for (const ph of [p0 + 0.09, p1 - 0.09]) {
      const t = 0.35 + (th1 - 0.45) * i / 3;
      add(new THREE.SphereGeometry(0.016, 6, 4), gold, -0.51 * Math.cos(ph) * Math.sin(t), 0.51 * Math.cos(t), 0.51 * Math.sin(ph) * Math.sin(t));
    }
  }

  // alın çemberi (çelik) + altın alt kenar
  add(new THREE.TorusGeometry(0.515, 0.04, 10, 56), steel, 0, by, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.522, 0.014, 8, 56), gold, 0, by - 0.04, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.518, 0.011, 8, 56), gold, 0, by + 0.038, 0, Math.PI / 2);

  // önden arkaya tepe bandı (geniş, yassı) + iki altın kenar
  const band = new THREE.TorusGeometry(0.52, 0.04, 8, 40, Math.PI);
  band.scale(1, 1, 2.0);
  add(band, steel, 0, by, 0);
  for (const s of [1, -1]) add(new THREE.TorusGeometry(0.528, 0.011, 6, 40, Math.PI), gold, 0, by, s * 0.078);

  // sorguç: tepe bandının üstünde geriye süpürülen mavi mineli yüzgeç, altın kenarlı
  const fin = new THREE.Shape(), top = [], R0 = 0.55;
  for (let i = 0; i <= 16; i++) {
    const a = THREE.MathUtils.degToRad(70 + i * 6.5), h = 0.17 * Math.sin(Math.PI * Math.min(1, i / 13)) + (i > 12 ? (i - 12) * 0.035 : 0);
    top.push([Math.cos(a) * (R0 + h), by + Math.sin(a) * (R0 + h)]);
  }
  fin.moveTo(Math.cos(THREE.MathUtils.degToRad(70)) * R0, by + Math.sin(THREE.MathUtils.degToRad(70)) * R0);
  for (const [x, y] of top) fin.lineTo(x, y);
  for (let i = 16; i >= 0; i--) { const a = THREE.MathUtils.degToRad(70 + i * 6.5); fin.lineTo(Math.cos(a) * R0, by + Math.sin(a) * R0); }
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 4 });
  fg.translate(0, 0, -0.015);
  add(fg, enamel);
  const edge = new THREE.CatmullRomCurve3(top.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  add(new THREE.TubeGeometry(edge, 40, 0.02, 6, false), gold);

  // alın süsü: altın kalkan + parlayan kristal + iki küçük kanat
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 6), gold, 0.535, by + 0.01, 0, 0, 0, Math.PI / 2);
  const c = add(new THREE.OctahedronGeometry(0.055, 0), gem, 0.565, by + 0.01, 0);
  c.scale.set(0.5, 1.25, 0.85); c.userData.glow = 1;
  // ense koruması: arkada kavisli plaka
  const neck = new THREE.CylinderGeometry(0.535, 0.58, 0.2, 20, 1, true, Math.PI * 0.5 - 0.95 + Math.PI, 1.9);
  add(neck, steel, 0, by - 0.13, 0);
  add(new THREE.TorusGeometry(0.58, 0.012, 6, 20, 1.9), gold, 0, by - 0.23, 0, Math.PI / 2, 0, Math.PI - 0.95);
  return g;
}
