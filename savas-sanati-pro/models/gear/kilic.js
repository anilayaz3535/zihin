/* Şövalye Kılıcı — Gemini ile üretildi. buildKilic(THREE): tutuş noktası orijinde, uç +Y, yassı yüz ±Z. */
export function buildKilic(THREE) {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd9e1eb, metalness: 0.9, roughness: 0.3 });
  const fullerMat = new THREE.MeshStandardMaterial({ color: 0x768496, metalness: 0.92, roughness: 0.36 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.25 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1f3f9e, metalness: 0.08, roughness: 0.6 });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f7aff, emissive: 0x072254, emissiveIntensity: 0.38, metalness: 0.0, roughness: 0.05,
    transmission: 0.9, ior: 1.77, thickness: 0.036,
  });

  const gripPoints = [
    new THREE.Vector2(0.0, -0.055), new THREE.Vector2(0.0155, -0.051), new THREE.Vector2(0.0132, -0.024),
    new THREE.Vector2(0.016, 0.0), new THREE.Vector2(0.0132, 0.024), new THREE.Vector2(0.017, 0.052),
    new THREE.Vector2(0.0, 0.055),
  ];
  const gripGeo = new THREE.LatheGeometry(gripPoints, 24);
  gripGeo.scale(1.16, 1, 0.84);
  group.add(new THREE.Mesh(gripGeo, leatherMat));

  const wrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0175, -0.044, 0.004), new THREE.Vector3(0.0, -0.022, 0.0135), new THREE.Vector3(-0.0175, 0.0, 0.004),
    new THREE.Vector3(0.0, 0.022, -0.0135), new THREE.Vector3(0.0175, 0.044, 0.004),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(wrapCurve, 48, 0.0025, 12, false), goldMat));

  const pommelPoints = [
    new THREE.Vector2(0.0, -0.105), new THREE.Vector2(0.013, -0.102), new THREE.Vector2(0.025, -0.088),
    new THREE.Vector2(0.026, -0.072), new THREE.Vector2(0.017, -0.055), new THREE.Vector2(0.0, -0.053),
  ];
  const pommelGeo = new THREE.LatheGeometry(pommelPoints, 28);
  pommelGeo.scale(1.18, 1, 0.64);
  group.add(new THREE.Mesh(pommelGeo, goldMat));

  const gemGeo = new THREE.OctahedronGeometry(0.013, 2);
  gemGeo.scale(0.95, 1.15, 0.85);
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.set(0, -0.08, 0);
  group.add(gem);

  const guardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.102, 0.084, 0.004), new THREE.Vector3(-0.058, 0.065, 0.002), new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.058, 0.065, 0.002), new THREE.Vector3(0.102, 0.084, 0.004),
  ]);
  const guardGeo = new THREE.TubeGeometry(guardCurve, 36, 0.0108, 16, false);
  guardGeo.scale(1, 1.12, 0.86);
  group.add(new THREE.Mesh(guardGeo, goldMat));

  const bossShape = new THREE.Shape();
  bossShape.moveTo(-0.034, 0.048);
  bossShape.quadraticCurveTo(0, 0.044, 0.034, 0.048);
  bossShape.lineTo(0.038, 0.074);
  bossShape.quadraticCurveTo(0, 0.085, -0.038, 0.074);
  bossShape.closePath();
  const bossGeo = new THREE.ExtrudeGeometry(bossShape, {
    depth: 0.016, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.005, bevelThickness: 0.005,
  });
  bossGeo.translate(0, 0, -0.008);
  group.add(new THREE.Mesh(bossGeo, goldMat));

  const tipL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1, 0.083, 0.004), new THREE.Vector3(-0.111, 0.09, 0.005), new THREE.Vector3(-0.108, 0.099, 0.005),
  ]);
  const tipR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.083, 0.004), new THREE.Vector3(0.111, 0.09, 0.005), new THREE.Vector3(0.108, 0.099, 0.005),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(tipL, 16, 0.0118, 14, false), goldMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(tipR, 16, 0.0118, 14, false), goldMat));

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.026, 0.07);
  bladeShape.lineTo(0.026, 0.07);
  bladeShape.lineTo(0.017, 0.376);
  bladeShape.quadraticCurveTo(0.0115, 0.417, 0, 0.448);
  bladeShape.quadraticCurveTo(-0.0115, 0.417, -0.017, 0.376);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.0032, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.0062, bevelThickness: 0.0056,
  });
  bladeGeo.translate(0, 0, -0.0016);
  group.add(new THREE.Mesh(bladeGeo, steelMat));

  const fullerShape = new THREE.Shape();
  fullerShape.moveTo(-0.0068, 0.076);
  fullerShape.lineTo(0.0068, 0.076);
  fullerShape.lineTo(0.0036, 0.314);
  fullerShape.quadraticCurveTo(0, 0.326, -0.0036, 0.314);
  fullerShape.closePath();
  const fullerGeo = new THREE.ExtrudeGeometry(fullerShape, {
    depth: 0.0148, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.0014, bevelThickness: 0.001,
  });
  fullerGeo.translate(0, 0, -0.0074);
  group.add(new THREE.Mesh(fullerGeo, fullerMat));

  return group;
}
