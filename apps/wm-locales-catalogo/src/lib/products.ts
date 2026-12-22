// Catálogo de TELAR — tienda de ropa (solo catálogo, sin compra).
// Fictional catalogue with ARS prices and editorial reference photography.
// El stock es por variante color+talle y alimenta los filtros.

export interface TelarColor {
  id: string;
  nombre: string;
  hex: string;
}

export interface TelarVariant {
  color: string;
  size: string;
  qty: number;
}

export interface TelarPhoto {
  file: string;
  alt: string;
}

export interface TelarProduct {
  id: string;
  nombre: string;
  categoria: (typeof CATEGORIAS)[number];
  coleccion: string;
  precio: number;
  descripcion: string;
  detalles: string[];
  photo: TelarPhoto;
  motivo: "remera" | "camisa" | "pantalon" | "vestido" | "campera" | "sweater" | "pollera";
  colores: TelarColor[];
  talles: string[];
  stock: TelarVariant[];
}

export const COLECCIONES = [
  {
    id: "lino-de-verano",
    nombre: "Lino de verano",
    bajada: "Una camisa recta y un vestido largo comparten la textura irregular del lino.",
  },
  {
    id: "oficina-flexible",
    nombre: "Oficina flexible",
    bajada: "El pantalón de pinzas se combina con una remera de algodón y una campera de gabardina.",
  },
  {
    id: "noche-simple",
    nombre: "Noche simple",
    bajada: "Un vestido midi, una pollera de cintura alta y un sweater con guardas geométricas.",
  },
] as const;

export const CATEGORIAS = ["Remeras", "Camisas", "Pantalones", "Polleras", "Vestidos", "Abrigos"] as const;

export const PRODUCTS: TelarProduct[] = [
  {
    id: "camisa-lino",
    photo: { file: "camisa-lino", alt: "Camisa clara abotonada en una percha de madera" },
    nombre: "Camisa de lino",
    categoria: "Camisas",
    coleccion: "lino-de-verano",
    precio: 58000,
    descripcion:
      "El corte recto permite llevarla por dentro o por fuera del pantalón. El lino se suaviza con los lavados.",
    detalles: ["100 % lino", "Botones de coco", "Calce recto"],
    motivo: "camisa",
    colores: [
      { id: "crudo", nombre: "Crudo", hex: "#EDE4D3" },
      { id: "arena", nombre: "Arena", hex: "#D9BE8E" },
      { id: "oliva", nombre: "Oliva", hex: "#7A7A52" },
    ],
    talles: ["XS", "S", "M", "L", "XL"],
    stock: [
      { color: "crudo", size: "XS", qty: 4 },
      { color: "crudo", size: "S", qty: 6 },
      { color: "crudo", size: "M", qty: 8 },
      { color: "crudo", size: "L", qty: 5 },
      { color: "crudo", size: "XL", qty: 2 },
      { color: "arena", size: "XS", qty: 3 },
      { color: "arena", size: "S", qty: 5 },
      { color: "arena", size: "M", qty: 0 },
      { color: "arena", size: "L", qty: 4 },
      { color: "arena", size: "XL", qty: 1 },
      { color: "oliva", size: "XS", qty: 0 },
      { color: "oliva", size: "S", qty: 2 },
      { color: "oliva", size: "M", qty: 3 },
      { color: "oliva", size: "L", qty: 2 },
      { color: "oliva", size: "XL", qty: 0 },
    ],
  },
  {
    id: "remera-esencial",
    photo: { file: "remera-esencial", alt: "Remera blanca lisa de cuello redondo" },
    nombre: "Remera esencial",
    categoria: "Remeras",
    coleccion: "oficina-flexible",
    precio: 24000,
    descripcion:
      "Remera lisa de algodón peinado con cuello redondo reforzado y calce clásico.",
    detalles: ["Algodón peinado 24.1", "Cuello reforzado", "Calce clásico"],
    motivo: "remera",
    colores: [
      { id: "blanco", nombre: "Blanco", hex: "#F7F5F0" },
      { id: "negro", nombre: "Negro", hex: "#2B2B2B" },
      { id: "terracota", nombre: "Terracota", hex: "#C96F4A" },
    ],
    talles: ["S", "M", "L", "XL"],
    stock: [
      { color: "blanco", size: "S", qty: 10 },
      { color: "blanco", size: "M", qty: 12 },
      { color: "blanco", size: "L", qty: 9 },
      { color: "blanco", size: "XL", qty: 4 },
      { color: "negro", size: "S", qty: 7 },
      { color: "negro", size: "M", qty: 8 },
      { color: "negro", size: "L", qty: 6 },
      { color: "negro", size: "XL", qty: 3 },
      { color: "terracota", size: "S", qty: 2 },
      { color: "terracota", size: "M", qty: 1 },
      { color: "terracota", size: "L", qty: 1 },
      { color: "terracota", size: "XL", qty: 0 },
    ],
  },
  {
    id: "pantalon-sastrero",
    photo: { file: "pantalon-sastrero", alt: "Pantalón negro de pierna ancha combinado con un saco" },
    nombre: "Pantalón sastrero",
    categoria: "Pantalones",
    coleccion: "oficina-flexible",
    precio: 72000,
    descripcion:
      "Las pinzas dan amplitud al frente del pantalón. La pierna cae suelta hasta el ruedo ancho.",
    detalles: ["Tiro medio con pinzas", "Ruedo ancho", "Bolsillos funcionales"],
    motivo: "pantalon",
    colores: [
      { id: "negro", nombre: "Negro", hex: "#2B2B2B" },
      { id: "arena", nombre: "Arena", hex: "#D9BE8E" },
    ],
    talles: ["XS", "S", "M", "L", "XL"],
    stock: [
      { color: "negro", size: "XS", qty: 2 },
      { color: "negro", size: "S", qty: 4 },
      { color: "negro", size: "M", qty: 5 },
      { color: "negro", size: "L", qty: 3 },
      { color: "negro", size: "XL", qty: 1 },
      { color: "arena", size: "XS", qty: 1 },
      { color: "arena", size: "S", qty: 2 },
      { color: "arena", size: "M", qty: 2 },
      { color: "arena", size: "L", qty: 0 },
      { color: "arena", size: "XL", qty: 0 },
    ],
  },
  {
    id: "vestido-marta",
    photo: { file: "vestido-marta", alt: "Vestido negro midi sin mangas, con abertura lateral" },
    nombre: "Vestido Marta",
    categoria: "Vestidos",
    coleccion: "noche-simple",
    precio: 86000,
    descripcion:
      "Vestido de largo midi con escote en V, falda con vuelo y cierre oculto en el lateral.",
    detalles: ["Largo midi", "Escote en V", "Cierre lateral invisible"],
    motivo: "vestido",
    colores: [
      { id: "terracota", nombre: "Terracota", hex: "#C96F4A" },
      { id: "negro", nombre: "Negro", hex: "#2B2B2B" },
    ],
    talles: ["XS", "S", "M", "L"],
    stock: [
      { color: "terracota", size: "XS", qty: 3 },
      { color: "terracota", size: "S", qty: 4 },
      { color: "terracota", size: "M", qty: 2 },
      { color: "terracota", size: "L", qty: 1 },
      { color: "negro", size: "XS", qty: 2 },
      { color: "negro", size: "S", qty: 3 },
      { color: "negro", size: "M", qty: 3 },
      { color: "negro", size: "L", qty: 0 },
    ],
  },
  {
    id: "campera-campo",
    photo: { file: "campera-campo", alt: "Campera verde oliva abierta sobre un top azul" },
    nombre: "Campera de campo",
    categoria: "Abrigos",
    coleccion: "oficina-flexible",
    precio: 98000,
    descripcion: "Campera de gabardina de algodón con cuatro bolsillos de fuelle y forro liviano.",
    detalles: ["Gabardina de algodón", "4 bolsillos de fuelle", "Forro liviano"],
    motivo: "campera",
    colores: [
      { id: "oliva", nombre: "Oliva", hex: "#7A7A52" },
      { id: "arena", nombre: "Arena", hex: "#D9BE8E" },
    ],
    talles: ["S", "M", "L", "XL"],
    stock: [
      { color: "oliva", size: "S", qty: 1 },
      { color: "oliva", size: "M", qty: 1 },
      { color: "oliva", size: "L", qty: 0 },
      { color: "oliva", size: "XL", qty: 0 },
      { color: "arena", size: "S", qty: 0 },
      { color: "arena", size: "M", qty: 1 },
      { color: "arena", size: "L", qty: 0 },
      { color: "arena", size: "XL", qty: 0 },
    ],
  },
  {
    id: "pollera-tubo",
    photo: { file: "pollera-tubo", alt: "Pollera negra ajustada de cintura alta" },
    nombre: "Pollera tubo",
    categoria: "Polleras",
    coleccion: "noche-simple",
    precio: 48000,
    descripcion:
      "El punto grueso sigue la línea del cuerpo. La abertura trasera da espacio al caminar.",
    detalles: ["Punto grueso", "Tajo trasero", "Cintura alta"],
    motivo: "pollera",
    colores: [
      { id: "negro", nombre: "Negro", hex: "#2B2B2B" },
      { id: "terracota", nombre: "Terracota", hex: "#C96F4A" },
    ],
    talles: ["XS", "S", "M", "L"],
    stock: [
      { color: "negro", size: "XS", qty: 4 },
      { color: "negro", size: "S", qty: 5 },
      { color: "negro", size: "M", qty: 4 },
      { color: "negro", size: "L", qty: 2 },
      { color: "terracota", size: "XS", qty: 2 },
      { color: "terracota", size: "S", qty: 1 },
      { color: "terracota", size: "M", qty: 0 },
      { color: "terracota", size: "L", qty: 0 },
    ],
  },
  {
    id: "sweater-nordico",
    photo: { file: "sweater-nordico", alt: "Sweater grueso con guardas geométricas en crudo y marrón" },
    nombre: "Sweater nórdico",
    categoria: "Abrigos",
    coleccion: "noche-simple",
    precio: 64000,
    descripcion: "Sweater de cuello redondo tejido en punto grueso con una guarda geométrica.",
    detalles: ["Punto grueso", "Guarda geométrica", "Cuello redondo"],
    motivo: "sweater",
    colores: [
      { id: "crudo", nombre: "Crudo", hex: "#EDE4D3" },
      { id: "azul", nombre: "Azul noche", hex: "#2F4A5E" },
    ],
    talles: ["S", "M", "L"],
    stock: [
      { color: "crudo", size: "S", qty: 0 },
      { color: "crudo", size: "M", qty: 0 },
      { color: "crudo", size: "L", qty: 0 },
      { color: "azul", size: "S", qty: 0 },
      { color: "azul", size: "M", qty: 0 },
      { color: "azul", size: "L", qty: 0 },
    ],
  },
  {
    id: "vestido-lino-largo",
    photo: { file: "vestido-lino-largo", alt: "Vestido largo blanco con breteles anchos, visto de perfil" },
    nombre: "Vestido largo de lino",
    categoria: "Vestidos",
    coleccion: "lino-de-verano",
    precio: 92000,
    descripcion:
      "Vestido de lino con espalda descubierta y breteles anchos. Los bolsillos se integran en las costuras laterales.",
    detalles: ["100 % lino", "Breteles anchos", "Bolsillos laterales"],
    motivo: "vestido",
    colores: [
      { id: "blanco", nombre: "Blanco", hex: "#F7F5F0" },
      { id: "arena", nombre: "Arena", hex: "#D9BE8E" },
      { id: "oliva", nombre: "Oliva", hex: "#7A7A52" },
    ],
    talles: ["XS", "S", "M", "L"],
    stock: [
      { color: "blanco", size: "XS", qty: 3 },
      { color: "blanco", size: "S", qty: 5 },
      { color: "blanco", size: "M", qty: 4 },
      { color: "blanco", size: "L", qty: 2 },
      { color: "arena", size: "XS", qty: 2 },
      { color: "arena", size: "S", qty: 3 },
      { color: "arena", size: "M", qty: 0 },
      { color: "arena", size: "L", qty: 1 },
      { color: "oliva", size: "XS", qty: 0 },
      { color: "oliva", size: "S", qty: 0 },
      { color: "oliva", size: "M", qty: 0 },
      { color: "oliva", size: "L", qty: 0 },
    ],
  },
];

export const productById = (id: string): TelarProduct | undefined =>
  PRODUCTS.find((p) => p.id === id);

export const collectionById = (id: string) =>
  COLECCIONES.find((c) => c.id === id);

export const totalStock = (p: TelarProduct): number =>
  p.stock.reduce((acc, v) => acc + v.qty, 0);

function availability(qty: number) {
  return qty <= 0 ? "agotado" : qty <= 3 ? "ultimas" : "en-stock";
}

export const availabilityOf = (p: TelarProduct) => availability(totalStock(p));

export const AVAILABILITY_LABEL = {
  "en-stock": "En stock",
  ultimas: "1 a 3 unidades",
  agotado: "Agotado",
};

export const stockLabel = (qty: number) => AVAILABILITY_LABEL[availability(qty)];
export const formatPrice = (n: number) => "$ " + n.toLocaleString("es-AR");
export const COLORS = [...new Map(PRODUCTS.flatMap((p) => p.colores).map((c) => [c.id, c])).values()];
export const SIZES = [...new Set(PRODUCTS.flatMap((p) => p.talles))];

export function readFilters(params: URLSearchParams) {
  const valid = (key: string, allowed: readonly string[]) => {
    const value = params.get(key) ?? "";
    return params.getAll(key).length === 1 && allowed.includes(value) ? value : "";
  };
  return {
    categoria: valid("categoria", CATEGORIAS),
    talle: valid("talle", SIZES),
    color: valid("color", COLORS.map((c) => c.id)),
    disponibilidad: valid("disponibilidad", Object.keys(AVAILABILITY_LABEL)),
    vista: valid("vista", ["compacta"]),
  };
}

export function filterQuery(params: URLSearchParams) {
  return new URLSearchParams(Object.entries(readFilters(params)).filter(([, v]) => v)).toString();
}

type Filters = Omit<ReturnType<typeof readFilters>, "vista">;

// Missing combinations are not out of stock: the garment was never offered in them.
export function filteredStock(p: TelarProduct, { talle, color }: Pick<Filters, "talle" | "color">) {
  const variants = p.stock.filter((v) => (!talle || v.size === talle) && (!color || v.color === color));
  return variants.length ? variants.reduce((sum, v) => sum + v.qty, 0) : undefined;
}

export function matchesFilters(p: TelarProduct, filters: Filters): boolean {
  const { categoria, talle, color, disponibilidad } = filters;
  if (categoria && categoria !== p.categoria) return false;
  const qty = filteredStock(p, filters);
  if (qty === undefined) return false;
  if (!disponibilidad) return !(talle || color) || qty > 0;
  return disponibilidad === availability(qty);
}

export const variantAt = (p: TelarProduct, color: string, size: string) =>
  p.stock.find((v) => v.color === color && v.size === size);

export function selectedVariant(p: TelarProduct, params: URLSearchParams): TelarVariant {
  if (params.size !== 2) return p.stock[0];
  return variantAt(p, params.get("color") ?? "", params.get("talle") ?? "") ?? p.stock[0];
}

export function guideSelection(params: URLSearchParams) {
  const product = productById(params.get("prenda") ?? "");
  if (!product || params.size !== 3) return undefined;
  const variant = variantAt(product, params.get("color") ?? "", params.get("talle") ?? "");
  return variant ? { product, variant } : undefined;
}

export function savedIds(raw: string | null): string[] {
  if (!raw || raw.length > 2048) return [];
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? [...new Set(ids.filter((id) => !!productById(id)))] : [];
  } catch {
    return [];
  }
}

export function variantNotice(qty: number) {
  if (!qty) return "Agotada en esta variante.";
  if (qty === 1) return "Queda 1 unidad en el local.";
  if (qty === 2) return "Quedan 2 unidades en el local.";
  return `Disponible en el local: ${qty} unidades.`;
}
