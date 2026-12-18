import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";

export const metadata: Metadata = {
  title: "Düğün Salonları ile Ortaklık",
  description:
    "Kayseri ve Nevşehir düğün salonları için NOQT ortaklık programı. Misafirlerinize en iyi müzik deneyimini önerin, siz de avantajlardan yararlanın.",
  alternates: { canonical: "https://www.noqt.events/salonlar" },
};

const BENEFITS = [
  { title: "Müşterinizin güveni", text: "“Müziği de biliriz” diyerek noqt'u önerdiğinizde müşteriniz her şeyin koordineli olduğunu hisseder. Salonunuzun değeri artar." },
  { title: "Sıcak müşteri kaynağı", text: "noqt üzerinden rezervasyon yapan çiftlere mekânınızı öneriyoruz. İki taraflı referans, herkese kazandırır." },
  { title: "Sahne hazırlığı bizden", text: "DJ kurulumu, ses sistemi, teknik rider. Hepsi koordineli, salonunuzda aksaklık yaşanmaz." },
  { title: "Tek iletişim noktası", text: "Her çiftle ayrı ayrı müzik koordinasyonu yerine tek temas noktası. Zamanınızı verimli kullanın." },
];
const STEPS = [
  { title: "İletişime geçin", text: "İletişim formuyla salonunuzu tanıtın. Ücretsiz, bağlayıcılığı yok." },
  { title: "Ortaklık anlaşması", text: "Karşılıklı referans modeli kuruyoruz. Salonunuz noqt'u önerir, biz de müşterilere salonunuzu tanıtırız." },
  { title: "Birlikte çalışıyoruz", text: "Etkinlik günü sahne kurulumu, teknik detaylar ve koordinasyon bizden. Siz misafirlerinizle ilgilenin." },
];
const row = "mt-28 grid gap-10 lg:mt-44 lg:grid-cols-[1fr_2fr]";
const label = "text-[13px] font-medium uppercase tracking-[0.03em]";
const mail = "mailto:booking@noqt.events?subject=Salon%20Ortakl%C4%B1%C4%9F%C4%B1";

export default function SalonlarPage() {
  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <p className={`vt-fade text-center ${label} text-[#55555B]`}>Otel ve salon ortaklığı</p>
        <h1 className="mx-auto mt-5 max-w-[22ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance">
          <Words>Misafirlerinize en iyi müzik deneyimini önerin</Words>
        </h1>
        <p className="vt-fade mx-auto mt-6 max-w-[48ch] text-center text-lg leading-relaxed text-[#55555B]">
          Salonunuzdaki her düğünde müzik koordinasyonu eksiksiz olsun. Hem müşteriniz hem siz kazanın.
        </p>
        <nav aria-label="Salonlar için" className={`vt-fade vt-dim mt-8 flex justify-center gap-x-8 ${label}`}>
          <Link href="/iletisim" className="py-2.5">İletişime geçin</Link>
          <a href={mail} className="py-2.5">E-posta gönderin</a>
        </nav>

        <figure className="vt-fade mt-14 lg:mt-20">
          <div className="relative aspect-[4/3] bg-[#E7E7E9] lg:aspect-[16/9]">
            <Image src="/vitrin/p-bahce.jpg" alt="" fill preload sizes="(min-width: 1024px) 84vw, 100vw" className="object-cover" style={{ objectPosition: "50% 55%" }} />
          </div>
          <figcaption className="mt-3 text-[13px] text-[#66666C]">Temsili görsel</figcaption>
        </figure>

        <section className={`vt-rise ${row}`}>
          <h2 className="text-[28px] leading-tight">İki taraf kazanır</h2>
          <ul className="space-y-12">
            {BENEFITS.map((b) => (
              <li key={b.title}>
                <h3 className="text-[clamp(24px,2.4vw,40px)] leading-tight">{b.title}</h3>
                <p className="mt-3 max-w-[52ch] text-lg leading-relaxed text-[#55555B]">{b.text}</p>
              </li>
            ))}
          </ul>
        </section>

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

        <section className="vt-rise mt-32 text-center lg:mt-48">
          <p className="mx-auto max-w-[30ch] text-[clamp(20px,1.7vw,28px)] leading-[1.45]">Kayseri, Nevşehir ve Kapadokya&apos;daki otel ve salonlarla çalışıyoruz.</p>
          <Link href="/iletisim" className="mt-8 inline-block text-[clamp(34px,5vw,72px)] leading-tight underline decoration-1 underline-offset-[0.14em] transition-opacity hover:opacity-50">Salonunuzu ekleyin</Link>
        </section>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
