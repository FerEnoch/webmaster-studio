import { appUrl } from "./urls";

// Compatibility for the unused kit templates. Never build a dialable destination.
export function waLink(_phone: string, _text: string) {
  return appUrl("/contacto#consulta");
}
