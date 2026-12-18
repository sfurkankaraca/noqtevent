"use client";

import { GUEST_TYPES, type PlannerData } from "../PlannerStore";
import { option } from "./ui";

type Props = {
  data: PlannerData;
  update: (p: Partial<PlannerData>) => void;
  onNext: () => void;
};

export default function Step3Guests({ data, update, onNext }: Props) {
  const select = (id: string) => {
    update({ guestType: id });
    setTimeout(onNext, 200);
  };

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:gap-3">
      {GUEST_TYPES.map((gt) => {
        const selected = data.guestType === gt.id;
        return (
          <button
            key={gt.id}
            type="button"
            aria-pressed={selected}
            onClick={() => select(gt.id)}
            className={`py-4 ${option(selected)}`}
          >
            {gt.label}
          </button>
        );
      })}
    </div>
  );
}
