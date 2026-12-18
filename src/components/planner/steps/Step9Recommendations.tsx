"use client";

import Link from "next/link";
import Image from "next/image";
import { type PlannerData, MUSIC_CONCEPTS, EVENT_TYPES, PARTNER_SERVICES } from "../PlannerStore";
import { getEventFlow } from "../eventFlows";
import { motion } from "framer-motion";
import { label, primary } from "./ui";

type Dj = {
  id: string; name: string; bio: string | null; performer_type: string | null;
  speciality: string | null; city: string | null; photo_url: string | null;
  photos?: string[] | null; focal_points?: Record<string, { x: number; y: number }> | null;
  instagram_url: string | null; spotify_url: string | null; website_url: string | null;
  soundcloud_url: string | null; mixcloud_url?: string | null; youtube_url?: string | null;
  preview_video_url?: string | null; concept_tags: string[] | null;
};

type Venue = {
  id: string; business_name: string; description: string | null;
  category: string[] | null; city: string | null;
  logo_url: string | null; photos: string[] | null;
  instagram_url: string | null; website_url: string | null;
};

type Props = {
  data: PlannerData;
  onNext: () => void;
  activeSlugs?: string[];
  djs?: Dj[];
  venues?: Venue[];
  conceptCovers?: Record<string, string>;
};

const PERFORMER_TYPE_LABELS: Record<string, string> = {
  dj: "DJ", artist: "Solo Sanatçı", trio: "Trio", grup: "Grup",
  dance: "Dans Ekibi", bando: "Bando", orkestra: "Orkestra",
  host: "Sunucu / MC", moderator: "Moderatör",
};

const textLink = `inline-flex min-h-11 items-center underline decoration-1 underline-offset-[0.3em] transition-opacity hover:opacity-50 ${label}`;

function SocialLink({ href, label: text }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={textLink}>
      {text}
    </a>
  );
}

export default function Step9Recommendations({ data, onNext, activeSlugs, djs = [], venues = [], conceptCovers = {} }: Props) {
  const eventType = EVENT_TYPES.find((e) => e.id === data.eventType);

  const allConceptIds = [
    ...(data.eventSections?.karsilama?.conceptIds ?? []),
    ...(data.eventSections?.anaKutlama?.conceptIds ?? []),
    ...(data.eventSections?.afterParti?.conceptIds ?? []),
  ];

  const flow = getEventFlow(data.eventType, allConceptIds, {
    karsilama: data.eventSections?.karsilama?.startTime,
    anaKutlama: data.eventSections?.anaKutlama?.startTime,
  });

  const selectedConcepts = Array.from(new Set(allConceptIds))
    .map((id) => MUSIC_CONCEPTS.find((c) => c.id === id))
    .filter(Boolean) as typeof MUSIC_CONCEPTS;

  const activeConcepts = activeSlugs
    ? MUSIC_CONCEPTS.filter((c) => activeSlugs.includes(c.id))
    : MUSIC_CONCEPTS;

  const displayConcepts =
    selectedConcepts.length > 0
      ? selectedConcepts.filter((c) => !activeSlugs || activeSlugs.includes(c.id)).slice(0, 4)
      : activeConcepts.filter((c) => c.idealEventTypes.includes(data.eventType)).slice(0, 2);

  // DJ önerileri: müşterinin seçtikleri öncelikli, sonra konsept eşleşmesi
  const suggestedDjs = djs.length > 0
    ? (() => {
        const picked = data.selectedDjIds
          .map((id) => djs.find((d) => d.id === id))
          .filter(Boolean) as typeof djs;
        if (picked.length > 0) return picked;
        const withMatch = djs.filter((dj) =>
          (dj.concept_tags ?? []).some((tag) => allConceptIds.includes(tag))
        );
        return (withMatch.length > 0 ? withMatch : djs).slice(0, 3);
      })()
    : [];

  const hasPicks = data.selectedDjIds.length > 0;

  // Mekan önerileri: sadece mekan seçmediyse
  const suggestedVenues = !data.hasVenue ? venues.slice(0, 3) : [];

  const selectedServiceLabels = data.services
    .map((id) => PARTNER_SERVICES.find((s) => s.id === id)?.label)
    .filter(Boolean) as string[];

  return (
    <div className="space-y-16">
      {/* Giriş */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mx-auto -mt-6 max-w-[48ch] text-center text-lg leading-relaxed text-[#55555B] lg:-mt-10"
      >
        Cevaplarına göre{" "}
        <strong className="font-medium text-[#0E0E10]">{eventType?.label || "etkinliğin"}</strong> için
        kişisel bir deneyim paketi hazırladık.
      </motion.p>

      {/* Deneyim afişi */}
      {(displayConcepts.length > 0 || suggestedDjs.length > 0) && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="border-y border-[#0E0E10]/15 py-10"
        >
          <div className="text-center">
            <p className={`text-[#55555B] ${label}`}>
              NOQT · Deneyim Afişi
            </p>
            <h2 className="mt-4 text-[clamp(28px,2.75vw,48px)] leading-[1.2] tracking-[0.03em]">
              {eventType?.label || "Etkinlik"}
            </h2>
            <p className="mt-3 text-[#55555B]">
              {[
                data.eventDate
                  ? new Date(data.eventDate + "T00:00:00").toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
                  : null,
                data.venueName || data.venueType || null,
                data.guestCount ? `${data.guestCount} kişi` : null,
              ].filter(Boolean).join(" · ")}
            </p>
          </div>

          {/* Konseptler */}
          {displayConcepts.length > 0 && (
            <div className="mt-12">
              <p className={`text-[#55555B] ${label}`}>Konseptler</p>
              <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:gap-x-5">
                {displayConcepts.map((concept) => {
                  const cover = conceptCovers[concept.id];
                  return (
                    <li key={concept.id}>
                      {cover ? (
                        <span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
                          <Image src={cover} alt="" fill sizes="(min-width: 640px) 240px, 46vw" className="object-cover" />
                        </span>
                      ) : (
                        <span className="flex aspect-[4/5] flex-col justify-end border border-[#0E0E10]/15 p-4">
                          {concept.musicalDirection.slice(0, 4).map((m) => (
                            <span key={m} className="block text-[17px] leading-[1.2] text-balance">{m}</span>
                          ))}
                        </span>
                      )}
                      <span className="mt-3 block text-[17px] leading-tight">{concept.name}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Sanatçılar */}
          {suggestedDjs.length > 0 && (
            <div className="mt-12">
              <p className={`text-[#55555B] ${label}`}>
                {hasPicks ? "Sahnede" : "Önerilen Sanatçılar"}
              </p>
              <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:gap-x-5">
                {suggestedDjs.map((dj) => {
                  const cover = (dj.photos && dj.photos.length > 0 ? dj.photos[0] : dj.photo_url) ?? null;
                  const fp = cover ? (dj.focal_points?.[cover] ?? { x: 50, y: 50 }) : { x: 50, y: 50 };
                  const initials = dj.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
                  return (
                    <li key={dj.id}>
                      <Link
                        href={`/sanatcilar/${dj.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block"
                      >
                        <span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
                          {cover ? (
                            <Image src={cover} alt="" fill sizes="(min-width: 640px) 240px, 46vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" style={{ objectPosition: `${fp.x}% ${fp.y}%` }} />
                          ) : (
                            <span className="absolute inset-0 grid place-items-center text-[40px] text-[#0E0E10]/15">{initials}</span>
                          )}
                        </span>
                        <span className="mt-3 block text-[17px] leading-tight">{dj.name}</span>
                        {dj.performer_type && (
                          <span className="mt-1 block text-[#55555B]">{PERFORMER_TYPE_LABELS[dj.performer_type] ?? dj.performer_type}</span>
                        )}
                        <span className={`mt-2 block text-[#55555B] underline decoration-1 underline-offset-[0.3em] ${label}`}>Profil</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </motion.section>
      )}

      {/* Etkinlik akışı */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h2 className={`text-[#55555B] ${label}`}>
          Etkinlik Akışı — {flow.name}
        </h2>
        <ol className="mt-5 border-t border-[#0E0E10]/15">
          {flow.slots.map((slot, i) => {
            const concept = MUSIC_CONCEPTS.find((c) => c.id === slot.conceptId);
            return (
              <li key={i} className="grid grid-cols-[3ch_1fr_auto] items-baseline gap-x-4 border-b border-[#0E0E10]/15 py-4">
                <span className="tabular-nums text-[#0E0E10]/30">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block">{slot.label}</span>
                  {concept?.name && <span className="mt-0.5 block text-[#55555B]">{concept.name}</span>}
                </span>
                <span className="tabular-nums text-[#55555B]">{slot.time}</span>
              </li>
            );
          })}
        </ol>
      </motion.section>

      {/* Mekan önerileri */}
      {suggestedVenues.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <h2 className={`text-[#55555B] ${label}`}>
            Önerilen Mekanlar
          </h2>
          <ul className="mt-5 border-t border-[#0E0E10]/15">
            {suggestedVenues.map((venue) => {
              const cover = venue.photos?.[0] ?? venue.logo_url;
              return (
                <li key={venue.id} className="flex items-start gap-4 border-b border-[#0E0E10]/15 py-5">
                  <span className="relative block size-16 shrink-0 overflow-hidden bg-[#E7E7E9]">
                    {cover && <Image src={cover} alt="" fill sizes="64px" className="object-cover" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] leading-tight">{venue.business_name}</p>
                    {venue.city && <p className="mt-1 text-[#55555B]">{venue.city}</p>}
                    {venue.description && (
                      <p className="mt-1 line-clamp-2 text-[#55555B]">{venue.description}</p>
                    )}
                    <div className="mt-1 flex flex-wrap gap-x-6">
                      <Link href={`/ortaklar/${venue.id}`} className={textLink}>
                        Detay
                      </Link>
                      {venue.instagram_url && <SocialLink href={venue.instagram_url} label="Instagram" />}
                      {venue.website_url && <SocialLink href={venue.website_url} label="Web" />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </motion.section>
      )}

      {/* Hizmet listesi */}
      {selectedServiceLabels.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className={`text-[#55555B] ${label}`}>İstek Listesi</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {selectedServiceLabels.map((l) => (
              <li key={l} className="border border-[#0E0E10]/15 px-3 py-2">{l}</li>
            ))}
          </ul>
        </motion.section>
      )}

      <motion.button
        type="button"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        onClick={onNext}
        className={`w-full ${primary}`}
      >
        Teklif Al
      </motion.button>
    </div>
  );
}
