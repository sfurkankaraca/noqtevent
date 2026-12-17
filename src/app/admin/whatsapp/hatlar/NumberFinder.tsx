"use client";

import { useState, useTransition } from "react";
import { discoverNumbers } from "../actions";
import { input, btnGhost } from "../_ui";

type Num = { id: string; display_phone_number: string; verified_name: string; quality_rating?: string; platform_type?: string; status?: string };

// WABA ID girilince Meta'daki numaraları ve phone_number_id'lerini listeler
export default function NumberFinder() {
  const [waba, setWaba] = useState("");
  const [tokenEnv, setTokenEnv] = useState("WA_ACCESS_TOKEN");
  const [nums, setNums] = useState<Num[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input value={waba} onChange={(e) => setWaba(e.target.value.trim())} placeholder="WABA ID" className={input} />
        <input value={tokenEnv} onChange={(e) => setTokenEnv(e.target.value.trim())} placeholder="WA_ACCESS_TOKEN" className={input} />
        <button
          className={btnGhost}
          disabled={pending || !waba}
          onClick={() => start(async () => {
            setError(null);
            try { setNums(await discoverNumbers(waba, tokenEnv)); } catch (e) { setError(e instanceof Error ? e.message : "Hata"); }
          })}
        >
          {pending ? "…" : "Numaraları getir"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {nums && (
        <ul className="text-sm space-y-1">
          {!nums.length && <li className="text-muted-foreground">Bu hesapta numara yok.</li>}
          {nums.map((n) => (
            <li key={n.id} className="rounded-lg bg-secondary px-3 py-2">
              <b>{n.verified_name}</b> {n.display_phone_number} — phone_number_id: <code>{n.id}</code>
              <span className="text-xs text-muted-foreground"> · {[n.platform_type, n.status, n.quality_rating].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
