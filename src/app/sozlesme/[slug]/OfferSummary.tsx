import type { ContractOffer } from "@/lib/customContracts";

// Sözleşme linkinde PDF'in üstünde gösterilen teklif özeti (sunucu bileşeni).
export default function OfferSummary({ offer }: { offer: ContractOffer }) {
  return (
    <section className="bg-white rounded-2xl border border-border overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-border">
        <h2 className="text-lg font-semibold text-foreground">Teklif özeti</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Bilgilendirme amaçlıdır. Özet ile sözleşme metni arasında farklılık olması hâlinde aşağıdaki PDF
          sözleşme hükümleri geçerlidir.
        </p>
      </div>

      <div className="p-5 sm:p-6 space-y-8">
        {offer.facts.length > 0 && (
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {offer.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-[11px] tracking-[0.15em] uppercase text-muted-foreground">{f.label}</dt>
                <dd className="text-sm font-medium text-foreground">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {offer.sections.map((s) => (
          <div key={s.title} className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 border-b border-border pb-2">
              <h3 className="text-sm font-semibold text-foreground">{s.title}</h3>
              {s.note && <span className="text-xs text-muted-foreground">{s.note}</span>}
            </div>
            {s.columns && s.rows && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      {s.columns.map((c) => (
                        <th key={c} className="text-left text-[11px] font-medium tracking-wide uppercase text-muted-foreground px-2 py-1.5">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {s.rows.map((r, i) => (
                      <tr key={i} className={r[0] === "Toplam" ? "font-semibold" : ""}>
                        {r.map((cell, j) => (
                          <td key={j} className="px-2 py-2 text-foreground align-top">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {s.items && (
              <ul className="space-y-1.5 text-sm text-foreground list-disc pl-5">
                {s.items.map((it) => <li key={it}>{it}</li>)}
              </ul>
            )}
          </div>
        ))}

        {(offer.total || offer.payments?.length) && (
          <div className="rounded-xl bg-secondary/50 p-5 space-y-4">
            {offer.total && (
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">{offer.total.label}</p>
                  {offer.total.note && <p className="text-xs text-muted-foreground">{offer.total.note}</p>}
                </div>
                <p className="text-2xl font-semibold text-foreground">{offer.total.value}</p>
              </div>
            )}
            {offer.payments && offer.payments.length > 0 && (
              <ul className="divide-y divide-border border-t border-border">
                {offer.payments.map((p) => (
                  <li key={p.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-foreground">{p.label}</p>
                      <p className="text-xs text-muted-foreground">Vade: {p.due}</p>
                    </div>
                    <p className="font-semibold text-foreground">{p.amount}</p>
                  </li>
                ))}
              </ul>
            )}
            {offer.bank && (
              <div className="text-xs text-muted-foreground border-t border-border pt-3 space-y-0.5">
                <p>Ödeme hesabı: {offer.bank.bank} · {offer.bank.holder}</p>
                <p className="font-mono text-foreground">{offer.bank.iban}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
