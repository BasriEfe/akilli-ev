// "Olursa yap" kuralları: cihazlar birbirini tetikler. Açık/kapalı bilgisi tarayıcıda saklanır.
import { durum, genel, ayarla, dinle, olay } from './store.js'
import { depo } from './i18n.js'
export const KURALLAR = [
  { id: 'yagmur', ikon: 'yagmur', eger: ['Yağmur başlarsa', 'If it starts to rain'], yap: ['Balkon tentesi toplanır, sulama durur', 'the awning rolls in and watering stops'], bak: () => genel.hava === 'yagmurlu', is: () => { ayarla('tente', { acik: 0 }); ayarla('sulama', { on: false }) } },
  { id: 'film', ikon: 'film', eger: ['TV film açarsa', 'If the TV plays a movie'], yap: ['Salon perdesi kapanır, ışık yüzde 15 olur', 'the curtain closes, lights drop to 15 percent'], bak: () => durum.tv.on && durum.tv.app === 'film', is: () => { ayarla('perde-salon', { acik: 0 }); ayarla('isik-salon', { on: true, bri: 15 }) } },
  { id: 'gece', ikon: 'ay', eger: ['Hava kararırsa', 'When it gets dark'], yap: ['Koridor kısık yanar, kapı kilitlenir', 'the hallway glows softly and the door locks'], bak: () => genel.gece, is: () => { ayarla('isik-koridor', { on: true, bri: 25 }); ayarla('kilit', { kilitli: true }) } },
  { id: 'kapi', ikon: 'kapi', eger: ['Giriş kapısı açılırsa', 'If the front door unlocks'], yap: ['Koridor aydınlanır, Defne karşılar', 'the hallway lights up and Defne greets you'], bak: () => !durum.kilit.kilitli, is: () => { ayarla('isik-koridor', { on: true, bri: 90 }); ayarla('asistan', { on: true }) } },
  { id: 'cikis', ikon: 'enerji', eger: ['Evde kimse kalmazsa', 'If nobody is home'], yap: ['Bekleyen prizler kesilir, robot temizler', 'standby plugs cut off and the robot cleans'], bak: () => durum.alarmpanel.mod === 'disari', is: () => { ayarla('priz', { on: false }); ayarla('robot', { on: true }) } },
  { id: 'nem', ikon: 'bakim', eger: ['Duş açılırsa', 'If the shower runs'], yap: ['Banyo fanı hızlanır, ayna buğu önler', 'the fan speeds up and the mirror stays clear'], bak: () => durum.dus.on, is: () => { ayarla('fan1', { on: true, hiz: 5 }); ayarla('ayna1', { bugu: true }) } }
]
let kapali = []; try { kapali = JSON.parse(depo.oku('ozd-kural', '[]')) } catch { /* bozuk kayıt */ }
export const kuralAcik = id => !kapali.includes(id)
export function kuralSec(id, v) { kapali = kapali.filter(k => k !== id); if (!v) kapali.push(id); depo.yaz('ozd-kural', JSON.stringify(kapali)) }
export function calistir(k) { k.is(); olay([`${k.eger[0]}: ${k.yap[0].toLocaleLowerCase('tr')}.`, `${k.eger[1]}, ${k.yap[1]}.`]) }
const once = Object.fromEntries(KURALLAR.map(k => [k.id, !!k.bak()]))
dinle(t => { if (t === 'olay') return; for (const k of KURALLAR) { const v = !!k.bak(); if (v === once[k.id]) continue; once[k.id] = v; if (v && kuralAcik(k.id) && !document.hidden) setTimeout(() => calistir(k), 500) } })
