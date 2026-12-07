"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/adminAuth";
import { createServiceClient } from "@/lib/supabase";
import { sendCustomContractLinkEmail } from "@/lib/email";
import { getOfferPreset } from "@/lib/contractOfferPresets";
import {
  CONTRACT_BUCKET, MAX_CONTRACT_BYTES, contractUrl, isPdf, makeContractSlug, sha256Hex,
  type CustomContract,
} from "@/lib/customContracts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CreateContractResult = { ok: true; url: string; emailed: boolean } | { ok: false; error: string };

// PDF'i yükler, kaydı oluşturur; istenirse müşteriye link e-postasını hemen gönderir.
export async function createCustomContract(formData: FormData): Promise<CreateContractResult> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim().slice(0, 200);
  const clientName = String(formData.get("client_name") ?? "").trim().slice(0, 200);
  const clientEmail = String(formData.get("client_email") ?? "").trim().toLowerCase().slice(0, 200);
  const expiresRaw = String(formData.get("expires_at") ?? "").trim();
  const sendNow = formData.get("send_now") === "on";
  const file = formData.get("file");
  const presetKey = String(formData.get("offer_preset") ?? "");
  const preset = presetKey ? getOfferPreset(presetKey) : null;
  if (presetKey && !preset) return { ok: false, error: "Geçersiz teklif özeti seçimi." };

  if (!title) return { ok: false, error: "Sözleşme başlığı zorunlu." };
  if (!clientName) return { ok: false, error: "Müşteri adı zorunlu." };
  if (!EMAIL_RE.test(clientEmail)) return { ok: false, error: "Geçerli bir müşteri e-postası girin." };
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "PDF dosyası seçin." };
  if (file.size > MAX_CONTRACT_BYTES) return { ok: false, error: "PDF en fazla 15 MB olabilir." };

  const buf = Buffer.from(await file.arrayBuffer());
  if (!isPdf(buf)) return { ok: false, error: "Dosya geçerli bir PDF değil." };

  let expiresAt: string | null = null;
  if (expiresRaw) {
    // Seçilen günün sonuna kadar geçerli (TSİ)
    const d = new Date(`${expiresRaw}T23:59:59+03:00`);
    if (Number.isNaN(d.getTime())) return { ok: false, error: "Geçersiz son onay tarihi." };
    expiresAt = d.toISOString();
  }

  const supabase = createServiceClient();

  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((b) => b.name === CONTRACT_BUCKET)) {
    await supabase.storage.createBucket(CONTRACT_BUCKET, { public: false });
  }

  const id = crypto.randomUUID();
  const slug = makeContractSlug(title);
  const filePath = `custom/${id}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from(CONTRACT_BUCKET)
    .upload(filePath, buf, { contentType: "application/pdf", upsert: false });
  if (uploadError) return { ok: false, error: `PDF yüklenemedi: ${uploadError.message}` };

  const { error: insertError } = await supabase.from("custom_contracts").insert({
    id,
    slug,
    title,
    client_name: clientName,
    client_email: clientEmail,
    file_path: filePath,
    file_name: file.name || null,
    file_hash: sha256Hex(buf),
    expires_at: expiresAt,
    offer: preset?.offer ?? null,
  });
  if (insertError) {
    await supabase.storage.from(CONTRACT_BUCKET).remove([filePath]);
    const hint = insertError.message.includes("custom_contracts")
      ? " — migration çalıştırıldı mı? (supabase/migrations/20261207120000_create_custom_contracts.sql)"
      : "";
    return { ok: false, error: `Kayıt oluşturulamadı: ${insertError.message}${hint}` };
  }

  let emailed = false;
  if (sendNow) {
    try {
      await sendLink(id);
      emailed = true;
    } catch (err) {
      console.error("[custom-contract] link e-postası:", err);
    }
  }

  revalidatePath("/admin/sozlesmeler");
  return { ok: true, url: contractUrl(slug), emailed };
}

async function sendLink(id: string) {
  const supabase = createServiceClient();
  const { data } = await supabase.from("custom_contracts").select("*").eq("id", id).single();
  const c = data as CustomContract | null;
  if (!c) throw new Error("Sözleşme bulunamadı.");
  if (c.status === "approved") throw new Error("Sözleşme zaten onaylandı.");
  if (c.status === "cancelled") throw new Error("İptal edilmiş sözleşme gönderilemez.");

  await sendCustomContractLinkEmail({
    clientName: c.client_name,
    clientEmail: c.client_email,
    title: c.title,
    url: contractUrl(c.slug),
    expiresAt: c.expires_at,
  });
  await supabase
    .from("custom_contracts")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", id)
    .in("status", ["draft", "sent"]);
}

export async function sendCustomContractEmail(id: string) {
  await requireAdmin();
  await sendLink(id);
  revalidatePath("/admin/sozlesmeler");
}

export async function cancelCustomContract(id: string) {
  await requireAdmin();
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("custom_contracts")
    .update({ status: "cancelled" })
    .eq("id", id)
    .in("status", ["draft", "sent"]);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/sozlesmeler");
}
