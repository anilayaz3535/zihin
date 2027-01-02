// Mağaza öncesi denetim: www/ içinde dış sunucudan kod yüklenmesin, oyunun istediği her dosya paketin içinde olsun
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const www = join(dirname(fileURLToPath(import.meta.url)), '..', 'www');
const html = readFileSync(join(www, 'index.html'), 'utf8');
const errs = [];
// 1) dışarıdan betik / modül yükleme yok (Apple 2.5.2: indirilen çalıştırılabilir kod yasak; çevrimdışı açılış)
for (const m of html.matchAll(/(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']/g)) errs.push('Dış kaynak: ' + m[1]);
for (const m of html.matchAll(/https?:\/\/[^"'`\s)]+\.(?:js|mjs|css)\b/g)) errs.push('Dış betik adresi: ' + m[0]);
const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
if (map) for (const v of Object.values(JSON.parse(map[1]).imports)) { const p = join(www, v.replace(/^\.\//, '')); if (!existsSync(p)) errs.push('importmap dosyası yok: ' + v); }
// 2) oyunun yüklediği yerel dosyalar paketin içinde
const want = new Set();
for (const m of html.matchAll(/['"`]\.\/([\w./-]+\.(?:glb|png|m4a|wav|js|html))(?:\?[^'"`]*)?['"`]/g)) want.add(m[1]);
const nChars = (html.match(/file: '\.\/fighter\d+\.glb'/g) || []).length; // her karakterin seçim kartı
for (let i = 1; i <= nChars; i++) want.add(`kartlar/k${i}.png`);
for (const f of want) if (!existsSync(join(www, f))) errs.push('Eksik dosya: ' + f);
for (const f of ['lib/three/examples/jsm/loaders/GLTFLoader.js', 'lib/three/examples/jsm/utils/BufferGeometryUtils.js', 'lib/three/examples/jsm/environments/RoomEnvironment.js', 'lib/three/build/three.core.min.js', 'lib/peerjs.min.js', 'gizlilik.html', 'diyar/motor.js', 'diyar/diyarlar.js', 'diyar/varlik.bin', 'diyar/genis.js', 'diyar/savas.js', 'diyar/vadi.bin'])
  if (!existsSync(join(www, f))) errs.push('Eksik dosya: ' + f);
if (errs.length) { console.error('DENETİM BAŞARISIZ:\n - ' + errs.join('\n - ')); process.exit(1); }
console.log(`Denetim tamam: dış kod yok, ${want.size} yerel dosya mevcut.`);
