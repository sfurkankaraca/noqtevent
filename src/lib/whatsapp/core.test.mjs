// WhatsApp ajanının saf çekirdek testleri (node --test, tip soyma).
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import {
  verifyMetaSignature, parseWebhook, isWindowOpen, validateTemplate,
  buildTemplateCreatePayload, fillTemplate, splitDraftAndNote, sanitizeDraft, formatWaId,
} from "./core.ts";

test("imza: doğru imza kabul, yanlış/eksik ret", () => {
  const body = '{"a":1}';
  const sig = "sha256=" + createHmac("sha256", "sir").update(body).digest("hex");
  assert.equal(verifyMetaSignature(body, sig, "sir"), true);
  assert.equal(verifyMetaSignature(body + " ", sig, "sir"), false);
  assert.equal(verifyMetaSignature(body, sig, "baska"), false);
  assert.equal(verifyMetaSignature(body, null, "sir"), false);
  assert.equal(verifyMetaSignature(body, "sha1=abc", "sir"), false);
  assert.equal(verifyMetaSignature(body, sig, ""), false);
});

const entry = (field, value) => ({ object: "whatsapp_business_account", entry: [{ id: "W", changes: [{ field, value }] }] });

test("webhook: gelen metin mesajı ve isim", () => {
  const ev = parseWebhook(entry("messages", {
    metadata: { phone_number_id: "P1" },
    contacts: [{ wa_id: "905321112233", profile: { name: "Ayşe" } }],
    messages: [{ from: "905321112233", id: "wamid.1", timestamp: "1766000000", type: "text", text: { body: "Fiyat?" } }],
  }));
  assert.equal(ev.length, 1);
  assert.deepEqual({ ...ev[0], timestamp: ev[0].timestamp.toISOString() }, {
    kind: "inbound", phoneNumberId: "P1", waId: "905321112233", name: "Ayşe",
    waMessageId: "wamid.1", timestamp: new Date(1766000000 * 1000).toISOString(), type: "text", body: "Fiyat?",
  });
});

test("webhook: buton, görsel, konum metne çevrilir", () => {
  const ev = parseWebhook(entry("messages", {
    metadata: { phone_number_id: "P1" },
    messages: [
      { from: "1", id: "a", type: "interactive", interactive: { button_reply: { title: "Evet" } } },
      { from: "1", id: "b", type: "image", image: { caption: "salon" } },
      { from: "1", id: "c", type: "location", location: { name: "Kayseri" } },
    ],
  }));
  assert.deepEqual(ev.map((e) => e.body), ["Evet", "[görsel] salon", "[konum] Kayseri"]);
});

test("webhook: durum, hata, telefondan echo, şablon durumu", () => {
  const st = parseWebhook(entry("messages", {
    metadata: { phone_number_id: "P1" },
    statuses: [{ id: "wamid.9", status: "failed", errors: [{ code: 131047, title: "Re-engagement message" }] }],
  }));
  assert.equal(st[0].kind, "status");
  assert.equal(st[0].error, "131047 — Re-engagement message");

  const echo = parseWebhook(entry("smb_message_echoes", {
    metadata: { phone_number_id: "P1" },
    message_echoes: [{ from: "90850", to: "905321112233", id: "wamid.e", timestamp: "1766000100", type: "text", text: { body: "tamam" } }],
  }));
  assert.equal(echo[0].kind, "echo");
  assert.equal(echo[0].waId, "905321112233");

  const tpl = parseWebhook(entry("message_template_status_update", {
    event: "REJECTED", message_template_id: 123, message_template_name: "x", message_template_language: "tr", reason: "INVALID_FORMAT",
  }));
  assert.deepEqual(tpl[0], { kind: "template_status", templateId: "123", name: "x", language: "tr", status: "REJECTED", reason: "INVALID_FORMAT" });
});

test("webhook: bozuk yük boş liste döner", () => {
  assert.deepEqual(parseWebhook(null), []);
  assert.deepEqual(parseWebhook({ entry: [{ changes: [{ field: "messages", value: { messages: [{}] } }] }] }), []);
});

test("24 saat penceresi", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  assert.equal(isWindowOpen("2026-12-18T00:00:00Z", now), true);
  assert.equal(isWindowOpen("2026-12-17T11:59:00Z", now), false);
  assert.equal(isWindowOpen(null, now), false);
});

test("şablon doğrulama", () => {
  assert.deepEqual(validateTemplate({ name: "hatirlatma", body: "Merhaba {{1}}, yarın görüşürüz.", examples: ["Ayşe"] }), []);
  assert.ok(validateTemplate({ name: "Hatırlatma", body: "x", examples: [] }).length);
  assert.ok(validateTemplate({ name: "a", body: "{{1}} merhaba", examples: ["x"] }).some((e) => e.includes("başlamasını")));
  assert.ok(validateTemplate({ name: "a", body: "Merhaba {{2}} selam", examples: ["x", "y"] }).some((e) => e.includes("{{1}}")));
  assert.ok(validateTemplate({ name: "a", body: "Merhaba {{1}} selam", examples: [] }).some((e) => e.includes("örnek")));
});

test("şablon oluşturma yükü ve doldurma", () => {
  const p = buildTemplateCreatePayload({ name: "n", language: "tr", category: "UTILITY", body: "Selam {{1}}, {{2}} hazır.", examples: ["Ali", "bilet", "fazla"] });
  assert.deepEqual(p.components[0].example, { body_text: [["Ali", "bilet"]] });
  assert.equal(buildTemplateCreatePayload({ name: "n", language: "tr", category: "UTILITY", body: "Selam.", examples: [] }).components[0].example, undefined);
  assert.equal(fillTemplate("Selam {{1}}, {{2}}", ["Ali"]), "Selam Ali, {{2}}");
});

test("taslak ve not ayrıştırma", () => {
  assert.deepEqual(splitDraftAndNote("YANIT:\nMerhaba **Ayşe**!\nNOT:\nfiyat belirsiz"), { body: "Merhaba *Ayşe*!", note: "fiyat belirsiz" });
  assert.deepEqual(splitDraftAndNote("YANIT:\nSelam\nNOT:\nyok"), { body: "Selam", note: null });
  assert.deepEqual(splitDraftAndNote("Sadece metin"), { body: "Sadece metin", note: null });
  assert.equal(sanitizeDraft('"Yanıt: selam"'), "Yanıt: selam");
});

test("numara biçimi", () => {
  assert.equal(formatWaId("905321234567"), "+90 532 123 45 67");
  assert.equal(formatWaId("4915112345678"), "+4915112345678");
});
