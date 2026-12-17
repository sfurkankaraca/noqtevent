import { createServiceClient } from "@/lib/supabase";
import { deleteTemplateDraft, saveTemplate, submitTemplate, syncTemplates } from "../actions";
import { WaHeader, LinePicker, NoLines, STATUS_LABEL, card, input, btnPrimary, btnGhost, btnDanger } from "../_ui";

export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TemplateForm({ lineId, t }: { lineId: string; t?: Record<string, any> }) {
  const editable = !t || ["DRAFT", "REJECTED"].includes(t.meta_status);
  return (
    <form action={saveTemplate} className="space-y-2">
      {t && <input type="hidden" name="id" value={t.id} />}
      <input type="hidden" name="lineId" value={lineId} />
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <input name="name" defaultValue={t?.name} placeholder="etkinlik_hatirlatma" className={input} readOnly={!editable} required />
        <select name="category" defaultValue={t?.category ?? "UTILITY"} className={input} disabled={!editable}>
          <option value="UTILITY">Hizmet (UTILITY)</option>
          <option value="MARKETING">Pazarlama (MARKETING)</option>
        </select>
        <input name="language" defaultValue={t?.language ?? "tr"} className={input} readOnly={!editable} />
      </div>
      <textarea
        name="body"
        defaultValue={t?.body}
        rows={4}
        className={input}
        readOnly={!editable}
        placeholder={"Merhaba {{1}}, {{2}} tarihli etkinliğin için hatırlatma: ..."}
        required
      />
      <input
        name="examples"
        defaultValue={(t?.examples ?? []).join(" | ")}
        placeholder="Değişken örnekleri, | ile ayır: Ayşe | 21 Aralık"
        className={input}
        readOnly={!editable}
      />
      {editable && (
        <div className="flex flex-wrap gap-2">
          <button className={btnGhost}>{t ? "Kaydet" : "Taslak olarak ekle"}</button>
          {t && <button formAction={submitTemplate} className={btnPrimary}>Meta&apos;ya gönder</button>}
          {t && <button formAction={deleteTemplateDraft} className={btnDanger}>Sil</button>}
        </div>
      )}
    </form>
  );
}

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ hat?: string }> }) {
  const { hat } = await searchParams;
  const supabase = createServiceClient();
  const { data: lines } = await supabase.from("wa_lines").select("id, brand").order("brand");
  if (!lines?.length) {
    return <div className="space-y-6"><WaHeader active="/admin/whatsapp/sablonlar" title="Mesaj şablonları" /><NoLines /></div>;
  }
  const lineId = hat && lines.some((l) => l.id === hat) ? hat : lines[0].id;
  const { data: templates } = await supabase.from("wa_templates").select("*").eq("line_id", lineId).order("created_at");

  return (
    <div className="space-y-6">
      <WaHeader
        active="/admin/whatsapp/sablonlar"
        title="Mesaj şablonları"
        subtitle="Müşteri son 24 saatte yazmadıysa yalnız Meta onaylı şablon gönderilebilir. Buradan oluşturup WhatsApp Business hesabına kaydet."
      />
      <LinePicker lines={lines} current={lineId} basePath="/admin/whatsapp/sablonlar" />

      <form action={syncTemplates} className="flex justify-end">
        <input type="hidden" name="lineId" value={lineId} />
        <button className={btnGhost}>Meta&apos;dan durumları güncelle</button>
      </form>

      {templates?.map((t) => {
        const s = STATUS_LABEL[t.meta_status] ?? { label: t.meta_status, cls: "bg-secondary" };
        return (
          <div key={t.id} className={`${card} space-y-2`}>
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-sm">{t.name}</p>
              <span className={`text-xs rounded-full px-2 py-0.5 ${s.cls}`}>{s.label}</span>
            </div>
            {t.meta_reason && <p className="text-xs text-red-600">Meta&apos;nın gerekçesi: {t.meta_reason}</p>}
            <TemplateForm lineId={lineId} t={t} />
          </div>
        );
      })}

      <div className={`${card} space-y-2`}>
        <h2 className="font-medium text-sm">Yeni şablon</h2>
        <TemplateForm lineId={lineId} />
        <p className="text-xs text-muted-foreground">
          Kurallar: ad küçük harf/rakam/alt çizgi; metin değişkenle başlayamaz veya bitemez; değişkenler {"{{1}}"}, {"{{2}}"} sırayla.
          Pazarlama şablonları ücretli ve daha sıkı incelenir; randevu/ödeme/hatırlatma için Hizmet seç.
        </p>
      </div>
    </div>
  );
}
