// Planlayıcının vitrin görünümü: tüm adımlar aynı sınıfları kullanır.

/** 13px büyük harf etiket */
export const label = "text-[13px] font-medium uppercase tracking-[0.03em]";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0E10]";

/** Seçilebilir satır/kutu: seçiliyken siyah dolu */
export const option = (selected: boolean) =>
  `min-h-[52px] cursor-pointer border px-4 py-3 text-left transition-colors ${focus} ${
    selected
      ? "border-[#0E0E10] bg-[#0E0E10] text-[#FAFAFB]"
      : "border-[#0E0E10]/15 text-[#0E0E10] hover:border-[#0E0E10]/50"
  }`;

/** Alt çizgili metin alanı */
export const field =
  "mt-1 w-full rounded-none border-b border-[#0E0E10]/40 bg-transparent py-3 text-lg text-[#0E0E10] outline-none placeholder:text-[#66666C] focus:border-[#0E0E10] focus:shadow-[0_1px_0_#0E0E10]";

/** Siyah ana düğme */
export const primary = `inline-flex min-h-[52px] cursor-pointer items-center justify-center bg-[#0E0E10] px-8 py-4 text-[#FAFAFB] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 ${focus}`;

/** Alt çizgili metin düğmesi */
export const textButton = `inline-flex min-h-11 cursor-pointer items-center underline decoration-1 underline-offset-[0.3em] transition-opacity hover:opacity-50 ${focus}`;
