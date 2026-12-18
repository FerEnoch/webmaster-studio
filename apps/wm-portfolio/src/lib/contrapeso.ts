/**
 * Shared contract between the Contrapeso home (02) and the secondary pages (04).
 *
 * The family keys are the query contract used by the approved artboards:
 * `/soluciones/?rubro=<key>#soluciones` (the Salud key aliases the canonical
 * `estetica` family). Group and demo identity still comes from the canonical
 * registry (`getRubroGroups`), never from a parallel copy of the catalogue.
 */
export interface ContrapesoFamily {
  /** Canonical family id from getRubroGroups(). */
  groupId: string;
  /** Query key shared with the secondary Soluciones explorer. */
  key: string;
  /** Display label used by the family links and home card captions. */
  label: string;
  /** Canonical demo featured on the home carrousel for this family. */
  featuredDemoId: string;
  /** Approved local poster used by the home card. */
  poster: string;
  /** Anchor/panel id used by the home carrousel (Salud keeps panel-estetica). */
  panelId: string;
}

export const CONTRAPESO_FAMILIES: readonly ContrapesoFamily[] = [
  {
    groupId: "concesionario",
    key: "concesionarios",
    label: "Concesionarios",
    featuredDemoId: "concesionario",
    poster: "concesionario-recorrido.webp",
    panelId: "panel-concesionarios",
  },
  {
    groupId: "lavadero",
    key: "multiservicios",
    label: "Multiservicios",
    featuredDemoId: "lavadero",
    poster: "portada-lavadero.webp",
    panelId: "panel-multiservicios",
  },
  {
    groupId: "estetica",
    key: "salud",
    label: "Salud",
    featuredDemoId: "estetica",
    poster: "portada-estetica.webp",
    panelId: "panel-estetica",
  },
  {
    groupId: "universidad",
    key: "institucional",
    label: "Institucional y educativo",
    featuredDemoId: "universidad",
    poster: "portada-universidad.webp",
    panelId: "panel-institucional",
  },
  {
    groupId: "inmobiliaria",
    key: "inmobiliaria",
    label: "Inmobiliaria",
    featuredDemoId: "inmobiliaria",
    poster: "portada-inmobiliaria.webp",
    panelId: "panel-inmobiliaria",
  },
  {
    groupId: "arquitectura",
    key: "estudios-profesionales",
    label: "Estudios profesionales",
    featuredDemoId: "arquitectura",
    poster: "portada-arquitectura.webp",
    panelId: "panel-estudios-profesionales",
  },
  {
    groupId: "locales-y-tiendas",
    key: "locales-y-tiendas",
    label: "Locales y tiendas",
    featuredDemoId: "tiendas-ecommerce",
    poster: "portada-tiendas-ecommerce.webp",
    panelId: "panel-locales-y-tiendas",
  },
];

export const CONTRAPESO_FAMILY_BY_KEY: Readonly<Record<string, ContrapesoFamily>> =
  Object.fromEntries(CONTRAPESO_FAMILIES.map((family) => [family.key, family]));

export function contrapesoFamilyKeyForGroup(groupId: string): string | undefined {
  return CONTRAPESO_FAMILIES.find((family) => family.groupId === groupId)?.key;
}
