import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS, DELIVERY, addLine, setLineQty, parseCart, totals, stockOf } from "../src/lib/shop.ts";

const hoodie = { producto: "hoodie-capucha", color: "negro", size: "M", qty: 1 };
const finalPrices = (lines) => DELIVERY.map(({ id }) => totals(lines, id).total);

test("delivery applies once to validated units, never to an empty cart", () => {
  assert.deepEqual(finalPrices([]), [0, 0, 0]);
  assert.deepEqual(finalPrices([hoodie]), [78000, 82900, 87900]);
  assert.deepEqual(finalPrices(addLine([hoodie], hoodie)), [156000, 160900, 165900]);
  const outfit = ["remera-pesada", "cargo-ancho", "gorra-bordada"].map((producto) => ({ ...hoodie, producto }));
  assert.deepEqual(finalPrices(outfit), [123000, 127900, 132900]);
});

test("different sizes and colors never share a stock ceiling", () => {
  const small = { ...hoodie, size: "S" };
  const lines = addLine([small], hoodie);
  assert.equal(totals(lines, "retiro").subtotal, 156000);
  const max = setLineQty(lines, hoodie.producto, "negro", "M", 6);
  assert.deepEqual(addLine(max, hoodie), [small, { ...hoodie, qty: 6 }]);
  const reduced = setLineQty(max, hoodie.producto, "negro", "M", 5);
  assert.equal(stockOf(hoodie.producto, "negro", "M") - reduced[1].qty, 1);
  assert.deepEqual(addLine(reduced, { ...hoodie, color: "gris", size: "L" }), reduced);
  assert.equal(addLine(reduced, { ...hoodie, color: "gris" }).length, 3);
  assert.deepEqual(setLineQty(reduced, hoodie.producto, "negro", "M", -1), [small]);
});

test("parseCart rejects inherited lines and non-integer quantities; duplicate prices are not trusted", () => {
  assert.deepEqual(parseCart({ 0: hoodie }), []);
  assert.deepEqual(parseCart([Object.create(hoodie), { ...hoodie, qty: 1.2 }, { ...hoodie, qty: Infinity },
    { ...hoodie, producto: "__proto__" }, { ...hoodie, size: "XS" }]), []);
  const cart = parseCart([{ ...hoodie, qty: 5, precio: 1 }, { ...hoodie, qty: 5 }]);
  assert.deepEqual(cart, [{ ...hoodie, qty: 6 }]);
  assert.equal(totals(cart, "retiro").subtotal, 468000);
});

test("only catalogued variants can contribute to totals", () => {
  assert.deepEqual(totals([{ ...hoodie, size: "XS" }, { ...hoodie, qty: -1 }], "caba"), totals([], "retiro"));
  assert.equal(totals([{ ...hoodie, qty: 7 }], "retiro").count, 6);
  assert.equal(PRODUCTS.length, 6);
});
