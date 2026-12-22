import { expect, test } from "@playwright/test";

const BASE = "/demos/inmobiliaria-premium/";
const catalog = `${BASE}propiedades/`;
const house = `${catalog}casa-laguna-nordelta/`;
const key = "estudio-real-state:favorites:v1";
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

test("the linked index, filters and free text follow browser history", async ({ page }) => {
  await page.goto(catalog);
  await button(page,"Índice").click();
  await button(page,"Casa").click();
  const search = page.getByRole("textbox",{name:"Buscar barrio o ciudad"});
  await search.pressSequentially("clasica");
  await expect(page.getByTestId("property-card")).toHaveCount(1);
  await expect(page).toHaveURL(/type=Casa&q=clasica&view=index/);
  await page.goBack();
  await expect(search).toHaveValue("");
  await expect(page.getByTestId("property-card")).toHaveCount(4);
  await page.goBack();
  await expect(page.getByTestId("property-card")).toHaveCount(8);
  await expect(button(page,"Índice")).toHaveAttribute("aria-pressed","true");
  await page.goForward();
  await expect(button(page,"Casa")).toHaveAttribute("aria-pressed","true");
  await page.locator("[data-property-link]").first().click();
  await expect(page).toHaveURL(house);
  await page.goBack();
  await expect(page.getByTestId("property-card")).toHaveCount(4);
  await expect(button(page,"Índice")).toHaveAttribute("aria-pressed","true");
});

test("a maximum of three listings can be compared across views without mixing prices", async ({ page }) => {
  await page.goto(catalog);
  const compare = title => button(page,`Comparar ${title}`);
  await compare("Casa Laguna").click();
  await expect(button(page,"Comparar")).toBeDisabled();
  await button(page,"Índice").click();
  await compare("Casa clásica en San Isidro").click();
  await compare("Piso en Palermo Soho").click();
  await expect(compare("Casa Minimal")).toBeDisabled();
  await button(page,"Comparar").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const row = dialog.getByRole("row").filter({hasText:"Diferencia de precio"});
  await expect(row).toContainText("USD -160.000");
  await expect(row).toContainText("No corresponde");
  await expect(dialog.getByRole("row").filter({hasText:"Venta / m² construido"})).toContainText("USD 2.125");
  await page.keyboard.press("Escape");
  await expect(button(page,"Comparar")).toBeFocused();
  await compare("Piso en Palermo Soho").click();
  await expect(compare("Casa Minimal")).toBeEnabled();
  await page.reload();
  await expect(button(page,"Comparar")).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.length,sessionStorage.length])).toEqual([0,0]);
});

test("corrupt favorites recover, update the count across tabs and tolerate blocked storage", async ({ page,context }) => {
  await page.goto(BASE);
  await page.evaluate(k=>localStorage.setItem(k,"{bad json"), key);
  await page.reload();
  await expect(page.getByRole("link",{name:"Favoritos (0)"})).toBeVisible();
  const other = await context.newPage();
  await other.goto(`${catalog}?favs=1`);
  await expect(other.getByTestId("property-card")).toHaveCount(0);
  await page.goto(house);
  await button(page,"Guardar Casa Laguna en favoritos").click();
  await expect(other.getByRole("link",{name:"Favoritos (1)"})).toBeVisible();
  await expect(other.getByTestId("property-card")).toHaveCount(1);
  await button(other,"Quitar Casa Laguna de favoritos").click();
  await expect(page.getByRole("link",{name:"Favoritos (0)"})).toBeVisible();
  await other.close();
  await page.addInitScript(() => Object.defineProperty(window,"localStorage",{ get(){ throw new DOMException("Blocked","SecurityError"); } }));
  await page.reload();
  const save = button(page,"Guardar Casa Laguna en favoritos");
  await save.click();
  await expect(page.getByText("El navegador bloqueó el guardado.")).toBeVisible();
  await expect(save).toHaveAttribute("aria-pressed","false");
});

test("economic comparison preserves initial rounding and rejects invalid or empty inputs", async ({ page }) => {
  await page.goto(`${house}#simuladores`);
  const estimate = page.locator("[data-valuacion-resultado]");
  const monthly = page.locator("[data-credito-resultado]");
  const field = name => page.locator(`[data-${name}]`);
  const fix = button(page,"Fijar escenario A");
  await expect(estimate).toContainText("USD 906.240");
  await expect(monthly).toContainText("USD 3.981");
  for (const [name, invalid,initial] of [
    ["valuacion-m2",["","19","10001","20.5"],"320"], ["credito-entrada",["-1","91"],"30"],
    ["credito-tasa",["-0.5","30.5","2.7"],"8"], ["credito-anos",["","4","31","7.5"],"20"],
  ]) {
    for (const value of invalid) {
      await field(name).fill(value);
      await expect(field(name)).toHaveAttribute("aria-invalid","true");
      await expect(fix).toBeDisabled();
      await expect(page.locator("#simuladores")).not.toContainText(/NaN|Infinity/);
    }
    await field(name).fill(initial);
  }
  await fix.click();
  await field("credito-entrada").fill("40");
  await field("credito-tasa").fill("9");
  await field("credito-anos").fill("15");
  await field("valuacion-m2").fill("350");
  await expect(estimate).toContainText("USD 991.200");
  const row = page.getByRole("row").filter({hasText:"Cuota mensual"});
  await expect(row.getByRole("cell")).toHaveText(["3.981","4.138","+157"]);
  await field("credito-tasa").fill("0");
  await expect(monthly).toContainText("USD 2.267");
  await expect(page.locator("[data-simulator-credito]")).toContainText("Intereses aproximados: USD 0");
  await button(page,"Restablecer cálculos").click();
  await expect(monthly).toContainText("USD 3.981");
  await expect(row).toHaveCount(0);
});

test("rent uses the original USD rounding order and an explicit ARS conversion", async ({ page }) => {
  await page.goto(`${catalog}departamento-palermo-soho/#simuladores`);
  const basis = page.locator("[data-alquiler-base]");
  const result = page.locator("[data-credito-resultado]");
  await expect(basis).toHaveValue("1042");
  await expect(result).toContainText("ARS 6.000");
  await expect(page.getByRole("img",{name:/Alquiler publicado: ARS 1.250.000/})).toBeVisible();
  await button(page,"Fijar escenario A").click();
  await basis.fill("200000");
  await expect(result).toContainText("ARS 1.080.000");
  await expect(page.getByRole("row").filter({hasText:"Referencia mensual"})).toContainText("+1.074.000");
  await basis.fill("-1");
  await expect(basis).toHaveAttribute("aria-invalid","true");
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("private assessment, print and visit confirmation never leave the current listing", async ({ page,baseURL }) => {
  const sent = [];
  page.on("request", request => {
    if (new URL(request.url()).origin !== baseURL || request.method() !== "GET" ||
        ["xhr","fetch","eventsource","ping"].includes(request.resourceType())) sent.push(request.url());
  });
  await page.goto(`${house}#visita`);
  await page.getByLabel("Domótica").check();
  await page.getByLabel("Interés en la propiedad").selectOption("Prioridad alta");
  await button(page,"Simular reserva").click();
  const summary = page.locator("[data-visit-summary]");
  await expect(summary).toContainText("Visita simulada");
  await expect(summary).toContainText("Prioridad alta");
  await expect(summary).toContainText("Para revisar: Domótica");
  await page.locator("[data-visita-turno]").selectOption("17:00");
  await expect(page.locator("[data-visita-resultado]")).toHaveCount(0);
  await expect(summary).toContainText("pendiente");
  await button(page,"Simular reserva").click();
  await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
  await button(page,"Imprimir resumen").click();
  expect(await page.evaluate(() => window.printRequested)).toBe(true);
  await page.emulateMedia({media:"print"});
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Sábado · 17:00");
  await expect(page.locator("#ficha")).toBeHidden();
  await expect(page.locator("[data-simulator-visita]")).toBeHidden();
  await page.emulateMedia({media:"screen"});
  await page.reload();
  await expect(summary).toContainText("Sin evaluar");
  await expect(summary).not.toContainText("Domótica");
  expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie])).toEqual([0,0,""]);
  expect(sent).toEqual([]);
});
