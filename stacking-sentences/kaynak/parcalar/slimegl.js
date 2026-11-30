/* =====================================================================
   SIVI SLIME (WebGL2, 28 Kasım 2026, kullanıcı isteği)
   Tahtadaki topaklar ekran kartında "sıvı alanı" olarak çizilir:
   · Her topak bir şekildir (yuvarlak köşeli dörtgen; damlalar daire; sakız ipliği kapsül). Aynı renk şekiller
     yumuşak birleşimle (smooth min) birbirine erir: yaklaşınca damla gibi kaynaşır, uzaklaşınca aradaki bağ incelip kopar.
     Etkin dizideki (altın), sabit (hatalı cümle) karolar birleşmez.
   · Yüzey kubbe gibi: derinlikten normal çıkarılır, üstten sol ışık, parlama, kenarda koyulaşan yarı saydam gövde,
     farklı renklerin değdiği yerde ince koyu çizgi. Kenar zamanla hafifçe dalgalanır; esneme (jel) şekli uzatır / ezer.
   · Çözünürlük ekranınkinden düşük (yumuşak kenar, hız). WebGL2 yoksa ya da kurulamazsa 2B slime çizimine (jole.js) dönülür.
   · Yazı, kabarcıklar ve kenar çizgileri 2B tuvalde, sıvının üstüne çizilir.
   ===================================================================== */
const SGL = (() => {
  const EN = 128, SLOT = 21;   // en çok topak; renk yuvası: 7 renk × (tahtada birleşen / birleşmeyen / sürüklenen grup)
  let gl = null, cv = null, prog = null, tex = null, buf = null, u = {}, veri = new Float32Array(EN * 16), n = 0, bozuk = false;
  let kalite = 1, son = 0, ort = 16, say = 0;   // kare hızı izlenir: yavaş telefonda önce çözünürlük düşer, olmazsa 2B'ye dönülür
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uData; uniform int uN; uniform vec2 uOrg; uniform float uS; uniform float uH; uniform float uT; uniform float uK; uniform float uDer;
uniform vec3 uRenk[7];
out vec4 o;
float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float sdCap(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.); return length(pa - ba * h) - r; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
void main() {
  vec2 p = vec2(uOrg.x + gl_FragCoord.x / uS, uOrg.y + (uH - gl_FragCoord.y) / uS);
  float d[${SLOT}]; for (int i = 0; i < ${SLOT}; i++) d[i] = 1e5;
  for (int i = 0; i < ${EN}; i++) {
    if (i >= uN) break;
    vec4 A = texelFetch(uData, ivec2(0, i), 0), B = texelFetch(uData, ivec2(1, i), 0);
    // uzaktaki topak hesaplanmaz (kutu sınırı + birleşme payı): her piksel yalnız yakınındaki birkaç topağa bakar
    float gen = max(B.y, 1.) * (1. + abs(B.z)) * 1.25;
    if (abs(p.x - A.x) > A.z * gen + uK * 1.5 || abs(p.y - A.y) > A.w * gen + uK * 1.5) continue;
    vec4 C = texelFetch(uData, ivec2(2, i), 0), E = texelFetch(uData, ivec2(3, i), 0);
    int sl = int(B.x + .5); float di;
    if (C.w > 1.5) di = sdCap(p, B.zw, E.xy, E.z);
    else {
      float sc = max(B.y, .02), q = C.x;
      vec2 l = p - A.xy; l.y -= A.w * sc * q;
      if (abs(B.z) > .001) { vec2 dr = vec2(cos(B.w), sin(B.w)), nr = vec2(-dr.y, dr.x); float a1 = dot(l, dr) / (1. + B.z), a2 = dot(l, nr) / (1. - .7 * B.z); l = dr * a1 + nr * a2; }
      l.x /= sc * (1. + .85 * q); l.y /= sc * (1. - q);
      if (C.w > .5) di = length(l) - A.z;
      else { float sag = A.w * .1 * clamp(l.y / A.w, 0., 1.); di = sdBox(l - vec2(0., sag * .5), A.zw, C.z); }
      di *= sc;
      float m = min(A.z, A.w);
      di += .03 * m * sin(l.x * 6.3 / m + uT * 1.7 + C.y) * sin(l.y * 5.1 / m - uT * 1.25 + C.y * 1.7);
    }
    d[sl] = (sl < 7 || sl >= 14) ? smin(d[sl], di, uK) : min(d[sl], di);
  }
  float b1 = 1e5, b2 = 1e5; int bc = 0;
  for (int i = 0; i < 14; i++) { float v = d[i]; if (v < b1) { b2 = b1; b1 = v; bc = i; } else if (v < b2) b2 = v; }
  float aa = 1.1 / uS;
  // sürüklenen grup (14–20) her zaman üstte: içindeyse o seçilir
  float bs = 1e5; int bsc = 14; for (int i = 14; i < ${SLOT}; i++) if (d[i] < bs) { bs = d[i]; bsc = i; }
  if (bs < aa) { b2 = min(b1, b2); b1 = bs; bc = bsc; }
  float al = 1. - smoothstep(-aa, aa, b1);
  float ic = clamp(-b1 / uDer, 0., 1.), hp = sqrt(1. - (1. - ic) * (1. - ic)) * uDer;
  vec3 nrm = normalize(vec3(-dFdx(hp) * uS * .9, dFdy(hp) * uS * .9, 1.));   // türevler erken çıkıştan önce (tek biçimli akış)
  if (al <= 0.) { o = vec4(0.); return; }
  vec3 col = uRenk[bc - (bc / 7) * 7];
  vec3 L = normalize(vec3(-.45, .55, .75));
  float dif = max(dot(nrm, L), 0.), spec = pow(max(dot(reflect(-L, nrm), vec3(0., 0., 1.)), 0.), 36.);
  vec3 c = col * (.5 + .62 * dif);
  c = mix(col * .55, c, .35 + .65 * smoothstep(0., .5, ic));          // kenara doğru koyulaşır
  c += col * .28 * smoothstep(.45, 1., ic) * (1. - dif);                // içten gelen ışık
  c += vec3(1.) * spec * 1.05;
  c += vec3(.9, 1., .95) * pow(1. - abs(nrm.z), 3.) * .18;   // ıslak kenar parıltısı
  float dikis = (1. - smoothstep(0., 2.2 / uS, b2 - b1)) * step(b2, aa);   // farklı renkler değdiği yer
  c *= 1. - .45 * dikis;
  float a = al * .95;
  o = vec4(c * a, a);
}`;
  function derle(tur, kay) { const s = gl.createShader(tur); gl.shaderSource(s, kay); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function kur() {
    if (gl || bozuk) return !!gl;
    try {
      if (window.__slime2D) throw new Error('2B istendi');
      cv = document.createElement('canvas');
      gl = cv.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('WebGL2 yok');
      prog = gl.createProgram(); gl.attachShader(prog, derle(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const lp = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, EN, 0, gl.RGBA, gl.FLOAT, veri);
      ['uData', 'uN', 'uOrg', 'uS', 'uH', 'uT', 'uK', 'uDer', 'uRenk'].forEach(a => { u[a] = gl.getUniformLocation(prog, a); });
      gl.uniform1i(u.uData, 0);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; bozuk = true; });
      return true;
    } catch (e) { gl = null; bozuk = true; window.__slimeGLHata = String(e && e.message || e); return false; }
  }
  // topak ekle: tur 0 dörtgen, 1 daire, 2 kapsül
  function ekle(o) {
    if (n >= EN) return; const i = n++ * 16;
    if (o.tur === 2) {   // kapsül: A kutu sınırı, B.zw başlangıç, E bitiş ve yarıçap
      const r = o.rk || 0; o = Object.assign({}, o, { s: o.x, a: o.y, x: (o.x + o.x2) / 2, y: (o.y + o.y2) / 2, hw: Math.abs(o.x2 - o.x) / 2 + r, hh: Math.abs(o.y2 - o.y) / 2 + r, olcek: 1 });
    }
    veri[i] = o.x; veri[i + 1] = o.y; veri[i + 2] = o.hw; veri[i + 3] = o.hh;
    veri[i + 4] = o.yuva; veri[i + 5] = o.olcek == null ? 1 : o.olcek; veri[i + 6] = o.s || 0; veri[i + 7] = o.a || 0;
    veri[i + 8] = o.q || 0; veri[i + 9] = o.tohum || 0; veri[i + 10] = o.r || 0; veri[i + 11] = o.tur || 0;
    veri[i + 12] = o.x2 || 0; veri[i + 13] = o.y2 || 0; veri[i + 14] = o.rk || 0; veri[i + 15] = 0;
  }
  function ciz(alan, t, hucre) {
    if (!gl || !n) { n = 0; return false; }
    const simdi = performance.now();
    if (son) { const dt = simdi - son; if (dt < 200) { ort = ort * 0.95 + dt * 0.05; say++; } }
    son = simdi;
    if (say > 90 && ort > 26) { kalite *= 0.75; say = 0; ort = 16; if (kalite < 0.45) { gl = null; bozuk = true; window.__slimeGLHata = 'yavaş: 2B'; n = 0; return false; } }
    const S = Math.max(1, Math.min(2, DPR) * 0.62) * kalite, w = Math.max(2, Math.round(alan.w * S)), h = Math.max(2, Math.round(alan.h * S));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, EN, gl.RGBA, gl.FLOAT, veri);
    gl.uniform1i(u.uN, n); gl.uniform2f(u.uOrg, alan.x, alan.y); gl.uniform1f(u.uS, S); gl.uniform1f(u.uH, h); gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uK, hucre * 0.2); gl.uniform1f(u.uDer, hucre * 0.32);
    const r = []; for (let i = 0; i < 7; i++) { const hx = i < 5 ? KARO_RENK[i] : i === 5 ? '#8f7fa0' : '#3fd17a', v = parseInt(hx.slice(1), 16); r.push((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); }
    gl.uniform3fv(u.uRenk, r);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(cv, alan.x, alan.y, alan.w, alan.h);
    n = 0; return true;
  }
  return { kur, ekle, ciz, acik: () => !!gl, sifirla: () => { n = 0; }, hata: () => window.__slimeGLHata || null, kalite: () => kalite };
})();
// karonun renk yuvası: birleşenler 0–6, birleşmeyenler (etkin dizi, sabit, silinecek) 7–13
function slimeYuva(k, birlesmez) { const i = k.kilit ? (k.dogru ? 6 : 5) : Math.max(0, k.ci) % 5; return birlesmez === 'surukle' ? i + 14 : birlesmez || k.kilit || k.zincir || k.sil ? i + 7 : i; }
// tahtadaki bir karoyu (ve damlasını) sıvı alanına ekler
function slimeGLKaro(k, x, y, w, h, olcek, jel, t, birlesmez) {   // birlesmez: true = kendi başına, 'surukle' = sürüklenen grup
  const tohum = slimeTohum(k), m = Math.min(w, h), yuva = slimeYuva(k, birlesmez);
  SGL.ekle({ x, y, hw: w / 2 * 0.98, hh: h / 2 * 0.98, yuva, olcek, s: jel ? jel.s : 0, a: jel ? jel.a : 0, q: jel ? jel.q : 0, tohum, r: m * 0.36, tur: 0 });
  if (!k.kilit && tohum % 3 < 1.1 && !jelAz && olcek > 0.6) {   // sarkan damla: gövdeye sıvı gibi bağlı
    const dx = (((tohum * 7) % 1) - 0.5) * w * 0.5, uz = h * (0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 0.9 + tohum)));
    SGL.ekle({ x: x + dx * olcek, y: y + (h * 0.5 + uz) * olcek, hw: m * 0.075 * olcek, hh: m * 0.075 * olcek, yuva, olcek: 1, r: 0, tur: 1, tohum });
  }
}
// yalnız yazı ve küçük kabarcıklar (sıvının üstüne, 2B)
function slimeYaziCiz(k, cx, cy, w, h, alpha, olcek, jel, egim, t) {
  if (alpha <= 0 || olcek <= 0.05) return;
  const col = slimeRenk(k), q = jel ? jel.q : 0, m = Math.min(w, h), tohum = slimeTohum(k);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(cx, cy + h * olcek * q * 0.5); if (egim) ctx.rotate(egim);
  if (jel && jel.s) { ctx.rotate(jel.a); ctx.scale(1 + jel.s, 1 - jel.s * 0.7); ctx.rotate(-jel.a); }
  ctx.scale(olcek * (1 + q * 0.85), olcek * (1 - q));
  if (!jelAz) for (let i = 0; i < 2; i++) {   // iç kabarcıklar yükselir
    const f = ((tohum * 0.37 * (i + 1) + t * (0.05 + ((tohum * (i + 3)) % 1) * 0.05)) % 1 + 1) % 1;
    const bx = (((tohum * (i + 1) * 1.31) % 1) - 0.5) * w * 0.6, by = h * 0.4 - f * h * 0.8, br = m * (0.035 + 0.02 * ((tohum * (i + 2)) % 1));
    ctx.globalAlpha = alpha * 0.5 * Math.sin(f * Math.PI); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(0.8, m * 0.012);
    ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  const ys = slimeYaziSprite(k.txt, w, h, col); ctx.drawImage(ys.c, -w / 2, -h / 2, w, h);
  ctx.restore();
}
