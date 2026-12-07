"use client";

import { useRef, useState, useTransition } from "react";
import { createCustomContract } from "./actions";

type Preset = { key: string; label: string; title: string; clientName: string; canFill: boolean };

export default function NewContractForm({ presets }: { presets: Preset[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ url: string; emailed: boolean; sendNow: boolean; warning?: string } | null>(null);
  const [presetKey, setPresetKey] = useState("");
  const canFill = presets.find((p) => p.key === presetKey)?.canFill ?? false;
  const [copied, setCopied] = useState(false);
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");

  const handlePreset = (key: string) => {
    setPresetKey(key);
    const p = presets.find((x) => x.key === key);
    if (!p) return;
    if (!title.trim()) setTitle(p.title);
    if (!clientName.trim()) setClientName(p.clientName);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setCopied(false);
    const fd = new FormData(e.currentTarget);
    const sendNow = fd.get("send_now") === "on" && String(fd.get("client_email") ?? "").trim() !== "";
    startTransition(async () => {
      const res = await createCustomContract(fd);
      if (!res.ok) { setError(res.error); return; }
      setResult({ url: res.url, emailed: res.emailed, sendNow, warning: res.warning });
      setPresetKey("");
      formRef.current?.reset();
      setTitle("");
      setClientName("");
    });
  };

  const inputCls =
    "w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20";

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="bg-white rounded-2xl border border-border p-6 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">Yeni sözleşme gönder</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Hazır PDF&apos;i yükle; müşteri linkten okuyup kendi e-postasına gelen kodla onaylar.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 sm:col-span-2">
          <span className="text-xs text-muted-foreground">Teklif özeti (linkte PDF&apos;in üstünde gösterilir — opsiyonel)</span>
          <select name="offer_preset" defaultValue="" onChange={(e) => handlePreset(e.target.value)} className={inputCls}>
            <option value="">— Teklif özeti gösterme, yalnız PDF —</option>
            {presets.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="text-xs text-muted-foreground">Sözleşme başlığı *</span>
          <input name="title" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="Dedeli Cave Hotel — Yılbaşı Organizasyon Hizmet Sözleşmesi" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Müşteri / yetkili adı *</span>
          <input name="client_name" required value={clientName} onChange={(e) => setClientName(e.target.value)} className={inputCls} placeholder="Dedeli Cave Hotel" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Müşteri e-postası (opsiyonel)</span>
          <input name="client_email" type="email" className={inputCls} placeholder="yetkili@ornek.com" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Sözleşme PDF&apos;i * (en fazla 15 MB)</span>
          <input name="file" type="file" accept="application/pdf,.pdf" required className="block w-full text-sm" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Son onay tarihi (opsiyonel)</span>
          <input name="expires_at" type="date" className={inputCls} />
        </label>
      </div>

      {canFill && (
        <label className="flex items-start gap-2 text-sm text-foreground rounded-xl bg-secondary/50 p-3">
          <input name="ask_info" type="checkbox" defaultChecked className="h-4 w-4 mt-0.5" />
          <span>
            <strong>Boş alanları müşteriden iste.</strong> Müşteri linkte önce unvan, vergi dairesi/no, MERSİS,
            yetkili, telefon, e-posta ve KEP bilgilerini girer; sözleşme bu bilgilerle otomatik doldurulur ve
            müşteri doldurulmuş hâlini onaylar. (PDF&apos;in boş hâlini yükle.)
          </span>
        </label>
      )}

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input name="send_now" type="checkbox" defaultChecked className="h-4 w-4" />
        E-posta girildiyse linki müşteriye e-postayla hemen gönder
      </label>
      <p className="text-xs text-muted-foreground -mt-2">
        E-postayı boş bırakırsan linki kopyalayıp WhatsApp vb. ile gönderirsin; müşteri onay sırasında kendi
        e-postasını yazar, kod ve sözleşme PDF&apos;i o adrese gider. E-posta girersen yalnız o adresle onay verilebilir.
      </p>

      <button
        type="submit"
        disabled={isPending}
        className="bg-foreground text-background px-6 py-2.5 rounded-full text-sm font-medium hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Yükleniyor…" : "Sözleşmeyi Oluştur"}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <div className="rounded-xl bg-green-50 border border-green-200 p-4 space-y-2 text-sm">
          <p className="text-green-800 font-medium">
            Sözleşme oluşturuldu.{" "}
            {result.sendNow
              ? result.emailed
                ? "Link müşteriye e-postayla gönderildi."
                : "Ancak e-posta gönderilemedi — linki aşağıdan kopyalayıp WhatsApp/e-posta ile iletebilirsin."
              : "Linki kopyalayıp müşteriye iletebilirsin."}
          </p>
          {result.warning && <p className="text-amber-700">⚠ {result.warning}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <code className="text-xs bg-white border border-border rounded-lg px-3 py-1.5 break-all">{result.url}</code>
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(result.url); setCopied(true); }}
              className="text-xs px-3 py-1.5 rounded-full border border-border bg-white hover:bg-secondary"
            >
              {copied ? "Kopyalandı ✓" : "Kopyala"}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
