"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimit";
import { generateOfferOtp, verifyOfferOtp } from "@/lib/offerOtp";
import { sendCustomContractApprovedEmails, sendCustomContractOtpEmail } from "@/lib/email";
import {
  contractFileName, contractOtpKey, contractUrl, downloadContractPdf,
  getContractBySlug, isContractExpired, sha256Hex,
} from "@/lib/customContracts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getRequestMeta() {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? hdrs.get("x-real-ip") ?? "unknown";
  return { ip, userAgent: hdrs.get("user-agent") ?? null };
}

// Sözleşmeye admin bir müşteri e-postası tanımladıysa yalnız o adres kabul edilir.
// Tanımlanmadıysa (link WhatsApp vb. ile iletildiyse) müşterinin yazdığı adres
// kabul edilir; sahipliği o adrese giden tek kullanımlık kodla kanıtlanır.
function emailMatches(stored: string | null | undefined, entered: string): boolean {
  const s = stored?.trim().toLowerCase();
  if (!s) return true;
  return s === entered.trim().toLowerCase();
}

export async function sendContractOtp(slug: string, email: string) {
  const { ip } = await getRequestMeta();
  if (!rateLimit(ip, "contract-otp", { max: 5, windowMs: 10 * 60_000 }).ok) {
    throw new Error("Çok fazla kod istendi. Lütfen birkaç dakika bekleyin.");
  }

  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) throw new Error("Geçerli bir e-posta adresi girin.");

  const contract = await getContractBySlug(slug);
  if (!contract || contract.status === "cancelled") throw new Error("Sözleşme bulunamadı.");
  if (contract.status === "approved") throw new Error("Bu sözleşme zaten onaylandı.");
  if (isContractExpired(contract)) throw new Error("Bu onay bağlantısının süresi doldu.");

  // Kod yalnızca sözleşmeye tanımlı adrese gider. Uyuşmazlıkta e-posta
  // GÖNDERİLMEZ ama yanıt aynı kalır — adres numaralandırılamasın.
  if (!emailMatches(contract.client_email, cleanEmail)) {
    console.warn("[contract-otp] e-posta eşleşmedi, kod gönderilmedi:", slug);
    return;
  }

  // Onaylanacak sözleşmenin PDF'i kod e-postasına eklenir — müşteri, onay için
  // yazdığı adreste belgenin kopyasını da almış olur.
  const pdf = await downloadContractPdf(contract.file_path);
  if (!pdf) throw new Error("Sözleşme dosyasına ulaşılamadı. Lütfen bizimle iletişime geçin.");

  await sendCustomContractOtpEmail({
    email: cleanEmail,
    code: generateOfferOtp(contractOtpKey(slug), cleanEmail),
    title: contract.title,
    pdf,
    fileName: contractFileName(contract),
  });
}

export async function approveContract(data: {
  slug: string;
  name: string;
  company: string;
  email: string;
  otp: string;
  consent: boolean;
}) {
  const { ip, userAgent } = await getRequestMeta();
  if (!rateLimit(ip, "contract-approve", { max: 10, windowMs: 60 * 60_000 }).ok) {
    throw new Error("Çok fazla istek. Lütfen daha sonra tekrar deneyin.");
  }

  if (!data.consent) throw new Error("Onay için sözleşmeyi okuduğunuzu ve kabul ettiğinizi işaretleyin.");
  const name = data.name?.trim().slice(0, 120);
  if (!name || name.length < 3) throw new Error("Ad soyad zorunludur.");
  const company = data.company?.trim().slice(0, 200) || null;

  const email = data.email?.trim().toLowerCase().slice(0, 200);
  if (!email || !EMAIL_RE.test(email)) throw new Error("Geçerli bir e-posta adresi girin.");

  const contract = await getContractBySlug(data.slug);
  if (!contract || contract.status === "cancelled") throw new Error("Sözleşme bulunamadı.");
  if (contract.status === "approved") throw new Error("Bu sözleşme zaten onaylandı.");
  if (isContractExpired(contract)) throw new Error("Bu onay bağlantısının süresi doldu.");

  if (!emailMatches(contract.client_email, email)) {
    throw new Error("Bu e-posta adresi bu sözleşmeye tanımlı değil. Bağlantıyı aldığınız adresi kullanın.");
  }
  if (!verifyOfferOtp(contractOtpKey(data.slug), email, data.otp)) {
    throw new Error("Doğrulama kodu hatalı veya süresi dolmuş. Yeni kod isteyin.");
  }

  // Bütünlük: onaylanan dosya, yüklenen dosyayla birebir aynı olmalı
  const pdf = await downloadContractPdf(contract.file_path);
  if (!pdf) throw new Error("Sözleşme dosyasına ulaşılamadı. Lütfen bizimle iletişime geçin.");
  const hash = sha256Hex(pdf);
  if (hash !== contract.file_hash) {
    console.error("[contract-approve] dosya özeti uyuşmuyor:", contract.id);
    throw new Error("Sözleşme dosyası doğrulanamadı. Lütfen bizimle iletişime geçin.");
  }

  const approvedAt = new Date().toISOString();
  const supabase = createServiceClient();
  // status koşulu: aynı anda gelen iki onaydan yalnızca biri yazılır
  const { data: updated, error } = await supabase
    .from("custom_contracts")
    .update({
      status: "approved",
      approved_at: approvedAt,
      approved_name: name,
      approved_company: company,
      approved_email: email,
      approved_ip: ip === "unknown" ? null : ip,
      approved_user_agent: userAgent?.slice(0, 500) ?? null,
      approved_file_hash: hash,
    })
    .eq("id", contract.id)
    .in("status", ["draft", "sent"])
    .select("id");
  if (error) throw new Error("Onay kaydedilemedi. Lütfen tekrar deneyin.");
  if (!updated?.length) throw new Error("Bu sözleşme zaten onaylandı.");

  // Onay kaydedildi — e-posta hatası onayı geri almaz, sadece loglanır
  try {
    await sendCustomContractApprovedEmails({
      title: contract.title,
      clientEmail: email, // onay için yazılan ve kodla doğrulanan adres
      approvedName: name,
      approvedCompany: company,
      approvedEmail: email,
      approvedAt,
      ip: ip === "unknown" ? null : ip,
      userAgent,
      fileHash: hash,
      url: contractUrl(contract.slug),
      pdf,
      fileName: contractFileName(contract),
    });
  } catch (err) {
    console.error("[contract-approve] e-posta hatası:", err);
  }

  revalidatePath(`/sozlesme/${data.slug}`);
  revalidatePath("/admin/sozlesmeler");
}
