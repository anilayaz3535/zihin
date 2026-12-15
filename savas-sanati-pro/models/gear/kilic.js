/* Şövalye Kılıcı — Gemini ile üretildi. buildKilic(THREE): tutuş noktası orijinde, uç +Y, yassı yüz ±Z. */
export function buildKilic(THREE) {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.9, roughness: 0.3 });
  const fullerMat = new THREE.MeshStandardMaterial({ color: 0x7e8c9e, metalness: 0.92, roughness: 0.36 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.25 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1f3f9e, metalness: 0.08, roughness: 0.58 });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d78ff, emissive: 0x061f4d, emissiveIntensity: 0.35, metalness: 0.0, roughness: 0.06,
    transmission: 0.9, ior: 1.77, thickness: 0.035,
  });

  const gripProfile = [
    new THREE.Vector2(0.0, -0.056), new THREE.Vector2(0.015, -0.052), new THREE.Vector2(0.013, -0.024),
    new THREE.Vector2(0.0155, 0.0), new THREE.Vector2(0.013, 0.024), new THREE.Vector2(0.0165, 0.054),
    new THREE.Vector2(0.0, 0.056),
  ];
  const gripGeo = new THREE.LatheGeometry(gripProfile, 24);
  gripGeo.scale(1.12, 1, 0.86);
  group.add(new THREE.Mesh(gripGeo, leatherMat));

  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.016, -0.046, 0.004), new THREE.Vector3(0.0, -0.023, 0.014), new THREE.Vector3(-0.016, 0.0, 0.004),
    new THREE.Vector3(0.0, 0.023, -0.014), new THREE.Vector3(0.016, 0.046, 0.004),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 48, 0.0026, 12, false), goldMat));

  const pommelProfile = [
    new THREE.Vector2(0.0, -0.104), new THREE.Vector2(0.012, -0.101), new THREE.Vector2(0.024, -0.088),
    new THREE.Vector2(0.025, -0.072), new THREE.Vector2(0.0165, -0.056), new THREE.Vector2(0.0, -0.054),
  ];
  const pommelGeo = new THREE.LatheGeometry(pommelProfile, 28);
  pommelGeo.scale(1.15, 1, 0.65);
  group.add(new THREE.Mesh(pommelGeo, goldMat));

  const gemGeo = new THREE.OctahedronGeometry(0.0125, 2);
  gemGeo.scale(0.95, 1.15, 0.85);
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.set(0, -0.08, 0);
  group.add(gem);

  const guardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.098, 0.08, 0), new THREE.Vector3(-0.056, 0.064, 0), new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.056, 0.064, 0), new THREE.Vector3(0.098, 0.08, 0),
  ]);
  const guardGeo = new THREE.TubeGeometry(guardCurve, 36, 0.0105, 16, false);
  guardGeo.scale(1, 1.12, 0.85);
  group.add(new THREE.Mesh(guardGeo, goldMat));

  const bossShape = new THREE.Shape();
  bossShape.moveTo(-0.032, 0.048);
  bossShape.quadraticCurveTo(0, 0.044, 0.032, 0.048);
  bossShape.lineTo(0.036, 0.073);
  bossShape.quadraticCurveTo(0, 0.084, -0.036, 0.073);
  bossShape.closePath();
  const bossGeo = new THREE.ExtrudeGeometry(bossShape, {
    depth: 0.016, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.005, bevelThickness: 0.005,
  });
  bossGeo.translate(0, 0, -0.008);
  group.add(new THREE.Mesh(bossGeo, goldMat));

  const tipCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.096, 0.079, 0), new THREE.Vector3(-0.106, 0.085, 0), new THREE.Vector3(-0.103, 0.094, 0),
  ]);
  const tipCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.096, 0.079, 0), new THREE.Vector3(0.106, 0.085, 0), new THREE.Vector3(0.103, 0.094, 0),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(tipCurveL, 16, 0.0115, 14, false), goldMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(tipCurveR, 16, 0.0115, 14, false), goldMat));

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.025, 0.07);
  bladeShape.lineTo(0.025, 0.07);
  bladeShape.lineTo(0.0165, 0.375);
  bladeShape.quadraticCurveTo(0.011, 0.416, 0, 0.446);
  bladeShape.quadraticCurveTo(-0.011, 0.416, -0.0165, 0.375);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.003, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.006, bevelThickness: 0.0055,
  });
  bladeGeo.translate(0, 0, -0.0015);
  group.add(new THREE.Mesh(bladeGeo, steelMat));

  const fullerShape = new THREE.Shape();
  fullerShape.moveTo(-0.0065, 0.076);
  fullerShape.lineTo(0.0065, 0.076);
  fullerShape.lineTo(0.0035, 0.312);
  fullerShape.quadraticCurveTo(0, 0.324, -0.0035, 0.312);
  fullerShape.closePath();
  const fullerGeo = new THREE.ExtrudeGeometry(fullerShape, {
    depth: 0.0144, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.0014, bevelThickness: 0.001,
  });
  fullerGeo.translate(0, 0, -0.0072);
  group.add(new THREE.Mesh(fullerGeo, fullerMat));

  return group;
}
