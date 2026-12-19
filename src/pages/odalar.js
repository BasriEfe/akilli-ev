// Odalar ve Cihazlar: arama, süzme, anında aç/kapat ve 3D eve bağlantı
import '../css/sayfa.css'
import { kabuk } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
import { ODALAR, CIHAZLAR, TURLER, turGrubu } from '../js/core/devices.js'
import { durum } from '../js/core/store.js'
import { bagla, guncelle, acilir } from '../js/ui/bagla.js'
import { ikonlariKoy } from '../js/ui/ikon.js'
const $ = s => document.querySelector(s), B = import.meta.env.BASE_URL
let tur = '', ara = ''
const duz = m => m.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i')
const kart = c => `<li class="cihaz" data-id="${c.id}" data-kart><img src="${B}img/cihaz/${c.id}.webp" alt="" width="440" height="440" loading="lazy"><div><h3><a href="./index.html#oda=${c.oda}&cihaz=${c.id}" data-imlec="3D'de aç|Open in 3D">${T(c.ad)}</a></h3><p data-oz="${c.id}"></p></div>${acilir(c.id) ? `<button type="button" class="anahtar" role="switch" data-tog="${c.id}" aria-label="${T(c.ad)}"><i></i></button>` : ''}</li>`
function ciz() {
  $('#turler').innerHTML = [['', ['Hepsi', 'All']], ...Object.entries(TURLER)].map(([k, a]) => `<button type="button" data-tur="${k}" aria-pressed="${tur === k}">${T(a)}</button>`).join('')
  $('#odalar').innerHTML = Object.entries(ODALAR).map(([o, v]) => { const l = CIHAZLAR.filter(c => c.oda === o); return `<section class="oda" id="${o}"><div class="sar"><div class="oda-kunye"><a class="oda-gorsel" href="./index.html#oda=${o}" data-imlec="İçeri gir|Walk in" aria-label="${T([`${v.ad[0]}, 3D'de gez`, `${v.ad[1]}, walk in 3D`])}"><img src="${B}img/oda-${o}.webp" alt="" width="1200" height="900" loading="lazy"></a><h2>${T(v.ad)}</h2><div class="oda-satir"><p>${l.length} ${T(['cihaz', 'devices'])}, ${v.m2} m², <span data-watt="${o}"></span></p><a class="cizgi-link" href="./index.html#oda=${o}">${T(['3D\'de gez', 'Walk in 3D'])}</a></div></div><ul class="cihazlar">${l.map(kart).join('')}</ul></div></section>` }).join('')
  suz(); guncelle()
}
function suz() {
  const a = duz(ara.trim()); let n = 0
  for (const o in ODALAR) { const s = document.getElementById(o); let k = 0; const odaAd = duz(ODALAR[o].ad.join(' ')); s.querySelectorAll('.cihaz').forEach(e => { const c = CIHAZLAR.find(c => c.id === e.dataset.id), v = (!tur || turGrubu(c.tur) === tur) && (!a || duz(c.ad.join(' ')).includes(a) || odaAd.includes(a)); e.hidden = !v; k += v }); s.hidden = !k; n += k }
  $('#bos').hidden = n > 0; $('#sonuc').textContent = T([`${n} cihaz listeleniyor`, `${n} devices listed`])
}
$('#ara').oninput = e => { ara = e.target.value; suz() }
$('#turler').onclick = e => { const b = e.target.closest('[data-tur]'); if (!b) return; tur = b.dataset.tur; document.querySelectorAll('[data-tur]').forEach(x => x.setAttribute('aria-pressed', x === b)); suz(); const y = $('#odalar').getBoundingClientRect().top; if (y < 0) scrollTo({ top: scrollY + y - 140, behavior: 'instant' }) }
ciz(); dilDegisince(ciz); bagla(); ikonlariKoy(); kabuk()
