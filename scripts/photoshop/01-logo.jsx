// Logo: alınlık (çatı) + iki yivli sütun + iç içe kemerler (akıllı sinyal dalgası)
$.evalFile(ROOT + '/scripts/photoshop/lib.jsx');
(function () {
  var B = 'C79A5E', B2 = 'E2C08E', N = '0E1A2B';
  var d = yeni(1024, 1024, 'logo', true);
  function simge(d) {
    var ust = grup(d, 'Logo'), kem = grup(ust, 'Kemer Sinyal'), sut = grup(ust, 'Sutunlar'), cat = grup(ust, 'Cati');
    cokgen(d, [[512, 130], [904, 352], [904, 404], [512, 186], [120, 404], [120, 352]], B, 'Alinlik', cat);
    dik(d, 160, 420, 704, 32, B, 'Arsitrav', cat); dik(d, 140, 856, 744, 34, B, 'Stylobat', cat);
    var yan = [['Sol Sutun', 176], ['Sag Sutun', 720]];
    for (var i = 0; i < 2; i++) { var g = grup(sut, yan[i][0]), x = yan[i][1];
      dik(d, x, 470, 128, 26, B, 'Baslik', g); dik(d, x, 812, 128, 26, B, 'Kaide', g);
      for (var j = 0; j < 3; j++) dik(d, x + 16 + j * 36, 508, 24, 292, B, 'Yiv ' + (j + 1), g); }
    kemer(d, 512, 676, 176, 146, 838, B, 'Dis Dalga', kem); kemer(d, 512, 676, 112, 82, 838, B, 'Orta Dalga', kem); kemer(d, 512, 676, 48, 0, 838, B2, 'Kapi', kem);
    return ust;
  }
  simge(d); bosSil(d); png(d, ROOT + '/public/photoshop/logo-simge.png');
  var z = grup(d, 'Zemin'); var zk = yuvarlakDik(d, 0, 0, 1024, 1024, 200, N, 'Lacivert Zemin', z); z.move(d, ElementPlacement.PLACEATEND);
  psd(d, ROOT + '/photoshop/logo-simge.psd'); png(d, ROOT + '/public/photoshop/logo-zeminli.png'); d.close(SaveOptions.DONOTSAVECHANGES);
  // Yatay logo
  d = yeni(2600, 1024, 'logo-yatay', true); simge(d); var y = grup(d, 'Yazi');
  yazi(d, '\u00D6zdemir', 1010, 560, 330, 'C79A5E', 'Optima-Regular', 'Marka Adi', y);
  yazi(d, 'Ak\u0131ll\u0131 Ev', 1020, 800, 190, 'E2C08E', 'Cochin-Italic', 'Alt Baslik', y);
  bosSil(d); png(d, ROOT + '/public/photoshop/logo-yatay.png'); psd(d, ROOT + '/photoshop/logo-yatay.psd'); d.close(SaveOptions.DONOTSAVECHANGES);
})(); 'tamam';
