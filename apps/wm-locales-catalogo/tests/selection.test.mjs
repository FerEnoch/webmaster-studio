import { test } from "node:test";
import assert from "node:assert/strict";
import * as catalog from "../src/lib/products.ts";

const shirt = catalog.productById("camisa-lino");
const params = (query) => new URLSearchParams(query);

test("filter links discard unknown values and round-trip valid stock and view options", () => {
  const search = "categoria=Camisas&talle=M&color=crudo&disponibilidad=en-stock&vista=compacta";
  assert.deepEqual(catalog.readFilters(params(search)), {
    categoria: "Camisas", talle: "M", color: "crudo", disponibilidad: "en-stock", vista: "compacta",
  });
  assert.equal(catalog.filterQuery(params(search + "&x=ignored")), search);
  assert.equal(catalog.filterQuery(params("categoria=x&talle=XXL&color=rojo&disponibilidad=__proto__&vista=x")), "");
});

test("the catalogue badge and count describe only the selected intersection", () => {
  const filters = catalog.readFilters(params("categoria=Camisas&talle=M&color=arena"));
  assert.equal(catalog.filteredStock(shirt, filters), 0);
  assert.equal(catalog.matchesFilters(shirt, filters), false);
  assert.equal(catalog.matchesFilters(shirt, { ...filters, disponibilidad: "agotado" }), true);
  assert.equal(catalog.filteredStock(shirt, { ...filters, color: "crudo" }), 8);
  assert.equal(catalog.filteredStock(shirt, { ...filters, color: "azul" }), undefined);
  assert.equal(catalog.stockLabel(0), "Agotado");
  assert.equal(catalog.stockLabel(3), "1 a 3 unidades");
  assert.equal(catalog.stockLabel(8), "En stock");
});

test("a fresh product starts at the first variant; the guide accepts only actual combinations", () => {
  assert.deepEqual(catalog.selectedVariant(shirt, params("")), { color: "crudo", size: "XS", qty: 4 });
  assert.deepEqual(catalog.selectedVariant(shirt, params("color=crudo&talle=M")), { color: "crudo", size: "M", qty: 8 });
  assert.equal(catalog.selectedVariant(shirt, params("color=arena&talle=M")).qty, 0);
  assert.equal(catalog.selectedVariant(shirt, params("color=azul&talle=XXL")).size, "XS");
  assert.equal(catalog.guideSelection(params("prenda=../camisa-lino")), undefined);
  const link = catalog.guideSelection(params("prenda=camisa-lino&color=oliva&talle=L"));
  assert.equal(link.product, shirt);
  assert.deepEqual(link.variant, { color: "oliva", size: "L", qty: 2 });
  for (const product of catalog.PRODUCTS) {
    for (const variant of product.stock) {
      assert.deepEqual(catalog.selectedVariant(product, params({ color: variant.color, talle: variant.size })), variant);
    }
  }
});

test("the local selection only contains unique known garment IDs, even with corrupted storage", () => {
  assert.deepEqual(catalog.savedIds('["camisa-lino","wrong","camisa-lino",null,5,"vestido-marta"]'), ["camisa-lino", "vestido-marta"]);
  for (const raw of [null, "{", "null", "42", '{"x":1}']) assert.deepEqual(catalog.savedIds(raw), []);
});

test("all published pages and local identity are free of external contact channels", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const folder of ["layouts", "pages", "lib"]) {
    const root = new URL("../src/" + folder + "/", import.meta.url);
    for (const path of readdirSync(root, { recursive: true }).filter((f) => /\.(astro|ts)$/.test(f))) {
      const source = readFileSync(new URL(path, root), "utf8");
      assert.doesNotMatch(source, /wa\.me|tel:|mailto:|Gorriti|streetAddress|telephone|@telar\.|54911|\+54 11|href="https?:/i, path);
    }
  }
});

test("the guide rejects invalid, ambiguous and external context instead of inventing a variant", () => {
  const valid = "prenda=camisa-lino&color=crudo&talle=M";
  for (const query of ["prenda=camisa-lino", valid + "&color=crudo", valid + "&prenda=camisa-lino",
      valid + "&talle=S", valid + "&return=https://example.com", valid + "&qty=999",
      valid.replace("crudo", "azul"), valid.replace("=M", "=XXL")]) {
    assert.equal(catalog.guideSelection(params(query)), undefined, query);
  }
  assert.equal(catalog.filterQuery(params("talle=M&talle=M&color=arena&color=azul")), "");
  assert.equal(catalog.variantAt(shirt, "azul", "M"), undefined);
  assert.equal(catalog.variantAt(shirt, "arena", "M").qty, 0);
});

test("product and catalogue thresholds remain distinct", () => {
  assert.deepEqual([0,1,2,3,4].map(catalog.variantNotice), [
    "Agotada en esta variante.", "Queda 1 unidad en el local.", "Quedan 2 unidades en el local.",
    "Disponible en el local: 3 unidades.", "Disponible en el local: 4 unidades.",
  ]);
  assert.deepEqual([0,1,2,3,4].map(catalog.stockLabel), ["Agotado", "1 a 3 unidades", "1 a 3 unidades", "1 a 3 unidades", "En stock"]);
  assert.deepEqual(catalog.savedIds(JSON.stringify(Array(50000).fill("camisa-lino"))), []);
});

test("eight original items and prices are grouped in their original chapters", () => {
  assert.deepEqual(catalog.COLECCIONES.map((c) => catalog.PRODUCTS.filter((p) => p.coleccion === c.id).map((p) => [p.id, p.precio])), [
    [["camisa-lino", 58000], ["vestido-lino-largo", 92000]],
    [["remera-esencial", 24000], ["pantalon-sastrero", 72000], ["campera-campo", 98000]],
    [["vestido-marta", 86000], ["pollera-tubo", 48000], ["sweater-nordico", 64000]],
  ]);
});
