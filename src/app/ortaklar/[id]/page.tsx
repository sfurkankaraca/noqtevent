import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import FallbackImage from "@/components/vitrin/FallbackImage";
import { PARTNER_SERVICES } from "@/components/planner/PlannerStore";
import { createServiceClient } from "@/lib/supabase";

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = createServiceClient();
  const { data: p } = await supabase.from("partner_profiles").select("business_name, description").eq("id", id).single();
  if (!p) return { title: "Partner Bulunamadı" };
  return {
    title: `${p.business_name} — Partner`,
    description: p.description ?? `${p.business_name} NOQT partner ekosisteminde yer almaktadır.`,
    alternates: { canonical: `${BASE}/ortaklar/${id}` },
  };
}

const SERVICE_LABELS: Record<string, string> = Object.fromEntries(PARTNER_SERVICES.map((s) => [s.id, s.label]));
const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
const row = "mt-24 grid gap-8 lg:mt-36 lg:grid-cols-[1fr_2fr]";

export default async function PartnerDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = createServiceClient();
  const { data: partner } = await supabase
    .from("partner_profiles")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (!partner) notFound();

  const services: string[] = Array.isArray(partner.services) ? partner.services.filter((s: unknown) => typeof s === "string") : [];
  const photos: string[] = Array.isArray(partner.photos) ? partner.photos.filter(Boolean) : [];
  const categories: string[] = Array.isArray(partner.category) ? partner.category : [];
  const kind = categories.map((c) => SERVICE_LABELS[c]).filter(Boolean).slice(0, 3).join(" · ");
  const contacts = [
    partner.contact_name && { k: "Yetkili", v: partner.contact_name as string },
    partner.email && { k: "E-posta", v: partner.email as string, href: `mailto:${partner.email}` },
    partner.phone && { k: "Telefon", v: partner.phone as string, href: `tel:${partner.phone}` },
    partner.instagram_url && { k: "Instagram", v: "Instagram ↗", href: partner.instagram_url as string, ext: true },
    partner.website_url && { k: "Web sitesi", v: "Web sitesi ↗", href: partner.website_url as string, ext: true },
  ].filter(Boolean) as { k: string; v: string; href?: string; ext?: boolean }[];

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <nav aria-label="Konum" className={`vt-fade vt-dim flex justify-center gap-x-3 ${label} text-[#55555B]`}>
          <Link href="/ortaklar" className="py-2.5">Partner ağı</Link>
          {kind && <span className="py-2.5">/ {kind}</span>}
        </nav>
        <h1 className="mx-auto mt-4 max-w-[22ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance">
          <Words>{partner.business_name}</Words>
        </h1>
        {partner.city && <p className="vt-fade mt-4 text-center text-[#55555B]">{partner.city}</p>}

        {photos.length > 0 ? (
          <ul className={`vt-fade mt-14 grid gap-3 lg:mt-20 lg:gap-5 ${photos.length === 1 ? "" : "grid-cols-2"}`}>
            {photos.slice(0, 6).map((url, i) => (
              <li key={url} className={`relative empty:hidden ${i === 0 && photos.length !== 2 ? "col-span-2 aspect-[4/3] lg:aspect-[16/9]" : "aspect-[4/5]"}`}>
                <FallbackImage src={url} alt={`${partner.business_name} ${i + 1}`} fill preload={i === 0} sizes={i === 0 ? "(min-width: 1024px) 84vw, 100vw" : "(min-width: 1024px) 42vw, 50vw"} className="object-cover" />
              </li>
            ))}
          </ul>
        ) : partner.logo_url ? (
          <div className="vt-fade relative mx-auto mt-14 h-32 w-48"><FallbackImage src={partner.logo_url} alt="Logo" fill sizes="192px" className="object-contain" /></div>
        ) : null}

        {partner.description && (
          <section className={`vt-rise ${row}`}>
            <h2 className="text-[28px] leading-tight">Hakkında</h2>
            <p className="max-w-[60ch] text-lg leading-relaxed text-[#55555B]">{partner.description}</p>
          </section>
        )}

        {services.length > 0 && (
          <section className={`vt-rise ${row}`}>
            <h2 className="text-[28px] leading-tight">Hizmetler</h2>
            <ul className="border-t border-[#0E0E10]/15 text-lg">
              {services.map((s) => <li key={s} className="border-b border-[#0E0E10]/15 py-3.5">{s}</li>)}
            </ul>
          </section>
        )}

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">İletişim</h2>
          {contacts.length === 0 ? (
            <p className="text-[#55555B]">İletişim bilgisi eklenmemiş.</p>
          ) : (
            <dl className="border-t border-[#0E0E10]/15">
              {contacts.map((c) => (
                <div key={c.k} className="grid grid-cols-[9ch_1fr] gap-4 border-b border-[#0E0E10]/15 py-3.5">
                  <dt className="text-[#55555B]">{c.k}</dt>
                  <dd className="break-all">
                    {c.href ? <a href={c.href} {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="underline underline-offset-4">{c.v}</a> : c.v}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Etkinliğinizde {partner.business_name} ile çalışmak ister misiniz? Talebinizi iletin, sizi yönlendirelim.</p>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Teklif al</Link>
          <p className={`vt-dim mt-10 ${label}`}><Link href="/ortaklar" className="py-2.5">Tüm partnerler</Link></p>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
