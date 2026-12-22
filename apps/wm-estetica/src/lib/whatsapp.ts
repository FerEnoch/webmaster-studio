import { appUrl } from "./urls";

// Keep the unused kit templates type-compatible without creating third-party links.
export function waLink(_phone: string, _text: string) {
  return appUrl("/contacto");
}
