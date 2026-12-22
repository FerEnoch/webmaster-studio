// Run against an integrated build or dev server. Screenshots are opt-in and live outside the app.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { mkdir } from "node:fs/promises";
import { ars, detailPath, km, nameOf, nuevos, stock, usados } from "../src/content/inventory.ts";

const base = process.env.AUTOPISTA_URL ?? "http://localhost:3021/demos/concesionario/";
const output = process.env.AUTOPISTA_SHOTS;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const errors = [];
const golf = usados[1];
const locationOf = (car) => detailPath(car).slice(1) + "/";
const desktop = { width: 1440, height: 960 },
  mobile = { width: 390, height: 844 };
function disableWebGL() {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    return type === "webgl2" ? null : get.call(this, type, ...args);
  };
}
async function newPage(options = {}) {
  const page = await browser.newPage({ viewport: desktop, reducedMotion: "reduce", ...options });
  if (process.env.AUTOPISTA_NO_WEBGL) await page.addInitScript(disableWebGL);
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("ERR_FAILED")) errors.push(m.text().slice(0, 320));
  });
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith("http") && (u.origin !== new URL(base).origin || r.method() !== "GET"))
      errors.push(r.url());
  });
  return page;
}
const button = (p, name) => p.getByRole("button", { name, exact: true });
const combo = (p, name) => p.getByRole("combobox", { name, exact: true });
const loaded = async (p, component) =>
  p.locator(`astro-island[component-url*="${component}"]:not([ssr])`).first().waitFor({ state: "attached" });
async function visit(p, route = "") {
  const res = await p.goto(new URL(route, base).href);
  assert.equal(res.status(), 200, route);
  await loaded(p, "Selection");
  await p.evaluate(() => document.fonts.ready);
  const bad = await p
    .locator('a:is([href^="tel:"],[href^="mailto:"],[href^="http"]),input[type="tel"],input[type="email"]')
    .count();
  assert.equal(bad, 0);
}
const viewportOK = async (p) => {
  const [width, scrollWidth] = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
  assert.ok(scrollWidth <= width, `${p.url()} ${scrollWidth} > ${width}`);
};
const frame = async (p) =>
  p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
async function shot(p, name, target) {
  await frame(p);
  await viewportOK(p);
  if (!output) return;
  await p.evaluate(() =>
    Promise.all([...document.images].filter((i) => i.complete).map((i) => i.decode().catch(() => {}))),
  );
  const view = target ? p.locator(target) : p;
  await view.screenshot({ path: join(output, name + ".png"), animations: "disabled" });
}
async function showcase() {
  const p = await newPage();
  await visit(p);
  await loaded(p, "Cover");
  await shot(p, "01-portada");
  assert.equal(
    await p.evaluate(
      () => performance.getEntriesByType("resource").filter((r) => /\/studio[.-]/.test(r.name)).length,
    ),
    0,
  );
  await button(p, "Vehículo siguiente").click();
  await p.locator(".arriving img").evaluate((i) => i.decode());
  await expect(p.locator("h1")).toHaveText("Tesla Model 3");
  await expect(p.locator(".cover a")).toHaveAttribute("href", new URL(locationOf(nuevos[0]), base).pathname);
  await shot(p, "09-cambio");
  await p.keyboard.press("ArrowRight");
  await expect(p.locator("h1")).toHaveText("Volkswagen Golf");
  await expect(p.locator(".hero-price")).toContainText(ars(golf.precio));
  await button(p, "Mostrar BMW M4").click();
  await expect(p.locator("h1")).toHaveText("BMW M4");
  await p.setViewportSize(mobile);
  await shot(p, "02-portada-movil");
  await p.setViewportSize(desktop);
  const canvas = p.locator("canvas");
  await p.locator("#showroom").scrollIntoViewIfNeeded();
  // Wait for the first WebGL initialization, including shader compilation on software renderers.
  await expect(button(p, "Amarillo competición")).toBeVisible({ timeout: 15000 });
  await expect(button(p, "Frontal")).toBeVisible();
  await expect(canvas).toHaveCount(1);
  await p.waitForFunction(() => document.querySelector("canvas").width > 300);
  const data = await canvas.evaluate((c) => {
    const gl = c.getContext("webgl2");
    return {
      width: c.width,
      height: c.height,
      renderer: gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL),
    };
  });
  console.log("WebGL", data);
  await shot(p, "03-showroom", "#showroom");
  for (const [label, id] of [
    ["Frontal", "04-frontal"],
    ["Lateral", "05-lateral"],
    ["Trasera", "extra-trasera"],
    ["Tres cuartos", "06-tres-cuartos"],
  ]) {
    await button(p, label).click();
    await expect(button(p, label)).toHaveAttribute("aria-pressed", "true");
    await shot(p, id, ".stage");
  }
  const start = await canvas.screenshot();
  await button(p, "Azul profundo").click();
  await shot(p, "07-pintura", "#showroom");
  assert.ok(!start.equals(await canvas.screenshot()));
  await button(p, "Detalle: Llantas").click();
  await expect(p.locator(".studio-info p")).toContainText("radios");
  await shot(p, "08-detalle", "#showroom");
  await button(p, "Restablecer cámara").click();
  const before = await canvas.screenshot();
  await canvas.press("ArrowRight");
  await canvas.press("+");
  await frame(p);
  assert.ok(!before.equals(await canvas.screenshot()));
  await canvas.press("Home");
  await expect(button(p, "Tres cuartos")).toHaveAttribute("aria-pressed", "true");
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  await p.mouse.move(box.x + 82, box.y + 120);
  await p.mouse.down();
  await p.mouse.move(box.x + 250, box.y + 149, { steps: 5 });
  await p.mouse.up();
  await expect(button(p, "Tres cuartos")).toHaveAttribute("aria-pressed", "false");
  await button(p, "Acercar").click();
  await button(p, "Alejar").click();
  await button(p, "Restablecer cámara").click();
  await p.setViewportSize(mobile);
  await p.waitForFunction(() => document.querySelector("canvas").width < 640);
  await shot(p, "extra-showroom-movil", "#showroom");
  await p.setViewportSize(desktop);
  await canvas.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => document.querySelector("canvas").width > 900);
  await canvas.evaluate((c) => {
    window.loss = c.getContext("webgl2").getExtension("WEBGL_lose_context");
    window.loss.loseContext();
  });
  await expect(button(p, "Reintentar vista 3D")).toBeVisible();
  await p.evaluate(() => window.loss.restoreContext());
  await expect(button(p, "Azul profundo")).toBeVisible();
  await expect(button(p, "Azul profundo")).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveCount(1);
  const original = await p.evaluateHandle(() => document);
  for (let i = 0; i < 3; i++) {
    await p.locator(".top nav a").first().click();
    await loaded(p, "StockFilters");
    await expect(canvas).toHaveCount(0);
    await p.locator(".top nav a[href*='#showroom']").click();
    await expect(button(p, "Azul profundo")).toBeVisible();
    await expect(canvas).toHaveCount(1);
    assert.ok(await p.evaluate((first) => first === document, original));
  }
  await original.dispose();
  await p.close();
}

async function catalog() {
  const p = await newPage();
  await visit(p, "usados/");
  await loaded(p, "StockFilters");
  const cards = p.locator(".unit"),
    search = p.getByRole("searchbox");
  await expect(cards).toHaveCount(4);
  await shot(p, "10-usados");
  await combo(p, "Ordenar por").selectOption("km-asc");
  await expect(cards.first()).toContainText("Golf");
  await combo(p, "Ordenar por").selectOption("precio-desc");
  await expect(cards.first()).toContainText("Expedition");
  for (const q of ["volkswágen", " GOLF ", "trendline"]) {
    await search.fill(q);
    await expect(cards).toHaveCount(1);
  }
  await p.getByRole("slider").first().press("Home");
  await expect(cards).toHaveCount(0);
  await button(p, "Restablecer filtros").click();
  await expect(cards).toHaveCount(4);
  await p.getByRole("slider").nth(1).press("Home");
  await expect(p.getByText("Sin coincidencias")).toBeVisible();
  await button(p, "Ver todas las unidades").click();
  await combo(p, "Marca").selectOption("Volkswagen");
  await combo(p, "Modelo").selectOption("Golf");
  await expect(p.getByText("1 unidad coincide")).toBeVisible();
  await shot(p, "12-filtro");
  await p.getByRole("link", { name: "Ver la ficha", exact: true }).click();
  await loaded(p, "Viewer");
  await expect(p.locator("h1")).toHaveText("Golf 2021");
  await p.goBack();
  await loaded(p, "StockFilters");
  await expect(combo(p, "Modelo")).toHaveValue("Golf");
  await expect(cards).toHaveCount(1);
  await visit(p, "nuevos/");
  await expect(cards).toHaveCount(3);
  await shot(p, "11-nuevos");
  for (const a of stock) {
    await visit(p, locationOf(a));
    await loaded(p, "Viewer");
    await expect(p.locator("h1")).toHaveText(`${a.modelo} ${a.anio}`);
    await expect(p.locator(".variant")).toHaveText(a.version);
    await expect(p.locator(".offer")).toContainText(ars(a.precio));
    await expect(p.locator(".offer")).toContainText(ars(a.cuota));
    await expect(p.locator(".open-image img")).toHaveAttribute(
      "src",
      new URL(`garage/${a.foto}.webp`, base).pathname,
    );
    await p.locator(".open-image img").evaluate((i) => i.decode());
    for (const item of a.ficha) await expect(p.locator(".facts")).toContainText(item.value);
    for (const item of a.historial) await expect(p.locator(".history")).toContainText(item);
    if (a.estado === "Usado") await expect(p.locator(".overview")).toContainText(km(a.km));
    if (a.combustible === "Eléctrico") await expect(p.locator(".technical")).not.toContainText("Caja");
    await expect(p.locator(".booking-summary")).toContainText(nameOf(a));
    if (a === golf) {
      await shot(p, "13-golf");
      await button(p, "Ampliar fotografía").click();
      await button(p, "Frente").click();
      await shot(p, "16-visor");
      await p.keyboard.press("Escape");
      await expect(button(p, "Ampliar fotografía")).toBeFocused();
      await shot(p, "17-instrumentos", ".technical");
      await shot(p, "18-historial", ".background");
    }
    if (a === nuevos[1]) await shot(p, "14-tesla");
    if (a === nuevos[2]) await shot(p, "15-m4");
    await p.locator(".sheet-links a").last().click();
    await loaded(p, "CuotaCalculator");
    await expect(combo(p, "Vehículo")).toHaveValue(a.id);
    if (a.estado === "Nuevo") {
      await expect(p.locator(".totals")).toContainText("sin configurar");
      await expect(combo(p, "Plazo")).toHaveCount(0);
    }
  }
  await p.close();
}

async function selection() {
  const p = await newPage();
  await visit(p, "usados/");
  await p.evaluate(() => {
    localStorage.setItem("autopista:saved:v1", "{");
    localStorage.setItem("autopista:compare:v1", '["bad",null,4]');
  });
  await p.reload();
  await loaded(p, "StockFilters");
  await expect(button(p, "Favoritos: 0")).toBeVisible();
  await expect(p.locator(".tray")).toHaveCount(0);
  await button(p, "Guardar Volkswagen Golf").click();
  await button(p, "Guardar Ford Expedition").click();
  await expect(button(p, "Favoritos: 2")).toBeVisible();
  await p.reload();
  await loaded(p, "StockFilters");
  await button(p, "Favoritos: 2").click();
  await shot(p, "19-favoritos");
  await button(p.locator("dialog"), "Comparar Volkswagen Golf").click();
  await p.keyboard.press("Escape");
  await button(p, "Comparar Ford Expedition").click();
  await expect(p.locator(".tray-items button")).toHaveCount(2);
  await p.locator(".tray .primary").click();
  const matrix = p.locator(".matrix");
  await expect(matrix).toContainText("Menor kilometraje");
  await combo(p, "Añadir vehículo").selectOption(nuevos[0].id);
  await expect(matrix).toContainText("Sin datos");
  await expect(matrix).toContainText("No corresponde");
  const gearbox = matrix.getByRole("row", { name: /^Caja / });
  await expect(gearbox.getByRole("cell").last()).toHaveText("No corresponde");
  await expect(matrix.locator("thead img")).toHaveCount(3);
  await p.getByLabel("Solo diferencias").check();
  await shot(p, "20-comparacion");
  await p.setViewportSize(mobile);
  await shot(p, "extra-comparacion-movil");
  await p.setViewportSize(desktop);
  await p.keyboard.press("Escape");
  await button(p, "Comparar Fiat 500").click();
  await expect(p.locator(".tray")).toContainText("límite");
  await expect(p.locator(".tray-items button")).toHaveCount(3);
  await p.locator(".tray .primary").click();
  await button(matrix, "Quitar Ford Expedition").click();
  await combo(p, "Añadir vehículo").selectOption(nuevos[1].id);
  await expect(matrix.getByText("545 km")).toHaveCount(2);
  await button(matrix, "Quitar Volkswagen Golf").click();
  await expect(matrix.getByText("Caja", { exact: true })).toHaveCount(0);
  await button(matrix, "Guardar Tesla Model Y").click();
  await p.keyboard.press("Escape");
  await button(p, "Favoritos: 3").click();
  await button(p.locator("dialog"), "Quitar de favoritos Tesla Model Y").click();
  await expect(p.locator(".saved-list article")).toHaveCount(2);
  await p.close();
  const blocked = await newPage();
  await blocked.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await visit(blocked, "usados/");
  await loaded(blocked, "StockFilters");
  await button(blocked, "Guardar Volkswagen Golf").click();
  await blocked.locator(".top nav a[href*='nuevos']").click();
  await expect(blocked.locator("h1")).toHaveText("Modelos 0 km");
  await button(blocked, "Favoritos: 1").click();
  await expect(blocked.locator("dialog")).toContainText("bloqueado");
  await blocked.close();
}

async function finance() {
  const p = await newPage();
  await visit(p, "financiacion/?auto=desconocido");
  await expect(p.getByRole("alert")).toContainText("no es válida");
  await visit(p, `financiacion/?auto=${golf.id}&precio=2`);
  await loaded(p, "CuotaCalculator");
  await expect(p.locator(".finance-vehicle")).toContainText("$ 12.900.000");
  const term = combo(p, "Plazo"),
    amount = p.locator(".amount"),
    trade = p.locator("#entrega input");
  await expect(term).toHaveValue("36");
  await expect(amount).toHaveText("$ 445.036");
  await shot(p, "21-financiacion", ".sim-grid");
  await term.selectOption("12");
  await expect(amount).toHaveText("$ 934.460");
  await shot(p, "22-plazo", ".sim-grid");
  await p.locator(".scenarios summary").click();
  await combo(p, "Segundo plazo").selectOption("36");
  await expect(p.locator(".scenarios")).toContainText("$ 445.036");
  await shot(p, "23-escenarios", ".scenarios");
  await p.locator(".schedule summary").click();
  await p.getByRole("slider", { name: "Consultar cuota" }).press("End");
  await expect(p.locator(".balance b")).toHaveText("$ 0");
  await shot(p, "extra-amortizacion", ".schedule");
  await p.getByRole("slider", { name: "Anticipo" }).press("Home");
  await expect(amount).toHaveCount(0);
  await button(p, "Ajustar al 30%").click();
  for (const bad of ["", "-100", "1e99", "9999999999999999", "100000000000000000"]) {
    await trade.fill(bad);
    await expect(trade).toHaveAttribute("aria-invalid", "true");
    await expect(amount).toHaveCount(0);
  }
  await trade.fill("12899999");
  await expect(p.locator(".totals")).toContainText("Saldo de $ 1");
  await expect(p.locator(".capital")).toContainText("Capital restante · <0,01%");
  await expect(amount).toHaveCount(0);
  for (const value of ["12900000", "19000000"]) {
    await trade.fill(value);
    await expect(p.locator(".totals")).toContainText("Precio cubierto");
    await expect(amount).toHaveCount(0);
  }
  await trade.fill("2000000");
  await expect(p.locator(".totals")).toContainText("$ 1.870.000");
  await expect(amount).toHaveText("$ 934.460");
  await shot(p, "24-entrega", ".sim-grid");
  await trade.fill("5000000");
  await expect(p.locator(".totals")).toContainText("$ 7.900.000");
  assert.ok(!p.url().includes("5000000"));
  await button(p, "Quitar entrega").click();
  await button(p, "Plan directo").click();
  await expect(term).toHaveValue("6");
  await expect(amount).toHaveText("$ 1.720.000");
  await expect(p.locator(".totals")).not.toContainText("42%");
  await shot(p, "extra-directo", ".sim-grid");
  await button(p, "Crédito prendario").click();
  await trade.fill("1234567");
  await combo(p, "Vehículo").selectOption(usados[2].id);
  await expect(trade).toHaveValue("0");
  assert.equal(new URL(p.url()).search, `?auto=${usados[2].id}`);
  assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length), 0);
  assert.equal((await p.context().cookies()).length, 0);
  await expect(p.locator("main")).not.toContainText(/NaN|Infinity/);
  await combo(p, "Vehículo").selectOption(golf.id);
  await p.setViewportSize(mobile);
  await shot(p, "28-financiacion-movil", ".finance");
  await p.close();
}

async function conversion() {
  const p = await newPage();
  await visit(p, `contacto/?auto=inventado`);
  await loaded(p, "TestDriveBooking");
  await button(p, "Continuar").click();
  await expect(p.locator(".book-flow")).toContainText("Selecciona una unidad");
  await visit(p, `contacto/?auto=${nuevos[2].id}#consulta`);
  await loaded(p, "Inquiry");
  await expect(combo(p, "Vehículo de la consulta")).toHaveValue(nuevos[2].id);
  await button(p, "¿Qué opciones de pago hay?").click();
  await expect(p.locator(".response")).toContainText("no especifica");
  await shot(p, "extra-consulta", "#consulta");
  await visit(p, locationOf(golf));
  await loaded(p, "TestDriveBooking");
  await p.locator(".sheet-links a").first().click();
  await expect(p.locator(".book-flow")).toContainText("Perfil de demostración");
  await button(p, "Continuar").click();
  await button(p, "Confirmar simulación").click();
  await expect(p.getByRole("alert")).toContainText("horario");
  await button(p, "Volver").click();
  await button(p, "Continuar").click();
  await button(p, "Miércoles 22").click();
  await button(p, "09:30").click();
  await shot(p, "25-agenda", "#testdrive");
  await button(p, "Confirmar simulación").click();
  await expect(p.locator(".pass")).toContainText(/AU-\d{5}/);
  await expect(p.locator(".pass")).toContainText("09:30 – 10:15");
  await expect(p.locator(".pass")).toContainText("Volkswagen Golf");
  await expect(p.locator(".pass")).toContainText("Sin validez");
  await shot(p, "26-pase", "#testdrive");
  await p.setViewportSize(mobile);
  await shot(p, "extra-pase-movil", ".pass");
  await button(p, "Modificar turno").click();
  await button(p, "Sábado 24").click();
  await expect(p.locator(".booking-summary")).toContainText("Horario pendiente");
  await button(p, "11:00").click();
  await button(p, "Confirmar simulación").click();
  await button(p, "Descartar pase").click();
  await expect(p.locator(".pass")).toHaveCount(0);
  assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await p.close();
}

async function fallback() {
  for (const failLoad of [false, true]) {
    const p = await newPage();
    if (failLoad) await p.route(/\/studio[.-].*\.(?:js|ts)(?:\?|$)|\/studio\.ts(?:\?|$)/, (r) => r.abort());
    else await p.addInitScript(disableWebGL);
    await visit(p, "#showroom");
    await expect(button(p, "Reintentar vista 3D")).toBeVisible();
    await p.locator(".illustration").evaluate((i) => i.decode());
    if (!failLoad) await shot(p, "27-sin-webgl", "#showroom");
    await button(p, "Lateral").click();
    await expect(p.locator(".illustration")).toHaveAttribute("src", /concepto-lateral\.webp$/);
    await p.locator(".illustration").evaluate((i) => i.decode());
    await p.locator(".studio-info button").first().click();
    await expect(p.locator(".studio-info p")).toContainText("luz");
    await p.locator(".top nav a").first().click();
    await loaded(p, "StockFilters");
    await combo(p, "Marca").selectOption("Volkswagen");
    await expect(p.locator(".unit")).toHaveCount(1);
    await p.close();
  }
}

async function keyboard() {
  const p = await newPage({ viewport: mobile });
  await visit(p);
  await p.keyboard.press("Tab");
  await expect(p.locator(".skip")).toBeFocused();
  await button(p, "Abrir menu").focus();
  await p.keyboard.press("Enter");
  await p.keyboard.press("Tab");
  await expect(p.locator("#mobile-nav a").first()).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(button(p, "Abrir menu")).toBeFocused();
  await button(p, "Favoritos: 0").focus();
  await p.keyboard.press("Space");
  await expect(button(p, "Cerrar")).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(button(p, "Favoritos: 0")).toBeFocused();
  await visit(p, "usados/");
  await loaded(p, "StockFilters");
  await p.getByRole("searchbox").focus();
  await p.keyboard.type("Golf");
  await expect(p.locator(".unit")).toHaveCount(1);
  const entry = p.getByRole("link", { name: "Ver la ficha", exact: true });
  await entry.focus();
  assert.ok(await entry.evaluate((a) => getComputedStyle(a).outlineStyle !== "none"));
  await p.keyboard.press("Enter");
  await loaded(p, "Viewer");
  await button(p, "Ampliar fotografía").focus();
  await p.keyboard.press("Enter");
  await expect(button(p, "Cerrar")).toBeFocused();
  await p.keyboard.press("+");
  await expect(p.locator(".loupe output")).toHaveText("150%");
  await p.keyboard.press("ArrowRight");
  await expect(p.locator(".lens-window img")).toHaveAttribute("style", /62%/);
  await p.keyboard.press("Escape");
  await expect(button(p, "Ampliar fotografía")).toBeFocused();
  await loaded(p, "TestDriveBooking");
  await button(p, "Continuar").focus();
  await p.keyboard.press("Enter");
  await expect(p.locator(".book-flow")).toBeFocused();
  await button(p, "12:30").focus();
  await p.keyboard.press("Space");
  await button(p, "Confirmar simulación").focus();
  await p.keyboard.press("Enter");
  await expect(p.locator(".pass")).toContainText("12:30 – 13:15");
  await p.close();
}

async function touch() {
  const p = await newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    viewport: mobile,
    reducedMotion: "no-preference",
  });
  const session = await p.context().newCDPSession(p);
  async function swipe(x, y, dx, dy) {
    const send = (type, touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) await send("touchMove", [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }]);
    await send("touchEnd", []);
  }
  await visit(p);
  await loaded(p, "Cover");
  await swipe(270, 380, -170, 0);
  await expect(p.locator("h1")).toHaveText("Tesla Model 3");
  for (const label of ["Mostrar BMW M4", "Mostrar Ford Expedition", "Mostrar Volkswagen Golf"]) {
    await button(p, label).tap();
  }
  await expect(p.locator("h1")).toHaveText("Volkswagen Golf");
  await expect(p.locator(".arriving img")).toHaveAttribute("src", /golf\.webp$/);
  await expect(p.locator(".cover a")).toHaveAttribute("href", new URL(locationOf(golf), base).pathname);
  await p.locator("#showroom").scrollIntoViewIfNeeded();
  await p.locator(".swatches").waitFor({ timeout: 15000 });
  const canvas = p.locator("canvas");
  await p.waitForFunction(() => document.querySelector("canvas").width > 300);
  const ratio = await canvas.evaluate((c) => c.width / c.clientWidth);
  assert.ok(ratio > 0 && ratio <= 1.5);
  const box = await canvas.boundingBox();
  await swipe(box.x + 260, box.y + 60, -135, 0);
  await expect(button(p, "Tres cuartos")).toHaveAttribute("aria-pressed", "false");
  await button(p, "Rojo deportivo").tap();
  await expect(button(p, "Rojo deportivo")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Restablecer cámara").tap();
  await expect(button(p, "Tres cuartos")).toHaveAttribute("aria-pressed", "true");
  const scroll = await p.evaluate(() => scrollY);
  const after = await canvas.boundingBox();
  await swipe(after.x + 42, after.y + 182, 0, -130);
  await p.waitForFunction((start) => scrollY > start + 15, scroll);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(() => document.querySelector("canvas").clientWidth > 640);
  await viewportOK(p);
  await p.setViewportSize(mobile);
  await visit(p, locationOf(golf));
  await loaded(p, "Viewer");
  await p.locator(".open-image").tap();
  await button(p, "Frente").tap();
  const image = p.locator(".lens-window img");
  const origin = () => image.evaluate((i) => i.style.transformOrigin);
  const start = await origin();
  const windowPhoto = p.locator(".lens-window");
  const pixels = await windowPhoto.screenshot();
  const lens = await p.locator(".lens-window").boundingBox();
  await swipe(lens.x + 190, lens.y + 100, -95, 0);
  assert.notEqual(await origin(), start);
  assert.ok(!pixels.equals(await windowPhoto.screenshot()));
  await shot(p, "extra-visor-movil");
  await button(p, "Cerrar").tap();
  await expect(p.locator(".loupe")).not.toBeVisible();
  console.log("Mobile DPR", ratio);
  await p.close();
}
try {
  for (const test of [showcase, catalog, selection, finance, conversion, fallback, touch, keyboard]) {
    if (process.argv.length > 2 && !process.argv.includes(test.name)) continue;
    await test();
    console.log(`${test.name} OK`);
  }
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
