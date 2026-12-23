// Uygulama tanıtım ve indirme sayfası. Geniş ekranda uygulamanın kendisi telefon çerçevesinde çalışır.
import '../css/panel.css'
import '../css/sayfa.css'
import '../css/uygulama.css'
import { kabuk } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
import { ikon } from '../js/ui/ikon.js'
import { kurulum } from '../js/ui/kur.js'
const $ = s => document.querySelector(s), genis = matchMedia('(min-width: 900px)')
let uyg; const ac = () => { if (genis.matches) uyg ??= import('../js/ui/uyg.js') }; ac(); genis.addEventListener('change', ac)
// Özellikler: her satır uygulamanın ilgili ekranını açar
const OZ = [
  ['ev', 'ev', ['Canlı ev planı', 'Live floor plan'], ['Işığı açık odalar planda parlar. Odaya dokununca ışığı, perdesi ve sıcaklığı gelir.', 'Lit rooms glow on the plan. Tap one for its light, curtain and temperature.']],
  ['takip/akis', 'takip', ['Takip', 'Monitor'], ['Evde ne olduysa saatiyle burada. Çalışan cihazların kalan süresi de görünür.', 'Everything that happened at home, with the time. Running devices show the time left.']],
  ['takip/guvenlik', 'guvenlik', ['Kameralar ve kilit', 'Cameras and lock'], ['Üç kamera, alarm modu ve kapı kilidi.', 'Three cameras, the alarm mode and the door lock.']],
  ['takip/enerji', 'enerji', ['Enerji akışı', 'Energy flow'], ['Güneş, pil ve şebekeden gelen güç, bugünkü tüketim ve tutar.', "Power from sun, battery and grid, today's use and cost."]],
  ['cihazlar', 'ara', ['Cihaz arama', 'Device search'], ['54 cihazı adıyla ara ya da yalnızca açık olanları gör.', 'Search 54 devices by name or see only the ones that are on.']],
  ['otomasyon', 'otomasyon', ['Kendi kuralın', 'Your own rules'], ['Zil çalarsa koridor ışığı yansın. Kuralı iki seçimle yazarsın.', 'If the doorbell rings, light the hallway. Two choices make a rule.']]
]
const ozYaz = () => { $('#ozellik').innerHTML = OZ.map(([y, i, a, b]) => `<li><a href="./app.html#/${y}" data-ac="${y}">${ikon(i, 30)}<b>${T(a)}</b><span>${T(b)}</span></a></li>`).join('') }
// Geniş ekranda özellik, yukarıdaki telefonda açılır; telefonda uygulamaya gider
$('#ozellik').addEventListener('click', async e => { const y = e.target.closest('[data-ac]')?.dataset.ac; if (!y || !genis.matches) return; e.preventDefault(); e.stopPropagation(); (await uyg).ekranAc(y); $('#tel').scrollIntoView({ behavior: 'smooth', block: 'center' }) })
dilDegisince(ozYaz); ozYaz(); kurulum(); kabuk()
