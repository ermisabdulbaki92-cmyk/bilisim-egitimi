# Bilişim Eğitimi — Etkileşimli Web Uygulaması

27 ünite, 7 etkileşimli simülasyon, kopyalanabilir kod blokları, 60 soruluk test, flashcard destekli 97 terimli sözlük, 18 ek rehber ve tarayıcı tabanlı ilerleme takibinden oluşan ücretsiz, kurulumsuz statik web sitesi.

## Dosya Yapısı

- `index.html` — Ana HTML sayfası, SEO / Open Graph paylaşım etiketleri, SVG favicon
- `styles.css` — Açık/koyu tema destekli modern tasarım sistemi ve yazdırma (PDF) stilleri
- `data.js` — Tüm üniteler (1–27), test soruları (1–60), sözlük (97 terim) ve ekler verisi
- `simulations.js` — 7 etkileşimli simülasyon (Donanım, Linux Terminal, Ağ/DNS, Siber Güvenlik, Algoritma, Canlı SQL, HTML/CSS/JS Editörü)
- `app.js` — Etkileşimli özellikler (arama, yol seçici, test modları, flashcard, notlar, favoriler, yedekleme)
- `manifest.webmanifest` — Mobil ana ekrana ekleme (PWA) manifesti
- `.nojekyll` & `robots.txt` — GitHub Pages ve arama motoru uyumluluğu

## Herkese Açık Yayınlama (Ücretsiz)

### Seçenek 1: Netlify Drop (En Kolay — 1 Dakika)
1. [https://app.netlify.com/drop](https://app.netlify.com/drop) adresine gidin.
2. `bilisim-egitimi` klasörünü sayfaya sürükleyip bırakın.
3. Siteniz anında herkese açık bir `https://...netlify.app` bağlantısıyla yayınlanır.

### Seçenek 2: GitHub Pages (Kalıcı ve Ücretsiz)
1. GitHub'da yeni bir **public** (herkese açık) depo oluşturun (ör. `bilisim-egitimi`).
2. Bu klasördeki tüm dosyaları yükleyin veya terminalden gönderin:
   ```bash
   git add .
   git commit -m "Bilişim Eğitimi sitesi yayına hazır"
   git branch -M main
   git remote add origin https://github.com/KULLANICI_ADIN/bilisim-egitimi.git
   git push -u origin main
   ```
3. Depo sayfasında **Settings → Pages → Build and deployment** bölümünden **Deploy from a branch** → `main` / `/ (root)` seçin ve **Save** deyin.
4. Yaklaşık 1 dakika içinde `https://KULLANICI_ADIN.github.io/bilisim-egitimi/` adresinden herkes erişebilir.

### Seçenek 3: Cloudflare Pages / Vercel
- Bu klasörü GitHub'a yükledikten sonra Cloudflare Pages veya Vercel panelinden **New Project** seçip deponuzu bağlamanız yeterlidir. Framework seçimi: **None / Static**, Output directory: `.` (kök klasör).

## Yerelde Çalıştırma
`index.html` dosyasına doğrudan çift tıklayarak açabilirsiniz. İsteğe bağlı olarak:
```bash
python -m http.server 8000
```
ardından tarayıcıda `http://localhost:8000` adresini ziyaret edin.
