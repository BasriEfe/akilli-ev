// Layer Comps durumlarını görsele çıkarır: her satır [durum, çalışma yüzeyi, üst sınır, yükseklik, dosya adı]
// Çağıran betik verir: PROJE, PSD, CIKTI, SATIRLAR + kur.jsx'in istedikleri
$.evalFile(PROJE + '/scripts/photoshop/kur.jsx');
function yuzeyYeri(k) { var r = new ActionReference(); r.putIdentifier(c2t('Lyr '), k.id); var d = executeActionGet(r).getObjectValue(s2t('artboard')).getObjectValue(s2t('artboardRect')); return [d.getDouble(s2t('left')), d.getDouble(s2t('top')), d.getDouble(s2t('right')), d.getDouble(s2t('bottom'))]; }
calistir(function () {
  var b = app.open(new File(PSD)); ACIK.push(b);
  for (var i = 0; i < SATIRLAR.length; i++) {
    var s = SATIRLAR[i], y = yuzeyYeri(b.layerSets.getByName(s[1])), ust = y[1] + s[2];
    b.layerComps.getByName(s[0]).apply(); var t = b.duplicate('gecici', true); ACIK.push(t);
    t.crop([y[0], ust, y[2], s[3] ? ust + s[3] : y[3]]); t.flatten(); kaydetJpg(t, CIKTI + s[4] + '.jpg'); t.close(SaveOptions.DONOTSAVECHANGES); ACIK.pop(); app.activeDocument = b; gunluk(s[4]);
  }
  kapatHepsi();
});
