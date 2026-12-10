// Müşteriye özel bağlantıların (teklif, teslimat) tahmin edilemeyen son eki.
// Bulgu 11 (güvenlik taraması 2026-09-04): eskiden son ek kayıt kimliğinin ilk
// 6 hanesiydi (24 bit); müşteri adı bilinirse bağlantı denenerek bulunabilirdi.
// 8 bayt = 64 bit rastgele. Web Crypto hem tarayıcıda hem sunucuda vardır.
export function randomSuffix(bytes = 8): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}
