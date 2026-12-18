import type { Metadata } from "next";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import ArtistCard from "@/components/vitrin/ArtistCard";
import { createServiceClient } from "@/lib/supabase";
import { PERFORMER_TABS, resolveTabId, tabTypes } from "@/lib/performerTypes";
import { ARTIST_COLS, type Artist } from "@/lib/artists";

export const metadata: Metadata = {
  title: "Sanatçılar — DJ, Canlı Müzik, Dans Ekibi",
  description: "Kayseri, Nevşehir ve Kapadokya'daki etkinlikler için DJ'ler, canlı müzik, trio, dans ekipleri ve sunucular. NOQT kadrosuyla tanışın.",
  alternates: { canonical: "https://www.noqt.events/sanatcilar" },
};

type Props = { searchParams: Promise<{ type?: string }> };

async function loadArtists(types: string[]): Promise<Artist[]> {
  const supabase = createServiceClient();
  const query = (sorted: boolean) => {
    let q = supabase.from("dj_profiles").select(ARTIST_COLS).eq("is_active", true).eq("application_status", "approved").in("performer_type", types);
    if (sorted) q = q.order("sort_order", { ascending: true });
    return q.order("created_at", { ascending: true });
  };
  // sort_order kolonu yoksa eski sıralamaya düş
  let { data, error } = await query(true);
  if (error) ({ data, error } = await query(false));
  return (data as Artist[] | null) ?? [];
}

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

export default async function Page({ searchParams }: Props) {
  const { type } = await searchParams;
  // Eski ?type=artist|grup|orkestra linkleri birleşik sekmeye çözülür
  const active = resolveTabId(type && type !== "all" ? type : "dj");
  const artists = await loadArtists(tabTypes(active));

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <h1 className="text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Sanatçılar</Words></h1>
        <nav aria-label="Sanatçı türleri" className={`vt-fade vt-dim mt-8 flex flex-wrap justify-center gap-x-6 ${label}`}>
          {PERFORMER_TABS.map((t) => (
            <Link key={t.id} href={t.id === "dj" ? "/sanatcilar" : `/sanatcilar?type=${t.id}`} scroll={false} aria-current={t.id === active ? "page" : undefined}
              className="py-2.5 text-[#0E0E10]/45 aria-[current=page]:text-[#0E0E10] aria-[current=page]:underline aria-[current=page]:underline-offset-[6px]">
              {t.label}
            </Link>
          ))}
        </nav>

        {artists.length === 0 ? (
          <p className="vt-fade py-32 text-center text-[#55555B]">Bu türde şu an sanatçı listelenmiyor.</p>
        ) : (
          <ul className="mt-16 grid grid-cols-2 gap-x-3 gap-y-12 lg:mt-24 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-20">
            {artists.map((a, i) => (
              <li key={a.id} className="vt-fade">
                <ArtistCard artist={a} eager={i < 3} />
              </li>
            ))}
          </ul>
        )}

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Hangi isim size uygun, emin değil misiniz? Etkinliğinizi anlatın, birlikte seçelim.</p>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Teklif al</Link>
          <nav aria-label="Sanatçılar için" className={`vt-dim mt-14 flex flex-wrap justify-center gap-x-8 ${label}`}>
            <Link href="/basvuru/sanatci" className="py-2.5">Sanatçı başvurusu</Link>
            <a href="https://www.noqta.club/academy" target="_blank" rel="noopener noreferrer" className="py-2.5">DJ eğitimi — noqta.club ↗</a>
          </nav>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
