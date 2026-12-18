"use client";

import { useState, useTransition } from "react";
import { submitContactMessage } from "@/app/iletisim/actions";

const PROFILES = ["Çift", "Otel veya mekân", "Organizatör", "Marka veya şirket", "Diğer"];
const field = "mt-1 w-full rounded-none border-b border-[#0E0E10]/40 bg-transparent py-3 text-lg outline-none placeholder:text-[#66666C] focus:border-[#0E0E10] focus:shadow-[0_1px_0_#0E0E10]";

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await submitContactMessage(data);
        setStatus("sent");
      } catch {
        setStatus("error");
      }
    });
  }

  if (status === "sent") {
    return <p role="status" className="mt-24 text-center text-[clamp(22px,2.4vw,40px)] leading-tight">Mesajınız bize ulaştı. Görüşmek üzere.</p>;
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-2xl space-y-10 lg:mt-24">
      {/* Seçim, panelde mesajın etkinlik türü alanında görünür */}
      <fieldset>
        <legend className="text-[#55555B]">Siz kimsiniz?</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {PROFILES.map((p) => (
            <label key={p} className="cursor-pointer border border-[#0E0E10]/40 px-4 py-3 transition-colors has-checked:bg-[#0E0E10] has-checked:text-[#FAFAFB] has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
              <input type="radio" name="eventType" value={p} required className="sr-only" />
              {p}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-10 sm:grid-cols-2">
        <label className="block text-[#55555B]">Ad soyad<input name="name" required maxLength={120} autoComplete="name" className={`${field} text-[#0E0E10]`} /></label>
        <label className="block text-[#55555B]">E-posta<input name="email" type="email" required maxLength={200} autoComplete="email" className={`${field} text-[#0E0E10]`} /></label>
      </div>
      <label className="block text-[#55555B]">Etkinlik<textarea name="message" required rows={4} maxLength={3000} placeholder="Tarih, şehir, kişi sayısı" className={`${field} resize-none text-[#0E0E10]`} /></label>
      {status === "error" && <p role="alert">Mesaj gönderilemedi. Tekrar deneyin ya da booking@noqt.events adresine yazın.</p>}
      <button type="submit" disabled={pending} className="w-full cursor-pointer bg-[#0E0E10] py-5 text-[#FAFAFB] transition-opacity hover:opacity-80 disabled:opacity-50">{pending ? "Gönderiliyor" : "Gönder"}</button>
    </form>
  );
}
