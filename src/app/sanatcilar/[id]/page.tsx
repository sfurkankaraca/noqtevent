import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Cover from "@/components/vitrin/Cover";
import Words from "@/components/vitrin/Words";
import YouTubeLite from "@/components/vitrin/YouTubeLite";
import VideoClips from "@/components/vitrin/VideoClips";
import { createServiceClient } from "@/lib/supabase";
import { resolveTabId, tabTypes } from "@/lib/performerTypes";
import { type Artist, artistCover, focus, linksOf, photosOf, roleOf, typeLabel, videosOf, youtubeId } from "@/lib/artists";
import ArtistBookingButton from "./ArtistBookingButton";
import { safeJsonLd } from "@/lib/jsonLd"; // Bulgu 9: </script> kaçışı

type Props = { params: Promise<{ id: string }> };
type Row = Artist & {
  presskit_url?: string | null;
  base_fee_min?: number | null;
  base_fee_max?: number | null;
  event_type_fees?: Record<string, { min: number; max: number }> | null;
};

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

async function loadArtist(id: string) {
  const supabase = createServiceClient();
  const { data } = await supabase.from("dj_profiles").select("*").eq("id", id).eq("is_active", true).single();
  return data as Row | null;
}

// Paylaşılan bağlantının önizlemesi (WhatsApp, Instagram): isim, kısa tanım, ilk fotoğraf
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const a = await loadArtist(id);
  if (!a) return { title: "Sanatçı Bulunamadı" };
  const title = `${a.name} — ${roleOf(a)}`;
  const description = a.bio?.slice(0, 160) ?? `${a.name}, NOQT kadrosunda ${typeLabel(a).toLowerCase()}.`;
  const [photo] = photosOf(a);
  return {
    title,
    description,
    alternates: { canonical: `${BASE}/sanatcilar/${id}` },
    openGraph: { title, description, url: `${BASE}/sanatcilar/${id}`, type: "profile", locale: "tr_TR", siteName: "NOQT", ...(photo ? { images: [photo] } : {}) },
  };
}

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
const row = "grid gap-10 lg:grid-cols-[1fr_2fr]";

export default async function ArtistPage({ params }: Props) {
  const { id } = await params;
  const a = await loadArtist(id);
  if (!a) notFound();

  const photos = photosOf(a);
  const [cover, ...gallery] = photos;
  const clips = videosOf(a);
  const tubes = (a.youtube_links ?? []).map(youtubeId).filter((v): v is string => Boolean(v));
  const links = linksOf(a);
  const role = roleOf(a);

  const tab = resolveTabId(a.performer_type ?? "dj");
  const { data: others } = await createServiceClient()
    .from("dj_profiles").select("id, name")
    .eq("is_active", true).eq("application_status", "approved")
    .in("performer_type", tabTypes(tab)).neq("id", id).limit(14);

  // Person schema — sanatçının sosyal profillerini Google'a bağlar
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: a.name,
    ...(a.bio ? { description: a.bio } : {}),
    ...(cover ? { image: cover } : {}),
    jobTitle: role,
    url: `${BASE}/sanatcilar/${id}`,
    worksFor: { "@type": "Organization", name: "NOQT", url: BASE },
    ...(links.length ? { sameAs: links.map((l) => l.url) } : {}),
  };

  return (
    <VitrinPage className="vt-event">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(personSchema) }} />
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <div className="text-center">
          <h1>
            <span className="block text-[clamp(32px,3.7vw,64px)] leading-[1.1] font-semibold tracking-normal text-balance uppercase"><Words>{a.name}</Words></span>
            <span className="mx-auto mt-3 block max-w-[32ch] text-[clamp(19px,2vw,34px)] leading-[1.3] text-balance"><Words from={a.name.split(" ").length + 1}>{role}</Words></span>
          </h1>
          <ul aria-label="Bilgiler" className="vt-fade mt-8 flex flex-wrap justify-center gap-1 text-[13px]">
            {[typeLabel(a), a.city].filter(Boolean).map((t) => <li key={t} className="border border-[#0E0E10]/60 px-2 py-1">{t}</li>)}
          </ul>
        </div>

        {cover && (
          <figure className="mx-auto mt-14 lg:mt-20 lg:w-[70%]">
            <Cover name={artistCover(a.id)}><div className="relative aspect-[4/5] bg-[#E7E7E9] lg:aspect-[3/2]">
              <Image src={cover} alt={a.name} style={{ objectPosition: focus(a, cover) }} fill preload sizes="(min-width: 1024px) 59vw, 100vw" className="object-cover" />
            </div></Cover>
          </figure>
        )}

        {a.bio && <p className="vt-rise mt-20 max-w-[34ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45] whitespace-pre-line lg:mt-28">{a.bio}</p>}

        {(clips.length > 0 || tubes.length > 0) && (
          <section className="vt-rise mt-24 lg:mt-36">
            <h2 className={label}>Performans</h2>
            {clips.length > 0 && <div className="mt-6"><VideoClips clips={clips} name={a.name} /></div>}
            {tubes.length > 0 && (
              <div className={`mt-6 grid gap-3 lg:gap-5 ${tubes.length > 1 ? "lg:grid-cols-2" : ""}`}>
                {tubes.map((t, i) => <YouTubeLite key={t} id={t} title={`${a.name} — video ${i + 1}`} />)}
              </div>
            )}
          </section>
        )}

        {gallery.length > 0 && (
          <ul className="mt-24 grid grid-cols-2 gap-3 lg:mt-36 lg:gap-5">
            {gallery.slice(0, 8).map((p, i) => (
              <li key={p} className={`vt-rise relative bg-[#E7E7E9] ${i % 3 === 0 ? "col-span-2 aspect-[3/2]" : "aspect-[4/5]"}`}>
                <Image src={p} alt={`${a.name} ${i + 2}`} style={{ objectPosition: focus(a, p) }} fill sizes={i % 3 === 0 ? "(min-width: 1024px) 84vw, 100vw" : "(min-width: 1024px) 42vw, 50vw"} className="object-cover" />
              </li>
            ))}
          </ul>
        )}

        {(links.length > 0 || a.presskit_url) && (
          <section className={`vt-rise mt-24 lg:mt-36 ${row}`}>
            <h2 className="text-[28px] leading-tight">Dinle ve izle</h2>
            <ul className="vt-dim border-t border-[#0E0E10]/15 text-[clamp(20px,1.7vw,28px)]">
              {links.map((l) => (
                <li key={l.label} className="border-b border-[#0E0E10]/15">
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex justify-between py-4">{l.label}<span aria-hidden>↗</span></a>
                </li>
              ))}
              {a.presskit_url && (
                <li className="border-b border-[#0E0E10]/15">
                  <a href={a.presskit_url} target="_blank" rel="noopener noreferrer" className="flex justify-between py-4">Basın dosyası<span aria-hidden>↓</span></a>
                </li>
              )}
            </ul>
          </section>
        )}

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <ArtistBookingButton artistId={a.id} artistName={a.name} baseFeeMin={a.base_fee_min ?? null} baseFeeMax={a.base_fee_max ?? null} eventTypeFees={a.event_type_fees ?? null}
            className="cursor-pointer text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">
            Teklif al
          </ArtistBookingButton>
          <p className="mt-4 text-[#55555B]">{a.name} için tarih ve etkinlik bilgisi bırakın, size dönelim.</p>
          {others && others.length > 0 && (
            <nav aria-label="Diğer sanatçılar" className={`vt-dim mx-auto mt-14 flex max-w-3xl flex-wrap justify-center gap-x-8 ${label}`}>
              {others.map((o) => <Link key={o.id} href={`/sanatcilar/${o.id}`} className="py-2.5">{o.name}</Link>)}
              <Link href={tab === "dj" ? "/sanatcilar" : `/sanatcilar?type=${tab}`} className="py-2.5 underline underline-offset-[6px]">Tümü</Link>
            </nav>
          )}
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
