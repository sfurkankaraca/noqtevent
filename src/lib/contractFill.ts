import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

// Hazır sözleşme PDF'indeki noktalı boşlukları (…………) müşterinin gönderdiği
// bilgilerle doldurup YENİ bir PDF üretir. Orijinal şablon değişmez.
//
// Konumlar şablon PDF'ten ölçülmüştür (pdfplumber: x, top, size — sol üst
// köşe orijinli, punto). Şablonun düzeni değişirse (ör. avukat metni
// güncellerse) konumlar yeniden ölçülmeli; admin panelindeki "örnek
// doldurma önizlemesi" bunu kontrol etmek içindir.

export type ClientInfo = {
  unvan: string;
  vergiDairesi: string;
  vergiNo: string;
  mersis: string;
  yetkili: string;
  telefon: string;
  email: string;
  kep: string;
};

export const SAMPLE_CLIENT_INFO: ClientInfo = {
  unvan: "Örnek Turizm İnşaat Sanayi ve Ticaret Ltd. Şti.",
  vergiDairesi: "Ürgüp",
  vergiNo: "1234567890",
  mersis: "0123456789000015",
  yetkili: "Ad Soyad Örnek",
  telefon: "+90 531 522 10 50",
  email: "yetkili@ornek.com",
  kep: "",
};

type Ctx = { doc: PDFDocument; font: PDFFont; pages: PDFPage[] };

const BODY = rgb(0x3d / 255, 0x3d / 255, 0x3d / 255); // şablondaki gövde metni (#3D3D3D)
const DARK = rgb(0x11 / 255, 0x11 / 255, 0x11 / 255); // imza bloğu metni (#111111)
const WHITE = rgb(1, 1, 1);

// pdfplumber "top" + punto → pdf-lib taban çizgisi (Liberation Sans iniş payı 0.212)
function baseline(page: PDFPage, top: number, size: number): number {
  return page.getHeight() - top - 0.788 * size;
}

function whiteout(page: PDFPage, x0: number, x1: number, top: number, size: number) {
  page.drawRectangle({
    x: x0 - 0.5,
    y: page.getHeight() - top - size - 1.5,
    width: x1 - x0 + 1,
    height: size + 2.5,
    color: WHITE,
  });
}

// Metni [x, maxX] aralığına sığacak şekilde (gerekirse küçülterek) yazar
function drawFit(
  ctx: Ctx, pageNo: number, text: string, x: number, top: number, size: number, maxX: number, color: RGB, minSize = 7
) {
  const page = ctx.pages[pageNo - 1];
  let s = size;
  while (s > minSize && ctx.font.widthOfTextAtSize(text, s) > maxX - x) s -= 0.25;
  if (ctx.font.widthOfTextAtSize(text, s) > maxX - x) {
    throw new FillError("Girilen bilgilerden biri sözleşmedeki alana sığmayacak kadar uzun. Lütfen kısaltın (ör. \"Ltd. Şti.\", \"San. ve Tic.\").");
  }
  page.drawText(text, { x, y: baseline(page, top, size), size: s, font: ctx.font, color });
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= width || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export class FillError extends Error {}

// ─── Dedeli Cave Hotel — Yılbaşı 2026 sözleşmesi (12 sayfa, A4) ──────────────
function fillDedeliCave(ctx: Ctx, info: ClientInfo) {
  const RIGHT = 538.5; // metin alanının sağ kenarı
  const dash = (v: string) => v.trim() || "—";

  // Sayfa 1 — Madde 1.2 MÜŞTERİ
  // Unvan: ……… ("Dedeli Cave Hotel" / Dedeli Konak işletmesi)
  whiteout(ctx.pages[0], 119.68, 457, 309.82, 11);
  drawFit(ctx, 1, `${info.unvan} ("Dedeli Cave Hotel" / Dedeli Konak işletmesi)`, 119.68, 309.82, 11, RIGHT, BODY);
  // Vergi Dairesi / No: ………
  whiteout(ctx.pages[0], 174.02, 284.02, 325.47, 11);
  drawFit(ctx, 1, `${info.vergiDairesi} / ${info.vergiNo}`, 174.02, 325.47, 11, RIGHT, BODY);
  // MERSİS No: ………
  whiteout(ctx.pages[0], 147.13, 257.13, 341.12, 11);
  drawFit(ctx, 1, dash(info.mersis), 147.13, 341.12, 11, RIGHT, BODY);
  // Yetkili: ……… — Tel: … — E-posta: ………  (satırın tamamı yeniden yazılır)
  whiteout(ctx.pages[0], 117.21, 485, 372.42, 11);
  drawFit(ctx, 1, `${info.yetkili} — Tel: ${info.telefon} — E-posta: ${info.email}`, 117.21, 372.42, 11, RIGHT, BODY);
  // KEP adresi (varsa): ………
  whiteout(ctx.pages[0], 180.14, 290.14, 388.07, 11);
  drawFit(ctx, 1, dash(info.kep), 180.14, 388.07, 11, RIGHT, BODY);

  // Sayfa 12 — imza bloğu
  // ORGANİZATÖR Yetkili: ………
  whiteout(ctx.pages[11], 88.99, 198.99, 264.66, 10);
  drawFit(ctx, 12, "Said Furkan KARACA", 88.99, 264.66, 10, 287, DARK);

  // MÜŞTERİ sütunu: Unvan / Yetkili / Kaşe-İmza satırları yeniden dizilir ki
  // uzun unvan alt satıra kayabilsin (imza çizgisi top=337.5'e kadar yer var).
  const p12 = ctx.pages[11];
  const colX = 297.8;
  const colW = 528.5 - colX;
  p12.drawRectangle({ x: colX - 1, y: p12.getHeight() - 296, width: 545 - colX, height: 296 - 244, color: WHITE });

  let size = 10;
  let unvanLines = wrap(ctx.font, `Unvan: Dedeli Cave Hotel / ${info.unvan}`, size, colW);
  while (unvanLines.length > 3 && size > 8) {
    size -= 0.5;
    unvanLines = wrap(ctx.font, `Unvan: Dedeli Cave Hotel / ${info.unvan}`, size, colW);
  }
  if (unvanLines.length > 3) throw new FillError("Unvan çok uzun. Lütfen kısaltılmış unvanı yazın (ör. \"Ltd. Şti.\").");

  let top = 247.16;
  for (const line of unvanLines) {
    p12.drawText(line, { x: colX, y: baseline(p12, top, 10), size, font: ctx.font, color: DARK });
    top += 12.5;
  }
  top += 5; // orijinal satır aralığı 17.5
  drawFit(ctx, 12, `Yetkili: ${info.yetkili}`, colX, top, 10, colX + colW, DARK);
  top += 17.5;
  p12.drawText("Kaşe / İmza:", { x: colX, y: baseline(p12, top, 10), size: 10, font: ctx.font, color: DARK });
}

// templateHash: konumların ölçüldüğü PDF'in SHA-256 özeti. Yüklenen PDF farklıysa
// doldurma yine çalışır ama admin'e önizlemeyi kontrol etmesi için uyarı gösterilir.
const FILLERS: Record<string, { pageCount: number; templateHash: string; fill: (ctx: Ctx, info: ClientInfo) => void }> = {
  "dedeli-cave-yilbasi-2026": {
    pageCount: 12,
    templateHash: "e4569d926287c87f00e7269fd2457552d0293b286de331866b9ac7fe998a09ec",
    fill: fillDedeliCave,
  },
};

export function isKnownTemplate(presetKey: string, fileHash: string): boolean {
  return FILLERS[presetKey]?.templateHash === fileHash;
}

export function presetSupportsFill(presetKey: string | null | undefined): boolean {
  return Boolean(presetKey && FILLERS[presetKey]);
}

let fontCache: Uint8Array | null = null;
async function loadFont(): Promise<Uint8Array> {
  if (!fontCache) {
    fontCache = new Uint8Array(await readFile(path.join(process.cwd(), "src/lib/fonts/LiberationSans-Regular.ttf")));
  }
  return fontCache;
}

export async function fillContractPdf(presetKey: string, template: Buffer, info: ClientInfo): Promise<Buffer> {
  const filler = FILLERS[presetKey];
  if (!filler) throw new FillError("Bu sözleşme şablonu otomatik doldurmayı desteklemiyor.");

  const doc = await PDFDocument.load(template);
  if (doc.getPageCount() !== filler.pageCount) {
    throw new FillError("Sözleşme şablonu beklenen düzende değil. Lütfen bizimle iletişime geçin.");
  }
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(await loadFont(), { subset: true });
  filler.fill({ doc, font, pages: doc.getPages() }, info);
  return Buffer.from(await doc.save());
}
