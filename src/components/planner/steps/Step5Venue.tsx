"use client";

import { VENUE_TYPES, type PlannerData } from "../PlannerStore";
import { motion, AnimatePresence } from "framer-motion";
import { field, option, primary } from "./ui";

type Props = {
  data: PlannerData;
  update: (p: Partial<PlannerData>) => void;
  onNext: () => void;
};

export default function Step5Venue({ data, update, onNext }: Props) {
  const selectYesNo = (has: boolean) => {
    update({ hasVenue: has });
  };

  const canContinue = data.hasVenue !== null;

  return (
    <div className="mx-auto max-w-xl space-y-12">
      {/* Tahmini davetli sayısı — her zaman göster */}
      <label className="block text-[#55555B]">
        Tahmini davetli sayısı
        <input
          type="number"
          min={1}
          inputMode="numeric"
          value={data.guestCount}
          onChange={(e) => update({ guestCount: e.target.value })}
          placeholder="ör. 150"
          className={field}
        />
      </label>

      {/* Mekan var mı? */}
      <fieldset>
        <legend className="text-[#55555B]">Mekanın var mı?</legend>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={data.hasVenue === true}
            onClick={() => selectYesNo(true)}
            className={option(data.hasVenue === true)}
          >
            Evet, mekanım var
          </button>
          <button
            type="button"
            aria-pressed={data.hasVenue === false}
            onClick={() => selectYesNo(false)}
            className={option(data.hasVenue === false)}
          >
            Hayır, yardım istiyorum
          </button>
        </div>
      </fieldset>

      <AnimatePresence mode="wait">
        {data.hasVenue === true && (
          <motion.div
            key="has-venue"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            <label className="block text-[#55555B]">
              Mekan adı
              <input
                type="text"
                value={data.venueName}
                onChange={(e) => update({ venueName: e.target.value })}
                placeholder="ör. Çırağan Palace, Villa Kalamış…"
                className={field}
              />
            </label>
          </motion.div>
        )}

        {data.hasVenue === false && (
          <motion.fieldset
            key="no-venue"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
          >
            <legend className="text-[#55555B]">Hangi tip mekan hayal ediyorsun?</legend>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {VENUE_TYPES.map((vt) => (
                <button
                  key={vt.id}
                  type="button"
                  aria-pressed={data.venueType === vt.id}
                  onClick={() => update({ venueType: vt.id })}
                  className={option(data.venueType === vt.id)}
                >
                  {vt.label}
                </button>
              ))}
            </div>
          </motion.fieldset>
        )}
      </AnimatePresence>

      {canContinue && (
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={onNext}
          className={`w-full ${primary}`}
        >
          Devam Et
        </motion.button>
      )}
    </div>
  );
}
