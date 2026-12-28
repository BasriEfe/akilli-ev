# Akıllı Ev

Antalya'da 27. kattaki bir evin akıllı ev uygulaması ve 3D gezilebilen, çok sayfalı, Türkçe ve İngilizce tanıtım sitesi.
Web Tasarımının Temelleri ve Grafik Animasyon 1 derslerinin ortak final projesi.

**Canlı site:** https://basriefe.github.io/akilli-ev/
**Uygulama:** https://basriefe.github.io/akilli-ev/app.html

## Kurulum ve çalıştırma

Node.js 22.12 ya da üstü gerekir (20 serisinde 20.19).

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` açılır. Siteyi telefonda denemek için bilgisayar ve telefon aynı Wi-Fi ağındayken `npm run dev -- --host` yazın, terminalde çıkan ağ adresini telefonda açın.

```bash
npm test          # evin hesaplarını, sahneleri, kuralları ve sayfa bağlantılarını dener
npm run build     # dist/ klasörünü üretir
npm run preview   # dist/ klasörünü yerelde açar

npm run test:tarayici   # derlenen siteyi gerçek Chrome'da dener: menü, form, taşma, 404, çevrimdışı açılış
```

`index.html` dosyasına çift tıklamak yetmez: 3D modeller ve JavaScript modülleri bir yerel sunucu ister.

## Sayfalar

| Dosya | İçerik |
|---|---|
| `index.html` | Kurşun kalem çizimden 3D sahneye giriş, kuş bakışı ev, telefona dönüşen sahne, günün akışı, odalara dalış |
| `uygulama.html` | Uygulamanın özellikleri canlı telefonda, QR kod, iPhone, Android ve bilgisayar için kurulum |
| `app.html` | Uygulamanın kendisi: telefona ve bilgisayara kurulur, çevrimdışı çalışır |
| `odalar.html` | 9 alan ve 54 cihaz: canlı kat planı, arama, süzme, aç/kapat |
| `enerji.html` | Gün boyunca güneş, pil ve şebeke; odaların anlık kullanımı; yıllık tasarruf hesabı |
| `hakkimizda.html` | Tasarım: eskizden siteye, renkler, yazı tipleri, bileşenler, Photoshop dosyaları |
| `iletisim.html` | Doğrulamalı form ve Konyaaltı haritası |
| `kaynaklar.html` | Dış kaynaklar ve lisanslar (`kaynak.txt` ile aynı liste) |
| `404.html` | Bulunamayan adresler için özel sayfa |

## Tasarım sistemi

Bütün renkler, yazı ölçüleri, boşluklar, köşe yarıçapları ve hareket eğrileri tek dosyada tutulur: `src/css/degiskenler.css`.

- **Izgara:** 1440 pikselde 72 piksel kenar boşluğu, 86 piksellik 12 kolon, 24 piksel aralık. Tasarım sayfasındaki "Izgarayı göster" düğmesi kolonları bütün sayfaların üstünde açar.
- **Renkler:** lacivert `#0E1A2B`, bronz `#C79A5E`, tarçın `#8A5426`, fildişi `#F3EAD9`, krem `#FBF6EC`
- **Yazı tipleri:** başlıklarda Marcellus, vurgularda Cormorant Garamond italik, metinde Figtree
- **Durumlar:** her düğmenin normal, üzerine gelme, klavye odağı ve kapalı hâli tasarım sayfasında canlı görünür

## Klasörler

```
src/pages      her sayfanın JavaScript dosyası
src/parca      ortak üst menü, alt bilgi, <head> parçaları, harita
src/css        degiskenler (tasarım değişkenleri), temel (bileşenler) ve sayfa stilleri
src/js/core    dil, cihaz kataloğu, ev durumu, günlük, otomasyon, enerji modeli, kat planı
src/js/uyg     uygulamanın ekranları
src/js/ana     ana sayfanın kaydırmalı bölümleri
src/js/three   dış dünya, daire, eşyalar, kamera, çizim ve boya efekti, görüntü işleme
src/js/ui      kabuk (yükleme ekranı, menü, tema), grafik, ikon, ses, asistan
public/        modeller, dokular, HDRI, görseller
photoshop/     Photoshop tasarımının JPG çıktıları
test/          ev hesapları ve sayfa denetimleri
scripts/       görsel üretme, varlık küçültme ve Photoshop betikleri
```

## Teknolojiler

HTML5, CSS3, JavaScript (ES modülleri), Vite, Three.js, GSAP + ScrollTrigger, Lenis. Arayüz için hazır tema ya da bileşen kütüphanesi kullanılmadı. Grafikler SVG ve canvas ile elde yazıldı, ikonların tamamı bu proje için çizildi.

## Nasıl çalışıyor

- Bütün sayfalar tek bir ev durumunu paylaşır (`src/js/core/store.js`). Uygulamada kapatılan ışık 3D evde de söner, başka sekmede açık olsa bile.
- Site ilk açılışta akşam görünümüyle gelir. Durum, dil, görünüm ve ses tercihi tarayıcıda (`localStorage`) saklanır. Sunucu ve veritabanı yoktur.
- Dil düğmesi sayfayı yenilemez. Türkçe metin HTML'in içindedir, İngilizcesi aynı etiketin `data-en` özelliğinde durur.
- Her 3D kontrolün bir bağlantısı vardır: `index.html#oda=mutfak&cihaz=kahve`
- 3D sahnenin temas gölgeleri, ışık taşması ve renk ayarı `src/js/three/isleme.js` içindeki kendi shader'larımızla yapılır.
- Sistemde "hareketi azalt" açıksa giriş animasyonu ve geçişler atlanır.

## Hız, erişilebilirlik ve arama

- 3D motoru ilk boyamadan sonra iner. Dünya ve daire 8 milisaniyelik parçalar hâlinde kurulur, açılışta ekran donmaz.
- Kare hızı düşerse çözünürlük kademeli azalır. Sekme gizlenince ya da sahne ekrandan çıkınca çizim durur.
- Her sayfanın kendi başlığı, açıklaması, paylaşım görseli ve JSON-LD verisi vardır. `sitemap.xml`, `robots.txt` ve `llms.txt` yayındadır.
- Bütün kontroller klavyeyle kullanılır, başlıklar sıralıdır, görsellerin açıklaması iki dildedir.

## Photoshop tasarımı

Photoshop dosyaları ve site aynı ızgarayı, renkleri ve yazı ölçülerini kullanır. Dosyaların ilk hâlini `scripts/photoshop/` içindeki betikler Photoshop 2026'da kurdu: sitenin ölçülerini okuyup yazıları, şekilleri ve Smart Object'leri katman olarak yerleştirdiler. Sonraki sadeleştirme PSD dosyalarının kendisinde yapıldı. `photoshop/` klasöründe tasarımın JPG çıktıları durur, katmanlı PSD dosyaları Grafik Animasyon 1 teslimindedir.

| Dosya | İçerik |
|---|---|
| `web.psd` | Sekiz sayfa, her biri 1440 piksel genişlikte ayrı Artboard, 12 kolonluk ızgara, 5 Layer Comp |
| `mobil.psd` | On bir telefon ekranı, 390 × 844 piksel, 3 Layer Comp |
| `stil_rehberi.psd` | Renkler, yazı ölçüleri, düğme durumları, form alanları, ikonlar |
| `wireframe.psd` | Ana sayfa ve Odalar'ın gri tonlu taslağı |
| `moodboard.psd` | Fotoğraf, renk, doku ve yazı tipi seçimi |
| `mockup.psd` | Laptop ve üç telefon, ekranlar Smart Object |

`scripts/photoshop/denetle.mjs` bir PSD'nin katman adlarını, grup sırasını, Artboard ölçülerini ve çözünürlüğünü denetler. `scripts/photoshop/yanyana.mjs` tasarımla siteyi aynı ölçüde çekip farkı yüzde olarak yazar.

## Geliştirme günlüğü

| Gün | Yapılanlar | Örnek commitler |
|---|---|---|
| 19.12.2026 | İlk sürüm: sayfalar, 3D ev, uygulama ve iki dil | [`433794d`](https://github.com/BasriEfe/akilli-ev/commit/433794d), [`f906ae8`](https://github.com/BasriEfe/akilli-ev/commit/f906ae8) |
| 23.12.2026 | Takip ekranı ve canlı plan, sayfaların yeni düzeni, 12 kolonlu ızgara, stil rehberi, erişilebilirlik, Photoshop betikleri, testler | [`ca51ae8`](https://github.com/BasriEfe/akilli-ev/commit/ca51ae8), [`14720d6`](https://github.com/BasriEfe/akilli-ev/commit/14720d6), [`171becc`](https://github.com/BasriEfe/akilli-ev/commit/171becc), [`a7d924a`](https://github.com/BasriEfe/akilli-ev/commit/a7d924a), [`1f037a9`](https://github.com/BasriEfe/akilli-ev/commit/1f037a9), [`402375a`](https://github.com/BasriEfe/akilli-ev/commit/402375a), [`6278510`](https://github.com/BasriEfe/akilli-ev/commit/6278510) |
| 24.12.2026 | Klavyeyle telefon menüsü, çevrimdışı kopya, dosya gelmediğinde açılış, gerçek Chrome testleri | [`9e4cfb3`](https://github.com/BasriEfe/akilli-ev/commit/9e4cfb3), [`ac699c1`](https://github.com/BasriEfe/akilli-ev/commit/ac699c1), [`6e4904c`](https://github.com/BasriEfe/akilli-ev/commit/6e4904c), [`7dd4c28`](https://github.com/BasriEfe/akilli-ev/commit/7dd4c28) |
| 25.12.2026 | Giriş çizimi sürerken ve bitince zemin renkleri | [`995f7e7`](https://github.com/BasriEfe/akilli-ev/commit/995f7e7), [`add3c4a`](https://github.com/BasriEfe/akilli-ev/commit/add3c4a) |
| 28.12.2026 | Menü yazılarının kontrastı, kart aralığının tasarımla eşitlenmesi, gün batımı saati, gece yarısı geçişi ve gökyüzünü fareyle sürükleme | [`9767909`](https://github.com/BasriEfe/akilli-ev/commit/9767909), [`cd7e76b`](https://github.com/BasriEfe/akilli-ev/commit/cd7e76b), [`09e45e6`](https://github.com/BasriEfe/akilli-ev/commit/09e45e6), [`7487587`](https://github.com/BasriEfe/akilli-ev/commit/7487587) |

Bütün değişiklikler: https://github.com/BasriEfe/akilli-ev/commits/main

## Yayın

`main` dalına her gönderimde `.github/workflows/yayinla.yml` önce testleri çalıştırır, geçerse siteyi derleyip GitHub Pages'te yayınlar.
