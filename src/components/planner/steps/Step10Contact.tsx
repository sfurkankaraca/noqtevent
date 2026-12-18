"use client";

import { useState } from "react";
import { type PlannerData } from "../PlannerStore";
import { submitInquiry } from "@/app/planla/actions";
import { field, primary } from "./ui";

type Props = {
  data: PlannerData;
  update: (p: Partial<PlannerData>) => void;
  onSubmit: (availabilityWarning?: boolean) => void;
};

export default function Step10Contact({ data, update, onSubmit }: Props) {
  const [loading, setLoading] = useState(false);

  const valid =
    data.name && data.surname && data.email && data.phone;

  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!valid) return;
    setLoading(true);
    setError(null);
    try {
      const result = await submitInquiry(data);
      onSubmit(result.availabilityWarning);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu, tekrar dene.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <p className="-mt-6 text-center leading-relaxed text-[#55555B] lg:-mt-10">
        Deneyim taslağın hazır. İletişim bilgilerini girerek bize ilet,
        en kısa sürede ulaşalım.
      </p>

      <div className="grid gap-10 sm:grid-cols-2">
        <label className="block text-[#55555B]">
          İsim
          <input
            type="text"
            autoComplete="given-name"
            value={data.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Ayşe"
            className={field}
          />
        </label>
        <label className="block text-[#55555B]">
          Soyisim
          <input
            type="text"
            autoComplete="family-name"
            value={data.surname}
            onChange={(e) => update({ surname: e.target.value })}
            placeholder="Yılmaz"
            className={field}
          />
        </label>
      </div>

      <label className="block text-[#55555B]">
        E-posta
        <input
          type="email"
          autoComplete="email"
          value={data.email}
          onChange={(e) => update({ email: e.target.value })}
          placeholder="ayse@example.com"
          className={field}
        />
      </label>

      <label className="block text-[#55555B]">
        Telefon
        <input
          type="tel"
          autoComplete="tel"
          value={data.phone}
          onChange={(e) => update({ phone: e.target.value })}
          placeholder="+90 5xx xxx xx xx"
          className={field}
        />
      </label>

      <label className="block text-[#55555B]">
        Etkinlik Tarihi <span className="opacity-60">(yaklaşık)</span>
        <input
          type="date"
          value={data.eventDate}
          onChange={(e) => update({ eventDate: e.target.value })}
          className={field}
        />
      </label>

      {error && (
        <p role="alert" className="border-l-2 border-[#0E0E10] pl-4">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={!valid || loading}
        className={`w-full ${primary}`}
      >
        {loading ? "Gönderiliyor..." : "Deneyim Taslağımı Gönder"}
      </button>

      <p className="text-center text-[13px] text-[#55555B]">
        Bilgilerin yalnızca seninle iletişim kurmak için kullanılır.
        Asla üçüncü şahıslarla paylaşılmaz.
      </p>
    </div>
  );
}
