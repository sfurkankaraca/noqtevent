// Vitrin ana sayfasının şeridi ve etkinlik sayfalarının görselleri.
// Hepsi kendi çekimimiz: k-* etkinliklerden, dj-* noqt stüdyosundan. Stok ya da yapay zekâ görseli
// kullanılmaz. Yeni çekimleri public/vitrin altına YENİ dosya adıyla ekleyin (görseller 1 yıl önbellekte).
export type VitrinItem = { title: string; sub: string; href: string; img: string; pos?: string; /** Yabancı ad büyük harfe Türkçe kuralla çevrilmesin (SCORPİO) */ lang?: string };

const DJ = (id: string) => `/sanatcilar/${id}`;

export const VITRIN: VitrinItem[] = [
  { title: "Düğün", sub: "Tören", href: "/etkinlikler/dugun-dj", img: "/vitrin/k-eller.jpg", pos: "50% 50%" },
  { title: "Özel parti", sub: "Gün batımı", href: "/etkinlikler/ozel-parti", img: "/vitrin/k-gunbatimi.jpg", pos: "50% 50%" },
  { title: "Scorpio Mommy", lang: "en", sub: "DJ", href: DJ("1fbc498e-ffdf-4492-9476-29bd0d709579"), img: "/vitrin/dj-scorpio.jpg", pos: "50% 40%" },
  { title: "Müzik", sub: "Canlı performans", href: "/sanatcilar", img: "/vitrin/k-grup.jpg", pos: "38% 50%" },
  { title: "After party", sub: "Gece yarısından sonra", href: "/etkinlikler/after-party", img: "/vitrin/k-after.jpg", pos: "40% 50%" },
  { title: "Cherry", sub: "DJ", href: DJ("bc26bdd5-b08a-4ab1-9003-4e523c56c7a4"), img: "/vitrin/dj-cherry.jpg", pos: "50% 40%" },
  { title: "Düğün", sub: "İkram masası", href: "/etkinlikler/dugun-dj", img: "/vitrin/k-ikram.jpg", pos: "45% 50%" },
  { title: "Açılış ve lansman", sub: "Marka gecesi", href: "/etkinlikler/acilis-lansman", img: "/vitrin/k-kup.jpg", pos: "50% 50%" },
  { title: "Emre Babayiğit", sub: "DJ", href: DJ("2d0f8d27-6289-4e38-b8c8-16b9f7cb9fed"), img: "/vitrin/dj-emre.jpg", pos: "50% 40%" },
  { title: "Kutlama", sub: "Tatlı masası", href: "/etkinlikler/ozel-parti", img: "/vitrin/k-tatli2.jpg", pos: "55% 50%" },
  { title: "Gündüz partisi", sub: "Açık hava", href: "/etkinlikler/morning-party", img: "/vitrin/k-leopar.jpg", pos: "60% 50%" },
  { title: "Melike Karaköse", sub: "DJ", href: DJ("5f4efe31-5d77-422c-9a4e-dedb6af05a9d"), img: "/vitrin/dj-melike.jpg", pos: "50% 40%" },
  { title: "Organizatörler", sub: "Işık ve sahne", href: "/organizatorler", img: "/vitrin/k-sahne.jpg", pos: "52% 50%" },
  { title: "Zafer Gürtekin", sub: "DJ", href: DJ("73441d52-b98a-4a01-be13-0ff59c12286a"), img: "/vitrin/dj-zafer.jpg", pos: "50% 40%" },
];

/** Etkinlik sayfası görselleri: [büyük, ikinci] */
export const EVENT_IMAGES: Record<string, [string, string]> = {
  "dugun-dj": ["/vitrin/k-eller.jpg", "/vitrin/k-ikram.jpg"],
  "kina-gecesi": ["/vitrin/k-eller.jpg", "/vitrin/k-tatli.jpg"],
  "mezuniyet-partisi": ["/vitrin/k-after.jpg", "/vitrin/k-sahne.jpg"],
  "dogum-gunu-partisi": ["/vitrin/k-tatli2.jpg", "/vitrin/k-ikram.jpg"],
  "bekarliga-veda-bride": ["/vitrin/k-gunbatimi.jpg", "/vitrin/k-tatli.jpg"],
  "morning-party": ["/vitrin/k-leopar.jpg", "/vitrin/k-gunbatimi.jpg"],
  "kurumsal-etkinlik": ["/vitrin/k-kup.jpg", "/vitrin/k-grup.jpg"],
  "after-party": ["/vitrin/k-after.jpg", "/vitrin/k-kup.jpg"],
  "acilis-lansman": ["/vitrin/k-kup.jpg", "/vitrin/k-sahne.jpg"],
  "ozel-parti": ["/vitrin/k-gunbatimi.jpg", "/vitrin/k-ikram.jpg"],
};

/** Kırpma odağı: şeritteki konum etkinlik sayfalarında da geçerli */
export const imgPos = (src: string) => (src === "/vitrin/k-tatli.jpg" ? "30% 50%" : VITRIN.find((v) => v.img === src)?.pos);

/** Altı ana uzmanlık (Etkinlikler ve Hakkımızda sayfaları) */
export const EXPERTISE = [
  { title: "Düğün ve nişan", text: "Törenden son dansa tek ekip.", href: "/etkinlikler/dugun-dj", img: "/vitrin/k-eller.jpg" },
  { title: "After party", text: "Gecenin ikinci yarısı.", href: "/etkinlikler/after-party", img: "/vitrin/k-after.jpg" },
  { title: "Kurumsal", text: "Gala, yemek, ödül gecesi.", href: "/etkinlikler/kurumsal-etkinlik", img: "/vitrin/k-kup.jpg" },
  { title: "Açılış ve lansman", text: "Markanın ilk gecesi.", href: "/etkinlikler/acilis-lansman", img: "/vitrin/k-sahne.jpg" },
  { title: "Otel ve mekân programları", text: "Davetler ve düzenli geceler.", href: "/salonlar", img: "/vitrin/k-gunbatimi.jpg" },
  { title: "Müzik ve sahne", text: "DJ, canlı müzik, ses, ışık.", href: "/sanatcilar", img: "/vitrin/k-grup.jpg" },
];

/** Altı başlıkta yer almayan, kendi sayfası olan davetler */
export const OTHER_EVENTS = ["kina-gecesi", "bekarliga-veda-bride", "mezuniyet-partisi", "dogum-gunu-partisi", "morning-party", "ozel-parti"];

/** Her etkinlikte üstlendiğimiz işler */
export const SCOPE = ["Fikir ve konsept", "Bütçe ve takvim", "Mekân ve dekor", "Ses, ışık, sahne", "DJ ve canlı müzik", "Etkinlik günü yönetimi"];
