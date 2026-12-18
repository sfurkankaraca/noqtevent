import { ViewTransition } from "react";

/** "/etkinlikler/after-party" → paylaşılan görsel adı. Etkinlik sayfası olmayan bağlantılarda yok. */
export const coverName = (href: string) => (href.startsWith("/etkinlikler/") ? `kapak-${href.split("/").pop()}` : undefined);

/** Aynı ada sahip görsel, iki sayfa arasında yer ve boy değiştirerek taşınır. */
export default function Cover({ name, children }: { name?: string; children: React.ReactNode }) {
  return <ViewTransition name={name} share="vt-cover" default="none">{children}</ViewTransition>;
}
