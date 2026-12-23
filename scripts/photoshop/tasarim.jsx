// web.psd ve mobil.psd: her sayfa kendi çalışma yüzeyinde (Artboard), bölümler grup, durumlar Layer Comps
// Çağıran betik verir: PROJE, IS (json yolu), SAYFALAR, CIKTI, DOSYA, IZGARA, COMPLAR, ARA + kur.jsx'in istedikleri
$.evalFile(PROJE + '/scripts/photoshop/kur.jsx');
var ISLE, PAY = 100;
calistir(function () {
  var t0 = new Date().getTime(), sure = function (a) { gunluk(a + '  ' + Math.round((new Date().getTime() - t0) / 1000) + ' sn'); }, S = [], x = 0, yuk = 0, i, j, k;
  for (i = 0; i < SAYFALAR.length; i++) { var p = oku(IS + SAYFALAR[i] + '.json'); if (p.x === undefined) { p.x = x; p.y = 0; } x = Math.max(x, p.x + p.w + ARA); yuk = Math.max(yuk, p.y + p.h); p.x += PAY; p.y += PAY; p.izgara = IZGARA ? IZGARA[p.w] : null; S.push(p); for (j = 0; j < p.c.length; j++) nesneleriKur(p.c[j]); }
  sure('parcalar'); var b = belge(x - ARA + 2 * PAY, yuk + 2 * PAY, DOSYA, true), bos = b.activeLayer;
  // Son sayfadan başlanır; böylece Katmanlar panelinde ilk sayfa en üstte durur. Bütün kurulum tek geçmiş adımıdır.
  // Yüzeyler en sonda açılır ve dört yanda pay kalır: tuvalin kenarına değen bir katman, yüzey açılırken tuvali büyütüp koordinatları kaydırır
  ISLE = function () {
    for (var i = S.length - 1; i >= 0; i--) {
      var p = S[i], j; p.idler = []; for (j = 0; j < p.c.length; j++) { b.activeLayer = b.layers[0]; b.activeLayer = kur(p.c[j], b, p.x, p.y); p.idler.push(kimlik()); }
      if (p.izgara) { b.activeLayer = b.layers[0]; b.activeLayer = izgara(b, p, p.izgara); p.idler.push(kimlik()); }
      if (bos) { bosuSil(b, bos); bos = null; } sure(p.ad + ' (' + SAYI + ' katman)');
    }
    // Soldan sağa: sağa taşan bir yazı (kayan oda şeridi) kendi yüzeyine girmeden yandakine kapılmasın
    for (i = 0; i < S.length; i++) yuzey(S[i], S[i].idler); sure('yuzeyler');
  };
  b.suspendHistory('Sayfalari kur', 'ISLE()');
  // Layer Comps: her durumda yalnız o duruma ait katmanlar açık kalır
  for (i = 0; i < GIZLI.length; i++) GIZLI[i].visible = false;
  for (i = 0; i < COMPLAR.length; i++) { for (k in DURUM) { var acik = false; for (j = 0; j < COMPLAR[i].acik.length; j++) if (COMPLAR[i].acik[j] == k) acik = true; for (j = 0; j < DURUM[k].length; j++) DURUM[k][j].visible = acik; } b.layerComps.add(COMPLAR[i].ad, COMPLAR[i].not || '', false, false, true); }
  if (COMPLAR.length) b.layerComps[0].apply(); sure('layer comps');
  var t = b.duplicate('gecici', true); ACIK.push(t);
  // TEK verilmişse bütün yüzeyler tek görselde toplanır (wireframe)
  if (typeof TEK != 'undefined' && TEK) { t.flatten(); kaydetJpg(t, CIKTI + TEK + '.jpg'); } else
  for (i = 0; i < S.length; i++) { var u = t.duplicate('gecici2'); app.activeDocument = u; u.crop([S[i].x, S[i].y, S[i].x + S[i].w, S[i].y + S[i].h]); u.flatten(); kaydetJpg(u, CIKTI + S[i].dosya + '.jpg'); u.close(SaveOptions.DONOTSAVECHANGES); }
  t.close(SaveOptions.DONOTSAVECHANGES); app.activeDocument = b; sure('jpg'); kaydetPsd(b, CIKTI + DOSYA + '.psd'); sure('psd'); kapatHepsi();
});
