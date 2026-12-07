import type { ContractOffer } from "@/lib/customContracts";

// Admin'in sözleşme oluştururken seçebileceği hazır teklif özetleri.
// Değerler ilgili sözleşme PDF'inden birebir aktarılmıştır; PDF değişirse
// burası da güncellenmeli (çelişkide PDF geçerlidir).

export type OfferPreset = {
  key: string;
  label: string;
  title: string;
  clientName: string;
  offer: ContractOffer;
};

const DEDELI_CAVE_YILBASI_2026: OfferPreset = {
  key: "dedeli-cave-yilbasi-2026",
  label: "Dedeli Cave Hotel — Yılbaşı 2026",
  title: "Dedeli Cave Hotel — Yılbaşı 2026 Organizasyon Hizmet Sözleşmesi",
  clientName: "Dedeli Cave Hotel",
  offer: {
    facts: [
      { label: "Etkinlik", value: "Yılbaşı Etkinliği" },
      { label: "Mekân", value: "Dedeli Cave Hotel — Duayeri Mah. Barbaros 3. Sok., 50400 Ürgüp / Nevşehir" },
      { label: "Tarih", value: "31 Aralık 2026 (Perşembe)" },
      { label: "Kapı açılış", value: "19:00" },
      { label: "Program", value: "31 Aralık 2026, 19:00 → 01 Ocak 2027, 02:00" },
      { label: "Kurulum başlangıcı", value: "31 Aralık 2026, 12:00" },
      { label: "Söküm", value: "01 Ocak 2027, 16:00" },
      { label: "Sahne düzeni", value: "Tek sahne, tek etkinlik alanı" },
      { label: "Katılımcı", value: "Tahmini 150 kişi (azami kapasite 300 kişi)" },
    ],
    sections: [
      {
        title: "Sanatçı kadrosu ve program",
        note: "Madde 7",
        columns: ["Sanatçı", "Sahne / Alan", "Saat", "Süre"],
        rows: [
          ["Trios", "Gala Yemeği", "19:00 – 21:00", "2 saat"],
          ["Scorpio Mommy", "Ana Sahne (Warm Up)", "21:00 – 22:00", "1 saat"],
          ["Melike Karaköse", "Ana Sahne", "22:00 – 23:00", "1 saat"],
          ["Furkan Karaca", "Ana Sahne", "23:00 – 00:30", "1 saat 30 dakika"],
          ["nussknacker", "Ana Sahne (After Party)", "00:30 – 02:00", "1 saat 30 dakika"],
        ],
      },
      {
        title: "Teknik ekipman",
        note: "Madde 6",
        columns: ["Grup", "Ekipman", "Adet"],
        rows: [
          ["Efekt", "Sis makinesi", "2"],
          ["Işık", "Strobe", "4"],
          ["Işık", "Beam (moving head)", "4"],
          ["Işık", "Morfaze (fog/haze)", "2"],
          ["Ses", "15 inch JBL kule hoparlör", "2"],
          ["Ses", "2x18 inch subbas (218 sub)", "2"],
          ["Ses", "1x18 inch subbas (118 sub)", "1"],
          ["Ses", "Opera monitör", "4"],
          ["Ses", "Yamaha DBR15", "2"],
          ["DJ", "DJ masası ve DJ setup", "1 / 1"],
          ["Diğer", "Kablo, mikser, mikrofon, stand vb.", "Yeterli sayıda"],
        ],
      },
      {
        title: "Personel ve güvenlik kadrosu",
        note: "Madde 5.6 — 5 organizasyon personeli + 5 güvenlik görevlisi",
        columns: ["Görev", "Görev yeri", "Kişi"],
        rows: [
          ["Bileklik ve içecek fişi dağıtımı", "Karşılama stantları", "1"],
          ["Bilet kontrolü", "Etkinlik alanı girişi", "2"],
          ["Karşılama ve yer gösterme", "Etkinlik alanı", "2"],
          ["Giriş (kapı) güvenliği", "Aşağı giriş", "2"],
          ["Alan güvenliği", "Etkinlik alanı", "2"],
          ["Sahne güvenliği", "Sahne", "1"],
          ["Toplam", "", "10"],
        ],
      },
      {
        title: "Organizatörün hizmet kapsamı",
        note: "Madde 5.1",
        items: [
          "Trio ekibi ve DJ performansları",
          "Işık, ses, sis makinesi, DJ masası ve DJ setup kiralama, kurulum, işletme ve söküm",
          "Etkinlik süresince güvenlik görevlileri ve organizasyon personeli (ücret ve masrafları dahil)",
          "Etkinlik yönetimi ve akış koordinasyonu",
          "Sanatçı, ekip ve ekipmanın ulaşım ve lojistik giderleri",
          "Bistro masalar (25 adet)",
          "Etkinlik süresince sosyal medya amaçlı fotoğraf/video çekimleri",
          "Etkinliğe ilişkin baskı işleri (yönlendirme, bileklik)",
          "Bilet satışı için satış stantlarının kurulumu ve stantlarda görevli desteği",
          "Paket türüne göre farklı renkte bileklikler ve karşılama stantları",
        ],
      },
      {
        title: "Müşterinin sağlayacakları",
        note: "Madde 6.3, 8 ve 9",
        items: [
          "3 (üç) oda konaklama — 31 Aralık 2026 – 01 Ocak 2027 (ücretsiz)",
          "Sanatçıların ve organizasyon personelinin yemek ihtiyacı (ücretsiz)",
          "Sanatçıların alkollü ve alkolsüz içecekleri (ücretsiz)",
          "Mekânın kurulumdan söküme kadar tahsisi; sanatçılar için kulis/hazırlık odası",
          "İşletme ruhsatı, alkollü içki satış izni ve diğer resmi izinler; alkollü içkilerin temini, satışı ve sunumu",
          "Elektrik altyapısı ve gerekirse jeneratör; POS cihazları ve ödeme altyapısı",
          "Paket satış bilgileri ve katılımcı listesinin en geç 30 Aralık 2026'ya kadar iletilmesi",
        ],
      },
      {
        title: "Ek ücretler ve kapsam dışı kalemler",
        items: [
          "Ek personel / ek güvenlik görevlisi: kişi başı ve vardiya başı 5.000 TL + KDV (vardiya azami 8 saat) — Madde 5.6.4",
          "Planlanan bitiş saatinden sonra uzatma: her ek saat 20.000 ₺ + KDV — Madde 10.7",
          "Madde 6.1 listesi dışındaki ek ekipman: yazılı fiyat ve onayla, kurulumdan önce peşin — Madde 6.5",
          "Etkinlik alanı süsleme hizmeti sözleşme kapsamı dışındadır — Madde 10.1",
        ],
      },
      {
        title: "İptal (cayma) bedeli",
        note: "Madde 14 — iptal bildiriminin etkinlik tarihine uzaklığına göre",
        items: [
          "15 gün veya daha önce: sözleşme bedelinin %40'ı",
          "14 – 8 gün önce: sözleşme bedelinin %75'i",
          "7 gün veya daha az ya da etkinlik günü: sözleşme bedelinin %100'ü",
        ],
      },
    ],
    total: {
      label: "Sözleşme bedeli",
      value: "330.000 ₺",
      note: "%20 KDV dahil · tek sahne kurulumu · Madde 10",
    },
    payments: [
      { label: "1. Ödeme — Kapora (%40)", amount: "132.000 ₺", due: "Sözleşmenin onaylandığı / imzalandığı gün" },
      { label: "2. Ödeme (%30)", amount: "99.000 ₺", due: "21.12.2026 (Pazartesi)" },
      { label: "3. Ödeme (%30)", amount: "99.000 ₺", due: "01.01.2027" },
    ],
    bank: {
      bank: "ENPARA",
      holder: "Said Furkan KARACA",
      iban: "TR95 0015 7000 0000 0200 5597 79",
    },
  },
};

export const OFFER_PRESETS: OfferPreset[] = [DEDELI_CAVE_YILBASI_2026];

export function getOfferPreset(key: string | null | undefined): OfferPreset | null {
  return OFFER_PRESETS.find((p) => p.key === key) ?? null;
}
