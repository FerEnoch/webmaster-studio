import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Resolve the same two app aliases the content uses under Astro, in plain Node.
const aliases = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@lib/media' || specifier === '@lib/rubros') {
      return nextResolve(new URL(`../src/lib/${specifier.slice(5)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { bookingSelection, configuratorSelection, decodeQuote, encodeQuote, quoteSelection } =
  await import('../src/lib/cotizacion.ts');
const { tamanos, servicios, precio } = await import('../src/content/lavadero-premium.ts');
aliases.deregister();

const money = (quote) => [quote.base, quote.total, quote.deposit, quote.balance].map(precio);

test('every catalog pair retains matrix prices and deposit rounding', () => {
  const expected = [
    [[34900, 7000], [44900, 9000], [55900, 11200]],
    [[52900, 10600], [68900, 13800], [84900, 17000]],
    [[89900, 18000], [117900, 23600], [144900, 29000]],
  ];
  assert.deepEqual(servicios.map(({ id: serviceId }) => tamanos.map(({ id: sizeId }) => {
    const quote = quoteSelection({ sizeId, serviceId, addonIds: [] });
    assert.equal(quote.base, quote.total);
    assert.equal(quote.total - quote.deposit, quote.balance);
    return [quote.total, quote.deposit];
  })), expected);
  assert.deepEqual(money(quoteSelection({ ...configuratorSelection, sizeId: 'camioneta' })),
    ['$ 44.900', '$ 44.900', '$ 9.000', '$ 35.900']);
});

test('codec round trips only catalog IDs, deduplicating extras in catalog order', () => {
  const selected = { sizeId: 'camioneta', serviceId: 'premium', addonIds: ['detalle', 'vapor', 'encerado', 'detalle', 'nope'] };
  const query = encodeQuote({ ...selected, paint: 'azul', price: 1, phone: 'dummy' });
  assert.equal(query.toString(), 'vehiculo=camioneta&tratamiento=premium&extra=encerado&extra=vapor&extra=detalle');
  const decoded = decodeQuote(query);
  assert.deepEqual(decoded, { ...selected, addonIds: ['encerado', 'vapor', 'detalle'] });
  const quote = quoteSelection(decoded);
  assert.deepEqual(quote.extras.map(({ item, price }) => [item.id, precio(price)]),
    [['encerado', '$ 14.900'], ['vapor', '$ 21.900'], ['detalle', '$ 54.900']]);
  assert.deepEqual(money(quote), ['$ 117.900', '$ 209.600', '$ 41.900', '$ 167.700']);
  assert.deepEqual(money(quoteSelection({ ...decoded, addonIds: ['vapor', 'detalle'] })),
    ['$ 117.900', '$ 194.700', '$ 38.900', '$ 155.800']);
});

test('bare, ambiguous, bogus and incompatible URL input cannot change catalog money', () => {
  assert.deepEqual(decodeQuote(new URLSearchParams()), bookingSelection);
  assert.deepEqual(money(quoteSelection(bookingSelection)), ['$ 52.900', '$ 52.900', '$ 10.600', '$ 42.300']);
  const input = new URLSearchParams('vehiculo=camioneta&vehiculo=furgon&tratamiento=bogus&extra=detalle&extra=interior&extra=interior&extra=__proto__&price=1&total=0&seña=2');
  const original = input.toString();
  const decoded = decodeQuote(input);
  assert.equal(input.toString(), original);
  assert.deepEqual(decoded, { ...bookingSelection, addonIds: ['interior'] });
  assert.deepEqual(money(quoteSelection(decoded)), ['$ 52.900', '$ 71.800', '$ 14.400', '$ 57.400']);
  assert.deepEqual(decodeQuote(new URLSearchParams('vehiculo=__proto__&tratamiento=premium&tratamiento=premium&extra=detalle')), bookingSelection);
  assert.deepEqual(quoteSelection({ ...decoded, serviceId: 'express', addonIds: ['interior', 'detalle'] }).selection.addonIds, ['interior']);
});
