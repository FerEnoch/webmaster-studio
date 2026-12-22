export const charts = [
  {
    id: "superiores",
    title: "Partes de arriba",
    columns: ["Pecho", "Cintura", "Largo"],
    rows: [
      ["XS", 84, 66, 62],
      ["S", 88, 70, 64],
      ["M", 94, 76, 66],
      ["L", 100, 82, 68],
      ["XL", 106, 88, 70],
    ],
  },
  {
    id: "inferiores",
    title: "Partes de abajo",
    columns: ["Cintura", "Cadera", "Tiro"],
    rows: [
      ["XS", 64, 90, 26],
      ["S", 68, 94, 27],
      ["M", 74, 100, 28],
      ["L", 80, 106, 29],
      ["XL", 86, 112, 30],
    ],
  },
] as const;
