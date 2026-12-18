"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { EVENT_TYPES } from "@/components/planner/PlannerStore";
import {
  GUEST_RANGES,
  CITIES,
  VENUE_STATUS,
  BUDGET_LEVELS,
  type ConciergeInput,
} from "@/lib/concierge";
import { runConcierge, submitConciergeInquiry, type ConciergeResult } from "./actions";

const TOTAL_STEPS = 5;

const STEP_TITLES = [
  "Ne planlıyorsun?",
  "Birkaç hızlı detay",
  "Hayalindeki atmosferi anlat",
  "Sana özel deneyim önerin",
  "Taslağını bize gönder",
];

type MonthOption = { id: string; label: string };

// Vitrin dili: köşesiz, gölgesiz; seçim siyah dolgu, alanlar alt çizgili
const smallCaps = "text-[13px] font-medium uppercase tracking-[0.03em]";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0E10]";
const chip = `min-h-11 cursor-pointer border px-4 py-2.5 text-left text-[15px] transition-colors ${focusRing}`;
const chipOn = "border-[#0E0E10] bg-[#0E0E10] text-[#FAFAFB]";
const chipOff = "border-[#0E0E10]/20 text-[#0E0E10] hover:border-[#0E0E10]/60";
const inputCls =
  "mt-2 w-full rounded-none border-0 border-b border-[#0E0E10]/25 bg-transparent px-0 py-3 text-base text-[#0E0E10] placeholder:text-[#0E0E10]/35 transition-colors focus:border-[#0E0E10] focus:outline-none focus:ring-0";
const fieldLabel = `block ${smallCaps} text-[#55555B]`;
const primaryBtn = `w-full cursor-pointer bg-[#0E0E10] py-4 text-[15px] text-[#FAFAFB] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-25 ${focusRing}`;
const ease = [0.645, 0.045, 0.355, 1] as const;

function ChipGroup<T extends { id: string; label: string }>({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: readonly T[];
  value: string;
  onSelect: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className={`${smallCaps} text-[#55555B]`}>{label}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(opt.id)}
              className={`${chip} ${selected ? chipOn : chipOff}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Yükleme göstergesi: tek ince çizgi, renk yok. */
function LoadingLine() {
  const reduce = useReducedMotion();
  return (
    <span aria-hidden className="block h-px w-full overflow-hidden bg-[#0E0E10]/10">
      {reduce ? (
        <span className="block h-full w-1/3 bg-[#0E0E10]" />
      ) : (
        <motion.span
          className="block h-full w-1/3 bg-[#0E0E10]"
          initial={{ x: "-100%" }}
          animate={{ x: "300%" }}
          transition={{ duration: 1.4, repeat: Infinity, ease }}
        />
      )}
    </span>
  );
}

export default function ConciergeWizard({ monthOptions }: { monthOptions: MonthOption[] }) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [input, setInput] = useState<ConciergeInput>({
    eventType: "",
    month: "",
    guestRange: "",
    city: "",
    venueStatus: "",
    budgetLevel: "",
    freeText: "",
  });
  const [result, setResult] = useState<ConciergeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [contact, setContact] = useState({ name: "", surname: "", email: "", phone: "", eventDate: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [availabilityWarning, setAvailabilityWarning] = useState(false);

  // "start" bir kez, sayfa açılışında
  useEffect(() => {
    trackEvent("ai_concierge_start", {});
  }, []);

  // Terk etme sinyali: sayfa kapanırken gönderilmemişse — best effort
  const stateRef = useRef({ step, submitted });
  useEffect(() => {
    stateRef.current = { step, submitted };
  }, [step, submitted]);
  useEffect(() => {
    const onPageHide = () => {
      if (!stateRef.current.submitted) {
        trackEvent("ai_concierge_abandon", { step: stateRef.current.step });
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  const update = (partial: Partial<ConciergeInput>) =>
    setInput((d) => ({ ...d, ...partial }));

  const goTo = (target: number) => {
    setDirection(target > step ? 1 : -1);
    setStep(target);
  };

  const detailsComplete =
    input.month && input.guestRange && input.city && input.venueStatus && input.budgetLevel;

  const generate = async () => {
    if (input.freeText.trim().length < 10) return;
    setLoading(true);
    setError(null);
    try {
      const res = await runConcierge(input);
      setResult(res);
      trackEvent("ai_concierge_result", {
        eventType: input.eventType,
        aiUsed: res.aiUsed,
        conceptCount: res.concepts.length,
        artistCount: res.matchedArtistIds.length,
      });
      goTo(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu, tekrar dene.");
    } finally {
      setLoading(false);
    }
  };

  const contactValid = contact.name && contact.surname && contact.email && contact.phone;

  const submit = async () => {
    if (!contactValid || !result) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitConciergeInquiry({ input, result, ...contact });
      setAvailabilityWarning(res.availabilityWarning);
      trackEvent("ai_concierge_submit", { eventType: input.eventType, aiUsed: result.aiUsed });
      trackEvent("lead_submit", { source: "ai_concierge" });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu, tekrar dene.");
    } finally {
      setSubmitting(false);
    }
  };

  // Yalnızca giriş animasyonu — çıkış animasyonu yok. Adım geçişi asla bir
  // animasyonun bitmesine kilitlenmez (arka plan sekmesi / rAF kısıtlaması
  // exit'i durdurursa AnimatePresence mode="wait" akışı tamamen bloke ederdi).
  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d > 0 ? 48 : -48 }),
    center: { opacity: 1, x: 0 },
  };

  const errorBox = error && (
    <p role="alert" className="border-l-2 border-[#0E0E10] pl-3 text-[15px] leading-relaxed">{error}</p>
  );

  if (submitted) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-5 pt-28 pb-24">
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="w-full max-w-lg text-center"
        >
          <p className={`${smallCaps} text-[#55555B]`}>AI ile Planla</p>
          <h2 className="mt-5 text-[clamp(28px,2.75vw,48px)] leading-[1.2] text-balance">
            Harika, {contact.name}!
          </h2>
          <p className="mt-6 leading-relaxed text-[#55555B]">
            Deneyim taslağın bize ulaştı. En kısa sürede seninle iletişime geçip
            detayları birlikte netleştireceğiz.
          </p>
          {availabilityWarning && (
            <p className="mt-8 border-y border-[#0E0E10]/15 py-5 text-left leading-relaxed">
              Belirttiğin tarihte müsaitliğimiz sınırlı görünüyor. Sana en kısa sürede
              ulaşıp alternatif seçenekleri birlikte değerlendireceğiz.
            </p>
          )}
          <p className="mt-6 text-[15px] break-words text-[#55555B]">{contact.email} adresine bir özet gönderdik.</p>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="px-5 pt-24 pb-24 lg:px-[8vw] lg:pt-32">
      <div className="mx-auto w-full max-w-3xl">
        {/* Gezinme + ilerleme */}
        <div className={`flex items-center justify-between gap-4 ${smallCaps}`}>
          <button
            type="button"
            onClick={() => goTo(Math.max(step - 1, 1))}
            className={`min-h-11 cursor-pointer uppercase transition-opacity hover:opacity-50 ${focusRing} ${
              step === 1 || loading ? "invisible" : ""
            }`}
          >
            Geri
          </button>
          <span className="tabular-nums text-[#55555B]">
            {step} / {TOTAL_STEPS}
          </span>
          <Link href="/planla" className={`flex min-h-11 items-center uppercase transition-opacity hover:opacity-50 ${focusRing}`}>
            Klasik planlayıcı
          </Link>
        </div>
        <div className="h-px bg-[#0E0E10]/15">
          <motion.div
            className="h-full bg-[#0E0E10]"
            animate={{ width: `${((step - 1) / (TOTAL_STEPS - 1)) * 100}%` }}
            transition={{ duration: 0.5, ease }}
          />
        </div>

        <motion.p
          key={`label-${step}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`mt-16 text-center ${smallCaps} text-[#55555B] lg:mt-20`}
        >
          AI ile Planla
        </motion.p>

        <motion.h1
          key={`title-${step}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="mx-auto mt-5 max-w-[22ch] text-center text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em] text-balance"
        >
          {STEP_TITLES[step - 1]}
        </motion.h1>

        <motion.div
          key={step}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          transition={{ duration: 0.35, ease }}
          className="mt-12 lg:mt-16"
        >
            {/* ── 1: Etkinlik türü ── */}
            {step === 1 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {EVENT_TYPES.map((type) => {
                  const selected = input.eventType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        update({ eventType: type.id });
                        setTimeout(() => goTo(2), 200);
                      }}
                      className={`flex min-h-24 items-end border p-4 text-left text-[15px] leading-snug transition-colors lg:min-h-28 lg:text-base ${focusRing} ${
                        selected ? chipOn : chipOff
                      }`}
                    >
                      {type.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* ── 2: Detay seçimleri ── */}
            {step === 2 && (
              <div className="mx-auto max-w-2xl space-y-10">
                <ChipGroup label="Hangi ay?" options={monthOptions} value={input.month} onSelect={(id) => update({ month: id })} />
                <ChipGroup label="Kaç misafir?" options={GUEST_RANGES} value={input.guestRange} onSelect={(id) => update({ guestRange: id })} />
                <label className="block max-w-xs">
                  <span className={fieldLabel}>Nerede?</span>
                  <span className="relative block">
                    <select
                      value={input.city}
                      onChange={(e) => update({ city: e.target.value })}
                      className={`${inputCls} cursor-pointer appearance-none pr-6`}
                    >
                      <option value="" disabled>Şehir seç</option>
                      {CITIES.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                    <svg
                      aria-hidden
                      className="pointer-events-none absolute right-0 top-1/2 mt-1 -translate-y-1/2"
                      width="14" height="14" viewBox="0 0 24 24" fill="none"
                      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </label>
                <ChipGroup label="Mekan durumu" options={VENUE_STATUS} value={input.venueStatus} onSelect={(id) => update({ venueStatus: id })} />
                <ChipGroup label="Bütçe yaklaşımı" options={BUDGET_LEVELS} value={input.budgetLevel} onSelect={(id) => update({ budgetLevel: id })} />

                <button
                  type="button"
                  onClick={() => detailsComplete && goTo(3)}
                  disabled={!detailsComplete}
                  className={primaryBtn}
                >
                  Devam
                </button>
              </div>
            )}

            {/* ── 3: Serbest metin + AI ── */}
            {step === 3 && (
              <div className="mx-auto max-w-2xl space-y-6">
                <p className="leading-relaxed text-[#55555B]">
                  Nasıl bir atmosfer ve deneyim hayal ediyorsun? Müzik zevkin, örnek aldığın
                  bir etkinlik, olmazsa olmazların… Ne kadar anlatırsan öneri o kadar isabetli olur.
                </p>
                <label className="block">
                  <span className="sr-only">Hayalindeki atmosfer</span>
                  <textarea
                    value={input.freeText}
                    onChange={(e) => update({ freeText: e.target.value.slice(0, 600) })}
                    placeholder="Örn: Gün batımında açık havada başlayan, kokteyl saatinde soft house çalan, gece ilerledikçe enerjisi yükselen bir düğün hayal ediyoruz…"
                    rows={6}
                    disabled={loading}
                    className="w-full resize-none rounded-none border border-[#0E0E10]/25 bg-transparent px-4 py-4 text-base leading-relaxed text-[#0E0E10] placeholder:text-[#0E0E10]/35 transition-colors focus:border-[#0E0E10] focus:outline-none disabled:opacity-50"
                  />
                </label>
                <div className="flex items-center justify-between gap-4 text-[13px] text-[#55555B]">
                  <span className="tabular-nums">{input.freeText.length} / 600</span>
                  {input.freeText.trim().length > 0 && input.freeText.trim().length < 10 && (
                    <span>Biraz daha detay ekle</span>
                  )}
                </div>

                {errorBox}

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={generate}
                    disabled={input.freeText.trim().length < 10 || loading}
                    aria-busy={loading}
                    className={primaryBtn}
                  >
                    {loading ? "Deneyimin hazırlanıyor…" : "Deneyimimi Oluştur"}
                  </button>
                  {loading && <LoadingLine />}
                </div>
              </div>
            )}

            {/* ── 4: Sonuç ── */}
            {step === 4 && result && (
              <div className="mx-auto max-w-2xl space-y-14">
                {/* Kişisel anlatı */}
                <motion.section
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease }}
                  className="border-t border-[#0E0E10]/15 pt-6"
                >
                  <p className={`${smallCaps} text-[#55555B]`}>NOQT · Sana Özel</p>
                  <p className="mt-4 text-[clamp(20px,1.7vw,28px)] leading-[1.45]">{result.narrative}</p>
                </motion.section>

                {/* Örnek konseptler — founder kararı: öneri değil örnek olarak sunulur */}
                {result.concepts.length > 0 && (
                  <motion.section
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease, delay: 0.1 }}
                    className="border-t border-[#0E0E10]/15 pt-6"
                  >
                    <p className={`${smallCaps} text-[#55555B]`}>Sana Uygun Örnek Konseptler</p>
                    <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3">
                      {result.concepts.map((c) => (
                        <li key={c.id}>
                          {c.cover ? (
                            <span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
                              <Image src={c.cover} alt={c.name} fill sizes="(min-width: 640px) 220px, 46vw" className="object-cover" unoptimized />
                            </span>
                          ) : (
                            // Kapağı olmayan konsept: aynı oranda yalın metin kartı
                            <span className="flex aspect-[4/5] items-end border border-[#0E0E10]/15 p-4">
                              <span className="text-[clamp(18px,1.6vw,24px)] leading-[1.15] text-balance">{c.name}</span>
                            </span>
                          )}
                          <span className="mt-3 block text-[15px] leading-tight">{c.name}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/konseptler"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`mt-6 inline-flex min-h-11 items-center underline decoration-1 underline-offset-[6px] transition-opacity hover:opacity-50 ${focusRing}`}
                    >
                      Tüm konseptlerimizi incele →
                    </Link>
                  </motion.section>
                )}

                {/* Hizmet özeti */}
                {result.serviceLabels.length > 0 && (
                  <motion.section
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease, delay: 0.2 }}
                    className="border-t border-[#0E0E10]/15 pt-6"
                  >
                    <p className={`${smallCaps} text-[#55555B]`}>İstek Listesi</p>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {result.serviceLabels.map((label) => (
                        <li key={label} className="border border-[#0E0E10]/20 px-3 py-1.5 text-[14px]">
                          {label}
                        </li>
                      ))}
                    </ul>
                  </motion.section>
                )}

                <motion.button
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  onClick={() => goTo(5)}
                  className={primaryBtn}
                >
                  Teklif Al
                </motion.button>
              </div>
            )}

            {/* ── 5: İletişim ── */}
            {step === 5 && (
              <div className="mx-auto max-w-lg space-y-8">
                <p className="text-center leading-relaxed text-[#55555B]">
                  Deneyim taslağın hazır. İletişim bilgilerini girerek bize ilet, en kısa
                  sürede ulaşalım.
                </p>

                <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-4">
                  <label className="block">
                    <span className={fieldLabel}>İsim</span>
                    <input
                      type="text"
                      autoComplete="given-name"
                      value={contact.name}
                      onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                      placeholder="Ayşe"
                      className={inputCls}
                    />
                  </label>
                  <label className="block">
                    <span className={fieldLabel}>Soyisim</span>
                    <input
                      type="text"
                      autoComplete="family-name"
                      value={contact.surname}
                      onChange={(e) => setContact((c) => ({ ...c, surname: e.target.value }))}
                      placeholder="Yılmaz"
                      className={inputCls}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className={fieldLabel}>E-posta</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={contact.email}
                    onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                    placeholder="ayse@example.com"
                    className={inputCls}
                  />
                </label>

                <label className="block">
                  <span className={fieldLabel}>Telefon</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={contact.phone}
                    onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                    placeholder="+90 5xx xxx xx xx"
                    className={inputCls}
                  />
                </label>

                <label className="block">
                  <span className={fieldLabel}>
                    Etkinlik Tarihi{" "}
                    <span className="font-normal normal-case tracking-normal text-[#66666C]">(netleştiyse)</span>
                  </span>
                  <input
                    type="date"
                    value={contact.eventDate}
                    onChange={(e) => setContact((c) => ({ ...c, eventDate: e.target.value }))}
                    className={`${inputCls} min-h-12`}
                  />
                </label>

                {errorBox}

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={submit}
                    disabled={!contactValid || submitting}
                    aria-busy={submitting}
                    className={primaryBtn}
                  >
                    {submitting ? "Gönderiliyor..." : "Deneyim Taslağımı Gönder"}
                  </button>
                  {submitting && <LoadingLine />}
                </div>

                <p className="text-center text-[13px] leading-relaxed text-[#55555B]">
                  Bilgilerin yalnızca seninle iletişim kurmak için kullanılır. Asla üçüncü
                  şahıslarla paylaşılmaz.
                </p>
              </div>
            )}
        </motion.div>
      </div>
    </main>
  );
}
