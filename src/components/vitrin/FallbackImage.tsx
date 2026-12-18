"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

/** Dış kaynaklı görsel açılmazsa (ör. süresi dolmuş Google Haritalar bağlantısı) yerine `fallback` gösterir. */
export default function FallbackImage({ fallback = null, alt, ...props }: ImageProps & { fallback?: React.ReactNode }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <>{fallback}</>;
  return <Image alt={alt} {...props} onError={() => setBroken(true)} />;
}
