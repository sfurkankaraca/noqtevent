-- WhatsApp yanıt ajanı: çok markalı WhatsApp hatları, gelen/giden mesajlar,
-- onay bekleyen AI taslakları, hazır mesajlar ve Meta mesaj şablonları.
--
-- Akış: Meta Cloud API webhook'u (/api/whatsapp/webhook) gelen mesajı
-- wa_messages'a yazar → ajan hattın marka tonu + hazır mesajlarla bir yanıt
-- taslağı üretir (wa_drafts, status='pending') → admin /admin/whatsapp'ta
-- taslağı düzenler / onaylar → ancak onaydan sonra Cloud API ile gönderilir.
-- Ajan HİÇBİR mesajı kendiliğinden göndermez.
--
-- Erişim anahtarları veritabanında TUTULMAZ: wa_lines.access_token_env,
-- Vercel'deki ortam değişkeninin ADINI tutar (varsayılan WA_ACCESS_TOKEN).
--
-- Kod tarafı: src/lib/whatsapp/*, src/app/api/whatsapp/webhook/route.ts,
-- src/app/admin/whatsapp/*. Kurulum: docs/whatsapp-ajani.md

-- Marka başına bir WhatsApp hattı (Cloud API'deki bir telefon numarası)
CREATE TABLE IF NOT EXISTS wa_lines (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  brand             text NOT NULL,                -- ör. "noqt event", "noqt academy"
  display_phone     text,                         -- ör. "+90 850 123 45 67"
  phone_number_id   text NOT NULL UNIQUE,         -- Cloud API phone_number_id
  waba_id           text NOT NULL,                -- WhatsApp Business Account id
  access_token_env  text NOT NULL DEFAULT 'WA_ACCESS_TOKEN',
  mode              text NOT NULL DEFAULT 'coexistence'
                      CHECK (mode IN ('coexistence', 'cloud_only')),
  persona           text NOT NULL DEFAULT '',     -- markanın tonu, bilgiler, kurallar (AI'a gider)
  auto_draft        boolean NOT NULL DEFAULT true,-- gelen mesaja otomatik taslak üret
  active            boolean NOT NULL DEFAULT true
);

-- Hattı yazan kişi (müşteri). Aynı kişi iki markaya yazarsa iki kayıt olur.
CREATE TABLE IF NOT EXISTS wa_contacts (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at            timestamptz NOT NULL DEFAULT now(),
  line_id               uuid NOT NULL REFERENCES wa_lines(id) ON DELETE CASCADE,
  wa_id                 text NOT NULL,            -- müşterinin WhatsApp numarası (ülke koduyla, + olmadan)
  name                  text,
  last_inbound_at       timestamptz,              -- 24 saatlik müşteri hizmeti penceresi buna göre
  last_message_at       timestamptz,
  unread                integer NOT NULL DEFAULT 0,
  UNIQUE (line_id, wa_id)
);
CREATE INDEX IF NOT EXISTS wa_contacts_last_message_idx ON wa_contacts (last_message_at DESC);

CREATE TABLE IF NOT EXISTS wa_messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  contact_id      uuid NOT NULL REFERENCES wa_contacts(id) ON DELETE CASCADE,
  direction       text NOT NULL CHECK (direction IN ('in', 'out')),
  -- out mesajlar: 'agent' = panelden onaylanan, 'phone' = WhatsApp Business uygulamasından (echo)
  source          text NOT NULL DEFAULT 'customer'
                    CHECK (source IN ('customer', 'agent', 'phone')),
  wa_message_id   text UNIQUE,                    -- Meta'nın mesaj id'si (idempotency)
  type            text NOT NULL DEFAULT 'text',
  body            text,
  template_name   text,
  status          text,                           -- sent / delivered / read / failed
  error           text,
  sent_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wa_messages_contact_idx ON wa_messages (contact_id, sent_at);

-- AI'ın hazırladığı ve onay bekleyen yanıtlar
CREATE TABLE IF NOT EXISTS wa_drafts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at          timestamptz NOT NULL DEFAULT now(),
  contact_id          uuid NOT NULL REFERENCES wa_contacts(id) ON DELETE CASCADE,
  reply_to_message_id uuid REFERENCES wa_messages(id) ON DELETE SET NULL,
  body                text NOT NULL,
  note                text,                       -- AI'ın onaylayana notu (emin olmadığı şeyler)
  model               text,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'sent', 'rejected', 'superseded')),
  decided_at          timestamptz,
  decided_by          text,
  sent_message_id     uuid REFERENCES wa_messages(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS wa_drafts_pending_idx ON wa_drafts (status, created_at DESC);

-- Hazır mesajlar (marka başına). Ajan bunları bilgi kaynağı olarak kullanır,
-- panelde tek tıkla taslağa eklenir.
CREATE TABLE IF NOT EXISTS wa_quick_replies (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  line_id     uuid NOT NULL REFERENCES wa_lines(id) ON DELETE CASCADE,
  shortcut    text NOT NULL,                      -- ör. "fiyat", "adres"
  body        text NOT NULL,
  UNIQUE (line_id, shortcut)
);

-- Meta'ya kaydedilen mesaj şablonları (24 saat penceresi dışında yazmak için zorunlu)
CREATE TABLE IF NOT EXISTS wa_templates (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       timestamptz NOT NULL DEFAULT now(),
  line_id          uuid NOT NULL REFERENCES wa_lines(id) ON DELETE CASCADE,
  name             text NOT NULL,                 -- küçük harf, rakam, alt çizgi
  language         text NOT NULL DEFAULT 'tr',
  category         text NOT NULL DEFAULT 'UTILITY'
                     CHECK (category IN ('UTILITY', 'MARKETING', 'AUTHENTICATION')),
  body             text NOT NULL,                 -- {{1}}, {{2}} değişkenleriyle
  examples         text[] NOT NULL DEFAULT '{}',  -- her değişken için örnek değer
  meta_template_id text,
  meta_status      text NOT NULL DEFAULT 'DRAFT', -- DRAFT / PENDING / APPROVED / REJECTED / PAUSED ...
  meta_reason      text,
  submitted_at     timestamptz,
  UNIQUE (line_id, name, language)
);

-- Yalnız service_role erişir (sunucu kodu). anon/authenticated için politika YOK.
ALTER TABLE wa_lines         ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_contacts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_drafts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_quick_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_templates     ENABLE ROW LEVEL SECURITY;
