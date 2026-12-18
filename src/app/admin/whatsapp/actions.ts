"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { requireAdmin } from "@/lib/adminAuth";
import { createServiceClient } from "@/lib/supabase";
import { textGateway } from "@/lib/aiContent";
import { createDraft } from "@/lib/whatsapp/agent";
import {
  buildTemplateCreatePayload, fillTemplate, isWindowOpen, templateVariableCount, validateTemplate,
} from "@/lib/whatsapp/core";
import {
  createMessageTemplate, listMessageTemplates, listPhoneNumbers, sendTemplate, sendText,
} from "@/lib/whatsapp/graph";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function whoAmI(): Promise<string> {
  const u = await currentUser();
  return u?.firstName || u?.username || "admin";
}

async function loadContact(contactId: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("wa_contacts").select("*, wa_lines(*)").eq("id", contactId).single();
  if (error || !data) throw new Error("Kişi bulunamadı.");
  return data;
}

// ── Yanıt onayı ve gönderim ─────────────────────────────────────────────────

// Taslağı (düzenlenmiş haliyle) onaylar ve gönderir. Taslak yoksa elle yazılan metni gönderir.
export async function approveAndSend(formData: FormData) {
  await requireAdmin();
  const contactId = str(formData, "contactId");
  const draftId = str(formData, "draftId") || null;
  const body = str(formData, "body");
  if (!body) throw new Error("Mesaj boş.");

  const supabase = createServiceClient();
  const contact = await loadContact(contactId);
  if (!isWindowOpen(contact.last_inbound_at)) {
    throw new Error("24 saatlik pencere kapalı: bu kişiye yalnız onaylı bir şablon gönderilebilir.");
  }

  if (draftId) {
    // Aynı taslağın iki kez gönderilmesini önle: önce pending → sending kilidi
    const { data: locked } = await supabase.from("wa_drafts")
      .update({ status: "sent", decided_at: new Date().toISOString(), decided_by: await whoAmI(), body })
      .eq("id", draftId).eq("status", "pending").select("id");
    if (!locked?.length) throw new Error("Bu taslak zaten işlenmiş.");
  }

  let waId: string;
  try {
    waId = await sendText(contact.wa_lines, contact.wa_id, body);
  } catch (e) {
    if (draftId) await supabase.from("wa_drafts").update({ status: "pending", decided_at: null, decided_by: null }).eq("id", draftId);
    throw e;
  }

  const now = new Date().toISOString();
  const { data: msg } = await supabase.from("wa_messages").insert({
    contact_id: contactId, direction: "out", source: "agent", wa_message_id: waId,
    type: "text", body, status: "sent", sent_at: now,
  }).select("id").single();
  if (draftId && msg) await supabase.from("wa_drafts").update({ sent_message_id: msg.id }).eq("id", draftId);
  await supabase.from("wa_contacts").update({ last_message_at: now, unread: 0 }).eq("id", contactId);

  revalidatePath("/admin/whatsapp");
  revalidatePath(`/admin/whatsapp/${contactId}`);
}

export async function rejectDraft(formData: FormData) {
  await requireAdmin();
  const draftId = str(formData, "draftId");
  const contactId = str(formData, "contactId");
  const supabase = createServiceClient();
  await supabase.from("wa_drafts")
    .update({ status: "rejected", decided_at: new Date().toISOString(), decided_by: await whoAmI() })
    .eq("id", draftId).eq("status", "pending");
  revalidatePath("/admin/whatsapp");
  revalidatePath(`/admin/whatsapp/${contactId}`);
}

// "Şöyle yaz" yönlendirmesiyle yeniden taslak
// Canlı sürümde atılan hata mesajları istemciye gizlenerek gider; taslak
// üretimi dış servislere (AI Gateway, Supabase) bağlı olduğu için sebebi
// panelde görebilmek adına hatayı dönüş değeri olarak taşırız.
export async function regenerateDraft(formData: FormData): Promise<{ error?: string }> {
  await requireAdmin();
  const contactId = str(formData, "contactId");
  const hint = str(formData, "hint") || undefined;
  try {
    const draft = await createDraft(contactId, null, hint);
    if (!draft) return { error: "Ajan boş yanıt döndürdü, tekrar dene." };
  } catch (e) {
    console.error("[whatsapp] taslak yeniden yazılamadı", contactId, e);
    return { error: `Taslak üretilemedi: ${e instanceof Error ? e.message : String(e)}` };
  }
  revalidatePath("/admin/whatsapp");
  revalidatePath(`/admin/whatsapp/${contactId}`);
  return {};
}

export async function sendTemplateToContact(formData: FormData) {
  await requireAdmin();
  const contactId = str(formData, "contactId");
  const templateId = str(formData, "templateId");
  const supabase = createServiceClient();
  const contact = await loadContact(contactId);
  const { data: t } = await supabase.from("wa_templates").select("*").eq("id", templateId).single();
  if (!t || t.line_id !== contact.line_id) throw new Error("Şablon bu hatta ait değil.");
  if (t.meta_status !== "APPROVED") throw new Error("Şablon henüz Meta tarafından onaylanmadı.");

  const n = templateVariableCount(t.body);
  const params = Array.from({ length: n }, (_, i) => str(formData, `p${i + 1}`));
  if (params.some((p) => !p)) throw new Error("Tüm değişkenleri doldur.");

  const waId = await sendTemplate(contact.wa_lines, contact.wa_id, t.name, t.language, params);
  const now = new Date().toISOString();
  await supabase.from("wa_messages").insert({
    contact_id: contactId, direction: "out", source: "agent", wa_message_id: waId,
    type: "template", template_name: t.name, body: fillTemplate(t.body, params), status: "sent", sent_at: now,
  });
  await supabase.from("wa_contacts").update({ last_message_at: now }).eq("id", contactId);
  revalidatePath(`/admin/whatsapp/${contactId}`);
}

// Yeni bir numaraya şablonla ilk mesajı başlatır (müşteri daha önce yazmamış olabilir)
export async function startConversation(formData: FormData) {
  await requireAdmin();
  const lineId = str(formData, "lineId");
  const waId = str(formData, "waId").replace(/\D/g, "").replace(/^0/, "90");
  if (waId.length < 10) throw new Error("Numarayı ülke koduyla yaz (ör. 90532...).");
  const supabase = createServiceClient();
  const { data: existing } = await supabase.from("wa_contacts").select("id").eq("line_id", lineId).eq("wa_id", waId).maybeSingle();
  const id = existing?.id ?? (await supabase.from("wa_contacts")
    .insert({ line_id: lineId, wa_id: waId, name: str(formData, "name") || null, last_message_at: new Date().toISOString() })
    .select("id").single()).data?.id;
  if (!id) throw new Error("Kişi oluşturulamadı.");
  revalidatePath("/admin/whatsapp");
  redirect(`/admin/whatsapp/${id}`);
}

// ── Hatlar (markalar) ───────────────────────────────────────────────────────

export async function saveLine(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const row = {
    brand: str(formData, "brand"),
    display_phone: str(formData, "display_phone") || null,
    phone_number_id: str(formData, "phone_number_id"),
    waba_id: str(formData, "waba_id"),
    access_token_env: str(formData, "access_token_env") || "WA_ACCESS_TOKEN",
    mode: str(formData, "mode") === "cloud_only" ? "cloud_only" : "coexistence",
    persona: str(formData, "persona"),
    auto_draft: formData.get("auto_draft") === "on",
    active: formData.get("active") === "on",
  };
  if (!row.brand || !row.phone_number_id || !row.waba_id) {
    throw new Error("Marka, Phone number ID ve WABA ID zorunlu.");
  }
  if (!/^[A-Z][A-Z0-9_]*$/.test(row.access_token_env)) throw new Error("Anahtar değişken adı geçersiz.");
  const supabase = createServiceClient();
  const { error } = id
    ? await supabase.from("wa_lines").update(row).eq("id", id)
    : await supabase.from("wa_lines").insert(row);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/whatsapp/hatlar");
}

// WABA'daki numaraları Meta'dan listeler (hat eklerken id'leri bulmak için)
export async function discoverNumbers(wabaId: string, tokenEnv: string) {
  await requireAdmin();
  if (!/^\d+$/.test(wabaId)) throw new Error("WABA ID yalnız rakamdan oluşur.");
  return listPhoneNumbers({ waba_id: wabaId, access_token_env: tokenEnv || "WA_ACCESS_TOKEN" });
}

// ── Hazır mesajlar ──────────────────────────────────────────────────────────

export async function saveQuickReply(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const row = {
    line_id: str(formData, "lineId"),
    shortcut: str(formData, "shortcut").toLowerCase().replace(/[^a-z0-9ğüşıöç_-]/g, ""),
    body: str(formData, "body"),
  };
  if (!row.shortcut || !row.body) throw new Error("Kısayol ve metin zorunlu.");
  const supabase = createServiceClient();
  const { error } = id
    ? await supabase.from("wa_quick_replies").update(row).eq("id", id)
    : await supabase.from("wa_quick_replies").insert(row);
  if (error) throw new Error(error.code === "23505" ? "Bu kısayol zaten var." : error.message);
  revalidatePath("/admin/whatsapp/hazir-mesajlar");
}

export async function deleteQuickReply(formData: FormData) {
  await requireAdmin();
  const supabase = createServiceClient();
  await supabase.from("wa_quick_replies").delete().eq("id", str(formData, "id"));
  revalidatePath("/admin/whatsapp/hazir-mesajlar");
}

type Suggestion = { shortcut: string; body: string };
type TemplateSuggestion = { name: string; category: string; body: string; examples: string[] };

// Markanın bilgilerinden ve son konuşmalardan hazır mesaj + şablon seti önerir.
// Var olan kısayollara/şablon adlarına dokunmaz; yenileri taslak olarak ekler.
export async function generateStarterSet(formData: FormData) {
  await requireAdmin();
  const lineId = str(formData, "lineId");
  const supabase = createServiceClient();
  const { data: line } = await supabase.from("wa_lines").select("*").eq("id", lineId).single();
  if (!line) throw new Error("Hat bulunamadı.");

  const { data: contacts } = await supabase.from("wa_contacts").select("id").eq("line_id", lineId)
    .order("last_message_at", { ascending: false }).limit(30);
  const ids = (contacts ?? []).map((c) => c.id);
  const { data: inbound } = ids.length
    ? await supabase.from("wa_messages").select("body").in("contact_id", ids).eq("direction", "in")
        .order("sent_at", { ascending: false }).limit(80)
    : { data: [] as { body: string }[] };

  const raw = await textGateway(
    "Bir markanın WhatsApp Business hattı için hazır mesajlar ve Meta mesaj şablonları hazırlıyorsun. " +
    "Yalnız verilen marka bilgilerini kullan; bilinmeyen fiyat/adres/tarih için [köşeli parantez] yer tutucu bırak. " +
    "Sadece geçerli JSON döndür, başka hiçbir şey yazma.",
    [
      `Marka: ${line.brand}`,
      `Marka bilgileri ve ton:\n${line.persona || "(girilmedi)"}`,
      inbound?.length ? `Müşterilerin sık yazdıkları (örnek):\n${inbound.map((m) => `- ${m.body}`).join("\n")}` : "",
      "",
      "JSON biçimi:",
      `{"quick_replies":[{"shortcut":"fiyat","body":"..."}], "templates":[{"name":"etkinlik_hatirlatma","category":"UTILITY","body":"Merhaba {{1}}, ...","examples":["Ayşe"]}]}`,
      "- 8-12 hazır mesaj: karşılama, fiyat, müsaitlik, adres/konum, ödeme, iptal/iade, mesai dışı, teşekkür, takip gibi.",
      "- 3-5 şablon: name küçük harf ve alt çizgi; UTILITY (randevu/rezervasyon/ödeme hatırlatma, takip) ağırlıklı, en fazla 1 MARKETING.",
      "- Şablon metni değişkenle başlayamaz ve bitemez; her {{n}} için examples'ta bir örnek ver.",
    ].filter(Boolean).join("\n"),
    { tag: "whatsapp_starter_set", maxOutputTokens: 4000 }
  );

  let parsed: { quick_replies?: Suggestion[]; templates?: TemplateSuggestion[] };
  try {
    parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  } catch {
    throw new Error("AI yanıtı okunamadı, tekrar dene.");
  }

  for (const q of parsed.quick_replies ?? []) {
    if (!q?.shortcut || !q?.body) continue;
    await supabase.from("wa_quick_replies")
      .upsert({ line_id: lineId, shortcut: q.shortcut.toLowerCase().slice(0, 40), body: q.body },
        { onConflict: "line_id,shortcut", ignoreDuplicates: true });
  }
  for (const t of parsed.templates ?? []) {
    if (!t?.name || !t?.body) continue;
    const category = ["UTILITY", "MARKETING"].includes(t.category) ? t.category : "UTILITY";
    await supabase.from("wa_templates")
      .upsert({ line_id: lineId, name: t.name, language: "tr", category, body: t.body, examples: t.examples ?? [] },
        { onConflict: "line_id,name,language", ignoreDuplicates: true });
  }
  revalidatePath("/admin/whatsapp/hazir-mesajlar");
  revalidatePath("/admin/whatsapp/sablonlar");
}

// ── Meta mesaj şablonları ───────────────────────────────────────────────────

export async function saveTemplate(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const row = {
    line_id: str(formData, "lineId"),
    name: str(formData, "name").toLowerCase(),
    language: str(formData, "language") || "tr",
    category: ["UTILITY", "MARKETING"].includes(str(formData, "category")) ? str(formData, "category") : "UTILITY",
    body: str(formData, "body"),
    examples: str(formData, "examples").split("|").map((s) => s.trim()).filter(Boolean),
  };
  const errors = validateTemplate(row);
  if (errors.length) throw new Error(errors.join(" "));
  const supabase = createServiceClient();
  if (id) {
    const { data: cur } = await supabase.from("wa_templates").select("meta_status").eq("id", id).single();
    if (cur && !["DRAFT", "REJECTED"].includes(cur.meta_status)) {
      throw new Error("Meta'ya gönderilmiş şablon burada düzenlenemez; yeni adla kopyala.");
    }
  }
  const { error } = id
    ? await supabase.from("wa_templates").update({ ...row, meta_status: "DRAFT", meta_reason: null }).eq("id", id)
    : await supabase.from("wa_templates").insert(row);
  if (error) throw new Error(error.code === "23505" ? "Bu adla şablon zaten var." : error.message);
  revalidatePath("/admin/whatsapp/sablonlar");
}

export async function deleteTemplateDraft(formData: FormData) {
  await requireAdmin();
  const supabase = createServiceClient();
  await supabase.from("wa_templates").delete().eq("id", str(formData, "id")).in("meta_status", ["DRAFT", "REJECTED"]);
  revalidatePath("/admin/whatsapp/sablonlar");
}

// Şablonu Meta'ya onaya gönderir (WhatsApp Business hesabına kaydeder)
export async function submitTemplate(formData: FormData) {
  await requireAdmin();
  const supabase = createServiceClient();
  const { data: t } = await supabase.from("wa_templates").select("*, wa_lines(*)").eq("id", str(formData, "id")).single();
  if (!t) throw new Error("Şablon bulunamadı.");
  const errors = validateTemplate(t);
  if (errors.length) throw new Error(errors.join(" "));
  const r = await createMessageTemplate(t.wa_lines, buildTemplateCreatePayload(t));
  await supabase.from("wa_templates").update({
    meta_template_id: r.id, meta_status: r.status ?? "PENDING", meta_reason: null,
    submitted_at: new Date().toISOString(),
    ...(r.category && r.category !== t.category ? { category: r.category } : {}),
  }).eq("id", t.id);
  revalidatePath("/admin/whatsapp/sablonlar");
}

// Meta'daki şablon durumlarını çeker; Meta'da olup burada olmayanları da içe alır
export async function syncTemplates(formData: FormData) {
  await requireAdmin();
  const lineId = str(formData, "lineId");
  const supabase = createServiceClient();
  const { data: line } = await supabase.from("wa_lines").select("*").eq("id", lineId).single();
  if (!line) throw new Error("Hat bulunamadı.");
  const remote = await listMessageTemplates(line);
  for (const r of remote) {
    const { data: local } = await supabase.from("wa_templates").select("id")
      .eq("line_id", lineId).eq("name", r.name).eq("language", r.language).maybeSingle();
    const reason = r.rejected_reason && r.rejected_reason !== "NONE" ? r.rejected_reason : null;
    if (local) {
      await supabase.from("wa_templates")
        .update({ meta_template_id: r.id, meta_status: r.status, meta_reason: reason, category: r.category })
        .eq("id", local.id);
    } else {
      await supabase.from("wa_templates").insert({
        line_id: lineId, name: r.name, language: r.language, category: r.category,
        body: r.components?.find((c) => c.type === "BODY")?.text ?? "(metin alınamadı)",
        meta_template_id: r.id, meta_status: r.status, meta_reason: reason,
      });
    }
  }
  revalidatePath("/admin/whatsapp/sablonlar");
}
