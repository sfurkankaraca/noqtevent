"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import Words from "./Words";
import { markSeen } from "./Intro";

const MAIN = [
  { href: "/etkinlikler", label: "Etkinlikler" },
  { href: "/sanatcilar", label: "Sanatçılar" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/iletisim", label: "İletişim" },
  { href: "/planla", label: "Teklif al" },
];
const SUB = [
  { href: "/salonlar", label: "Oteller ve salonlar" },
  { href: "/organizatorler", label: "Organizatörler" },
  { href: "/konseptler", label: "Konseptler" },
  { href: "/journal", label: "Journal" },
  { href: "https://www.instagram.com/noqtevents", label: "Instagram" },
];

function Logo({ invert = false }: { invert?: boolean }) {
  return <Image src="/vitrin/noqt-yazi.png" alt="noqt events" width={480} height={136} loading="eager" className={`h-[21px] w-auto brightness-0 ${invert ? "invert" : ""}`} />;
}

const bar = "flex items-center justify-between px-5 pt-5 lg:px-[4.2vw] lg:pt-8";
const small = "py-3 text-[13px] font-medium uppercase tracking-[0.03em]";

export default function VitrinHeader() {
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(markSeen, []);
  const close = () => menu.current?.close();

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 z-40 text-white mix-blend-difference *:pointer-events-auto ${bar}`}>
        <Link href="/" className="py-3"><Logo invert /></Link>
        <button type="button" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={`cursor-pointer ${small}`}>Menü</button>
      </header>

      <dialog
        ref={menu}
        aria-label="Menü"
        className="vt-menu m-0 h-dvh max-h-none w-screen max-w-none overscroll-contain bg-[#FAFAFB]/75 text-[#0E0E10] backdrop-blur-[50px] backdrop:bg-transparent"
        data-lenis-prevent
      >
        <div className="flex min-h-full flex-col justify-between">
          <div className={bar}>
            <Link href="/" onClick={close} className="py-3"><Logo /></Link>
            <button type="button" onClick={close} className={`cursor-pointer ${small}`}>Kapat</button>
          </div>
          <nav aria-label="Ana menü" className="vt-dim flex flex-col items-center py-8">
            {MAIN.map((l, i) => (
              <Link key={l.href} href={l.href} onClick={close} className="py-1.5 text-[34px] leading-[1.25] tracking-[0.03em] lg:text-[49px]"><Words from={i}>{l.label}</Words></Link>
            ))}
          </nav>
          <nav aria-label="Diğer sayfalar" className="vt-dim flex flex-wrap justify-center gap-x-8 px-5 pb-6 lg:gap-x-16 lg:pb-10">
            {SUB.map((l) => (
              <Link key={l.href} href={l.href} onClick={close} className={small}>{l.label}</Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
