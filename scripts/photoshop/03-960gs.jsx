// Ana sayfa tasarımı: 960 ızgara, kurşun kalem eskiz ve Layer Comps ile üç yerleşim (masaüstü, tablet, mobil)
$.evalFile(ROOT + '/scripts/photoshop/lib.jsx');
(function () {
  var K = ROOT + '/photoshop/kaynak/', CIK = ROOT + '/photoshop/', LOGO = ROOT + '/public/photoshop/logo-simge.png';
  var BAS = 'Optima-Regular', ITA = 'Cochin-Italic', GOV = 'AvenirNext-Medium', EL = 'Noteworthy-Light';
  var d = yeni(1440, 900, 'web-960gs', false), tohum = 7;
  function r() { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647 - .5; }
  // Birden fazla kapalı yoldan tek vektör katman
  function coklu(yollar, renk, ad, g) {
    var l = [], i, j; for (i = 0; i < yollar.length; i++) { var s = new SubPathInfo(), n = []; s.closed = true; s.operation = ShapeOperation.SHAPEADD; for (j = 0; j < yollar[i].length; j++) n.push(nokta(yollar[i][j][0], yollar[i][j][1])); s.entireSubPath = n; l.push(s); }
    d.pathItems.add('gecici', l).select(); var a = new ActionDescriptor(), ref = new ActionReference(), c = hex(renk).rgb, k = new ActionDescriptor(), f = new ActionDescriptor(), u = new ActionDescriptor();
    ref.putClass(s2t('contentLayer')); a.putReference(c2t('null'), ref); k.putDouble(c2t('Rd  '), c.red); k.putDouble(c2t('Grn '), c.green); k.putDouble(c2t('Bl  '), c.blue); f.putObject(c2t('Clr '), c2t('RGBC'), k); u.putObject(c2t('Type'), s2t('solidColorLayer'), f); a.putObject(c2t('Usng'), s2t('contentLayer'), u); executeAction(c2t('Mk  '), a, DialogModes.NO);
    var kat = d.activeLayer; kat.name = ad; try { d.pathItems.getByName('gecici').remove(); } catch (e) {} if (g) kat.move(g, ElementPlacement.INSIDE); return kat;
  }
  // Elle çizilmiş gibi titreyen kurşun kalem çizgisi
  function cizgi(x1, y1, x2, y2, kal) { var L = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)), n = Math.max(2, Math.round(L / 45)), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, u = [], a = [], i; for (i = 0; i <= n; i++) { var t = i / n, s = r() * 1.8, w = kal * (.7 + Math.abs(r())), x = x1 + (x2 - x1) * t + nx * s, y = y1 + (y2 - y1) * t + ny * s; u.push([x + nx * w / 2, y + ny * w / 2]); a.unshift([x - nx * w / 2, y - ny * w / 2]); } return u.concat(a); }
  function kutuCiz(x, y, w, h, k) { return [cizgi(x - 5, y, x + w + 6, y, k), cizgi(x + w, y - 5, x + w, y + h + 5, k), cizgi(x + w + 5, y + h, x - 6, y + h, k), cizgi(x, y + h + 5, x, y - 6, k)]; }
  function resim(dosya, ad, g, x, y, w, h) { var k = yerlestir(d, dosya, ad); kutuya(k, x, y, w, h); k.move(g, ElementPlacement.INSIDE); return k; }

  // --- Üç yerleşimin ortak kurucusu ---
  function yerlesim(ad, tip, x, y, w, h, gorsel) {
    var u = grup(d, ad), z = grup(u, 'Zemin'), kh = grup(u, 'Kahraman'), m = grup(u, 'Ust Menu'), b = grup(u, 'Basliklar'), c = grup(u, 'Canli Bilgi'), a = tip == 'masa' ? grup(u, 'Aksiyon') : null;
    dik(d, 0, 0, 1440, 900, 'EADFCA', 'Krem Zemin', z);
    var maske1 = tip == 'masa' ? dik(d, x, y, w, h, '0E1A2B', 'Ekran Alani', kh) : yuvarlakDik(d, x, y, w, h, tip == 'mobil' ? 44 : 26, '0E1A2B', 'Ekran Alani', kh);
    var s = resim(K + gorsel, 'Kule Sahnesi (Akilli Nesne)', kh, x, y, w, h); s.grouped = true;
    var kar = dik(d, x, y, w, tip == 'masa' ? 84 : 70, '0E1A2B', 'Menu Karartmasi', kh); kar.opacity = 42; kar.grouped = true;
    var sol = tip == 'masa' ? 250 : x + (tip == 'tablet' ? 34 : 22), sag = tip == 'masa' ? 1190 : x + w - (tip == 'tablet' ? 34 : 22), my = y + (tip == 'masa' ? 50 : 44);
    resim(LOGO, 'Logo (Akilli Nesne)', m, sol, my - 26, 36, 36); yazi(d, '\u00D6zdemir', sol + 46, my, 22, 'F3EAD9', BAS, 'Marka Adi', m);
    if (tip == 'masa') { var mg = grup(m, 'Menu Baglantilari'), ml = ['Ev', 'Odalar', 'Uygulama', 'Enerji', 'Ailemiz', '\u0130leti\u015Fim'], mx = [490, 535, 608, 702, 775, 854]; for (var i = 0; i < ml.length; i++) yazi(d, ml[i], mx[i], my - 2, 15, 'F3EAD9', GOV, ml[i], mg); dik(d, 490, my + 6, 18, 2, 'E2C08E', 'Aktif Sayfa', mg); }
    else { var hg = grup(m, 'Hamburger'); dik(d, sag - 22, my - 14, 22, 2, 'F3EAD9', 'Cizgi 1', hg); dik(d, sag - 22, my - 6, 22, 2, 'F3EAD9', 'Cizgi 2', hg); }
    var tg = grup(m, 'Gece Gunduz Dugmesi'), tx = (tip == 'masa' ? sag : sag - 40) - 52; yuvarlakDik(d, tx, my - 22, 52, 28, 14, '7FB4DD', 'Ray', tg); yuvarlakDik(d, tx + 4, my - 18, 20, 20, 10, 'FFD27A', 'Gunes', tg); yazi(d, 'TR', tx - 34, my - 2, 15, 'E2C08E', GOV, 'Dil', m);
    if (tip == 'masa') { yazi(d, 'Gelece\u011Fin', 250, 470, 88, 'FFFFFF', BAS, 'Baslik Sol', b); yazi(d, 'Evi', 900, 470, 112, 'FFFFFF', ITA, 'Baslik Sag', b); }
    else { var p = tip == 'tablet' ? 104 : 74; yazi(d, 'Gelece\u011Fin', sol, y + (tip == 'tablet' ? 190 : 158), p, 'FFFFFF', BAS, 'Baslik Sol', b); yazi(d, 'Evi', sag, y + h - (tip == 'tablet' ? 260 : 270), p * 1.25, 'FFFFFF', ITA, 'Baslik Sag', b, 'sag'); }
    // Canlı bilgi: masaüstünde 4 x 3 kolon, dar ekranda 2 x 2
    var v = [['2.879 W', '\u015Eu an \u00E7ekilen g\u00FC\u00E7'], ['11', 'Yanan \u0131\u015F\u0131k'], ['%85', 'Salon perdesi'], ['Kilitli', 'Kap\u0131']], bx = sol, by = tip == 'masa' ? 740 : y + h - (tip == 'tablet' ? 210 : 226), gen = sag - sol, bh = tip == 'masa' ? 110 : 190;
    var pn = yuvarlakDik(d, bx, by, gen, bh, 18, '0E1A2B', 'Panel', c); pn.opacity = 86;
    for (i = 0; i < 4; i++) { var gx = tip == 'masa' ? bx + 24 + i * 240 : bx + 20 + (i % 2) * gen / 2, gy = tip == 'masa' ? by + 56 : by + 52 + Math.floor(i / 2) * 84, gg = grup(c, v[i][1]); yazi(d, v[i][0], gx, gy, tip == 'mobil' ? 27 : 32, 'F3EAD9', BAS, 'Deger', gg); yazi(d, v[i][1], gx, gy + 26, tip == 'mobil' ? 14 : 15, 'B9BCC6', GOV, 'Etiket', gg); }
    if (tip == 'masa') { yuvarlakDik(d, 250, 510, 214, 52, 26, 'E2C08E', 'Dugme', a); yazi(d, 'B\u00FCt\u00FCn cihazlar\u0131 g\u00F6r', 274, 542, 17, '0E1A2B', GOV, 'Dugme Yazisi', a); }
    return u;
  }
  var mob = yerlesim('Mobil 390', 'mobil', 517, 10, 406, 880, 'sahne-390.png'), tab = yerlesim('Tablet 768', 'tablet', 390, 10, 660, 880, 'sahne-768.png'), mas = yerlesim('Masaustu 960', 'masa', 0, 0, 1440, 900, 'sahne-1440.png');

  // --- Kurşun kalem eskiz ---
  var e = grup(d, 'Eskiz (Kursun Kalem)'), ka = grup(e, 'Kagit'); dik(d, 0, 0, 1440, 900, 'F4EDDD', 'Kagit Rengi', ka);
  var ks = grup(e, 'Kule Karakalem'), t1 = resim(K + 'sahne-1440.png', 'Gri Taban', ks, 0, 0, 1440, 900); d.activeLayer = t1; t1.rasterize(RasterizeType.ENTIRELAYER); t1.desaturate();
  var t2 = t1.duplicate(); t2.name = 'Ters Bulanik (Renk Soldurma)'; d.activeLayer = t2; t2.invert(); t2.applyGaussianBlur(5); t2.blendMode = BlendMode.COLORDODGE; ks.blendMode = BlendMode.MULTIPLY;
  t2.move(t1, ElementPlacement.PLACEBEFORE);
  var ar = grup(e, 'Arayuz Cizgileri'), N = '3A3A40';
  coklu(kutuCiz(60, 22, 1320, 54, 2.2), N, 'Ust Menu Cercevesi', ar); coklu(kutuCiz(1258, 34, 58, 28, 2), N, 'Gece Dugmesi', ar); coklu([cizgi(74, 52, 92, 34, 2.4), cizgi(92, 34, 110, 52, 2.4), cizgi(78, 52, 78, 68, 2), cizgi(106, 52, 106, 68, 2), cizgi(72, 68, 112, 68, 2.4)], N, 'Logo Krokisi', ar);
  var my2 = []; for (var q = 0; q < 6; q++) my2.push(cizgi(440 + q * 88, 50, 490 + q * 88 + r() * 16, 50, 3)); coklu(my2, N, 'Menu Krokisi', ar);
  coklu([cizgi(70, 396, 590, 392, 1.4), cizgi(70, 498, 590, 500, 1.4), cizgi(860, 392, 1050, 392, 1.4), cizgi(860, 500, 1050, 498, 1.4)], '7A7A80', 'Yazi Kilavuzu', ar);
  coklu(kutuCiz(704, 818, 30, 46, 2), N, 'Kaydir Isareti', ar); coklu([cizgi(626, 250, 560, 190, 2), cizgi(560, 190, 420, 190, 2), cizgi(792, 560, 900, 640, 2), cizgi(900, 640, 1040, 640, 2)], 'A5532B', 'Not Cizgileri', ar);
  var ny = grup(e, 'El Yazisi'); yazi(d, 'Gelece\u011Fin', 78, 484, 118, N, EL, 'Baslik Sol', ny); yazi(d, 'Evi', 872, 484, 124, N, EL, 'Baslik Sag', ny);
  yazi(d, '27. kat, \u00D6zdemirler', 300, 180, 24, 'A5532B', EL, 'Not 27. Kat', ny); yazi(d, 'kayd\u0131r\u0131nca \u00F6ne gelir', 908, 630, 24, 'A5532B', EL, 'Not Kaydirma', ny); yazi(d, '12 kolon, 60 + 20', 1010, 868, 22, '2F62A8', EL, 'Not Izgara', ny);

  // --- 960 ızgara en üstte ---
  var iz = grup(d, '960 Izgara'); for (q = 0; q < 12; q++) dik(d, 250 + q * 80, 0, 60, 900, '2F62A8', 'Kolon ' + (q + 1), iz); iz.opacity = 11;
  bosSil(d);
  // --- Layer Comps ---
  var hep = [iz, e, mas, tab, mob], C = [['01 Eskiz ve Izgara', [1, 1, 0, 0, 0], 'web-eskiz'], ['02 Masaustu 960', [0, 0, 1, 0, 0], 'web-masaustu'], ['03 Tablet 768', [0, 0, 0, 1, 0], 'web-tablet'], ['04 Mobil 390', [0, 0, 0, 0, 1], 'web-mobil'], ['05 Masaustu ve Izgara', [1, 0, 1, 0, 0], 'web-masaustu-izgara']];
  for (var ci = 0; ci < C.length; ci++) { for (var h2 = 0; h2 < hep.length; h2++) hep[h2].visible = !!C[ci][1][h2]; d.layerComps.add(C[ci][0], 'Ana sayfa yerlesimi', true, true, true); }
  for (ci = 0; ci < C.length; ci++) { d.layerComps.getByName(C[ci][0]).apply(); png(d, CIK + 'cikti-' + C[ci][2] + '.png'); }
  d.layerComps.getByName('02 Masaustu 960').apply(); psd(d, CIK + 'web-960gs.psd'); d.close(SaveOptions.DONOTSAVECHANGES);
})(); 'tamam';
