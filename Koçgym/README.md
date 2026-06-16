# WhatsApp Toplu Mesaj Gönderici

Modern bir Electron masaüstü uygulaması. Excel/CSV dosyasından kişi listesi yükleyerek WhatsApp Business API üzerinden toplu mesaj göndermenizi sağlar.

## Özellikler

- Excel (.xlsx, .xls) ve CSV dosya desteği
- Kişi listesi tablosu, arama ve filtreleme
- Toplu seçim ve geçerli numaraları otomatik seçme
- Telefon numarası temizleme ve doğrulama
- Mesaj şablonları (oluştur, düzenle, sil)
- Yer tutucular: `{AdSoyad}`, `{Telefon}`, `{Sehir}`, `{Not}`
- WhatsApp Business API entegrasyonu
- Test mesajı gönderme
- Gönderim ilerleme çubuğu ve sonuç listesi
- Gönderim geçmişi ve filtreleme
- İstatistik ekranı ve günlük grafik
- Log ekranı
- Excel/CSV dışa aktarma ve gönderim raporu
- Karanlık / açık tema
- API token şifreli saklama (AES-256-GCM)

## Gereksinimler

- **Node.js** 18 veya üzeri ([nodejs.org](https://nodejs.org))
- **Visual Studio Code** (önerilen)
- **WhatsApp Business API** hesabı ve Meta Developer erişimi

## Kurulum

### 1. Projeyi açın

Visual Studio Code'da **File → Open Folder** ile proje klasörünü açın:

```
C:\Users\memin\whatsapp-toplu-mesaj-gonderici
```

### 2. Bağımlılıkları yükleyin

Terminalde (VS Code: `Ctrl + ~`):

```bash
npm install
```

### 3a. Masaüstü uygulamasını başlatın

```bash
npm start
```

Geliştirici araçları ile başlatmak için:

```bash
npm run dev
```

### 3b. Web sitesini başlatın

```bash
npm run web
```

Tarayıcıda açın:

- **Ana site (landing page):** http://localhost:3000
- **Web uygulaması:** http://localhost:3000/app

## WhatsApp Business API Yapılandırması

1. [Meta for Developers](https://developers.facebook.com/) hesabı oluşturun
2. Bir uygulama oluşturup **WhatsApp** ürününü ekleyin
3. **WhatsApp → API Setup** bölümünden:
   - **Phone Number ID** değerini alın
   - **Temporary Access Token** veya kalıcı token oluşturun
4. Uygulamada **Ayarlar** sayfasına gidin
5. API Token ve Phone Number ID bilgilerini girin
6. **Test Mesajı Gönder** ile bağlantıyı doğrulayın

> **Not:** Test modunda yalnızca Meta panelinde kayıtlı test numaralarına mesaj gönderebilirsiniz. Canlı kullanım için işletme doğrulaması gerekir.

## Excel Dosya Formatı

İlk satır başlık satırı olmalıdır. Desteklenen sütun adları:

| Sütun   | Alternatif Adlar              |
|---------|-------------------------------|
| Ad Soyad| Ad, İsim, Name, AdSoyad       |
| Telefon | Phone, Tel, GSM, Numara       |
| Şehir   | Sehir, City, İl                |
| Not     | Note, Açıklama, Aciklama        |

Örnek:

| Ad Soyad    | Telefon      | Şehir  | Not           |
|-------------|--------------|--------|---------------|
| Ahmet Yılmaz| 0532 123 4567| İstanbul| VIP müşteri  |
| Ayşe Demir  | 5429876543   | Ankara |               |

Telefon numaraları otomatik temizlenir ve Türkiye formatına (`90XXXXXXXXXX`) dönüştürülür.

## Proje Yapısı

```
whatsapp-toplu-mesaj-gonderici/
├── main.js                 # Electron ana süreç
├── preload.js              # IPC köprüsü
├── package.json
├── README.md
├── services/               # Paylaşılan backend servisleri
├── src/                    # Electron arayüzü
└── web/
    ├── server.js           # Express web sunucusu
    └── public/
        ├── index.html      # Landing page (ana site)
        ├── css/landing.css
        └── app/            # Web uygulaması
```

## Kullanım

1. **Ana Ekran:** Excel veya CSV dosyası yükleyin, kişileri seçin
2. **Şablonlar:** Mesaj şablonları oluşturun veya düzenleyin
3. **Gönderim:** Şablon seçin, önizlemeyi kontrol edin, gönderin
4. **Geçmiş:** Gönderim kayıtlarını inceleyin
5. **İstatistikler:** Başarı oranı ve günlük grafikleri görün
6. **Ayarlar:** API bilgilerini yapılandırın

## Güvenlik

- API token bilgileri AES-256-GCM ile şifrelenerek `%APPDATA%/whatsapp-toplu-mesaj-gonderici/` klasöründe saklanır
- Renderer süreçte Node.js erişimi kapalıdır (`contextIsolation: true`)
- Tüm dosya ve API işlemleri ana süreç üzerinden IPC ile yapılır

## Sorun Giderme

| Sorun | Çözüm |
|-------|-------|
| `npm` bulunamadı | Node.js'i yeniden kurun, terminali yeniden başlatın |
| API hatası 401 | Token süresi dolmuş olabilir, yeni token alın |
| Mesaj gitmiyor | Test numarasının Meta panelinde kayıtlı olduğundan emin olun |
| Excel okunamıyor | Dosyanın .xlsx/.xls/.csv formatında olduğunu kontrol edin |

## Lisans

MIT
