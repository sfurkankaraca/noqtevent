"use client";

import { EVENT_TYPES, type PlannerData } from "../PlannerStore";
import { option } from "./ui";

type Props = {
  data: PlannerData;
  update: (p: Partial<PlannerData>) => void;
  onNext: () => void;
};

export default function Step1EventType({ data, update, onNext }: Props) {
  const select = (id: string) => {
    update({ eventType: id });
    setTimeout(onNext, 200);
  };

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:gap-3">
      {EVENT_TYPES.map((type) => {
        const selected = data.eventType === type.id;
        return (
          <button
            key={type.id}
            type="button"
            aria-pressed={selected}
            onClick={() => select(type.id)}
            className={`flex min-h-[88px] items-end break-words ${option(selected)}`}
          >
            {type.label}
          </button>
        );
      })}
    </div>
  );
}
