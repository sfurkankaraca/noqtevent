-- Sözleşmedeki boş alanları (unvan, vergi no, yetkili, e-posta…) müşteriden
-- isteyip şablon PDF'i bu bilgilerle otomatik doldurma.
--
-- Akış: admin şablon PDF'i yükler (template_file_*). Müşteri linkte bilgi
-- formunu doldurur → src/lib/contractFill.ts şablondan doldurulmuş YENİ bir
-- PDF üretir → file_path/file_hash ona döner, client_email formdaki adres olur.
-- Müşteri doldurulmuş sözleşmeyi görüp o adrese gelen kodla onaylar.
ALTER TABLE custom_contracts
  ADD COLUMN IF NOT EXISTS preset_key          text,
  ADD COLUMN IF NOT EXISTS needs_client_info   boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS client_info         jsonb,
  ADD COLUMN IF NOT EXISTS client_info_at      timestamptz,
  ADD COLUMN IF NOT EXISTS template_file_path  text,
  ADD COLUMN IF NOT EXISTS template_file_hash  text;
