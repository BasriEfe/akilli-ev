// Ses efektleri dosyasız, Web Audio ile üretilir. Varsayılan kapalıdır.
import { depo } from '../core/i18n.js'
let c, ana, deniz
export let acik = depo.oku('ozd-ses', '0') === '1'
// Ses motorunu ilk dokunuşta açar, tarayıcılar daha önce izin vermez
function baslat() {
  if (c) return c.resume()
  c = new AudioContext()
  ana = c.createGain()
  ana.gain.value = 0.55
  ana.connect(c.destination)
  // Uzaktan gelen deniz sesi: süzülmüş gürültü, yavaş dalgalanma
  const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate),
    d = n.getChannelData(0)
  let b = 0
  for (let i = 0; i < d.length; i++) d[i] = b = b * 0.985 + (Math.random() * 2 - 1) * 0.06
  const s = c.createBufferSource()
  s.buffer = n
  s.loop = true
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = 520
  deniz = c.createGain()
  deniz.gain.value = 0.16
  const l = c.createOscillator(),
    lg = c.createGain()
  l.frequency.value = 0.11
  lg.gain.value = 0.09
  l.connect(lg).connect(deniz.gain)
  l.start()
  s.connect(f).connect(deniz).connect(ana)
  s.start()
}
// Kısa bir ses üretir. Ses dosyası kullanılmaz
const ton = (f, t = 0, sure = 0.12, tip = 'sine', g = 0.16, f2) => {
  const o = c.createOscillator(),
    k = c.createGain(),
    z = c.currentTime + t
  o.type = tip
  o.frequency.setValueAtTime(f, z)
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + sure)
  k.gain.setValueAtTime(0, z)
  k.gain.linearRampToValueAtTime(g, z + 0.008)
  k.gain.exponentialRampToValueAtTime(0.0008, z + sure)
  o.connect(k).connect(ana)
  o.start(z)
  o.stop(z + sure + 0.03)
}
const T = {
  tik: () => ton(1150, 0, 0.05, 'triangle', 0.07),
  ac: () => {
    ton(523, 0, 0.16)
    ton(784, 0.07, 0.24)
  },
  kapa: () => {
    ton(659, 0, 0.14)
    ton(392, 0.07, 0.22)
  },
  gecis: () => ton(180, 0, 0.9, 'sine', 0.16, 420),
  zil: () => {
    ton(880, 0, 0.6)
    ton(698, 0.28, 0.9)
  },
  vak: () => {
    ton(420, 0, 0.12, 'sawtooth', 0.09, 260)
    ton(400, 0.16, 0.14, 'sawtooth', 0.09, 240)
  },
  kahve: () => {
    for (let i = 0; i < 14; i++) ton(90 + Math.random() * 60, i * 0.09, 0.12, 'triangle', 0.1)
  }
}
export const cal = ad => {
  if (acik && c) T[ad]?.()
}
export function sesSec(v) {
  acik = v
  depo.yaz('ozd-ses', v ? '1' : '0')
  if (v) {
    baslat()
    cal('ac')
  } else c?.suspend()
}
addEventListener('pointerdown', () => acik && baslat(), { once: true })
document.addEventListener('visibilitychange', () => {
  if (c && acik) document.hidden ? c.suspend() : c.resume()
})
