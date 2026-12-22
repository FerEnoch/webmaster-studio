import test from "node:test";
import assert from "node:assert/strict";
import {
  byId,
  detailPath,
  findCars,
  fromQuery,
  nuevos,
  spec,
  stock,
  usados,
} from "../src/content/inventory.ts";
import { amountFromText, amortize, contribution, cuotaMensual, quote } from "../src/lib/finance.ts";
import { toggleIds, validIds } from "../src/lib/selection.ts";
import { makeCode, timeRange } from "../src/lib/pass.ts";

const golf = byId("vw-golf-trendline-2021");
const price = golf.precio;

test("seven unique units keep the published prices and references", () => {
  assert.equal(usados.length, 4);
  assert.equal(nuevos.length, 3);
  assert.equal(new Set(stock.map((a) => a.id)).size, 7);
  assert.deepEqual(
    stock.map((a) => [a.precio, a.cuota]),
    [
      [6900000, 145000],
      [12900000, 268000],
      [19400000, 372000],
      [27800000, 530000],
      [52900000, 1080000],
      [57400000, 1170000],
      [78500000, 1590000],
    ],
  );
  for (const a of stock) {
    assert.match(detailPath(a), a.estado === "Usado" ? /^\/usados\// : /^\/nuevos\//);
    assert.equal(fromQuery(`?auto=${a.id}&precio=1`), a);
    assert.ok(spec(a, "Potencia").endsWith(" CV"));
    if (a.combustible === "Eléctrico") {
      assert.equal(spec(a, "Caja"), undefined);
      assert.equal(spec(a, "Autonomía"), "545 km");
    }
  }
});

test("URL selection rejects duplicate and unknown IDs, including prototype names", () => {
  for (const input of ["", "?auto=", "?auto=otro", "?auto=__proto__", `?auto=${golf.id}&auto=${golf.id}`]) {
    assert.equal(fromQuery(input), undefined);
  }
  assert.equal(fromQuery(`?auto=${golf.id}&precio=0`).precio, 12900000);
});

test("local search normalizes accents, case, spaces and version names", () => {
  for (const q of ["Volkswagen", "   GóLf  ", "trendline   VOLKSWAGEN"]) {
    assert.deepEqual(findCars(usados, q), [golf]);
  }
  assert.deepEqual(findCars(nuevos, "model y AWD"), [nuevos[1]]);
  assert.deepEqual(findCars(stock, "Ranger"), []);
  assert.deepEqual(findCars(stock, "  "), stock);
});

test("malformed storage cannot create unknown, duplicate or excess selections", () => {
  for (const value of [null, "", "null", "{", "{}", `"${golf.id}"`, "[0,1,false,{}]"]) {
    assert.deepEqual(validIds(value, "saved"), []);
  }
  const all = stock.map((a) => a.id);
  const raw = JSON.stringify(["otra", all[0], ...all, all[0]]);
  assert.deepEqual(validIds(raw, "saved"), all);
  const three = validIds(raw, "compare");
  assert.deepEqual(three, all.slice(0, 3));
  assert.equal(toggleIds(three, "compare", all[3]), three);
  assert.equal(toggleIds(three, "saved", "otra"), three);
  assert.deepEqual(toggleIds(three, "compare", three[0]), three.slice(1));
});

test("Golf: independent present value of a monthly annuity at 3.5%", () => {
  for (const [count, monthly] of [
    [12, 934460],
    [24, 562324],
    [36, 445036],
    [48, 391057],
  ]) {
    const q = quote(price, "credito", 30, 0, count);
    assert.equal(q.principal, 9030000);
    assert.equal(q.plan.payment, monthly);
    assert.equal(cuotaMensual(price, 30, count, 42), monthly);
    // Discount each cash flow individually, including the rounding adjustment.
    const pv = q.plan.schedule.reduce((sum, row) => sum + row.payment / 1.035 ** row.number, 0);
    assert.ok(Math.abs(pv - 9030000) < 0.5);
    assert.equal(q.plan.schedule[0].interest.toFixed(2), "316050.00");
    assert.notEqual(monthly, golf.cuota);
  }
});

test("all available credit terms and down payments reconcile to zero", () => {
  for (const a of usados)
    for (let pct = 30; pct <= 60; pct += 5)
      for (const n of [12, 24, 36, 48]) {
        const q = quote(a.precio, "credito", pct, 0, n);
        assert.equal(q.plan.schedule.length, n);
        assert.ok(q.principal <= a.precio * 0.7 + 0.01);
        let balance = q.principal;
        for (const row of q.plan.schedule) {
          assert.ok(row.remaining >= 0 && row.remaining < balance);
          assert.ok(Math.abs(balance * 0.035 - row.interest) < 1e-6);
          assert.ok(Math.abs(row.capital + row.interest - row.payment) <= 0.5);
          assert.equal(row.postedCapital + row.postedInterest, row.payment);
          assert.equal(Math.round(balance) - row.postedCapital, Math.round(row.remaining));
          balance = row.remaining;
        }
        assert.equal(balance, 0);
        assert.equal(
          q.plan.schedule.reduce((sum, r) => sum + r.postedCapital, 0),
          q.principal,
        );
        assert.equal(
          q.plan.schedule.reduce((sum, r) => sum + r.postedInterest, 0),
          q.plan.interest,
        );
        assert.equal(q.cost, a.precio + q.plan.interest);
        assert.equal(q.cost, q.plan.total + q.total);
      }
});

test("unsupported credit combinations have no quote", () => {
  for (const pct of [10, 15, 20, 25]) {
    const q = quote(price, "credito", pct, 0, 36);
    assert.equal(q.plan, null);
    assert.equal(q.cost, null);
    assert.equal(q.missing, (price * (30 - pct)) / 100);
  }
  for (const pct of [5, 17, 65, NaN, Infinity])
    assert.throws(() => quote(price, "credito", pct, 0, 36), RangeError);
  assert.throws(() => quote(price, "credito", 30, 0, 9), RangeError);
  assert.throws(() => quote(price, "plan", 20, 0, 36), RangeError);
  assert.throws(() => quote(price, "other", 30, 0, 36), RangeError);
});

test("direct plan uses a 20% reservation and has zero interest", () => {
  for (const a of usados)
    for (const n of [3, 6, 9]) {
      const q = quote(a.precio, "plan", 45, 0, n);
      assert.equal(q.cash, a.precio / 5);
      assert.equal(q.plan.payment, Math.round((a.precio * 0.8) / n));
      assert.equal(q.cost, a.precio);
      assert.equal(q.plan.interest, 0);
    }
  assert.deepEqual(
    amortize(100, 3, 0).schedule.map((r) => r.payment),
    [33, 33, 34],
  );
  assert.equal(cuotaMensual(price, 30, 36, 0), 250833);
});

test("trade-in covers the target first and is deducted exactly once", () => {
  const q = quote(price, "credito", 30, 2000000, 36);
  assert.equal(q.difference, 10900000);
  assert.equal(q.cash, 1870000);
  assert.equal(q.principal, 9030000);
  const high = quote(price, "credito", 30, 5000000, 36);
  assert.equal(high.cash, 0);
  assert.equal(high.principal, 7900000);
  assert.equal(high.plan.payment, 389345);
  for (const trade of [0, 100000, 3870000, 5000000, price - 1, price, price + 1, Number.MAX_SAFE_INTEGER]) {
    const parts = contribution(price, 30, trade);
    assert.equal(parts.cash + parts.used + parts.principal, price);
    assert.equal(parts.used + parts.excess, trade);
    assert.ok(Object.values(parts).every((value) => Number.isSafeInteger(value) && value >= 0));
    if (trade >= price) assert.equal(quote(price, "credito", 30, trade, 36).plan, null);
  }
});

test("invalid currency, rates and terms never reach the calculation", () => {
  for (const value of [
    "",
    "-100",
    "1e6",
    "1.200",
    "0,5",
    " ",
    "NaN",
    "Infinity",
    "9007199254740992",
    "10000000000000000",
  ]) {
    assert.equal(amountFromText(value), null);
  }
  assert.equal(amountFromText("0"), 0);
  assert.equal(amountFromText("3200000"), 3200000);
  for (const value of [NaN, Infinity, -1]) {
    assert.throws(() => contribution(price, 30, value), RangeError);
    assert.throws(() => amortize(price, 12, value), RangeError);
  }
  assert.throws(() => amortize(price, 0, 42), RangeError);
});

test("a near-total trade-in cannot produce zero or non-amortizing installments", () => {
  for (const [product, count] of [
    ["credito", 12],
    ["credito", 24],
    ["credito", 36],
    ["credito", 48],
    ["plan", 3],
    ["plan", 6],
    ["plan", 9],
  ]) {
    for (let balance = 1; balance <= 2000; balance++) {
      const q = quote(price, product, 30, price - balance, count);
      assert.equal(q.principal, balance);
      if (q.roundingConflict) {
        assert.equal(q.plan, null);
        assert.equal(q.cost, null);
      } else {
        assert.ok(
          q.plan.schedule.every(
            (r) => r.capital > 0 && r.postedCapital > 0 && r.postedInterest >= 0 && r.payment > 0,
          ),
        );
        assert.ok(q.cost >= price);
      }
    }
    assert.equal(quote(price, product, 30, price - 1, count).roundingConflict, true);
    assert.equal(quote(price, product, 30, price, count).roundingConflict, false);
  }
});

test("passes use internal identifiers and a 45-minute time range", () => {
  const seed = `${golf.id}|s2|demo`;
  const code = makeCode("AUTOPISTA", seed);
  assert.match(code, /^AU-\d{5}$/);
  assert.equal(code, makeCode("AUTOPISTA", seed));
  assert.notEqual(code, makeCode("AUTOPISTA", `${golf.id}|s3|demo`));
  assert.equal(timeRange("12:30"), "12:30 – 13:15");
  assert.equal(timeRange("09:30"), "09:30 – 10:15");
});
