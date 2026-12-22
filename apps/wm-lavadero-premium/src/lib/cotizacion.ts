import { addons, PRECIOS, PRECIOS_ADDONS, SENIA_PORCENTAJE, servicios, tamanos } from '../content/lavadero-premium.ts';

export interface QuoteSelection {
  readonly sizeId: string;
  readonly serviceId: string;
  readonly addonIds: readonly string[];
}

export const configuratorSelection: QuoteSelection = { sizeId: 'compacto', serviceId: 'express', addonIds: [] };
export const bookingSelection: QuoteSelection = { sizeId: 'compacto', serviceId: 'completo', addonIds: [] };

export function canSelectAddon(addonId: string, serviceId: string): boolean {
  return Object.hasOwn(PRECIOS_ADDONS, addonId) && addons.some(({ id }) => id === addonId)
    && (addonId !== 'detalle' || serviceId === 'premium');
}

function resolveSelection(input: QuoteSelection, fallback: QuoteSelection) {
  const service = servicios.find(({ id }) => id === input.serviceId && Object.hasOwn(PRECIOS, id))
    ?? servicios.find(({ id }) => id === fallback.serviceId)!;
  const size = tamanos.find(({ id }) => id === input.sizeId && Object.hasOwn(PRECIOS[service.id], id))
    ?? tamanos.find(({ id }) => id === fallback.sizeId)!;
  const requested = new Set(input.addonIds);
  const chosen = addons.filter(({ id }) => requested.has(id) && canSelectAddon(id, service.id));
  const selection: QuoteSelection = { sizeId: size.id, serviceId: service.id, addonIds: chosen.map(({ id }) => id) };
  return { selection, size, service, chosen };
}

export function quoteSelection(input: QuoteSelection) {
  const { selection, size, service, chosen } = resolveSelection(input, bookingSelection);
  const base = PRECIOS[service.id][size.id];
  const extras = chosen.map((item) => ({ item, price: PRECIOS_ADDONS[item.id] }));
  const total = extras.reduce((sum, extra) => sum + extra.price, base);
  const deposit = Math.round((total * SENIA_PORCENTAJE) / 100) * 100;
  return { selection, size, service, base, extras, total, deposit, balance: total - deposit };
}

export function toggleQuoteAddon(selection: QuoteSelection, addonId: string): QuoteSelection {
  if (!canSelectAddon(addonId, selection.serviceId)) return selection;
  const { addonIds } = selection;
  return { ...selection, addonIds: addonIds.includes(addonId)
    ? addonIds.filter((id) => id !== addonId)
    : [...addonIds, addonId] };
}

export function encodeQuote(input: QuoteSelection): URLSearchParams {
  const { selection } = resolveSelection(input, configuratorSelection);
  const query = new URLSearchParams({ vehiculo: selection.sizeId, tratamiento: selection.serviceId });
  for (const id of selection.addonIds) query.append('extra', id);
  return query;
}

export function decodeQuote(query: URLSearchParams): QuoteSelection {
  function unique(key: string): string {
    const values = query.getAll(key);
    return values.length === 1 ? values[0] : '';
  }
  return resolveSelection({
    sizeId: unique('vehiculo'),
    serviceId: unique('tratamiento'),
    addonIds: query.getAll('extra'),
  }, bookingSelection).selection;
}
