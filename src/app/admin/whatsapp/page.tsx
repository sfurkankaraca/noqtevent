import Link from "next/link";
import { createServiceClient } from "@/lib/supabase";
import { formatWaId, isWindowOpen } from "@/lib/whatsapp/core";
import { approveAndSend, rejectDraft, startConversation } from "./actions";
import { WaHeader, LinePicker, NoLines, card, input, btnPrimary, btnGhost, btnDanger } from "./_ui";

export const dynamic = "force-dynamic";

export default async function WhatsappInboxPage({ searchParams }: { searchParams: Promise<{ hat?: string }> }) {
  const { hat } = await searchParams;
  const supabase = createServiceClient();
  const { data: lines, error } = await supabase.from("wa_lines").select("id, brand, display_phone").order("brand");

  if (error) {
    return (
      <div className="space-y-6">
        <WaHeader active="/admin/whatsapp" title="WhatsApp" />
        <div className="bg-amber-50 border border-amber-200 text-amber-700 rounded-xl px-4 py-3 text-sm">
          {error.message} — supabase/migrations/20261218000000_create_whatsapp_agent.sql çalıştırıldı mı?
        </div>
      </div>
    );
  }
  if (!lines?.length) {
    return (
      <div className="space-y-6">
        <WaHeader active="/admin/whatsapp" title="WhatsApp" />
        <NoLines />
      </div>
    );
  }

  const lineIds = hat ? [hat] : lines.map((l) => l.id);
  const brandOf = new Map(lines.map((l) => [l.id, l.brand]));

  const { data: contacts } = await supabase.from("wa_contacts").select("*")
    .in("line_id", lineIds).order("last_message_at", { ascending: false, nullsFirst: false }).limit(60);
  const contactIds = (contacts ?? []).map((c) => c.id);

  const [{ data: drafts }, { data: lastMsgs }] = await Promise.all([
    contactIds.length
      ? supabase.from("wa_drafts").select("*").in("contact_id", contactIds).eq("status", "pending").order("created_at")
      : Promise.resolve({ data: [] as Record<string, string>[] }),
    contactIds.length
      ? supabase.from("wa_messages").select("contact_id, body, direction, sent_at").in("contact_id", contactIds)
          .order("sent_at", { ascending: false }).limit(400)
      : Promise.resolve({ data: [] as Record<string, string>[] }),
  ]);

  const lastByContact = new Map<string, { body: string; direction: string }>();
  const lastInByContact = new Map<string, string>();
  for (const m of (lastMsgs ?? []) as { contact_id: string; body: string; direction: string }[]) {
    if (!lastByContact.has(m.contact_id)) lastByContact.set(m.contact_id, m);
    if (m.direction === "in" && !lastInByContact.has(m.contact_id)) lastInByContact.set(m.contact_id, m.body);
  }
  const contactById = new Map((contacts ?? []).map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <WaHeader
        active="/admin/whatsapp"
        title="WhatsApp"
        subtitle="Gelen mesajlara ajan yanıt taslağı hazırlar. Sen onaylamadan hiçbir mesaj gönderilmez."
      />
      <LinePicker lines={lines} current={hat ?? null} basePath="/admin/whatsapp" />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Onay bekleyen yanıtlar ({drafts?.length ?? 0})
        </h2>
        {!drafts?.length && <p className="text-sm text-muted-foreground">Bekleyen taslak yok.</p>}
        {drafts?.map((d) => {
          const c = contactById.get(d.contact_id);
          if (!c) return null;
          const open = isWindowOpen(c.last_inbound_at);
          return (
            <div key={d.id} className={`${card} space-y-3`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link href={`/admin/whatsapp/${c.id}`} className="font-medium hover:underline">
                    {c.name ?? formatWaId(c.wa_id)}
                  </Link>
                  <p className="text-xs text-muted-foreground">{brandOf.get(c.line_id)} · {formatWaId(c.wa_id)}</p>
                </div>
                {!open && <span className="text-xs rounded-full bg-amber-50 text-amber-700 px-2 py-0.5">24 saat geçti — şablon gerekli</span>}
              </div>
              <p className="text-sm bg-secondary rounded-xl px-3 py-2 whitespace-pre-wrap">{lastInByContact.get(c.id)}</p>
              <form action={approveAndSend} className="space-y-2">
                <input type="hidden" name="contactId" value={c.id} />
                <input type="hidden" name="draftId" value={d.id} />
                <textarea name="body" defaultValue={d.body} rows={Math.min(10, 2 + d.body.split("\n").length)} className={input} />
                {d.note && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Ajanın notu: {d.note}</p>}
                <div className="flex flex-wrap gap-2">
                  <button className={btnPrimary} disabled={!open}>Onayla ve gönder</button>
                  <Link href={`/admin/whatsapp/${c.id}`} className={btnGhost}>Konuşmayı aç</Link>
                  <button formAction={rejectDraft} className={btnDanger}>Gönderme</button>
                </div>
              </form>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Konuşmalar</h2>
        <div className={`${card} p-0 divide-y divide-border`}>
          {!contacts?.length && <p className="p-5 text-sm text-muted-foreground">Henüz mesaj gelmedi.</p>}
          {contacts?.map((c) => {
            const last = lastByContact.get(c.id);
            return (
              <Link key={c.id} href={`/admin/whatsapp/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-secondary/50">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">
                    {c.name ?? formatWaId(c.wa_id)}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">{brandOf.get(c.line_id)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {last ? `${last.direction === "out" ? "Sen: " : ""}${last.body ?? ""}` : "—"}
                  </p>
                </div>
                {c.unread > 0 && (
                  <span className="rounded-full bg-[#25D366] text-white text-xs px-2 py-0.5">{c.unread}</span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className="text-sm font-semibold">Yeni konuşma başlat</h2>
        <p className="text-xs text-muted-foreground">
          Müşteri son 24 saatte yazmadıysa ilk mesaj onaylı bir şablonla gider; kişiyi açınca şablon seçebilirsin.
        </p>
        <form action={startConversation} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <select name="lineId" className={input} defaultValue={hat ?? lines[0].id}>
            {lines.map((l) => <option key={l.id} value={l.id}>{l.brand}</option>)}
          </select>
          <input name="waId" placeholder="905321234567" className={input} required />
          <input name="name" placeholder="İsim (isteğe bağlı)" className={input} />
          <button className={btnGhost}>Aç</button>
        </form>
      </section>
    </div>
  );
}
