"use client";

import { useState } from "react";
import { proxyVideo } from "@/lib/artists";

// Sanatçı videoları çoğunlukla dikey (telefon/reels çekimi). Yönü dosyanın kendisinden
// okuyup (loadedmetadata) kartın oranını ona göre kurarız: dikey 9:16, yatay 16:9.
// Varsayılan dikey — çoğunluk dikey olduğu için ilk çizimde kayma olmasın.
// Telefonda dikeyler yana kaydırılan bir şerit, masaüstünde dikeyler üçlü, yataylar ikili sıra.

type Yon = "dikey" | "yatay";

export default function VideoClips({ clips, name }: { clips: string[]; name: string }) {
  const [yon, setYon] = useState<Record<string, Yon>>({});
  const tek = clips.length === 1;

  return (
    <div
      className={
        tek
          ? "flex justify-center"
          : "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0"
      }
    >
      {clips.map((v, i) => {
        const dikey = (yon[v] ?? "dikey") === "dikey";
        const boyut = tek
          ? dikey
            ? "w-[min(78vw,440px,calc(80svh*9/16))]"
            : "w-full lg:w-[70%]"
          : dikey
            ? "w-[min(72vw,calc(78svh*9/16))] shrink-0 snap-center sm:w-[44vw] lg:col-span-2 lg:w-auto"
            : "w-[88vw] shrink-0 snap-center lg:col-span-3 lg:w-auto";
        return (
          <video
            key={v}
            src={proxyVideo(v)}
            controls
            playsInline
            preload="metadata"
            aria-label={`${name} — performans videosu ${i + 1}`}
            onLoadedMetadata={(e) => {
              const el = e.currentTarget;
              if (!el.videoWidth || !el.videoHeight) return;
              const y: Yon = el.videoHeight > el.videoWidth ? "dikey" : "yatay";
              setYon((s) => (s[v] === y ? s : { ...s, [v]: y }));
            }}
            className={`${boyut} ${dikey ? "aspect-[9/16]" : "aspect-video"} bg-[#0E0E10] object-cover`}
          />
        );
      })}
    </div>
  );
}
