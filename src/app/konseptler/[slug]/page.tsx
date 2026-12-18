import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import { createServiceClient } from "@/lib/supabase";

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createServiceClient();
  const { data: c } = await supabase.from("concepts").select("name, description").eq("slug", slug).single();
  if (!c) return { title: "Konsept Bulunamadı" };
  return {
    title: `${c.name} — Müzik Konsepti`,
    description: c.description ?? undefined,
    alternates: { canonical: `${BASE}/konseptler/${slug}` },
  };
}

function toSpotifyEmbedUrl(url: string): string {
  // https://open.spotify.com/playlist/ID → https://open.spotify.com/embed/playlist/ID
  return url.replace("open.spotify.com/", "open.spotify.com/embed/").split("?")[0];
}

const CATEGORY_LABELS: Record<string, string> = {
  "cocktail": "Kokteyl & Karşılama",
  "celebration": "Ana Kutlama",
  "traditional": "Geleneksel",
  "after-party": "After Party",
};

const IDEAL_FOR: Record<string, string> = {
  "cocktail": "Misafir karşılama, kokteyl saatleri, sohbet ortamı gerektiren etkinlikler.",
  "celebration": "Ana kutlama bölümü, dans pisti açılışı, geceyi zirveye taşıyacak saatler.",
  "traditional": "Geleneksel ritüeller, halay saatleri, kültürel dokunuşlar içeren etkinlikler.",
  "after-party": "Gece geç saatler, after party, enerjinin doruk noktasında olduğu bölümler.",
};

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
const row = "vt-rise mt-24 grid gap-10 lg:mt-36 lg:grid-cols-[1fr_2fr]";

export default async function ConceptDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createServiceClient();
  const { data: c } = await supabase
    .from("concepts")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!c) notFound();

  const energy = c.energy_level ?? 5;
  const music = (c.musical_direction ?? []) as string[];
  const atmosphere = (c.atmosphere ?? []) as string[];

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <div className="text-center">
          <p className={`vt-fade vt-dim text-[#55555B] ${label}`}>
            <Link href="/konseptler" className="py-2.5">Konseptler</Link>
            <span aria-hidden className="mx-2">/</span>
            <span lang={c.category === "after-party" ? "en" : undefined}>{CATEGORY_LABELS[c.category] ?? c.category}</span>
          </p>
          <h1 className="mx-auto mt-5 max-w-[22ch] text-[clamp(32px,3.7vw,64px)] leading-[1.1] tracking-[0.02em] text-balance"><Words>{c.name}</Words></h1>
          {c.is_signature && <p className={`vt-fade mt-6 ${label}`}>İmza konsept</p>}
        </div>

        {c.cover_image_url && (
          <figure className="vt-fade mt-14 lg:mt-20">
            <div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
              <Image src={c.cover_image_url} alt={c.name} fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" />
            </div>
          </figure>
        )}

        {c.description && (
          <p className="vt-rise mt-20 max-w-[34ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45] lg:mt-28">{c.description}</p>
        )}

        {music.length > 0 && (
          <section className={row}>
            <h2 className="text-[28px] leading-tight">Müzik yönü</h2>
            <ul className="border-t border-[#0E0E10]/15 text-[clamp(20px,1.7vw,28px)]">
              {music.map((m) => <li key={m} className="border-b border-[#0E0E10]/15 py-4">{m}</li>)}
            </ul>
          </section>
        )}

        {atmosphere.length > 0 && (
          <section className={row}>
            <h2 className="text-[28px] leading-tight">Atmosfer</h2>
            <ul className="flex flex-wrap gap-1.5 self-start text-[15px]">
              {atmosphere.map((a) => <li key={a} className="border border-[#0E0E10]/60 px-2.5 py-1">{a}</li>)}
            </ul>
          </section>
        )}

        <section className={row}>
          <h2 className="text-[28px] leading-tight">Enerji seviyesi</h2>
          <div>
            <p className="text-[clamp(32px,5vw,72px)] leading-none">{energy}<span className="text-[#55555B]">/10</span></p>
            <div role="img" aria-label={`Enerji ${energy}/10`} className="mt-6 flex max-w-md gap-1">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className={`h-1.5 flex-1 ${i < energy ? "bg-[#0E0E10]" : "bg-[#0E0E10]/10"}`} />
              ))}
            </div>
          </div>
        </section>

        {IDEAL_FOR[c.category] && (
          <section className={row}>
            <h2 className="text-[28px] leading-tight">Bu konsept için ideal</h2>
            <p className="max-w-[52ch] text-lg leading-relaxed text-[#55555B]">{IDEAL_FOR[c.category]}</p>
          </section>
        )}

        {c.spotify_playlist_url && (
          <section className={row}>
            <h2 lang="en" className="text-[28px] leading-tight">Playlist</h2>
            <iframe
              title={`${c.name} playlist`}
              src={toSpotifyEmbedUrl(c.spotify_playlist_url)}
              width="100%"
              height="352"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl"
            />
          </section>
        )}

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Bu konseptle etkinlik planla</p>
          <p className="mx-auto mt-3 max-w-[48ch] text-[#55555B]">Deneyim planlayıcımızda <strong className="font-medium text-[#0E0E10]">{c.name}</strong> konseptini seçerek başla.</p>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Planlamaya başla</Link>
          <nav aria-label="Konseptler" className={`vt-dim mt-14 flex flex-wrap justify-center gap-x-8 ${label}`}>
            <Link href="/konseptler" className="py-2.5">Tüm konseptler</Link>
          </nav>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
