// Run with `node --test apps/wm-lavadero/tests/brillo.test.mjs` against the dev server.
import { after, before, test } from "node:test";
import { chromium, expect } from "@playwright/test";

const baseURL = process.env.LAVADERO_URL ?? "http://localhost:3022/";
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => browser.close());

async function open(t, route, options = {}) {
  const page = await browser.newPage({ baseURL, ...options });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === new URL(baseURL).origin) return route.continue();
    errors.push(url.origin);
    return route.abort();
  });
  t.after(async () => {
    await page.close();
    expect(errors).toEqual([]);
  });
  await page.goto(route);
  return page;
}

test("route changes never sweep back across the page when the curtain resets", async t => {
  const page = await open(t, "./", { viewport: { width: 390, height: 844 } });
  await page.locator(".wash button").waitFor();
  const curtain = page.locator("[data-wm-curtain]");
  await page.evaluate(() => {
    window.sweeps = [];
    document.addEventListener("animationstart", event => {
      if (event.animationName.startsWith("wash-")) window.sweeps.push(event.animationName);
    });
    document.addEventListener("transitionrun", ({ target }) => {
      if (target.matches("[data-wm-curtain]") && target.dataset.state === "idle") {
        target.dataset.reversed = "true";
      }
    });
  });
  await page.locator(".cover .action").click();
  await page.waitForURL("**/reservar/");
  for (const route of ["reservar/", ""]) {
    if (!route) await page.goBack();
    await expect(page).toHaveURL(new URL(route, baseURL).href);
    await expect(curtain).toHaveAttribute("data-state", "idle");
    await curtain.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    await expect(curtain).not.toHaveAttribute("data-reversed", "true");
    await expect(curtain).not.toBeInViewport();
    expect(await page.evaluate(() => window.sweeps.splice(0).sort())).toEqual(["wash-in", "wash-out"]);
  }
});

test("demo contact samples are visible but are not published as real contact channels", async t => {
  const page = await open(t, "./", { reducedMotion: "reduce" });
  for (const route of ["./", "servicios/", "bar/", "reservar/", "legal/", "contacto/"]) {
    await page.goto(route);
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(schema.telephone).toBeUndefined();
    expect(schema.address).toBeUndefined();
    expect(schema.email).toBeUndefined();
    await expect(page.locator("footer")).toContainText("012 3456789");
    await expect(page.locator("footer")).toContainText("Av. Ada Ficticia 1234");
    await expect(page.locator('a[href^="tel:"], a[href*="wa.me/"], a[href*="maps.google"]')).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(/Independencia 1420|4567-8901|Barracas/);
    await expect(page.locator("[data-wm-header]").getByRole("link", { name: "WhatsApp" }))
      .toHaveAttribute("href", new URL("contacto/#consulta", baseURL).pathname + "#consulta");
  }
  await page.locator("[data-wm-header]").getByRole("link", { name: "WhatsApp" }).click();
  await expect(page.locator("#consulta")).toBeInViewport();
  await page.goto("contacto/");
  await expect(page.locator(".demo-info")).toContainText("ficticios");
  await page.goto("legal/");
  await expect(page.locator("aside")).toContainText("los datos de contacto son ficticios");
});

test("page headings describe the service in a neutral tone", async t => {
  const page = await open(t, "./");
  for (const [path, title] of [
    ["./", "Lavado de autos y cafetería"],
    ["servicios/", "Lavados y precios"],
    ["bar/", "Carta del bar"],
    ["reservar/", "Reserva de lavado"],
    ["contacto/", "Horarios y consultas"],
    ["legal/", "Condiciones del servicio"],
  ]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.locator("main")).not.toContainText(/no del humo|sin vueltas|salir a brillar|\b(?:probá|elegí|reservá|escribinos|contanos|armá|pasá|usá)(?!\w)/i);
  }
  await expect(page.locator("#precios")).toContainText("La seña del 20% se descuenta del total.");
  await expect(page.locator("#precios")).not.toContainText(/seña.*seña/is);
});

test("clean and replay from the keyboard, also after returning home", async t => {
  const page = await open(t, "./", { reducedMotion: "reduce" });
  const clean = page.getByRole("button", { name: "Ver el resultado" });
  for (let i = 0; i < 2; i++) {
    await clean.press("Enter");
    await expect(page.getByText("Superficie limpia")).toBeVisible();
    await page.getByRole("button", { name: "Volver a lavar" }).press("Space");
    await expect(clean).toBeVisible();
    if (!i) {
      await page.getByRole("link", { name: "Ver la carta completa" }).click();
      await page.waitForURL("**/bar/");
      await expect(page.getByText("Espresso doble", { exact: true })).toBeVisible();
      await page.goBack();
    }
  }
});

test("multiple strokes remove foam, including after resize", async t => {
  const page = await open(t, "./");
  const canvas = page.locator("main canvas");
  for (const width of [1024, 768]) {
    await page.setViewportSize({ width, height: 900 });
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    for (const y of width === 1024 ? [0.15, 0.35] : [0.55, 0.75]) {
      await page.mouse.move(box.x + 8, box.y + box.height * y);
      await page.mouse.move(box.x + box.width - 8, box.y + box.height * y, { steps: 12 });
    }
  }
  await expect(page.getByRole("button", { name: "Volver a lavar" })).toBeVisible();
});

test("replay restores the foam even when the car is above the viewport", async t => {
  const page = await open(t, "./", {
    viewport: { width: 740, height: 350 },
    reducedMotion: "reduce",
  });
  const canvas = page.locator("main canvas");
  const centerCar = () => canvas.evaluate(el => el.scrollIntoView({ block: "center" }));
  await centerCar();
  await page.waitForFunction(() => document.querySelector("canvas").width > 300);
  for (const y of [90, 170, 250, 300]) {
    await page.mouse.move(55, y);
    await page.mouse.move(685, y, { steps: 12 });
  }
  const replay = page.getByRole("button", { name: "Volver a lavar" });
  await replay.evaluate(el => scrollBy(0, el.getBoundingClientRect().top - 8));
  await expect(canvas).not.toBeInViewport();
  await replay.press("Enter");
  await centerCar();
  await expect(canvas).toBeInViewport();
  await page.mouse.move(55, 200);
  await page.mouse.move(165, 200, { steps: 8 });
  await expect(page.getByRole("button", { name: "Ver el resultado" })).toBeVisible();
});

test("mobile navigation keeps keyboard focus in view until dismissed", async t => {
  const page = await open(t, "./", { viewport: { width: 390, height: 844 } });
  const toggle = page.getByRole("button", { name: "Abrir menu" });
  await page.locator('[data-wm-menu-panel] [aria-current="page"]').waitFor({ state: "attached" });
  await toggle.press("Enter");
  const menu = page.getByRole("navigation", { name: "Menu mobile" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(menu.getByRole("link").first()).toBeFocused();
  const last = page.getByRole("link", { name: "Escribir por WhatsApp", exact: true });
  await last.press("Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("vehicle and wash chosen at the price list reach the booking", async t => {
  const page = await open(t, "servicios/");
  await page.getByText("Camioneta o SUV", { exact: true }).click();
  const express = page.getByRole("article").filter({ hasText: "Brillo Express" });
  await expect(express).toContainText("$ 24.900");
  await express.getByRole("link").click();
  await expect(page.locator('input[value="camioneta"]')).toBeChecked();
  await page.getByRole("button", { name: "Elegir el lavado" }).click();
  await expect(page.locator('input[value="express"]')).toBeChecked();
  await page.getByText("Encerado de carnauba", { exact: true }).click();
  await page.getByRole("button", { name: "Elegir el turno" }).click();
  await page.getByPlaceholder("Ana Gomez").fill("Ana Gomez");
  await page.getByPlaceholder("00 0000 0000").fill("00 0000 0000");
  await page.getByPlaceholder("AB 123 CD").fill("AB 123 CD");
  await page.getByRole("button", { name: "Confirmar y ver mi pase" }).click();
  await expect(page.getByRole("alert")).toContainText("Falta seleccionar un horario");
  await page.getByRole("button", { name: /Martes 21 11:30/ }).click();
  await page.getByRole("button", { name: "Volver", exact: true }).click();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.getByRole("button", { name: "Elegir el turno" }).click();
  await page.getByRole("button", { name: "Confirmar y ver mi pase" }).click();
  const ticket = page.locator(".wm-ticket");
  for (const value of ["Tu pase", "Ana Gomez", "AB 123 CD", "Martes 21 11:30", "$ 34.800", "$ 7.000", "Demo: no se envían datos."]) {
    await expect(ticket).toContainText(value);
  }
  await page.getByRole("button", { name: "Reservar otro lavado" }).click();
  await expect(ticket).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("Ana Gomez");
});
