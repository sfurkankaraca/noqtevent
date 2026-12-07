import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/adminAuth";
import { createServiceClient } from "@/lib/supabase";
import { downloadContractPdf, type CustomContract } from "@/lib/customContracts";
import { fillContractPdf, SAMPLE_CLIENT_INFO } from "@/lib/contractFill";

export const maxDuration = 30;

// Admin: şablon PDF'i örnek bilgilerle doldurup gösterir — alanların doğru
// yere yazıldığını müşteriye göndermeden önce kontrol etmek için.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });

  const { id } = await params;
  const { data } = await createServiceClient().from("custom_contracts").select("*").eq("id", id).maybeSingle();
  const c = data as CustomContract | null;
  if (!c?.needs_client_info || !c.preset_key || !c.template_file_path) {
    return NextResponse.json({ error: "Bu sözleşmede otomatik doldurma yok." }, { status: 404 });
  }

  const template = await downloadContractPdf(c.template_file_path);
  if (!template) return NextResponse.json({ error: "Şablon PDF'e ulaşılamadı." }, { status: 500 });

  try {
    const pdf = await fillContractPdf(c.preset_key, template, SAMPLE_CLIENT_INFO, c.title);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="onizleme-${c.slug}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Önizleme üretilemedi." }, { status: 500 });
  }
}
