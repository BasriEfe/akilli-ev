// 404: karanlık kat. Işık açılınca asansör gelir, seçilen katın kapısı o sayfanın görüntüsüne açılır
import '../css/sayfa.css'
import { kabuk, azHareket } from '../js/ui/kabuk.js'
import { cal } from '../js/ui/ses.js'
const $ = s => document.querySelector(s),
  y = $('#yok'),
  g = $('#gosterge'),
  m = $('#manzara'),
  k = $('#asansor'),
  dugme = $('#isik')
// Sayfa her adreste açılabildiği için <base> kullanılır; sayfa içi bağlantı bu adrese göre düzeltilir
$('.atla').href = location.pathname + location.search + '#icerik'
let kat = 404,
  sayac,
  bekle
const bekleme = s => new Promise(r => (bekle = setTimeout(r, s)))
// Asansör göstergesindeki kat numarasını hedefe kadar sayar
const say = hedef => {
  clearInterval(sayac)
  if (azHareket) return (g.textContent = kat = hedef)
  const adim = Math.max(1, Math.round(Math.abs(kat - hedef) / 14))
  sayac = setInterval(() => {
    kat = kat > hedef ? Math.max(hedef, kat - adim) : Math.min(hedef, kat + adim)
    g.textContent = kat
    if (kat === hedef) clearInterval(sayac)
  }, 45)
}
// Kapıları kapatır, seçilen kata çıkar ve kapıyı o katın görüntüsüyle açar
async function git(a) {
  clearTimeout(bekle)
  k.classList.remove('acik')
  say(+a.dataset.kat)
  const r = new Image()
  r.src = `./img/${a.dataset.gorsel}.webp`
  await Promise.all([r.decode().catch(() => {}), bekleme(azHareket ? 0 : 620)])
  m.style.backgroundImage = `url("${r.src}")`
  k.classList.add('acik')
  if (y.classList.contains('aydinlik')) cal('ac')
}
// Asansörün ışığını açar ya da kapatır
const isik = v => {
  y.classList.toggle('aydinlik', v)
  dugme.setAttribute('aria-checked', v)
  cal(v ? 'ac' : 'kapa')
  if (v) git($('#katlar a'))
  else {
    clearTimeout(bekle)
    k.classList.remove('acik')
    say(404)
  }
}
dugme.onclick = () => isik(dugme.getAttribute('aria-checked') !== 'true')
$('#katlar').addEventListener('pointerover', e => {
  const a = e.target.closest('a')
  if (a && +a.dataset.kat !== kat) {
    y.classList.add('aydinlik')
    dugme.setAttribute('aria-checked', true)
    git(a)
  }
})
$('#katlar').addEventListener('focusin', e => {
  const a = e.target.closest('a')
  if (a && +a.dataset.kat !== kat) {
    y.classList.add('aydinlik')
    dugme.setAttribute('aria-checked', true)
    git(a)
  }
})
kabuk()
