import { createServiceClient } from "@/lib/supabase";
import { deleteQuickReply, generateStarterSet, saveQuickReply } from "../actions";
import { WaHeader, LinePicker, NoLines, card, input, btnPrimary, btnGhost, btnDanger } from "../_ui";

export const dynamic = "force-dynamic";

export default async function QuickRepliesPage({ searchParams }: { searchParams: Promise<{ hat?: string }> }) {
  const { hat } = await searchParams;
  const supabase = createServiceClient();
  const { data: lines } = await supabase.from("wa_lines").select("id, brand").order("brand");
  if (!lines?.length) {
    return <div className="space-y-6"><WaHeader active="/admin/whatsapp/hazir-mesajlar" title="Hazır mesajlar" /><NoLines /></div>;
  }
  const lineId = hat && lines.some((l) => l.id === hat) ? hat : lines[0].id;
  const brand = lines.find((l) => l.id === lineId)!.brand;
  const { data: quick } = await supabase.from("wa_quick_replies").select("*").eq("line_id", lineId).order("shortcut");

  return (
    <div className="space-y-6">
      <WaHeader
        active="/admin/whatsapp/hazir-mesajlar"
        title="Hazır mesajlar"
        subtitle="Ajan yanıt yazarken bunları bilgi kaynağı olarak kullanır; panelde /kısayol ile tek tıkla eklenir."
      />
      <LinePicker lines={lines} current={lineId} basePath="/admin/whatsapp/hazir-mesajlar" />

      <form action={generateStarterSet} className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <input type="hidden" name="lineId" value={lineId} />
        <p className="text-sm">
          <b>{brand}</b> için marka bilgilerinden ve gelen mesajlardan hazır mesaj + şablon seti oluştur.
          <span className="block text-xs text-muted-foreground">Var olanlara dokunmaz; yenileri eklenir, sen düzenlersin.</span>
        </p>
        <button className={btnPrimary}>AI ile oluştur</button>
      </form>

      <div className="space-y-3">
        {quick?.map((q) => (
          <form key={q.id} action={saveQuickReply} className={`${card} space-y-2`}>
            <input type="hidden" name="id" value={q.id} />
            <input type="hidden" name="lineId" value={lineId} />
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">/</span>
              <input name="shortcut" defaultValue={q.shortcut} className={`${input} max-w-48`} />
            </div>
            <textarea name="body" defaultValue={q.body} rows={Math.min(8, 2 + q.body.split("\n").length)} className={input} />
            <div className="flex gap-2">
              <button className={btnGhost}>Kaydet</button>
              <button formAction={deleteQuickReply} className={btnDanger}>Sil</button>
            </div>
          </form>
        ))}
      </div>

      <form action={saveQuickReply} className={`${card} space-y-2`}>
        <h2 className="font-medium text-sm">Yeni hazır mesaj</h2>
        <input type="hidden" name="lineId" value={lineId} />
        <input name="shortcut" placeholder="kısayol, ör. fiyat" className={`${input} max-w-48`} required />
        <textarea name="body" rows={4} placeholder="Mesaj metni" className={input} required />
        <button className={btnPrimary}>Ekle</button>
      </form>

      <p className="text-xs text-muted-foreground">
        Not: WhatsApp Business uygulamasındaki &quot;Hızlı yanıtlar&quot; Meta&apos;nın API&apos;siyle doldurulamıyor. Telefonda da
        kullanmak istersen buradaki metinleri uygulamada Ayarlar → İşletme araçları → Hızlı yanıtlar&apos;a kopyala.
        Müşteriye 24 saat sonra yazmak için gereken resmi şablonlar ise Şablonlar sekmesinden doğrudan Meta&apos;ya kaydedilir.
      </p>
    </div>
  );
}
