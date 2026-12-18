import type { Metadata } from "next";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import FallbackImage from "@/components/vitrin/FallbackImage";
import { createServiceClient } from "@/lib/supabase";
import { PARTNER_SERVICES, PARTNER_SERVICE_GROUP_ORDER, PARTNER_SERVICE_GROUP_META } from "@/components/planner/PlannerStore";

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

export const metadata: Metadata = {
  title: "Partner Ağı — Mekan, Fotoğraf, Dekorasyon & Daha Fazlası",
  description: "NOQT partner ekosistemi — mekanlar, fotoğrafçılar, çiçek tasarımcıları, catering ve daha fazlası. Etkinliğinizin her detayı için titizlikle seçilmiş partnerler.",
  alternates: { canonical: `${BASE}/ortaklar` },
};

type Partner = {
  id: string;
  business_name: string;
  description: string | null;
  logo_url: string | null;
  photos: string[] | null;
  category: string[] | null;
  city: string | null;
};

const SERVICE_LABELS: Record<string, string> = Object.fromEntries(PARTNER_SERVICES.map((s) => [s.id, s.label]));
const GROUPS = PARTNER_SERVICE_GROUP_ORDER.map((group) => ({
  id: group,
  anchor: group.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü]+/g, "-"),
  desc: PARTNER_SERVICE_GROUP_META[group]?.desc ?? "",
  serviceIds: PARTNER_SERVICES.filter((s) => s.category === group).map((s) => s.id),
}));
const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

const ARTIST_BENEFITS = ["Sizi müşterilere biz tanıtırız, siz sahneye odaklanın", "Sözleşme, ödeme ve lojistik koordinasyon bizden", "Düğünden festivale geniş müşteri kitlesi"];
const PARTNER_BENEFITS = ["Düğün, nişan ve kurumsal etkinlik müşterileriyle buluşun", "Organizasyonlarda sanatçıyla yan yana anılın", "Mekân, fotoğraf, çiçek, kıyafet; hepsine yer var"];

export default async function Page() {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("partner_profiles")
    .select("id, business_name, description, logo_url, photos, category, city")
    .eq("is_active", true)
    .eq("application_status", "approved")
    .order("created_at", { ascending: true });
  // noqt'un kendi kaydı her grupta tekrar çıkmasın
  const partners = ((data as Partner[] | null) ?? []).filter((p) => p.business_name.trim().toLowerCase() !== "noqt");

  const groups = GROUPS.map((g) => ({
    ...g,
    partners: partners.filter((p) => (p.category ?? []).some((c) => g.serviceIds.includes(c.toLowerCase().trim()))),
  })).filter((g) => g.partners.length > 0);

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <p className={`vt-fade text-center ${label} text-[#55555B]`}>Ekosistem</p>
        <h1 className="mt-5 text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Partner ağımız</Words></h1>
        <p className="vt-fade mx-auto mt-6 max-w-[48ch] text-center text-lg leading-relaxed text-[#55555B]">
          Etkinliğinizin her detayı için seçilmiş partnerler. Müzikten mekâna, fotoğraftan çiçeğe tek çatı altında.
        </p>
        <nav aria-label="Partner grupları" className={`vt-fade vt-dim mt-8 flex flex-wrap justify-center gap-x-6 ${label}`}>
          {groups.map((g) => (
            <a key={g.id} href={`#${g.anchor}`} className="py-2.5">{g.id}</a>
          ))}
        </nav>

        {groups.map((g) => (
          <section key={g.id} id={g.anchor} className="mt-24 scroll-mt-28 lg:mt-36">
            <div className="vt-rise grid gap-3 border-b border-[#0E0E10]/15 pb-5 lg:grid-cols-[1fr_2fr] lg:items-end">
              <h2 className="text-[28px] leading-tight">{g.id}</h2>
              <p className="text-[#55555B] lg:text-right">{g.desc}</p>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-16">
              {g.partners.map((p) => {
                const photo = (p.photos ?? []).find(Boolean);
                const service = (p.category ?? []).map((c) => SERVICE_LABELS[c]).find(Boolean);
                return (
                  <li key={p.id} className="vt-fade">
                    <Link href={`/ortaklar/${p.id}`} className="group block">
                      {(() => {
                        const textCard = (
                          <span className="absolute inset-0 flex items-center justify-center border border-[#0E0E10]/15 p-6 text-center text-[clamp(17px,1.5vw,24px)] leading-tight">{p.business_name}</span>
                        );
                        const logoCard = p.logo_url ? (
                          <span className="absolute inset-0 border border-[#0E0E10]/15 p-8"><span className="relative block h-full w-full"><FallbackImage src={p.logo_url} alt="" fill sizes="20vw" className="object-contain" fallback={textCard} /></span></span>
                        ) : textCard;
                        return (
                          <span className="relative block aspect-[4/5] overflow-hidden">
                            {photo ? (
                              <FallbackImage src={photo} alt="" fill sizes="(min-width: 1024px) 21vw, 46vw" className="bg-[#E7E7E9] object-cover transition-transform duration-700 group-hover:scale-[1.04]" fallback={logoCard} />
                            ) : logoCard}
                          </span>
                        );
                      })()}
                      <span className="mt-4 block text-[clamp(17px,1.5vw,22px)] leading-tight">{p.business_name}</span>
                      <span className="mt-1.5 block text-[#55555B]">{[service, p.city].filter(Boolean).join(" · ")}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section className="vt-rise mt-32 grid gap-16 border-t border-[#0E0E10]/15 pt-16 lg:mt-48 lg:grid-cols-2">
          {[
            { title: "Sanatçı mısınız?", text: "noqt'a katılan sanatçılar daha fazla talep alıyor.", items: ARTIST_BENEFITS, href: "/basvuru/sanatci", cta: "Sanatçı başvurusu" },
            { title: "Mekân veya partner misiniz?", text: "Seçilmiş partnerlerimiz arasına katılmak için başvurun.", items: PARTNER_BENEFITS, href: "/basvuru/partner", cta: "Partner başvurusu" },
          ].map((b) => (
            <div key={b.href}>
              <h2 className="text-[clamp(24px,2.4vw,40px)] leading-tight">{b.title}</h2>
              <p className="mt-3 text-lg leading-relaxed text-[#55555B]">{b.text}</p>
              <ul className="mt-6 border-t border-[#0E0E10]/15">
                {b.items.map((i) => <li key={i} className="border-b border-[#0E0E10]/15 py-3.5">{i}</li>)}
              </ul>
              <Link href={b.href} className="mt-8 inline-block text-[clamp(22px,2vw,32px)] underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">{b.cta}</Link>
            </div>
          ))}
        </section>

        <p className="mt-28 text-center lg:mt-40">
          <span className="mx-auto block max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Etkinliğiniz için en uygun partnerleri birlikte seçelim.</span>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Teklif al</Link>
        </p>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
