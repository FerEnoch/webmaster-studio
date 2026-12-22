import { clases, tratamientos, turnos, sena, type Service } from "../content/estetica.ts";

const classTimes = new Set(clases.flatMap(c => c.slots));
export const activities: Service[] = [...tratamientos, ...clases];
export const category = (service: Service) => "teacher" in service ? "Yoga" : service.category;

export function available(id: string) {
  const service = activities.find(item => item.id === id);
  if (!service) return [];
  return turnos.filter(slot => slot.places > 0 && (
    "slots" in service ? service.slots.includes(slot.id) : !classTimes.has(slot.id)
  ));
}

export function bookingPath(service: Service, slot?: string) {
  const query = new URLSearchParams({ ["slots" in service ? "clase" : "servicio"]: service.id });
  if (slot) query.set("turno", slot);
  return `/reservar/?${query}`;
}

export function preselection(search: string) {
  const params = new URLSearchParams(search);
  const key = params.has("clase") ? "clase" : "servicio";
  if ([...params.keys()].some(k => ![key, "turno"].includes(k) || params.getAll(k).length !== 1)) return;
  const items = key === "clase" ? clases : tratamientos;
  const service = items.find(item => item.id === params.get(key));
  if (!service) return;
  const slot = available(service.id).find(s => s.id === params.get("turno"));
  if (params.has("turno") && !slot) return;
  return { service, slot };
}

// Re-resolve both records at confirmation; prices and availability never come from the URL.
export function reservation(id: string, slotId: string) {
  const service = activities.find(item => item.id === id);
  const slot = available(id).find(s => s.id === slotId);
  if (!service || !slot) return;
  let hash = 0;
  for (const char of `${id}|${slotId}`) hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  return { service, slot, balance: service.price - sena, code: `L-${String(hash).padStart(5, "0")}` };
}

export const periods = ["Mañana", "Tarde", "Noche"];
export const period = (time: string) => periods[time < "12:00" ? 0 : time < "18:00" ? 1 : 2];

export type Preferences = { type?: string; minutes?: number; budget?: number; when?: string };
export function matches({ type, minutes, budget, when }: Preferences) {
  return activities.flatMap(service => {
    if (type && category(service) !== type) return [];
    if (minutes && service.minutes > minutes) return [];
    if (budget && service.price > budget) return [];
    const slot = available(service.id).find(s => !when || period(s.time) === when);
    return slot ? [{ service, slot }] : [];
  }).slice(0, 3);
}
