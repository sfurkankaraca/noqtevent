"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trackEvent } from "@/lib/analytics";
import { submitArtistBooking, getArtistRider } from "@/app/sanatcilar/rezervasyon/actions";
import type { RiderItem } from "@/lib/riderTypes";
import { getArtistFeeRange, formatFeeRange, type FeeRange } from "@/lib/artistPricing";
import { vitrinFont } from "@/components/vitrin/font";

// Kulüp / festival önde, düğün / aile geride
const BOOKING_EVENT_TYPES = [
  { id: "festival", label: "Festival" },
  { id: "club-night", label: "Kulüp / Bar Gecesi" },
  { id: "after-party", label: "After Party" },
  { id: "morning-party", label: "Morning Party" },
  { id: "private-party", label: "Özel Parti" },
  { id: "birthday", label: "Doğum Günü" },
  { id: "bride", label: "Bride / Bekarlığa Veda" },
  { id: "corporate", label: "Kurumsal Etkinlik" },
  { id: "brand-launch", label: "Marka Lansmanı" },
  { id: "opening", label: "Açılış Etkinliği" },
  { id: "cocktail", label: "Mezuniyet" },
  { id: "wedding", label: "Düğün" },
  { id: "engagement", label: "Nişan" },
  { id: "kina-gecesi", label: "Kına Gecesi" },
];

export type ArtistBookingData = {
  artistId: string;
  artistName: string;
  // Step 1 – Etkinlik
  eventType: string;
  eventDate: string;
  country: string;
  city: string;
  venueName: string;
  venueSocial: string;
  isTicketed: string;       // "yes" | "no" | ""
  ticketPrice: string;
  venueCapacity: string;
  sponsors: string;
  // Step 2 – Performans
  performanceType: string;
  setDuration: string;
  doorOpenTime: string;
  stageTime: string;
  curfew: string;
  openingDj: string;
  closingDj: string;
  otherPerformers: string;
  // Step 3 – Teknik
  technicalConfirmed: boolean;
  wantsNoqtEquipment: string; // "yes" | "no" | ""
  equipmentNotes: string;
  // Step 4 – Mali
  budget: string;
  accommodation: string;
  transfer: string;
  // Step 5 – İletişim
  name: string;
  surname: string;
  company: string;
  phone: string;
  email: string;
  specialRequests: string;
};

const TOTAL_STEPS = 5;

const stepTitles = [
  "Etkinlik bilgileri",
  "Performans detayları",
  "Teknik ekipman",
  "Bütçe & lojistik",
  "İletişim bilgileri",
];

// ── Shared UI ─────────────────────────────────────────────────────────────────

// Vitrin dili: köşesiz, alt çizgili alanlar; seçim siyah dolgu
const inputCls =
  "w-full border-0 border-b border-[#0E0E10]/25 bg-transparent px-0 py-3 text-base text-[#0E0E10] placeholder:text-[#0E0E10]/35 transition-colors focus:border-[#0E0E10] focus:outline-none focus:ring-0";
const chip = "border px-4 py-3 text-left text-[15px] transition-colors";
const chipOn = "border-[#0E0E10] bg-[#0E0E10] text-[#FAFAFB]";
const chipOff = "border-[#0E0E10]/20 text-[#0E0E10] hover:border-[#0E0E10]/60";
const OPTIONAL = "İsteğe bağlı";
const smallCaps = "text-[13px] font-medium uppercase tracking-[0.03em]";

const selectCls = inputCls + " appearance-none cursor-pointer";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      {/* Kısa "isteğe bağlı" notu etiketin yanında: yan yana alanlar hizalı kalır */}
      <label className={`block ${smallCaps}`}>
        {label}
        {hint === OPTIONAL && <span className="ml-2 normal-case tracking-normal font-normal text-[#66666C]">{OPTIONAL}</span>}
      </label>
      {hint && hint !== OPTIONAL && <p className="text-[13px] text-[#66666C]">{hint}</p>}
      {children}
    </div>
  );
}

function OptionGrid({
  options,
  value,
  onChange,
  cols = 3,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  cols?: 2 | 3;
}) {
  return (
    <div className={`grid gap-2 ${cols === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
      {options.map((opt) => {
        const sel = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={sel}
            className={`${chip} ${sel ? chipOn : chipOff}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function YesNo({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2">
      {[
        { id: "yes", label: "Evet" },
        { id: "no", label: "Hayır" },
      ].map((opt) => {
        const sel = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(sel ? "" : opt.id)}
            aria-pressed={sel}
            className={`${chip} min-w-24 text-center ${sel ? chipOn : chipOff}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function NextBtn({
  onClick,
  disabled,
  label = "Devam",
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-6 w-full cursor-pointer bg-[#0E0E10] py-4 text-[15px] text-[#FAFAFB] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-25"
    >
      {label}
    </button>
  );
}

// ── Step 1: Etkinlik Bilgileri ────────────────────────────────────────────────

function Step1Event({
  data,
  update,
  onNext,
}: {
  data: ArtistBookingData;
  update: (p: Partial<ArtistBookingData>) => void;
  onNext: () => void;
}) {
  return (
    <div className="space-y-6">
      {/* Etkinlik türü — dropdown */}
      <Field label="Etkinlik türü">
        <div className="relative">
          <select
            className={selectCls}
            value={data.eventType}
            onChange={(e) => update({ eventType: e.target.value })}
          >
            <option value="">Seçin…</option>
            {BOOKING_EVENT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2"
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </Field>

      {/* Tarih + Ülke */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Tarih">
          <input
            type="date"
            className={inputCls}
            value={data.eventDate}
            onChange={(e) => update({ eventDate: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
          />
        </Field>
        <Field label="Ülke">
          <input
            type="text"
            className={inputCls}
            placeholder="Türkiye"
            value={data.country}
            onChange={(e) => update({ country: e.target.value })}
          />
        </Field>
      </div>

      {/* Şehir + Mekân */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Şehir">
          <input
            type="text"
            className={inputCls}
            placeholder="Kayseri"
            value={data.city}
            onChange={(e) => update({ city: e.target.value })}
          />
        </Field>
        <Field label="Mekân" hint="İsteğe bağlı">
          <input
            type="text"
            className={inputCls}
            placeholder="Venue / kulüp adı"
            value={data.venueName}
            onChange={(e) => update({ venueName: e.target.value })}
          />
        </Field>
      </div>

      {/* Mekân web / sosyal */}
      <Field label="Mekânın web sitesi veya Instagram'ı" hint="İsteğe bağlı">
        <input
          type="text"
          className={inputCls}
          placeholder="instagram.com/venue, venue.com…"
          value={data.venueSocial}
          onChange={(e) => update({ venueSocial: e.target.value })}
        />
      </Field>

      {/* Biletli mi? */}
      <Field label="Etkinlik biletli mi?">
        <YesNo value={data.isTicketed} onChange={(v) => update({ isTicketed: v })} />
      </Field>

      {/* Koşullu: bilet fiyatı + kapasite */}
      {data.isTicketed === "yes" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Bilet fiyatı">
            <input
              type="text"
              className={inputCls}
              placeholder="500 ₺ / €20…"
              value={data.ticketPrice}
              onChange={(e) => update({ ticketPrice: e.target.value })}
            />
          </Field>
          <Field label="Kapasite">
            <select
              className={selectCls}
              value={data.venueCapacity}
              onChange={(e) => update({ venueCapacity: e.target.value })}
            >
              <option value="">Seçin</option>
              {["100'den az", "100 – 300", "300 – 500", "500 – 1.000", "1.000+"].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </Field>
        </div>
      ) : (
        <Field label="Kapasite" hint="İsteğe bağlı">
          <select
            className={selectCls}
            value={data.venueCapacity}
            onChange={(e) => update({ venueCapacity: e.target.value })}
          >
            <option value="">Seçin</option>
            {["100'den az", "100 – 300", "300 – 500", "500 – 1.000", "1.000+"].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </Field>
      )}

      {/* Sponsorlar */}
      <Field label="Sponsorlar" hint="İsteğe bağlı">
        <input
          type="text"
          className={inputCls}
          placeholder="Red Bull, Smirnoff…"
          value={data.sponsors}
          onChange={(e) => update({ sponsors: e.target.value })}
        />
      </Field>

      <NextBtn onClick={onNext} disabled={!data.eventType} />
    </div>
  );
}

// ── Step 2: Performans Detayları ──────────────────────────────────────────────

function Step2Performance({
  data,
  update,
  onNext,
}: {
  data: ArtistBookingData;
  update: (p: Partial<ArtistBookingData>) => void;
  onNext: () => void;
}) {
  const performanceTypes = [
    { id: "dj-set", label: "DJ Set" },
    { id: "live-set", label: "Live Set" },
    { id: "live-dj", label: "Live + DJ" },
    { id: "b2b", label: "B2B" },
    { id: "other", label: "Diğer" },
  ];

  const durations = [
    { id: "1h", label: "1 saat" },
    { id: "1.5h", label: "1.5 saat" },
    { id: "2h", label: "2 saat" },
    { id: "3h", label: "3 saat" },
    { id: "4h+", label: "4+ saat" },
    { id: "tbd", label: "Görüşülecek" },
  ];

  return (
    <div className="space-y-6">
      <Field label="Performans türü">
        <OptionGrid
          options={performanceTypes}
          value={data.performanceType}
          onChange={(v) => update({ performanceType: v })}
          cols={3}
        />
      </Field>

      <Field label="Set süresi">
        <OptionGrid
          options={durations}
          value={data.setDuration}
          onChange={(v) => update({ setDuration: v })}
          cols={3}
        />
      </Field>

      {/* Saatler */}
      <div className="grid grid-cols-3 gap-4">
        <Field label="Kapı açılışı">
          <input
            type="text"
            className={inputCls}
            placeholder="22:00"
            value={data.doorOpenTime}
            onChange={(e) => update({ doorOpenTime: e.target.value })}
          />
        </Field>
        <Field label="Sahne saati">
          <input
            type="text"
            className={inputCls}
            placeholder="00:00"
            value={data.stageTime}
            onChange={(e) => update({ stageTime: e.target.value })}
          />
        </Field>
        <Field label="Bitiş">
          <input
            type="text"
            className={inputCls}
            placeholder="04:00"
            value={data.curfew}
            onChange={(e) => update({ curfew: e.target.value })}
          />
        </Field>
      </div>

      {/* DJ kadrosu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Açılış DJ'i" hint="İsteğe bağlı">
          <input
            type="text"
            className={inputCls}
            placeholder="İsim veya TBD"
            value={data.openingDj}
            onChange={(e) => update({ openingDj: e.target.value })}
          />
        </Field>
        <Field label="Kapanış DJ'i" hint="İsteğe bağlı">
          <input
            type="text"
            className={inputCls}
            placeholder="İsim veya TBD"
            value={data.closingDj}
            onChange={(e) => update({ closingDj: e.target.value })}
          />
        </Field>
      </div>

      <Field label="Diğer sanatçılar" hint="İsteğe bağlı">
        <input
          type="text"
          className={inputCls}
          placeholder="Sahne paylaşacak diğer isimler…"
          value={data.otherPerformers}
          onChange={(e) => update({ otherPerformers: e.target.value })}
        />
      </Field>

      <NextBtn onClick={onNext} disabled={!data.setDuration} />
    </div>
  );
}

// ── Step 3: Teknik Ekipman ────────────────────────────────────────────────────

function Step3Technical({
  data,
  update,
  artistRider,
  riderLoading,
  onNext,
}: {
  data: ArtistBookingData;
  update: (p: Partial<ArtistBookingData>) => void;
  artistRider: RiderItem[];
  riderLoading: boolean;
  onNext: () => void;
}) {
  const hasRider = artistRider.length > 0;
  const canProceed = riderLoading || !hasRider || data.technicalConfirmed;

  return (
    <div className="space-y-6">
      {riderLoading ? (
        <div className="border-y border-[#0E0E10]/15 py-8 text-center text-[#66666C]">
          Teknik rider yükleniyor…
        </div>
      ) : hasRider ? (
        <>
          <Field label="Sanatçının teknik listesi" hint="Etkinlik gününde bu ekipmanların hazır olması gerekiyor.">
            <div className="border-t border-[#0E0E10]/15">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-[#0E0E10]/15 border-b border-[#0E0E10]/15">
                  {artistRider.map((r, i) => (
                    <tr key={i}>
                      <td className="w-2/5 py-3 pr-3 align-top">
                        <span className="font-medium">{r.category}</span>
                        {r.required && (
                          <span className="ml-2 text-[12px] uppercase tracking-[0.03em] text-[#66666C]">Zorunlu</span>
                        )}
                        {r.qty > 1 && <span className="ml-1 text-[#66666C]">× {r.qty}</span>}
                      </td>
                      <td className="py-3 align-top text-[#55555B]">
                        {r.options.map((opt, oi) => (
                          <span key={opt}>
                            {oi > 0 && <span> / </span>}
                            {opt === r.preferredOption ? <strong className="font-medium text-[#0E0E10]">{opt} (tercih)</strong> : opt}
                          </span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Field>

          <label className="flex cursor-pointer items-start gap-3 py-2">
            <input
              type="checkbox"
              checked={data.technicalConfirmed}
              onChange={(e) => update({ technicalConfirmed: e.target.checked })}
              className="mt-1 h-4 w-4 shrink-0 accent-[#0E0E10]"
            />
            <span>
              Yukarıdaki ekipmanların etkinlik günü hazır ve çalışır durumda olacağını onaylıyorum.
            </span>
          </label>
        </>
      ) : (
        <div className="border-y border-[#0E0E10]/15 py-5 text-[#55555B]">
          Bu sanatçı için henüz teknik rider tanımlanmamış. Ekibimiz sizinle etkinlik detaylarını görüşecek.
        </div>
      )}

      <Field label="Bu ekipmanları NOQT'un sağlamasını ister misiniz?" hint="İstemezseniz ekipmanların mekan/organizasyon tarafından sağlanması beklenir.">
        <YesNo value={data.wantsNoqtEquipment} onChange={(v) => update({ wantsNoqtEquipment: v })} />
      </Field>

      {data.wantsNoqtEquipment === "yes" && (
        <Field label="Hangi ekipmanlar için?" hint="İsteğe bağlı">
          <textarea
            className={inputCls + " resize-none"}
            rows={2}
            placeholder="ör. Ses sistemi ve DJ Player'ı NOQT sağlasın…"
            value={data.equipmentNotes}
            onChange={(e) => update({ equipmentNotes: e.target.value })}
          />
        </Field>
      )}

      <NextBtn onClick={onNext} disabled={!canProceed} />
    </div>
  );
}

// ── Step 4: Bütçe & Lojistik ─────────────────────────────────────────────────

function Step4Budget({
  data,
  update,
  onNext,
}: {
  data: ArtistBookingData;
  update: (p: Partial<ArtistBookingData>) => void;
  onNext: () => void;
}) {
  const budgets = [
    { id: "10-25k", label: "10.000 – 25.000 ₺" },
    { id: "25-50k", label: "25.000 – 50.000 ₺" },
    { id: "50-100k", label: "50.000 – 100.000 ₺" },
    { id: "100k+", label: "100.000 ₺ +" },
    { id: "open", label: "Görüşmeye açık" },
  ];

  return (
    <div className="space-y-6">
      <Field label="Bütçe">
        <OptionGrid
          options={budgets}
          value={data.budget}
          onChange={(v) => update({ budget: v })}
          cols={2}
        />
      </Field>

      <Field label="Konaklama dahil mi?">
        <YesNo value={data.accommodation} onChange={(v) => update({ accommodation: v })} />
      </Field>

      <Field label="Transfer dahil mi?">
        <YesNo value={data.transfer} onChange={(v) => update({ transfer: v })} />
      </Field>

      <NextBtn onClick={onNext} disabled={!data.budget} />
    </div>
  );
}

// ── Step 5: İletişim Bilgileri ────────────────────────────────────────────────

function Step5Contact({
  data,
  update,
  onSubmit,
  isSubmitting,
}: {
  data: ArtistBookingData;
  update: (p: Partial<ArtistBookingData>) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}) {
  const valid = data.name && data.surname && data.phone && data.email;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Ad">
          <input
            type="text"
            className={inputCls}
            placeholder="Ad"
            value={data.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </Field>
        <Field label="Soyad">
          <input
            type="text"
            className={inputCls}
            placeholder="Soyad"
            value={data.surname}
            onChange={(e) => update({ surname: e.target.value })}
          />
        </Field>
      </div>

      <Field label="Şirket veya organizasyon" hint="İsteğe bağlı">
        <input
          type="text"
          className={inputCls}
          placeholder="Şirket veya organizasyon adı"
          value={data.company}
          onChange={(e) => update({ company: e.target.value })}
        />
      </Field>

      <Field label="Telefon">
        <input
          type="tel"
          className={inputCls}
          placeholder="+90 5xx xxx xx xx"
          value={data.phone}
          onChange={(e) => update({ phone: e.target.value })}
        />
      </Field>

      <Field label="E-posta">
        <input
          type="email"
          className={inputCls}
          placeholder="email@ornek.com"
          value={data.email}
          onChange={(e) => update({ email: e.target.value })}
        />
      </Field>

      <Field label="Notlar" hint="İsteğe bağlı">
        <textarea
          className={inputCls + " resize-none"}
          rows={3}
          placeholder="Rider, teknik gereksinimler, özel notlar…"
          value={data.specialRequests}
          onChange={(e) => update({ specialRequests: e.target.value })}
        />
      </Field>

      <p className="pt-2 text-[13px] leading-relaxed text-[#66666C]">
        Bu form rezervasyonun kesinleştiği anlamına gelmez. Müsaitlik durumu, sanatçı onayı ve ön ödemeye bağlıdır.
      </p>

      <button
        type="button"
        onClick={onSubmit}
        disabled={!valid || isSubmitting}
        className="w-full cursor-pointer bg-[#0E0E10] py-4 text-[15px] text-[#FAFAFB] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-25"
      >
        {isSubmitting ? "Gönderiliyor…" : "Talebi gönder"}
      </button>
    </div>
  );
}

// ── Main Wizard ───────────────────────────────────────────────────────────────

function makeInitial(artistId: string, artistName: string): ArtistBookingData {
  return {
    artistId,
    artistName,
    eventType: "",
    eventDate: "",
    country: "",
    city: "",
    venueName: "",
    venueSocial: "",
    isTicketed: "",
    ticketPrice: "",
    venueCapacity: "",
    sponsors: "",
    performanceType: "",
    setDuration: "",
    doorOpenTime: "",
    stageTime: "",
    curfew: "",
    openingDj: "",
    closingDj: "",
    otherPerformers: "",
    technicalConfirmed: false,
    wantsNoqtEquipment: "",
    equipmentNotes: "",
    budget: "",
    accommodation: "",
    transfer: "",
    name: "",
    surname: "",
    company: "",
    phone: "",
    email: "",
    specialRequests: "",
  };
}

export default function ArtistBookingWizard({
  artistId,
  artistName,
  baseFeeMin = null,
  baseFeeMax = null,
  eventTypeFees = null,
  onClose,
}: {
  artistId: string;
  artistName: string;
  baseFeeMin?: number | null;
  baseFeeMax?: number | null;
  eventTypeFees?: Record<string, FeeRange> | null;
  onClose: () => void;
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<ArtistBookingData>(() => makeInitial(artistId, artistName));
  const [direction, setDirection] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [artistRider, setArtistRider] = useState<RiderItem[]>([]);
  const [riderLoading, setRiderLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getArtistRider(artistId)
      .then((r) => { if (!cancelled) setArtistRider(r); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setRiderLoading(false); });
    return () => { cancelled = true; };
  }, [artistId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Yeni adım sayfanın başından başlar
  useEffect(() => { document.querySelector(".vt-sheet")?.scrollTo({ top: 0 }); }, [step]);

  const update = (partial: Partial<ArtistBookingData>) =>
    setData((d) => ({ ...d, ...partial }));

  const next = () => {
    setDirection(1);
    setStep((s) => {
      const target = Math.min(s + 1, TOTAL_STEPS);
      if (target !== s)
        trackEvent("artist_booking_step", { step: target, artistName });
      return target;
    });
  };

  const prev = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await submitArtistBooking(data);
      trackEvent("artist_booking_submit", {
        artistName,
        eventType: data.eventType,
      });
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progress = ((step - 1) / (TOTAL_STEPS - 1)) * 100;

  const feeRange: FeeRange | null = data.eventType
    ? getArtistFeeRange({ base_fee_min: baseFeeMin, base_fee_max: baseFeeMax, event_type_fees: eventTypeFees }, data.eventType)
    : null;

  const variants = {
    enter: (d: number) => ({ opacity: 0, y: d > 0 ? 24 : -24 }),
    center: { opacity: 1, y: 0 },
    exit: (d: number) => ({ opacity: 0, y: d > 0 ? -12 : 12 }),
  };

  const shell = `vt-sheet ${vitrinFont.className} fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#FAFAFB] tracking-[0.03em] text-[#0E0E10]`;
  const ease = [0.645, 0.045, 0.355, 1] as const;

  if (submitted) {
    return (
      <motion.div role="dialog" aria-modal="true" aria-label="Talep alındı" className={`${shell} flex items-center justify-center px-5`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="w-full max-w-lg text-center">
          <p className={smallCaps}>{artistName}</p>
          <h2 className="mt-6 text-[clamp(28px,2.75vw,48px)] leading-[1.2]">Talebiniz bize ulaştı.</h2>
          <p className="mt-6 leading-relaxed text-[#55555B]">
            Müsaitliği kontrol edip en kısa sürede size döneceğiz. Özet {data.email} adresine gönderildi.
          </p>
          <button type="button" onClick={onClose} className={`mt-12 cursor-pointer underline underline-offset-[6px] transition-opacity hover:opacity-50 ${smallCaps}`}>
            Kapat
          </button>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div role="dialog" aria-modal="true" aria-label={`${artistName} için teklif`} className={shell} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease }}>
      {/* İlerleme: ince çizgi */}
      <div className="fixed inset-x-0 top-0 z-10 h-px bg-[#0E0E10]/10">
        <motion.div className="h-full bg-[#0E0E10]" animate={{ width: `${progress}%` }} transition={{ duration: 0.5, ease }} />
      </div>

      <div className={`sticky top-0 z-[5] flex items-center justify-between bg-[#FAFAFB]/90 px-5 pt-5 pb-3 backdrop-blur-sm lg:px-[4.2vw] lg:pt-8 ${smallCaps}`}>
        <button type="button" onClick={prev} className={`cursor-pointer py-3 uppercase transition-opacity hover:opacity-50 ${step === 1 ? "invisible" : ""}`}>Geri</button>
        <span className="py-3 tabular-nums text-[#66666C]">{step} / {TOTAL_STEPS}</span>
        <button type="button" onClick={onClose} className="cursor-pointer py-3 uppercase transition-opacity hover:opacity-50">Kapat</button>
      </div>

      <div className="mx-auto w-full max-w-2xl px-5 pt-10 pb-24 lg:pt-16">
        <p className={`${smallCaps} text-[#66666C]`}>{artistName}</p>
        <motion.h1
          key={`title-${step}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="mt-3 text-[clamp(28px,2.75vw,48px)] leading-[1.2]"
        >
          {stepTitles[step - 1]}
        </motion.h1>

        {feeRange && (
          <p className="mt-4 text-[#55555B]">
            Tahmini kaşe: <span className="tabular-nums text-[#0E0E10]">{formatFeeRange(feeRange)}</span>
          </p>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.35, ease }}
            className="mt-12"
          >
            {step === 1 && <Step1Event data={data} update={update} onNext={next} />}
            {step === 2 && <Step2Performance data={data} update={update} onNext={next} />}
            {step === 3 && (
              <Step3Technical data={data} update={update} artistRider={artistRider} riderLoading={riderLoading} onNext={next} />
            )}
            {step === 4 && <Step4Budget data={data} update={update} onNext={next} />}
            {step === 5 && <Step5Contact data={data} update={update} onSubmit={handleSubmit} isSubmitting={isSubmitting} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
