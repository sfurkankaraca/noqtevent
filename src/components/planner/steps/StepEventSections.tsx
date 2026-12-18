"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { type PlannerData, MUSIC_CONCEPTS, type MusicConcept, type EventSections, getConceptMode } from "../PlannerStore";
import { field, label as caps, option, primary, textButton } from "./ui";

type Dj = {
  id: string; name: string; performer_type: string | null;
  city: string | null; speciality: string | null; photo_url: string | null;
  photos?: string[] | null; focal_points?: Record<string, { x: number; y: number }> | null;
  preview_video_url?: string | null;
  concept_tags: string[] | null;
};

const PERFORMER_TYPE_LABELS: Record<string, string> = {
  dj: "DJ", artist: "Solo Sanatçı", trio: "Trio", grup: "Grup",
  dance: "Dans Ekibi", bando: "Bando", orkestra: "Orkestra",
  host: "Sunucu / MC", moderator: "Moderatör",
};

type Props = {
  data: PlannerData;
  update: (partial: Partial<PlannerData>) => void;
  onNext: () => void;
  conceptCovers?: Record<string, string>;
  activeSlugs?: string[];
  djs?: Dj[];
};

const LIVE_PERFORMER_TYPES = ["artist", "trio", "grup", "bando", "orkestra"];
const KARSILAMA_LIVE_PERFORMER_TYPES = ["trio", "bando"];
const ANA_KUTLAMA_LIVE_PERFORMER_TYPES = ["artist", "grup", "orkestra"];

// ─── ORTAK PARÇALAR ───────────────────────────────────────────────────────────

const question = "mb-4 text-[clamp(20px,1.7vw,28px)] leading-tight";
const cardGrid = "grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3";
const secondary = "inline-flex min-h-[52px] cursor-pointer items-center justify-center border border-[#0E0E10]/15 px-8 py-4 text-[#55555B] transition-colors hover:border-[#0E0E10]/50 hover:text-[#0E0E10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0E10]";

// ─── MOD SEÇİMİ (DJ / Canlı Müzik) ────────────────────────────────────────────

function ModeToggle({ mode, onChange }: { mode: "dj" | "live" | ""; onChange: (m: "dj" | "live") => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {([
        { id: "dj" as const, label: "DJ", desc: "Elektronik müzik, mix ve set" },
        { id: "live" as const, label: "Canlı Müzik", desc: "Canlı çalgı, vokal, grup" },
      ]).map((opt) => (
        <button
          key={opt.id}
          type="button"
          aria-pressed={mode === opt.id}
          onClick={() => onChange(opt.id)}
          className={`py-4 ${option(mode === opt.id)}`}
        >
          <span className="block text-[17px]">{opt.label}</span>
          <span className={`mt-1 block text-[13px] ${mode === opt.id ? "text-[#FAFAFB]/70" : "text-[#55555B]"}`}>{opt.desc}</span>
        </button>
      ))}
    </div>
  );
}

// ─── SANATÇI FOTOĞRAF GALERİSİ ────────────────────────────────────────────────

function PhotoGallery({ photos, name, focalPoints }: {
  photos: string[]; name: string;
  focalPoints?: Record<string, { x: number; y: number }> | null;
}) {
  const [active, setActive] = useState(0);
  const fp = focalPoints?.[photos[active]] ?? { x: 50, y: 50 };
  return (
    <>
      <Image src={photos[active]} alt={name} fill sizes="(min-width: 640px) 240px, 46vw" className="object-cover" style={{ objectPosition: `${fp.x}% ${fp.y}%` }} />
      {photos.length > 1 && (
        <div className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}. fotoğraf`}
              aria-pressed={i === active}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActive(i); }}
              className="grid size-6 cursor-pointer place-items-center"
            >
              <span className={`size-1.5 transition-colors ${i === active ? "bg-white" : "bg-white/50"}`} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// ─── SANATÇI KARTI (sanatçılar sayfasındaki gibi — foto galeri + video) ──

function proxyVideo(url: string): string {
  if (!url || !url.includes("media.noqt.events")) return url;
  return `/api/video?url=${encodeURIComponent(url)}`;
}

function ArtistCard({ dj, selected, onToggle }: {
  dj: Dj; selected: boolean; onToggle: () => void;
}) {
  const allPhotos = dj.photos && dj.photos.length > 0 ? dj.photos : dj.photo_url ? [dj.photo_url] : [];
  const initials = dj.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
  const [playingVideo, setPlayingVideo] = useState(false);

  return (
    <div className="min-w-0">
      <div className="relative aspect-[4/5] cursor-pointer overflow-hidden bg-[#E7E7E9]" onClick={playingVideo ? undefined : onToggle}>
        {playingVideo && dj.preview_video_url ? (
          <video
            src={proxyVideo(dj.preview_video_url)}
            controls autoPlay playsInline
            className="absolute inset-0 h-full w-full bg-black object-cover"
            onClick={(e) => e.stopPropagation()}
          />
        ) : allPhotos.length > 0 ? (
          <PhotoGallery photos={allPhotos} name={dj.name} focalPoints={dj.focal_points} />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-[40px] text-[#0E0E10]/15">
            {initials}
          </span>
        )}

        {!playingVideo && dj.preview_video_url && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setPlayingVideo(true); }}
            aria-label={`${dj.name} videosunu izle`}
            className="absolute inset-0 grid cursor-pointer place-items-center"
          >
            <span className={`bg-[#FAFAFB] px-3 py-2 text-[#0E0E10] ${caps}`}>Video</span>
          </button>
        )}

        {!playingVideo && selected && (
          <span className={`absolute top-0 left-0 z-10 bg-[#0E0E10] px-2.5 py-1.5 text-[#FAFAFB] ${caps}`}>
            Seçildi
          </span>
        )}
      </div>

      <p className="mt-3 text-[17px] leading-tight">{dj.name}</p>
      {(dj.performer_type || dj.city || dj.speciality) && (
        <p className="mt-1 text-[13px] text-[#55555B]">
          {[dj.performer_type ? (PERFORMER_TYPE_LABELS[dj.performer_type] ?? dj.performer_type) : null, dj.city, dj.speciality].filter(Boolean).join(" · ")}
        </p>
      )}
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        className={`mt-3 w-full text-center ${option(selected)}`}
      >
        {selected ? "Seçildi" : "Seç"}
      </button>
      <Link
        href={`/sanatcilar/${dj.id}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={`text-[#55555B] ${textButton}`}
      >
        Profile git
      </Link>
    </div>
  );
}

// ─── EŞLEŞEN SANATÇI/GRUP ŞERİDİ ──────────────────────────────────────────────

function ArtistMiniStrip({ concept, mode, djs, selectedIds, onToggle }: {
  concept: MusicConcept;
  mode: "dj" | "live";
  djs: Dj[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const matches = djs.filter((dj) => {
    const modeOk = mode === "dj" ? dj.performer_type === "dj" : LIVE_PERFORMER_TYPES.includes(dj.performer_type ?? "");
    return modeOk && (dj.concept_tags ?? []).includes(concept.id);
  });

  if (matches.length === 0) return null;

  return (
    <div className="mt-10 border-t border-[#0E0E10]/15 pt-5">
      <p className="text-[17px] leading-tight">{concept.name}</p>
      <p className={`mt-1 mb-5 text-[#55555B] ${caps}`}>
        {mode === "dj" ? "Bu konsept için önerdiğimiz DJ'ler" : "Bu konsept için önerdiğimiz sanatçı/gruplar"}
      </p>
      <div className={cardGrid}>
        {matches.map((dj) => (
          <ArtistCard
            key={dj.id}
            dj={dj}
            selected={selectedIds.includes(dj.id)}
            onToggle={() => onToggle(dj.id)}
          />
        ))}
      </div>
    </div>
  );
}

/** Seçili konseptlerin sanatçı şeritleri, kart ızgarasının altında tam genişlikte */
function Strips({ concepts, selected, mode, djs, selectedIds, onToggle }: {
  concepts: MusicConcept[];
  selected: string[];
  mode: "dj" | "live";
  djs: Dj[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  return concepts
    .filter((c) => selected.includes(c.id))
    .map((c) => <ArtistMiniStrip key={c.id} concept={c} mode={mode} djs={djs} selectedIds={selectedIds} onToggle={onToggle} />);
}

// ─── RECOMMENDATION LOGIC ─────────────────────────────────────────────────────

function fitScore(c: MusicConcept, eventType: string): number {
  const base =
    eventType === "wedding" ? c.weddingFit :
    eventType === "engagement" ? c.weddingFit :
    eventType === "corporate" ? c.corporateFit :
    eventType === "cocktail" ? c.cocktailFit :
    eventType === "after-party" ? c.afterPartyFit :
    eventType === "private-party" ? (c.weddingFit + c.afterPartyFit) / 2 :
    eventType === "sunset" ? c.cocktailFit :
    (c.weddingFit + c.corporateFit) / 2;
  return base + (c.signature ? 0.5 : 0);
}

function getTop(concepts: MusicConcept[], eventType: string, n: number): string[] {
  return [...concepts]
    .sort((a, b) => fitScore(b, eventType) - fitScore(a, eventType))
    .slice(0, n)
    .map((c) => c.id);
}

function recommendReason(c: MusicConcept, eventType: string): string {
  if (c.signature) return "NOQT'un imza konsepti — en çok tercih edilen";
  const score = fitScore(c, eventType);
  if (score >= 9.5) return "Bu etkinlik tipi için en ideal atmosfer";
  if (score >= 8) return "Misafir profilinle çok uyumlu";
  if (score >= 7) return "Bu tür etkinliklerde sıkça tercih ediliyor";
  return "Senin için özel seçtik";
}

// ─── CONCEPT CARD ─────────────────────────────────────────────────────────────

function ConceptCard({
  concept,
  selected,
  onSelect,
  coverUrl,
  isRecommended,
  recommendText,
}: {
  concept: MusicConcept;
  selected: boolean;
  onSelect: () => void;
  coverUrl?: string;
  isRecommended?: boolean;
  recommendText?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="group block w-full min-w-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0E0E10]"
    >
      <span className={`relative block aspect-[4/5] overflow-hidden ${selected ? "ring-2 ring-[#0E0E10] ring-offset-4 ring-offset-[#FAFAFB]" : ""}`}>
        {coverUrl ? (
          <span className="absolute inset-0 bg-[#E7E7E9]">
            <Image src={coverUrl} alt="" fill sizes="(min-width: 640px) 240px, 46vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          </span>
        ) : (
          // Kapağı olmayan konsept: aynı oranda yalın metin kartı
          <span className="absolute inset-0 flex flex-col justify-end border border-[#0E0E10]/15 p-4 transition-colors group-hover:border-[#0E0E10]/40">
            {concept.musicalDirection.length > 0 ? (
              concept.musicalDirection.slice(0, 4).map((m) => (
                <span key={m} className="block text-[17px] leading-[1.2] text-balance">{m}</span>
              ))
            ) : (
              <span className="text-[22px] leading-[1.1] text-balance">{concept.name}</span>
            )}
          </span>
        )}
        {selected && (
          <span className={`absolute top-0 left-0 bg-[#0E0E10] px-2.5 py-1.5 text-[#FAFAFB] ${caps}`}>Seçildi</span>
        )}
      </span>

      <span className="mt-4 block text-[17px] leading-tight">{concept.name}</span>
      {isRecommended && <span className={`mt-1.5 block text-[#55555B] ${caps}`}>Önerilen</span>}
      <span className="mt-2 block text-[14px] leading-relaxed text-[#55555B]">{concept.description}</span>
      {concept.musicalDirection.length > 0 && (
        <span className="mt-2 block text-[13px] text-[#55555B]">{concept.musicalDirection.slice(0, 3).join(" · ")}</span>
      )}
      {concept.references.length > 0 && (
        <span className="mt-2 block text-[13px] leading-relaxed text-[#55555B]">
          Örnek sanatçılar: {concept.references.slice(0, 4).join(", ")}
        </span>
      )}
      <span className="mt-2 block text-[13px] text-[#55555B]">Enerji {concept.energyLevel}/10</span>
      {isRecommended && recommendText && (
        <span className="mt-2 block text-[13px] text-[#0E0E10]">{recommendText}</span>
      )}
    </button>
  );
}

// ─── EXPAND BUTTON ────────────────────────────────────────────────────────────

function ExpandButton({ expanded, count, onToggle }: { expanded: boolean; count: number; onToggle: () => void }) {
  return (
    <button type="button" aria-expanded={expanded} onClick={onToggle} className={`w-full ${secondary}`}>
      {expanded ? "Daha az göster" : `Diğer ${count} konsepti gör`}
    </button>
  );
}

// ─── TIME PICKER ──────────────────────────────────────────────────────────────

function TimePicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block max-w-xs text-[#55555B]">
      {label}
      <input type="time" value={value} onChange={(e) => onChange(e.target.value)} className={field} />
    </label>
  );
}

const expandMotion = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.25 },
} as const;

// ─── KARŞILAMA PANEL ──────────────────────────────────────────────────────────

function KarsilamaPanel({ sections, onChange, coverMap, eventType, activeSlugs, djs, selectedDjIds, onToggleDj }: {
  sections: EventSections;
  onChange: (s: EventSections) => void;
  coverMap: Record<string, string>;
  onAdvance: () => void;
  eventType: string;
  activeSlugs?: string[];
  djs: Dj[];
  selectedDjIds: string[];
  onToggleDj: (id: string) => void;
}) {
  const mode = sections.karsilama.performanceMode;
  const categoryConcepts = MUSIC_CONCEPTS.filter((c) => c.category === "cocktail" && (!activeSlugs || activeSlugs.includes(c.id)));
  const allConcepts = categoryConcepts.filter((c) => getConceptMode(c) === mode);
  const recommendedIds = getTop(allConcepts, eventType, 2);
  const recommended = allConcepts.filter((c) => recommendedIds.includes(c.id));
  const others = allConcepts.filter((c) => !recommendedIds.includes(c.id));

  const liveArtists = djs.filter((dj) => KARSILAMA_LIVE_PERFORMER_TYPES.includes(dj.performer_type ?? ""));

  const selected = sections.karsilama.conceptIds;
  const [expanded, setExpanded] = useState(false);

  const setMode = (m: "dj" | "live") => {
    onChange({ ...sections, karsilama: { ...sections.karsilama, performanceMode: m, conceptIds: [] } });
  };

  const selectConcept = (id: string) => {
    const next = selected.includes(id) ? [] : [id];
    onChange({ ...sections, karsilama: { ...sections.karsilama, conceptIds: next } });
  };

  const selectedConcept = allConcepts.find((c) => selected.includes(c.id));
  const hasLiveSelection = mode === "live" && liveArtists.some((a) => selectedDjIds.includes(a.id));

  return (
    <div className="space-y-12">
      {/* Bölüm açıklaması */}
      <p className="max-w-[60ch] leading-relaxed text-[#55555B]">
        <span className="text-[#0E0E10]">Karşılama</span>, misafirlerinizin birbirleriyle sohbet edip müzikle atmosfere yavaş yavaş girdiği ısınma bölümü. Müzik arka planda akar, sohbeti destekler — dikkat çekmez.
      </p>

      <TimePicker
        label="Başlangıç saati"
        value={sections.karsilama.startTime}
        onChange={(v) => onChange({ ...sections, karsilama: { ...sections.karsilama, startTime: v } })}
      />

      <div>
        <p className={question}>DJ mi, canlı müzik mi olsun?</p>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>

      {mode === "dj" && (
        <div>
          <p className={question}>Nasıl bir atmosfer olsun?</p>

          <div className={cardGrid}>
            {recommended.map((c) => (
              <ConceptCard
                key={c.id}
                concept={c}
                selected={selected.includes(c.id)}
                onSelect={() => selectConcept(c.id)}
                coverUrl={coverMap[c.id]}
                isRecommended
                recommendText={recommendReason(c, eventType)}
              />
            ))}
          </div>
          <Strips concepts={recommended} selected={selected} mode={mode} djs={djs} selectedIds={selectedDjIds} onToggle={onToggleDj} />

          {others.length > 0 && (
            <div className="mt-10 space-y-10">
              <ExpandButton expanded={expanded} count={others.length} onToggle={() => setExpanded((p) => !p)} />
              <AnimatePresence>
                {expanded && (
                  <motion.div {...expandMotion} className="overflow-hidden px-1.5 pt-1.5 pb-1">
                    <div className={cardGrid}>
                      {others.map((c) => (
                        <ConceptCard
                          key={c.id}
                          concept={c}
                          selected={selected.includes(c.id)}
                          onSelect={() => selectConcept(c.id)}
                          coverUrl={coverMap[c.id]}
                        />
                      ))}
                    </div>
                    <Strips concepts={others} selected={selected} mode={mode} djs={djs} selectedIds={selectedDjIds} onToggle={onToggleDj} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Canlı müzik: doğrudan kataloğumuzdaki uygun sanatçılar (trio / bando) */}
      {mode === "live" && (
        <div>
          <p className={question}>Kadromuzdan trio ve bando ekipleri</p>
          {liveArtists.length > 0 ? (
            <div className={cardGrid}>
              {liveArtists.map((dj) => (
                <ArtistCard
                  key={dj.id}
                  dj={dj}
                  selected={selectedDjIds.includes(dj.id)}
                  onToggle={() => onToggleDj(dj.id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-[#55555B]">
              Bu kategoride şu an kadromuzda görünen sanatçı yok — talebini aldıktan sonra ekibimiz sana uygun ismi önerecek.
            </p>
          )}
        </div>
      )}

      {(selectedConcept || hasLiveSelection) && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`text-center text-[#55555B] ${caps}`}
        >
          Ana kutlamaya geçiliyor…
        </motion.p>
      )}
    </div>
  );
}

// ─── ANA KUTLAMA PANEL ────────────────────────────────────────────────────────

function AnaKutlamaPanel({ sections, onChange, coverMap, onAdvance, eventType, activeSlugs, djs, selectedDjIds, onToggleDj }: {
  sections: EventSections;
  onChange: (s: EventSections) => void;
  coverMap: Record<string, string>;
  onAdvance: () => void;
  eventType: string;
  activeSlugs?: string[];
  djs: Dj[];
  selectedDjIds: string[];
  onToggleDj: (id: string) => void;
}) {
  const mode = sections.anaKutlama.performanceMode;
  const modernCategory = MUSIC_CONCEPTS.filter((c) => (c.category === "celebration" || c.category === "after-party") && (!activeSlugs || activeSlugs.includes(c.id)));
  const modernAll = modernCategory.filter((c) => getConceptMode(c) === mode);
  const traditionalAll = MUSIC_CONCEPTS.filter((c) => c.category === "traditional" && (!activeSlugs || activeSlugs.includes(c.id)));

  const modernRecIds = getTop(modernAll, eventType, 2);
  const modernRec = modernAll.filter((c) => modernRecIds.includes(c.id));
  const modernOther = modernAll.filter((c) => !modernRecIds.includes(c.id));

  const tradRecIds = getTop(traditionalAll, eventType, 2);
  const tradRec = traditionalAll.filter((c) => tradRecIds.includes(c.id));
  const tradOther = traditionalAll.filter((c) => !tradRecIds.includes(c.id));

  const liveArtists = djs.filter((dj) => ANA_KUTLAMA_LIVE_PERFORMER_TYPES.includes(dj.performer_type ?? ""));

  const selected = sections.anaKutlama.conceptIds;
  const [modernExpanded, setModernExpanded] = useState(false);
  const [tradExpanded, setTradExpanded] = useState(false);

  const style = sections.anaKutlama.style;
  const hasLiveSelection = mode === "live" && liveArtists.some((a) => selectedDjIds.includes(a.id));
  const hasSelection = selected.length > 0 || hasLiveSelection;

  const setMode = (m: "dj" | "live") => {
    onChange({ ...sections, anaKutlama: { ...sections.anaKutlama, performanceMode: m, style: "", conceptIds: [] } });
  };

  const setStyle = (s: "modern" | "traditional") => {
    onChange({ ...sections, anaKutlama: { ...sections.anaKutlama, style: s, conceptIds: [] } });
  };

  const toggleConcept = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];
    onChange({ ...sections, anaKutlama: { ...sections.anaKutlama, conceptIds: next } });
  };

  return (
    <div className="space-y-12">
      <TimePicker
        label="Başlangıç saati"
        value={sections.anaKutlama.startTime}
        onChange={(v) => onChange({ ...sections, anaKutlama: { ...sections.anaKutlama, startTime: v } })}
      />

      <div>
        <p className={question}>DJ mi, canlı müzik mi olsun?</p>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>

      {/* DJ: modern mi geleneksel mi? */}
      {mode === "dj" && (
        <div>
          <p className={question}>Geleneksel mi, modern mi?</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={style === "modern"}
              onClick={() => setStyle("modern")}
              className={`py-4 ${option(style === "modern")}`}
            >
              Modern
            </button>
            <button
              type="button"
              aria-pressed={style === "traditional"}
              onClick={() => setStyle("traditional")}
              className={`py-4 ${option(style === "traditional")}`}
            >
              Geleneksel
            </button>
          </div>
        </div>
      )}

      {/* Modern */}
      {mode === "dj" && style === "modern" && (
        <div>
          <p className={`mb-5 text-[#55555B] ${caps}`}>Birden fazla seçebilirsin</p>

          <div className={cardGrid}>
            {modernRec.map((c) => (
              <ConceptCard
                key={c.id}
                concept={c}
                selected={selected.includes(c.id)}
                onSelect={() => toggleConcept(c.id)}
                coverUrl={coverMap[c.id]}
                isRecommended
                recommendText={recommendReason(c, eventType)}
              />
            ))}
          </div>
          <Strips concepts={modernRec} selected={selected} mode={mode} djs={djs} selectedIds={selectedDjIds} onToggle={onToggleDj} />

          {modernOther.length > 0 && (
            <div className="mt-10 space-y-10">
              <ExpandButton expanded={modernExpanded} count={modernOther.length} onToggle={() => setModernExpanded((p) => !p)} />
              <AnimatePresence>
                {modernExpanded && (
                  <motion.div {...expandMotion} className="overflow-hidden px-1.5 pt-1.5 pb-1">
                    <div className={cardGrid}>
                      {modernOther.map((c) => (
                        <ConceptCard
                          key={c.id}
                          concept={c}
                          selected={selected.includes(c.id)}
                          onSelect={() => toggleConcept(c.id)}
                          coverUrl={coverMap[c.id]}
                        />
                      ))}
                    </div>
                    <Strips concepts={modernOther} selected={selected} mode={mode} djs={djs} selectedIds={selectedDjIds} onToggle={onToggleDj} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Geleneksel */}
      {mode === "dj" && style === "traditional" && (
        <div>
          <div className={cardGrid}>
            {tradRec.map((c) => (
              <ConceptCard
                key={c.id}
                concept={c}
                selected={selected.includes(c.id)}
                onSelect={() => toggleConcept(c.id)}
                coverUrl={coverMap[c.id]}
                isRecommended
                recommendText={recommendReason(c, eventType)}
              />
            ))}
          </div>

          {tradOther.length > 0 && (
            <div className="mt-10 space-y-10">
              <ExpandButton expanded={tradExpanded} count={tradOther.length} onToggle={() => setTradExpanded((p) => !p)} />
              <AnimatePresence>
                {tradExpanded && (
                  <motion.div {...expandMotion} className="overflow-hidden px-1.5 pt-1.5 pb-1">
                    <div className={cardGrid}>
                      {tradOther.map((c) => (
                        <ConceptCard
                          key={c.id}
                          concept={c}
                          selected={selected.includes(c.id)}
                          onSelect={() => toggleConcept(c.id)}
                          coverUrl={coverMap[c.id]}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Canlı müzik: doğrudan kataloğumuzdaki uygun sanatçılar (solist / grup / orkestra) */}
      {mode === "live" && (
        <div>
          <p className={question}>Kadromuzdan solist, grup ve orkestralar</p>
          {liveArtists.length > 0 ? (
            <div className={cardGrid}>
              {liveArtists.map((dj) => (
                <ArtistCard
                  key={dj.id}
                  dj={dj}
                  selected={selectedDjIds.includes(dj.id)}
                  onToggle={() => onToggleDj(dj.id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-[#55555B]">
              Bu kategoride şu an kadromuzda görünen sanatçı yok — talebini aldıktan sonra ekibimiz sana uygun ismi önerecek.
            </p>
          )}
        </div>
      )}

      {/* Devam */}
      <button
        type="button"
        onClick={onAdvance}
        className={`w-full ${hasSelection ? primary : secondary}`}
      >
        {hasSelection
          ? "Seçim yapıldı — After Parti'ye geç"
          : "Seçim yapmadan geç"}
      </button>
    </div>
  );
}

// ─── AFTER PARTİ PANEL ───────────────────────────────────────────────────────

function AfterPartiPanel({ sections, onChange, coverMap, eventType, activeSlugs }: {
  sections: EventSections;
  onChange: (s: EventSections) => void;
  coverMap: Record<string, string>;
  eventType: string;
  activeSlugs?: string[];
}) {
  const allConcepts = MUSIC_CONCEPTS.filter((c) => c.category === "after-party" && (!activeSlugs || activeSlugs.includes(c.id)));
  const recommendedIds = getTop(allConcepts, eventType, 2);
  const recommended = allConcepts.filter((c) => recommendedIds.includes(c.id));
  const others = allConcepts.filter((c) => !recommendedIds.includes(c.id));

  const selected = sections.afterParti.conceptIds;
  const [expanded, setExpanded] = useState(false);

  const selectConcept = (id: string) => {
    const next = selected.includes(id) ? [] : [id];
    onChange({ ...sections, afterParti: { ...sections.afterParti, conceptIds: next } });
  };

  return (
    <div className="space-y-12">
      <p className="max-w-[60ch] leading-relaxed text-[#55555B]">
        <span className="text-[#0E0E10]">After Parti</span>, gecenin kapanış bölümü. Enerjinin zirveye çıktığı, dans pistinin en dolduğu ve en uzun süren an.
      </p>

      <div>
        <p className={question}>Gece nasıl kapansın?</p>

        <div className={cardGrid}>
          {recommended.map((c) => (
            <ConceptCard
              key={c.id}
              concept={c}
              selected={selected.includes(c.id)}
              onSelect={() => selectConcept(c.id)}
              coverUrl={coverMap[c.id]}
              isRecommended
              recommendText={recommendReason(c, eventType)}
            />
          ))}
        </div>

        {others.length > 0 && (
          <div className="mt-10 space-y-10">
            <ExpandButton expanded={expanded} count={others.length} onToggle={() => setExpanded((p) => !p)} />
            <AnimatePresence>
              {expanded && (
                <motion.div {...expandMotion} className="overflow-hidden px-1.5 pt-1.5 pb-1">
                  <div className={cardGrid}>
                    {others.map((c) => (
                      <ConceptCard
                        key={c.id}
                        concept={c}
                        selected={selected.includes(c.id)}
                        onSelect={() => selectConcept(c.id)}
                        coverUrl={coverMap[c.id]}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const SUB_STEPS = [
  { id: "karsilama", label: "Karşılama" },
  { id: "anaKutlama", label: "Ana Kutlama" },
  { id: "afterParti", label: "After Parti" },
];

const slideVariants = {
  enter: (d: number) => ({ opacity: 0, x: d > 0 ? 40 : -40 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d > 0 ? -40 : 40 }),
};

export default function StepEventSections({ data, update, onNext, conceptCovers = {}, activeSlugs, djs = [] }: Props) {
  const [subStep, setSubStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const sections = data.eventSections;
  const setSection = (s: EventSections) => update({ eventSections: s });
  const eventType = data.eventType;
  const toggleDj = (id: string) =>
    update({
      selectedDjIds: data.selectedDjIds.includes(id)
        ? data.selectedDjIds.filter((d) => d !== id)
        : [...data.selectedDjIds, id],
    });

  const advance = () => {
    setDirection(1);
    if (subStep < SUB_STEPS.length - 1) setSubStep((s) => s + 1);
    else onNext();
  };

  const goBack = () => {
    if (subStep > 0) { setDirection(-1); setSubStep((s) => s - 1); }
  };

  const hasKarsilamaLiveSelection = sections.karsilama.performanceMode === "live"
    && djs.some((d) => KARSILAMA_LIVE_PERFORMER_TYPES.includes(d.performer_type ?? "") && data.selectedDjIds.includes(d.id));
  const hasAnaKutlamaLiveSelection = sections.anaKutlama.performanceMode === "live"
    && djs.some((d) => ANA_KUTLAMA_LIVE_PERFORMER_TYPES.includes(d.performer_type ?? "") && data.selectedDjIds.includes(d.id));
  const hasSelection =
    subStep === 0 ? (sections.karsilama.conceptIds.length > 0 || hasKarsilamaLiveSelection)
    : subStep === 1 ? (sections.anaKutlama.conceptIds.length > 0 || hasAnaKutlamaLiveSelection)
    : sections.afterParti.conceptIds.length > 0;

  return (
    <div className="space-y-12">
      {/* Bölümler */}
      <nav aria-label="Gece bölümleri">
        <ol className="flex flex-wrap justify-center gap-x-6 border-b border-[#0E0E10]/15">
          {SUB_STEPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => { if (i < subStep) { setDirection(-1); setSubStep(i); } }}
                disabled={i > subStep}
                aria-current={i === subStep ? "step" : undefined}
                className={`-mb-px min-h-11 border-b py-3 transition-colors ${caps} ${
                  i === subStep ? "border-[#0E0E10] text-[#0E0E10]"
                  : i < subStep ? "cursor-pointer border-transparent text-[#55555B] hover:text-[#0E0E10]"
                  : "cursor-default border-transparent text-[#0E0E10]/30"
                }`}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={subStep}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.28, ease: "easeInOut" }}
        >
          {subStep === 0 && (
            <KarsilamaPanel sections={sections} onChange={setSection} coverMap={conceptCovers} onAdvance={advance} eventType={eventType} activeSlugs={activeSlugs} djs={djs} selectedDjIds={data.selectedDjIds} onToggleDj={toggleDj} />
          )}
          {subStep === 1 && (
            <AnaKutlamaPanel sections={sections} onChange={setSection} coverMap={conceptCovers} onAdvance={advance} eventType={eventType} activeSlugs={activeSlugs} djs={djs} selectedDjIds={data.selectedDjIds} onToggleDj={toggleDj} />
          )}
          {subStep === 2 && (
            <AfterPartiPanel sections={sections} onChange={setSection} coverMap={conceptCovers} eventType={eventType} activeSlugs={activeSlugs} />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Gezinme */}
      <div className="flex items-center justify-between gap-4 border-t border-[#0E0E10]/15 pt-6">
        {subStep > 0 ? (
          <button type="button" onClick={goBack} className={`text-[#55555B] ${textButton}`}>
            Geri
          </button>
        ) : <span />}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={advance}
          className={hasSelection ? primary : secondary}
        >
          {hasSelection ? "Devam" : "Atla"}
        </motion.button>
      </div>
    </div>
  );
}
