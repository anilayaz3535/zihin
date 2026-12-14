// Oyunun web dosyalarını (bir üst klasör) Capacitor'un okuduğu www/ klasörüne kopyalar.
const fs=require('fs'),path=require('path');
const src=path.join(__dirname,'..'),out=path.join(__dirname,'www');
const files=['index.html','manifest.webmanifest','simge.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','gizlilik.html'];
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'fonts'),{recursive:true});
for(const f of files)fs.copyFileSync(path.join(src,f),path.join(out,f));
for(const f of fs.readdirSync(path.join(src,'fonts')))fs.copyFileSync(path.join(src,'fonts',f),path.join(out,'fonts',f));
console.log('www/ hazır:',files.length+fs.readdirSync(path.join(out,'fonts')).length,'dosya');
