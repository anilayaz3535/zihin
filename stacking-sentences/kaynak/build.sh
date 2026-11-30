#!/bin/sh
cd "$(dirname "$0")"
python3 araclar/dizilis-birlestir.py || exit 1   # yapay zekâ SVOPT çıktıları (dizilis/cikti) → dizilis/dizilis.json + dizilis-hazir.js
python3 araclar/deniz-gorsel.py || exit 1        # su altı teması görselleri (gorsel/deniz) → parcalar/deniz-gorsel.js
{ cat parcalar/head_old.css.html; cat parcalar/yazitipi.css; cat parcalar/extra.css; cat parcalar/body.html;
  for f in depo dil dil-en olay kayit-sema core jole deniz-gorsel deniz sanat slimegl ogretim kayit ilerleme audio yonerge-ses game diz engine online ilk harita dizilis gorev rozet strateji yol odul ekonomi kilit balik hikaye etkinlik paylas olcum emoji yerel screens; do cat parcalar/$f.js; echo; done
  printf '</script>\n</body>\n</html>\n'; } > index.html
