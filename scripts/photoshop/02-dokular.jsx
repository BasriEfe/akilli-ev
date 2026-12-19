// Roma dokuları: mermer, traverten, Venedik sıvası. Smart object + layer mask ile.
$.evalFile(ROOT + '/scripts/photoshop/lib.jsx');
(function () {
  function rk(h) { app.foregroundColor = hex(h); }
  function bulut(d, g, ad, on, arka, fark, bul) {
    var k = d.artLayers.add(); app.foregroundColor = hex(on); app.backgroundColor = hex(arka); k.applyClouds();
    for (var i = 0; i < fark; i++) k.applyDifferenceClouds(); if (bul) k.applyGaussianBlur(bul);
    k.name = ad; k.move(g, ElementPlacement.INSIDE); d.activeLayer = k; return k;
  }
  function maskeBulut(d, k, adet) { maske(d, k); app.foregroundColor = hex('FFFFFF'); app.backgroundColor = hex('000000'); d.activeLayer.applyClouds(); for (var i = 0; i < adet; i++) d.activeLayer.applyDifferenceClouds(); }
  function zemin(d, renk) { var g = grup(d, 'Zemin'); d.selection.selectAll(); var k = d.artLayers.add(); d.selection.fill(hex(renk)); d.selection.deselect(); tasi(k, g, 'Taban Renk'); return g; }
  var BOY = 2048;
  function mermer(ad, taban, tonA, tonB, damar, guc) {
    var d = yeni(BOY, BOY, ad, true); zemin(d, taban); bosSil(d);
    var ton = grup(d, 'Ton'), dm = grup(d, 'Damarlar');
    var t = bulut(d, ton, 'Yumusak Ton', tonA, tonB, 0, 18); t.blendMode = BlendMode.SOFTLIGHT; t.opacity = 85;
    // Fark bulutlarının sıfır geçişleri doğal damar verir
    var a = bulut(d, dm, 'Ana Damar', 'FFFFFF', '000000', 5, 0); a.adjustLevels(0, 34, 0.75, 0, 255); a.applyGaussianBlur(0.8);
    if (damar == 'acik') { a.invert(); a.blendMode = BlendMode.SCREEN; } else a.blendMode = BlendMode.MULTIPLY; a.opacity = guc;
    a = akilliNesne(d, a); a.name = 'Ana Damar (Smart Object)'; a.blendMode = damar == 'acik' ? BlendMode.SCREEN : BlendMode.MULTIPLY; a.opacity = guc; maskeBulut(d, a, 1);
    var b = bulut(d, dm, 'Ince Damar', 'FFFFFF', '000000', 9, 0); b.adjustLevels(0, 20, 0.8, 0, 255);
    if (damar == 'acik') { b.invert(); b.blendMode = BlendMode.SCREEN; } else b.blendMode = BlendMode.MULTIPLY; b.opacity = guc * 0.6; maskeBulut(d, b, 2);
    bitir(d, ad);
  }
  function bitir(d, ad) { psd(d, ROOT + '/photoshop/doku-' + ad + '.psd'); png(d, ROOT + '/photoshop/cikti-doku-' + ad + '.png'); d.close(SaveOptions.DONOTSAVECHANGES); }
  mermer('mermer-krem', 'ECE4D6', 'FFFFFF', 'B8A78F', 'koyu', 42);
  mermer('mermer-lacivert', '14243A', '3A5578', '060C16', 'acik', 55);
  // Traverten: yatay katmanlar + gözenekler
  var d = yeni(BOY, BOY, 'traverten', true); zemin(d, 'D3BFA0'); bosSil(d); var kt = grup(d, 'Tortu Katmanlari'), gz = grup(d, 'Gozenekler');
  var s = bulut(d, kt, 'Yatay Bant', 'F3E6CF', '9A7F5C', 1, 0); s.applyMotionBlur(0, 900); s.autoContrast(); s.blendMode = BlendMode.SOFTLIGHT; s.opacity = 70; s = akilliNesne(d, s); s.name = 'Yatay Bant (Smart Object)'; s.blendMode = BlendMode.SOFTLIGHT; s.opacity = 80; maskeBulut(d, s, 0);
  d.selection.selectAll(); var n = d.artLayers.add(); d.selection.fill(hex('808080')); d.selection.deselect(); n.applyAddNoise(60, NoiseDistribution.GAUSSIAN, true); n.applyMotionBlur(0, 60); n.autoContrast(); n.blendMode = BlendMode.SOFTLIGHT; n.opacity = 45; tasi(n, kt, 'Ince Tortu');
  d.selection.selectAll(); var p = d.artLayers.add(); d.selection.fill(hex('808080')); d.selection.deselect();
  p.applyAddNoise(120, NoiseDistribution.GAUSSIAN, true); p.applyGaussianBlur(3.2); p.autoContrast(); p.adjustLevels(40, 84, 1, 0, 255); p.applyMotionBlur(0, 16); p.adjustLevels(90, 255, 1, 0, 255);
  p.blendMode = BlendMode.MULTIPLY; p.opacity = 38; tasi(p, gz, 'Gozenek'); maskeBulut(d, p, 1);
  bitir(d, 'traverten');
  // Venedik sıvası duvar
  d = yeni(BOY, BOY, 'duvar-siva', true); zemin(d, 'E6DCCB'); bosSil(d); var sv = grup(d, 'Mala Izleri');
  s = bulut(d, sv, 'Genis Leke', 'FFFFFF', 'A8967C', 2, 6); s.blendMode = BlendMode.SOFTLIGHT; s.opacity = 45;
  s = bulut(d, sv, 'Mala', 'FFFFFF', '8A7860', 3, 0); s.applyMotionBlur(35, 70); s.blendMode = BlendMode.SOFTLIGHT; s.opacity = 40; s = akilliNesne(d, s); s.name = 'Mala (Smart Object)'; s.blendMode = BlendMode.SOFTLIGHT; s.opacity = 45; maskeBulut(d, s, 1);
  bitir(d, 'duvar-siva');
})(); 'tamam';
