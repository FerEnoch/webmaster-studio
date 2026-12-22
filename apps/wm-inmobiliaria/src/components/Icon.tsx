const paths = {
  heart: "M20.8 4.9a5.6 5.6 0 0 0-7.9 0L12 6l-1-1.1a5.6 5.6 0 0 0-7.9 7.9l8.9 8.3 8.8-8.3a5.6 5.6 0 0 0 0-7.9Z",
  left: "M21 12H3m7-7-7 7 7 7",
  right: "M3 12h18m-7-7 7 7-7 7",
  up: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  close: "m5 5 14 14M5 19 19 5",
  check: "m3 12 6 6L21 6",
  compare: "M12 2v20M8 5H3v14h5m8 0h5V5h-5",
  add: "M4 12h16m-8-8v16",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  zona: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  tipo: "M3 21V6l11-4v19M3 21h18V9h-7M7 9h2m-2 4h2m-2 4h2m8-4h1m-1 4h1",
  ambientes: "M2.5 3h19v18h-19zM11 3v9m0 5v4m0-12h5m4 0h1",
  precio: "M12 2v20m5-15c-2-3-10-3-10 1 0 5 10 3 10 8 0 4-8 4-11 1",
  area: "M8 3H3v5m13-5h5v5m0 8v5h-5m-8 0H3v-5M7 17 17 7M8 7h9v9",
  filters: "M2 7h4m4 0h12M2 17h12m4 0h4M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  lista: "M3 5h18M3 12h18M3 19h18",
  galeria: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  mapa: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
  calendar: "M3 5h18v16H3zM7 2v6m10-6v6M3 11h18",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  chat: "M4 17a9 9 0 1 1 3 3l-5 2zM8 10h8m-8 4h5",
  photo: "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z",
};
export type IconName = keyof typeof paths;
export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
