"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import Cover from "./Cover";
import { type Artist, artistCover, focus, photosOf, proxyVideo, roleOf, videosOf } from "@/lib/artists";

/** Portre kart. Videosu olan sanatçıda imleç üstündeyken sessiz önizleme oynar. */
export default function ArtistCard({ artist, eager }: { artist: Artist; eager?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [photo] = photosOf(artist);
  const clip = videosOf(artist)[0];
  const play = () => video.current?.play().catch(() => {});
  const stop = () => {
    const v = video.current;
    if (v) { v.pause(); v.currentTime = 0; }
  };

  return (
    <Link href={`/sanatcilar/${artist.id}`} className="group block" onPointerEnter={clip ? play : undefined} onPointerLeave={clip ? stop : undefined}>
      <Cover name={artistCover(artist.id)}>
        <span className="relative block aspect-[4/5] overflow-hidden bg-[#E7E7E9]">
          {photo ? (
            <Image src={photo} alt="" style={{ objectPosition: focus(artist, photo) }} fill loading={eager ? "eager" : "lazy"} sizes="(min-width: 1024px) 28vw, 46vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-[clamp(40px,5vw,80px)] text-[#0E0E10]/15">{artist.name.slice(0, 1)}</span>
          )}
          {clip && (
            <video ref={video} src={proxyVideo(clip)} muted loop playsInline preload="none" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 max-lg:hidden" />
          )}
        </span>
      </Cover>
      <span className="mt-4 block text-[clamp(17px,1.5vw,24px)] leading-tight">{artist.name}</span>
      <span className="mt-1.5 block truncate text-[#55555B]">{[roleOf(artist), artist.city].filter(Boolean).join(" · ")}</span>
    </Link>
  );
}
