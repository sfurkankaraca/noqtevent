// WhatsApp yanıt ajanı: webhook olaylarını kaydeder, gelen mesaja marka tonunda
// yanıt TASLAĞI üretir ve onaylayanı haberdar eder. Göndermez — gönderim yalnız
// admin onayıyla (src/app/admin/whatsapp/actions.ts) yapılır.
// Auth İÇERMEZ — çağıran katman kendi guard'ını uygular (imza / requireAdmin).

import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase";
import { textGateway, TEXT_MODEL } from "@/lib/aiContent";
import { markRead } from "./graph";
import { formatWaId, isWindowOpen, splitDraftAndNote, type WebhookEvent } from "./core";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const HISTORY_LIMIT = 20;

// Olayları kaydeder (hızlı). Taslak üretilecek [kişi, mesaj] çiftlerini döndürür;
// taslaklar yanıt döndükten sonra draftPending ile üretilir (Meta 200'ü hızlı ister).
export async function recordWebhookEvents(events: WebhookEvent[]): Promise<Array<[string, string]>> {
  const supabase = createServiceClient();
  const draftsFor = new Set<string>();
  const lines = new Map<string, Row | null>();

  async function lineFor(phoneNumberId: string): Promise<Row | null> {
    if (!lines.has(phoneNumberId)) {
      const { data } = await supabase.from("wa_lines").select("*").eq("phone_number_id", phoneNumberId).maybeSingle();
      lines.set(phoneNumberId, data ?? null);
    }
    return lines.get(phoneNumberId) ?? null;
  }

  async function contactFor(line: Row, waId: string, name: string | null): Promise<Row> {
    const { data: existing } = await supabase
      .from("wa_contacts").select("*").eq("line_id", line.id).eq("wa_id", waId).maybeSingle();
    if (existing) {
      if (name && name !== existing.name) {
        await supabase.from("wa_contacts").update({ name }).eq("id", existing.id);
      }
      return existing;
    }
    const { data, error } = await supabase
      .from("wa_contacts").insert({ line_id: line.id, wa_id: waId, name }).select("*").single();
    if (error) throw new Error(error.message);
    return data;
  }

  for (const ev of events) {
    if (ev.kind === "inbound") {
      const line = await lineFor(ev.phoneNumberId);
      if (!line || !line.active) continue;
      const contact = await contactFor(line, ev.waId, ev.name);
      const { data: msg, error } = await supabase.from("wa_messages").insert({
        contact_id: contact.id, direction: "in", source: "customer",
        wa_message_id: ev.waMessageId, type: ev.type, body: ev.body,
        sent_at: ev.timestamp.toISOString(),
      }).select("id").single();
      if (error) {
        if (error.code === "23505") continue; // Meta aynı olayı tekrar gönderdi
        throw new Error(error.message);
      }
      await supabase.from("wa_contacts").update({
        last_inbound_at: ev.timestamp.toISOString(),
        last_message_at: ev.timestamp.toISOString(),
        unread: (contact.unread ?? 0) + 1,
      }).eq("id", contact.id);
      if (line.auto_draft && ev.type !== "reaction") draftsFor.add(`${contact.id}|${msg.id}`);
    } else if (ev.kind === "echo") {
      // İşletme telefondan (WhatsApp Business uygulaması) yanıt verdi:
      // kaydet ve bu kişi için bekleyen taslakları geçersiz say.
      const line = await lineFor(ev.phoneNumberId);
      if (!line) continue;
      const contact = await contactFor(line, ev.waId, null);
      const { error } = await supabase.from("wa_messages").insert({
        contact_id: contact.id, direction: "out", source: "phone",
        wa_message_id: ev.waMessageId, type: ev.type, body: ev.body,
        sent_at: ev.timestamp.toISOString(), status: "sent",
      });
      if (error && error.code !== "23505") throw new Error(error.message);
      await supabase.from("wa_contacts").update({ last_message_at: ev.timestamp.toISOString(), unread: 0 })
        .eq("id", contact.id);
      await supabase.from("wa_drafts").update({ status: "superseded", decided_at: new Date().toISOString(), decided_by: "telefon" })
        .eq("contact_id", contact.id).eq("status", "pending");
      for (const key of [...draftsFor]) if (key.startsWith(`${contact.id}|`)) draftsFor.delete(key);
    } else if (ev.kind === "status") {
      await supabase.from("wa_messages")
        .update({ status: ev.status, ...(ev.error ? { error: ev.error } : {}) })
        .eq("wa_message_id", ev.waMessageId);
    } else if (ev.kind === "template_status") {
      const q = supabase.from("wa_templates").update({ meta_status: ev.status, meta_reason: ev.reason });
      if (ev.templateId) await q.eq("meta_template_id", ev.templateId);
      else await q.eq("name", ev.name).eq("language", ev.language);
    }
  }

  // Kişi başına en son mesaja tek taslak
  const latest = new Map<string, string>();
  for (const key of draftsFor) {
    const [contactId, messageId] = key.split("|");
    latest.set(contactId, messageId);
  }
  return [...latest.entries()];
}

export async function draftPending(pairs: Array<[string, string]>): Promise<void> {
  for (const [contactId, messageId] of pairs) {
    try {
      await createDraft(contactId, messageId);
    } catch (e) {
      console.error("[whatsapp] taslak üretilemedi", contactId, e);
    }
  }
}

// Bir kişi için yeni taslak üretir; o kişinin eski bekleyen taslaklarını geçersiz sayar.
export async function createDraft(contactId: string, replyToMessageId?: string | null, hint?: string): Promise<Row | null> {
  const supabase = createServiceClient();
  const { data: contact } = await supabase.from("wa_contacts").select("*, wa_lines(*)").eq("id", contactId).single();
  if (!contact) return null;
  const line = contact.wa_lines as Row;

  const [{ data: history }, { data: quick }] = await Promise.all([
    supabase.from("wa_messages").select("direction, source, body, sent_at")
      .eq("contact_id", contactId).order("sent_at", { ascending: false }).limit(HISTORY_LIMIT),
    supabase.from("wa_quick_replies").select("shortcut, body").eq("line_id", line.id).order("shortcut"),
  ]);

  const transcript = (history ?? []).reverse().map((m) => {
    const who = m.direction === "in" ? "Müşteri" : "Biz";
    const t = new Date(m.sent_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
    return `[${t}] ${who}: ${m.body ?? ""}`;
  }).join("\n");

  const quickText = (quick ?? []).map((q) => `/${q.shortcut}: ${q.body}`).join("\n");

  const system = [
    `Sen "${line.brand}" markasının WhatsApp hattında müşterilere yanıt TASLAĞI hazırlayan asistansın.`,
    "Yazdığın taslak bir insan tarafından okunup onaylanmadan gönderilmez.",
    "Kurallar:",
    "- Türkçe yaz (müşteri başka dilde yazdıysa onun dilinde). Kısa, sıcak, net ol; WhatsApp mesajı gibi, 1-4 kısa paragraf.",
    "- Yalnız aşağıdaki marka bilgilerinde ve hazır mesajlarda geçen fiyat, tarih, adres, link ve taahhütleri kullan. Bilmediğin bir şeyi uydurma; gerekirse 'kontrol edip hemen dönüyorum' de ve NOT'a yaz.",
    "- Kalın için *yıldız* kullan, Markdown başlık kullanma.",
    "- Hazır mesajlardan biri soruya uyuyorsa onu temel al, konuşmaya göre kişiselleştir.",
    "",
    "Çıktı biçimi (aynen):",
    "YANIT:",
    "<müşteriye gidecek metin>",
    "NOT:",
    "<onaylayana kısa not: emin olmadığın bilgi, eksik veri, önerilen aksiyon; yoksa 'yok'>",
    "",
    "Marka bilgileri ve ton:",
    line.persona?.trim() || "(henüz girilmedi — genel ve kibar yanıt ver, belirsiz her şeyi NOT'a yaz)",
    "",
    "Hazır mesajlar:",
    quickText || "(yok)",
  ].join("\n");

  const windowOpen = isWindowOpen(contact.last_inbound_at);
  const prompt = [
    `Müşteri: ${contact.name ?? "(isim yok)"} (${formatWaId(contact.wa_id)})`,
    windowOpen ? "" : "DİKKAT: 24 saatlik pencere kapalı; bu metin ancak şablonla gönderilebilir. Bunu NOT'a yaz.",
    hint ? `Onaylayanın yönlendirmesi: ${hint}` : "",
    "",
    "Konuşma (eskiden yeniye):",
    transcript || "(boş)",
    "",
    "Son müşteri mesajına yanıt taslağı yaz.",
  ].filter((l) => l !== "").join("\n");

  const raw = await textGateway(system, prompt, { tag: "whatsapp_draft", maxOutputTokens: 1200 });
  const { body, note } = splitDraftAndNote(raw);
  if (!body) return null;

  await supabase.from("wa_drafts").update({ status: "superseded", decided_at: new Date().toISOString(), decided_by: "yeni taslak" })
    .eq("contact_id", contactId).eq("status", "pending");
  const { data: draft, error } = await supabase.from("wa_drafts").insert({
    contact_id: contactId, reply_to_message_id: replyToMessageId ?? null,
    body, note, model: TEXT_MODEL, status: "pending",
  }).select("*").single();
  if (error) throw new Error(error.message);

  await notifyApprover(line, contact, body).catch((e) => console.error("[whatsapp] bildirim gönderilemedi", e));
  return draft;
}

// Onaylayana e-posta: müşterinin mesajı + taslak + panel linki.
// WA_NOTIFY_EMAIL tanımlı değilse sessizce atlanır (panel yine gösterir).
async function notifyApprover(line: Row, contact: Row, draftBody: string) {
  const to = process.env.WA_NOTIFY_EMAIL;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.FROM_EMAIL;
  if (!to || !key || !from) return;

  const supabase = createServiceClient();
  const { data: last } = await supabase.from("wa_messages").select("body")
    .eq("contact_id", contact.id).eq("direction", "in").order("sent_at", { ascending: false }).limit(1).maybeSingle();

  const base = process.env.NEXT_PUBLIC_URL ?? "";
  const url = `${base}/admin/whatsapp/${contact.id}`;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
  const who = contact.name ?? formatWaId(contact.wa_id);

  await new Resend(key).emails.send({
    from,
    to: to.split(",").map((s) => s.trim()).filter(Boolean),
    subject: `[${line.brand}] ${who} yazdı — yanıt onayını bekliyor`,
    html: `
      <p><b>${esc(who)}</b> (${esc(line.brand)} hattı):</p>
      <blockquote style="border-left:3px solid #ccc;margin:0;padding:4px 12px;color:#444">${esc(last?.body ?? "")}</blockquote>
      <p>Hazırlanan yanıt:</p>
      <blockquote style="border-left:3px solid #25D366;margin:0;padding:4px 12px;white-space:pre-wrap">${esc(draftBody)}</blockquote>
      <p><a href="${url}">Panelde aç, düzenle ve onayla →</a></p>
      <p style="color:#888;font-size:12px">Onaylamadığın hiçbir mesaj gönderilmez.</p>`,
  });
}

// Panel kişiyi açınca: okunmamışları sıfırla ve son gelen mesajı Meta'da "okundu" yap.
export async function markContactRead(contactId: string) {
  const supabase = createServiceClient();
  const { data: contact } = await supabase.from("wa_contacts").select("*, wa_lines(*)").eq("id", contactId).single();
  if (!contact || !contact.unread) return;
  await supabase.from("wa_contacts").update({ unread: 0 }).eq("id", contactId);
  const { data: last } = await supabase.from("wa_messages").select("wa_message_id")
    .eq("contact_id", contactId).eq("direction", "in").order("sent_at", { ascending: false }).limit(1).maybeSingle();
  if (last?.wa_message_id) await markRead(contact.wa_lines, last.wa_message_id).catch(() => {});
}
