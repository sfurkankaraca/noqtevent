import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import "./globals.css";
import { safeJsonLd } from "@/lib/jsonLd"; // Bulgu 9: </script> kaçışı

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

const BASE_URL = process.env.NEXT_PUBLIC_URL || "https://www.noqt.events";

export const metadata: Metadata = {
  title: {
    default: "NOQT — Etkinlik Müziği: DJ, Canlı Müzik, Ses & Işık | Kayseri & Nevşehir",
    template: "%s | NOQT",
  },
  description:
    "Kayseri ve Nevşehir'de etkinliklerin müzik deneyimi: DJ ve sanatçı booking, canlı müzisyen, müzik akış planı, ses & ışık sistemi. Düğün, kına, festival, kulüp gecesi, mezuniyet ve kurumsal etkinlikler. Aynı gün teklif.",
  keywords: [
    "kayseri dj",
    "kayseri dj booking",
    "kayseri sanatçı booking",
    "nevşehir dj",
    "nevşehir sanatçı booking",
    "kapadokya etkinlik organizasyonu",
    "kayseri etkinlik müziği",
    "düğün müziği",
    "canlı müzik kayseri",
    "ses ışık sistemi kiralama kayseri",
    "nevşehir etkinlik organizasyonu",
    "kayseri düğün dj",
    "nevşehir düğün dj",
    "kayseri kına gecesi dj",
    "kayseri after party",
    "kayseri kulüp dj",
    "mekan için dj",
    "festival sanatçı booking",
    "kayseri mezuniyet partisi",
    "kayseri kurumsal etkinlik",
    "kayseri açılış organizasyonu",
    "dj booking",
    "sanatçı booking",
    "etkinlik yönetimi",
  ],
  metadataBase: new URL(BASE_URL),
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: BASE_URL,
    siteName: "NOQT",
    title: "NOQT — Etkinlik Müziği: DJ, Canlı Müzik, Ses & Işık | Kayseri & Nevşehir",
    description:
      "Kayseri ve Nevşehir'de etkinliklerin müzik deneyimi: DJ ve sanatçı booking, canlı müzisyen, ses & ışık. Düğün, festival, kulüp gecesi, açılış ve kurumsal etkinlikler.",
    images: [
      {
        url: `${BASE_URL}/noqt-og.jpg`,
        width: 1200,
        height: 630,
        alt: "NOQT — Etkinlikler için Müzik Deneyimi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NOQT — Etkinlik Müziği: DJ, Canlı Müzik, Ses & Işık | Kayseri & Nevşehir",
    description:
      "Kayseri ve Nevşehir'de etkinliklerin müzik deneyimi: DJ, canlı müzik, ses & ışık; düğün, festival, kulüp gecesi ve kurumsal etkinlikler.",
    images: [`${BASE_URL}/noqt-og.jpg`],
  },
  // Kanonik adres burada TANIMLANMAZ: kök layout'taki alternates.canonical
  // kendi canonical'ı olmayan her sayfaya miras kalıyor ve sanatçı, partner,
  // konsept sayfalarının kanonik adresini ana sayfa yapıyordu (Search Console
  // bu sayfaları dizine eklemiyordu, 14 Ara 2026). Her sayfa kendi adresini verir.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  verification: {
    yandex: "24ec483f0bd398ee",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  // Ana sayfadaki aggregateRating schema'sı bu @id üzerinden aynı işletmeye bağlanır
  "@id": `${BASE_URL}#localbusiness`,
  name: "NOQT Deneyim Stüdyosu",
  description:
    "Kayseri ve Nevşehir merkezli etkinlik müziği stüdyosu: düğün, kına, festival, kulüp gecesi, açılış, mezuniyet ve kurumsal etkinliklerde DJ ve canlı müzik, müzik akışı, ses & ışık ve sahne yönetimi.",
  url: BASE_URL,
  logo: `${BASE_URL}/noqt-logo-transparent.png`,
  email: "booking@noqt.events",
  telephone: "+905447335514",
  // Fiyat seviyesi göstergesi (₺ az – ₺₺₺ üst segment). Gerçek konumlamaya göre ayarla.
  priceRange: "₺₺-₺₺₺",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Kayseri",
    addressRegion: "Kayseri",
    addressCountry: "TR",
  },
  areaServed: [
    { "@type": "City", name: "Kayseri" },
    { "@type": "City", name: "Nevşehir" },
    { "@type": "City", name: "Kapadokya" },
    { "@type": "Country", name: "Türkiye" },
  ],
  serviceType: [
    "DJ Booking",
    "Sanatçı Booking",
    "Etkinlik Müziği",
    "Canlı Müzik",
    "Ses ve Işık Sistemi",
    "Mekanlara Sanatçı Temini",
    "Düğün DJ",
    "Kına Gecesi Müziği",
    "Festival Organizasyonu",
    "Kulüp Gecesi",
    "Açılış Etkinliği",
    "Mezuniyet Partisi",
    "Doğum Günü Organizasyonu",
    "Bekarlığa Veda Partisi",
    "Kurumsal Etkinlik",
    "After Party",
    "Morning Party",
  ],
  sameAs: [
    "https://www.instagram.com/noqtevents",
    "https://www.youtube.com/@noqtclubradio",
    "https://open.spotify.com/user/31jte7ldctopxvipofwgucvts5sm",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="tr" className={`${inter.variable} h-full`} suppressHydrationWarning>
        <body className="min-h-full flex flex-col antialiased">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: safeJsonLd(localBusinessSchema) }}
          />
          {children}
          <WhatsAppButton />
          <Analytics />
          <SpeedInsights />
          {/* Çerez onayı (KVKK): Meta Pixel yalnızca onayla yüklenir; kimlik tanımlı değilse bant görünmez. */}
          <Script
            src="/noqt-consent.js?v=1"
            strategy="afterInteractive"
            data-policy="https://noqt.club/cerez-politikasi"
            data-meta-pixel={process.env.NEXT_PUBLIC_META_PIXEL_ID || ""}
            data-accent="#F5F1EA"
            data-on-accent="#14171F"
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
