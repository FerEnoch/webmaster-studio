import { appUrl } from "./urls";

// Local WebP copies keyed by their original Unsplash photo IDs.
const photos = {
  "1600585154340-be6161a56a0c": "duna",
  "1560448204-e02f11c3d0e2": "duna-antes",
  "1616486338812-3dadae4b4ace": "azcuenaga-antes",
  "1600210492486-724fe5c67fb0": "azcuenaga",
  "1487958449943-2429e8be8625": "curva",
  "1541888946425-d81bb19240f5": "portico",
  "1497366754035-f200968a6e72": "estudio",
};

export function img(id: keyof typeof photos, width: 1200 | 2200 = 1200): string {
  const slug = photos[id];
  const size = slug === "duna" && width === 1200 ? "-sm" : "";
  return appUrl(`/laminas/${slug}${size}.webp`);
}

// Mixkit IDs for the three bundled clips and their posters.
export type Clip = 3036 | 3093 | 3110;

export function video(id: Clip): string {
  return appUrl(`/laminas/${id}.mp4`);
}

export function poster(id: Clip): string {
  return appUrl(`/laminas/${id}.webp`);
}
