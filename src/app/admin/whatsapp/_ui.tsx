import Link from "next/link";

export const card = "bg-white rounded-2xl border border-border p-5";
export const input = "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20";
export const btn = "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50";
export const btnPrimary = `${btn} bg-[#128C7E] text-white hover:bg-[#0e7268]`;
export const btnGhost = `${btn} border border-border bg-white hover:bg-secondary`;
export const btnDanger = `${btn} text-red-600 hover:bg-red-50`;

const TABS = [
  { href: "/admin/whatsapp", label: "Gelen kutusu" },
  { href: "/admin/whatsapp/hazir-mesajlar", label: "Hazır mesajlar" },
  { href: "/admin/whatsapp/sablonlar", label: "Şablonlar" },
  { href: "/admin/whatsapp/hatlar", label: "Hatlar" },
];

export function WaHeader({ active, title, subtitle }: { active: string; title: string; subtitle?: string }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap px-3 py-2 text-sm border-b-2 -mb-px ${
              active === t.href ? "border-foreground text-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function LinePicker({ lines, current, basePath }: {
  lines: { id: string; brand: string }[]; current: string | null; basePath: string;
}) {
  if (lines.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {lines.map((l) => (
        <Link
          key={l.id}
          href={`${basePath}?hat=${l.id}`}
          className={`rounded-full px-3 py-1 text-xs border ${current === l.id ? "bg-foreground text-background border-foreground" : "border-border bg-white"}`}
        >
          {l.brand}
        </Link>
      ))}
    </div>
  );
}

export function NoLines() {
  return (
    <div className={`${card} text-center py-10`}>
      <p className="font-medium">Henüz WhatsApp hattı yok</p>
      <p className="text-sm text-muted-foreground mt-1">
        Önce <Link href="/admin/whatsapp/hatlar" className="underline">Hatlar</Link> sekmesinden bir marka hattı ekle.
      </p>
    </div>
  );
}

export const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Taslak", cls: "bg-secondary text-muted-foreground" },
  PENDING: { label: "Meta incelemede", cls: "bg-amber-50 text-amber-700" },
  APPROVED: { label: "Onaylı", cls: "bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "Reddedildi", cls: "bg-red-50 text-red-700" },
  PAUSED: { label: "Durduruldu", cls: "bg-orange-50 text-orange-700" },
  DISABLED: { label: "Kapatıldı", cls: "bg-red-50 text-red-700" },
};
