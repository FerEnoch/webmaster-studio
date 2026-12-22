const paths = {
  heart: "M20.8 5.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z",
  compare: "M3 7h17l-4-4m5 14H4l4 4",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  prev: "M21 12H4m7-7-7 7 7 7",
  up: "M5 19 19 5H6m13 0v13",
  close: "m5 5 14 14M19 5 5 19",
  plus: "M12 4v16M4 12h16",
  cube: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5m-9 5v10",
  zoom: "M16.8 16.8 22 22M6 10h8m-4-4v8M19 10a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  search: "M16.5 16.5 22 22M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0",
  check: "m4 12 5 5L20 6",
  menu: "M2 7h20M2 16h20",
  chat: "M21 11a9 9 0 0 1-9 9 10 10 0 0 1-5-1l-5 2 2-5A9 9 0 1 1 21 11Z",
  motor: "M2 9v7m0-3h3m0-5h3l2-3h5v3h3v3l4-2v9l-4-2v3h-8l-3-3H5V8m5-6h5",
  power: "M2 18a11 11 0 1 1 20 0H2Zm7-3 8-7-5 7Zm3-11V2M5 8 3 6m16 2 2-2",
  wheel:
    "M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0Zm-3 0a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-7-7v7l-6-2m12 0-6 2 4 5m-8 0 4-5",
  car: "m3 10 3-6h12l3 6m-18 0h18l1 2v6H2v-6l1-2Zm2 4h3m8 0h3M4 18v3m16-3v3",
};
export default function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
