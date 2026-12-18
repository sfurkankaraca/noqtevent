import { ViewTransition } from "react";
import { vitrinFont } from "./font";
import "./vitrin.css";

/** Vitrin sayfalarının ortak kabuğu: font, renk ve sayfa geçişi. */
export default function VitrinPage({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter="vt-page" exit="vt-page" default="none">
      <div className={`vitrin ${vitrinFont.className} bg-[#FAFAFB] text-[#0E0E10] ${className}`}>{children}</div>
    </ViewTransition>
  );
}
