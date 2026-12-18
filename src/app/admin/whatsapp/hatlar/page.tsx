import { createServiceClient } from "@/lib/supabase";
import { saveLine } from "../actions";
import { WaHeader, card, input, btnPrimary } from "../_ui";
import NumberFinder from "./NumberFinder";

export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function LineForm({ line }: { line?: Record<string, any> }) {
  return (
    <form action={saveLine} className="space-y-3">
      {line && <input type="hidden" name="id" value={line.id} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs space-y-1">Marka adı
          <input name="brand" defaultValue={line?.brand} placeholder="noqt event" className={input} required />
        </label>
        <label className="text-xs space-y-1">Görünen numara
          <input name="display_phone" defaultValue={line?.display_phone ?? ""} placeholder="+90 850 ..." className={input} />
        </label>
        <label className="text-xs space-y-1">Phone number ID
          <input name="phone_number_id" defaultValue={line?.phone_number_id} className={input} required />
        </label>
        <label className="text-xs space-y-1">WABA ID
          <input name="waba_id" defaultValue={line?.waba_id} className={input} required />
        </label>
        <label className="text-xs space-y-1">Erişim anahtarı değişkeni (Vercel env adı)
          <input name="access_token_env" defaultValue={line?.access_token_env ?? "WA_ACCESS_TOKEN"} className={input} />
        </label>
        <label className="text-xs space-y-1">Kullanım şekli
          <select name="mode" defaultValue={line?.mode ?? "coexistence"} className={input}>
            <option value="coexistence">Uygulama + API birlikte (telefonlarda da açık)</option>
            <option value="cloud_only">Sadece API (yalnız panelden)</option>
          </select>
        </label>
      </div>
      <label className="text-xs space-y-1 block">Marka bilgileri ve ton (ajan bunları kullanır)
        <textarea
          name="persona"
          defaultValue={line?.persona ?? ""}
          rows={8}
          className={input}
          placeholder={"Ne satıyoruz, fiyat aralıkları, adres, çalışma saatleri, ödeme/iptal kuralları, linkler.\nTon: samimi, 'sen' diliyle, emojiyi az kullan.\nAsla söz verme: kesin tarih, indirim…"}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="auto_draft" defaultChecked={line?.auto_draft ?? true} /> Gelen mesaja otomatik taslak hazırla</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={line?.active ?? true} /> Aktif</label>
        <button className={btnPrimary}>{line ? "Kaydet" : "Hattı ekle"}</button>
      </div>
    </form>
  );
}

export default async function LinesPage() {
  const supabase = createServiceClient();
  const { data: lines } = await supabase.from("wa_lines").select("*").order("brand");
  const webhookUrl = `${process.env.NEXT_PUBLIC_URL ?? "https://<alan-adı>"}/api/whatsapp/webhook`;

  return (
    <div className="space-y-6">
      <WaHeader active="/admin/whatsapp/hatlar" title="WhatsApp hatları" subtitle="Her marka kendi numarasıyla ayrı bir hat. Hepsi tek webhook'a bağlanır." />

      <div className={`${card} text-sm space-y-1`}>
        <p><b>Webhook URL:</b> <code className="break-all">{webhookUrl}</code></p>
        <p className="text-muted-foreground text-xs">
          Meta App Dashboard → WhatsApp → Configuration&apos;da bu adresi ve WA_VERIFY_TOKEN değerini gir; messages,
          smb_message_echoes ve message_template_status_update alanlarına abone ol. Ayrıntı: docs/whatsapp-ajani.md
        </p>
      </div>

      {lines?.map((l) => (
        <details key={l.id} className={card}>
          <summary className="cursor-pointer flex items-center justify-between gap-2">
            <span className="font-medium">{l.brand} <span className="text-xs text-muted-foreground">{l.display_phone}</span></span>
            <span className="text-xs text-muted-foreground">
              {l.mode === "coexistence" ? "Uygulama + API" : "Sadece API"} · {l.active ? "aktif" : "kapalı"}
            </span>
          </summary>
          <div className="mt-4"><LineForm line={l} /></div>
        </details>
      ))}

      <div className={`${card} space-y-4`}>
        <h2 className="font-medium">Yeni hat ekle</h2>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Phone number ID&apos;yi bulmak için WABA ID&apos;yi gir:</p>
          <NumberFinder />
        </div>
        <LineForm />
      </div>
    </div>
  );
}
