// WhatsApp ajanının saf (yan etkisiz) çekirdeği: webhook imza doğrulama,
// webhook ayrıştırma, 24 saat penceresi, şablon doğrulama ve taslak temizliği.
// Path alias ve ağ çağrısı YOK — node --test ile doğrudan test edilir (core.test.mjs).

import { createHmac, timingSafeEqual } from "node:crypto";

// ── İmza ─────────────────────────────────────────────────────────────────────

// Meta her webhook isteğini uygulama sırrıyla imzalar:
// X-Hub-Signature-256: sha256=<hex(HMAC_SHA256(appSecret, rawBody))>
export function verifyMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header || !appSecret) return false;
  const [algo, sig] = header.split("=");
  if (algo !== "sha256" || !sig || !/^[0-9a-f]+$/i.test(sig)) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// ── Webhook ayrıştırma ──────────────────────────────────────────────────────

export type InboundMessage = {
  kind: "inbound";
  phoneNumberId: string;
  waId: string;
  name: string | null;
  waMessageId: string;
  timestamp: Date;
  type: string;
  body: string;
};

export type EchoMessage = {
  kind: "echo"; // işletme, WhatsApp Business uygulamasından (telefondan) yazdı
  phoneNumberId: string;
  waId: string; // müşteri
  waMessageId: string;
  timestamp: Date;
  type: string;
  body: string;
};

export type StatusUpdate = {
  kind: "status";
  phoneNumberId: string;
  waMessageId: string;
  status: string;
  error: string | null;
};

export type TemplateStatusUpdate = {
  kind: "template_status";
  templateId: string;
  name: string;
  language: string;
  status: string;
  reason: string | null;
};

export type WebhookEvent = InboundMessage | EchoMessage | StatusUpdate | TemplateStatusUpdate;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function messageText(m: any): string {
  switch (m?.type) {
    case "text": return m.text?.body ?? "";
    case "button": return m.button?.text ?? "";
    case "interactive":
      return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "[etkileşimli yanıt]";
    case "image": return m.image?.caption ? `[görsel] ${m.image.caption}` : "[görsel]";
    case "video": return m.video?.caption ? `[video] ${m.video.caption}` : "[video]";
    case "document": return `[belge] ${m.document?.filename ?? ""}`.trim();
    case "audio": return m.audio?.voice ? "[sesli mesaj]" : "[ses]";
    case "sticker": return "[çıkartma]";
    case "location": {
      const l = m.location ?? {};
      return `[konum] ${[l.name, l.address].filter(Boolean).join(" — ") || `${l.latitude},${l.longitude}`}`;
    }
    case "contacts": return "[kişi kartı]";
    case "reaction": return m.reaction?.emoji ? `[tepki] ${m.reaction.emoji}` : "[tepki kaldırıldı]";
    default: return `[${m?.type ?? "bilinmeyen"}]`;
  }
}

function tsToDate(ts: unknown): Date {
  const n = Number(ts);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000) : new Date();
}

export function parseWebhook(payload: any): WebhookEvent[] {
  const out: WebhookEvent[] = [];
  for (const entry of payload?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const v = change?.value ?? {};
      const phoneNumberId: string = v.metadata?.phone_number_id ?? "";

      if (change.field === "messages") {
        const names = new Map<string, string>();
        for (const c of v.contacts ?? []) if (c?.wa_id) names.set(c.wa_id, c.profile?.name ?? null);
        for (const m of v.messages ?? []) {
          if (!m?.id || !m?.from) continue;
          out.push({
            kind: "inbound",
            phoneNumberId,
            waId: m.from,
            name: names.get(m.from) ?? null,
            waMessageId: m.id,
            timestamp: tsToDate(m.timestamp),
            type: m.type ?? "unknown",
            body: messageText(m),
          });
        }
        for (const s of v.statuses ?? []) {
          if (!s?.id) continue;
          const e = s.errors?.[0];
          out.push({
            kind: "status",
            phoneNumberId,
            waMessageId: s.id,
            status: s.status ?? "",
            error: e ? [e.code, e.title, e.message ?? e.error_data?.details].filter(Boolean).join(" — ") : null,
          });
        }
      } else if (change.field === "smb_message_echoes") {
        for (const m of v.message_echoes ?? []) {
          if (!m?.id || !m?.to) continue;
          out.push({
            kind: "echo",
            phoneNumberId,
            waId: m.to,
            waMessageId: m.id,
            timestamp: tsToDate(m.timestamp),
            type: m.type ?? "unknown",
            body: messageText(m),
          });
        }
      } else if (change.field === "message_template_status_update") {
        if (!v.message_template_id && !v.message_template_name) continue;
        out.push({
          kind: "template_status",
          templateId: String(v.message_template_id ?? ""),
          name: v.message_template_name ?? "",
          language: v.message_template_language ?? "",
          status: v.event ?? "",
          reason: v.reason && v.reason !== "NONE" ? v.reason : null,
        });
      }
    }
  }
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ── 24 saatlik müşteri hizmeti penceresi ────────────────────────────────────

// Müşteri son 24 saatte yazdıysa serbest metin gönderilebilir; değilse yalnız
// onaylı bir şablon (template) gönderilebilir.
export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

export function isWindowOpen(lastInboundAt: string | Date | null | undefined, now: Date = new Date()): boolean {
  if (!lastInboundAt) return false;
  const t = new Date(lastInboundAt).getTime();
  return Number.isFinite(t) && now.getTime() - t < SERVICE_WINDOW_MS;
}

// ── Şablonlar ───────────────────────────────────────────────────────────────

export function templateVariableCount(body: string): number {
  const nums = [...body.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((m) => Number(m[1]));
  return nums.length ? Math.max(...nums) : 0;
}

// Meta'nın kurallarına göre gönderim öncesi kontrol. Hata listesi boşsa geçerli.
export function validateTemplate(t: { name: string; body: string; examples: string[] }): string[] {
  const errors: string[] = [];
  if (!/^[a-z0-9_]{1,512}$/.test(t.name)) {
    errors.push("Şablon adı yalnız küçük harf, rakam ve alt çizgi içerebilir (ör. etkinlik_hatirlatma).");
  }
  const body = t.body.trim();
  if (!body) errors.push("Şablon metni boş olamaz.");
  if (body.length > 1024) errors.push("Şablon metni en fazla 1024 karakter olabilir.");
  const nums = [...body.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((m) => Number(m[1]));
  const n = nums.length ? Math.max(...nums) : 0;
  for (let i = 1; i <= n; i++) {
    if (!nums.includes(i)) errors.push(`{{${i}}} eksik: değişkenler 1'den başlayıp sırayla gitmeli.`);
  }
  if (/^\s*\{\{\s*\d+\s*\}\}/.test(body) || /\{\{\s*\d+\s*\}\}\s*[.!?]?\s*$/.test(body)) {
    errors.push("Meta, metnin bir değişkenle başlamasını veya bitmesini kabul etmiyor.");
  }
  if (t.examples.filter((e) => e.trim()).length < n) {
    errors.push(`${n} değişken için ${n} örnek değer gerekli.`);
  }
  return errors;
}

export function buildTemplateCreatePayload(t: {
  name: string; language: string; category: string; body: string; examples: string[];
}) {
  const n = templateVariableCount(t.body);
  const bodyComponent: Record<string, unknown> = { type: "BODY", text: t.body.trim() };
  if (n > 0) bodyComponent.example = { body_text: [t.examples.slice(0, n).map((e) => e.trim())] };
  return {
    name: t.name,
    language: t.language,
    category: t.category,
    components: [bodyComponent],
  };
}

// Şablon metnindeki {{n}} yerlerine değerleri koyar (panelde önizleme ve kayıt için)
export function fillTemplate(body: string, params: string[]): string {
  return body.replace(/\{\{\s*(\d+)\s*\}\}/g, (_, d) => params[Number(d) - 1] ?? `{{${d}}}`);
}

// ── Taslak temizliği ────────────────────────────────────────────────────────

// Modelden gelen yanıtı WhatsApp'a uygun hale getirir: tırnak/başlık artıklarını
// atar, Markdown kalınlığını WhatsApp biçimine çevirir, uzunluğu sınırlar.
export function sanitizeDraft(text: string): string {
  let t = (text ?? "").trim();
  t = t.replace(/^```[a-z]*\n?|```$/g, "").trim();
  t = t.replace(/^(yanıt|cevap|taslak)\s*:\s*/i, "");
  if (t.length > 1 && t.startsWith("\"") && t.endsWith("\"")) t = t.slice(1, -1).trim();
  t = t.replace(/\*\*(.+?)\*\*/g, "*$1*"); // **kalın** → *kalın*
  t = t.replace(/^#+\s*/gm, "");
  t = t.replace(/\n{3,}/g, "\n\n");
  return t.slice(0, 4000);
}

// AI çıktısını "YANIT" ve "NOT" bölümlerine ayırır. Not, onaylayana gider; müşteriye gitmez.
export function splitDraftAndNote(raw: string): { body: string; note: string | null } {
  const m = raw.match(/^[\s\S]*?YANIT:\s*([\s\S]*?)(?:\n\s*NOT:\s*([\s\S]*))?$/);
  if (!m) return { body: sanitizeDraft(raw), note: null };
  const note = m[2]?.trim();
  return { body: sanitizeDraft(m[1]), note: note && !/^(yok|-)$/i.test(note) ? note : null };
}

// Türkiye numaralarını okunur gösterir: 905321234567 → +90 532 123 45 67
export function formatWaId(waId: string): string {
  const d = waId.replace(/\D/g, "");
  if (d.startsWith("90") && d.length === 12) {
    return `+90 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  return `+${d}`;
}
