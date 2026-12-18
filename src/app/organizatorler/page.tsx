import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import ArtistCard from "@/components/vitrin/ArtistCard";
import { createServiceClient } from "@/lib/supabase";
import { ARTIST_COLS, type Artist } from "@/lib/artists";

export const metadata: Metadata = {
  title: "Organizatörler İçin — Kulüp, Festival & Kurumsal",
  description: "Kulüp geceleri, festivaller ve kurumsal etkinlikler için DJ ve sanatçı rezervasyonu. Kadromuzu inceleyin, formu doldurun, 48 saatte geri dönüyoruz.",
  alternates: { canonical: "https://www.noqt.events/organizatorler" },
};

const STEPS = [
  { title: "Sanatçıyı seçin", text: "Kadromuzu inceleyin, dinleyin ve etkinliğinize uygun sanatçıyı belirleyin." },
  { title: "Rezervasyon formu", text: "“Bu sanatçıyla planla” bağlantısıyla teknik, lojistik ve bütçe bilgilerini iletin." },
  { title: "48 saat içinde teklif", text: "Ekibimiz sizi arar, detayları netleştirir; sözleşme ve ödeme planı sunarız." },
];
const FACTS = [
  { value: "50+", label: "Tamamlanan etkinlik" },
  { value: "48 sa", label: "Ortalama geri dönüş" },
  { value: "%100", label: "Sözleşmeli rezervasyon" },
];
const row = "mt-28 grid gap-10 lg:mt-44 lg:grid-cols-[1fr_2fr]";
const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

async function loadDjs(): Promise<Artist[]> {
  const supabase = createServiceClient();
  const query = (sorted: boolean) => {
    let q = supabase.from("dj_profiles").select(ARTIST_COLS).eq("is_active", true).eq("application_status", "approved").eq("performer_type", "dj");
    if (sorted) q = q.order("sort_order", { ascending: true });
    return q.order("created_at", { ascending: true });
  };
  let { data, error } = await query(true);
  if (error) ({ data, error } = await query(false));
  return (data as Artist[] | null) ?? [];
}

export default async function OrganizatorlerPage() {
  const djs = await loadDjs();

  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <p className={`vt-fade text-center ${label} text-[#55555B]`}>Kulüp · Festival · Kurumsal</p>
        <h1 className="mx-auto mt-5 max-w-[22ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance">
          <Words>Profesyonel etkinlikler için doğru kadro</Words>
        </h1>
        <p className="vt-fade mx-auto mt-6 max-w-[48ch] text-center text-lg leading-relaxed text-[#55555B]">
          DJ, live act ve B2B performans. Sözleşme, teknik rider ve ödeme planı dahil.
        </p>
        <nav aria-label="Organizatörler için" className={`vt-fade vt-dim mt-8 flex justify-center gap-x-8 ${label}`}>
          <a href="#kadro" className="py-2.5">Kadroyu incele</a>
          <Link href="/iletisim" className="py-2.5">Bize yazın</Link>
        </nav>

        <figure className="vt-fade mt-14 lg:mt-20">
          <div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
            <Image src="/vitrin/k-sahne.jpg" alt="noqt sahnesinde DJ ve sunucu" fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" style={{ objectPosition: "50% 45%" }} />
          </div>
        </figure>

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">Nasıl çalışır</h2>
          <ol className="space-y-12">
            {STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[3ch_1fr] gap-4">
                <span className="text-[clamp(24px,2.4vw,40px)] leading-tight text-[#0E0E10]/30">{i + 1}</span>
                <div>
                  <h3 className="text-[clamp(24px,2.4vw,40px)] leading-tight">{s.title}</h3>
                  <p className="mt-3 max-w-[52ch] text-lg leading-relaxed text-[#55555B]">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">Kısaca</h2>
          <dl className="grid grid-cols-3 gap-4">
            {FACTS.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-2 text-[#55555B]">{f.label}</dt>
                <dd className="text-[clamp(32px,5vw,72px)] leading-none">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="kadro" className="mt-28 scroll-mt-28 lg:mt-44">
          <h2 className="vt-rise text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]">Kadro</h2>
          {djs.length === 0 ? (
            <p className="vt-fade py-24 text-center text-[#55555B]">Kadro şu an listelenmiyor.</p>
          ) : (
            <ul className="mt-14 grid grid-cols-2 gap-x-3 gap-y-12 lg:mt-20 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-20">
              {djs.map((a) => (
                <li key={a.id} className="vt-fade"><ArtistCard artist={a} /></li>
              ))}
            </ul>
          )}
        </section>

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[32ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Etkinlik tarihiniz belli mi? Popüler hafta sonları için müsaitlik kısıtlı. 48 saat içinde dönüyoruz.</p>
          <Link href="/iletisim" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Hemen ayırtın</Link>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
