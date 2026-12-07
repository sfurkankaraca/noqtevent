"use client";

import { useState, useTransition } from "react";
import { cancelCustomContract, sendCustomContractEmail } from "./actions";

type Props = { id: string; url: string; pdfUrl: string; status: string; hasEmail: boolean };

export default function ContractRowActions({ id, url, pdfUrl, status, hasEmail }: Props) {
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const open = status === "draft" || status === "sent";

  const run = (fn: () => Promise<void>, ok: string) => {
    setMsg(null);
    startTransition(async () => {
      try { await fn(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : "Hata"); }
    });
  };

  const btn = "text-xs px-3 py-1.5 rounded-full border border-border bg-white hover:bg-secondary disabled:opacity-50";

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button type="button" className={btn} onClick={() => { navigator.clipboard.writeText(url); setMsg("Link kopyalandı"); }}>
        Linki kopyala
      </button>
      <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className={btn}>PDF</a>
      {open && (
        <>
          {hasEmail && (
            <button
              type="button"
              className={btn}
              disabled={isPending}
              onClick={() => run(() => sendCustomContractEmail(id), "E-posta gönderildi")}
            >
              {status === "sent" ? "Tekrar gönder" : "E-postayla gönder"}
            </button>
          )}
          <button
            type="button"
            className={`${btn} text-red-600`}
            disabled={isPending}
            onClick={() => {
              if (confirm("Sözleşme iptal edilsin mi? Link çalışmaz hâle gelir.")) {
                run(() => cancelCustomContract(id), "İptal edildi");
              }
            }}
          >
            İptal
          </button>
        </>
      )}
      {msg && <span className="w-full text-right text-xs text-muted-foreground">{msg}</span>}
    </div>
  );
}
