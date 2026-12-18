# WhatsApp yanıt ajanı — kurulum

Gelen WhatsApp mesajına marka tonunda **yanıt taslağı** hazırlar, sana sorar,
**ancak sen onaylayınca** gönderir. Birden çok marka, her biri kendi numarasıyla
ayrı hat olarak tek panelden yönetilir.

- Panel: `/admin/whatsapp` (Gelen kutusu · Hazır mesajlar · Şablonlar · Hatlar)
- Webhook: `/api/whatsapp/webhook` (tüm hatlar için tek adres)
- Veritabanı: `supabase/migrations/20261218000000_create_whatsapp_agent.sql`
- Kod: `src/lib/whatsapp/*`, `src/app/admin/whatsapp/*`

## Nasıl çalışır

1. Müşteri yazar → Meta webhook'u mesajı gönderir → `wa_messages`'a kaydedilir.
2. Hattın "Marka bilgileri ve ton" metni + hazır mesajlar + son 20 mesaj ile AI
   (AI Gateway, `TEXT_MODEL`) bir taslak ve sana bir not yazar (`wa_drafts`).
3. `WA_NOTIFY_EMAIL` adresine e-posta gider: müşterinin mesajı, taslak, panel linki.
4. Panelde taslağı düzenle → **Onayla ve gönder**, ya da **Taslağı at**, ya da
   "Ajana yönlendirme" yazıp **Yeniden yaz**.
5. Telefondan (WhatsApp Business uygulaması) yanıt verirsen o yanıt da panele
   düşer ve bekleyen taslak otomatik iptal olur (yalnız "Uygulama + API" modunda).

Ajan **hiçbir mesajı kendiliğinden göndermez.**

### 24 saat kuralı
Müşteri son 24 saatte yazdıysa serbest metin gönderilir (ücretsiz). Daha eski
konuşmalara veya hiç yazmamış birine yalnız **Meta onaylı şablon** gönderilebilir.
Panel bunu otomatik kontrol eder ve şablon seçtirir.

## 1. Meta tarafı (bir kez)

1. **Meta Business Portfolio** (business.facebook.com) — yoksa aç, mümkünse
   **işletme doğrulaması** yap. Doğrulanmamış hesap en fazla 2 numara kaydedebilir;
   doğrulanınca 20'ye çıkar.
2. **developers.facebook.com → Create App → Business → WhatsApp** ürünü ekle.
3. **Her marka için bir WhatsApp Business Account (WABA)** öner: şablonlar WABA
   başına tutulur, markalar karışmaz. (Aynı WABA'da birden çok numara da olur.)
4. **Sistem kullanıcısı anahtarı:** Business Settings → Users → System users →
   Admin bir kullanıcı oluştur → uygulamayı ve WABA'ları ata →
   `whatsapp_business_messaging` + `whatsapp_business_management` izinleriyle
   süresiz token üret. Bu `WA_ACCESS_TOKEN` olur.
5. **Webhook:** App Dashboard → WhatsApp → Configuration
   - Callback URL: `https://<alan-adı>/api/whatsapp/webhook`
   - Verify token: `WA_VERIFY_TOKEN` ile aynı rastgele değer
   - Abone olunacak alanlar: `messages`, `smb_message_echoes`,
     `message_template_status_update`
   - Her WABA'yı uygulamaya abone et:
     `POST /{WABA_ID}/subscribed_apps` (sistem kullanıcısı anahtarıyla)

## 2. Ortam değişkenleri (Vercel)

| Değişken | Ne |
|---|---|
| `WA_ACCESS_TOKEN` | Sistem kullanıcısı anahtarı. Farklı Business Portfolio'daki markalar için `WA_ACCESS_TOKEN_MARKA2` gibi ek değişken açıp hatta adını yaz. |
| `WA_APP_SECRET` | App Dashboard → Settings → Basic → App secret (webhook imzası için; yoksa webhook kapalı kalır) |
| `WA_VERIFY_TOKEN` | Webhook doğrulama için kendi belirlediğin rastgele metin |
| `WA_NOTIFY_EMAIL` | Onay bildirimlerinin gideceği adres(ler), virgülle |
| `WA_GRAPH_VERSION` | İsteğe bağlı, varsayılan `v25.0` |

Mevcut `AI_GATEWAY_API_KEY`, `RESEND_API_KEY`, `FROM_EMAIL`, `NEXT_PUBLIC_URL` kullanılır.

## 3. Numaralar: hangi yol?

### A) Uygulama + API birlikte ("coexistence") — mevcut numara için
Numara WhatsApp Business uygulamasında kalır; telefonda yazmaya devam edersin,
ajan da aynı mesajları API'den görür.
- Uygulamanın en az 2.24.17 sürümü gerekir; son 6 ayın sohbet geçmişi aktarılabilir.
- **4 bağlı cihaz** (WhatsApp Web, Mac, iPad, Android ikinci telefon) bağlanabilir.
  Kurulum sırasında bağlı cihazlar çıkar, yeniden bağlarsın. **Windows uygulaması
  desteklenmiyor** (oradan yazılanlar panele düşmez).
- Sınırlamalar: yayın listeleri salt okunur olur; süreli/tek görüntülük mesaj yok;
  mavi tik (OBA) yok, Meta Verified önerilir.
- Bağlama Meta'nın "Embedded Signup" akışıyla yapılır. Bunun için ya Meta
  uygulamamızı **Tech Provider** olarak kaydedip bu akışı kendimiz açarız, ya da
  coexistence destekleyen bir çözüm ortağı (ör. 360dialog, Twilio, Infobip)
  kullanırız. İkincisi aylık ücretlidir ve webhook adresi farklı olur.

### B) Sadece API — yeni marka numaraları için önerilen
Numara uygulamada kullanılmaz; tüm ekip `/admin/whatsapp` panelini **her
telefondan tarayıcıyla** açar. Kişi sınırı yok, Embedded Signup gerekmez:
WhatsApp Manager → Phone numbers → Add phone number ile doğrudan eklenir.

### Sanal numara (marka başına ayrı hat)
Meta'nın şartı: numara senin olmalı, ülke koduyla aranabilir olmalı ve
SMS **veya sesli arama** ile doğrulama kodu alabilmeli. Kısa numara olmaz.
- Türkiye'de pratik yol: operatörden/santral firmasından **0850 veya sabit
  hat/sanal santral numarası**; doğrulama "Sesli arama" ile yapılır. Numarada
  IVR/yönlendirme varsa doğrulama araması bir kişiye/sesli mesaja düşmeli ve
  yurtdışı arama kabul edilmeli.
- Numara daha önce WhatsApp'ta kayıtlıysa önce o hesabı silmek gerekir.
- **Numara satın almak ücretli bir adımdır; hangi sağlayıcı olacağına sen karar ver.**

## 4. Panelden kurulum

1. Supabase'de migration'ı çalıştır.
2. `/admin/whatsapp/hatlar` → WABA ID'yi gir → **Numaraları getir** →
   phone_number_id'yi forma yaz → marka bilgilerini/tonu doldur → **Hattı ekle**.
3. `/admin/whatsapp/hazir-mesajlar` → **AI ile oluştur**: marka bilgilerinden
   8-12 hazır mesaj + 3-5 şablon taslağı gelir. Düzenle.
4. `/admin/whatsapp/sablonlar` → her şablonda **Meta'ya gönder**. Onay durumu
   webhook ile kendiliğinden güncellenir (ya da "Meta'dan durumları güncelle").
5. Telefondan test mesajı at → gelen kutusunda taslak çıkmalı.

Not: WhatsApp Business uygulamasındaki "Hızlı yanıtlar" Meta API'siyle
doldurulamıyor. Telefonda da kullanmak için panelden kopyalayıp uygulamaya ekle.

## Ücretler (özet)
- Müşterinin yazdığı 24 saat içindeki yanıtlar: ücretsiz.
- Şablonlar mesaj başına ücretlendirilir (pazarlama > hizmet). Hizmet şablonu
  açık pencere içinde gönderilirse ücretsiz. Güncel fiyat: Meta'nın WhatsApp
  fiyatlandırma sayfası.
- AI taslak maliyeti AI Gateway panosunda `feature:whatsapp_draft` etiketiyle görünür.

## Politika
Meta 15 Ocak 2026'dan beri genel amaçlı AI sohbet botlarını WhatsApp Business
API'den yasakladı; işletmenin kendi müşteri hizmeti için AI kullanması serbest.
Bu ajan yalnız markanın kendi müşterilerine, insan onayıyla yanıt verir.
