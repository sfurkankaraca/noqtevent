"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitClientInfo } from "./actions";
import type { ClientInfo } from "@/lib/contractFill";

type Props = { slug: string; initial: ClientInfo | null; defaultPhone: string };

const EMPTY: ClientInfo = { unvan: "", vergiDairesi: "", vergiNo: "", mersis: "", yetkili: "", telefon: "", email: "", kep: "" };

export default function ClientInfoForm({ slug, initial, defaultPhone }: Props) {
  const router = useRouter();
  const [info, setInfo] = useState<ClientInfo>(initial ?? { ...EMPTY, telefon: defaultPhone });
  const [editing, setEditing] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const set = (k: keyof ClientInfo) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setInfo((prev) => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await submitClientInfo(slug, info);
        setEditing(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Bilgiler kaydedilemedi.");
      }
    });
  };

  if (!editing && initial) {
    return (
      <section className="bg-white rounded-2xl border border-green-200 p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-green-700">✓ Bilgileriniz sözleşmeye işlendi</p>
          <button type="button" onClick={() => setEditing(true)} className="text-xs underline text-muted-foreground">
            Bilgileri düzelt
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          {initial.unvan} · VD/No: {initial.vergiDairesi} / {initial.vergiNo} · Yetkili: {initial.yetkili} · {initial.email}
        </p>
        <p className="text-xs text-muted-foreground">
          Aşağıdaki sözleşmede (1. ve 12. sayfa) bilgilerinizi kontrol edin; doğruysa en alttan onaylayın.
        </p>
      </section>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-border p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">1. Sözleşme bilgileriniz</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Bu bilgiler sözleşmenin &quot;Taraflar&quot; maddesine ve imza bölümüne otomatik olarak yazılır. Gönderdikten
          sonra doldurulmuş sözleşmeyi görüp onaylayabilirsiniz.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 sm:col-span-2">
          <span className="text-xs text-muted-foreground">Şirket unvanı (ticaret sicilindeki tam unvan) *</span>
          <input className={inputCls} value={info.unvan} onChange={set("unvan")} required placeholder="… Turizm San. ve Tic. Ltd. Şti." />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Vergi dairesi *</span>
          <input className={inputCls} value={info.vergiDairesi} onChange={set("vergiDairesi")} required />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Vergi no (şahıs işletmesinde TCKN) *</span>
          <input className={inputCls} value={info.vergiNo} onChange={set("vergiNo")} required inputMode="numeric" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">MERSİS no (varsa)</span>
          <input className={inputCls} value={info.mersis} onChange={set("mersis")} inputMode="numeric" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Yetkili ad soyad *</span>
          <input className={inputCls} value={info.yetkili} onChange={set("yetkili")} required autoComplete="name" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Yetkili telefonu *</span>
          <input className={inputCls} value={info.telefon} onChange={set("telefon")} required autoComplete="tel" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Yetkili e-postası * (onay kodu buraya gelir)</span>
          <input className={inputCls} type="email" value={info.email} onChange={set("email")} required autoComplete="email" />
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="text-xs text-muted-foreground">KEP adresi (varsa)</span>
          <input className={inputCls} value={info.kep} onChange={set("kep")} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="bg-foreground text-background px-6 py-3 rounded-full text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Sözleşme hazırlanıyor…" : "Bilgileri Gönder ve Sözleşmeyi Hazırla"}
        </button>
        {initial && (
          <button type="button" onClick={() => { setInfo(initial); setEditing(false); }} className="text-sm underline text-muted-foreground">
            Vazgeç
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
