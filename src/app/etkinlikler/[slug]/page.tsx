import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Cover, { coverName } from "@/components/vitrin/Cover";
import Words from "@/components/vitrin/Words";
import { EVENT_IMAGES, SCOPE, imgPos } from "@/lib/vitrin";
import { EVENT_PAGES, getEventPage } from "@/lib/eventPages";
import { safeJsonLd } from "@/lib/jsonLd"; // Bulgu 9: </script> kaçışı

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return EVENT_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getEventPage(slug);
  if (!page) return { title: "Sayfa Bulunamadı" };
  const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: page.keywords,
    openGraph: {
      // Sayfa başlığına "%s | NOQT" şablonu eklenir; paylaşım başlığında marka elle eklenir.
      title: `${page.metaTitle} | NOQT`,
      description: page.metaDescription,
      url: `${BASE}/etkinlikler/${page.slug}`,
      type: "website",
      locale: "tr_TR",
      siteName: "NOQT",
    },
    alternates: {
      canonical: `${BASE}/etkinlikler/${page.slug}`,
    },
  };
}

export default async function EventLandingPage({ params }: Props) {
  const { slug } = await params;
  const page = getEventPage(slug);
  if (!page) notFound();

  const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `${page.title} Organizasyonu — NOQT`,
    description: page.metaDescription,
    provider: {
      "@type": "LocalBusiness",
      name: "NOQT Deneyim Stüdyosu",
      url: BASE,
      areaServed: ["Kayseri", "Nevşehir", "Kapadokya", "Türkiye"],
      address: { "@type": "PostalAddress", addressCountry: "TR" },
    },
    serviceType: page.title,
    areaServed: "TR",
    url: `${BASE}/etkinlikler/${page.slug}`,
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE },
      { "@type": "ListItem", position: 2, name: "Etkinlikler", item: `${BASE}/etkinlikler` },
      { "@type": "ListItem", position: 3, name: page.title, item: `${BASE}/etkinlikler/${page.slug}` },
    ],
  };

  const [cover, second] = EVENT_IMAGES[page.slug] ?? ["/vitrin/k-ikram.jpg", "/vitrin/k-gunbatimi.jpg"];
  const title = page.title.split(" / ")[0];
  const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

  return (
    <VitrinPage className="vt-event">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(serviceSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <div className="text-center">
          <h1>
            <span lang={page.slug === "morning-party" ? "en" : undefined} className="block text-[clamp(32px,3.7vw,64px)] leading-[1.1] font-semibold tracking-normal text-balance uppercase"><Words>{title}</Words></span>
            <span className="mx-auto mt-3 block max-w-[32ch] text-[clamp(19px,2vw,34px)] leading-[1.3] text-balance"><Words from={title.split(" ").length + 1}>{page.hero.headline}</Words></span>
          </h1>
          <ul aria-label="Şehirler" className="vt-fade mt-8 flex justify-center gap-1 text-[13px]">
            {["Kayseri", "Nevşehir", "Kapadokya"].map((c) => <li key={c} className="border border-[#0E0E10]/60 px-2 py-1">{c}</li>)}
          </ul>
        </div>

        <figure className="mt-14 lg:mt-20">
          <Cover name={coverName(`/etkinlikler/${page.slug}`)}><div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
            <Image src={cover} alt="" style={{ objectPosition: imgPos(cover) }} fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" />
          </div></Cover>
          <figcaption className="mt-3 text-[13px] text-[#66666C]">Temsili görsel</figcaption>
        </figure>

        <p className="vt-rise mt-20 max-w-[34ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45] lg:mt-28">{page.about.body}</p>

        <div className="vt-rise relative mt-20 ml-auto aspect-[4/3] bg-[#E7E7E9] lg:w-[63%]">
          <Image src={second} alt="" style={{ objectPosition: imgPos(second) }} fill sizes="(min-width: 1024px) 53vw, 100vw" className="object-cover" />
        </div>

        <section className="vt-rise mt-24 grid gap-10 lg:mt-36 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-[28px] leading-tight">Ne yapıyoruz</h2>
          <ul className="border-t border-[#0E0E10]/15 text-[clamp(20px,1.7vw,28px)]">
            {SCOPE.map((t) => (
              <li key={t} className="border-b border-[#0E0E10]/15 py-4">{t}</li>
            ))}
          </ul>
        </section>

        <section className="vt-rise mt-24 grid gap-10 lg:mt-36 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-[28px] leading-tight">Sık sorulanlar</h2>
          <div className="border-t border-[#0E0E10]/15">
            {page.faq.map((f) => (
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

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <Link href="/planla" className="text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Teklif al</Link>
          <nav aria-label="Diğer etkinlikler" className={`vt-dim mx-auto mt-14 flex max-w-3xl flex-wrap justify-center gap-x-8 ${label}`}>
            {EVENT_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <Link key={p.slug} href={`/etkinlikler/${p.slug}`} lang={p.slug === "morning-party" ? "en" : undefined} className="py-2.5">{p.title.split(" / ")[0]}</Link>
            ))}
          </nav>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
