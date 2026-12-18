"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";
import ArtistBookingWizard from "@/components/artist-booking/ArtistBookingWizard";
import type { FeeRange } from "@/lib/artistPricing";

export default function ArtistBookingButton({
  artistId,
  artistName,
  baseFeeMin = null,
  baseFeeMax = null,
  eventTypeFees = null,
  className,
  children,
}: {
  artistId: string;
  artistName: string;
  baseFeeMin?: number | null;
  baseFeeMax?: number | null;
  eventTypeFees?: Record<string, FeeRange> | null;
  className?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? "Bu sanatçıyla planla"}
      </button>
      {/* Gövdeye taşınır: kaydırma animasyonlu üst öğe "fixed" konumu bozmasın.
          data-lenis-prevent: sihirbaz kendi içinde kayar. */}
      {open && createPortal(<div data-lenis-prevent>
        <AnimatePresence>
          {open && (
            <ArtistBookingWizard
              artistId={artistId}
              artistName={artistName}
              baseFeeMin={baseFeeMin}
              baseFeeMax={baseFeeMax}
              eventTypeFees={eventTypeFees}
              onClose={() => setOpen(false)}
            />
          )}
        </AnimatePresence>
      </div>, document.body)}
    </>
  );
}
