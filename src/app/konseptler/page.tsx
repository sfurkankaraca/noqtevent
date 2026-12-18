import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import { createServiceClient } from "@/lib/supabase";

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

export const metadata: Metadata = {
  title: "Müzik Konseptleri",
  description: "NOQT'un sunduğu müzik konseptleri. Her etkinlik için doğru atmosferi birlikte yaratıyoruz.",
  alternates: { canonical: `${BASE}/konseptler` },
};

const CATEGORY_LABELS: Record<string, string> = {
  "cocktail": "Kokteyl & Karşılama",
  "celebration": "Ana Kutlama",
  "after-party": "After Party",
};

const CATEGORY_ORDER = ["cocktail", "celebration", "after-party"];

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

export default async function KonseptlerPage() {
  const supabase = createServiceClient();
  const { data: concepts } = await supabase
    .from("concepts")
    .select("id, slug, name, emoji, category, description, atmosphere, musical_direction, cover_image_url, color, is_dark, is_signature, energy_level")
    .eq("is_active", true)
    .order("sort_order")
    .order("name");

  const grouped = (concepts ?? []).reduce<Record<string, typeof concepts>>((acc, c) => {
    if (!acc[c.category]) acc[c.category] = [];
    acc[c.category]!.push(c);
    return acc;
  }, {});

  const sections = CATEGORY_ORDER.filter((cat) => grouped[cat]?.length);

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <p className={`vt-fade text-center text-[#55555B] ${label}`}>Atmosfer rehberi</p>
        <h1 className="mt-5 text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Müzik konseptleri</Words></h1>
        <p className="vt-fade mx-auto mt-6 max-w-[46ch] text-center leading-relaxed text-[#55555B]">
          Her etkinlik farklı bir his taşır. Misafirlerinizin kim olduğuna, sahnenin ruhuna ve hayal ettiğiniz ana göre — doğru konsepti birlikte seçiyoruz.
        </p>
        {sections.length > 1 && (
          <nav aria-label="Konsept bölümleri" className={`vt-fade vt-dim mt-8 flex flex-wrap justify-center gap-x-6 ${label}`}>
            {sections.map((cat) => (
              <a key={cat} href={`#${cat}`} lang={cat === "after-party" ? "en" : undefined} className="py-2.5">{CATEGORY_LABELS[cat]}</a>
            ))}
          </nav>
        )}

        {sections.map((cat, si) => (
          <section key={cat} id={cat} className="mt-24 scroll-mt-28 lg:mt-36">
            <h2 className="vt-rise border-t border-[#0E0E10]/15 pt-6 text-[28px] leading-tight">{CATEGORY_LABELS[cat]}</h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 lg:mt-14 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-20">
              {grouped[cat]!.map((c, i) => (
                <li key={c.id} className="vt-fade">
                  <Link href={`/konseptler/${c.slug}`} className="group block">
                    {c.cover_image_url ? (
                      <span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
                        <Image src={c.cover_image_url} alt="" fill loading={si === 0 && i < 3 ? "eager" : "lazy"} sizes="(min-width: 1024px) 28vw, 46vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      </span>
                    ) : (
                      // Kapağı olmayan konsept: boş gri kutu yerine aynı oranda yalın metin kartı
                      <span className="flex aspect-[4/5] flex-col justify-end border border-[#0E0E10]/15 p-4 transition-colors group-hover:border-[#0E0E10]/40 lg:p-6">
                        {c.musical_direction?.length > 0 ? (
                          (c.musical_direction as string[]).slice(0, 4).map((m) => (
                            <span key={m} className="block text-[clamp(17px,1.7vw,28px)] leading-[1.2] text-balance">{m}</span>
                          ))
                        ) : (
                          <span className="text-[clamp(22px,2.4vw,40px)] leading-[1.1] text-balance">{c.name}</span>
                        )}
                      </span>
                    )}
                    <span className="mt-4 flex items-baseline justify-between gap-3">
                      <span className="text-[clamp(17px,1.5vw,24px)] leading-tight">{c.name}</span>
                      {c.is_signature && <span className={`shrink-0 text-[#55555B] ${label}`}>İmza konsept</span>}
                    </span>
                    {c.description && <span className="mt-1.5 line-clamp-2 text-[#55555B]">{c.description}</span>}
                    <span className="mt-2 block text-[13px] text-[#55555B]">
                      {[...(c.atmosphere ?? []).slice(0, 3), `Enerji ${c.energy_level ?? 5}/10`].join(" · ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Hangi konsept senin için?</p>
          <p className="mx-auto mt-3 max-w-[48ch] text-[#55555B]">Deneyim planlayıcısını kullan — sana özel bir atmosfer önerisi hazırlayalım.</p>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Deneyimi tasarla</Link>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
