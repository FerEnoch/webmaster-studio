const paths = {
  arrow: "M2 12h19m-7-7 7 7-7 7",
  upRight: "M5 19 19 5M5 5h14v14",
  heart: "M12 21S2 15 2 8.5a5 5 0 0 1 10-1 5 5 0 0 1 10 1C22 15 12 21 12 21Z",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  plan: "M3 3h18v18H3zM3 12h8m4 0h6M11 3v5m0 4v3m0 4v2",
  lot: "m12 3 10 6-10 6L2 9zM2 13l10 6 10-6M2 17l10 6 10-6",
  bed: "M2 20V6m20 14v-7a3 3 0 0 0-3-3h-7v6M2 16h20M9 11a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0Z",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  close: "m5 5 14 14M19 5 5 19",
  play: "m7 4 12 8-12 8Z",
  compare: "M3 5h7v14H3zm11 0h7v14h-7z",
  check: "m3 12 6 6L21 5",
  search: "M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0Zm-2 5 6 6",
  calendar: "M3 5h18v16H3zM3 10h18M7 3v4m10-4v4m-10 8h3m3 0h3",
};

export default function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
