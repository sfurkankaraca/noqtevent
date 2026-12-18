import { PERFORMER_TYPE_LABELS } from "@/lib/performerTypes";

/** dj_profiles satırının vitrin sayfalarında kullanılan kısmı. */
export type Artist = {
  id: string;
  name: string;
  bio: string | null;
  photo_url: string | null;
  photos?: string[] | null;
  focal_points?: Record<string, { x: number; y: number }> | null;
  performer_type?: string | null;
  city?: string | null;
  speciality?: string | null;
  preview_video_url?: string | null;
  videos?: string[] | null;
  youtube_links?: string[] | null;
  soundcloud_url?: string | null;
  mixcloud_url?: string | null;
  youtube_url?: string | null;
  instagram_url?: string | null;
  spotify_url?: string | null;
  website_url?: string | null;
};

export const ARTIST_COLS =
  "id, name, bio, photo_url, photos, focal_points, performer_type, city, speciality, preview_video_url, videos, youtube_links, soundcloud_url, mixcloud_url, youtube_url, instagram_url, spotify_url, website_url";

export const photosOf = (a: Artist) => (a.photos?.length ? a.photos : a.photo_url ? [a.photo_url] : []);
export const videosOf = (a: Artist) => (a.videos?.length ? a.videos : a.preview_video_url ? [a.preview_video_url] : []);

export const focus = (a: Artist, url: string) => {
  const p = a.focal_points?.[url];
  return p ? `${p.x}% ${p.y}%` : "50% 30%";
};

export const typeLabel = (a: Artist) =>
  PERFORMER_TYPE_LABELS.find((t) => t.id === (a.performer_type ?? "dj"))?.label ?? "Sanatçı";

/** Kart ve başlık altındaki kısa satır: uzmanlık yoksa türü yazar. */
export const roleOf = (a: Artist) => a.speciality?.trim() || typeLabel(a);

export function youtubeId(url: string) {
  return url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/)?.[1] ?? null;
}

/** R2 videoları aynı kökenden geçer (masaüstünde aralık isteği sorunları). */
export const proxyVideo = (url: string) =>
  url.includes("media.noqt.events") ? `/api/video?url=${encodeURIComponent(url)}` : url;

export const artistCover = (id: string) => `sanatci-${id}`;

export function linksOf(a: Artist) {
  return [
    { url: a.soundcloud_url, label: "SoundCloud" },
    { url: a.mixcloud_url, label: "Mixcloud" },
    { url: a.spotify_url, label: "Spotify" },
    { url: a.youtube_url, label: "YouTube" },
    { url: a.instagram_url, label: "Instagram" },
    { url: a.website_url, label: "Web sitesi" },
  ].filter((l): l is { url: string; label: string } => Boolean(l.url));
}
