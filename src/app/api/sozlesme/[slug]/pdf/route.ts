import { NextRequest, NextResponse } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { contractFileName, downloadContractPdf, getContractBySlug } from "@/lib/customContracts";

export const maxDuration = 30;

// Müşterinin onay sayfasında okuyup indireceği sözleşme PDF'i.
// Tahmin edilemeyen slug ile erişilir; iptal edilen sözleşme servis edilmez.
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = getClientIp(req);
  if (!rateLimit(ip, "sozlesme-pdf", { max: 30, windowMs: 60_000 }).ok) {
    return NextResponse.json({ error: "Çok fazla istek. Lütfen bekleyin." }, { status: 429 });
  }

  const { slug } = await params;
  const contract = await getContractBySlug(slug);
  if (!contract || contract.status === "cancelled") {
    return NextResponse.json({ error: "Sözleşme bulunamadı." }, { status: 404 });
  }

  const pdf = await downloadContractPdf(contract.file_path);
  if (!pdf) return NextResponse.json({ error: "Sözleşme dosyasına ulaşılamadı." }, { status: 500 });

  const download = req.nextUrl.searchParams.get("indir") === "1";
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${contractFileName(contract)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
