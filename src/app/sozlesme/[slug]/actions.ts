"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimit";
import { generateOfferOtp, verifyOfferOtp } from "@/lib/offerOtp";
import {
  sendContractInfoReceivedNotification, sendCustomContractApprovedEmails, sendCustomContractOtpEmail,
} from "@/lib/email";
import {
  CONTRACT_BUCKET, awaitingClientInfo, contractFileName, contractOtpKey, contractUrl, downloadContractPdf,
  getContractBySlug, isContractExpired, sha256Hex,
} from "@/lib/customContracts";
import { FillError, fillContractPdf, type ClientInfo } from "@/lib/contractFill";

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

// Müşteri, sözleşmedeki boş alanların bilgilerini gönderir → şablon PDF bu
// bilgilerle doldurulur, yeni PDF onaya sunulan belge olur. Onaydan önce
// tekrar gönderilebilir (düzeltme); her seferinde şablondan yeniden üretilir.
export async function submitClientInfo(slug: string, raw: ClientInfo) {
  const { ip } = await getRequestMeta();
  if (!rateLimit(ip, "contract-info", { max: 10, windowMs: 10 * 60_000 }).ok) {
    throw new Error("Çok fazla istek. Lütfen birkaç dakika bekleyin.");
  }

  const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const info: ClientInfo = {
    unvan: clean(raw.unvan, 160),
    vergiDairesi: clean(raw.vergiDairesi, 60),
    vergiNo: clean(raw.vergiNo, 20).replace(/\s/g, ""),
    mersis: clean(raw.mersis, 20).replace(/\s/g, ""),
    yetkili: clean(raw.yetkili, 80),
    telefon: clean(raw.telefon, 30),
    email: clean(raw.email, 120).toLowerCase(),
    kep: clean(raw.kep, 120).toLowerCase(),
  };
  if (info.unvan.length < 3) throw new Error("Şirket unvanını yazın.");
  if (info.vergiDairesi.length < 2) throw new Error("Vergi dairesini yazın.");
  if (!/^\d{10,11}$/.test(info.vergiNo)) throw new Error("Vergi numarası 10 haneli (şahıs işletmesinde 11 haneli TCKN) olmalı.");
  if (info.mersis && !/^\d{16}$/.test(info.mersis)) throw new Error("MERSİS numarası 16 haneli olmalı (yoksa boş bırakın).");
  if (info.yetkili.length < 3) throw new Error("Yetkili kişinin adını soyadını yazın.");
  if (!/^[+\d][\d\s()-]{8,}$/.test(info.telefon)) throw new Error("Geçerli bir telefon numarası yazın.");
  if (!EMAIL_RE.test(info.email)) throw new Error("Geçerli bir e-posta adresi yazın.");
  if (info.kep && !EMAIL_RE.test(info.kep)) throw new Error("KEP adresi geçersiz (yoksa boş bırakın).");

  const contract = await getContractBySlug(slug);
  if (!contract || contract.status === "cancelled") throw new Error("Sözleşme bulunamadı.");
  if (contract.status === "approved") throw new Error("Bu sözleşme zaten onaylandı.");
  if (isContractExpired(contract)) throw new Error("Bu bağlantının süresi doldu.");
  if (!contract.needs_client_info || !contract.preset_key || !contract.template_file_path) {
    throw new Error("Bu sözleşme için bilgi formu kullanılmıyor.");
  }

  const template = await downloadContractPdf(contract.template_file_path);
  if (!template || sha256Hex(template) !== contract.template_file_hash) {
    throw new Error("Sözleşme şablonu doğrulanamadı. Lütfen bizimle iletişime geçin.");
  }

  let filled: Buffer;
  try {
    filled = await fillContractPdf(contract.preset_key, template, info, contract.title);
  } catch (err) {
    if (err instanceof FillError) throw new Error(err.message);
    console.error("[contract-info] doldurma hatası:", err);
    throw new Error("Sözleşme oluşturulamadı. Lütfen tekrar deneyin.");
  }

  const supabase = createServiceClient();
  const filePath = `custom/${contract.id}-doldurulmus-${Date.now()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(CONTRACT_BUCKET)
    .upload(filePath, filled, { contentType: "application/pdf", upsert: false });
  if (uploadError) throw new Error("Sözleşme kaydedilemedi. Lütfen tekrar deneyin.");

  // Onay bu e-postayla yapılacak: sözleşmeye yazılan adres = kodun gideceği adres
  const { data: updated, error } = await supabase
    .from("custom_contracts")
    .update({
      file_path: filePath,
      file_hash: sha256Hex(filled),
      client_info: info,
      client_info_at: new Date().toISOString(),
      client_email: info.email,
    })
    .eq("id", contract.id)
    .in("status", ["draft", "sent"])
    .select("id");
  if (error || !updated?.length) {
    await supabase.storage.from(CONTRACT_BUCKET).remove([filePath]);
    throw new Error("Bilgiler kaydedilemedi. Lütfen tekrar deneyin.");
  }

  await sendContractInfoReceivedNotification({
    title: contract.title,
    info,
    url: contractUrl(contract.slug),
    pdf: filled,
    fileName: contractFileName(contract),
  }).catch((err) => console.error("[contract-info] admin bildirimi:", err));

  revalidatePath(`/sozlesme/${slug}`);
  revalidatePath("/admin/sozlesmeler");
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
  if (awaitingClientInfo(contract)) throw new Error("Önce sözleşme bilgilerini gönderin.");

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
  if (awaitingClientInfo(contract)) throw new Error("Önce sözleşme bilgilerini gönderin.");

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
