-- Etkinliğe bilet linki + kapak/galeri görseli (kurucu talebi: noqt Social'da
-- etkinlik kapağı ve sanatçı afişleriyle yayınlansın, "bileti al" linki olsun).
-- Additive: mevcut kolonlara ve politikalara dokunulmaz.
--
-- ticket_url  : harici bilet sayfası (bubilet vb.). Yalnız http(s) kabul edilir.
-- cover_url   : etkinlik kapağı (tek görsel).
-- photo_urls  : galeri (sanatçı başına afişler vb.), sıra korunur.
--
-- RLS: supply_events politikaları satır bazlıdır (kolon bazlı kısıtlama yok);
-- "Public read confirmed supply_events" yeni kolonları da kapsar — bilet linki
-- ve görseller zaten herkese açık olması istenen bilgilerdir. Yeni policy
-- gerekmiyor.

ALTER TABLE supply_events
  ADD COLUMN IF NOT EXISTS ticket_url text,
  ADD COLUMN IF NOT EXISTS cover_url  text,
  ADD COLUMN IF NOT EXISTS photo_urls text[] NOT NULL DEFAULT '{}';

-- Savunma amaçlı: uygulama katmanı da doğrular, ama veritabanına başka yoldan
-- (SQL editörü, import) yazılan değerler de javascript:/data: gibi şemalar
-- taşıyamasın.
ALTER TABLE supply_events
  DROP CONSTRAINT IF EXISTS supply_events_ticket_url_http,
  ADD CONSTRAINT supply_events_ticket_url_http
    CHECK (ticket_url IS NULL OR ticket_url ~* '^https?://'),
  DROP CONSTRAINT IF EXISTS supply_events_cover_url_http,
  ADD CONSTRAINT supply_events_cover_url_http
    CHECK (cover_url IS NULL OR cover_url ~* '^https?://');
