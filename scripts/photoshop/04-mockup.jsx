// Mobil uygulama maketleri: her telefon ekranı, çerçevesine kırpılmış bir akıllı nesnedir
$.evalFile(ROOT + '/scripts/photoshop/lib.jsx');
(function () {
  var K = ROOT + '/photoshop/kaynak/';
  function telefon(d, ad, dosya, x, y, w) {
    var h = w * 844 / 390, p = w * .035, R = w * .155, g = grup(d, ad), go = grup(g, 'Golge'), ce = grup(g, 'Cerceve'), ek = grup(g, 'Ekran'), us = grup(g, 'Ust Detay');
    var s = yuvarlakDik(d, x + w * .02, y + h * .03, w * .96, h * .99, R, '0B1422', 'Yumusak Golge', go); d.activeLayer = s; s.rasterize(RasterizeType.ENTIRELAYER); s.applyGaussianBlur(w * .07); s.opacity = 46;
    yuvarlakDik(d, x - p - 5, y + h * .2, 8, h * .07, 3, '6B5B49', 'Ses Tusu', ce); yuvarlakDik(d, x + w + p - 3, y + h * .24, 8, h * .11, 3, '6B5B49', 'Guc Tusu', ce);
    yuvarlakDik(d, x - p, y - p, w + 2 * p, h + 2 * p, R + p, '8F7A60', 'Bronz Kenar', ce); yuvarlakDik(d, x - p + 3, y - p + 3, w + 2 * p - 6, h + 2 * p - 6, R + p - 3, '1B1611', 'Govde', ce);
    yuvarlakDik(d, x, y, w, h, R, '0E1A2B', 'Ekran Maskesi', ek);
    var e = yerlestir(d, K + 'ekran-' + dosya + '.png', 'Ekran ' + dosya + ' (Akilli Nesne)'); kutuya(e, x, y, w, h); e.move(ek, ElementPlacement.INSIDE); e.grouped = true;
    yuvarlakDik(d, x + w * .355, y + w * .03, w * .29, w * .082, w * .041, '000000', 'Dinamik Ada', us); return g;
  }
  function maket(ad, uc) {
    var d = yeni(1600, 1500, ad, true); telefon(d, 'Telefon Sol', uc[0], 70, 330, 430); telefon(d, 'Telefon Sag', uc[2], 1100, 330, 430); telefon(d, 'Telefon Orta', uc[1], 530, 110, 540);
    bosSil(d); psd(d, ROOT + '/photoshop/' + ad + '.psd'); png(d, ROOT + '/photoshop/cikti-' + ad + '.png'); d.close(SaveOptions.DONOTSAVECHANGES);
  }
  maket('mockup-uygulama', ['kilit', 'ev', 'kahve']); maket('mockup-uygulama-2', ['odalar', 'guvenlik', 'enerji']);
})(); 'tamam';
