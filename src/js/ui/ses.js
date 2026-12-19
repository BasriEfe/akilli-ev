// Ses efektleri dosyasız, Web Audio ile üretilir. Varsayılan kapalıdır.
import { depo } from '../core/i18n.js'
let c, ana, deniz; export let acik = depo.oku('ozd-ses', '0') === '1'
function baslat() {
  if (c) return c.resume(); c = new AudioContext(); ana = c.createGain(); ana.gain.value = .55; ana.connect(c.destination)
  // Uzaktan gelen deniz sesi: süzülmüş gürültü, yavaş dalgalanma
  const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) d[i] = (b = b * .985 + (Math.random() * 2 - 1) * .06)
  const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; deniz = c.createGain(); deniz.gain.value = .16; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = .09; l.connect(lg).connect(deniz.gain); l.start(); s.connect(f).connect(deniz).connect(ana); s.start()
}
const ton = (f, t = 0, sure = .12, tip = 'sine', g = .16, f2) => { const o = c.createOscillator(), k = c.createGain(), z = c.currentTime + t; o.type = tip; o.frequency.setValueAtTime(f, z); if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + sure); k.gain.setValueAtTime(0, z); k.gain.linearRampToValueAtTime(g, z + .008); k.gain.exponentialRampToValueAtTime(.0008, z + sure); o.connect(k).connect(ana); o.start(z); o.stop(z + sure + .03) }
const T = { tik: () => ton(1150, 0, .05, 'triangle', .07), ac: () => { ton(523, 0, .16); ton(784, .07, .24) }, kapa: () => { ton(659, 0, .14); ton(392, .07, .22) }, gecis: () => ton(180, 0, .9, 'sine', .16, 420), zil: () => { ton(880, 0, .6); ton(698, .28, .9) }, vak: () => { ton(420, 0, .12, 'sawtooth', .09, 260); ton(400, .16, .14, 'sawtooth', .09, 240) }, kahve: () => { for (let i = 0; i < 14; i++) ton(90 + Math.random() * 60, i * .09, .12, 'triangle', .1) } }
export const cal = ad => { if (acik && c) T[ad]?.() }
export function sesSec(v) { acik = v; depo.yaz('ozd-ses', v ? '1' : '0'); if (v) { baslat(); cal('ac') } else c?.suspend() }
addEventListener('pointerdown', () => acik && baslat(), { once: true })
document.addEventListener('visibilitychange', () => { if (c && acik) document.hidden ? c.suspend() : c.resume() })
