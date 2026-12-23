// Katman listesini (uret.mjs çıktısı) Photoshop katmanlarına çevirir.
// Yazılar düzenlenebilir yazı, kutular canlı şekil, ikonlar vektör; görseller ve tekrar eden parçalar akıllı nesne olur.
// Çağıran betik verir: KAYNAK (görseller), BILESEN (akıllı nesne dosyaları), GUNLUK (ilerleme dosyası)
app.displayDialogs = DialogModes.NO;
app.preferences.rulerUnits = Units.PIXELS;
app.preferences.typeUnits = TypeUnits.PIXELS;
var c2t = function (s) { return charIDToTypeID(s); }, s2t = function (s) { return stringIDToTypeID(s); };
var HAYIR = DialogModes.NO, PX = c2t('#Pxl'), YUZDE = c2t('#Prc'), ACI = c2t('#Ang');

function gunluk(m) { var f = new File(GUNLUK); f.encoding = 'UTF8'; f.lineFeed = 'Unix'; f.open('e'); f.seek(0, 2); f.write(m + '\n'); f.close(); }
function oku(yol) { var f = new File(yol), s; f.encoding = 'UTF8'; if (!f.open('r')) throw new Error('acilmadi ' + yol); s = f.read(); f.close(); return eval('(' + s + ')'); }

// --- Etkin katman ---
function aktif() { var r = new ActionReference(); r.putEnumerated(c2t('Lyr '), c2t('Ordn'), c2t('Trgt')); return r; }
function kimlik() { var r = new ActionReference(); r.putProperty(c2t('Prpr'), s2t('layerID')); r.putEnumerated(c2t('Lyr '), c2t('Ordn'), c2t('Trgt')); return executeActionGet(r).getInteger(s2t('layerID')); }
function katman() { return app.activeDocument.activeLayer; }
function ozellik(doldur) { var d = new ActionDescriptor(), v = new ActionDescriptor(); d.putReference(c2t('null'), aktif()); doldur(v); d.putObject(c2t('T   '), c2t('Lyr '), v); executeAction(c2t('setd'), d, HAYIR); }
function adVer(ad) { ozellik(function (v) { v.putString(c2t('Nm  '), ad); }); }
function opaklik(o) { if (o < 99.6) ozellik(function (v) { v.putUnitDouble(c2t('Opct'), YUZDE, Math.max(1, o)); }); }
function sec(idler) {
  for (var i = 0; i < idler.length; i++) {
    var d = new ActionDescriptor(), r = new ActionReference(); r.putIdentifier(c2t('Lyr '), idler[i]); d.putReference(c2t('null'), r);
    if (i) d.putEnumerated(s2t('selectionModifier'), s2t('selectionModifierType'), s2t('addToSelection'));
    d.putBoolean(c2t('MkVs'), false); executeAction(c2t('slct'), d, HAYIR);
  }
}

// --- Renk, geçiş, kenar, gölge ---
function renkD(h) { var d = new ActionDescriptor(); d.putDouble(c2t('Rd  '), parseInt(h.substr(0, 2), 16)); d.putDouble(c2t('Grn '), parseInt(h.substr(2, 2), 16)); d.putDouble(c2t('Bl  '), parseInt(h.substr(4, 2), 16)); return d; }
function dolguD(renk) { var f = new ActionDescriptor(); f.putObject(c2t('Clr '), c2t('RGBC'), renkD(renk)); return f; }
function gecisD(g) {
  var f = new ActionDescriptor(), gr = new ActionDescriptor(), renkler = new ActionList(), saydamlik = new ActionList(), i;
  for (i = 0; i < g.d.length; i++) {
    var x = g.d[i], c = new ActionDescriptor(), t = new ActionDescriptor(), yer = Math.round(Math.max(0, Math.min(100, x.yer)) * 40.96);
    c.putObject(c2t('Clr '), c2t('RGBC'), renkD(x.hex)); c.putEnumerated(c2t('Type'), c2t('Clry'), c2t('UsrS')); c.putInteger(c2t('Lctn'), yer); c.putInteger(c2t('Mdpn'), 50); renkler.putObject(c2t('Clrt'), c);
    t.putUnitDouble(c2t('Opct'), YUZDE, x.op); t.putInteger(c2t('Lctn'), yer); t.putInteger(c2t('Mdpn'), 50); saydamlik.putObject(c2t('TrnS'), t);
  }
  gr.putString(c2t('Nm  '), 'Ozel'); gr.putEnumerated(c2t('GrdF'), c2t('GrdF'), c2t('CstS')); gr.putDouble(c2t('Intr'), 4096); gr.putList(c2t('Clrs'), renkler); gr.putList(c2t('Trns'), saydamlik);
  // CSS açısı (0 yukarı, saat yönü) → Photoshop açısı (0 sağ, saat yönü tersi)
  f.putUnitDouble(c2t('Angl'), ACI, g.tur == 'radial' ? 0 : 90 - g.aci); f.putEnumerated(c2t('Type'), c2t('GrdT'), c2t(g.tur == 'radial' ? 'Rdl ' : 'Lnr '));
  if (g.olcek) f.putUnitDouble(c2t('Scl '), YUZDE, g.olcek);
  if (g.kay) { var o = new ActionDescriptor(); o.putUnitDouble(c2t('Hrzn'), YUZDE, g.kay[0]); o.putUnitDouble(c2t('Vrtc'), YUZDE, g.kay[1]); f.putObject(c2t('Ofst'), c2t('Pnt '), o); }
  f.putBoolean(c2t('Dthr'), true); f.putObject(c2t('Grad'), c2t('Grdn'), gr); return f;
}
function kenarD(k) {
  var s = new ActionDescriptor(); s.putInteger(s2t('strokeStyleVersion'), 2); s.putBoolean(s2t('strokeEnabled'), !!k); s.putBoolean(s2t('fillEnabled'), !k || !k.dolgusuz); if (!k) return s;
  s.putUnitDouble(s2t('strokeStyleLineWidth'), PX, k.w); s.putUnitDouble(s2t('strokeStyleLineDashOffset'), c2t('#Pnt'), 0); s.putDouble(s2t('strokeStyleMiterLimit'), 100);
  s.putEnumerated(s2t('strokeStyleLineCapType'), s2t('strokeStyleLineCapType'), s2t(k.yuvarlak ? 'strokeStyleRoundCap' : 'strokeStyleButtCap'));
  s.putEnumerated(s2t('strokeStyleLineJoinType'), s2t('strokeStyleLineJoinType'), s2t(k.yuvarlak ? 'strokeStyleRoundJoin' : 'strokeStyleMiterJoin'));
  s.putEnumerated(s2t('strokeStyleLineAlignment'), s2t('strokeStyleLineAlignment'), s2t(k.orta ? 'strokeStyleAlignCenter' : 'strokeStyleAlignInside'));
  s.putBoolean(s2t('strokeStyleScaleLock'), false); s.putBoolean(s2t('strokeStyleStrokeAdjust'), false); s.putList(s2t('strokeStyleLineDashSet'), new ActionList());
  s.putEnumerated(s2t('strokeStyleBlendMode'), c2t('BlnM'), c2t('Nrml')); s.putUnitDouble(s2t('strokeStyleOpacity'), YUZDE, k.op === undefined ? 100 : k.op);
  s.putObject(s2t('strokeStyleContent'), s2t('solidColorLayer'), dolguD(k.renk)); s.putDouble(s2t('strokeStyleResolution'), 72); return s;
}
function golgeVer(l) {
  if (!l || !l.length) return; var g = l[0], i; for (i = 1; i < l.length; i++) if (l[i].bul > g.bul) g = l[i];
  var d = new ActionDescriptor(), r = new ActionReference(), fx = new ActionDescriptor(), s = new ActionDescriptor(), op = g.op * (g.yay < 0 ? Math.max(.3, 1 + 1.15 * g.yay / (g.bul || 1)) : 1);
  s.putBoolean(c2t('enab'), true); s.putEnumerated(c2t('Md  '), c2t('BlnM'), c2t('Nrml')); s.putObject(c2t('Clr '), c2t('RGBC'), renkD(g.renk)); s.putUnitDouble(c2t('Opct'), YUZDE, Math.max(3, op)); s.putBoolean(c2t('uglg'), false);
  s.putUnitDouble(c2t('lagl'), ACI, Math.atan2(g.dy, -g.dx) * 180 / Math.PI); s.putUnitDouble(c2t('Dstn'), PX, Math.sqrt(g.dx * g.dx + g.dy * g.dy)); s.putUnitDouble(c2t('Ckmt'), PX, Math.max(0, Math.min(100, g.yay / (g.bul || 1) * 100))); s.putUnitDouble(c2t('blur'), PX, Math.max(1, Math.min(250, g.bul))); s.putUnitDouble(c2t('Nose'), YUZDE, 0); s.putBoolean(c2t('AntA'), false);
  fx.putUnitDouble(c2t('Scl '), YUZDE, 100); fx.putObject(c2t('DrSh'), c2t('DrSh'), s); r.putProperty(c2t('Prpr'), c2t('Lefx')); r.putEnumerated(c2t('Lyr '), c2t('Ordn'), c2t('Trgt')); d.putReference(c2t('null'), r); d.putObject(c2t('T   '), c2t('Lefx'), fx); executeAction(c2t('setd'), d, HAYIR);
}

// --- Şekil ---
var KOSESIZ = [[0, 0], [0, 0], [0, 0], [0, 0]];
function nokta(x, y, gx, gy, cx, cy) { var p = new PathPointInfo(); p.kind = gx === undefined ? PointKind.CORNERPOINT : PointKind.SMOOTHPOINT; p.anchor = [x, y]; p.rightDirection = gx === undefined ? [x, y] : [gx, gy]; p.leftDirection = cx === undefined ? [x, y] : [cx, cy]; return p; }
// Köşeleri elips olan kutu (kemer)
function kemer(x, y, w, h, q) {
  var k = .4477, X = x + w, Y = y + h, a = q[0], b = q[1], c = q[2], d = q[3];
  return [nokta(x + a[0], y, x + a[0] * k, y, x + a[0], y), nokta(X - b[0], y, X - b[0], y, X - b[0] * k, y), nokta(X, y + b[1], X, y + b[1] * k, X, y + b[1]), nokta(X, Y - c[1], X, Y - c[1], X, Y - c[1] * k), nokta(X - c[0], Y, X - c[0] * k, Y, X - c[0], Y), nokta(x + d[0], Y, x + d[0], Y, x + d[0] * k, Y), nokta(x, Y - d[1], x, Y - d[1] * k, x, Y - d[1]), nokta(x, y + a[1], x, y + a[1], x, y + a[1] * k)];
}
function yolAc(alt) { var l = [], i; for (i = 0; i < alt.length; i++) { var s = new SubPathInfo(); s.closed = alt[i].k; s.operation = alt[i].o ? ShapeOperation.SHAPEXOR : ShapeOperation.SHAPEADD; s.entireSubPath = alt[i].n; l.push(s); } app.activeDocument.pathItems.add('gecici', l).select(); }
function yolKapat() { try { app.activeDocument.pathItems.getByName('gecici').remove(); } catch (e) {} }
function sekil(dolgu, gecis, dikdortgen, kenar) {
  var d = new ActionDescriptor(), r = new ActionReference(), u = new ActionDescriptor(); r.putClass(s2t('contentLayer')); d.putReference(c2t('null'), r); u.putObject(c2t('Type'), s2t(gecis ? 'gradientLayer' : 'solidColorLayer'), dolgu);
  if (dikdortgen) u.putObject(c2t('Shp '), c2t('Rctn'), dikdortgen); u.putObject(s2t('strokeStyle'), s2t('strokeStyle'), kenarD(kenar)); d.putObject(c2t('Usng'), s2t('contentLayer'), u); executeAction(c2t('Mk  '), d, HAYIR);
}
function kutu(n, dx, dy) {
  var q = n.q || KOSESIZ, x = n.x + dx, y = n.y + dy, w = Math.max(.5, n.w), h = Math.max(.5, n.h), gecis = n.t == 'd', dolgu = gecis ? gecisD(n) : dolguD(n.renk || 'FFFFFF'), kenar = n.kenar ? { w: n.kenar.w, renk: n.kenar.renk, op: n.kenar.op, dolgusuz: !n.renk } : null, elips = false, i;
  for (i = 0; i < 4; i++) if (Math.abs(q[i][0] - q[i][1]) > .6) elips = true;
  if (elips) { yolAc([{ k: true, n: kemer(x, y, w, h, q) }]); sekil(dolgu, gecis, null, kenar); yolKapat(); return; }
  var s = new ActionDescriptor(); s.putInteger(s2t('unitValueQuadVersion'), 1); s.putUnitDouble(c2t('Top '), PX, y); s.putUnitDouble(c2t('Left'), PX, x); s.putUnitDouble(c2t('Btom'), PX, y + h); s.putUnitDouble(c2t('Rght'), PX, x + w);
  s.putUnitDouble(s2t('topLeft'), PX, q[0][0]); s.putUnitDouble(s2t('topRight'), PX, q[1][0]); s.putUnitDouble(s2t('bottomRight'), PX, q[2][0]); s.putUnitDouble(s2t('bottomLeft'), PX, q[3][0]); sekil(dolgu, gecis, s, kenar);
}
function vektor(n, dx, dy) {
  // İkonlar SVG dosyasından yerleştirilir: açık çizgiler tek şekilde birleşince bozuluyor
  if (n.svg) { yerlestir(KAYNAK + n.svg, n.ad); yerineKoy(n.x + dx, n.y + dy, n.w, n.h); return; }
  var alt = [], i, j; for (i = 0; i < n.yol.length; i++) { var a = n.yol[i], l = []; for (j = 0; j < a.n.length; j++) { var p = a.n[j]; l.push(p[2] === null && p[4] === null ? nokta(p[0] + dx, p[1] + dy) : nokta(p[0] + dx, p[1] + dy, (p[2] === null ? p[0] : p[2]) + dx, (p[3] === null ? p[1] : p[3]) + dy, (p[4] === null ? p[0] : p[4]) + dx, (p[5] === null ? p[1] : p[5]) + dy)); } alt.push({ k: a.k, n: l, o: a.o }); }
  yolAc(alt); sekil(dolguD(n.dolgu || n.cizgi), false, null, n.cizgi ? { w: n.kal, renk: n.cizgi, orta: true, yuvarlak: true, dolgusuz: !n.dolgu } : null); yolKapat();
}

// --- Yazı: tek katmanda birden çok yazı tipi, boy ve renk durabilir ---
var GEN = 1, YUK = 1;
function yazi(n, dx, dy) {
  var d = new ActionDescriptor(), r = new ActionReference(), t = new ActionDescriptor(), yer = new ActionDescriptor(), stiller = new ActionList(), p = new ActionDescriptor(), pa = new ActionDescriptor(), pl = new ActionList(), s = new ActionDescriptor(), sl = new ActionList(), son = n.m.length + 1, i;
  r.putClass(c2t('TxLr')); d.putReference(c2t('null'), r); t.putString(c2t('Txt '), n.m);
  // Tıklama noktası belge ölçüsünün yüzdesi olarak verilir
  yer.putUnitDouble(c2t('Hrzn'), YUZDE, (n.x + dx) / GEN * 100); yer.putUnitDouble(c2t('Vrtc'), YUZDE, (n.y + dy) / YUK * 100); t.putObject(s2t('textClickPoint'), c2t('Pnt '), yer);
  for (i = 0; i < n.a.length; i++) {
    var a = n.a[i], st = new ActionDescriptor(), ar = new ActionDescriptor(); st.putString(s2t('fontPostScriptName'), a.font); st.putUnitDouble(c2t('Sz  '), PX, a.boy); st.putBoolean(s2t('autoLeading'), false); st.putUnitDouble(c2t('Ldng'), PX, a.sat); st.putInteger(c2t('Trck'), a.iz || 0);
    if (a.kay) st.putUnitDouble(s2t('baselineShift'), PX, a.kay); if (a.alt) st.putEnumerated(s2t('underline'), s2t('underline'), s2t('underlineOnLeftInVertical')); st.putObject(c2t('Clr '), c2t('RGBC'), renkD(a.renk));
    ar.putInteger(c2t('From'), a.b); ar.putInteger(c2t('T   '), i == n.a.length - 1 ? son : a.s); ar.putObject(c2t('TxtS'), c2t('TxtS'), st); stiller.putObject(c2t('Txtt'), ar);
  }
  t.putList(c2t('Txtt'), stiller);
  p.putEnumerated(c2t('Algn'), c2t('Alg '), c2t(n.hiza == 'orta' ? 'Cntr' : (n.hiza == 'sag' ? 'Rght' : 'Left'))); p.putBoolean(s2t('hyphenate'), false); pa.putInteger(c2t('From'), 0); pa.putInteger(c2t('T   '), son); pa.putObject(s2t('paragraphStyle'), s2t('paragraphStyle'), p); pl.putObject(s2t('paragraphStyleRange'), pa); t.putList(s2t('paragraphStyleRange'), pl);
  s.putEnumerated(c2t('TEXT'), c2t('TEXT'), c2t('Pnt ')); sl.putObject(s2t('textShape'), s); t.putList(s2t('textShape'), sl); t.putEnumerated(c2t('AntA'), c2t('Annt'), c2t('AnSm')); d.putObject(c2t('Usng'), c2t('TxLr'), t); executeAction(c2t('Mk  '), d, HAYIR);
}

// --- Akıllı nesne ---
function kose() { var r = new ActionReference(); r.putProperty(c2t('Prpr'), s2t('smartObjectMore')); r.putEnumerated(c2t('Lyr '), c2t('Ordn'), c2t('Trgt')); var l = executeActionGet(r).getObjectValue(s2t('smartObjectMore')).getList(s2t('transform')), o = [], i; for (i = 0; i < 8; i++) o.push(l.getDouble(i)); return o; }
function yerineKoy(x, y, w, h) {
  var k = katman(), q = kose(), sx = w / (q[2] - q[0]) * 100, sy = h / (q[5] - q[1]) * 100;
  if (Math.abs(sx - 100) > .02 || Math.abs(sy - 100) > .02) { k.resize(sx, sy, AnchorPosition.TOPLEFT); q = kose(); }
  if (Math.abs(x - q[0]) > .01 || Math.abs(y - q[1]) > .01) k.translate(UnitValue(x - q[0], 'px'), UnitValue(y - q[1], 'px'));
}
// Dosya, katmanın adıyla gömülür: akıllı nesne açılınca belgenin adı da "ikon.svg" gibi kısa ve sade olur
function yerlestir(dosya, ad) {
  var d = new ActionDescriptor(), f = new File(dosya), t = new Folder(Folder.temp + '/akilli-ev'), g; if (!f.exists) throw new Error('dosya yok ' + dosya);
  if (!t.exists) t.create(); g = new File(t + '/' + ad.replace(/ /g, '-') + dosya.match(/\.\w+$/)[0]); if (g.exists) g.remove(); if (!f.copy(g)) throw new Error('kopyalanamadi ' + g.name); f = g;
  d.putPath(c2t('null'), f); d.putEnumerated(c2t('FTcs'), c2t('QCSt'), c2t('Qcsa')); executeAction(c2t('Plc '), d, HAYIR); g.remove();
}
function maskele(m, dx, dy) {
  yolAc([{ k: true, n: kemer(m.x + dx, m.y + dy, m.w, m.h, m.q) }]); var d = new ActionDescriptor(), a = new ActionReference(), b = new ActionReference(), c = new ActionReference();
  a.putClass(c2t('Path')); d.putReference(c2t('null'), a); b.putEnumerated(c2t('Path'), c2t('Path'), s2t('vectorMask')); d.putReference(c2t('At  '), b); c.putEnumerated(c2t('Path'), c2t('Ordn'), c2t('Trgt')); d.putReference(c2t('Usng'), c); executeAction(c2t('Mk  '), d, HAYIR); yolKapat();
}
// Aynı parça belgede ikinci kez geçiyorsa ilk katman çoğaltılır: içeriği ortaktır, biri değişince hepsi değişir
var ILK = {}, OLCU = {}, GOLGELI = {};
function hedefD() { var d = new ActionDescriptor(); d.putReference(c2t('null'), aktif()); return d; }
function nesne(n, dx, dy) {
  var o = OLCU[n.anahtar], x = Math.floor(n.x + .01) + dx, y = Math.floor(n.y + .01) + dy;
  if (ILK[n.anahtar]) {
    ILK[n.anahtar].duplicate(); sec([ILK[n.anahtar].id]); app.activeDocument.activeLayer = komsu(ILK[n.anahtar]);
    // Aslının saydamlığı ve gölgesi kopyaya geçmesin (kapalı düğme ile normal düğme aynı parçadır)
    katman().opacity = 100; if (GOLGELI[n.anahtar]) executeAction(c2t('dlfx'), hedefD(), HAYIR);
  } else { yerlestir(BILESEN + n.anahtar + '.psd', n.anahtar.replace(/^taslak-/, '')); ILK[n.anahtar] = katman(); GOLGELI[n.anahtar] = !!n.golge; }
  yerineKoy(x, y, o.w, o.h);
}
// Çoğaltılan katman, aslının hemen üstünde durur
function komsu(k) { var l = k.parent.layers, i; for (i = 1; i < l.length; i++) if (l[i] == k) return l[i - 1]; return l[0]; }
// Parçaların kendi dosyaları: stil rehberinde, web ve mobil tasarımda aynı dosyalar kullanılır
function nesneleriKur(n) {
  var i; if (n.t != 's') { if (n.c) for (i = 0; i < n.c.length; i++) nesneleriKur(n.c[i]); return; }
  if (OLCU[n.anahtar]) return; var x = Math.floor(n.x + .01), y = Math.floor(n.y + .01), w = Math.ceil(n.x + n.w - .01) - x, h = Math.ceil(n.y + n.h - .01) - y, yol = BILESEN + n.anahtar + '.psd'; OLCU[n.anahtar] = { w: w, h: h }; if (new File(yol).exists) return;
  for (i = 0; i < n.c.length; i++) nesneleriKur(n.c[i]);
  var eski = [GEN, YUK, ILK, GOLGELI]; ILK = {}; GOLGELI = {}; var b = belge(w, h, n.anahtar, true), bos = b.activeLayer; for (i = 0; i < n.c.length; i++) kur(n.c[i], b, -x, -y); bosuSil(b, bos);
  kaydetPsd(b, yol); b.close(SaveOptions.DONOTSAVECHANGES); ACIK.pop(); GEN = eski[0]; YUK = eski[1]; ILK = eski[2]; GOLGELI = eski[3]; gunluk('  parca ' + n.anahtar + ' ' + w + 'x' + h);
}

// --- Katman ağacı ---
// durum: Layer Comps'ta açılıp kapanan katmanlar. gizli: dosya açıldığında kapalı duranlar
var DURUM = {}, GIZLI = [], SAYI = 0;
function isaretle(n, k) { if (n.durum) { if (!DURUM[n.durum]) DURUM[n.durum] = []; DURUM[n.durum].push(k); } if (n.gizli) GIZLI.push(k); }
function kur(n, ust, dx, dy) {
  var i, k; SAYI++;
  if (n.t == 'g') { k = ust.layerSets.add(); k.name = n.ad; for (i = 0; i < n.c.length; i++) kur(n.c[i], k, dx, dy); isaretle(n, k); return k; }
  if (n.t == 'i') { yerlestir(KAYNAK + n.dosya, n.ad); yerineKoy(n.x + dx, n.y + dy, n.w, n.h); if (n.maske) maskele(n.maske, dx, dy); } else if (n.t == 's') nesne(n, dx, dy); else if (n.t == 'y') yazi(n, dx, dy); else if (n.t == 'p') vektor(n, dx, dy); else kutu(n, dx, dy);
  adVer(n.ad); if (n.op !== undefined) opaklik(n.op); golgeVer(n.golge); k = katman(); if (ust.typename == 'LayerSet') k.move(ust, ElementPlacement.INSIDE); isaretle(n, k); return k;
}

// --- Belge ---
var ACIK = [];
function belge(w, h, ad, saydam) { GEN = w; YUK = h; var b = app.documents.add(UnitValue(w, 'px'), UnitValue(h, 'px'), 72, ad, NewDocumentMode.RGB, saydam ? DocumentFill.TRANSPARENT : DocumentFill.WHITE); ACIK.push(b); return b; }
// Boş başlangıç katmanı. İlk şekil onun yerine geçtiyse silinecek bir şey kalmamıştır
function bosuSil(b, bos) { try { if (b.layers.length > 1) bos.remove(); } catch (e) {} }
function kapatHepsi() { for (var i = ACIK.length - 1; i >= 0; i--) try { ACIK[i].close(SaveOptions.DONOTSAVECHANGES); } catch (e) {} ACIK = []; }
function kaydetPsd(b, yol) { var o = new PhotoshopSaveOptions(); o.layers = true; o.embedColorProfile = true; b.saveAs(new File(yol), o, true, Extension.LOWERCASE); }
function kaydetJpg(b, yol, kalite) { var o = new JPEGSaveOptions(); o.quality = kalite || 11; o.embedColorProfile = true; o.formatOptions = FormatOptions.STANDARDBASELINE; b.saveAs(new File(yol), o, true, Extension.LOWERCASE); }
// Kayıtta soru penceresi açılmasın diye uyumluluk tercihi geçici değişir, sonunda eski hâline döner
function calistir(f) { var eski = app.preferences.maximizeCompatibility; app.preferences.maximizeCompatibility = QueryStateType.ALWAYS; try { f(); return 'tamam'; } catch (e) { var m = 'HATA ' + e + ' satir ' + e.line; gunluk(m); kapatHepsi(); return m; } finally { app.preferences.maximizeCompatibility = eski; } }

// --- Çalışma yüzeyi (Artboard) ---
// Gruplar önce belgede yerlerine kurulur, sonra seçilip çalışma yüzeyine alınır
function yuzeyD(p) { var k = new ActionDescriptor(); k.putDouble(c2t('Top '), p.y); k.putDouble(c2t('Left'), p.x); k.putDouble(c2t('Btom'), p.y + p.h); k.putDouble(c2t('Rght'), p.x + p.w); return k; }
function yuzey(p, idler) {
  sec(idler); var d = new ActionDescriptor(), r = new ActionReference(), u = new ActionDescriptor(); r.putClass(s2t('artboardSection')); d.putReference(c2t('null'), r); d.putReference(c2t('From'), aktif()); u.putString(c2t('Nm  '), p.ad); d.putObject(c2t('Usng'), s2t('artboardSection'), u); d.putObject(s2t('artboardRect'), s2t('classFloatRect'), yuzeyD(p)); executeAction(c2t('Mk  '), d, HAYIR);
  var k = katman(), a = new ActionDescriptor(), ar = new ActionReference(), b = new ActionDescriptor(); ar.putIdentifier(c2t('Lyr '), kimlik()); a.putReference(c2t('null'), ar); b.putObject(s2t('artboardRect'), s2t('classFloatRect'), yuzeyD(p)); b.putString(s2t('artboardPresetName'), ''); b.putObject(c2t('Clr '), c2t('RGBC'), renkD(p.zemin)); b.putInteger(s2t('artboardBackgroundType'), 4); a.putObject(s2t('artboard'), s2t('artboard'), b); executeAction(s2t('editArtboardEvent'), a, HAYIR);
  k.name = p.ad; if (k.layers.length != idler.length) throw new Error(p.ad + ': yuzeyde ' + k.layers.length + ' katman var, ' + idler.length + ' olmali'); return k;
}
// 12 kolonlu ızgara: tek şekil katmanı ve kılavuz çizgileri
function izgara(b, p, iz) {
  var yol = [], i, x; for (i = 0; i < iz.kolon; i++) { x = iz.kenar + i * (iz.gen + iz.oluk); yol.push({ k: true, o: 0, n: [[x, 0, null, null, null, null], [x + iz.gen, 0, null, null, null, null], [x + iz.gen, p.h, null, null, null, null], [x, p.h, null, null, null, null]] }); b.guides.add(Direction.VERTICAL, UnitValue(p.x + x, 'px')); b.guides.add(Direction.VERTICAL, UnitValue(p.x + x + iz.gen, 'px')); }
  // Açık duran grubun içine düşmesin: ızgara her zaman en üstte, grupların dışında durur
  var k = kur({ t: 'p', ad: 'izgara', yol: yol, dolgu: 'D4572A', op: 14, durum: 'izgara', gizli: true }, b, p.x, p.y); k.move(b.layers[0], ElementPlacement.PLACEBEFORE); return k;
}
