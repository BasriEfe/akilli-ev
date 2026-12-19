// Photoshop yardımcıları: grup, vektör şekil, smart object, maske, kaydetme
app.displayDialogs = DialogModes.NO;
app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;
function c2t(s) { return charIDToTypeID(s); }
function s2t(s) { return stringIDToTypeID(s); }
function hex(h) { var c = new SolidColor(); c.rgb.hexValue = h; return c; }
function yeni(w, h, ad, seffaf) {
  return app.documents.add(UnitValue(w, 'px'), UnitValue(h, 'px'), 72, ad, NewDocumentMode.RGB,
    seffaf ? DocumentFill.TRANSPARENT : DocumentFill.WHITE);
}
function grup(ust, ad) { var g = ust.layerSets.add(); g.name = ad; return g; }
// Katmanı grubun içine alır
function tasi(k, g, ad) { if (ad) k.name = ad; k.move(g, ElementPlacement.INSIDE); return k; }
function nokta(x, y, ix, iy, ox, oy) {
  var p = new PathPointInfo();
  p.kind = (ix === undefined) ? PointKind.CORNERPOINT : PointKind.SMOOTHPOINT;
  // Dikkat: Photoshop'ta leftDirection ÇIKIŞ, rightDirection GİRİŞ tutamacıdır
  p.anchor = [x, y]; p.rightDirection = ix === undefined ? [x, y] : [ix, iy]; p.leftDirection = ox === undefined ? [x, y] : [ox, oy];
  return p;
}
// Vektör şekil katmanı (Solid Color + vektör maske)
function sekil(doc, noktalar, renk, ad, g) {
  var s = new SubPathInfo(); s.closed = true; s.operation = ShapeOperation.SHAPEADD; s.entireSubPath = noktalar;
  var yol = doc.pathItems.add('gecici', [s]); yol.select();
  var r = hex(renk).rgb, d = new ActionDescriptor(), ref = new ActionReference();
  ref.putClass(s2t('contentLayer')); d.putReference(c2t('null'), ref);
  var l = new ActionDescriptor(), f = new ActionDescriptor(), k = new ActionDescriptor();
  k.putDouble(c2t('Rd  '), r.red); k.putDouble(c2t('Grn '), r.green); k.putDouble(c2t('Bl  '), r.blue);
  f.putObject(c2t('Clr '), c2t('RGBC'), k); l.putObject(c2t('Type'), s2t('solidColorLayer'), f);
  d.putObject(c2t('Usng'), s2t('contentLayer'), l);
  executeAction(c2t('Mk  '), d, DialogModes.NO);
  var kat = doc.activeLayer; kat.name = ad;
  try { doc.pathItems.getByName('gecici').remove(); } catch (e) {}
  if (g) kat.move(g, ElementPlacement.INSIDE);
  return kat;
}
function cokgen(doc, n, renk, ad, g) { var p = []; for (var i = 0; i < n.length; i++) p.push(nokta(n[i][0], n[i][1])); return sekil(doc, p, renk, ad, g); }
function dik(doc, x, y, w, h, renk, ad, g) { return cokgen(doc, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], renk, ad, g); }
function yuvarlakDik(doc, x, y, w, h, r, renk, ad, g) {
  var k = r * 0.4477, X = x + w, Y = y + h;
  return sekil(doc, [
    nokta(x + r, y, x + k, y, x + r, y), nokta(X - r, y, X - r, y, X - k, y), nokta(X, y + r, X, y + k, X, y + r), nokta(X, Y - r, X, Y - r, X, Y - k),
    nokta(X - r, Y, X - k, Y, X - r, Y), nokta(x + r, Y, x + r, Y, x + k, Y), nokta(x, Y - r, x, Y - k, x, Y - r), nokta(x, y + r, x, y + r, x, y + k)], renk, ad, g);
}
// Kemer bandı: dış yarıçap R, iç yarıçap r (r=0 ise dolu kapı)
function kemer(doc, cx, cy, R, r, alt, renk, ad, g) {
  var K = 0.5523, p = [nokta(cx - R, alt), nokta(cx - R, cy, cx - R, cy, cx - R, cy - R * K), nokta(cx, cy - R, cx - R * K, cy - R, cx + R * K, cy - R), nokta(cx + R, cy, cx + R, cy - R * K, cx + R, cy), nokta(cx + R, alt)];
  if (r > 0) p = p.concat([nokta(cx + r, alt), nokta(cx + r, cy, cx + r, cy, cx + r, cy - r * K), nokta(cx, cy - r, cx + r * K, cy - r, cx - r * K, cy - r), nokta(cx - r, cy, cx - r, cy - r * K, cx - r, cy), nokta(cx - r, alt)]);
  return sekil(doc, p, renk, ad, g);
}
function yazi(doc, t, x, y, boy, renk, font, ad, g, hiza) {
  var k = doc.artLayers.add(); k.kind = LayerKind.TEXT; var i = k.textItem;
  try { i.font = font; } catch (e) {}
  i.size = UnitValue(boy, 'px'); i.color = hex(renk); i.contents = t; i.position = [UnitValue(x, 'px'), UnitValue(y, 'px')];
  if (hiza == 'orta') i.justification = Justification.CENTER; if (hiza == 'sag') i.justification = Justification.RIGHT;
  k.name = ad; if (g) k.move(g, ElementPlacement.INSIDE); return k;
}
function akilliNesne(doc, k) { doc.activeLayer = k; executeAction(s2t('newPlacedLayer'), undefined, DialogModes.NO); return doc.activeLayer; }
// Katmana maske ekler ve maskeyi seçili bırakır (üzerine filtre uygulanabilir)
function maske(doc, k) {
  doc.activeLayer = k; var d = new ActionDescriptor(), r = new ActionReference();
  d.putClass(c2t('Nw  '), c2t('Chnl')); r.putEnumerated(c2t('Chnl'), c2t('Chnl'), c2t('Msk ')); d.putReference(c2t('At  '), r);
  d.putEnumerated(c2t('Usng'), c2t('UsrM'), c2t('RvlA')); executeAction(c2t('Mk  '), d, DialogModes.NO);
}
// Dosyayı gömülü smart object olarak yerleştirir
function yerlestir(doc, dosya, ad) {
  var d = new ActionDescriptor(); d.putPath(c2t('null'), new File(dosya));
  d.putEnumerated(c2t('FTcs'), c2t('QCSt'), c2t('Qcsa')); executeAction(c2t('Plc '), d, DialogModes.NO);
  var k = doc.activeLayer; k.name = ad; return k;
}
// Katmanı hedef kutuya oranını koruyarak sığdırır (kapla)
function kutuya(k, x, y, w, h) {
  var b = k.bounds, W = b[2].as('px') - b[0].as('px'), s = w / W * 100;
  k.resize(s, s, AnchorPosition.TOPLEFT); b = k.bounds; k.translate(UnitValue(x - b[0].as('px'), 'px'), UnitValue(y - b[1].as('px'), 'px'));
}
function psd(doc, yol) { var o = new PhotoshopSaveOptions(); o.layers = true; o.embedColorProfile = true; doc.saveAs(new File(yol), o, true, Extension.LOWERCASE); }
function png(doc, yol) { var o = new PNGSaveOptions(); o.compression = 9; doc.saveAs(new File(yol), o, true, Extension.LOWERCASE); }
function bosSil(doc) { for (var i = doc.artLayers.length - 1; i >= 0; i--) { var a = doc.artLayers[i]; if (a.name == 'Layer 1' || a.name == 'Katman 1') try { a.remove(); } catch (e) {} } }
