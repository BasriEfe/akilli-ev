// PSD dosyalarını Photoshop'u açmadan okur ve ders şartlarına göre denetler:
// kısa ve küçük harfli adlar, gruplar ve sıraları, zeminin yeri, bağlı maskeler, çalışma yüzeyi ölçüleri,
// 72 dpi, RGB, düzenlenebilir yazılar, akıllı nesneler, Layer Comps, kılavuzlar.
// Kullanım: node scripts/photoshop/denetle.mjs [--agac] dosya.psd …
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { basename } from 'node:path'

export function oku(yol) {
  const b = readFileSync(yol)
  let i = 0
  const u16 = () => ((i += 2), b.readUInt16BE(i - 2)),
    i16 = () => ((i += 2), b.readInt16BE(i - 2)),
    u32 = () => ((i += 4), b.readUInt32BE(i - 4)),
    i32 = () => ((i += 4), b.readInt32BE(i - 4)),
    s4 = () => ((i += 4), b.toString('latin1', i - 4, i)),
    atla = () => {
      const n = u32()
      i += n
    }
  if (s4() !== '8BPS') throw new Error('PSD değil ' + yol)
  const surum = u16()
  i += 6
  const kanal = u16(),
    h = u32(),
    w = u32(),
    bit = u16(),
    mod = u16(),
    buyuk = surum === 2
  atla()
  const o = {
    yol,
    w,
    h,
    kanal,
    bit,
    mod: { 3: 'RGB', 1: 'Gri', 4: 'CMYK' }[mod] || mod,
    comp: [],
    kilavuz: { dikey: 0, yatay: 0 },
    katman: []
  }
  // Görsel kaynakları
  const kSon = i + 4 + b.readUInt32BE(i)
  i += 4
  while (i < kSon - 8) {
    if (s4() !== '8BIM') break
    const id = u16(),
      n = b[i]
    i += 1 + n + ((n + 1) % 2)
    const uz = u32(),
      bas = i
    if (id === 1005) {
      o.dpi = b.readUInt32BE(bas) / 65536
      o.dpiBirim = b.readUInt16BE(bas + 4)
    } else if (id === 1032) {
      const ks = b.readUInt32BE(bas + 12)
      for (let k = 0; k < ks; k++) b[bas + 16 + k * 5 + 4] ? o.kilavuz.yatay++ : o.kilavuz.dikey++
    } else if (id === 1065) o.comp = compAdlari(b.subarray(bas, bas + uz))
    i = bas + uz + (uz % 2)
  }
  i = kSon
  const ulong = () => {
    if (!buyuk) return u32()
    const y = u32()
    return y * 2 ** 32 + u32()
  }
  const kbUz = ulong(),
    kbSon = kbUz + i
  if (kbSon > b.length) o.eksik = true
  ulong()
  const say = Math.abs(i16()),
    kat = []
  for (let k = 0; k < say; k++) {
    const K = { ust: i32(), sol: i32(), alt: i32(), sag: i32() },
      nk = u16()
    i += nk * (buyuk ? 10 : 6)
    if (s4() !== '8BIM') throw new Error('katman kaydı bozuk')
    K.karisim = s4()
    K.opak = b[i]
    K.kirp = b[i + 1]
    K.gizli = !!(b[i + 2] & 2)
    i += 4
    const ekUz = u32(),
      ekSon = ekUz + i
    atla()
    atla()
    const pn = b[i]
    K.ad = b.toString('latin1', i + 1, i + 1 + pn)
    i += Math.ceil((pn + 1) / 4) * 4
    while (i < ekSon - 8) {
      const im = s4()
      if (im !== '8BIM' && im !== '8B64') break
      const an = s4(),
        uzun =
          buyuk &&
          [
            'LMsk',
            'Lr16',
            'Lr32',
            'Layr',
            'Mt16',
            'Mt32',
            'Mtrn',
            'Alph',
            'FMsk',
            'lnk2',
            'FEid',
            'FXid',
            'PxSD'
          ].includes(an)
            ? ulong()
            : u32(),
        bas = i
      if (an === 'luni') {
        const n = b.readUInt32BE(bas)
        K.ad = Buffer.from(b.subarray(bas + 4, bas + 4 + n * 2))
          .swap16()
          .toString('utf16le')
          .replace(/\0+$/, '')
      } else if (an === 'lsct' || an === 'lsdk') K.bolum = b.readUInt32BE(bas)
      else if (an === 'artb' || an === 'artd') {
        const r = dortgen(b.subarray(bas, bas + uzun))
        if (r) K.pano = r
      } else if (['SoLd', 'PlLd', 'SoLE'].includes(an)) K.nesne = true
      else if (an === 'TySh') K.yazi = true
      else if (['vmsk', 'vsms'].includes(an)) {
        K.sekil = true
        // Bayrağın ikinci biti: maske katmana bağlı değil (katman taşınınca maske yerinde kalır)
        K.bagsiz = !!(b.readUInt32BE(bas + 4) & 2)
      } else if (an === 'vogk') K.canli = true
      i = bas + uzun
    }
    i = ekSon
    kat.push(K)
  }
  // Kayıtlar alttan üste sıralı: ağaç tersten kurulur
  const kok = { ad: basename(yol), c: [] },
    yig = [kok]
  for (const K of kat.reverse()) {
    if (K.bolum === 3) {
      yig.pop()
      continue
    }
    const u = yig[yig.length - 1]
    u.c.push(K)
    if (K.bolum === 1 || K.bolum === 2) {
      K.c = []
      K.grup = true
      yig.push(K)
    }
  }
  o.katman = kok.c
  o.boyut = b.length
  return o
}
const compAdlari = b => {
  const o = []
  for (let k = 0; k < b.length - 12; k++)
    if (b.toString('latin1', k, k + 4) === 'Nm  ' && b.toString('latin1', k + 4, k + 8) === 'TEXT') {
      const n = b.readUInt32BE(k + 8)
      o.push(
        Buffer.from(b.subarray(k + 12, k + 12 + n * 2))
          .swap16()
          .toString('utf16le')
          .replace(/\0+$/, '')
      )
    }
  return o
}
const dortgen = b => {
  const f = a => {
    const k = b.indexOf(a + 'doub', 0, 'latin1')
    return k < 0 ? null : b.readDoubleBE(k + a.length + 4)
  }
  const t = f('Top '),
    l = f('Left'),
    d = f('Btom'),
    r = f('Rght')
  return t === null ? null : { x: l, y: t, w: r - l, h: d - t }
}

const KOTU =
    /^(layer|katman|group|grup|shape|sekil|rectangle|dikdortgen|ellipse|artboard|calisma yuzeyi|background|arka plan|smart object)$/i,
  KOPYA = /\b(copy|kopya|kopyasi)\b/i,
  // Sayfanın üstünde yüzen parçalar bölüm sırasına girmez
  YUZEN = ['menu', 'acik menu', 'asistan', 'izgara']
// Grubun kapladığı dikey aralık
export const alan = k => {
  if (!k.c) return k.sag > k.sol ? [k.ust, k.alt] : null
  const L = k.c
    .filter(q => !YUZEN.includes(q.ad))
    .map(alan)
    .filter(Boolean)
  return L.length ? [Math.min(...L.map(a => a[0])), Math.max(...L.map(a => a[1]))] : null
}
export function denetle(o, { pano, w, h } = {}) {
  const hata = [],
    say = { katman: 0, grup: 0, yazi: 0, sekil: 0, nesne: 0, piksel: 0 }
  const ad = (k, a) => {
    if (!k.ad.trim()) hata.push('boş ad: ' + a)
    if (/[^\x20-\x7e]/.test(k.ad)) hata.push('ASCII dışı harf: ' + a)
    if (k.ad !== k.ad.toLowerCase()) hata.push('büyük harf: ' + a)
    if (/\d$/.test(k.ad)) hata.push('numaralı ad: ' + a)
    if (k.ad.length > 20) hata.push('uzun ad: ' + a)
    if (KOTU.test(k.ad)) hata.push('adsız katman: ' + a)
    if (KOPYA.test(k.ad)) hata.push('kopya adı: ' + a)
  }
  const gez = (d, yol, derin) => {
    d.forEach((k, i) => {
      const a = yol + '/' + k.ad
      ad(k, a)
      k.grup ? say.grup++ : say.katman++
      if (k.yazi) say.yazi++
      if (k.sekil && !k.yazi && !k.nesne) say.sekil++
      if (k.nesne) say.nesne++
      if (!k.grup && !k.yazi && !k.nesne && !k.sekil) {
        say.piksel++
        hata.push('piksele çevrilmiş katman: ' + a)
      }
      if (k.bagsiz) hata.push('maskesi bağlı değil: ' + a)
      if (d.findIndex(q => q.ad === k.ad) !== i) hata.push('aynı ad: ' + a)
      if (derin === 0 && !k.pano) hata.push('çalışma yüzeyi dışında: ' + a)
      if (derin === 1 && !k.grup && !['zemin', 'izgara'].includes(k.ad)) hata.push('grupsuz katman: ' + a)
      if (derin > 2 && k.grup) hata.push('fazla iç içe grup: ' + a)
      if (k.grup && !k.c.length) hata.push('boş grup: ' + a)
      if (k.ad === 'zemin' && i !== d.length - 1) hata.push('zemin en altta değil: ' + a)
      if (k.c) gez(k.c, a, derin + 1)
    })
  }
  gez(o.katman, basename(o.yol), 0)
  for (const c of o.comp) ad({ ad: c }, 'Layer Comps/' + c)
  // Gruplar sayfadaki sırayla dizilir ve birbirinin alanına girmez
  for (const p of o.katman.filter(k => k.pano)) {
    const L = p.c
      .filter(k => k.grup && !(YUZEN.includes(k.ad) && alan(k)?.[0] < p.pano.y + 40))
      .map(k => [k.ad, alan(k)])
    L.slice(1).forEach(([a, r], i) => {
      const [b, u] = L[i]
      if (r[1] <= u[0] + 2) hata.push(`sıra: ${p.ad}/${a}, ${b} grubunun üstünde duruyor`)
    })
  }
  if (o.eksik) hata.push('dosya eksik yazılmış')
  if (Math.abs((o.dpi || 0) - 72) > 0.01) hata.push('çözünürlük ' + o.dpi)
  if (o.mod !== 'RGB') hata.push('renk modu ' + o.mod)
  const p = o.katman.filter(k => k.pano)
  if (pano && p.length < pano) hata.push(`çalışma yüzeyi ${p.length} < ${pano}`)
  if (w)
    for (const k of p)
      if (Math.abs(k.pano.w - w) > 0.01 || (h && Math.abs(k.pano.h - h) > 0.01))
        hata.push(`${k.ad} ölçüsü ${k.pano.w}x${k.pano.h}`)
  return { hata, say, pano: p.map(k => `${k.ad} ${k.pano.w}x${k.pano.h}`) }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const agac = process.argv.includes('--agac')
  let kotu = 0
  for (const y of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
    const o = oku(y),
      r = denetle(o)
    kotu += r.hata.length
    console.log(
      `${basename(y)}  ${o.w}x${o.h} ${o.dpi} dpi ${o.mod}  ${(o.boyut / 1048576).toFixed(1)} MB  ${JSON.stringify(r.say)}\n  çalışma yüzeyi: ${r.pano.join(', ') || '-'}\n  Layer Comps: ${o.comp.join(', ') || '-'}  kılavuz: ${o.kilavuz.dikey} dikey ${o.kilavuz.yatay} yatay\n  ${r.hata.length ? 'SORUN ' + r.hata.length + '\n   ' + r.hata.slice(0, 40).join('\n   ') : 'TEMİZ'}`
    )
    if (agac) {
      const yaz = (d, n) =>
        d.forEach(k => {
          console.log(
            '   ' +
              '  '.repeat(n) +
              (k.grup ? (k.pano ? '▣ ' : '▸ ') : k.yazi ? 'T ' : k.nesne ? '◈ ' : k.sekil ? '◻ ' : '· ') +
              k.ad +
              (k.gizli ? ' (gizli)' : '') +
              (k.kirp ? ' ↳' : '') +
              ` [${k.sol},${k.ust},${k.sag - k.sol}x${k.alt - k.ust}]`
          )
          if (k.c) yaz(k.c, n + 1)
        })
      yaz(o.katman, 0)
    }
  }
  process.exitCode = kotu ? 1 : 0
}
