import { NextRequest, NextResponse, after } from "next/server";
import { parseWebhook, verifyMetaSignature } from "@/lib/whatsapp/core";
import { draftPending, recordWebhookEvents } from "@/lib/whatsapp/agent";

// Meta WhatsApp Cloud API webhook'u. Tüm markaların hatları aynı uca bağlanır;
// mesaj hangi hatta geldiyse metadata.phone_number_id ile wa_lines'tan bulunur.
// Kurulum: docs/whatsapp-ajani.md

export const maxDuration = 60;

// Abonelik doğrulaması: Meta, App Dashboard'da girilen Verify Token ile GET atar.
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const expected = process.env.WA_VERIFY_TOKEN;
  if (expected && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === expected) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Doğrulama başarısız." }, { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  const secret = process.env.WA_APP_SECRET;
  if (!secret) {
    console.error("[whatsapp/webhook] WA_APP_SECRET tanımsız — istek reddedildi (fail-closed).");
    return NextResponse.json({ error: "Yapılandırılmamış." }, { status: 503 });
  }
  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"), secret)) {
    return NextResponse.json({ error: "İmza geçersiz." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON." }, { status: 400 });
  }

  const events = parseWebhook(payload);
  try {
    const pending = await recordWebhookEvents(events);
    // AI taslağı yanıttan sonra: Meta hızlı 200 bekler, yoksa aynı olayı tekrar yollar.
    if (pending.length) after(() => draftPending(pending));
  } catch (e) {
    console.error("[whatsapp/webhook] kayıt hatası", e);
    // 500 → Meta olayı daha sonra yeniden dener; wa_message_id tekilliği çift kaydı önler.
    return NextResponse.json({ error: "Kaydedilemedi." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
