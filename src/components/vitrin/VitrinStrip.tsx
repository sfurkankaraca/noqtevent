"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { VITRIN } from "@/lib/vitrin";
import Cover, { coverName } from "./Cover";

const N = VITRIN.length;

// Açılışta ortada duran kare; bir etkinliğe girilip dönülünce o kare ortada kalır.
// Yalnızca tıklamayla değişir, bu yüzden sunucuda hep 1.
let last = 1;
let returning = false;

/** Karenin ortaya uzaklığı; şerit sonsuz döndüğü için [-N/2, N/2) aralığına sarılır. */
const offset = (i: number, p: number) => ((((i - p + N / 2) % N) + N) % N) - N / 2;

/** Kareler bitişik: ortadaki --e kadar büyür, komşuları o kadar yana açılır. */
function place(d: number) {
  const grow = Math.max(0, 1 - Math.abs(d));
  const push = Math.min(1, Math.max(0, d)) - 0.5;
  return {
    transform: `translate3d(calc(50vw + var(--w) * ${(d - 0.5).toFixed(4)} + var(--e) * ${push.toFixed(4)}), 0, 0)`,
    width: `calc(var(--w) + var(--e) * ${grow.toFixed(4)})`,
  };
}

export default function VitrinStrip() {
  const root = useRef<HTMLDivElement>(null);
  const [start] = useState(last);
  const [back] = useState(returning);
  // Aynı etkinliğe giden birden çok kare var: paylaşılan adı yalnızca tıklanan kare taşır
  const [picked, setPicked] = useState(returning ? last : -1);
  const go = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pos = start;
    let target = start;
    let frame = 0;
    let before = 0;
    let snap: ReturnType<typeof setTimeout> | undefined;
    let drag: { id: number; x: number; from: number; moved: boolean } | null = null;
    let suppressClick = false;

    const draw = () => cards.forEach((c, i) => Object.assign(c.style, place(offset(i, pos))));
    const tick = (now: number) => {
      const dt = before ? Math.min(now - before, 50) : 16.7;
      before = now;
      const gap = target - pos;
      const done = still.matches || Math.abs(gap) < 0.0005;
      pos = done ? target : pos + gap * (1 - 0.93 ** (dt / 16.7));
      draw();
      frame = done ? 0 : requestAnimationFrame(tick);
      if (done) before = 0;
    };
    const move = (t: number) => {
      target = t;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const settle = (ms: number) => {
      clearTimeout(snap);
      snap = setTimeout(() => move(Math.round(target)), ms);
    };
    const cardWidth = () => Math.min(...cards.map((c) => c.offsetWidth)) || 1;

    go.current = (i) => {
      clearTimeout(snap);
      move(Math.round(target) + Math.round(offset(i, Math.round(target))));
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      const px = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : 1);
      move(target + px / (cardWidth() * 1.4));
      settle(260);
    };
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step) {
        e.preventDefault();
        move(Math.round(target) + step);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.button) return;
      suppressClick = false;
      clearTimeout(snap);
      drag = { id: e.pointerId, x: e.clientX, from: target, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) move(drag.from - dx / cardWidth());
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      suppressClick = drag.moved;
      // Kısa bir fiske de bir sonraki kareye geçirir
      if (drag.moved) {
        const raw = drag.from - dx / cardWidth();
        move(Math.abs(dx) > 30 && Math.round(raw) === drag.from ? drag.from - Math.sign(dx) : Math.round(raw));
      } else settle(0);
      drag = null;
    };
    const onCancel = () => {
      drag = null;
      settle(0);
    };
    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(snap);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("click", onClick, true);
    };
  }, [start]);

  return (
    <div
      ref={root}
      role="group"
      aria-label="Etkinlikler"
      className="relative h-[calc((var(--w)+var(--e))*1.25+44px)] w-full cursor-grab touch-pan-y overflow-clip select-none active:cursor-grabbing [--e:calc(var(--w)*0.17)] [--w:min(62vw,40svh)] lg:[--w:max(15vw,min(20vw,32svh))]"
    >
      {VITRIN.map((v, i) => (
        <Link
          key={v.img}
          href={v.href}
          draggable={false}
          onClick={() => { last = i; returning = true; setPicked(i); }}
          onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) go.current(i); }}
          className="absolute left-0 top-0 block will-change-transform focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
          style={place(offset(i, start))}
        >
          <span className="vt-fade block h-11 overflow-hidden text-[13px] leading-[1.35] font-medium tracking-[0.03em] whitespace-nowrap uppercase">
            <span lang={v.lang}>{v.title}</span>
            <br />
            {v.sub}
          </span>
          <Cover name={i === picked ? coverName(v.href) : undefined}><span className={`relative block aspect-[4/5] w-full bg-[#E7E7E9] ${back && i === start ? "" : "vt-open"}`} style={{ "--i": Math.abs(offset(i, start)) } as React.CSSProperties}>
            <Image src={v.img} alt="" fill loading="eager" draggable={false} sizes="(min-width: 1024px) 48vw, 110vw" className="object-cover" style={{ objectPosition: v.pos }} />
          </span></Cover>
        </Link>
      ))}
    </div>
  );
}
