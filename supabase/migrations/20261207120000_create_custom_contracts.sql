-- Özel sözleşme (hazır PDF) gönderme ve e-posta doğrulamalı onay.
--
-- Avukatın hazırladığı gibi dışarıdan gelen bir sözleşme PDF'i admin
-- panelinden (/admin/sozlesmeler) yüklenir, müşteriye tahmin edilemeyen bir
-- link (/sozlesme/<slug>) gönderilir. Müşteri PDF'i okur, kayıtlı e-posta
-- adresine gelen 6 haneli kodla onaylar. Onay anında PDF'in SHA-256 özeti
-- yeniden hesaplanıp yükleme anındaki özetle karşılaştırılır: onaylanan
-- belgenin gönderilen belgeyle birebir aynı olduğu kanıtlanır.
--
-- Kod tarafı: src/lib/customContracts.ts, src/app/admin/sozlesmeler/*,
-- src/app/sozlesme/[slug]/*, src/app/api/sozlesme/[slug]/pdf/route.ts
--
-- PDF dosyaları private "contracts" bucket'ında custom/<id>.pdf yolunda durur
-- (bucket yoksa ilk yüklemede kod oluşturur).

CREATE TABLE IF NOT EXISTS custom_contracts (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at            timestamptz NOT NULL DEFAULT now(),
  slug                  text NOT NULL UNIQUE,
  title                 text NOT NULL,
  client_name           text NOT NULL,
  client_email          text NOT NULL,
  file_path             text NOT NULL,
  file_name             text,
  file_hash             text NOT NULL,          -- yüklenen PDF'in SHA-256 özeti
  status                text NOT NULL DEFAULT 'draft'
                          CHECK (status IN ('draft', 'sent', 'approved', 'cancelled')),
  expires_at            timestamptz,
  sent_at               timestamptz,
  viewed_at             timestamptz,
  approved_at           timestamptz,
  approved_name         text,
  approved_company      text,
  approved_email        text,
  approved_ip           text,
  approved_user_agent   text,
  approved_file_hash    text,                   -- onay anında yeniden hesaplanan özet
  offer                 jsonb                   -- linkte PDF'in üstünde gösterilen teklif özeti (opsiyonel)
);

-- Tablo bu dosyanın önceki bir sürümüyle oluşturulduysa
ALTER TABLE custom_contracts ADD COLUMN IF NOT EXISTS offer jsonb;

CREATE INDEX IF NOT EXISTS custom_contracts_created_at_idx ON custom_contracts (created_at DESC);

-- Yalnız service_role erişir (sunucu kodu). anon/authenticated için politika YOK.
ALTER TABLE custom_contracts ENABLE ROW LEVEL SECURITY;
