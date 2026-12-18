"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import {
  initialData,
  type PlannerData,
} from "./PlannerStore";
import { getArtistFeeRange, estimateFeeRangeAcrossArtists, formatFeeRange, type FeeRange } from "@/lib/artistPricing";
import Step1EventType from "./steps/Step1EventType";
import Step2Guests from "./steps/Step3Guests";
import Step3EventSections from "./steps/StepEventSections";
import Step4Moments from "./steps/StepMoments";
import Step5Venue from "./steps/Step5Venue";
import Step6Services from "./steps/Step6Services";
import Step7Recommendations from "./steps/Step9Recommendations";
import Step8Contact from "./steps/Step10Contact";
import { label, primary } from "./steps/ui";

const TOTAL_STEPS = 8;

const LIVE_PERFORMER_TYPES = ["artist", "trio", "grup", "bando", "orkestra"];

const stepTitles = [
  "Ne planlıyorsun?",
  "Hangi hizmetlere ihtiyacın var?",
  "Misafirlerin kim?",
  "Gecenin müzik konseptlerine karar verelim",
  "Önemli anlarını planla",
  "Mekanın var mı?",
  "Senin için hazırladık",
  "Deneyim taslağın hazır",
];

type Dj = {
  id: string; name: string; bio: string | null; performer_type: string | null;
  speciality: string | null; city: string | null; photo_url: string | null;
  photos?: string[] | null; focal_points?: Record<string, { x: number; y: number }> | null;
  instagram_url: string | null; spotify_url: string | null; website_url: string | null;
  soundcloud_url: string | null; mixcloud_url?: string | null; youtube_url?: string | null;
  preview_video_url?: string | null; concept_tags: string[] | null;
  base_fee_min?: number | null; base_fee_max?: number | null;
  event_type_fees?: Record<string, FeeRange> | null;
};

type Venue = {
  id: string; business_name: string; description: string | null;
  category: string[] | null; city: string | null;
  logo_url: string | null; photos: string[] | null;
  instagram_url: string | null; website_url: string | null;
};

export default function PlannerWizard({ conceptCovers = {}, activeSlugs, djs = [], venues = [] }: { conceptCovers?: Record<string, string>; activeSlugs?: string[]; djs?: Dj[]; venues?: Venue[] }) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<PlannerData>(initialData);
  const [direction, setDirection] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [availabilityWarning, setAvailabilityWarning] = useState(false);

  const update = (partial: Partial<PlannerData>) =>
    setData((d) => ({ ...d, ...partial }));

  const next = () => {
    setDirection(1);
    setStep((s) => {
      const target = Math.min(s + 1, TOTAL_STEPS);
      if (target !== s) {
        trackEvent("planner_step", { step: target, title: stepTitles[target - 1] ?? "" });
      }
      return target;
    });
  };

  const prev = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  const progress = ((step - 1) / (TOTAL_STEPS - 1)) * 100;

  // Bütçe tahmini: bir sanatçı seçildiyse onun kaşesi; seçilmediyse karşılama/ana kutlamada
  // seçilen DJ/Canlı Müzik tercihine göre daraltılmış sanatçı havuzunun aralığı
  const feeRange: FeeRange | null = (() => {
    if (!data.eventType) return null;
    const selectedDj = data.selectedDjIds?.length
      ? djs.find((d) => data.selectedDjIds.includes(d.id))
      : null;
    if (selectedDj) return getArtistFeeRange(selectedDj, data.eventType);

    const modes = [data.eventSections.karsilama.performanceMode, data.eventSections.anaKutlama.performanceMode]
      .filter((m): m is "dj" | "live" => m === "dj" || m === "live");
    const pool = modes.length === 0
      ? djs
      : djs.filter((d) => modes.some((m) =>
          m === "dj" ? d.performer_type === "dj" : LIVE_PERFORMER_TYPES.includes(d.performer_type ?? "")
        ));
    return estimateFeeRangeAcrossArtists(pool, data.eventType);
  })();

  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d > 0 ? 48 : -48 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d > 0 ? -48 : 48 }),
  };

  const openPdf = () => {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    window.open(`/planla/ozet?d=${encodeURIComponent(encoded)}`, "_blank");
  };

  if (submitted) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-5 pt-32 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-xl text-center"
        >
          <h2 className="text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]">Mükemmel!</h2>
          <p className="mt-5 text-lg leading-relaxed text-[#55555B]">
            Deneyim taslağın oluşturuldu. En kısa sürede seninle iletişime
            geçeceğiz, {data.name}.
          </p>
          {availabilityWarning && (
            <p role="status" className="mt-8 border-y border-[#0E0E10]/15 py-5 leading-relaxed">
              Belirttiğin tarihte müsaitliğimiz sınırlı görünüyor. Sana en kısa sürede ulaşıp alternatif seçenekleri birlikte değerlendireceğiz.
            </p>
          )}
          <p className="mt-5 text-[#55555B]">
            {data.email} adresine bir özet gönderdik.
          </p>

          {/* PDF indir */}
          <div className="mt-14 border-t border-[#0E0E10]/15 pt-8 text-left">
            <p className={label}>Etkinlik Deneyim Taslağı</p>
            <p className="mt-2 text-[#55555B]">Müzik akışı, konseptler ve hizmet talepleri</p>
            <p className="mt-4 leading-relaxed text-[#55555B]">
              Taslağını PDF olarak indir. Düğün salonu veya organizatörünle paylaşabilir, referans olarak kullanabilirsin.
            </p>
            <button type="button" onClick={openPdf} className={`mt-8 w-full ${primary}`}>
              <span lang="en">PDF</span>&nbsp;İndir
            </button>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col overflow-x-clip px-5 pt-28 pb-24 lg:pt-36">
      {/* İlerleme */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prev}
          className={`min-h-11 cursor-pointer text-[#55555B] transition-colors hover:text-[#0E0E10] ${label} ${
            step === 1 ? "invisible" : ""
          }`}
        >
          Geri
        </button>
        <span className={`${label} tabular-nums text-[#55555B]`} aria-label={`Adım ${step} / ${TOTAL_STEPS}`}>
          {step} / {TOTAL_STEPS}
        </span>
      </div>
      <div className="h-px bg-[#0E0E10]/15" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step} aria-label="İlerleme">
        <motion.div
          className="h-px bg-[#0E0E10]"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: "easeInOut" }}
        />
      </div>

      {/* Bütçe tahmini */}
      {feeRange && (
        <p className="mt-5 text-[#55555B]">
          Tahmini bütçe: <span className="tabular-nums text-[#0E0E10]">{formatFeeRange(feeRange)}</span>
        </p>
      )}

      {/* Adım içeriği */}
      <div className="flex flex-1 flex-col pt-14 lg:pt-20">
        <motion.p
          key={`label-${step}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`text-center text-[#55555B] ${label}`}
        >
          Adım {step}
        </motion.p>

        <motion.h1
          key={`title-${step}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto mt-5 mb-12 max-w-[22ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance lg:mb-16"
        >
          {stepTitles[step - 1]}
        </motion.h1>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="min-w-0 flex-1"
          >
            {step === 1 && (
              <Step1EventType data={data} update={update} onNext={next} />
            )}
            {step === 2 && (
              <Step6Services data={data} update={update} onNext={next} />
            )}
            {step === 3 && (
              <Step2Guests data={data} update={update} onNext={next} />
            )}
            {step === 4 && (
              <Step3EventSections data={data} update={update} onNext={next} conceptCovers={conceptCovers} activeSlugs={activeSlugs} djs={djs} />
            )}
            {step === 5 && (
              <Step4Moments data={data} update={update} onNext={next} />
            )}
            {step === 6 && (
              <Step5Venue data={data} update={update} onNext={next} />
            )}
            {step === 7 && (
              <Step7Recommendations data={data} onNext={next} activeSlugs={activeSlugs} djs={djs} venues={venues} conceptCovers={conceptCovers} />
            )}
            {step === 8 && (
              <Step8Contact
                data={data}
                update={update}
                onSubmit={(warning?: boolean) => {
                  if (warning) setAvailabilityWarning(true);
                  trackEvent("lead_submit", { source: "planner" });
                  trackEvent("planner_complete", {
                    eventType: data.eventType || "belirtilmedi",
                    guestCount: data.guestCount || "belirtilmedi",
                    availabilityWarning: Boolean(warning),
                  });
                  setSubmitted(true);
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}
