# Bilişim Eğitimi — Etkileşimli Web Uygulaması

21 ünite, kopyalanabilir kod blokları, 40 soruluk test, flashcard destekli 66 terimli sözlük, 16 ek rehber ve tarayıcı tabanlı ilerleme takibinden oluşan ücretsiz, kurulumsuz statik web sitesi.

## Dosya Yapısı

- `index.html` — Ana HTML sayfası, SEO / Open Graph paylaşım etiketleri, SVG favicon
- `styles.css` — Açık/koyu tema destekli modern tasarım sistemi ve yazdırma (PDF) stilleri
- `data.js` — Tüm üniteler, test soruları, sözlük ve ekler verisi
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
