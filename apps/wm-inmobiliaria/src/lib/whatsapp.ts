import { appUrl } from "./urls";

// Even the unused kit templates must stay inside the local simulation.
export function waLink(_phone: string, _text: string) {
  return appUrl("/contacto#whatsapp");
}
