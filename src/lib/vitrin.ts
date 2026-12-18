// Vitrin ana sayfasının şeridi ve etkinlik sayfalarının görselleri.
// Şimdilik hepsi stok (Unsplash lisansı, kaynak kimlikleri aşağıda). Gerçek çekimler
// geldikçe public/vitrin altına YENİ dosya adıyla ekleyin (görseller 1 yıl önbellekte).
// konfeti eg-72fI9wK4 · mum GszQGurX3x0 · palmiye nBq1rdToEXY · podyum a6upT1epmPY
// daire kttDVcPj5p4 · kadeh t4tb823FWYQ · sahne 3ZJrvc76hcA · kure UV3GmG_HEqI
// sahil big3_WeCv_M · balon IuWWfG7EIv8 · cubuk s_FOCJ51q1w · isik 7TLZWgfid1U · sofra vz4nGr-UlUw
export type VitrinItem = { title: string; sub: string; href: string; img: string; pos?: string };

export const VITRIN: VitrinItem[] = [
  { title: "Düğün", sub: "Akşam yemeği", href: "/etkinlikler/dugun-dj", img: "/vitrin/s-sofra.jpg", pos: "50% 45%" },
  { title: "Müzik", sub: "Canlı performans", href: "/sanatcilar", img: "/vitrin/s-sahne.jpg", pos: "50% 60%" },
  { title: "Sahil partisi", sub: "Gündüz", href: "/etkinlikler/morning-party", img: "/vitrin/s-sahil.jpg", pos: "50% 100%" },
  { title: "Açılış ve lansman", sub: "Marka gecesi", href: "/etkinlikler/acilis-lansman", img: "/vitrin/s-podyum.jpg", pos: "72% 50%" },
  { title: "Oteller ve salonlar", sub: "Açık hava daveti", href: "/salonlar", img: "/vitrin/s-palmiye.jpg", pos: "50% 100%" },
  { title: "After party", sub: "Gece yarısından sonra", href: "/etkinlikler/after-party", img: "/vitrin/s-kure.jpg", pos: "50% 42%" },
  { title: "Düğün", sub: "Tören", href: "/etkinlikler/dugun-dj", img: "/vitrin/s-konfeti.jpg", pos: "46% 50%" },
  { title: "Kurumsal etkinlik", sub: "Deneyim alanı", href: "/etkinlikler/kurumsal-etkinlik", img: "/vitrin/s-daire.jpg", pos: "51% 50%" },
  { title: "Kapadokya", sub: "Gün doğumu", href: "/etkinlikler", img: "/vitrin/s-balon.jpg", pos: "50% 45%" },
  { title: "Özel parti", sub: "Karşılama", href: "/etkinlikler/ozel-parti", img: "/vitrin/s-kadeh.jpg", pos: "50% 50%" },
  { title: "Organizatörler", sub: "Işık ve sahne", href: "/organizatorler", img: "/vitrin/s-cubuk.jpg", pos: "45% 50%" },
];

/** Etkinlik sayfası görselleri: [büyük, ikinci] */
export const EVENT_IMAGES: Record<string, [string, string]> = {
  "dugun-dj": ["/vitrin/s-konfeti.jpg", "/vitrin/s-sofra.jpg"],
  "kina-gecesi": ["/vitrin/s-mum.jpg", "/vitrin/s-sofra.jpg"],
  "mezuniyet-partisi": ["/vitrin/s-isik.jpg", "/vitrin/s-kure.jpg"],
  "dogum-gunu-partisi": ["/vitrin/s-cubuk.jpg", "/vitrin/s-kadeh.jpg"],
  "bekarliga-veda-bride": ["/vitrin/s-balon.jpg", "/vitrin/s-kadeh.jpg"],
  "morning-party": ["/vitrin/s-sahil.jpg", "/vitrin/s-balon.jpg"],
  "kurumsal-etkinlik": ["/vitrin/s-daire.jpg", "/vitrin/s-sahne.jpg"],
  "after-party": ["/vitrin/s-kure.jpg", "/vitrin/s-isik.jpg"],
  "acilis-lansman": ["/vitrin/s-podyum.jpg", "/vitrin/s-cubuk.jpg"],
  "ozel-parti": ["/vitrin/s-kadeh.jpg", "/vitrin/s-palmiye.jpg"],
};

/** Kırpma odağı: şeritteki konum etkinlik sayfalarında da geçerli */
export const imgPos = (src: string) => (src === "/vitrin/s-mum.jpg" ? "50% 62%" : src === "/vitrin/s-isik.jpg" ? "50% 62%" : VITRIN.find((v) => v.img === src)?.pos);

/** Altı ana uzmanlık (Etkinlikler ve Hakkımızda sayfaları) */
export const EXPERTISE = [
  { title: "Düğün ve nişan", text: "Törenden son dansa tek ekip.", href: "/etkinlikler/dugun-dj", img: "/vitrin/s-konfeti.jpg" },
  { title: "After party", text: "Gecenin ikinci yarısı.", href: "/etkinlikler/after-party", img: "/vitrin/s-kure.jpg" },
  { title: "Kurumsal", text: "Gala, yemek, ödül gecesi.", href: "/etkinlikler/kurumsal-etkinlik", img: "/vitrin/s-daire.jpg" },
  { title: "Açılış ve lansman", text: "Markanın ilk gecesi.", href: "/etkinlikler/acilis-lansman", img: "/vitrin/s-podyum.jpg" },
  { title: "Otel ve mekân programları", text: "Davetler ve düzenli geceler.", href: "/salonlar", img: "/vitrin/s-palmiye.jpg" },
  { title: "Müzik ve sahne", text: "DJ, canlı müzik, ses, ışık.", href: "/sanatcilar", img: "/vitrin/s-sahne.jpg" },
];

/** Altı başlıkta yer almayan, kendi sayfası olan davetler */
export const OTHER_EVENTS = ["kina-gecesi", "bekarliga-veda-bride", "mezuniyet-partisi", "dogum-gunu-partisi", "morning-party", "ozel-parti"];

/** Her etkinlikte üstlendiğimiz işler */
export const SCOPE = ["Fikir ve konsept", "Bütçe ve takvim", "Mekân ve dekor", "Ses, ışık, sahne", "DJ ve canlı müzik", "Etkinlik günü yönetimi"];
