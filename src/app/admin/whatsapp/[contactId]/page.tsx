import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase";
import { formatWaId, isWindowOpen, templateVariableCount } from "@/lib/whatsapp/core";
import { markContactRead } from "@/lib/whatsapp/agent";
import { sendTemplateToContact } from "../actions";
import { card, input, btnGhost } from "../_ui";
import DraftEditor from "./DraftEditor";

export const dynamic = "force-dynamic";

const SOURCE_LABEL: Record<string, string> = { agent: "Panel", phone: "Telefon" };
const STATUS_ICON: Record<string, string> = { sent: "✓", delivered: "✓✓", read: "✓✓ okundu", failed: "✕ gitmedi" };

export default async function ConversationPage({ params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  const supabase = createServiceClient();
  const { data: contact } = await supabase.from("wa_contacts").select("*, wa_lines(*)").eq("id", contactId).maybeSingle();
  if (!contact) notFound();

  await markContactRead(contactId).catch(() => {});

  const [{ data: messages }, { data: drafts }, { data: quick }, { data: templates }] = await Promise.all([
    supabase.from("wa_messages").select("*").eq("contact_id", contactId).order("sent_at", { ascending: false }).limit(100),
    supabase.from("wa_drafts").select("id, body, note").eq("contact_id", contactId).eq("status", "pending")
      .order("created_at", { ascending: false }).limit(1),
    supabase.from("wa_quick_replies").select("shortcut, body").eq("line_id", contact.line_id).order("shortcut"),
    supabase.from("wa_templates").select("*").eq("line_id", contact.line_id).eq("meta_status", "APPROVED").order("name"),
  ]);
  const windowOpen = isWindowOpen(contact.last_inbound_at);
  const draft = drafts?.[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link href="/admin/whatsapp" className="text-xs text-muted-foreground hover:underline">← Gelen kutusu</Link>
          <h1 className="text-xl font-semibold">{contact.name ?? formatWaId(contact.wa_id)}</h1>
          <p className="text-xs text-muted-foreground">
            {contact.wa_lines.brand} hattı · {formatWaId(contact.wa_id)} ·{" "}
            <a href={`https://wa.me/${contact.wa_id}`} className="underline" target="_blank" rel="noreferrer">WhatsApp&apos;ta aç</a>
          </p>
        </div>
        <span className={`text-xs rounded-full px-2 py-0.5 ${windowOpen ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          {windowOpen ? "Yanıt penceresi açık" : "24 saat geçti — şablon gerekli"}
        </span>
      </div>

      <div className={`${card} space-y-2 max-h-[55vh] overflow-y-auto flex flex-col-reverse`}>
        {!messages?.length && <p className="text-sm text-muted-foreground">Mesaj yok.</p>}
        {messages?.map((m) => (
          <div key={m.id} className={`flex ${m.direction === "out" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
              m.direction === "out" ? "bg-[#d9fdd3]" : "bg-secondary"
            }`}>
              {m.template_name && <p className="text-[10px] uppercase tracking-wide text-muted-foreground">şablon: {m.template_name}</p>}
              {m.body}
              <p className="mt-1 text-[10px] text-muted-foreground text-right">
                {new Date(m.sent_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                {m.direction === "out" && ` · ${SOURCE_LABEL[m.source] ?? ""} ${STATUS_ICON[m.status] ?? ""}`}
              </p>
              {m.error && <p className="text-[11px] text-red-600">{m.error}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className={card}>
        <DraftEditor
          key={draft?.id ?? "none"}
          contactId={contactId}
          draft={draft}
          quickReplies={quick ?? []}
          windowOpen={windowOpen}
        />
      </div>

      <details className={card} open={!windowOpen}>
        <summary className="cursor-pointer text-sm font-medium">Şablon gönder {templates?.length ? `(${templates.length} onaylı)` : ""}</summary>
        <div className="mt-3 space-y-4">
          {!templates?.length && (
            <p className="text-sm text-muted-foreground">
              Onaylı şablon yok. <Link href="/admin/whatsapp/sablonlar" className="underline">Şablonlar</Link> sekmesinden oluşturup Meta&apos;ya gönder.
            </p>
          )}
          {templates?.map((t) => {
            const n = templateVariableCount(t.body);
            return (
              <form key={t.id} action={sendTemplateToContact} className="space-y-2 border-t border-border pt-3 first:border-0 first:pt-0">
                <input type="hidden" name="contactId" value={contactId} />
                <input type="hidden" name="templateId" value={t.id} />
                <p className="text-xs font-medium">{t.name} <span className="text-muted-foreground">({t.category})</span></p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{t.body}</p>
                {Array.from({ length: n }, (_, i) => (
                  <input key={i} name={`p${i + 1}`} placeholder={`{{${i + 1}}} — ör. ${t.examples?.[i] ?? ""}`} className={input} required />
                ))}
                <button className={btnGhost}>Şablonu gönder</button>
              </form>
            );
          })}
        </div>
      </details>
    </div>
  );
}
