// Güvenlik kamerası görüntüsü: evin içinden alınmış kare, üstüne saat, kayıt ışığı ve hareket kutusu çizilir.
// 3D ekranlar, cihaz paneli ve uygulama aynı fonksiyonu kullanır.
import { genel } from './store.js'

const kareler = {}
// Kareyi ilk istendiğinde indirir, gelene kadar düz zemin gösterilir
function kare(yer) {
  const ad = `${yer}-${genel.gece ? 'gece' : 'gun'}`
  if (!kareler[ad]) {
    kareler[ad] = new Image()
    kareler[ad].src = `${import.meta.env.BASE_URL}img/kamera/${ad}.webp`
  }
  return kareler[ad]
}

// Görüntünün üstündeki saat ve kamera adı
function yazi(c, metin, x, y, boy, hiza) {
  c.font = `600 ${boy}px "Figtree Variable", sans-serif`
  c.textAlign = hiza
  c.textBaseline = 'middle'
  c.shadowColor = '#000a'
  c.shadowBlur = boy * 0.4
  c.fillStyle = '#fff'
  c.fillText(metin, x, y)
  c.shadowBlur = 0
}

// Kapıdaki ziyaretçi: yüzü seçilmeyen yumuşak bir siluet, üstten gelen ışık ve hareket algılama kutusu
function ziyaretci(c, w, h, z) {
  const x = w * 0.56,
    y = h * (0.012 * Math.sin(z * 1.4)),
    gece = genel.gece
  const r = c.createLinearGradient(x - w * 0.12, h * 0.24, x + w * 0.14, h)
  r.addColorStop(0, gece ? '#59645f' : '#6b7590')
  r.addColorStop(0.35, gece ? '#2c3431' : '#333d57')
  r.addColorStop(1, gece ? '#141917' : '#1a2236')
  c.save()
  c.filter = `blur(${Math.max(2, w * 0.009)}px)`
  c.fillStyle = r
  c.beginPath()
  c.ellipse(x, h * 0.33 + y, w * 0.046, h * 0.098, 0, 0, 7)
  c.fill() // baş
  c.beginPath()
  c.roundRect(x - w * 0.026, h * 0.4 + y, w * 0.052, h * 0.09, w * 0.02)
  c.fill() // boyun
  c.beginPath()
  c.moveTo(x - w * 0.05, h * 0.455 + y)
  c.bezierCurveTo(x - w * 0.13, h * 0.48 + y, x - w * 0.135, h * 0.56 + y, x - w * 0.135, h * 0.72 + y)
  c.lineTo(x - w * 0.115, h * 1.1)
  c.lineTo(x + w * 0.115, h * 1.1)
  c.lineTo(x + w * 0.135, h * 0.72 + y)
  c.bezierCurveTo(x + w * 0.135, h * 0.56 + y, x + w * 0.13, h * 0.48 + y, x + w * 0.05, h * 0.455 + y)
  c.closePath()
  c.fill() // omuz ve gövde
  c.restore()
  c.strokeStyle = '#e2c08e'
  c.lineWidth = Math.max(1.5, w * 0.004)
  const k = w * 0.04,
    [x0, y0, x1, y1] = [x - w * 0.15, h * 0.19 + y, x + w * 0.15, h * 0.93]
  c.beginPath()
  for (const [px, py, sx, sy] of [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1]
  ]) {
    c.moveTo(px + k * sx, py)
    c.lineTo(px, py)
    c.lineTo(px, py + k * sy)
  }
  c.stroke()
}

// c: tuval bağlamı, yer: kapi | koridor | cocuk, z: saniye, biri: kapıda biri var mı
export function kameraCiz(c, w, h, yer, z, biri) {
  const r = kare(yer)
  c.fillStyle = genel.gece ? '#111614' : '#b9ad98'
  c.fillRect(0, 0, w, h)
  if (r.complete && r.naturalWidth) {
    // Kareyi alana kırparak doldurur, çok hafif salınımla canlı durur
    const o = Math.max(w / r.naturalWidth, h / r.naturalHeight) * 1.03,
      gw = r.naturalWidth * o,
      gh = r.naturalHeight * o
    c.drawImage(r, (w - gw) / 2 + Math.sin(z * 0.31) * w * 0.004, (h - gh) / 2 + Math.cos(z * 0.23) * h * 0.004, gw, gh)
  }
  if (biri) ziyaretci(c, w, h, z)
  // Sensör gürültüsü: gece daha belirgin
  c.fillStyle = genel.gece ? '#ffffff12' : '#ffffff0a'
  for (let i = 0; i < 46; i++) {
    const a = Math.sin(i * 91.7 + Math.floor(z * 11) * 13.1) * 43758.5,
      b = Math.sin(i * 47.3 + Math.floor(z * 11) * 7.7) * 24634.6
    c.fillRect((a - Math.floor(a)) * w, (b - Math.floor(b)) * h, w * 0.012, Math.max(1, h * 0.003))
  }
  if (z % 1.6 < 1) {
    c.fillStyle = '#ff4d3a'
    c.beginPath()
    c.arc(w * 0.055, h * 0.08, w * 0.012, 0, 7)
    c.fill()
  }
  yazi(c, new Date().toLocaleTimeString('tr-TR'), w * 0.955, h * 0.085, Math.max(11, w * 0.036), 'right')
}
