import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import { createServiceClient } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Journal — Düğün ve Etkinlik Rehberi",
  description:
    "Kayseri ve Nevşehir'de düğün müziği, DJ seçimi, kına gecesi, after party ve etkinlik organizasyonu hakkında uzman rehberleri.",
  keywords: [
    "kayseri düğün rehberi",
    "nevşehir düğün ipuçları",
    "düğün dj seçimi",
    "kapadokya düğün organizasyonu",
    "kına gecesi müziği",
    "kayseri after party",
  ],
  alternates: { canonical: "https://www.noqt.events/journal" },
};

type Post = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  excerpt: string | null;
  cover_image_url: string | null;
  read_time: string | null;
  published_at: string | null;
};

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
// Bazı kayıtlarda süre "5 dk", bazılarında "5 dk okuma" diye tutuluyor
const readTime = (t: string) => (t.includes("okuma") ? t : `${t} okuma`);
const meta = (p: Post) =>
  [
    p.read_time ? readTime(p.read_time) : null,
    p.published_at ? new Date(p.published_at).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : null,
  ].filter(Boolean).join(" · ");

export default async function Page() {
  const supabase = createServiceClient();
  const { data: posts } = await supabase
    .from("journal_posts")
    .select("id, slug, title, category, excerpt, cover_image_url, color, read_time, is_featured, published_at")
    .eq("is_published", true)
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false });

  const hasPosts = posts && posts.length > 0;
  const featured = hasPosts ? (posts.find((p) => p.is_featured) ?? posts[0]) : null;
  const rest = hasPosts && featured ? posts.filter((p) => p.id !== featured.id) : [];

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <p className={`vt-fade text-center text-[#55555B] ${label}`}>Yazılar</p>
        <h1 className="mt-5 text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Journal</Words></h1>
        <p className="vt-fade mx-auto mt-6 max-w-[44ch] text-center leading-relaxed text-[#55555B]">
          Düğün müziğinden etkinlik tasarımına, mekan rehberlerinden kültür yazılarına. Deneyim dünyasına dair her şey.
        </p>

        {!featured ? (
          <p className="vt-fade py-32 text-center text-[#55555B]">Yeni yazılar yakında burada.</p>
        ) : (
          <>
            <Link href={`/journal/${featured.slug}`} className="vt-fade group mt-16 block lg:mt-24">
              {featured.cover_image_url && (
                <span className="relative mb-8 block aspect-[4/3] overflow-hidden bg-[#E7E7E9] lg:aspect-[16/9]">
                  <Image src={featured.cover_image_url} alt={featured.title} fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                </span>
              )}
              <span className={`block border-t border-[#0E0E10]/15 pt-6 text-[#55555B] ${label}`}>
                {featured.category ?? "Öne çıkan"}
              </span>
              <span className="mt-4 block max-w-[24ch] text-[clamp(28px,3.4vw,58px)] leading-[1.12] tracking-[0.02em] text-balance transition-opacity group-hover:opacity-60">
                {featured.title}
              </span>
              {featured.excerpt && (
                <span className="mt-5 block max-w-[60ch] text-lg leading-relaxed text-[#55555B]">{featured.excerpt}</span>
              )}
              <span className="mt-5 block text-[#55555B]">{meta(featured)}</span>
            </Link>

            {rest.length > 0 && (
              <ul className="mt-24 border-t border-[#0E0E10]/15 lg:mt-36">
                {rest.map((post) => (
                  <li key={post.id} className="vt-rise border-b border-[#0E0E10]/15">
                    <Link href={`/journal/${post.slug}`} className="group grid gap-3 py-8 lg:grid-cols-[1fr_2fr] lg:gap-10 lg:py-10">
                      <span className={`text-[#55555B] ${label}`}>{post.category}</span>
                      <span className="flex items-start justify-between gap-6">
                        <span className="min-w-0">
                          <span className="block text-[clamp(20px,1.9vw,32px)] leading-[1.2] text-balance transition-opacity group-hover:opacity-60">{post.title}</span>
                          {post.excerpt && (
                            <span className="mt-3 line-clamp-2 max-w-[60ch] leading-relaxed text-[#55555B]">{post.excerpt}</span>
                          )}
                          <span className="mt-3 block text-[13px] text-[#55555B]">{meta(post)}</span>
                        </span>
                        {post.cover_image_url && (
                          <span className="relative block aspect-[4/5] w-24 shrink-0 overflow-hidden bg-[#E7E7E9] lg:w-40">
                            <Image src={post.cover_image_url} alt="" fill sizes="(min-width: 1024px) 160px, 96px" className="object-cover" />
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <Link href="/planla" className="inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Teklif al</Link>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
