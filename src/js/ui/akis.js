// Enerji akışı: güneş, pil, şebeke ve ev arasında akan güç. Uygulama ve enerji sayfası ortak kullanır.
import '../../css/canli.css'
import { T, sayi } from '../core/i18n.js'
import { akis } from '../core/takip.js'
import { ikon } from './ikon.js'

const DUGUM = {
  gunes: { x: 62, y: 46, ad: ['Güneş', 'Solar'], ikon: 'gunes', yol: 'M62 46C62 120 110 128 180 128', renk: '--g1' },
  sebeke: {
    x: 298,
    y: 46,
    ad: ['Şebeke', 'Grid'],
    ikon: 'enerji',
    yol: 'M298 46C298 120 250 128 180 128',
    renk: '--g2'
  },
  pil: { x: 180, y: 226, ad: ['Pil', 'Battery'], ikon: 'pil', yol: 'M180 226V128', renk: '--g3' }
}
// Güç eksiyse evden dışarı akar: şebekeye satılır ya da pile dolar
const yon = (k, v) =>
  k === 'sebeke' && v < -0.02
    ? ['Şebekeye', 'To grid']
    : k === 'pil' && v < -0.02
      ? ['Pile', 'To battery']
      : k === 'pil' && v > 0.02
        ? ['Pilden', 'Battery']
        : k === 'sebeke' && v > 0.02
          ? ['Şebekeden', 'From grid']
          : DUGUM[k].ad
const kw = v => (Math.abs(v) < 1 ? `${sayi(Math.abs(v) * 1000)} W` : `${sayi(Math.abs(v), 1)} kW`)

// Güneş, pil, ev ve şebeke arasındaki akış şeması
export function akisKur(kok) {
  kok.innerHTML = `<div class="akis"><svg viewBox="0 0 360 272" aria-hidden="true">${Object.entries(DUGUM)
    .map(
      ([k, d]) =>
        `<path class="ak-hat" d="${d.yol}"/><path class="ak-akan" data-hat="${k}" d="${d.yol}" style="stroke:var(${d.renk})"/>`
    )
    .join('')}</svg>
    ${Object.entries(DUGUM)
      .map(
        ([k, d]) =>
          `<div class="ak-dugum" data-dugum="${k}" style="left:${d.x / 3.6}%;top:${d.y / 2.72}%;--r:var(${d.renk})">${ikon(d.ikon, 24)}<b></b><small>${T(d.ad)}</small></div>`
      )
      .join('')}
    <div class="ak-dugum ak-ev" style="left:50%;top:47%">${ikon('ev', 28)}<b></b><small>${T(['Ev', 'House'])}</small></div></div><p class="ak-cumle" aria-live="polite"></p>`
  const g = () => {
    const a = akis()
    for (const k in DUGUM) {
      const v = a[k],
        h = kok.querySelector(`[data-hat=${k}]`),
        d = kok.querySelector(`[data-dugum=${k}]`),
        var_ = Math.abs(v) > 0.02
      h.classList.toggle('var', var_)
      h.classList.toggle('ters', v < 0)
      h.style.setProperty('--sure', `${Math.max(0.5, 2.6 - Math.abs(v) * 0.7)}s`)
      d.classList.toggle('var', var_)
      d.classList.toggle('satis', k === 'sebeke' && v < -0.02)
      d.querySelector('small').textContent = T(yon(k, v))
      d.querySelector('b').textContent =
        k === 'pil' && !var_ ? T([`%${sayi(a.doluluk)}`, `${sayi(a.doluluk)}%`]) : kw(v)
    }
    kok.querySelector('.ak-ev b').textContent = kw(a.ev)
    kok.querySelector('.ak-cumle').textContent = T(
      a.gunes > a.ev
        ? [
            `Güneş evin tamamını karşılıyor${a.pil < -0.02 ? ', fazlası pile gidiyor' : a.sebeke < -0.02 ? ', fazlası şebekeye satılıyor' : ''}.`,
            `Solar covers the whole house${a.pil < -0.02 ? ' and charges the battery' : a.sebeke < -0.02 ? ' and the rest is sold to the grid' : ''}.`
          ]
        : a.pil > 0.02
          ? [
              `Ev şu an pilden besleniyor, pil yüzde ${sayi(a.doluluk)} dolu.`,
              `The house runs on the battery, ${sayi(a.doluluk)} percent full.`
            ]
          : a.gunes > 0.02
            ? ['Güneş ve şebeke evi birlikte besliyor.', 'Solar and the grid share the load.']
            : ['Ev şu an şebekeden besleniyor.', 'The house runs on the grid right now.']
    )
  }
  g()
  return g
}
