import crypto from "node:crypto";
import { createServiceClient } from "@/lib/supabase";
import type { ClientInfo } from "@/lib/contractFill";

// Dışarıdan hazırlanmış (ör. avukat) sözleşme PDF'lerini müşteriye link ile
// gönderip e-posta kodu ile onaylatma akışının ortak yardımcıları.

export const CONTRACT_BUCKET = "contracts";
export const MAX_CONTRACT_BYTES = 15 * 1024 * 1024;

export type CustomContract = {
  id: string;
  created_at: string;
  slug: string;
  title: string;
  client_name: string;
  client_email: string | null;
  file_path: string;
  file_name: string | null;
  file_hash: string;
  status: "draft" | "sent" | "approved" | "cancelled";
  expires_at: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  approved_at: string | null;
  approved_name: string | null;
  approved_company: string | null;
  approved_email: string | null;
  approved_ip: string | null;
  approved_user_agent: string | null;
  approved_file_hash: string | null;
  offer: ContractOffer | null;
  preset_key: string | null;
  needs_client_info: boolean | null;
  client_info: ClientInfo | null;
  client_info_at: string | null;
  template_file_path: string | null;
  template_file_hash: string | null;
};

// Linkte PDF'in üstünde gösterilen teklif özeti. Bilgilendirme amaçlıdır;
// çelişkide PDF sözleşme metni geçerlidir (sayfada da böyle yazar).
export type ContractOfferSection = {
  title: string;
  note?: string;
  columns?: string[];
  rows?: string[][];
  items?: string[];
};

export type ContractOffer = {
  facts: { label: string; value: string }[];
  sections: ContractOfferSection[];
  total?: { label: string; value: string; note?: string };
  payments?: { label: string; amount: string; due: string }[];
  bank?: { bank: string; holder: string; iban: string };
};

export function sha256Hex(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function isPdf(buf: Buffer): boolean {
  return buf.subarray(0, 5).toString("latin1") === "%PDF-";
}

// Okunabilir ön ek + tahmin edilemez rastgele kısım (64 bit)
export function makeContractSlug(title: string): string {
  const base = title
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  const rand = crypto.randomBytes(8).toString("hex");
  return base ? `${base}-${rand}` : rand;
}

export function contractUrl(slug: string): string {
  const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";
  return `${BASE}/sozlesme/${slug}`;
}

export function contractOtpKey(slug: string): string {
  // Teklif OTP'leriyle aynı HMAC'i kullanır; ad alanı ayrı tutulur ki bir
  // teklif kodu sözleşme için (ya da tersi) geçerli olmasın.
  return `sozlesme:${slug}`;
}

// Müşteri bilgisi bekleniyor mu (bilgi formu henüz doldurulmadı)
export function awaitingClientInfo(c: Pick<CustomContract, "needs_client_info" | "client_info_at">): boolean {
  return Boolean(c.needs_client_info && !c.client_info_at);
}

export function isContractExpired(c: Pick<CustomContract, "expires_at" | "status">): boolean {
  return Boolean(c.status !== "approved" && c.expires_at && new Date(c.expires_at) < new Date());
}

export async function getContractBySlug(slug: string): Promise<CustomContract | null> {
  if (!/^[a-z0-9-]{8,80}$/.test(slug)) return null;
  const supabase = createServiceClient();
  const { data } = await supabase.from("custom_contracts").select("*").eq("slug", slug).maybeSingle();
  return (data as CustomContract | null) ?? null;
}

export async function downloadContractPdf(filePath: string): Promise<Buffer | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.storage.from(CONTRACT_BUCKET).download(filePath);
  if (error || !data) {
    console.error("[custom-contract] PDF indirilemedi:", error?.message);
    return null;
  }
  return Buffer.from(await data.arrayBuffer());
}

export function contractFileName(c: Pick<CustomContract, "file_name" | "slug">): string {
  const name = (c.file_name || `sozlesme-${c.slug}.pdf`).replace(/[^\w.\-]+/g, "_");
  return name.toLowerCase().endsWith(".pdf") ? name : `${name}.pdf`;
}
