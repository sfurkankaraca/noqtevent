"use client";

import { useMemo, useState, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinPage from "@/components/vitrin/VitrinPage";
import {
  MUSIC_CONCEPTS,
  EVENT_TYPES,
  PARTNER_SERVICES,
  type PlannerData,
} from "@/components/planner/PlannerStore";
import { EVENT_MOMENTS } from "@/components/planner/momentData";

function getEventLabel(id: string) {
  return EVENT_TYPES.find((e) => e.id === id)?.label ?? id;
}

function getConceptsByIds(ids: string[]) {
  return ids
    .map((id) => MUSIC_CONCEPTS.find((c) => c.id === id))
    .filter(Boolean) as typeof MUSIC_CONCEPTS;
}

function getServicesByCategory(ids: string[]) {
  const groups: Record<string, string[]> = {};
  ids.forEach((id) => {
    const svc = PARTNER_SERVICES.find((s) => s.id === id);
    if (!svc) return;
    if (!groups[svc.category]) groups[svc.category] = [];
    groups[svc.category].push(svc.label);
  });
  return groups;
}

const SECTION_LABELS: Record<string, { label: string; desc: string }> = {
  karsilama: { label: "Karşılama & Kokteyl", desc: "Misafir kabulü ve ilk izlenim" },
  anaKutlama: { label: "Ana Kutlama", desc: "Gecenin kalbi" },
  afterParti: { label: "After Parti", desc: "Kapanış ve dans zirve" },
};

// Vitrin dili: köşesiz, gölgesiz, ince çizgiler
const smallCaps = "text-[13px] font-medium uppercase tracking-[0.03em]";
const line = "border-[#0E0E10]/15";
const textBtn = "min-h-11 cursor-pointer uppercase transition-opacity hover:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0E10]";

function formatDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

export default function OzetPage() {
  return (
    <VitrinPage className="min-h-dvh print:bg-white">
      <div className="print:hidden">
        <VitrinHeader />
      </div>
      <Suspense fallback={<p className="flex min-h-dvh items-center justify-center text-[15px] text-[#55555B]">Yükleniyor…</p>}>
        <OzetContent />
      </Suspense>
    </VitrinPage>
  );
}

function OzetContent() {
  const searchParams = useSearchParams();
  // Statik sayfada useSearchParams, Suspense altını yalnız istemcide çizer; çözümleme tarayıcıda olur.
  const data = useMemo<PlannerData | null>(() => {
    const raw = searchParams.get("d");
    if (!raw) return null;
    try {
      return JSON.parse(decodeURIComponent(escape(atob(raw))));
    } catch {
      return null; // invalid data
    }
  }, [searchParams]);
  const [generatedAt] = useState(() => new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }));
  const [draftNo] = useState(() => Date.now().toString(36).toUpperCase().slice(-6));

  if (!data) return null;

  const sectionEntries = [
    { key: "karsilama", section: data.eventSections.karsilama },
    { key: "anaKutlama", section: data.eventSections.anaKutlama },
    { key: "afterParti", section: data.eventSections.afterParti },
  ].filter((s) => s.section.conceptIds.length > 0);

  const serviceGroups = getServicesByCategory(data.services);
  const hasServices = data.services.length > 0;

  const importantMoments = Object.entries(data.momentSelections ?? {}).filter(([, v]) => v.important);
  const customMoments = data.customMoments ?? [];
  const hasMoments = importantMoments.length > 0 || customMoments.length > 0;

  return (
    <>
      {/* Eylem çubuğu — baskıda gizli */}
      <div className={`print:hidden fixed inset-x-0 bottom-0 z-30 border-t ${line} bg-[#FAFAFB]/90 backdrop-blur-sm`}>
        <div className={`mx-auto flex max-w-3xl items-center justify-between gap-6 px-5 ${smallCaps}`}>
          <button type="button" onClick={() => window.print()} className={`${textBtn} underline decoration-1 underline-offset-[6px]`}>
            PDF Olarak Kaydet
          </button>
          <button type="button" onClick={() => window.close()} className={textBtn}>
            Kapat
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-5 pt-28 pb-32 print:max-w-none print:px-0 print:pt-0 print:pb-0 print:text-[11pt] lg:pt-36">
        <style>{`
          @media print {
            @page { margin: 15mm 15mm 15mm 15mm; size: A4; }
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff !important; }
            .page-break { page-break-before: always; }
          }
        `}</style>

        {/* ─── BELGE BAŞLIĞI ─── */}
        <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b ${line} pb-6`}>
          <div>
            {/* Ekranda logo üstteki menü çubuğunda; baskıda belgenin kendi başlığında */}
            <Image src="/vitrin/noqt-yazi.png" alt="noqt events" width={480} height={136} className="mb-3 hidden h-[21px] w-auto brightness-0 print:block" />
            <p className={smallCaps}>Deneyim Stüdyosu</p>
          </div>
          <div className="text-left sm:text-right">
            <p className={`${smallCaps} text-[#55555B]`}>Etkinlik Deneyim Taslağı</p>
            <p className="mt-1 text-[13px] text-[#55555B]">{generatedAt}</p>
          </div>
        </header>

        <main>
          {/* ─── BAŞLIK ─── */}
          <div className="py-16 text-center print:py-10 lg:py-20">
            <h1 className="mx-auto max-w-[22ch] text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance">
              {getEventLabel(data.eventType)} Deneyimi
            </h1>
            {data.eventDate && (
              <p className="mt-4 text-[#55555B]">{formatDate(data.eventDate)}</p>
            )}
          </div>

          {/* ─── MÜŞTERİ BİLGİLERİ + ETKİNLİK DETAYLARI ─── */}
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 sm:gap-8 print:grid-cols-2">
            <section>
              <h2 className={`${smallCaps} border-t ${line} pt-5 text-[#55555B]`}>Müşteri Bilgileri</h2>
              <dl className="mt-3">
                <Row label="Ad Soyad" value={`${data.name} ${data.surname}`} />
                <Row label="E-posta" value={data.email} />
                <Row label="Telefon" value={data.phone} />
                {data.eventDate && <Row label="Etkinlik Tarihi" value={formatDate(data.eventDate)} />}
              </dl>
            </section>

            <section>
              <h2 className={`${smallCaps} border-t ${line} pt-5 text-[#55555B]`}>Etkinlik Detayları</h2>
              <dl className="mt-3">
                <Row label="Etkinlik Türü" value={getEventLabel(data.eventType)} />
                {data.guestType && <Row label="Misafir Profili" value={data.guestType} />}
                {data.hasChildren && <Row label="Çocuklar" value="Evet, çocuklar katılacak" />}
                {data.venueType && <Row label="Mekan" value={data.venueType} />}
                {data.hasVenue !== null && <Row label="Mekan Durumu" value={data.hasVenue ? "Mekan seçildi" : "Mekan aranıyor"} />}
              </dl>
            </section>
          </div>

          {/* ─── ETKİNLİK AKIŞI / MÜZİK PROGRAMI ─── */}
          {sectionEntries.length > 0 && (
            <section className="mt-20 print:mt-12">
              <SectionTitle>Müzik Akışı & Konseptler</SectionTitle>
              <ol className="space-y-10">
                {sectionEntries.map(({ key, section }, idx) => {
                  const meta = SECTION_LABELS[key];
                  const concepts = getConceptsByIds(section.conceptIds as string[]);

                  return (
                    <li key={key} className="grid grid-cols-[2.5ch_1fr] gap-3 break-inside-avoid sm:grid-cols-[3ch_1fr] sm:gap-4">
                      <span className="text-[clamp(22px,2vw,32px)] leading-tight text-[#0E0E10]/30">{idx + 1}</span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className="text-[clamp(22px,2vw,32px)] leading-tight">{meta.label}</h3>
                          {"startTime" in section && section.startTime && (
                            <span className="text-[15px] tabular-nums text-[#55555B]">{String(section.startTime)}</span>
                          )}
                        </div>
                        <p className="mt-1 text-[#55555B]">{meta.desc}</p>

                        {"style" in section && typeof section.style === "string" && section.style && (
                          <p className={`mt-3 ${smallCaps}`}>
                            {section.style === "modern" ? "Modern" : section.style === "traditional" ? "Geleneksel" : section.style}
                          </p>
                        )}

                        <ul className={`mt-4 border-t ${line}`}>
                          {concepts.map((c) => (
                            <li key={c.id} className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b ${line} py-3`}>
                              <span>{c.name}</span>
                              <span className="text-[13px] text-[#55555B]">{c.atmosphere.slice(0, 2).join(" · ")}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {/* ─── ÖNEMLİ ANLAR ─── */}
          {hasMoments && (
            <section className="mt-20 print:mt-12">
              <SectionTitle>Önemli Anlar</SectionTitle>
              <ul className={`border-t ${line}`}>
                {importantMoments.map(([momentId, sel]) => {
                  const allMoments = Object.values(EVENT_MOMENTS).flat();
                  const momentMeta = allMoments.find((m) => m.id === momentId);
                  const tags = [
                    ...(sel.moods ?? []),
                    sel.energy ? (sel.energy === "slow" ? "Slow" : sel.energy === "medium" ? "Orta Tempo" : "Hareketli") : null,
                    sel.musicPref ? (sel.musicPref === "local" ? "Yerli" : sel.musicPref === "international" ? "Yabancı" : "Karışık") : null,
                  ].filter(Boolean);
                  return (
                    <li key={momentId} className={`break-inside-avoid border-b ${line} py-4`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="text-lg">{momentMeta?.label ?? momentId.replace(/-/g, " ")}</span>
                        {sel.startTime && <span className="text-[15px] tabular-nums text-[#55555B]">{sel.startTime}</span>}
                      </div>
                      {tags.length > 0 && <p className="mt-1 text-[15px] text-[#55555B]">{tags.join(" · ")}</p>}
                      {sel.customSong?.name && (
                        <p className="mt-1 text-[15px] text-[#55555B]">Şarkı: {sel.customSong.name}</p>
                      )}
                    </li>
                  );
                })}

                {customMoments.map((cm) => (
                  <li key={cm.id} className={`break-inside-avoid border-b ${line} py-4`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="text-lg">{cm.label}</span>
                      {cm.startTime && <span className="text-[15px] tabular-nums text-[#55555B]">{cm.startTime}</span>}
                    </div>
                    {cm.note && <p className="mt-1 text-[15px] text-[#55555B]">{cm.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ─── SEÇİLEN HİZMETLER ─── */}
          {hasServices && (
            <section className="mt-20 print:mt-12">
              <SectionTitle>Talep Edilen Hizmetler</SectionTitle>
              <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 print:grid-cols-2">
                {Object.entries(serviceGroups).map(([category, labels]) => (
                  <div key={category} className="break-inside-avoid">
                    <p className={`${smallCaps} text-[#55555B]`}>{category}</p>
                    <ul className="mt-2 space-y-1">
                      {labels.map((label) => (
                        <li key={label}>{label}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ─── NOQT NOTU ─── */}
          <section className={`mt-20 break-inside-avoid border-y ${line} py-8 print:mt-12`}>
            <h3 className={smallCaps}>Bu belge hakkında</h3>
            <p className="mt-3 max-w-[60ch] leading-relaxed text-[#55555B]">
              Bu taslak, {data.name} {data.surname} ile yapılan deneyim planlama oturumu sonucunda oluşturulmuştur.
              Konsept seçimleri ve hizmet talepleri kesinleşmeden önce NOQT ekibi ile detaylı görüşme yapılacaktır.
              Fiyat bilgisi bu belgede yer almamaktadır.
            </p>
          </section>

          {/* ─── ALT BİLGİ ─── */}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-[#55555B]">
            <span>NOQT Deneyim Stüdyosu — noqt.events</span>
            <span className="tabular-nums">Taslak No: {draftNo}</span>
          </footer>
        </main>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 border-b ${line} py-3 text-[15px]`}>
      <dt className="shrink-0 text-[#55555B]">{label}</dt>
      <dd className="min-w-0 text-right break-words">{value}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className={`mb-8 border-t ${line} pt-5 text-[clamp(22px,2vw,28px)] leading-tight`}>{children}</h2>
  );
}
