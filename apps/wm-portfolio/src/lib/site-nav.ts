import { appPath, appUrl } from "./urls";

/** Shared Contrapeso shell navigation (Inicio · Soluciones · Servicios · Contacto · Legal). */
export function siteNav(pathname: string): { label: string; href: string }[] {
  const catalogue = appUrl("/soluciones/");
  return [
    { label: "Inicio", href: appUrl("/") + "#hero" },
    { label: "Soluciones", href: catalogue + "#soluciones" },
    { label: "Servicios", href: catalogue + "#servicios" },
    { label: "Contacto", href: catalogue + "#contacto" },
    { label: "Legal", href: appPath(pathname) === "/" ? "#legal" : catalogue + "#legal" },
  ];
}
