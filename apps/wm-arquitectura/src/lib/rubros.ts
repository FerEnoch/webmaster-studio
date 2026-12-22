// Self-contained registry for this demo and the kit's local components.
const trazo = {
  id: "arquitectura",
  nombre: "Arquitectura",
  rubro: "Estudio de arquitectura y diseño",
  tagline: "Arquitectura residencial, reformas y espacios comerciales en Buenos Aires.",
  objeccion: "Alcance, documentación y honorarios por etapa.",
  demoUrl: "/demos/arquitectura/",
  port: 3026,
  palette: { bg: "#f8f7f2", fg: "#242521", accent: "#a34427" },
};

export type Rubro = typeof trazo;

export function requireRubro(id: string): Rubro {
  if (id !== trazo.id) throw new Error(`Rubro desconocido: "${id}".`);
  return trazo;
}
