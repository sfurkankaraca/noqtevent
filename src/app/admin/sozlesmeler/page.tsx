import { createServiceClient } from "@/lib/supabase";
import { contractUrl, isContractExpired, type CustomContract } from "@/lib/customContracts";
import NewContractForm from "./NewContractForm";
import { OFFER_PRESETS } from "@/lib/contractOfferPresets";
import { presetSupportsFill } from "@/lib/contractFill";
import ContractRowActions from "./ContractRowActions";

export const metadata = { title: "Sözleşmeler · Admin" };

const STATUS: Record<CustomContract["status"], { label: string; cls: string }> = {
  draft: { label: "Link hazır", cls: "bg-secondary text-muted-foreground" },
  sent: { label: "Gönderildi", cls: "bg-amber-50 text-amber-700" },
  approved: { label: "Onaylandı", cls: "bg-green-50 text-green-700" },
  cancelled: { label: "İptal", cls: "bg-red-50 text-red-600" },
};

const fmt = (d: string | null) =>
  d
    ? new Date(d).toLocaleString("tr-TR", {
        timeZone: "Europe/Istanbul", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "—";

export default async function CustomContractsAdminPage() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("custom_contracts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  const contracts = (data ?? []) as CustomContract[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Sözleşmeler</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Hazır sözleşme PDF&apos;lerini müşteriye link olarak gönder, e-posta kodu ile onaylat.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          {error.message}
          <p className="mt-1 text-xs">
            Migration çalıştırıldı mı? <code>supabase/migrations/20261207120000_create_custom_contracts.sql</code>
          </p>
        </div>
      )}

      <NewContractForm
        presets={OFFER_PRESETS.map((p) => ({
          key: p.key, label: p.label, title: p.title, clientName: p.clientName, canFill: presetSupportsFill(p.key),
        }))}
      />

      {contracts.length > 0 && (
        <div className="bg-white rounded-2xl border border-border overflow-hidden">
          <ul className="divide-y divide-border">
            {contracts.map((c) => {
              const expired = isContractExpired(c);
              const st = STATUS[c.status];
              return (
                <li key={c.id} className="p-5 flex flex-col lg:flex-row lg:items-start gap-4">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">{c.title}</p>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                      {expired && <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-50 text-red-600">Süresi doldu</span>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {c.client_name} · {c.client_email ?? "e-posta yok — müşteri onayda yazacak"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Oluşturuldu {fmt(c.created_at)} · Gönderildi {fmt(c.sent_at)} · Görüldü {fmt(c.viewed_at)}
                      {c.expires_at ? ` · Son onay ${fmt(c.expires_at)}` : ""}
                    </p>
                    {c.needs_client_info && (
                      <div className="mt-2 rounded-xl bg-secondary/50 border border-border px-3 py-2 text-xs text-foreground space-y-0.5">
                        {c.client_info ? (
                          <>
                            <p className="font-medium">Müşteri bilgileri geldi — {fmt(c.client_info_at)}</p>
                            <p>{c.client_info.unvan}</p>
                            <p>
                              VD/No: {c.client_info.vergiDairesi} / {c.client_info.vergiNo}
                              {c.client_info.mersis ? ` · MERSİS: ${c.client_info.mersis}` : ""}
                            </p>
                            <p>
                              Yetkili: {c.client_info.yetkili} · {c.client_info.telefon} · {c.client_info.email}
                              {c.client_info.kep ? ` · KEP: ${c.client_info.kep}` : ""}
                            </p>
                          </>
                        ) : (
                          <p>Müşteri bilgileri bekleniyor — müşteri linkte formu doldurunca sözleşme otomatik dolacak.</p>
                        )}
                        <a
                          href={`/api/admin/sozlesmeler/${c.id}/onizleme`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1 underline text-muted-foreground"
                        >
                          Doldurma önizlemesi (örnek bilgilerle)
                        </a>
                      </div>
                    )}
                    {c.status === "approved" && (
                      <div className="mt-2 rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-900 space-y-0.5">
                        <p>
                          <strong>{c.approved_name}</strong>
                          {c.approved_company ? ` (${c.approved_company})` : ""} — {fmt(c.approved_at)}
                        </p>
                        <p>Doğrulanan e-posta: {c.approved_email} · IP: {c.approved_ip ?? "—"}</p>
                        <p className="font-mono break-all">SHA-256: {c.approved_file_hash}</p>
                      </div>
                    )}
                  </div>
                  <ContractRowActions
                    id={c.id}
                    url={contractUrl(c.slug)}
                    pdfUrl={`/api/sozlesme/${c.slug}/pdf`}
                    status={c.status}
                    hasEmail={Boolean(c.client_email)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
