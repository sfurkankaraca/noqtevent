import Link from "next/link";
import SmoothScroll from "./SmoothScroll";

const LINKS = [
  { href: "/salonlar", label: "Oteller ve salonlar" },
  { href: "/organizatorler", label: "Organizatörler" },
  { href: "/sanatcilar", label: "Sanatçılar" },
  { href: "/konseptler", label: "Konseptler" },
  { href: "/ortaklar", label: "Ortaklar" },
  { href: "/memory-drive", label: "Memory Drive" },
  { href: "/dijital-davetiye", label: "Dijital davetiye" },
  { href: "/journal", label: "Journal" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/gizlilik", label: "Gizlilik" },
  { href: "/kosullar", label: "Koşullar" },
  { href: "https://noqt.club/cerez-politikasi", label: "Çerezler" },
];

export default function VitrinFooter() {
  return (
    <footer className="px-5 pt-28 pb-24 lg:px-[8vw] lg:pt-40 lg:pb-12">
      <SmoothScroll />
      <a href="mailto:booking@noqt.events" className="text-[clamp(28px,5vw,72px)] leading-tight transition-opacity hover:opacity-50">booking@noqt.events</a>
      <p className="mt-3">Kayseri, Nevşehir, Kapadokya</p>
      <nav aria-label="Alt menü" className="vt-dim mt-16 flex max-w-4xl flex-wrap gap-x-8 text-[13px] font-medium tracking-[0.03em] uppercase">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="py-2.5">{l.label}</Link>
        ))}
      </nav>
    </footer>
  );
}
