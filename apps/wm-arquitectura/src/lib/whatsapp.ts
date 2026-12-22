import { appUrl } from "./urls";

// Keep the kit's call signature while routing every contact to the local demo.
export function waLink(_phone?: string, _text?: string): string {
  return appUrl("/contacto#mensajes");
}
