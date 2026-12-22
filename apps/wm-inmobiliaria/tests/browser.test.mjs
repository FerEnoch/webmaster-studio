// Run against the standalone build, or set CLAVE_URL to an existing integrated preview.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { createPreviewServer } from "../../../scripts/preview-site.mjs";
import { propiedades } from "../src/content/inmobiliaria.ts";

let browser, server;
let base = process.env.CLAVE_URL;
const captures = process.env.CLAVE_CAPTURES;
const house = propiedades[0];
const detail = `propiedades/${house.id}/`;
const visit = `?prop=${house.id}#visita`;
const button = (root, name) => root.getByRole("button", { name, exact: true });

before(async () => {
  if (!base) {
    server = createPreviewServer(fileURLToPath(new URL("../dist/", import.meta.url)));
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${server.address().port}/`;
  }
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function session(t, width = 1440, reducedMotion = "reduce") {
  const height = ({ 320: 740, 390: 844, 768: 1024, 1024: 768, 1920: 1080 })[width] ?? 900;
  const page = await browser.newPage({ viewport: { width, height }, locale: "es-AR", reducedMotion, hasTouch: width < 800 });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("response", r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.route("**/*", async route => {
    const req = route.request();
    if (req.method() !== "GET" || new URL(req.url()).origin !== new URL(base).origin || /example\.com|%40/i.test(req.url())) {
      errors.push(`${req.method()} ${req.url()}`);
      return route.abort();
    }
    return route.continue();
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  async function ready() {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('a[href^="tel:"],a[href^="mailto:"],a[href*="wa.me/"],a[href*="whatsapp.com/"],input[type="tel"],input[type="email"]')).toHaveCount(0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, page.url());
  }
  async function go(path = "") {
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200);
    await ready();
  }
  async function shot(name, selector) {
    if (selector) await page.locator(selector).evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" }));
    if (!captures) return;
    await page.waitForFunction(async () => {
      const visible = [...document.images].filter(img => {
        const rect = img.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < innerHeight && rect.width;
      });
      if (!visible.every(img => img.complete && img.naturalWidth > 0)) return false;
      // A downloaded WebP can still show its placeholder until decoded.
      await Promise.all(visible.map(img => img.decode()));
      return visible.every(img => img.isConnected);
    });
    await page.screenshot({ path: `${captures}/${name}-${width}.png`, animations: "disabled" });
  }
  return { page, go, ready, shot };
}

test("cover: keyboard, swipe, favorites and the link follow the active photograph", async t => {
  const { page, go, shot } = await session(t, 390);
  await go();
  const next = button(page, "Propiedad siguiente");
  await next.press("Enter");
  await expect(page.locator(".caption h2")).toContainText(house.title);
  await expect(page.locator(".caption")).toContainText("USD 385.000");
  await expect(page.locator(".plane[data-layer='0'] a")).toHaveAttribute("href", new URL(base + detail).pathname);
  await shot("02-portada-activa");
  await page.locator(".stage .save").click();
  await expect(page.locator(".favorites b")).toHaveText("1");
  await next.press("ArrowLeft");
  await expect(page.locator(".stage .save")).toHaveAttribute("aria-pressed", "false");
  const frame = page.locator(".stage");
  await frame.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 270, clientY: 300 }] });
  await frame.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 65, clientY: 310 }] });
  await expect(page.locator(".stage .save")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".caption")).toContainText("148 m²");
  await page.locator(".home-search select[name=zona]").selectOption("Palermo");
  await page.getByRole("link", { name: "Ver 2 propiedades", exact: true }).click();
  await expect(page.locator(".property")).toHaveCount(2);
  await expect(page.locator(".property .save").first()).toHaveAttribute("aria-pressed", "true");
});

test("the visible edge of each recessed photograph can be clicked and navigated by keyboard", async t => {
  const { page, go } = await session(t);
  await go();
  for (const layer of [1, 2]) {
    const plane = page.locator(`[data-layer="${layer}"]`);
    const label = await plane.locator("button").getAttribute("aria-label");
    const rect = await plane.boundingBox();
    await page.mouse.click(rect.x + rect.width - 15, rect.y + rect.height / 2);
    await expect(page.locator(".caption h2")).toHaveText(label.slice("Mostrar ".length));
  }
  const front = page.locator('[data-layer="0"] a');
  await front.press("ArrowRight");
  await expect(front).toBeFocused();
  await page.locator('[data-layer="1"] button').press("Enter");
  await expect(front).toBeFocused();
});

test("filters, sorting, list, detail, viewer and results restore the same context", async t => {
  const { page, go, ready, shot } = await session(t);
  await go("propiedades/");
  const cards = page.locator("#buscador .property");
  await expect(cards).toHaveCount(6);
  for (const [field, label, total] of [["zona", "Palermo", 2], ["tipo", "Casa", 1], ["precio", "USD 250k - 400k", 1], ["ambientes", "4 o más", 1]]) {
    await page.locator(`select[name=${field}]`).selectOption({ label });
    await expect(cards).toHaveCount(total);
    await expect(button(page, `Quitar filtro: ${label}`)).toBeVisible();
    if (total === 2) await shot("04-palermo");
  }
  await expect(cards).toHaveAttribute("data-property", house.id);
  await shot("05-cuatro-filtros");
  await page.locator(".order select").selectOption("metro");
  await button(page, "Lista").click();
  const url = page.url();
  await page.reload();
  await ready();
  await expect(cards).toHaveCount(1);
  await expect(page.locator(".order select")).toHaveValue("metro");
  await expect(button(page, "Lista")).toHaveAttribute("aria-pressed", "true");
  await cards.locator(".detail-link").click();
  await expect(page.locator("h1")).toHaveText(house.title);
  await ready();
  await shot("09-ficha");
  const enlarge = button(page, "Ampliar fotografía");
  await enlarge.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator("img")).toHaveAttribute("src", /tejas-/);
  await dialog.locator("img").evaluate(img => img.decode());
  await expect(dialog.locator("img")).toBeVisible();
  await shot("10-visor");
  await page.keyboard.press("Escape");
  await expect(enlarge).toBeFocused();
  await expect(page.locator("#observaciones li")).toHaveCount(3);
  await expect(page.locator(".economy")).toContainText("USD 2.601");
  await shot("11-informe", "#observaciones");
  await shot("12-relacionadas", ".related");
  await page.goBack();
  await expect(page).toHaveURL(url);
  await expect(cards).toHaveCount(1);
  await expect(cards.locator("h3 a")).toBeFocused();
  await cards.locator("h3 a").press("Enter");
  await expect(page.locator(".back-link")).toHaveAttribute("href", /orden=metro&vista=lista#prop-casa-palermo-hernando$/);
  await page.locator(".back-link").click();
  await expect(cards).toHaveCount(1);
  await expect(cards.locator("h3 a")).toBeFocused();
  await button(page, "Quitar filtro: Casa").click();
  await page.locator("select[name=tipo]").selectOption("Local");
  await expect(cards).toHaveCount(0);
  await shot("06-sin-resultados");
  await button(page, "Restablecer búsqueda").click();
  await expect(cards).toHaveCount(6);
  await shot("07-lista");
});

test("map counts include other districts, retain filters and synchronize with cards", async t => {
  const { page, go, shot } = await session(t);
  await go("propiedades/?vista=mapa&tipo=Casa");
  await expect(page.locator(".district")).toHaveCount(5);
  await page.locator(".district").filter({ hasText: "Palermo" }).click();
  await expect(page.locator(".property")).toHaveCount(1);
  await expect(page.locator("select[name=zona]")).toHaveValue("Palermo");
  await expect(page.locator(".area-copy")).toContainText("USD 385.000");
  await shot("08-mapa-activo", ".toolbar");
  await button(page, "Villa Crespo 1").press("Enter");
  await expect(page.locator(".property")).toHaveAttribute("data-property", propiedades[2].id);
  await button(page, "Todos los barrios").click();
  await expect(page.locator(".property")).toHaveCount(3);
  await button(page, "Galería").click();
  await button(page, "Ver Villa Urquiza en el mapa").click();
  await expect(page.locator('.district[data-active="true"]')).toContainText("Villa Urquiza");
  await expect(page.locator(".property")).toHaveCount(1);
  await go("zonas/");
  await button(page, "Palermo 2").press("Space");
  await expect(page.locator(".guide section")).toHaveCount(1);
  await shot("20-barrios");
  await page.locator(".zone-links .btn").click();
  await expect(page.locator(".property")).toHaveCount(2);
});

test("favorites, undo and storage recovery; compare two or three, remove and filter differences", async t => {
  const { page, go, ready, shot } = await session(t);
  await go("propiedades/?favoritos=1");
  await expect(page.locator(".empty")).toContainText("Todavía no hay favoritos");
  await shot("13-favoritos-vacios");
  await page.evaluate(() => {
    localStorage.setItem("clave.favoritos.v1", "{");
    sessionStorage.setItem("clave.comparar.v1", '[null,"ausente"]');
  });
  await go("propiedades/");
  const cards = page.locator(".property");
  for (const i of [0, 1]) await cards.nth(i).locator(".save").click();
  await page.locator(".favorites").click();
  await expect(cards).toHaveCount(2);
  await cards.first().locator(".save").click();
  await expect(cards).toHaveCount(1);
  await button(page, "Deshacer").click();
  await expect(cards).toHaveCount(2);
  await page.reload();
  await ready();
  await expect(cards).toHaveCount(2);
  await shot("14-favoritos");
  await button(page, "Ver todo el catálogo").click();
  for (const i of [0, 1]) await cards.nth(i).locator(".compare").click();
  await shot("15-bandeja");
  const compare = page.locator(".tray .btn");
  await compare.click();
  await expect(page.locator("dialog thead th")).toHaveCount(3);
  await shot("16-comparacion-dos");
  await page.keyboard.press("Escape");
  await expect(compare).toBeFocused();
  await cards.nth(2).locator(".compare").click();
  await cards.nth(3).locator(".compare").click();
  await expect(page.locator(".feedback")).toContainText("hasta tres");
  await expect(page.locator(".tray img")).toHaveCount(3);
  await page.reload();
  await ready();
  await compare.click();
  await expect(page.locator("dialog thead th")).toHaveCount(4);
  await expect(page.locator("dialog .notes li")).toHaveCount(9);
  await expect(page.locator("dialog .diagram rect")).toHaveCount(3);
  await shot("17-comparacion-tres");
  await page.getByRole("checkbox", { name: "Solo diferencias" }).check();
  await expect(page.getByRole("rowheader", { name: "Dormitorios" })).toHaveCount(0);
  await shot("18-diferencias");
  await shot("19-superficies", ".diagram");
  await page.locator("dialog thead button").first().click();
  await expect(page.locator("dialog .diagram rect")).toHaveCount(2);
  await page.locator("dialog thead button").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator(".tray > div button").click();
  await expect(page.locator(".tray")).toHaveCount(0);
});

test("blocked storage keeps selection in memory during client navigation", async t => {
  const { page, go } = await session(t);
  await page.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, key, { get() { throw new DOMException("Blocked", "SecurityError"); } });
    }
  });
  await go("propiedades/?zona=Palermo");
  await page.locator(".property .save").first().click();
  await page.locator(".property .compare").first().click();
  await page.locator(".detail-link").first().click();
  await expect(page.locator(".detail-actions .save")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".detail-actions .compare")).toHaveAttribute("aria-pressed", "true");
});

test("visit: invalid property, validation, going back, demonstration pass, no submission or persistent data", async t => {
  const { page, go, shot } = await session(t);
  const agenda = page.locator("#visita");
  await go("?prop=no-existe#visita");
  await expect(agenda.getByRole("alert")).toBeVisible();
  await expect(agenda.locator("input:checked")).toHaveCount(0);
  await button(agenda, "Ver horarios").click();
  await expect(agenda.getByRole("alert")).toContainText("Selecciona una propiedad");
  await go(detail);
  await page.locator(".opening-info .btn").click();
  await expect(page).toHaveURL(base + visit);
  await expect(agenda.locator("input:checked")).toHaveValue(house.id);
  await expect(agenda.locator(".notes li")).toHaveCount(3);
  await shot("21-propiedad", "#visita");
  await button(agenda, "Ver horarios").click();
  await button(agenda, "Continuar").click();
  await expect(agenda.getByRole("alert")).toContainText("día");
  const time = agenda.getByRole("group", { name: "Martes 21" }).getByRole("button", { name: /12:30.*Quedan 2/ });
  await time.click();
  await shot("22-horarios", "#visita");
  await button(agenda, "Continuar").click();
  await button(agenda, "Volver").click();
  await expect(time).toHaveAttribute("aria-pressed", "true");
  await button(agenda, "Continuar").click();
  await button(agenda, "Confirmar visita").click();
  await expect(agenda.getByRole("alert")).toContainText("perfil");
  await agenda.getByRole("radio", { name: /visita@example\.com/ }).check();
  await shot("23-perfil", "#visita");
  await button(agenda, "Confirmar visita").click();
  const pass = agenda.locator(".pass");
  for (const text of ["AGENDADA", "Confirmado (demo)", "Demo: no se envían datos.", house.title, "Martes 21", "12:30", /CLA-\d{5}/]) {
    await expect(pass).toContainText(text);
  }
  await shot("24-pase", "#visita");
  await expect(page).toHaveURL(base + visit);
  assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []]);
  await button(agenda, "Descartar pase").click();
  await expect(agenda.locator("input:checked")).toHaveCount(0);
  await expect(page).toHaveURL(base + "#visita");
});

test("financing, FAQ, simulated inquiry, team and legal", async t => {
  const { page, go, shot } = await session(t);
  await go("#financiacion");
  const input = page.locator(".budget input");
  await input.fill("-20");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await input.fill("192500");
  await expect(page.locator("output")).toContainText("50% cubierto");
  await shot("25-financiacion", "#financiacion");
  await page.locator("summary").first().press("Enter");
  await expect(page.locator("details[open]")).toHaveCount(1);
  await shot("26-faq", "#faq");
  await page.locator(".wa-demo").click();
  await expect(page).toHaveURL(base + "contacto/#whatsapp");
  await button(page, "Simular consulta").click();
  await expect(page.locator(".chat")).toContainText("USD 385.000");
  await shot("27-contacto");
  await shot("28-equipo", "#equipo");
  await go("legal/#privacidad");
  await shot("29-legal", "#privacidad");
  assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]), [[], []]);
});

test("mobile menu, keyboard dismissal, filters, comparison overflow and focus", async t => {
  const { page, go, shot } = await session(t, 390);
  await go();
  const menu = page.locator(".menu-toggle");
  await menu.press("Enter");
  await expect(page.locator("#menu a").first()).toBeFocused();
  await shot("30-menu");
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await go("propiedades/");
  const filters = page.locator(".mobile-filters");
  await filters.tap();
  const panel = page.getByRole("dialog");
  await panel.locator("select[name=zona]").selectOption("Palermo");
  await shot("31-filtros");
  await button(panel, "Ver 2 propiedades").tap();
  await expect(filters).toBeFocused();
  await expect(page.locator(".property")).toHaveCount(2);
  for (const i of [0, 1]) await page.locator(".property .compare").nth(i).tap();
  await page.locator(".tray .btn").tap();
  await button(panel, "Columnas siguientes").tap();
  assert.ok(await panel.locator(".comparison-scroll").evaluate(el => el.scrollLeft > 0));
  await shot("32-comparador-movil");
  await page.keyboard.press("Escape");
  await expect(page.locator(".tray .btn")).toBeFocused();
  await page.locator(".tray .btn").tap();
  await panel.getByRole("link", { name: "Agendar visita" }).first().tap();
  const agenda = page.locator("#visita");
  await expect(agenda.locator(".tray")).toHaveCSS("position", "static");
  await expect(page).toHaveURL(base + visit);
  await expect(agenda.locator("select")).toHaveValue(house.id);
  await agenda.locator("select").selectOption(propiedades[1].id);
  await expect(agenda.locator(".recap h3")).toHaveText(propiedades[1].title);
  await agenda.locator("select").selectOption(house.id);
  await button(agenda, "Ver horarios").tap();
  await agenda.getByRole("button", { name: /12:30/ }).tap();
  await shot("22-horarios", "#visita");
  await button(agenda, "Continuar").tap();
  await agenda.getByRole("radio", { name: /visita@example\.com/ }).tap();
  await shot("23-perfil", "#visita");
  await button(agenda, "Confirmar visita").tap();
  await expect(agenda.locator(".pass")).toContainText("AGENDADA");
  await shot("24-pase", "#visita");
});

test("the finder never removes the property ID from a card's direct visit link", async t => {
  const { page, go } = await session(t);
  await go("propiedades/?zona=Palermo");
  await page.getByRole("link", { name: `Agendar visita: ${house.title}` }).click();
  await expect(page.locator("#visita input:checked")).toHaveValue(house.id);
  await expect(page).toHaveURL(base + visit);
  await page.goBack();
  await expect(page.locator("#buscador .property")).toHaveCount(2);
  await expect(page).toHaveURL(base + "propiedades/?zona=Palermo");
});

test("rapid filters and client navigations leave no departing images, stale transforms or duplicate handlers", async t => {
  const { page, go } = await session(t, 1024, "no-preference");
  await go("propiedades/?zona=Mal&tipo=Casa&tipo=Local&precio=no&vista=x");
  await expect(page).toHaveURL(base + "propiedades/");
  for (let i = 0; i < 3; i++) {
    for (const name of ["Palermo", "Núñez", "Recoleta", ""]) {
      await page.locator("select[name=zona]").selectOption(name);
    }
    await expect(page.locator(".departing")).toHaveCount(0);
    await expect(page.locator(".property")).toHaveCount(6);
    await page.locator(".detail-link").first().click();
    await expect(page.locator(".main-photo")).toBeVisible();
    await page.locator(".back-link").click();
    await expect(page.locator(".property h3 a").first()).toBeFocused();
  }
  assert.equal(await page.locator(".property").evaluateAll(els => els.filter(el => el.style.transform).length), 0);
});

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test(`${width}px: all routes fit; reduced motion retains usable controls`, async t => {
    const { page, go, shot } = await session(t, width);
    await go();
    await shot("01-portada");
    await button(page, "Propiedad siguiente").click();
    assert.equal(await page.locator(".windows").evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    await shot("33-destacadas", "#propiedades");
    await shot("34-mapa", "#barrios");
    await go("propiedades/");
    await shot("03-catalogo");
    await button(page, "Lista").click();
    await shot("07-lista");
    await button(page, "Mapa").click();
    await shot("35-mapa-catalogo", ".toolbar");
    for (const p of propiedades) {
      await go(`propiedades/${p.id}/`);
      await expect(page.locator("h1")).toHaveText(p.title);
      await expect(page.locator(".observations li")).toHaveCount(3);
      await expect(page.locator(".gallery .arrows")).toHaveCount(p.fotos.length > 1 ? 1 : 0);
      if (p === house) await shot("09-ficha");
    }
    for (const path of ["zonas/", "contacto/", "legal/", visit]) await go(path);
    await shot("21-propiedad", "#visita");
  });
}
