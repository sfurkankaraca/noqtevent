import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Cover, { coverName } from "@/components/vitrin/Cover";
import Words from "@/components/vitrin/Words";
import { EVENT_PAGES } from "@/lib/eventPages";
import { EXPERTISE, OTHER_EVENTS, imgPos } from "@/lib/vitrin";
import { HOME_FAQ } from "@/lib/homeFaq";
import { safeJsonLd } from "@/lib/jsonLd";

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

export const metadata: Metadata = {
  title: "Etkinlikler",
  description: "Düğün, kına, lansman, kurumsal etkinlik, after party ve özel davetler. Kayseri, Nevşehir ve Kapadokya'da baştan sona planlama ve yönetim.",
  alternates: { canonical: `${BASE}/etkinlikler` },
};

// Görünür SSS ile aynı kaynaktan üretilir (lib/homeFaq)
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: HOME_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function EventsIndex() {
  return (
    <VitrinPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <h1 className="text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Etkinlikler</Words></h1>
        <ul className="mt-16 grid grid-cols-2 gap-x-3 gap-y-12 lg:mt-24 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-20">
          {EXPERTISE.map((e, i) => (
            <li key={e.title} className="vt-fade">
              <Link href={e.href} className="group block">
                <Cover name={coverName(e.href)}><span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
                  <Image src={e.img} alt="" style={{ objectPosition: imgPos(e.img) }} fill loading={i < 3 ? "eager" : "lazy"} sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </span></Cover>
                <span className="mt-4 block text-[clamp(17px,1.5vw,24px)] leading-tight">{e.title}</span>
                <span className="mt-1.5 block text-[#55555B]">{e.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        <nav aria-label="Diğer davetler" className="vt-dim mt-20 flex flex-wrap gap-x-8 text-[13px] font-medium tracking-[0.03em] uppercase">
          {EVENT_PAGES.filter((p) => OTHER_EVENTS.includes(p.slug)).map((p) => (
            <Link key={p.slug} href={`/etkinlikler/${p.slug}`} lang={p.slug === "morning-party" ? "en" : undefined} className="py-2.5">{p.title.split(" / ")[0]}</Link>
          ))}
        </nav>
        <section className="vt-rise mt-32 grid gap-10 lg:mt-48 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-[28px] leading-tight">Sık sorulanlar</h2>
          <div className="border-t border-[#0E0E10]/15">
            {HOME_FAQ.map((f) => (
              <details key={f.q} className="group border-b border-[#0E0E10]/15">
                <summary className="flex cursor-pointer list-none justify-between gap-6 py-5 text-lg [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[65ch] pb-6 leading-relaxed text-[#55555B]">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
