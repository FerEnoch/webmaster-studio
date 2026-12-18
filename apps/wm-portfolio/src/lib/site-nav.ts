import { appUrl } from "./urls";

/** Shared Contrapeso shell navigation (Inicio · Soluciones · Servicios · Contacto · Legal). */
export function siteNav(): { label: string; href: string }[] {
  return [
    { label: "Inicio", href: appUrl("/") + "#hero" },
    { label: "Soluciones", href: appUrl("/demos") + "#soluciones" },
    { label: "Servicios", href: appUrl("/demos") + "#servicios" },
    { label: "Contacto", href: appUrl("/demos") + "#contacto" },
    { label: "Legal", href: appUrl("/demos") + "#legal" },
  ];
}
