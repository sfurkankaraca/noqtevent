import { ViewTransition } from "react";

/** "/etkinlikler/after-party" → paylaşılan görsel adı; sanatçı sayfalarında artistCover ile aynı ad. Diğer bağlantılarda yok. */
export const coverName = (href: string) => {
  const slug = href.split("/").pop();
  if (href.startsWith("/etkinlikler/")) return `kapak-${slug}`;
  if (href.startsWith("/sanatcilar/")) return `sanatci-${slug}`;
  return undefined;
};

/** Aynı ada sahip görsel, iki sayfa arasında yer ve boy değiştirerek taşınır. */
export default function Cover({ name, children }: { name?: string; children: React.ReactNode }) {
  return <ViewTransition name={name} share="vt-cover" default="none">{children}</ViewTransition>;
}
