"use client";

import { useState } from "react";
import Image from "next/image";

/** Önce kapak görseli; tıklanınca oynatıcı yüklenir. Sayfa açılışını hafif tutar. */
export default function YouTubeLite({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden bg-[#0E0E10]">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
      ) : (
        <button type="button" onClick={() => setOn(true)} aria-label={`${title} — oynat`} className="group absolute inset-0 cursor-pointer">
          <Image src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" fill sizes="(min-width: 1024px) 42vw, 100vw" className="object-cover opacity-90 transition-opacity duration-500 group-hover:opacity-100" />
          <span className="absolute bottom-4 left-4 text-[13px] font-medium uppercase tracking-[0.03em] text-white">Oynat ▶</span>
        </button>
      )}
    </div>
  );
}
