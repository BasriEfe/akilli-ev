# Akıllı Ev

Antalya'da 27. kattaki bir evin akıllı ev uygulaması ve 3D gezilebilen, çok sayfalı tanıtım sitesi.
Web Tasarımının Temelleri ve Grafik Animasyon 1 derslerinin ortak final projesi.

Canlı site: https://basriefe.github.io/akilli-ev/

## Kurulum ve çalıştırma

Node.js 20.19 ya da üstü gerekir.

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` açılır. Siteyi telefonda denemek için bilgisayar ve telefon aynı Wi-Fi ağındayken `npm run dev -- --host` yazın, terminalde çıkan ağ adresini telefonda açın.

```bash
npm run build     # dist/ klasörünü üretir
npm run preview   # dist/ klasörünü yerelde açar
```

`index.html` dosyasına çift tıklamak yetmez: 3D modeller ve JavaScript modülleri bir yerel sunucu ister.

## Sayfalar

| Dosya | İçerik |
|---|---|
| `index.html` | Kurşun kalem çizimden gerçek sahneye giriş, kaydırmalı kamera, kuş bakışı, 9 alan, uygulama tanıtımı |
| `odalar.html` | 54 cihaz: arama, süzme, aç/kapat, 3D'de aç |
| `uygulama.html` | Uygulamanın tanıtımı, QR kod ve kurulum adımları |
| `app.html` | Uygulamanın kendisi: tam ekran açılır, telefona ve bilgisayara kurulur, çevrimdışı çalışır |
| `enerji.html` | Canlı güç, kaynak grafikleri, sahne modları, otomasyon kuralları |
| `hakkimizda.html` | Photoshop tasarım süreci |
| `iletisim.html` | Doğrulamalı form |
| `kaynaklar.html` | Dış kaynaklar ve lisanslar (`kaynak.txt` ile aynı liste) |

## Klasörler

```
src/pages      her sayfanın JavaScript dosyası
src/parca      ortak üst menü, alt bilgi ve <head> parçaları
src/css        temel (tasarım sistemi), ana, panel, sayfa, uygulama
src/js/core    dil, cihaz kataloğu, ev durumu, otomasyon, enerji modeli
src/js/three   dış dünya, daire, eşyalar, kamera, çizim ve boya efekti, cihaz sahnesi
src/js/ui      kabuk (preloader, menü, tema), panel, grafik, ikon, ses, asistan
public/        modeller, dokular, HDRI, görseller, Photoshop çıktıları
photoshop/     PSD dosyaları (kaynak/ içinde akıllı nesnelere giren ekranlar)
scripts/       varlık küçültme, görsel üretme ve Photoshop betikleri
```

## Teknolojiler

HTML5, CSS3, JavaScript (ES modülleri), Vite, Three.js, GSAP + ScrollTrigger, Lenis. Grafikler SVG ve canvas ile elde yazıldı. İkonların tamamı bu proje için çizildi.

## Nasıl çalışıyor

- Bütün sayfalar tek bir ev durumunu paylaşır (`src/js/core/store.js`). Uygulamada kapatılan ışık 3D evde de söner, başka sekmede açık olsa bile.
- Durum, dil, gece görünümü ve ses tercihi tarayıcıda (`localStorage`) saklanır. Sunucu ve veritabanı yoktur.
- Her 3D kontrolün bir bağlantısı vardır: `index.html#oda=mutfak&cihaz=kahve`
- Kare hızı düşerse çözünürlük kademeli azalır. Sekme gizlenince ya da sahne ekrandan çıkınca çizim durur.
- Sistemde "hareketi azalt" açıksa giriş animasyonu ve geçişler atlanır.

## Photoshop dosyaları

| PSD | Ne gösteriyor |
|---|---|
| `logo-simge`, `logo-yatay` | Adlandırılmış vektör katmanlar |
| `web-960gs` | 960 ızgara, kurşun kalem eskiz, 5 Layer Comp (eskiz, masaüstü, tablet, mobil, masaüstü + ızgara) |
| `doku-*` | Katman maskeleri ve akıllı nesnelerle mermer, traverten, sıva; 3D evde kullanılıyor |
| `mockup-uygulama`, `mockup-uygulama-2` | Telefon maketleri, her ekran bir akıllı nesne |

## Yayın

`main` dalına her gönderimde `.github/workflows/yayinla.yml` siteyi derleyip GitHub Pages'te yayınlar.
