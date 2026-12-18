"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

let seen = false;
export const markSeen = () => { seen = true; };

/** Logo açılışı: yalnızca siteye ana sayfadan girildiğinde, bir kez. */
export default function Intro() {
  const [show] = useState(() => !seen);
  useEffect(markSeen, []);
  if (!show) return null;
  return (
    <div className="vt-intro" aria-hidden>
      <span><Image src="/vitrin/noqt-yazi.png" alt="" width={480} height={136} loading="eager" className="h-9 w-auto brightness-0 lg:h-12" /></span>
    </div>
  );
}
