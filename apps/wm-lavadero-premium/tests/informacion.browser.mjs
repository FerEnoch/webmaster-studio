import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { chromium, expect } from "@playwright/test";

const base = new URL(process.env.INFORMACION_URL ?? "http://localhost:3031/");
const evidence = process.env.INFORMACION_SCREENSHOTS;
const confirmation = "Consulta simulada. No se envió el mensaje ni se guardaron los datos.";
const sections = [
  ["precios", "Precios finales con impuestos"],
  ["terminos", "Términos y condiciones"],
  ["cancelaciones", "Política de cancelaciones"],
  ["privacidad", "Política de privacidad"],
  ["baja", "Botón de baja"],
  ["defensa", "Defensa del Consumidor"],
  ["empresa", "Sobre la marca"],
];

async function withBrowser(run) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
  try {
    await run(async (options = {}) => {
      const context = await browser.newContext({ ignoreHTTPSErrors: true, ...options });
      await context.route("**/*", (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const isRead = ["GET", "HEAD"].includes(request.method());
        const isFontHost = ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname);
        return isRead && (url.origin === base.origin || (isFontHost && !request.isNavigationRequest()))
          ? route.continue()
          : route.abort();
      });
      return context.newPage();
    });
  } finally {
    await browser.close();
  }
}

async function visit(page, route) {
  const response = await page.goto(new URL(route, base).href);
  assert.equal(response?.status(), 200);
}

async function withoutSubmission(page, submit) {
  const requests = [];
  const originalUrl = page.url();
  const record = (request) => {
    if (request.method() !== "GET" || request.isNavigationRequest() || ["fetch", "xhr"].includes(request.resourceType())) {
      requests.push(`${request.method()} ${request.url()}`);
    }
  };
  page.on("request", record);
  try {
    await submit();
    assert.equal(page.url(), originalUrl);
    assert.deepEqual(requests, []);
  } finally {
    page.off("request", record);
  }
}

async function capture(page, filename) {
  if (!evidence) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: join(evidence, `contacto-${filename}.png`),
    style: "astro-dev-toolbar { display: none !important; }",
  });
}

async function canRead(locator, minimum, edge) {
  const ratio = await locator.evaluate((element, useBorder) => {
    function luminance(color) {
      const rgb = color.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number);
      return rgb.map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    }
    const style = getComputedStyle(element);
    let layer = useBorder ? element.parentElement : element;
    while (getComputedStyle(layer).backgroundColor === "rgba(0, 0, 0, 0)") layer = layer.parentElement;
    const a = luminance(useBorder ? style.borderTopColor : style.color);
    const b = luminance(getComputedStyle(layer).backgroundColor);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, edge);
  assert.ok(ratio >= minimum, `Contrast ${ratio.toFixed(2)}:1 below ${minimum}:1`);
}

async function hasVisibleFocus(locator) {
  await expect(locator).toBeFocused();
  await expect(locator).toHaveCSS("outline-style", "solid");
  await expect(locator).toHaveCSS("outline-width", "2px");
  await expect(locator).toHaveCSS("outline-color", "rgb(149, 216, 219)");
}

test("T2: all six routes describe the demo without real-looking contacts or outbound links", async () => {
  const pages = [
    ["", "Detailing y café de especialidad"],
    ["servicios/", "Cotización de lavado"],
    ["bar/", "Café y carta de bar"],
    ["reservar/", "Reserva de lavado"],
    ["contacto/", "Horarios y consultas"],
    ["legal/", "Condiciones de la demo"],
  ];
  const misleading = /Gorriti|Palermo|4899[-\s]?1122|5491190123456|30-71988452-3|glossandglass\.demo|11 1234 5678|wa\.me|whatsapp\.com|maps\.google|(?:mailto|tel):/i;
  await withBrowser(async (open) => {
    const issues = [];
    for (const width of [390, 1440]) {
      const page = await open({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      for (const [route, title] of pages) {
        await visit(page, route);
        const { heading, contents, schema, links, descriptions, overflow } = await page.evaluate(() => ({
          heading: document.querySelector("main h1")?.textContent.trim().replace(/\s+/g, " "),
          contents: document.documentElement.outerHTML,
          schema: JSON.parse(document.querySelector("script[type='application/ld+json']").textContent),
          links: Array.from(document.links, (link) => link.href),
          descriptions: Array.from(document.querySelectorAll('meta[name="description"], meta[property="og:description"]'), (meta) => meta.content),
          overflow: document.documentElement.scrollWidth - innerWidth,
        }));
        const failures = [];
        if (heading !== title) failures.push(`h1: ${heading}`);
        if (misleading.test(contents)) failures.push(`old contact marker: ${contents.match(misleading)[0]}`);
        if (schema["@type"] !== "WebPage" || ["address", "telephone", "email", "openingHours"].some((key) => key in schema)) failures.push("business data in JSON-LD");
        if (descriptions.length !== 2 || !descriptions.every((description) => description.startsWith("Demo de GLOSS & GLASS:"))) failures.push("metadata does not identify the demo");
        if (links.some((href) => new URL(href).origin !== base.origin && href !== "https://www.argentina.gob.ar/produccion/defensadelconsumidor")) failures.push("unexpected outbound link");
        if (!links.includes(new URL("contacto/#consulta", base).href)) failures.push("no local contact destination");
        if (overflow !== 0) failures.push(`horizontal overflow: ${overflow}px`);
        if (failures.length) issues.push(`${width}px /${route}: ${failures.join("; ")}`);
      }
      await page.context().close();
    }
    assert.deepEqual(issues, []);
  });
});

test("S2: Contacto shows clearly fictional contact details and a local, described WebP", async () => {
  await withBrowser(async (open) => {
    for (const width of [390, 1440]) {
      const page = await open({ viewport: { width, height: 900 }, reducedMotion: "reduce", javaScriptEnabled: false });
      await visit(page, "contacto/");
      const location = page.getByRole("region", { name: "Local de muestra", exact: true });
      await expect(location.getByText("Demo de portfolio", { exact: true })).toBeVisible();
      await expect(location.getByText("Dirección ficticia", { exact: true })).toBeVisible();
      await expect(location.getByText("Av. Ada Madrina 1122", { exact: true })).toBeVisible();
      await expect(location.getByText("Teléfono ficticio", { exact: true })).toBeVisible();
      await expect(location.getByText("00 0000 0000", { exact: true })).toBeVisible();
      await expect(location.getByText("Sin atención comercial ni llamadas.", { exact: true })).toBeVisible();
      await expect(location.getByRole("link")).toHaveCount(1);
      await expect(location.getByRole("link", { name: "Ir al formulario de prueba" })).toHaveAttribute("href", new URL("contacto/", base).pathname + "#consulta");
      const photo = location.getByRole("img", { name: /fachada ficticia de GLOSS & GLASS.+box de lavado.+barra/i });
      await expect(photo).toBeVisible();
      const src = new URL(await photo.getAttribute("src"), base);
      assert.equal(src.origin, base.origin);
      assert.match(src.pathname, /\.webp$/);
      await expect(photo).toHaveJSProperty("complete", true);
      assert.ok(await photo.evaluate((img) => img.naturalWidth > 0), "the local picture decodes");
      await expect(location.getByText("Fotomontaje de un local ficticio.", { exact: true })).toBeVisible();
      await capture(page, `local-${width}`);
      await location.scrollIntoViewIfNeeded();
      await capture(page, `local-detalle-${width}`);
      await page.context().close();
    }
  });
});

test("T2: local contact destination, sample draft and native validation before confirmation", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    await visit(page, "contacto/");
    const main = page.getByRole("main");
    await expect(main.getByText(/lunes a sábado/i).first()).toBeVisible();
    await expect(main.getByText(/martes a domingo/i).first()).toBeVisible();
    await expect(main.getByText(/\b8 a 20 h\b/).first()).toBeVisible();
    await expect(main.getByText(/\b10 a 22 h\b/).first()).toBeVisible();
    await expect(main.getByText(/último box a las 19 h/i)).toBeVisible();
    await expect(main.getByText(/domingos hasta las 20 h/i)).toBeVisible();
    await expect(main.getByText(/24 h/)).toBeVisible();
    const consult = new URL("contacto/#consulta", base);
    const draftLink = main.getByRole("link", { name: "Ver ejemplo de consulta" });
    await expect(draftLink).toHaveAttribute("href", consult.pathname + consult.hash);
    await expect(main.getByRole("link", { name: "Ir al formulario de prueba" })).toHaveAttribute("href", consult.pathname + consult.hash);
    await draftLink.click();
    await expect(page).toHaveURL(consult.href);
    await expect(main.getByRole("heading", { name: "Consulta de prueba" })).toBeInViewport();
    await expect(main.getByText("Ejemplo: «Hola, quisiera consultar los turnos y horarios del lavadero y la barra».", { exact: true })).toBeVisible();
    await expect(main.getByRole("link", { name: "Ir a reservar" })).toHaveAttribute("href", new URL("reservar/", base).pathname);

    const submit = main.getByRole("button", { name: "Simular envío" });
    const form = page.locator("[data-wm-demo-form]");
    const name = main.getByRole("textbox", { name: "Nombre", exact: true });
    const channel = main.getByRole("textbox", { name: "Teléfono o email" });
    const message = main.getByRole("textbox", { name: "Mensaje (opcional)" });
    await expect(main.getByText("Sin destinatario. El mensaje no se envía.", { exact: true })).toBeVisible();
    await withoutSubmission(page, async () => {
      await submit.click();
      await expect(name).toBeFocused();
      await expect(page.locator("[data-wm-demo-done]")).toBeHidden();
      await name.fill("Cliente de prueba");
      await submit.click();
      await expect(channel).toBeFocused();
      await expect(name).toHaveValue("Cliente de prueba");
      await expect(message).toHaveValue("");
      await expect(form).toBeVisible();
      await channel.fill("cliente@example.invalid");
      await submit.click();
      await expect(form).toBeHidden();
      await expect(main.getByText(confirmation, { exact: true })).toBeVisible();
    });
    await page.reload();
    await expect(name).toHaveValue("");
    await expect(channel).toHaveValue("");
    await expect(page.locator("[data-wm-demo-done]")).toBeHidden();
  });
});

test("T2: legal copy preserves no-surcharge terms and the four-hour boundary", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    await visit(page, "legal/");
    const prices = page.locator("#precios");
    await expect(prices).toContainText(/no se (?:suman|agregan|añaden) cargos|sin cargos adicionales/i);
    await expect(prices).toContainText(/(?:seña[^.]*sin (?:recargos|impuestos adicionales)|no se recarga con impuestos)/i);
    await expect(prices).toContainText(/cada tamaño de vehículo, lavado, adicional o paquete[^.]*sin cargos adicionales|cada tamaño de vehículo, lavado, adicional o paquete[^.]*no se agregan cargos en recepción/i);
    await expect(page.locator("#terminos")).toContainText(/(?:al menos 4 horas|4 horas o más|4 horas como mínimo)/i);
  });
});

test("T2: privacy copy does not limit the simulated pass to the reservation route", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    await visit(page, "legal/#privacidad");
    const privacy = page.locator("#privacidad");
    await expect(privacy).toContainText("Los formularios no envían información a ningún servidor.");
    await expect(privacy).not.toContainText(/(?:solo|únicamente|exclusivamente) (?:en )?(?:la página de reserva|\/reservar)/i);
    await expect(privacy).toContainText("Los datos de prueba de la reserva aparecen en el pase de muestra.");
  });
});

test("T2: cancellation copy grants a full refund at exactly four hours and distinguishes shorter notice", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    const fullRefund = /con al menos 4 horas de anticipación[^.]*la seña se devuelve completa/i;
    await visit(page, "legal/#cancelaciones");
    for (const section of ["terminos", "cancelaciones", "baja"]) {
      await expect(page.locator(`#${section}`)).toContainText(fullRefund);
    }
    await expect(page.locator("#cancelaciones")).toContainText("Con menos de 4 horas de anticipación, la seña se aplica al turno reservado.");

    await visit(page, "#faq");
    const question = page.locator("#faq details").filter({ hasText: "¿La seña se devuelve si cancelo?" });
    await question.locator("summary").click();
    const answer = question.locator("p");
    await expect(answer).toBeVisible();
    await expect(answer).toContainText(fullRefund);
    await expect(answer).toContainText("Con menos de 4 horas, se aplica al turno reservado.");
  });
});

test("T2: consumer policy keeps a free repeat and escalation without a real demo contact", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    await visit(page, "legal/#defensa");
    const defense = page.locator("#defensa");
    await expect(defense).toContainText(/la política que ilustra esta demo[^.]*primero en el lavadero/i);
    await expect(defense).toContainText(/si el lavado quedó mal, se repite sin cargo/i);
    const escalation = defense.locator("p").filter({ hasText: "Si no se llega a un acuerdo" });
    await expect(escalation).toContainText("se puede iniciar un reclamo");
    await expect(escalation.getByRole("link", { name: "Defensa del Consumidor", exact: true })).toHaveAttribute("href", "https://www.argentina.gob.ar/produccion/defensadelconsumidor");
    await expect(defense.getByRole("link")).toHaveCount(1);
  });
});

test("PRESERVE: existing legal fragments, published policies and footer cancellation demo", async () => {
  await withBrowser(async (open) => {
    const page = await open();
    await visit(page, "legal/#privacidad");
    const main = page.getByRole("main");
    for (const [id, title] of sections) {
      await expect(main.locator(`#${id}`).getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
    await expect(main.locator("#empresa")).toContainText("GLOSS & GLASS es una marca ficticia de portfolio. No representa una empresa registrada ni tiene domicilio comercial.");
    await expect(main.locator("#empresa").locator("a")).toHaveCount(0);
    await expect(main.locator("#precios")).toContainText("Los precios incluyen IVA. La seña del 20%, sin recargos impositivos, se descuenta del total del tratamiento.");
    await expect(main.locator("#terminos li")).toHaveCount(7);
    await expect(main.locator("#cancelaciones li")).toHaveText([
      "Con al menos 4 horas de anticipación, la seña se devuelve completa y el turno se libera para otro cliente.",
      "Con menos de 4 horas de anticipación, la seña se aplica al turno reservado.",
      "Si el auto ya entró al box, el turno se contabiliza como realizado y se cobra el total.",
      "La hora de entrega es estimada y las demoras no dan lugar a reclamos.",
    ].map((paragraph) => new RegExp(paragraph.split(" ").join("\\s+"))));
    await expect(main.locator("#privacidad li")).toHaveCount(4);
    await expect(main.locator("#privacidad")).toContainText("Los formularios no envían información a ningún servidor.");
    await expect(main.locator("#baja")).toContainText("Resolución 316/2018 y 271/2020");
    await expect(main.locator("#baja")).toContainText("También hay una consulta de prueba sin destinatario.");
    await expect(main.locator("#baja").getByRole("link", { name: "consulta de prueba" })).toHaveAttribute("href", new URL("contacto/", base).pathname + "#consulta");
    await expect(main.locator("#defensa").getByRole("link", { name: "Defensa del Consumidor", exact: true })).toHaveAttribute("href", "https://www.argentina.gob.ar/produccion/defensadelconsumidor");

    const footer = page.getByRole("contentinfo");
    const privacy = footer.getByRole("link", { name: "Política de privacidad" });
    await expect(privacy).toHaveAttribute("href", new URL("legal/#privacidad", base).pathname + "#privacidad");
    await footer.getByText("Botón de baja · Cancelar una reserva online", { exact: true }).click();
    const dni = footer.getByRole("textbox", { name: "DNI" });
    const email = footer.getByRole("textbox", { name: "Email de la compra" });
    const submit = footer.getByRole("button", { name: "Simular baja" });
    await withoutSubmission(page, async () => {
      await submit.click();
      await expect(dni).toBeFocused();
      await expect(footer.locator("[data-wm-baja-done]")).toBeHidden();
      await dni.fill("00000000");
      await email.fill("cliente@example.invalid");
      await submit.click();
      await expect(footer.locator("[data-wm-baja-form]")).toBeHidden();
      await expect(footer.locator("[data-wm-baja-done]")).toBeFocused();
      await expect(footer.locator("[data-wm-baja-done]")).toContainText("En la demo no se guarda ningún dato.");
      const fields = footer.locator("[data-wm-baja-form] input");
      await expect(fields).toHaveCount(2);
      for (const field of await fields.all()) await expect(field).toHaveValue("");
    });
  });
});

test("T5: legal index works with keyboard and history, keeping the addressed section in view", async () => {
  await withBrowser(async (open) => {
    for (const width of [390, 1440]) {
      const page = await open({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
      await visit(page, "legal/");
      const index = page.getByRole("navigation", { name: "En esta página" });
      const links = index.getByRole("link");
      await expect(links).toHaveCount(sections.length);
      for (const [index, [id]] of sections.entries()) {
        await expect(links.nth(index)).toHaveAttribute("href", `#${id}`);
        await expect(page.locator(`#${id}`)).toHaveCount(1);
      }
      await links.first().focus();
      await page.keyboard.press("Tab");
      await hasVisibleFocus(links.nth(1));
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/legal\/#terminos$/);
      await expect(page.locator("#terminos")).toBeFocused();
      await expect(page.getByRole("heading", { name: "Términos y condiciones", exact: true })).toBeInViewport({ ratio: 1 });
      const y = await page.getByRole("heading", { name: "Términos y condiciones", exact: true }).evaluate((el) => el.getBoundingClientRect().top);
      assert.ok(y >= 68, `fragment heading cleared sticky header: ${y}`);
      await expect(page.locator("[data-gg-sweep]")).toBeHidden();
      await capture(page, `fragmento-${width}`);
      await page.goBack();
      await expect(page).toHaveURL(new URL("legal/", base).href);
      await page.goForward();
      await expect(page).toHaveURL(/#terminos$/);
      await expect(page.getByRole("heading", { name: "Términos y condiciones", exact: true })).toBeInViewport({ ratio: 1 });
      await page.context().close();
    }
  });
});

test("T5: demo form is keyboard operable, focuses confirmation and clears the entered data", async () => {
  await withBrowser(async (open) => {
    const page = await open({ viewport: { width: 390, height: 820 }, reducedMotion: "reduce" });
    await visit(page, "contacto/");
    const name = page.getByRole("textbox", { name: "Nombre", exact: true });
    const channel = page.getByRole("textbox", { name: "Teléfono o email" });
    const detail = page.getByRole("textbox", { name: "Mensaje (opcional)" });
    const form = page.locator("[data-wm-demo-form]");
    await name.focus();
    await name.fill("Cliente de prueba");
    await page.keyboard.press("Tab");
    await hasVisibleFocus(channel);
    await channel.fill("cliente@example.invalid");
    await page.keyboard.press("Tab");
    await hasVisibleFocus(detail);
    await detail.fill("Consulta de prueba");
    await page.keyboard.press("Tab");
    const submit = page.getByRole("button", { name: "Simular envío" });
    await hasVisibleFocus(submit);
    await withoutSubmission(page, async () => {
      await page.keyboard.press("Enter");
      await expect(form).toBeHidden();
      const done = page.getByText(confirmation, { exact: true });
      await expect(done).toBeFocused();
      await expect(done).toBeInViewport();
      for (const input of await form.locator("input, textarea").all()) {
        await expect(input).toHaveValue("");
      }
    });
    await page.getByRole("contentinfo").getByRole("link", { name: "Legal", exact: true }).click();
    await expect(page).toHaveURL(new URL("legal/", base).href);
    await page.goBack();
    await expect(submit).toBeEnabled();
    await expect(page.locator("[data-wm-demo-done]")).toBeHidden();
  });
});

test("T5: without JavaScript the forms cannot submit and the contact preview is available", async () => {
  await withBrowser(async (open) => {
    const page = await open({ javaScriptEnabled: false });
    await visit(page, "contacto/");
    await expect(page.getByRole("button", { name: "Simular envío" })).toBeDisabled();
    const notice = page.locator("form noscript p");
    await expect(notice).toBeVisible();
    await expect(notice).toHaveText("El formulario de prueba requiere JavaScript.");
    await expect(page.getByRole("main").getByRole("link", { name: "Ir al formulario de prueba" })).toHaveAttribute("href", new URL("contacto/", base).pathname + "#consulta");
    await expect(page.getByText(/Ejemplo: «Hola, quisiera consultar los turnos y horarios/)).toBeVisible();
    await page.getByText("Botón de baja · Cancelar una reserva online", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Simular baja" })).toBeDisabled();
  });
});

test("T5: both routes reflow, provide readable contrast and retain touch targets", async () => {
  await withBrowser(async (open) => {
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      const page = await open({ viewport: { width, height: width < 768 ? 844 : 940 }, reducedMotion: "reduce", hasTouch: width < 768 });
      for (const [route, title] of [["contacto", "Horarios y consultas"], ["legal", "Condiciones de la demo"]]) {
        await visit(page, `${route}/`);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1, name: title })).toBeInViewport();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${route} at ${width}px`);
        if (width === 390 || width === 1440) await capture(page, `${route}-${width}`);
        const interactive = route === "contacto"
          ? main.getByRole("link", { name: "Ir al formulario de prueba" })
          : main.getByRole("navigation", { name: "En esta página" }).getByRole("link").first();
        assert.ok((await interactive.boundingBox()).height >= 44);
        await canRead(interactive, 4.5);
        if (route === "contacto") {
          const field = main.getByRole("textbox", { name: "Nombre", exact: true });
          await canRead(field, 4.5);
          await canRead(field, 3, true);
          await canRead(main.getByRole("button", { name: "Simular envío" }), 4.5);
          if (width === 390 || width === 1440) {
            await main.getByRole("heading", { name: "Consulta de prueba" }).evaluate((el) => el.scrollIntoView());
            await capture(page, `formulario-${width}`);
          }
        } else {
          await canRead(main.locator("#precios p").last(), 4.5);
        }
      }
      await page.context().close();
    }
  });
});
