// İletişim formu: alan alan doğrulama ve gönderilince zarfın kapanıp kapıdan girdiği animasyon
import '../css/sayfa.css'
import gsap from 'gsap'
import { kabuk, azHareket } from '../js/ui/kabuk.js'
import { T, dilDegisince } from '../js/core/i18n.js'
import { cal } from '../js/ui/ses.js'
import { ayarla, olay } from '../js/core/store.js'
const $ = s => document.querySelector(s), f = $('#form'), hatali = new Set()
const KURAL = { ad: v => v.trim().length < 2 && ['Adını en az iki harfle yaz.', 'Enter your name with at least two letters.'], eposta: v => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) && ['E-postayı ad@ornek.com biçiminde yaz.', 'Write the email like name@example.com.'], mesaj: v => v.trim().length < 10 && ['Mesajın en az 10 karakter olsun.', 'Write at least 10 characters.'] }
const bak = a => { const e = f.elements[a], h = KURAL[a](e.value); e.setAttribute('aria-invalid', !!h); $(`#${a}-h`).textContent = h ? T(h) : ''; h ? hatali.add(a) : hatali.delete(a); return !h }
for (const a in KURAL) { f.elements[a].onblur = () => f.elements[a].value && bak(a); f.elements[a].oninput = () => { if (hatali.has(a)) bak(a); if (a === 'mesaj') $('#sayac').textContent = `${f.elements.mesaj.value.length} / 600` } }
dilDegisince(() => { for (const a of hatali) bak(a); if (!$('#basari').hidden) yaz() })
const yaz = () => { const ad = f.elements.ad.value.trim().split(' ')[0], b = $('#basari'); b.querySelector('h2').textContent = T([`Mektubun kapıda, ${ad}.`, `Your letter is at the door, ${ad}.`]); b.querySelector('p').textContent = T(['Bu bir okul projesi olduğu için mesaj bir sunucuya gitmez, yalnızca bu ekranda kalır.', 'This is a school project, so the message is not sent to a server. It stays on this screen.']); b.querySelector('button').textContent = T(['Yeni mesaj yaz', 'Write another']) }
f.onsubmit = e => {
  e.preventDefault(); const k = Object.keys(KURAL).filter(a => !bak(a))
  if (k.length) { f.elements[k[0]].focus(); k.forEach(a => { const p = f.elements[a].parentElement; p.classList.remove('sallan'); p.offsetWidth; p.classList.add('sallan') }); return }
  const b = $('#basari'); b.hidden = false; f.classList.add('gitti'); f.querySelectorAll('input,textarea,select,[type=submit]').forEach(x => (x.disabled = true))
  b.innerHTML = `<svg viewBox="0 0 280 240" aria-hidden="true"><path d="M60 236V116a80 80 0 0 1 160 0v120z" fill="#0e1a2b"/><path class="isik" d="M78 236V118a62 62 0 0 1 124 0v118z" fill="#ffcf8f" opacity="0"/><path class="kanat" d="M78 236V118a62 62 0 0 1 124 0v118z" fill="#4a2c1a"/><circle class="kanat" cx="186" cy="168" r="5" fill="#e2c08e"/><g class="zarf"><rect x="90" y="120" width="100" height="66" rx="4" fill="#fbf6ec" stroke="#c79a5e" stroke-width="2"/><path d="M90 186l38-34M190 186l-38-34" stroke="#c79a5e" stroke-width="2"/><path class="kapak" d="M90 122l50 38 50-38z" fill="#f0e3c8" stroke="#c79a5e" stroke-width="2" stroke-linejoin="round"/><circle class="muhur" cx="140" cy="157" r="10" fill="#8a5426"/></g></svg><h2 tabindex="-1" style="font-size:clamp(1.6rem,1.2rem + 1.4vw,2.4rem)"></h2><p></p><button type="button" class="dugme cizgili"></button>`; yaz(); cal('gecis')
  b.querySelector('button').onclick = () => { f.reset(); f.classList.remove('gitti'); b.hidden = true; f.querySelectorAll(':disabled').forEach(x => (x.disabled = false)); $('#sayac').textContent = '0 / 600'; f.elements.ad.focus() }
  const z = gsap.timeline({ defaults: { ease: 'power3.inOut' } }); z.from('.zarf', { y: -120, opacity: 0, duration: .7, ease: 'back.out(1.4)' }).from('.kapak', { scaleY: -1, transformOrigin: '50% 0%', duration: .5 }).from('.muhur', { scale: 0, transformOrigin: 'center', duration: .4, ease: 'back.out(3)' }).to('.kanat', { scaleX: .08, transformOrigin: '100% 50%', duration: .7 }, '+=.1').to('.isik', { opacity: 1, duration: .5 }, '<.2').to('.zarf', { scale: .25, y: 20, opacity: 0, transformOrigin: 'center', duration: .8 }).to('.kanat', { scaleX: 1, duration: .6 }).from('#basari h2, #basari p, #basari button', { y: 24, opacity: 0, stagger: .12, duration: .7, ease: 'power3.out' }, '-=.5')
  if (azHareket) z.progress(1); b.querySelector('h2').focus({ preventScroll: true })
}
// Pirinç zil: evdeki kapı zili de çalar
$('#zil').onclick = e => { const z = e.currentTarget; z.classList.remove('calar'); z.offsetWidth; z.classList.add('calar'); cal('zil'); ayarla('zil', { _cal: Date.now() }); olay(['Zil çaldı, evde duyuldu.', 'The bell rang, the house heard it.']) }
kabuk()
