"use client";

import { useLayoutEffect } from "react";
import Lenis from "lenis";

/** Ataletli kaydırma. Her sayfayla yeniden kurulur, önceki sayfanın hızı taşınmaz.
 *  Layout effect: Next yeni sayfayı başa sarmadan önce eskisi kapanmış olmalı. */
export default function SmoothScroll() {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09, stopInertiaOnNavigate: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
