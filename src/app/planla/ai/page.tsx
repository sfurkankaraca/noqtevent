import type { Metadata } from "next";
import VitrinHeader from "@/components/vitrin/VitrinHeader";
import VitrinPage from "@/components/vitrin/VitrinPage";
import ConciergeWizard from "./ConciergeWizard";
import { buildMonthOptions } from "@/lib/concierge";

// Server Action'lar (runConcierge içindeki AI çağrısı dahil) için zaman aşımı.
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "AI ile Planla — Saniyeler İçinde Kişisel Etkinlik Önerisi",
  description:
    "Birkaç soruya cevap ver, hayalindeki atmosferi anlat — etkinliğine özel konsept önerilerini ve deneyim taslağını saniyeler içinde al.",
  alternates: { canonical: "https://www.noqt.events/planla/ai" },
};

export default function PlanlaAiPage() {
  // Ay seçenekleri sunucuda üretilir ki istemci/sunucu saat farkı doğrulamayı bozmasın.
  const monthOptions = buildMonthOptions();

  return (
    <VitrinPage>
      <VitrinHeader />
      <ConciergeWizard monthOptions={monthOptions} />
    </VitrinPage>
  );
}
