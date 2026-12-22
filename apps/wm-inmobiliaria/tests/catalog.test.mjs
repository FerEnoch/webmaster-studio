import test from "node:test";
import assert from "node:assert/strict";
import { propiedades, slots } from "../src/content/inmobiliaria.ts";
import {
  areaSide, budget, findProperty, initial, monthly, parseSearch, perMeter, priceMatches,
  prices, queryFor, readIds, related, results, selectedProperty, usd,
} from "../src/lib/catalog.ts";

test("the six published records retain their economics, warnings, and unique IDs", () => {
  assert.deepEqual(propiedades.map(p => [p.zona, p.tipo, p.precioUsd, p.m2, p.ambientes, p.expensas]), [
    ["Palermo", "Casa", 385000, 148, 4, undefined],
    ["Recoleta", "Departamento", 285000, 92, 3, 190],
    ["Villa Crespo", "Casa", 465000, 172, 5, undefined],
    ["Palermo", "PH", 245000, 68, 2, 165],
    ["Villa Urquiza", "Casa", 520000, 210, 5, undefined],
    ["Núñez", "Local", 195000, 74, 2, 140],
  ]);
  assert.equal(new Set(propiedades.map(p => p.id)).size, 6);
  assert.ok(propiedades.every(p => p.imperfecciones.length === 3 && p.fotos.length > 0));
  const sources = propiedades.flatMap(p => p.fotos);
  assert.equal(new Set(sources).size, sources.length);
  assert.ok(sources.length <= 8);
});

test("every price boundary belongs to exactly one original interval", () => {
  const ranges = ["hasta-250", "250-400", "mas-400"];
  for (const [price, i] of [[249999,0],[250000,0],[250001,1],[399999,1],[400000,1],[400001,2]]) {
    assert.deepEqual(ranges.filter(r => priceMatches(price, r)), [ranges[i]]);
  }
  assert.equal(priceMatches(1000, "250-2"), false);
});

test("combined search and original 6 → 2 → 1 journey", () => {
  const search = { ...initial };
  assert.equal(results(search).length, 6);
  search.zona = "Palermo";
  assert.equal(results(search).length, 2);
  assert.equal(prices(results(search)), "USD 245.000 – USD 385.000");
  search.tipo = "Casa";
  assert.equal(results(search).length, 1);
  search.precio = "250-400";
  search.ambientes = "4";
  assert.deepEqual(results(search), [findProperty("casa-palermo-hernando")]);
  assert.equal(results({ ...search, tipo: "Local" }).length, 0);
  assert.deepEqual(["2","3","4"].map(ambientes => results({ ...initial, ambientes }).length), [2,1,3]);
});

test("URL state round-trips and unknown, duplicate and forged parameters are ignored", () => {
  const s = { ...initial, zona: "Núñez", ambientes: "2", favoritos: true, vista: "mapa", orden: "metro" };
  assert.deepEqual(parseSearch(queryFor(s)), s);
  assert.deepEqual(parseSearch("?zona=x&tipo=Casa&tipo=PH&ambientes=-5&precio=0-1&orden=toString&vista=__proto__&favoritos=true&otro=1"), initial);
  assert.equal(queryFor(initial), "");
  assert.equal(selectedProperty("?prop=ausente"), undefined);
  assert.equal(selectedProperty("?prop=mal&prop=casa-palermo-hernando"), undefined);
  assert.equal(selectedProperty("?prop=casa-palermo-hernando"), propiedades[0]);
});

test("sort is numeric, filtered and does not mutate editorial order", () => {
  const first = propiedades[0];
  for (const [orden, values] of [["menor",[385000,465000,520000]],["mayor",[520000,465000,385000]],
      ["superficie",[520000,465000,385000]],["metro",[520000,385000,465000]]]) {
    assert.deepEqual(results({ ...initial, tipo: "Casa", orden }).map(p => p.precioUsd), values);
  }
  assert.equal(first, propiedades[0]);
  assert.equal(usd(perMeter(first)), "USD 2.601");
  assert.equal(monthly(undefined), "No informado");
  assert.equal(monthly(190), "USD 190 / mes");
});

test("storage accepts only known, distinct IDs and caps comparison", () => {
  const ids = propiedades.map(p => p.id);
  for (const value of [null, "broken", "{}", "1", '["fake", 0, null]']) assert.deepEqual(readIds(value), []);
  assert.deepEqual(readIds(JSON.stringify(["bad",ids[0],...ids]), 3), ids.slice(0,3));
  assert.deepEqual(results({ ...initial, favoritos: true, zona: "Palermo" }, ids.slice(0,3)), [propiedades[0]]);
});

test("related properties are distinct, deterministic, and exclude the current property", () => {
  for (const p of propiedades) {
    const group = related(p);
    assert.ok(!group.includes(p) && group.length <= 2);
    assert.deepEqual([...new Set(group)], related(p));
  }
  assert.equal(related(propiedades[0])[0].zona, "Palermo");
});

test("illustrative diagram compares area, not length; budget clamps overfunding", () => {
  for (const p of propiedades) assert.ok(Math.abs((areaSide(p.m2, 210) / 100) ** 2 - p.m2 / 210) < 1e-10);
  assert.deepEqual(budget(385000, 192500), { missing: 192500, percent: 50 });
  assert.deepEqual(budget(385000, 500000), { missing: 0, percent: 100 });
  for (const invalid of [NaN, Infinity, -1, 1.2]) assert.equal(budget(385000, invalid), undefined);
  assert.equal(slots.length, 8);
  assert.equal(slots.find(s => s.day === "Martes 21" && s.time === "12:30").places, 2);
});
