import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase";
import { awaitingClientInfo, getContractBySlug, isContractExpired } from "@/lib/customContracts";
import ContractApproval from "./ContractApproval";
import OfferSummary from "./OfferSummary";
import ClientInfoForm from "./ClientInfoForm";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const contract = await getContractBySlug(slug);
  if (!contract || contract.status === "cancelled") return { title: "Sözleşme Bulunamadı" };
  return { title: `${contract.title} — Sözleşme Onayı · NOQT`, robots: { index: false, follow: false } };
}

export default async function ContractPage({ params }: Props) {
  const { slug } = await params;
  const contract = await getContractBySlug(slug);
  if (!contract || contract.status === "cancelled") notFound();

  // İlk görüntüleme damgası (admin listesinde "görüldü" olarak çıkar)
  if (!contract.viewed_at) {
    await createServiceClient()
      .from("custom_contracts")
      .update({ viewed_at: new Date().toISOString() })
      .eq("id", contract.id)
      .then((r) => { if (r.error) console.error("[sozlesme] viewed_at:", r.error.message); });
  }

  const pdfUrl = `/api/sozlesme/${slug}/pdf`;
  // Bilgiler gelince PDF değişir — tarayıcı eski hâli göstermesin
  const viewUrl = `${pdfUrl}?v=${contract.file_hash.slice(0, 12)}`;
  const expired = isContractExpired(contract);
  const awaiting = awaitingClientInfo(contract);
  const showInfoForm = Boolean(contract.needs_client_info) && contract.status !== "approved" && !expired;

  return (
    <main className="min-h-screen bg-secondary/30 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs tracking-[0.3em] uppercase text-muted-foreground">NOQT · Sözleşme Onayı</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">{contract.title}</h1>
          <p className="text-sm text-muted-foreground">
            Sayın {contract.client_name}, {contract.offer ? "teklif özetini ve " : ""}sözleşmenin tamamını aşağıda
            okuyabilir, PDF olarak indirebilir ve e-posta adresinize gönderilecek kodla elektronik olarak
            onaylayabilirsiniz.
          </p>
        </header>

        {contract.offer && <OfferSummary offer={contract.offer} />}

        {showInfoForm && (
          <ClientInfoForm slug={slug} initial={contract.client_info} defaultPhone="+90 531 522 10 50" />
        )}

        <section className="bg-white rounded-2xl border border-border overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-border">
            <p className="text-sm font-medium text-foreground">
              {awaiting ? "Sözleşme metni (PDF) — boş alanlar bilgilerinizle doldurulacak, sona Ek-1 (elektronik onay) eklenecek" : "Sözleşme metni (PDF)"}
            </p>
            <div className="flex gap-2">
              <a
                href={viewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-4 py-2 rounded-full border border-border hover:bg-secondary transition-colors"
              >
                Yeni sekmede aç
              </a>
              <a
                href={`${viewUrl}&indir=1`}
                className="text-xs px-4 py-2 rounded-full bg-foreground text-background hover:opacity-90 transition-opacity"
              >
                PDF indir
              </a>
            </div>
          </div>
          {/* Mobil tarayıcılar gömülü PDF'i çoğu zaman tek sayfa gösterir — üstteki butonlar asıl yol */}
          <iframe key={viewUrl} src={viewUrl} title={contract.title} className="hidden sm:block w-full h-[75vh] bg-secondary/20" />
          <p className="sm:hidden px-5 py-4 text-sm text-muted-foreground">
            Sözleşmeyi okumak için yukarıdaki <strong>Yeni sekmede aç</strong> butonuna dokunun.
          </p>
        </section>

        {!awaiting && <ContractApproval
          slug={slug}
          title={contract.title}
          defaultName={contract.client_info?.yetkili ?? contract.client_name}
          defaultCompany={contract.client_info?.unvan ?? ""}
          lockedEmail={contract.client_info ? contract.client_email : null}
          status={contract.status}
          expired={expired}
          approval={
            contract.status === "approved"
              ? {
                  name: contract.approved_name ?? "",
                  company: contract.approved_company,
                  email: contract.approved_email ?? "",
                  at: contract.approved_at ?? "",
                  hash: contract.approved_file_hash ?? contract.file_hash,
                }
              : null
          }
        />}
      </div>
    </main>
  );
}
