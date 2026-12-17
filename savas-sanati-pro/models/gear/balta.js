/* Şövalye Savaş Baltası — Gemini ile üretildi. buildBalta(THREE): tutuş noktası orijinde, baş +Y, ağız +X, yassı yüz ±Z. */
export function buildBalta(THREE) {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xd9e1eb, metalness: 0.9, roughness: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.25 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b2412, metalness: 0.05, roughness: 0.7 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x1f3f9e, metalness: 0.05, roughness: 0.6 });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f7aff, metalness: 0.0, roughness: 0.08, transmission: 0.9,
    ior: 1.77, thickness: 0.03, emissive: 0x072254, emissiveIntensity: 0.55
  });

  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
  };

  // Sap (y = -0.10 .. 0.455) ve üst taç ucu
  add(new THREE.CylinderGeometry(0.0125, 0.014, 0.555, 24), wood, 0, 0.1775, 0);
  const finial = new THREE.LatheGeometry([
    new THREE.Vector2(0.013, 0), new THREE.Vector2(0.015, 0.008),
    new THREE.Vector2(0.008, 0.022), new THREE.Vector2(0.0001, 0.032)
  ], 20);
  add(finial, gold, 0, 0.43, 0);

  // Tutuş bölgesi (y = -0.06 .. +0.06) mavi deri ve spiral altın tel
  add(new THREE.CylinderGeometry(0.0148, 0.0148, 0.12, 24), leather, 0, 0, 0);
  const wirePts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, a = t * Math.PI * 10;
    wirePts.push(new THREE.Vector3(Math.cos(a) * 0.0153, -0.056 + t * 0.112, Math.sin(a) * 0.0153));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 48, 0.0014, 8, false), gold);

  // Sap üzerindeki ince altın halkalar
  const ringGeo = new THREE.TorusGeometry(0.0146, 0.0022, 12, 28);
  for (const ry of [-0.062, 0.062, 0.165, 0.275]) {
    add(ringGeo, gold, 0, ry, 0, Math.PI / 2, 0, 0);
  }

  // Alt topuz (pommel) ve mavi taş (alt uç y = -0.12)
  const pommel = new THREE.LatheGeometry([
    new THREE.Vector2(0.0001, -0.12), new THREE.Vector2(0.012, -0.114),
    new THREE.Vector2(0.019, -0.102), new THREE.Vector2(0.014, -0.088),
    new THREE.Vector2(0.0001, -0.084)
  ], 24);
  add(pommel, gold);
  add(new THREE.OctahedronGeometry(0.0075, 0), gemMat, 0, -0.102, 0.016, 0.3, 0, 0);
  add(new THREE.OctahedronGeometry(0.0075, 0), gemMat, 0, -0.102, -0.016, -0.3, 0, 0);

  // Sakallı (bearded) şövalye bıçağı (+X keskin yay, y = 0.25 .. 0.455)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.014, 0.425);
  bladeShape.bezierCurveTo(0.065, 0.422, 0.118, 0.435, 0.156, 0.452);
  bladeShape.bezierCurveTo(0.174, 0.402, 0.174, 0.312, 0.152, 0.252);
  bladeShape.bezierCurveTo(0.126, 0.268, 0.106, 0.295, 0.104, 0.326);
  bladeShape.bezierCurveTo(0.076, 0.336, 0.044, 0.342, 0.014, 0.342);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0035, bevelSegments: 4, curveSegments: 28
  });
  bladeGeo.translate(0, 0, -0.003);
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (x > 0.105) {
      const k = Math.max(0.06, 1 - ((x - 0.105) / 0.069) * 0.92);
      pos.setZ(i, z * k);
    }
  }
  bladeGeo.computeVertexNormals();
  add(bladeGeo, steel);

  // Ağza paralel altın kakma şerit (ön ve arka yüz)
  for (const zSign of [1, -1]) {
    const inlay = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.126, 0.432, zSign * 0.0046),
      new THREE.Vector3(0.141, 0.382, zSign * 0.0036),
      new THREE.Vector3(0.140, 0.325, zSign * 0.0036),
      new THREE.Vector3(0.127, 0.278, zSign * 0.0045)
    ]), 28, 0.0016, 8, false);
    add(inlay, gold);
  }

  // Arka tarafta sivri mahmuz çıkıntı (x = -0.07)
  const spikeShape = new THREE.Shape();
  spikeShape.moveTo(-0.014, 0.402);
  spikeShape.quadraticCurveTo(-0.044, 0.394, -0.070, 0.384);
  spikeShape.quadraticCurveTo(-0.044, 0.372, -0.014, 0.364);
  spikeShape.closePath();
  const spikeGeo = new THREE.ExtrudeGeometry(spikeShape, {
    depth: 0.006, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.0025, bevelSegments: 3
  });
  spikeGeo.translate(0, 0, -0.003);
  add(spikeGeo, steel);

  // Soket, altın halkalar ve merkez mavi safir taş
  add(new THREE.CylinderGeometry(0.021, 0.022, 0.095, 24), steel, 0, 0.383, 0);
  const sockRing = new THREE.TorusGeometry(0.0225, 0.0028, 12, 28);
  add(sockRing, gold, 0, 0.428, 0, Math.PI / 2, 0, 0);
  add(sockRing, gold, 0, 0.338, 0, Math.PI / 2, 0, 0);
  for (const zSign of [1, -1]) {
    add(new THREE.TorusGeometry(0.013, 0.0024, 10, 24), gold, 0, 0.383, zSign * 0.0215);
    const gem = add(new THREE.OctahedronGeometry(0.011, 1), gemMat, 0, 0.383, zSign * 0.023);
    gem.scale.set(0.85, 1.15, 0.55);
  }

  // --- Epik sürüm (ateş elementi): parlayan rün kakması, büyük ateş kristali, altın boynuzlar ---
  const fire = new THREE.MeshStandardMaterial({ color: 0xffd0a0, emissive: 0xff5a14, emissiveIntensity: 2.4, metalness: 0.3, roughness: 0.4 });
  const ember = new THREE.MeshPhysicalMaterial({ color: 0xff7a30, emissive: 0xff3a08, emissiveIntensity: 1.5, metalness: 0, roughness: 0.06, transmission: 0.5, ior: 1.7, thickness: 0.03 });
  const glow = m => { m.userData.glow = 1; return m; };
  for (const zSign of [1, -1]) {
    // ağza paralel ikinci (ateş) rün hattı
    glow(add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.112, 0.428, zSign * 0.0052), new THREE.Vector3(0.125, 0.382, zSign * 0.0046),
      new THREE.Vector3(0.124, 0.33, zSign * 0.0046), new THREE.Vector3(0.113, 0.29, zSign * 0.0052)
    ]), 24, 0.0017, 6, false), fire));
    // bıçak gövdesinde rün çentikleri
    for (const [x, y, r] of [[0.07, 0.4, 0.4], [0.082, 0.37, -0.4], [0.07, 0.345, 0.4]]) {
      glow(add(new THREE.BoxGeometry(0.014, 0.003, 0.0016), fire, x, y, zSign * 0.0062, 0, 0, r));
    }
    // soket kristalini büyüt: ateş çekirdeği
    const c = glow(add(new THREE.OctahedronGeometry(0.019, 0), ember, 0, 0.383, zSign * 0.03));
    c.scale.set(0.8, 1.25, 0.5);
    add(new THREE.TorusGeometry(0.019, 0.0032, 8, 24), gold, 0, 0.383, zSign * 0.028);
  }
  return group;
}
