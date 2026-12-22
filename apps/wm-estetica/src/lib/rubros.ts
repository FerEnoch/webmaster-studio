// Standalone identity for the copied kit. This demo has no contact endpoint.
const lumen = {
  id: "estetica",
  slug: "estetica",
  nombre: "LUMEN",
  rubro: "Estética y yoga",
  tagline: "Tratamientos de estética, masajes y clases de yoga en Buenos Aires.",
  objeccion: "Precios y horarios antes de reservar",
  demoUrl: "/demos/estetica/",
  port: 3023,
  palette: { bg: "#24191e", fg: "#faf2e8", accent: "#ebbcba" },
};

export type Rubro = typeof lumen;
export function requireRubro(id: string): Rubro {
  if (id !== lumen.id) throw new Error("Unknown demo");
  return lumen;
}
