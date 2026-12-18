import type { Metadata } from "next";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinStrip from "@/components/vitrin/VitrinStrip";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";
import Intro from "@/components/vitrin/Intro";

const title = "noqt events | Etkinlik Tasarımı ve Yönetimi, Kayseri ve Kapadokya";
const description =
  "Kayseri, Nevşehir ve Kapadokya'da düğün, lansman, kurumsal gece ve özel davetleri baştan sona planlıyor ve yönetiyoruz. Müzik kendi kadromuzdan.";

const BASE_URL = process.env.NEXT_PUBLIC_URL ?? "https://www.noqt.events";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: BASE_URL },
  // Paylaşım önizlemesinde ana sayfanın adresi (iç sayfalar kök layout'tan og:url almaz).
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: BASE_URL,
    siteName: "NOQT",
    title,
    description,
    images: [{ url: `${BASE_URL}/noqt-og-v2.jpg`, width: 1200, height: 630, alt: "noqt events" }],
  },
};

export default function Home() {
  return (
    <VitrinPage className="flex h-svh min-h-[560px] flex-col overflow-clip">
      <Intro />
      <VitrinHeader />
      <main className="flex flex-1 flex-col justify-center gap-[clamp(28px,6svh,60px)] pt-20 pb-16">
        <h1 className="px-5 text-center text-[clamp(25px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]">
          <Words>Benzersiz etkinlikler</Words> <br />
          <Words from={2}>tasarlıyor ve yönetiyoruz</Words>
        </h1>
        <VitrinStrip />
      </main>
    </VitrinPage>
  );
}
