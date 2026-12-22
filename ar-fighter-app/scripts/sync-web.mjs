// ../ar-dovus içindeki oyunu uygulamanın www/ klasörüne kopyalar (yalnız oyunun çalışması için gereken dosyalar)
import { cpSync, rmSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'ar-dovus'), dst = join(root, 'www');
const SKIP = new Set(['araclar', 'BENIOKU.md', '__pycache__', '.DS_Store']);
rmSync(dst, { recursive: true, force: true }); mkdirSync(dst, { recursive: true });
let n = 0, bytes = 0;
for (const name of readdirSync(src)) {
  if (SKIP.has(name) || name.endsWith('.zip') || name.endsWith('.py')) continue;
  cpSync(join(src, name), join(dst, name), { recursive: true, filter: p => !p.includes('__pycache__') });
}
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } })(dst);
console.log(`www/ hazır: ${n} dosya, ${(bytes / 1048576).toFixed(1)} MB`);
