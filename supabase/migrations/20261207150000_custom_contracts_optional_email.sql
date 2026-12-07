-- Sözleşme linki müşteri e-postası bilinmeden de (WhatsApp vb. ile) gönderilebilsin:
-- müşteri onay sırasında kendi e-postasını yazar, sahipliğini koda doğrular ve
-- onay o adresle (approved_email) kaydedilir. Admin e-posta girdiyse yalnız o adres
-- kabul edilir (kod tarafı: src/app/sozlesme/[slug]/actions.ts).
ALTER TABLE custom_contracts ALTER COLUMN client_email DROP NOT NULL;
