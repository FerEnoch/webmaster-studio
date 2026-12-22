const inmobiliaria = {
  id: "inmobiliaria",
  nombre: "Inmobiliaria",
  rubro: "Inmobiliaria",
  tagline: "Catálogo de demostración con propiedades en venta en Buenos Aires.",
  objeccion: "¿Qué conviene revisar antes de una visita?",
  demoUrl: "/demos/inmobiliaria/",
  port: 3025,
};

export type Rubro = typeof inmobiliaria;

export function requireRubro(id: string): Rubro {
  if (id !== inmobiliaria.id) throw new Error(`Rubro desconocido: "${id}".`);
  return inmobiliaria;
}
