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
const OZ = [['ev', 'ev', ['Ana ekran', 'Home screen'], ['Hava, güç, kapı ve sahneler.', 'Weather, power, door and scenes.']], ['odalar', 'odalar', ['Odalar', 'Rooms'], ['Her odanın cihazları ve anlık gücü.', 'Devices and live power of each room.']], ['cihaz/kahve', 'mutfak', ['Cihaz kontrolü', 'Device control'], ['54 cihazın her biri için ayrı kontrol ekranı.', 'A control screen for each of the 54 devices.']], ['guvenlik', 'guvenlik', ['Kameralar ve kilit', 'Cameras and lock'], ['Canlı görüntü, alarm modu ve kapı kilidi.', 'Live views, alarm modes and the door lock.']], ['enerji', 'enerji', ['Enerji', 'Energy'], ['Güneş, pil ve şebekenin günlük payı.', 'Daily share of sun, battery and grid.']], ['otomasyon', 'otomasyon', ['Otomasyonlar', 'Automations'], ['Kuralları aç ya da kapat.', "Turn rules on or off."]]]
const ozYaz = () => { $('#ozellik').innerHTML = OZ.map(([y, i, a, b]) => `<li><a href="./app.html#/${y}" data-ac="${y}">${ikon(i, 30)}<b>${T(a)}</b><span>${T(b)}</span></a></li>`).join('') }
// Geniş ekranda özellik, yukarıdaki telefonda açılır; telefonda uygulamaya gider
$('#ozellik').addEventListener('click', async e => { const y = e.target.closest('[data-ac]')?.dataset.ac; if (!y || !genis.matches) return; e.preventDefault(); e.stopPropagation(); (await uyg).ekranAc(y); $('#tel').scrollIntoView({ behavior: 'smooth', block: 'center' }) })
dilDegisince(ozYaz); ozYaz(); kurulum(); kabuk()
