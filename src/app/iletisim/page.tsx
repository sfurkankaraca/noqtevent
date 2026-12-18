import type { Metadata } from "next";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinFooter from "@/components/vitrin/VitrinFooter";
import ContactForm from "@/components/vitrin/ContactForm";
import VitrinPage from "@/components/vitrin/VitrinPage";
import Words from "@/components/vitrin/Words";

export const metadata: Metadata = {
  title: "İletişim",
  description: "Düğün, kurumsal gece, lansman ve özel davetleriniz için noqt events ile iletişime geçin. Kayseri, Nevşehir ve Kapadokya.",
  alternates: { canonical: "https://www.noqt.events/iletisim" },
};

export default function Page() {
  return (
    <VitrinPage>
      <VitrinHeader />
      <main className="px-5 pt-36 lg:px-[8vw] lg:pt-44">
        <h1 className="text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]"><Words>Etkinliğinizi anlatın</Words></h1>
        <p className="vt-fade mt-4 text-center text-[#55555B]">24 saat içinde dönüyoruz. Telefon: <a href="tel:+905447335514" className="whitespace-nowrap text-[#0E0E10] underline underline-offset-4">0544 733 55 14</a></p>
        <div className="vt-fade"><ContactForm /></div>
      </main>
      <VitrinFooter />
    </VitrinPage>
  );
}
