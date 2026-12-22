import { appUrl } from "./urls";

// Compatibility for the unused kit snapshots. TRAMA has no external channel.
export function waLink(_phone: string, _text: string): string {
  return appUrl("/contacto");
}
