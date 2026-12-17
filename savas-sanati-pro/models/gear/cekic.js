/* Şövalye Savaş Çekici (buz elementi) — kodla kurulur. buildCekic(THREE): tutuş noktası orijinde, sap +Y,
   vuruş yüzü +X, arka diken −X, yassı yanlar ±Z. userData.glow taşıyan parçalar oyunda nabız gibi parlar. */
export function buildCekic(THREE) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9d6e6, metalness: 0.92, roughness: 0.26 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b3446, metalness: 0.85, roughness: 0.38 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.24 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x1f3f9e, metalness: 0.05, roughness: 0.6 });
  const ice = new THREE.MeshPhysicalMaterial({ color: 0x7fe0ff, emissive: 0x1aa8ff, emissiveIntensity: 1.4, metalness: 0, roughness: 0.06, transmission: 0.6, ior: 1.6, thickness: 0.03 });
  const rune = new THREE.MeshStandardMaterial({ color: 0x9ff0ff, emissive: 0x38c8ff, emissiveIntensity: 2.2, metalness: 0.2, roughness: 0.4 });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  const glow = m => { m.userData.glow = 1; return m; };

  // sap, tutuş ve topuz
  add(new THREE.CylinderGeometry(0.0125, 0.0135, 0.5, 20), dark, 0, 0.15, 0);
  add(new THREE.CylinderGeometry(0.0149, 0.0149, 0.12, 20), leather);
  const wire = [];
  for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * Math.PI * 10; wire.push(new THREE.Vector3(Math.cos(a) * 0.0154, -0.056 + t * 0.112, Math.sin(a) * 0.0154)); }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 44, 0.0014, 6, false), gold);
  const ring = new THREE.TorusGeometry(0.0148, 0.0024, 8, 24);
  for (const y of [-0.062, 0.062, 0.2]) add(ring, gold, 0, y, 0, Math.PI / 2);
  // sapın üst kısmında parlayan buz rün bilezikleri
  for (const y of [0.24, 0.285]) glow(add(new THREE.TorusGeometry(0.0142, 0.0032, 8, 24), rune, 0, y, 0, Math.PI / 2));
  add(new THREE.LatheGeometry([new THREE.Vector2(0.0001, -0.125), new THREE.Vector2(0.014, -0.118), new THREE.Vector2(0.021, -0.1), new THREE.Vector2(0.015, -0.085), new THREE.Vector2(0.0001, -0.082)], 20), gold);
  glow(add(new THREE.OctahedronGeometry(0.009, 0), ice, 0, -0.103, 0.017, 0.3));
  glow(add(new THREE.OctahedronGeometry(0.009, 0), ice, 0, -0.103, -0.017, -0.3));

  // çekiç başı: sekizgen gövde X boyunca
  const headY = 0.405;
  add(new THREE.CylinderGeometry(0.047, 0.047, 0.15, 8), steel, 0.012, headY, 0, 0, 0, Math.PI / 2);
  // vuruş yüzü: kalın altın çerçeve + çelik başlık
  add(new THREE.CylinderGeometry(0.054, 0.05, 0.022, 8), steel, 0.098, headY, 0, 0, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.052, 0.0055, 8, 8), gold, 0.088, headY, 0, 0, Math.PI / 2, Math.PI / 8);
  add(new THREE.TorusGeometry(0.052, 0.0055, 8, 8), gold, -0.062, headY, 0, 0, Math.PI / 2, Math.PI / 8);
  // arka diken
  add(new THREE.ConeGeometry(0.032, 0.085, 8), steel, -0.105, headY, 0, 0, 0, Math.PI / 2);
  add(new THREE.TorusGeometry(0.034, 0.004, 8, 16), gold, -0.07, headY, 0, 0, Math.PI / 2);
  // üst diken
  add(new THREE.ConeGeometry(0.016, 0.08, 8), steel, 0.012, headY + 0.085, 0);
  add(new THREE.TorusGeometry(0.018, 0.0035, 8, 16), gold, 0.012, headY + 0.05, 0, Math.PI / 2);
  // soket: sapı başa bağlayan altın bilezik
  add(new THREE.CylinderGeometry(0.02, 0.024, 0.06, 16), gold, 0, 0.345, 0);

  // yanlarda büyük buz kristali çekirdek + altın yuva
  for (const s of [1, -1]) {
    const c = glow(add(new THREE.OctahedronGeometry(0.03, 0), ice, 0.012, headY, s * 0.044));
    c.scale.set(0.9, 1.25, 0.55);
    add(new THREE.TorusGeometry(0.031, 0.0045, 8, 24), gold, 0.012, headY, s * 0.045);
    // kristalden yayılan rün ışınları
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      glow(add(new THREE.BoxGeometry(0.0025, 0.022, 0.0025), rune, 0.012 + Math.cos(a) * 0.043, headY + Math.sin(a) * 0.043, s * 0.041, 0, 0, a + Math.PI / 2));
    }
  }

  // başın iki yanında katmanlı altın kanat plakaları (vuruş yüzüne doğru incelir)
  for (const s of [1, -1]) {
    const w = new THREE.Shape();
    w.moveTo(-0.055, 0.0); w.lineTo(-0.005, 0.0); w.lineTo(-0.02, 0.018); w.lineTo(-0.045, 0.034); w.lineTo(-0.07, 0.03); w.closePath();
    const wg = new THREE.ExtrudeGeometry(w, { depth: 0.004, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.002, bevelThickness: 0.002 });
    const m = add(wg, gold, 0.0, headY + 0.034, s * 0.047 - (s < 0 ? 0.004 : 0));
    const m2 = add(wg, gold, 0.0, headY - 0.034, s * 0.047 - (s < 0 ? 0.004 : 0), Math.PI, 0, 0);
  }
  return g;
}
