// Local identity for this demo. The full catalogue belongs to the portfolio.
const veta = {
  id: "arquitectura-premium",
  slug: "arquitectura-premium",
  nombre: "Arquitectura Premium",
  rubro: "Estudio de arquitectura y diseño",
  tagline: "Arquitectura y dirección de obra en Buenos Aires.",
  objeccion: "Alcance y honorarios de un proyecto de arquitectura.",
  demoUrl: "/demos/arquitectura-premium/",
  port: 3032,
  palette: { bg: "#f8f6f0", fg: "#222c26", accent: "#304d40" },
};

export type Rubro = typeof veta;

export function requireRubro(id: string): Rubro {
  if (id !== veta.id) throw new Error(`Rubro desconocido: "${id}"`);
  return veta;
}
