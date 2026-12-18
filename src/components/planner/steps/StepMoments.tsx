"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type PlannerData } from "../PlannerStore";
import {
  getMomentsForEventType,
  getSongsForMoment,
  MOMENT_MOODS,
  type MomentSelection,
  type MomentSong,
  type CustomMoment,
} from "../momentData";
import { field, label, option, primary, textButton } from "./ui";

type Props = {
  data: PlannerData;
  update: (partial: Partial<PlannerData>) => void;
  onNext: () => void;
};

const LANG_OPTIONS = [
  { id: "local" as const, label: "Yerli" },
  { id: "international" as const, label: "Yabancı" },
  { id: "mixed" as const, label: "Karışık" },
];

const ENERGY_OPTIONS = [
  { id: "slow" as const, label: "Slow" },
  { id: "medium" as const, label: "Orta Tempo" },
  { id: "energetic" as const, label: "Hareketli" },
];

function SongCard({
  song,
  selected,
  onSelect,
}: {
  song: MomentSong;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex w-full min-w-0 flex-col ${option(selected)}`}
    >
      <span className="block w-full truncate">{song.title}</span>
      <span className={`block w-full truncate text-[13px] ${selected ? "text-[#FAFAFB]/70" : "text-[#55555B]"}`}>{song.artist}</span>
    </button>
  );
}

const chip = (selected: boolean) => `min-h-11 py-2 text-center ${option(selected)}`;

function MomentCard({
  moment,
  selection,
  onUpdate,
  hasSongs,
}: {
  moment: ReturnType<typeof getMomentsForEventType>[0];
  selection: MomentSelection;
  onUpdate: (sel: Partial<MomentSelection>) => void;
  hasSongs: boolean;
}) {
  const [showCustom, setShowCustom] = useState(false);

  const langForFilter =
    selection.musicPref === "local"
      ? "tr"
      : selection.musicPref === "international"
      ? "en"
      : "mixed";

  const suggestedSongs = hasSongs
    ? getSongsForMoment(moment.id, {
        language: langForFilter,
        energy: selection.energy || undefined,
        moods: selection.moods,
      })
    : [];

  return (
    <div className="border-b border-[#0E0E10]/15 py-6">
      {/* Başlık — her zaman görünür */}
      <h3 className="text-[clamp(20px,1.7vw,28px)] leading-tight">{moment.label}</h3>
      {moment.description && (
        <p className="mt-1.5 text-[#55555B]">{moment.description}</p>
      )}

      {/* Önemli mi? */}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={selection.important}
          onClick={() => onUpdate({ important: true })}
          className={chip(selection.important)}
        >
          Evet, önemli
        </button>
        <button
          type="button"
          aria-pressed={!selection.important}
          onClick={() => onUpdate({ important: false })}
          className={`min-h-11 cursor-pointer border py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0E10] ${
            !selection.important
              ? "border-[#0E0E10]/40 text-[#0E0E10]"
              : "border-[#0E0E10]/15 text-[#55555B] hover:border-[#0E0E10]/50"
          }`}
        >
          Geç
        </button>
      </div>

      {/* Önemliyse ayrıntılar */}
      <AnimatePresence>
        {selection.important && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="space-y-8 px-0.5 pt-8 pb-1">

              <label className="block max-w-xs text-[#55555B]">
                Başlangıç saati
                <input
                  type="time"
                  value={selection.startTime ?? ""}
                  onChange={(e) => onUpdate({ startTime: e.target.value })}
                  className={field}
                />
              </label>

              <fieldset>
                <legend className={`mb-3 text-[#55555B] ${label}`}>
                  Bu an nasıl hissettirsin?
                </legend>
                <div className="flex flex-wrap gap-2">
                  {MOMENT_MOODS.map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      aria-pressed={selection.moods.includes(mood)}
                      onClick={() => {
                        const next = selection.moods.includes(mood)
                          ? selection.moods.filter((m) => m !== mood)
                          : [...selection.moods, mood];
                        onUpdate({ moods: next });
                      }}
                      className={`px-4 ${chip(selection.moods.includes(mood))}`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={`mb-3 text-[#55555B] ${label}`}>
                  Müzik tercihi
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selection.musicPref === opt.id}
                      onClick={() => onUpdate({ musicPref: opt.id })}
                      className={`px-2 ${chip(selection.musicPref === opt.id)}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={`mb-3 text-[#55555B] ${label}`}>
                  Enerji seviyesi
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {ENERGY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selection.energy === opt.id}
                      onClick={() => onUpdate({ energy: opt.id })}
                      className={`px-2 ${chip(selection.energy === opt.id)}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {/* Önerilen şarkılar — yalnızca şarkı veritabanı olan anlar */}
              {hasSongs && suggestedSongs.length > 0 && (
                <fieldset>
                  <legend className={`mb-3 text-[#55555B] ${label}`}>
                    Önerilen Şarkılar
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {suggestedSongs.map((song) => (
                      <SongCard
                        key={song.id}
                        song={song}
                        selected={selection.selectedSongId === song.id}
                        onSelect={() =>
                          onUpdate({
                            selectedSongId:
                              selection.selectedSongId === song.id
                                ? undefined
                                : song.id,
                          })
                        }
                      />
                    ))}
                  </div>
                </fieldset>
              )}

              {/* Kendi şarkısı */}
              {hasSongs && (
                <div>
                  <button
                    type="button"
                    aria-expanded={showCustom}
                    onClick={() => setShowCustom((v) => !v)}
                    className={`text-[#55555B] ${textButton}`}
                  >
                    Kendi şarkımı ekle
                  </button>

                  <AnimatePresence>
                    {showCustom && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            placeholder="Şarkı adı"
                            aria-label="Şarkı adı"
                            value={selection.customSong?.name ?? ""}
                            onChange={(e) =>
                              onUpdate({
                                customSong: {
                                  ...selection.customSong,
                                  name: e.target.value,
                                },
                              })
                            }
                            className={field}
                          />
                          <input
                            type="url"
                            placeholder="Spotify URL"
                            aria-label="Spotify URL"
                            value={selection.customSong?.spotifyUrl ?? ""}
                            onChange={(e) =>
                              onUpdate({
                                customSong: {
                                  ...selection.customSong,
                                  spotifyUrl: e.target.value,
                                },
                              })
                            }
                            className={field}
                          />
                          <input
                            type="url"
                            placeholder="YouTube URL"
                            aria-label="YouTube URL"
                            value={selection.customSong?.youtubeUrl ?? ""}
                            onChange={(e) =>
                              onUpdate({
                                customSong: {
                                  ...selection.customSong,
                                  youtubeUrl: e.target.value,
                                },
                              })
                            }
                            className={field}
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const defaultSelection = (): MomentSelection => ({
  important: false,
  moods: [],
  musicPref: "",
  energy: "",
  selectedSongId: undefined,
  customSong: undefined,
});

function CustomMomentForm({ onAdd }: { onAdd: (m: CustomMoment) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [note, setNote] = useState("");

  const handleAdd = () => {
    if (!name.trim()) return;
    // Vitrin görünümünde emoji yok; alan veri şeklini korumak için boş gider
    onAdd({ id: `custom-${Date.now()}`, label: name.trim(), emoji: "", startTime, note });
    setName(""); setStartTime(""); setNote("");
    setOpen(false);
  };

  return (
    <div className="border-b border-[#0E0E10]/15 py-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={textButton}
      >
        Özel an ekle
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-6 px-0.5 pt-4 pb-1">
              <input
                type="text"
                placeholder="An adı (ör. Pasta kesimi, Sürpriz)"
                aria-label="An adı"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={field}
              />
              <label className="block max-w-xs text-[#55555B]">
                Başlangıç saati
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={field}
                />
              </label>
              <textarea
                placeholder="Not (isteğe bağlı)"
                aria-label="Not"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className={`${field} resize-none`}
              />
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={!name.trim()}
                  className={primary}
                >
                  Ekle
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className={`text-[#55555B] ${textButton}`}
                >
                  İptal
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CustomMomentRow({ moment, onRemove }: { moment: CustomMoment; onRemove: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#0E0E10]/15 py-4">
      <p className="min-w-0">
        <span>{moment.label}</span>
        {moment.startTime && <span className="ml-3 tabular-nums text-[#55555B]">{moment.startTime}</span>}
        {moment.note && <span className="text-[#55555B]"> — {moment.note}</span>}
      </p>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${moment.label} anını kaldır`}
        className={`shrink-0 text-[#55555B] ${textButton}`}
      >
        Kaldır
      </button>
    </div>
  );
}

export default function StepMoments({ data, update, onNext }: Props) {
  const moments = getMomentsForEventType(data.eventType);
  const customMoments: CustomMoment[] = data.customMoments ?? [];

  const [selections, setSelections] = useState<Record<string, MomentSelection>>(
    () => {
      const init: Record<string, MomentSelection> = {};
      moments.forEach((m) => {
        init[m.id] = data.momentSelections?.[m.id] ?? defaultSelection();
      });
      return init;
    }
  );

  const updateMoment = (momentId: string, partial: Partial<MomentSelection>) => {
    const next = { ...selections, [momentId]: { ...selections[momentId], ...partial } };
    setSelections(next);
    update({ momentSelections: next });
  };

  const addCustomMoment = (m: CustomMoment) => {
    update({ customMoments: [...customMoments, m] });
  };

  const removeCustomMoment = (id: string) => {
    update({ customMoments: customMoments.filter((m) => m.id !== id) });
  };

  if (moments.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-center text-[#55555B]">
          Bu etkinlik türü için önemli anlar henüz tanımlanmadı.
        </p>
        <div className="mt-8 border-t border-[#0E0E10]/15">
          <CustomMomentForm onAdd={addCustomMoment} />
          {customMoments.map((cm) => (
            <CustomMomentRow key={cm.id} moment={cm} onRemove={() => removeCustomMoment(cm.id)} />
          ))}
        </div>
        <button type="button" onClick={onNext} className={`mt-10 w-full ${primary}`}>
          Devam
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mx-auto -mt-6 max-w-[48ch] text-center leading-relaxed text-[#55555B] lg:-mt-10">
        Her an için müzik yönlendirmesi almak ister misin? Önemli olmayan anları atlayabilirsin.
      </p>

      <div className="mt-8 border-t border-[#0E0E10]/15">
        {moments.map((moment) => (
          <MomentCard
            key={moment.id}
            moment={moment}
            selection={selections[moment.id] ?? defaultSelection()}
            onUpdate={(partial) => updateMoment(moment.id, partial)}
            hasSongs={moment.hasSongDatabase}
          />
        ))}

        {/* Eklenmiş özel anlar */}
        {customMoments.map((cm) => (
          <CustomMomentRow key={cm.id} moment={cm} onRemove={() => removeCustomMoment(cm.id)} />
        ))}

        <CustomMomentForm onAdd={addCustomMoment} />
      </div>

      <button type="button" onClick={onNext} className={`mt-10 w-full ${primary}`}>
        Devam
      </button>
    </div>
  );
}
