// Standalone snapshot of this storefront's identity. App discovery uses the shared registry.
export const RUBROS = [
  {
    id: "locales-catalogo",
    rubroId: "locales-y-tiendas",
    slug: "locales-catalogo",
    nombre: "Catálogo de indumentaria",
    rubro: "Catálogo digital de indumentaria",
    tagline: "Telar: prendas, talles y disponibilidad en el local.",
    objeccion: "«¿Cómo muestro lo que tengo en el local sin sumar una tienda online?»",
    demoUrl: "/demos/locales-catalogo/",
    port: 3028,
    palette: { bg: "#F7F5EE", fg: "#211F1B", accent: "#B6291C" },
  },
] as const;

export type Rubro = (typeof RUBROS)[number];

export function getRubro(id: string): Rubro | undefined {
  return RUBROS.find((rubro) => rubro.id === id);
}

export function requireRubro(id: string): Rubro {
  const rubro = getRubro(id);
  if (!rubro) throw new Error(`Rubro desconocido: "${id}".`);
  return rubro;
}
