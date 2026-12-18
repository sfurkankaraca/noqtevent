import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import Markdown from "@/components/vitrin/Markdown";
import { createServiceClient } from "@/lib/supabase";
import { safeJsonLd } from "@/lib/jsonLd"; // Bulgu 9: </script> kaçışı

type Props = { params: Promise<{ slug: string }> };

const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
// Bazı kayıtlarda süre "5 dk", bazılarında "5 dk okuma" diye tutuluyor
const readTime = (t: string) => (t.includes("okuma") ? t : `${t} okuma`);

const BASE = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createServiceClient();
  const { data: p } = await supabase
    .from("journal_posts")
    .select("title, excerpt, cover_image_url, published_at, category")
    .eq("slug", slug)
    .single();
  if (!p) return { title: "Yazı Bulunamadı" };
  return {
    title: p.title,
    description: p.excerpt ?? undefined,
    keywords: [
      "kayseri düğün dj", "nevşehir düğün dj", "kapadokya düğün müziği",
      p.category ?? "düğün müziği",
    ],
    openGraph: {
      type: "article",
      title: p.title,
      description: p.excerpt ?? undefined,
      url: `${BASE}/journal/${slug}`,
      images: p.cover_image_url ? [{ url: p.cover_image_url }] : [],
      publishedTime: p.published_at ?? undefined,
      locale: "tr_TR",
      siteName: "NOQT Journal",
    },
    alternates: { canonical: `${BASE}/journal/${slug}` },
  };
}

export default async function JournalPostPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createServiceClient();
  const { data: post } = await supabase
    .from("journal_posts")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (!post) notFound();

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt ?? undefined,
    url: `${BASE}/journal/${slug}`,
    image: post.cover_image_url ?? undefined,
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    author: { "@type": "Organization", name: "NOQT", url: BASE },
    publisher: {
      "@type": "Organization",
      name: "NOQT",
      logo: { "@type": "ImageObject", url: `${BASE}/noqt-logo-transparent.png` },
    },
    inLanguage: "tr",
    keywords: ["kayseri düğün dj", "nevşehir düğün dj", "kapadokya", post.category].filter(Boolean).join(", "),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE },
      { "@type": "ListItem", position: 2, name: "Journal", item: `${BASE}/journal` },
      { "@type": "ListItem", position: 3, name: post.title, item: `${BASE}/journal/${slug}` },
    ],
  };

  const date = post.published_at
    ? new Date(post.published_at).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <VitrinPage>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <header className="text-center">
          <p className={`vt-fade vt-dim text-[#55555B] ${label}`}>
            <Link href="/journal" className="py-2.5">Journal</Link>
            {post.category && <><span aria-hidden className="mx-2">/</span>{post.category}</>}
          </p>
          <h1 className="mx-auto mt-5 max-w-[26ch] text-[clamp(28px,3.2vw,56px)] leading-[1.15] tracking-[0.02em] text-balance">
            <Words>{post.title}</Words>
          </h1>
          {(post.read_time || date) && (
            <p className="vt-fade mt-6 text-[#55555B]">
              {[post.read_time ? readTime(post.read_time) : null, date].filter(Boolean).join(" · ")}
            </p>
          )}
        </header>

        {post.cover_image_url && (
          <figure className="vt-fade mt-14 lg:mt-20">
            <div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
              <Image src={post.cover_image_url} alt={post.title} fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" />
            </div>
          </figure>
        )}

        <article className="vt-fade mx-auto mt-16 max-w-[65ch] lg:mt-24">
          {post.excerpt && !post.content && (
            <p className="text-[clamp(19px,1.5vw,24px)] leading-[1.6] text-[#55555B]">{post.excerpt}</p>
          )}
          {post.content && <Markdown source={post.content} />}
        </article>

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Etkinliğini planlamaya hazır mısın?</p>
          <p className="mx-auto mt-3 max-w-[48ch] text-[#55555B]">Deneyim planlayıcısını kullan, sana özel teklif alalım.</p>
          <Link href="/planla" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Planlamaya başla</Link>
          <nav aria-label="Journal" className={`vt-dim mt-14 flex flex-wrap justify-center gap-x-8 ${label}`}>
            <Link href="/journal" className="py-2.5">Tüm yazılar</Link>
            <Link href="/konseptler" className="py-2.5">Konseptler</Link>
          </nav>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
