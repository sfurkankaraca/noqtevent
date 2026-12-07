"use client";

import { useState, useTransition } from "react";
import { approveContract, sendContractOtp } from "./actions";

type Props = {
  slug: string;
  title: string;
  defaultName: string;
  defaultCompany?: string;
  lockedEmail?: string | null; // bilgi formundaki (sözleşmeye yazılan) e-posta — değiştirilemez
  status: "draft" | "sent" | "approved" | "cancelled";
  expired: boolean;
  approval: { name: string; company: string | null; email: string; at: string; hash: string } | null;
};

export default function ContractApproval({
  slug, title, defaultName, defaultCompany = "", lockedEmail = null, status, expired, approval,
}: Props) {
  const [name, setName] = useState(defaultName);
  const [company, setCompany] = useState(defaultCompany);
  const [email, setEmail] = useState(lockedEmail ?? "");
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (status === "approved" && approval) {
    const when = new Date(approval.at).toLocaleString("tr-TR", {
      timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
    return (
      <section className="bg-white rounded-2xl border border-green-200 p-6 space-y-3">
        <p className="text-sm font-semibold text-green-700">✓ Sözleşme onaylandı</p>
        <p className="text-sm text-muted-foreground">
          {approval.name}{approval.company ? ` (${approval.company})` : ""} tarafından {when} tarihinde,{" "}
          {approval.email} adresine gönderilen kod doğrulanarak elektronik olarak onaylandı. Onaylanan PDF
          e-posta adresinize gönderildi.
        </p>
        <p className="text-xs text-muted-foreground break-all">
          Belge özeti (SHA-256): <span className="font-mono">{approval.hash}</span>
        </p>
      </section>
    );
  }

  if (done) {
    return (
      <section className="bg-white rounded-2xl border border-green-200 p-6 space-y-2">
        <p className="text-sm font-semibold text-green-700">✓ Onayınız alındı</p>
        <p className="text-sm text-muted-foreground">
          Teşekkürler. Onayladığınız sözleşmenin bir kopyası ve onay kaydı e-posta adresinize gönderildi.
        </p>
      </section>
    );
  }

  if (expired) {
    return (
      <section className="bg-white rounded-2xl border border-border p-6">
        <p className="text-sm text-muted-foreground">
          Bu onay bağlantısının süresi doldu. Güncel bağlantı için lütfen bizimle iletişime geçin.
        </p>
      </section>
    );
  }

  const handleSendOtp = async () => {
    setError(null);
    if (!name.trim() || name.trim().length < 3) { setError("Ad soyad girin."); return; }
    if (!email.trim()) { setError("E-posta adresinizi girin."); return; }
    if (!consent) { setError("Sözleşmeyi okuduğunuzu ve kabul ettiğinizi işaretleyin."); return; }
    setSendingOtp(true);
    try {
      await sendContractOtp(slug, email.trim());
      setOtpSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kod gönderilemedi.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleApprove = () => {
    setError(null);
    if (!/^\d{6}$/.test(otp.trim())) { setError("E-postanıza gelen 6 haneli kodu girin."); return; }
    startTransition(async () => {
      try {
        await approveContract({ slug, name: name.trim(), company: company.trim(), email: email.trim(), otp: otp.trim(), consent });
        setDone(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Onay kaydedilemedi.");
      }
    });
  };

  const inputCls =
    "w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20 disabled:opacity-60";

  return (
    <section className="bg-white rounded-2xl border border-border p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{lockedEmail ? "2. Elektronik onay" : "Elektronik onay"}</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Onay, yazacağınız e-posta adresine gönderilen tek kullanımlık kodla doğrulanır; sözleşmenin PDF kopyası da aynı adrese gönderilir.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Ad Soyad (onaylayan yetkili) *</span>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} disabled={otpSent} autoComplete="name" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Şirket unvanı / sıfatı (varsa)</span>
          <input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} disabled={otpSent} autoComplete="organization" />
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="text-xs text-muted-foreground">E-posta adresiniz * (onay kodu ve sözleşme PDF&apos;i bu adrese gönderilir)</span>
          <input
            className={inputCls}
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (otpSent) { setOtpSent(false); setOtp(""); } }}
            autoComplete="email"
            readOnly={Boolean(lockedEmail)}
          />
          {lockedEmail && (
            <span className="block text-xs text-muted-foreground">
              Sözleşmeye yazılan e-posta. Değiştirmek için yukarıdan &quot;Bilgileri düzelt&quot;i kullanın.
            </span>
          )}
        </label>
      </div>

      <label className="flex items-start gap-3 text-sm text-foreground">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          disabled={otpSent}
        />
        <span>
          <strong>{title}</strong> sözleşmesinin (PDF) tamamını okudum; tüm maddeleriyle kabul ediyor ve onaylıyorum.
          Bu onayın e-posta doğrulamasıyla elektronik ortamda verildiğini ve onay kaydının (ad, e-posta, tarih,
          IP adresi, belge özeti) taraflar arasında delil olarak saklanacağını kabul ediyorum.
        </span>
      </label>

      {!otpSent ? (
        <button
          type="button"
          onClick={handleSendOtp}
          disabled={sendingOtp}
          className="w-full sm:w-auto bg-foreground text-background px-6 py-3 rounded-full text-sm font-medium hover:opacity-90 disabled:opacity-50"
        >
          {sendingOtp ? "Kod gönderiliyor…" : "E-postama Onay Kodu Gönder"}
        </button>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            <strong>{email.trim()}</strong> adresine 6 haneli bir kod gönderildi
            ve sözleşmenin PDF kopyası gönderildi (gelen kutunuzu ve spam klasörünü kontrol edin). Kod 10
            dakika geçerlidir.
          </p>
          <input
            className={`${inputCls} max-w-[12rem] tracking-[0.4em] text-center font-semibold`}
            inputMode="numeric"
            placeholder="______"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            autoComplete="one-time-code"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleApprove}
              disabled={isPending}
              className="bg-foreground text-background px-6 py-3 rounded-full text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {isPending ? "Onaylanıyor…" : "Kodu Doğrula ve Sözleşmeyi Onayla"}
            </button>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={sendingOtp}
              className="text-sm underline text-muted-foreground disabled:opacity-50"
            >
              {sendingOtp ? "Gönderiliyor…" : "Kodu tekrar gönder"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
