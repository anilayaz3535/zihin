/* Şövalye Zırhı — kanatlı katmanlı omuzluklar ve parlayan kolçaklar. Kodla kurulur.
   buildZirh(THREE) iki şablon döndürür (oyun her kola ayrı kopyalar):
   - 'omuz': sağ omuzluk. Birim = üst kol yarıçapı. Orijin omuz ekleminde, +Z kol boyunca dışa, +Y yukarı, +X ileri.
   - 'kolcak': kolçak. Birim = ön kol yarıçapı. +Y dirsekten bileğe, +X ileri. */
export function buildZirh(THREE) {
  const root = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xd3dceb, metalness: 0.92, roughness: 0.25, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2b224, metalness: 1.0, roughness: 0.24 });
  const enamel = new THREE.MeshStandardMaterial({ color: 0x2747b8, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide });
  const rune = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x3aa8ff, emissiveIntensity: 2.3, metalness: 0.2, roughness: 0.4 });
  const gem = new THREE.MeshPhysicalMaterial({ color: 0x46a8ff, emissive: 0x1a6dff, emissiveIntensity: 1.4, roughness: 0.05, transmission: 0.45, ior: 1.7, thickness: 0.3 });
  const mk = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  /* ---------- omuzluk ---------- */
  const om = new THREE.Group(); om.name = 'omuz'; root.add(om);
  // ana kubbe: yalnız dış yarı (iç taraf boyna/göğse girmez)
  const dome = new THREE.SphereGeometry(1.75, 24, 10, -0.35, Math.PI + 0.7, 0, Math.PI * 0.52);
  dome.scale(1, 0.78, 1);
  mk(om, dome, steel, 0, -0.15, 0.55);
  // kubbe kenarında altın şerit
  const rim = new THREE.TorusGeometry(1.75, 0.08, 6, 24, Math.PI + 0.7);
  mk(om, rim, gold, 0, -0.15 - 0.06, 0.55, Math.PI / 2, 0, -0.35 - Math.PI / 2 + Math.PI / 2);
  // katmanlı lameller: kol boyunca küçülen yarım halkalar (üst yarıyı örter)
  for (const [z, r, len] of [[1.75, 1.5, 0.55], [2.25, 1.32, 0.5]]) {
    mk(om, new THREE.CylinderGeometry(r, r, len, 20, 1, true, Math.PI - 1.35, 2.7), steel, 0, 0, z, Math.PI / 2);
    mk(om, new THREE.TorusGeometry(r + 0.02, 0.06, 6, 20, 2.7), gold, 0, 0, z + len / 2, 0, 0, Math.PI / 2 - 1.35);
  }
  // mavi mine arma plakası + parlayan kristal
  const plate = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 6);
  mk(om, plate, gold, 0.3, 1.2, 0.95, 0.35, 0, 0.35);
  mk(om, new THREE.CylinderGeometry(0.42, 0.42, 0.14, 6), enamel, 0.3, 1.22, 0.95, 0.35, 0, 0.35);
  const c = mk(om, new THREE.OctahedronGeometry(0.28, 0), gem, 0.34, 1.33, 0.98);
  c.userData.glow = 1;
  // kanat: kubbenin üstünden yukarı-dışa açılan tüy katmanlı altın kanat (başa doğru değil)
  const w = new THREE.Shape();
  w.moveTo(0.35, 1.05); w.quadraticCurveTo(1.3, 1.1, 2.5, 2.05); w.lineTo(2.1, 1.92); w.lineTo(2.25, 2.3);
  w.quadraticCurveTo(1.7, 1.85, 1.45, 1.9); w.lineTo(1.55, 2.15); w.quadraticCurveTo(1.0, 1.65, 0.45, 1.55); w.closePath();
  const wg = new THREE.ExtrudeGeometry(w, { depth: 0.1, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.05, bevelThickness: 0.05 });
  wg.translate(0, 0, -0.05);
  mk(om, wg, gold, -0.25, 0, 0, 0, -Math.PI / 2, 0);

  /* ---------- kolçak ---------- */
  const kc = new THREE.Group(); kc.name = 'kolcak'; root.add(kc);
  mk(kc, new THREE.CylinderGeometry(1.04, 1.2, 2.1, 22, 1, true), steel);
  // altın sırtlar ve dirsek tarafında sivri kanat plakası
  for (let i = 0; i < 6; i++) {
    const an = (i / 6) * Math.PI * 2 + Math.PI / 6, r = 1.15;
    mk(kc, new THREE.BoxGeometry(0.12, 1.9, 0.12), gold, Math.cos(an) * r, 0, Math.sin(an) * r, 0, -an, 0);
  }
  const fl = new THREE.Shape(); fl.moveTo(-0.55, 0); fl.quadraticCurveTo(0, 0.35, 0.55, 0); fl.lineTo(0, 1.0); fl.closePath();
  const flg = new THREE.ExtrudeGeometry(fl, { depth: 0.08, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.04, bevelThickness: 0.04 });
  mk(kc, flg, gold, -1.05, 0.95, 0, 0, Math.PI / 2, Math.PI);
  mk(kc, new THREE.TorusGeometry(1.08, 0.1, 6, 22), gold, 0, 1.05, 0, Math.PI / 2);
  mk(kc, new THREE.TorusGeometry(1.24, 0.11, 6, 22), gold, 0, -1.05, 0, Math.PI / 2);
  // parlayan rün halkası
  const rr = mk(kc, new THREE.TorusGeometry(1.15, 0.07, 6, 28), rune, 0, -0.1, 0, Math.PI / 2); rr.userData.glow = 1;
  // dış yüzde altın elmas plaka + kristal
  mk(kc, new THREE.CylinderGeometry(0.5, 0.5, 0.1, 4), gold, 1.12, 0.35, 0, 0, 0, Math.PI / 2);
  const kg = mk(kc, new THREE.OctahedronGeometry(0.26, 0), gem, 1.22, 0.35, 0); kg.scale.set(0.5, 1.2, 0.8); kg.userData.glow = 1;
  return root;
}
