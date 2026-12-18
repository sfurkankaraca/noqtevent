"use client";

import { useState, useTransition } from "react";
import { approveAndSend, rejectDraft, regenerateDraft } from "../actions";
import { input, btnPrimary, btnGhost, btnDanger } from "../_ui";

export default function DraftEditor({
  contactId, draft, quickReplies, windowOpen,
}: {
  contactId: string;
  draft: { id: string; body: string; note: string | null } | null;
  quickReplies: { shortcut: string; body: string }[];
  windowOpen: boolean;
}) {
  const [body, setBody] = useState(draft?.body ?? "");
  const [hint, setHint] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: (f: FormData) => Promise<void | { error?: string }>, extra: Record<string, string> = {}) => {
    setError(null);
    const f = new FormData();
    f.set("contactId", contactId);
    if (draft) f.set("draftId", draft.id);
    f.set("body", body);
    for (const [k, v] of Object.entries(extra)) f.set(k, v);
    start(async () => {
      try {
        const res = await fn(f);
        if (res && res.error) { setError(res.error); return; }
        if (fn === approveAndSend) setBody("");
        if (fn === regenerateDraft) setHint("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Bir hata oluştu.");
      }
    });
  };

  return (
    <div className="space-y-3">
      {draft && <p className="text-xs font-medium text-[#128C7E]">Ajanın hazırladığı yanıt — düzenleyip onayla</p>}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={Math.min(12, 3 + body.split("\n").length)}
        placeholder={windowOpen ? "Yanıt yaz veya hazır mesaj seç…" : "24 saat penceresi kapalı — aşağıdan şablon gönder"}
        className={input}
        disabled={!windowOpen}
      />
      {draft?.note && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Ajanın notu: {draft.note}</p>}

      {quickReplies.length > 0 && windowOpen && (
        <div className="flex flex-wrap gap-1.5">
          {quickReplies.map((q) => (
            <button
              key={q.shortcut}
              type="button"
              title={q.body}
              onClick={() => setBody((b) => (b.trim() ? `${b.trimEnd()}\n\n${q.body}` : q.body))}
              className="rounded-full border border-border bg-white px-2.5 py-1 text-xs hover:bg-secondary"
            >
              /{q.shortcut}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} disabled={pending || !body.trim() || !windowOpen} onClick={() => run(approveAndSend)}>
          {pending ? "…" : draft ? "Onayla ve gönder" : "Gönder"}
        </button>
        {draft && (
          <button className={btnDanger} disabled={pending} onClick={() => run(rejectDraft)}>Taslağı at</button>
        )}
      </div>

      <div className="flex gap-2">
        <input
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          placeholder="Ajana yönlendirme: ör. 'fiyatı ver, cumartesi dolu de'"
          className={input}
        />
        <button className={btnGhost} disabled={pending} onClick={() => run(regenerateDraft, { hint })}>
          Yeniden yaz
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
