"use client";

import { motion } from "framer-motion";
import { PARTNER_SERVICES, type PlannerData } from "../PlannerStore";
import { label, primary, textButton } from "./ui";

type Props = {
  data: PlannerData;
  update: (p: Partial<PlannerData>) => void;
  onNext: () => void;
};

const categories = [...new Set(PARTNER_SERVICES.map((s) => s.category))];

export default function Step6Services({ data, update, onNext }: Props) {
  const relevantServices = PARTNER_SERVICES.filter(
    (s) => !s.eventTypes || !data.eventType || s.eventTypes.includes(data.eventType)
  );

  const toggle = (id: string) => {
    const current = data.services;
    update({
      services: current.includes(id)
        ? current.filter((s) => s !== id)
        : [...current, id],
    });
  };

  return (
    <div className="space-y-12">
      <p className="mx-auto -mt-6 max-w-[48ch] text-center leading-relaxed text-[#55555B] lg:-mt-10">
        Yalnızca müzik değil — harika bir etkinliğin pek çok bileşeni var.
        Hangi hizmetlere ihtiyacın var?
      </p>

      {categories.map((cat, ci) => {
        const items = relevantServices.filter((s) => s.category === cat);
        if (items.length === 0) return null;
        return (
          <motion.fieldset
            key={cat}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: ci * 0.05 }}
            className="border-t border-[#0E0E10]/15 pt-5"
          >
            <legend className="sr-only">{cat}</legend>
            <p aria-hidden className={`mb-4 text-[#55555B] ${label}`}>{cat}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {items.map((svc) => {
                const selected = data.services.includes(svc.id);
                return (
                  <label
                    key={svc.id}
                    className={`flex min-h-[52px] cursor-pointer items-center justify-between gap-3 border px-4 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0E0E10] ${
                      selected
                        ? "border-[#0E0E10] bg-[#0E0E10] text-[#FAFAFB]"
                        : "border-[#0E0E10]/15 hover:border-[#0E0E10]/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggle(svc.id)}
                      className="sr-only"
                    />
                    <span>{svc.label}</span>
                    <span aria-hidden className={`size-3 shrink-0 border ${selected ? "border-[#FAFAFB] bg-[#FAFAFB]" : "border-[#0E0E10]/40"}`} />
                  </label>
                );
              })}
            </div>
          </motion.fieldset>
        );
      })}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex flex-col-reverse items-stretch gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <button type="button" onClick={onNext} className={`justify-center text-[#55555B] ${textButton}`}>
          Şimdilik geç
        </button>
        <button type="button" onClick={onNext} className={primary}>
          {data.services.length > 0 ? `Devam (${data.services.length})` : "Devam"}
        </button>
      </motion.div>
    </div>
  );
}
