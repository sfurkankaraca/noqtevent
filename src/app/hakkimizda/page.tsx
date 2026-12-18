import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import { EXPERTISE } from "@/lib/vitrin";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "noqt events, Kayseri, Nevşehir ve Kapadokya'da düğün, kurumsal gece, lansman ve özel davetleri baştan sona tasarlayan ve yöneten etkinlik ekibidir.",
  alternates: { canonical: "https://www.noqt.events/hakkimizda" },
};

const PRINCIPLES = [
  { title: "Tek ekip", text: "Fikirden kapanışa aynı ekip. Mekân, dekor, teknik ve müzik için ayrı ayrı kimseyi aramazsınız." },
  { title: "Az ama doğru", text: "Her şeyi eklemeyiz. Geceye hizmet etmeyen ne varsa çıkarırız." },
  { title: "Müzik içeriden", text: "DJ ve müzisyenler kendi kadromuzdan. Gecenin ritmini programla birlikte kurarız." },
];
const FACTS = [
  { value: "2025", label: "Kuruluş" },
  { value: "35", label: "İlk yıl etkinlik" },
  { value: "50+", label: "Partner" },
];
const row = "mt-28 grid gap-10 lg:mt-44 lg:grid-cols-[1fr_2fr]";

export default function AboutPage() {
  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <h1 className="mx-auto max-w-[24ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance">
          <Words>İyi bir gece, görünmeyen bir plandır</Words>
        </h1>
        <figure className="vt-fade mt-14 lg:mt-20">
          <div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
            <Image src="/vitrin/s-sofra.jpg" alt="" fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" style={{ objectPosition: "50% 42%" }} />
          </div>
          <figcaption className="mt-3 text-[13px] text-[#66666C]">Temsili görsel</figcaption>
        </figure>

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">Nasıl çalışıyoruz</h2>
          <ul className="space-y-12">
            {PRINCIPLES.map((p) => (
              <li key={p.title}>
                <h3 className="text-[clamp(24px,2.4vw,40px)] leading-tight">{p.title}</h3>
                <p className="mt-3 max-w-[52ch] text-lg leading-relaxed text-[#55555B]">{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">Uzmanlıklar</h2>
          <ul className="vt-dim border-t border-[#0E0E10]/15 text-[clamp(22px,2.4vw,40px)] leading-tight">
            {EXPERTISE.map((e) => (
              <li key={e.title} className="border-b border-[#0E0E10]/15">
                <Link href={e.href} className="block py-5">{e.title}</Link>
              </li>
            ))}
          </ul>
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

        <p className="mt-28 text-center lg:mt-44">
          <Link href="/iletisim" className="text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Tanışalım</Link>
        </p>
        <p className="mt-10 text-center text-[#55555B]">
          DJ eğitimi ve topluluk için <a href="https://www.noqta.club" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">noqta.club</a>
        </p>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
