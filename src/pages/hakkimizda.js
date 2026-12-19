// Aile sayfası: hikâye, zaman çizgisi ve Photoshop tasarım süreci
import '../css/sayfa.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { kabuk, azHareket, lenis } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
const $ = s => document.querySelector(s); gsap.registerPlugin(ScrollTrigger); lenis?.on('scroll', ScrollTrigger.update)
// Eskiz ve site karşılaştırması
const k = $('#karsilastir'), g = k.querySelector('input'); g.oninput = () => k.style.setProperty('--k', g.value + '%')
$('#comp-sec').onclick = e => { const b = e.target.closest('button'); if (!b) return;[...b.parentElement.children].forEach((x, i) => { x.setAttribute('aria-pressed', x === b); $('#comp').children[i].classList.toggle('gor', x === b) }) }
const katman = () => { $('#katmanlar').innerHTML = [['960 Izgara', '960 grid'], ['Eskiz (Kurşun Kalem)', 'Sketch (pencil)'], ['Masaüstü 960', 'Desktop 960'], ['Tablet 768', 'Tablet 768'], ['Mobil 390', 'Mobile 390'], ['Üst Menü', 'Header'], ['Kahraman', 'Hero'], ['Başlıklar', 'Headings'], ['Canlı Bilgi', 'Live facts'], ['Aksiyon', 'Action']].map(x => `<li>${T(x)}</li>`).join('') }; katman(); dilDegisince(katman)
kabuk().then(() => {
  if (azHareket) return
  gsap.from('.zaman-dolu', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '#zaman', start: 'top 70%', end: 'bottom 60%', scrub: .6 } })
  document.querySelectorAll('.zaman li:not(.zaman-dolu)').forEach(l => gsap.from(l.children, { y: 40, opacity: 0, filter: 'blur(6px)', duration: 1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 82%' } }))
  gsap.fromTo('.hikaye-gorsel img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.hikaye', start: 'top bottom', end: 'bottom center', scrub: true } })
  gsap.fromTo(k, { '--k': '92%' }, { '--k': '50%', duration: 1.8, ease: 'power3.inOut', scrollTrigger: { trigger: k, start: 'top 70%' } })
})
