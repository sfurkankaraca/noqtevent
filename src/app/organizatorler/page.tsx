import Link from "next/link";
import type { Metadata } from "next";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import ArtistsClient from "@/components/sections/ArtistsClient";
import { createServiceClient } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Organizatörler İçin — Kulüp, Festival & Kurumsal",
  description: "Kulüp geceleri, festivaller ve kurumsal etkinlikler için DJ ve sanatçı rezervasyonu. Kadromuzu inceleyin, formu doldurun, 48 saatte geri dönüyoruz.",
  alternates: { canonical: "https://www.noqt.events/organizatorler" },
};

const STEPS = [
  {
    n: "01",
    title: "Sanatçıyı seçin",
    desc: "Kadromuzu inceleyin, dinleyin ve etkinliğinize uygun sanatçıyı belirleyin.",
  },
  {
    n: "02",
    title: "Rezervasyon formu",
    desc: "\"Bu sanatçıyla planla\" butonuyla teknik, lojistik ve bütçe bilgilerini iletin.",
  },
  {
    n: "03",
    title: "48 saat içinde teklif",
    desc: "Ekibimiz sizi arar, detayları netleştirir; sözleşme ve ödeme planı sunarız.",
  },
];

const TRUST = [
  { value: "50+", label: "Tamamlanan etkinlik" },
  { value: "48s", label: "Ortalama geri dönüş" },
  { value: "Sözleşmeli", label: "Her rezervasyon" },
];

export default async function OrganizatorlerPage() {
  const supabase = createServiceClient();

  const { data: rawDjs, error } = await supabase
    .from("dj_profiles")
    .select(
      "id, name, bio, photo_url, photos, focal_points, concept_tags, soundcloud_url, mixcloud_url, youtube_url, instagram_url, spotify_url, website_url, performer_type, city, speciality, preview_video_url, videos, youtube_links"
    )
    .eq("is_active", true)
    .eq("application_status", "approved")
    .order("created_at", { ascending: true });

  const djs = error || !rawDjs ? [] : rawDjs;

  return (
    <>
      <Navigation />
      <main>
        {/* B2B Hero */}
        <section className="bg-foreground text-background pt-32 pb-20 lg:pt-40 lg:pb-28">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-3xl">
              <span className="text-xs tracking-[0.25em] uppercase text-background/40 font-medium">
                Kulüp · Festival · Kurumsal
              </span>
              <h1
                className="text-5xl lg:text-7xl mt-6 text-background leading-[1.05] tracking-tight"
                style={{ fontFamily: "var(--font-instrument-serif, Georgia, serif)", fontWeight: 400 }}
              >
                Profesyonel etkinlikler için{" "}
                <em className="italic opacity-70">doğru kadro.</em>
              </h1>
              <p className="mt-8 text-lg text-background/60 leading-relaxed max-w-xl">
                DJ, live act, B2B performans — kadromuzu inceleyin, rezervasyon formunu doldurun. Sözleşme, teknik rider ve ödeme planı dahil.
              </p>

              <div className="flex flex-wrap gap-4 mt-12">
                <a
                  href="#kadro"
                  className="inline-flex items-center gap-2 bg-background text-foreground px-7 py-4 rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Kadroyu İncele
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M8 3v10M4 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
                <Link
                  href="/iletisim"
                  className="inline-flex items-center gap-2 border border-background/20 text-background px-6 py-4 rounded-full text-sm font-medium hover:bg-background/10 transition-colors"
                >
                  Bize yazın
                </Link>
              </div>
            </div>

            {/* Trust stats */}
            <div className="flex flex-wrap items-center gap-x-10 gap-y-5 mt-16 pt-12 border-t border-background/10">
              {TRUST.map((t, i) => (
                <div key={i} className="flex items-center gap-10">
                  {i > 0 && <div className="h-8 w-px bg-background/15 hidden sm:block" />}
                  <div>
                    <div
                      className="text-3xl text-background leading-none"
                      style={{ fontFamily: "var(--font-instrument-serif, Georgia, serif)", fontWeight: 400 }}
                    >
                      {t.value}
                    </div>
                    <div className="mt-1.5 text-xs tracking-[0.15em] uppercase text-background/40">{t.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-20 lg:py-28 bg-[oklch(0.975_0.006_80)]">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <span className="text-xs tracking-[0.25em] uppercase text-muted-foreground font-medium">
              Nasıl Çalışır
            </span>
            <div className="grid lg:grid-cols-3 gap-8 mt-10">
              {STEPS.map((s) => (
                <div key={s.n} className="flex gap-5">
                  <span
                    className="text-5xl text-foreground/10 leading-none shrink-0 mt-1"
                    style={{ fontFamily: "var(--font-instrument-serif, Georgia, serif)" }}
                  >
                    {s.n}
                  </span>
                  <div>
                    <h3 className="font-medium text-foreground mb-2">{s.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Artist roster */}
        <section id="kadro" className="py-4 bg-background">
          <ArtistsClient djs={djs} activeType="dj" />
        </section>

        {/* CTA */}
        <section className="py-24 lg:py-32 bg-foreground text-background text-center">
          <div className="max-w-2xl mx-auto px-6 lg:px-8">
            <span className="text-xs tracking-[0.25em] uppercase text-background/40 font-medium">
              Başlayalım
            </span>
            <h2
              className="text-4xl lg:text-5xl mt-5 text-background leading-[1.1]"
              style={{ fontFamily: "var(--font-instrument-serif, Georgia, serif)", fontWeight: 400 }}
            >
              Etkinlik tarihiniz belli mi?{" "}
              <em className="italic opacity-70">Hemen ayırtın.</em>
            </h2>
            <p className="mt-6 text-background/55 text-lg leading-relaxed">
              Popüler hafta sonları için müsaitlik kısıtlıdır. Kadromuzu inceleyip rezervasyon formunu doldurun, 48 saat içinde geri dönüyoruz.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
              <a
                href="#kadro"
                className="inline-flex items-center gap-2 bg-background text-foreground px-7 py-4 rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Kadroyu İncele
              </a>
              <Link
                href="/iletisim"
                className="inline-flex items-center gap-2 border border-background/20 text-background px-6 py-4 rounded-full text-sm font-medium hover:bg-background/10 transition-colors"
              >
                Bize yazın
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
