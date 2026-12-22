// Run from the repo root against the integrated local preview, in fresh Chrome contexts:
// TRAMA_URL=http://127.0.0.1:4321/demos/tiendas-ecommerce/ node --test apps/wm-tiendas-ecommerce/tests/storefront.browser.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { CART_KEY, PRODUCTS, formatPrice } from "../src/lib/shop.ts";

const base = process.env.TRAMA_URL ?? "http://127.0.0.1:3029/demos/tiendas-ecommerce/";
const hoodie = "producto/hoodie-capucha/";
let browser;
before(async () => { browser = await chromium.launch({ channel: "chrome" }); });
after(async () => { await browser.close(); });

async function visit(t, path, options = {}) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", ...options });
  t.after(() => ctx.close());
  const page = await ctx.newPage();
  page.setDefaultTimeout(2500);
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (request) => {
    if (request.method() !== "GET" || !request.url().startsWith(base)) issues.push(request.url());
  });
  t.after(() => assert.deepEqual(issues, []));
  await page.goto(base + path);
  return page;
}
const cart = (p) => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), CART_KEY);
const choose = (p, name, value) => p.locator('input[name="' + name + '"][value="' + value + '"]').check();
const total = (p) => p.locator("[data-total]").textContent();
const text = (p, selector) => p.locator(selector).textContent();
const add = (p) => p.click("[data-agregar]");
async function buy(t) {
  const p = await visit(t, hoodie);
  await choose(p, "talle", "M");
  await add(p);
  await p.getByText("Ver tu carrito", { exact: true }).click();
  await p.getByRole("link", { name: "Seguir al checkout", exact: true }).click();
  return p;
}

test("campaign and outfit selections change the actual items but not the cart", async (t) => {
  const p = await visit(t, "", { reducedMotion: "no-preference" });
  const next = p.getByRole("button", { name: "Prenda siguiente" });
  await next.click();
  await next.press("ArrowRight");
  await next.press("ArrowLeft");
  assert.match(await text(p, "[data-feature]"), /Hoodie con capucha/);
  assert.match(await p.locator("[data-feature] a").getAttribute("href"), /hoodie-capucha/);
  await p.getByRole("button", { name: "Hoodie con capucha", exact: true }).click();
  assert.match(await text(p, "[data-outfit-total]"), /147.000/);
  assert.equal(await cart(p), null);
});

test("filters match the same variant, can be reset and survive opening a product", async (t) => {
  const p = await visit(t, "catalogo/");
  await p.selectOption('[name="talle"]', "L");
  await p.selectOption('[name="color"]', "gris");
  assert.equal(await text(p, "[data-filtro-cuenta]"), "0 de 6 prendas");
  await p.selectOption('[name="disponibilidad"]', "agotado");
  assert.equal(await text(p, "[data-filtro-cuenta]"), "1 de 6 prendas");
  await p.locator("[data-producto]:visible a").first().click();
  await p.goBack();
  assert.equal(await p.inputValue('[name="color"]'), "gris");
  assert.equal(await text(p, "[data-filtro-cuenta]"), "1 de 6 prendas");
  await p.getByRole("button", { name: "Limpiar filtros" }).click();
  assert.equal(await text(p, "[data-filtro-cuenta]"), "6 de 6 prendas");
});

test("all direct product routes distinguish unavailable and available variants", async (t) => {
  const p = await visit(t, hoodie);
  for (const product of PRODUCTS) {
    await p.goto(base + "producto/" + product.id + "/");
    assert.equal(await text(p, "h1"), product.nombre);
    assert.equal(await text(p, ".wm-price"), formatPrice(product.precio));
    const main = p.locator(".photo--detail");
    await main.evaluate((img) => img.decode());
    assert.ok((await main.getAttribute("src")).includes(product.id));
    for (const variant of [product.stock[0], ...product.stock.filter((v) => !v.qty)]) {
      await choose(p, "color", variant.color);
      await choose(p, "talle", variant.size);
      assert.equal(await p.isDisabled("[data-agregar]"), !variant.qty);
      if (!variant.qty) assert.match(await text(p, "[data-disponibilidad]"), /Agotada/);
    }
  }
});

test("zoom restores focus and the size diagram keeps the variant on return", async (t) => {
  const p = await visit(t, hoodie);
  await choose(p, "color", "gris");
  await choose(p, "talle", "M");
  const show = p.getByRole("button", { name: /Ampliar foto/ });
  await show.click();
  await p.getByRole("dialog").waitFor();
  await p.keyboard.press("Escape");
  assert.ok(await show.evaluate((el) => document.activeElement === el));
  await p.locator("#agregar a[href*='guia-de-talles']").click();
  assert.equal(await text(p, 'tr[aria-current="true"] th'), "M");
  await p.getByRole("link", { name: /Volver a Hoodie/ }).click();
  assert.ok(await p.isChecked('[value="M"]'));
  assert.ok(await p.isChecked('[value="gris"]'));
});

test("rapid additions respect the maximum and cart changes restore stock across tabs", async (t) => {
  const p = await visit(t, hoodie);
  await choose(p, "talle", "M");
  for (let i = 0; i < 6; i++) await add(p);
  assert.equal((await cart(p))[0].qty, 6);
  assert.ok(await p.isDisabled("[data-agregar]"));
  assert.match(await text(p, "[data-disponibilidad]"), /máximo/i);
  const tab = await p.context().newPage();
  await tab.goto(base + "carrito/");
  await tab.getByRole("button", { name: /Quitar uno/ }).click();
  await p.waitForFunction(() => document.querySelector("[data-wm-cartcount]").textContent === "5");
  assert.match(await text(p, "[data-disponibilidad]"), /1 en esta variante/);
  await tab.getByText("Vaciar el carrito").click();
  await p.waitForFunction(() => document.querySelector("[data-wm-cartcount]").textContent === "0");
  assert.equal(await cart(p), null);
});

test("untrusted local storage does not set quantities, prices or add inaccessible variants", async (t) => {
  const p = await visit(t, "carrito/");
  const line = { producto: "hoodie-capucha", color: "negro", size: "M", qty: 5, precio: 10 };
  for (const value of ["{", "{}", JSON.stringify([{ ...line, producto: "__proto__" }]), JSON.stringify([{ ...line, size: "XS" }])]) {
    await p.evaluate(([key, value]) => localStorage.setItem(key, value), [CART_KEY, value]);
    await p.reload();
    assert.ok(await p.isVisible("[data-vacia]"));
  }
  await p.evaluate(([key, line]) => localStorage.setItem(key, JSON.stringify([line, line])), [CART_KEY, line]);
  await p.reload();
  assert.equal(await text(p, "[data-subtotal]"), "$ 468.000");
  assert.equal(await text(p, "[data-wm-cartcount]"), "6");
  assert.equal(await p.locator(".wm-line").count(), 1);
});

test("failed writes never emit a success event or change the previous state", async (t) => {
  const p = await visit(t, hoodie);
  const deny = () => p.evaluate(() => {
    window.cartEvents = 0;
    window.addEventListener("trama:cart", () => window.cartEvents++);
    Storage.prototype.setItem = () => { throw new Error("blocked"); };
  });
  await deny();
  await add(p);
  assert.equal(await p.evaluate(() => window.cartEvents), 0);
  assert.equal(await cart(p), null);
  assert.ok(await p.isHidden("[data-cart-toast]"));
  await p.reload();
  await add(p);
  await p.getByText("Ver tu carrito", { exact: true }).click();
  await deny();
  await p.getByRole("button", { name: /Agregar uno de/ }).click();
  assert.equal(await text(p, "[data-bag-status]"), "No pudimos actualizar el carrito.");
  assert.equal(await p.evaluate(() => window.cartEvents), 0);
  assert.equal(await text(p, "[data-subtotal]"), "$ 78.000");
  assert.equal((await cart(p))[0].qty, 1);
});

test("delivery is reversible and a modified cart invalidates payment review", async (t) => {
  const p = await buy(t);
  for (const [id, price] of [["retiro", "$ 78.000"], ["caba", "$ 82.900"], ["interior", "$ 87.900"], ["retiro", "$ 78.000"]]) {
    await choose(p, "entrega", id);
    assert.equal(await total(p), price);
  }
  await p.getByRole("button", { name: "Usar correo de ejemplo" }).click();
  await p.click("[data-continue]");
  const tab = await p.context().newPage();
  await tab.goto(base + "carrito/");
  await tab.getByRole("button", { name: /Agregar uno/ }).click();
  await p.locator("[data-options]").waitFor();
  assert.equal(await total(p), "$ 156.000");
  assert.match(await text(p, "[data-status]"), /cambió/);
  assert.ok(await p.isHidden("[data-confirmation]"));
  for (const [id, amount] of [["caba", "$ 160.900"], ["interior", "$ 165.900"]]) {
    await choose(p, "entrega", id);
    assert.equal(await total(p), amount);
  }
});

test("failed removal is recoverable and confirmation only ever produces one local receipt", async (t) => {
  const p = await buy(t);
  await p.fill("#checkout-email", "compra@example.com");
  await choose(p, "entrega", "caba");
  await p.click("[data-continue]");
  await p.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function () {
      Storage.prototype.removeItem = remove;
      throw new Error("blocked");
    };
  });
  await p.click('[data-confirm="mercadopago"]');
  assert.equal(await text(p, "[data-status]"), "No se pudo vaciar el carrito. No se confirmó el pedido.");
  assert.equal((await cart(p))[0].qty, 1);
  assert.ok(await p.isHidden("[data-confirmation]"));
  await p.dblclick('[data-confirm="mercadopago"]');
  assert.equal(await cart(p), null);
  assert.equal(await p.locator("[data-confirmation]:visible").count(), 1);
  assert.equal(await text(p, "[data-receipt-total]"), "$ 82.900");
  assert.match(await text(p, "[data-reference]"), /^TR-[0-9A-F]{16}$/);
});

test("the built 404 offers local recovery and the storefront has no direct commercial contacts", async (t) => {
  // The integrated preview serves the root site's 404 for missing routes, not TRAMA's static page.
  const p = await visit(t, "404.html");
  assert.equal(p.url(), base + "404.html");
  assert.equal(await text(p, "h1"), "Página no encontrada");
  assert.equal(await p.locator("main a[href*='/carrito/']").count(), 1);
  for (const [name, path, heading] of [
    ["Ver mi carrito", "carrito/", "Lo que elegiste"],
    ["Volver al catálogo", "catalogo/", "Catálogo"],
  ]) {
    const link = p.locator("main").getByRole("link", { name, exact: true });
    assert.equal(await link.getAttribute("href"), new URL(path, base).pathname);
    await link.click();
    assert.equal(p.url(), base + path);
    assert.equal(await text(p, "h1"), heading);
    await p.goBack();
  }
  const missing = await p.request.get(base + "ruta-inexistente/", { maxRedirects: 0 });
  assert.equal(missing.status(), 404);

  for (const path of ["", "contacto/", "legal/", "envios/"]) {
    await p.goto(base + path);
    assert.doesNotMatch(await p.content(), /mailto:|tel:|wa\.me|Fitz Roy|\+54\s?11/);
  }
});

test("the foreground stays clear of the product link across desktop widths", async (t) => {
  const p = await visit(t, "");
  for (const width of [768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    const frame = await p.locator(".foreground").boundingBox();
    const cta = await p.locator("[data-feature] a").boundingBox();
    assert.ok(frame.width > width * 0.14 && frame.x > cta.x + cta.width, "clear frame at " + width);
  }
});

test("native product transitions never spill into cart or checkout navigation", async (t) => {
  const p = await visit(t, "catalogo/", { reducedMotion: "no-preference" });
  await p.locator('[data-producto="hoodie-capucha"] a').click();
  await add(p);
  await p.getByText("Ver tu carrito", { exact: true }).click();
  await p.getByRole("link", { name: "Seguir al checkout", exact: true }).click();
  assert.equal(await total(p), "$ 78.000");
});
