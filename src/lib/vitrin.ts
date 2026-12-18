// Vitrin ana sayfasının şeridi ve etkinlik sayfalarının görselleri.
// k-* kendi etkinlik çekimlerimiz. Kendi çekimimiz olmayan başlıklarda p-* Pexels lisanslı fotoğraflar
// (kimlikler: kurumsal 16120243 · kurumsal2 38446259 · kapadokya 6173322 · bahce 13709398).
// Yapay zekâ görseli kullanılmaz. Yeni çekimleri public/vitrin altına YENİ dosya adıyla ekleyin (görseller 1 yıl önbellekte).
export type VitrinItem = { title: string; sub: string; href: string; img: string; pos?: string; /** Yabancı kelime büyük harfe Türkçe kuralla çevrilmesin */ lang?: string };

export const VITRIN: VitrinItem[] = [
  { title: "Düğün", sub: "Tören", href: "/etkinlikler/dugun-dj", img: "/vitrin/k-eller.jpg", pos: "50% 50%" },
  { title: "Özel parti", sub: "Gün batımı", href: "/etkinlikler/ozel-parti", img: "/vitrin/k-gunbatimi.jpg", pos: "50% 50%" },
  { title: "Müzik", sub: "Canlı performans", href: "/sanatcilar", img: "/vitrin/k-grup.jpg", pos: "38% 50%" },
  { title: "Kurumsal etkinlik", sub: "Gala gecesi", href: "/etkinlikler/kurumsal-etkinlik", img: "/vitrin/p-kurumsal.jpg", pos: "50% 50%" },
  { title: "After party", sub: "Gece yarısından sonra", href: "/etkinlikler/after-party", img: "/vitrin/k-after.jpg", pos: "40% 50%" },
  { title: "Düğün", sub: "İkram masası", href: "/etkinlikler/dugun-dj", img: "/vitrin/k-ikram.jpg", pos: "45% 50%" },
  { title: "Kapadokya", sub: "Gün doğumu", href: "/etkinlikler", img: "/vitrin/p-kapadokya.jpg", pos: "45% 50%" },
  { title: "Açılış ve lansman", sub: "Marka gecesi", href: "/etkinlikler/acilis-lansman", img: "/vitrin/k-kup.jpg", pos: "50% 50%" },
  { title: "Kutlama", sub: "Tatlı masası", href: "/etkinlikler/ozel-parti", img: "/vitrin/k-tatli2.jpg", pos: "55% 50%" },
  { title: "Oteller ve salonlar", sub: "Bahçe daveti", href: "/salonlar", img: "/vitrin/p-bahce.jpg", pos: "50% 50%" },
  { title: "Gündüz partisi", sub: "Açık hava", href: "/etkinlikler/morning-party", img: "/vitrin/k-leopar.jpg", pos: "60% 50%" },
  { title: "Organizatörler", sub: "Işık ve sahne", href: "/organizatorler", img: "/vitrin/k-sahne.jpg", pos: "52% 50%" },
];

/** Etkinlik sayfası görselleri: [büyük, ikinci] */
export const EVENT_IMAGES: Record<string, [string, string]> = {
  "dugun-dj": ["/vitrin/k-eller.jpg", "/vitrin/k-ikram.jpg"],
  "kina-gecesi": ["/vitrin/k-eller.jpg", "/vitrin/k-tatli.jpg"],
  "mezuniyet-partisi": ["/vitrin/k-after.jpg", "/vitrin/k-sahne.jpg"],
  "dogum-gunu-partisi": ["/vitrin/k-tatli2.jpg", "/vitrin/k-ikram.jpg"],
  "bekarliga-veda-bride": ["/vitrin/k-gunbatimi.jpg", "/vitrin/k-tatli.jpg"],
  "morning-party": ["/vitrin/k-leopar.jpg", "/vitrin/k-gunbatimi.jpg"],
  "kurumsal-etkinlik": ["/vitrin/p-kurumsal.jpg", "/vitrin/p-kurumsal2.jpg"],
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
  { title: "Kurumsal", text: "Gala, yemek, ödül gecesi.", href: "/etkinlikler/kurumsal-etkinlik", img: "/vitrin/p-kurumsal.jpg" },
  { title: "Açılış ve lansman", text: "Markanın ilk gecesi.", href: "/etkinlikler/acilis-lansman", img: "/vitrin/k-sahne.jpg" },
  { title: "Otel ve mekân programları", text: "Davetler ve düzenli geceler.", href: "/salonlar", img: "/vitrin/p-bahce.jpg" },
  { title: "Müzik ve sahne", text: "DJ, canlı müzik, ses, ışık.", href: "/sanatcilar", img: "/vitrin/k-grup.jpg" },
];

/** Altı başlıkta yer almayan, kendi sayfası olan davetler */
export const OTHER_EVENTS = ["kina-gecesi", "bekarliga-veda-bride", "mezuniyet-partisi", "dogum-gunu-partisi", "morning-party", "ozel-parti"];

/** Her etkinlikte üstlendiğimiz işler */
export const SCOPE = ["Fikir ve konsept", "Bütçe ve takvim", "Mekân ve dekor", "Ses, ışık, sahne", "DJ ve canlı müzik", "Etkinlik günü yönetimi"];
