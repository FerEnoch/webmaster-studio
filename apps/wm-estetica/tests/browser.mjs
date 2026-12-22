// Run against the integrated dev server or point LUMEN_URL at a local static build.
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { clases, tratamientos, money } from "../src/content/estetica.ts";
import { available, bookingPath, reservation } from "../src/lib/agenda.ts";
import { checkGlass } from "./glass.mjs";

const base = new URL(process.env.LUMEN_URL ?? "http://localhost:3023/demos/estetica/");
const output = process.env.LUMEN_SHOTS;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.LUMEN_BROWSER || undefined });
const desktop = { width: 1440, height: 960 };
const mobile = { width: 390, height: 844 };
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const go = async (page, path = "") => {
  const response = await page.goto(new URL(path, base).href);
  expect(response.status()).toBe(200);
  await page.evaluate(() => document.fonts.ready);
};
const hydrated = (page, component) => page.locator(`astro-island[component-url*="${component}"]:not([ssr])`)
  .waitFor({ state: "attached", timeout: 10000 });
async function reveal(page, selector) {
  await page.locator(selector).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
}
async function shot(page, name, area = page, options = {}) {
  if (!output) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(img => {
      const box = img.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight;
    }).map(img => img.decode()));
  });
  await area.screenshot({ path: join(output, `${name}.png`), ...options });
}

async function open(options = {}, blockScene = false) {
  const page = await browser.newPage({ viewport: desktop, reducedMotion: "reduce", ...options });
  page.setDefaultTimeout(12000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== base.origin || request.method() !== "GET") {
      errors.push(`${request.method()} ${url}`);
      return route.abort();
    }
    if (blockScene && /\/scene[.].*(?:ts|js)$/.test(url.pathname)) return route.abort();
    return route.continue();
  });
  return page;
}

async function privacy(page) {
  const audit = await page.evaluate(() => ({
    copy: document.body.innerText + [...document.querySelectorAll("meta,script[type='application/ld+json']")]
      .map(n => n.content ?? n.textContent).join(" "),
    links: [...document.links].map(a => a.href),
    fields: [...document.querySelectorAll("input:not([type=radio]),textarea,[contenteditable],audio,video,iframe,form[action]")].map(n => n.outerHTML),
    stores: [...Object.keys(localStorage), ...Object.keys(sessionStorage), document.cookie].filter(Boolean),
  }));
  expect(audit.fields).toEqual([]);
  expect(audit.stores).toEqual([]);
  expect(audit.copy).not.toMatch(/cuit|matr[ií]cula|(?:calle|avenida|av\.) .{1,30}\d{2,4}|\b\d{2}-\d{8}-\d\b|\+54\s?\d|\b\d{4}-\d{4}\b|\b[\w.]+@[\w.]+/i);
  for (const link of audit.links) {
    const url = new URL(link);
    expect([base.origin, "https://www.argentina.gob.ar"]).toContain(url.origin);
    expect([...url.searchParams.keys()].every(k => ["servicio","clase","turno"].includes(k))).toBe(true);
  }
}

async function compare(page, touch = false) {
  await reveal(page, ".wm-ad__frame");
  await hydrated(page, "AntesDespues");
  const slider = page.getByRole("slider");
  const value = n => expect(slider).toHaveAttribute("aria-valuenow", String(n));
  await value(42);
  const photos = page.locator(".wm-ad__img");
  await expect(photos).toHaveCount(2);
  const urls = await photos.evaluateAll(nodes => Promise.all(nodes.map(async n => { await n.decode(); return n.currentSrc; })));
  expect(urls[0]).toEqual(urls[1]);
  await expect(page.locator("#comparison-note")).toContainText("No muestra resultados de tratamientos");
  await expect(page.locator(".compare-disclaimer")).toBeInViewport();
  const { x, y, width, height } = await page.locator(".wm-ad__frame").boundingBox();
  const cy = y + height / 2;
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, ratio = .42, dy = 0) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: x + width * ratio, y: cy + dy }],
    });
    await send("touchStart");
    await send("touchMove", .62);
    await send("touchMove", .78);
    await send("touchEnd");
    await value(78);
    await shot(page, "27-comparador-tactil");
    const before = await page.evaluate(() => scrollY);
    await send("touchStart", .78);
    await send("touchMove", .78, -35);
    await send("touchMove", .78, -135);
    await send("touchEnd");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 15);
    return;
  }
  await shot(page, "13-comparador");
  await page.mouse.move(x + width * .42, cy);
  await page.mouse.down();
  await page.mouse.move(x + width * .66, cy, { steps: 12 });
  await page.mouse.up();
  await value(66);
  await shot(page, "14-arrastre");
  for (const [key,n] of [["Home",0],["ArrowLeft",0],["ArrowRight",1],["End",100],["ArrowUp",100],["PageDown",90]]) {
    await page.keyboard.press(key);
    await value(n);
  }
  await button(page,"Ver solo tono cálido").click();
  await value(0);
  await button(page,"Ver solo tono frío").click();
  await value(100);
  await button(page,"Restablecer").click();
  await value(42);
}

async function home(page) {
  await go(page);
  await reveal(page, "#ambientes");
  await hydrated(page, "Ambientes");
  await shot(page, "07-ambientes");
  await button(page, "Explorar Yoga").click();
  await expect(page.locator(".room-info").getByRole("link", {name:"Ver clases y horarios"})).toBeVisible();
  await shot(page, "28-ambiente-yoga");
  await button(page, "Explorar Estética").click();
  await expect(page.locator(".room-info")).toContainText("$ 38.000");
  await compare(page);
  await reveal(page, "#espacio");
  await shot(page, "29-espacio-equipo");
  await reveal(page, "#selector");
  await hydrated(page, "Selector");
  const find = () => button(page, "Buscar opciones").click();
  const filters = page.getByRole("combobox");
  await find();
  await expect(page.locator(".match")).toHaveCount(3);
  await filters.nth(0).selectOption("Yoga");
  await filters.nth(1).selectOption("45");
  await find();
  await expect(page.locator(".matches")).toContainText("Sin coincidencias exactas");
  await expect(page.locator(".match")).toHaveCount(0);
  await button(page, "Reiniciar").click();
  await expect(filters.first()).toBeFocused();
  for (const [i,v] of ["Yoga","60","22000","Noche"].entries()) await filters.nth(i).selectOption(v);
  await shot(page, "11-preferencias");
  await find();
  await expect(page.locator(".match")).toHaveCount(1);
  await expect(page.locator(".match")).toContainText("Movilidad");
  await reveal(page, "#selector");
  await shot(page, "12-coincidencias");
  await privacy(page);
  await page.locator(".match a").click();
  await expect(page.locator(".chosen")).toContainText("Movilidad");
  await expect(page.locator(".times [aria-pressed=true]")).toContainText("19:15");
  await expect(page.locator(".times button")).toHaveCount(1);
  await page.locator(".mast .brand").click();
  await reveal(page, "#selector");
  await hydrated(page, "Selector");
  for (const filter of await filters.all()) await expect(filter).toHaveValue("");
  console.log("✓ Home, real drag, keyboard, filters, reset and preselection");
}

async function treatments(page) {
  await go(page, "estetica/");
  await hydrated(page, "Tratamientos");
  await expect(page.locator("#precios h2")).toHaveCount(6);
  await shot(page, "08-catalogo");
  for (const [i, item] of tratamientos.entries()) {
    const row = page.locator("#precios h2").nth(i);
    await expect(row).toContainText(item.title);
    await expect(row).toContainText(money(item.price));
    await expect(row).toContainText(`${item.minutes} min`);
    await row.getByRole("button").click();
    await expect(page.locator("#detalle .display")).toHaveText(item.title);
    await expect(page.locator("#detalle .price")).toContainText(money(item.price));
    await expect(page.locator(".zones [aria-pressed=true]")).toContainText(item.category);
    await expect(page.locator("#detalle a.button")).toHaveAttribute("href", base.pathname + bookingPath(item).slice(1));
  }
  await button(page, "Facial").click();
  await page.locator(".facial-options").getByText("Ritual Lumen").click();
  await page.locator(".zones").evaluate(el => el.scrollIntoView({block:"start"}));
  await shot(page, "10-explorador");
  await button(page, "Masajes").click();
  await expect(page.locator("#detalle")).toContainText("Masaje descontracturante");
  await reveal(page, "#detalle");
  await shot(page, "09-tratamiento");
  await page.locator("#detalle a.button").click();
  await expect(page.locator(".chosen")).toContainText("Masaje descontracturante");
  await shot(page, "20-turno-preseleccionado");
  await page.goBack();
  await expect(page.locator("#detalle .display")).toHaveText("Masaje descontracturante");
  await page.locator(".mast .reserve-link").click();
  await expect(page.locator(".chosen")).toContainText("Masaje descontracturante");
  console.log("✓ Six treatments, details, visual explorer and booking link");
}

async function yoga(page) {
  await go(page, "yoga/");
  await shot(page, "15-yoga");
  await expect(page.locator(".practice")).toHaveCount(4);
  for (const [i, item] of clases.entries()) {
    const row = page.locator(".practice").nth(i);
    for (const text of [item.title, item.teacher, money(item.price), `${item.minutes} min`]) await expect(row).toContainText(text);
    const links = row.locator(".class-times a");
    await expect(links).toHaveCount(available(item.id).length);
    for (const [j, slot] of available(item.id).entries()) {
      await expect(links.nth(j)).toContainText(slot.time);
      await expect(links.nth(j)).toHaveAttribute("href", base.pathname + bookingPath(item,slot.id).slice(1));
    }
  }
  await reveal(page, "#horarios");
  await shot(page, "16-actividades");
  for (const label of ["$ 9.900", "$ 148.000", "$ 18.500", "60 días corridos"]) await expect(page.locator(".yoga-prices")).toContainText(label);
  await reveal(page, "#respiracion");
  await hydrated(page, "Respiracion");
  const state = value => expect(page.locator("#respiracion")).toHaveAttribute("data-state", value);
  await state("idle");
  await button(page, "48 s").click();
  await button(page, "Iniciar").press("Enter");
  await state("running");
  await expect(page.locator(".breath-art svg")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".breath-art [role=status]")).toHaveText("Inhalación");
  await page.keyboard.press("Space");
  await state("paused");
  await button(page, "Continuar").press("Enter");
  await state("running");
  await reveal(page, ".yoga-intro");
  await state("paused");
  await button(page, "Finalizar").click();
  await state("finished");
  await button(page, "Reiniciar").click();
  await state("idle");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button(page, "24 s").click();
  await reveal(page, "#respiracion");
  await button(page, "Iniciar").click();
  await expect(page.locator(".breath-art svg")).toHaveCSS("animation-name", "expand");
  await expect(page.locator(".breath-art [role=status]")).toHaveText("Exhalación", {timeout:6500});
  await shot(page, "17-respiracion");
  await expect(page.locator(".breath-art [role=status]")).toHaveText("Fin de la guía", {timeout:23000});
  await button(page, "Iniciar").click();
  await page.locator(".mast .reserve-link").click();
  await expect(page.locator(".flow")).toBeVisible();
  await expect(page.locator(".breath-art")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#navigation").getByText("Yoga", {exact:true}).click();
  await reveal(page, "#respiracion");
  await hydrated(page, "Respiracion");
  await state("idle");
  await page.getByRole("link", {name:"Reservar Descanso"}).click();
  await expect(page.locator(".chosen")).toContainText("Carla Méndez");
  await expect(page.locator(".times button")).toHaveCount(2);
  await expect(page.locator(".days button")).toHaveCount(1);
  await expect(page.locator(".days button")).toHaveAccessibleName("Sábado 25");
  await shot(page, "21-clase-preseleccionada");
  await page.locator(".times button").last().click();
  await button(page, "Continuar").click();
  await button(page, "Confirmar simulación").click();
  await expect(page.locator(".pass")).toContainText("$ 7.000");
  await shot(page, "30-pase-yoga", page.locator(".pass"));
  await button(page, "Nueva reserva").click();
  await expect(page.locator(".services [aria-pressed=true]")).toHaveCount(0);
  console.log("✓ Yoga, schedules, teachers, rates, timed breathing, reduced motion, route exit and pass");
}

async function booking(page, touch = false) {
  const step = n => expect(page.locator(".flow")).toHaveAttribute("data-step", String(n));
  if (!touch) {
    for (const params of ["clase=missing","clase=descanso&turno=jue-1830","servicio=cejas&precio=5","clase=fuerza&clase=descanso","servicio=limpieza&clase=movilidad"]) {
      await go(page, "reservar/?" + params);
      await hydrated(page,"ReservaFlow");
      await step(1);
      await expect(page).toHaveURL(new URL("reservar/",base).href);
    }
  }
  await go(page,"reservar/");
  await hydrated(page,"ReservaFlow");
  const act = locator => touch ? locator.tap() : locator.click();
  const next = () => act(button(page,"Continuar"));
  await expect(button(page,"Continuar")).toBeDisabled();
  await act(page.locator(".services button").first());
  await expect(page.locator(".recap")).toContainText("$ 47.000");
  if (!touch) await shot(page, "18-agenda");
  await next();
  await step(2);
  await expect(button(page,"Continuar")).toBeDisabled();
  await act(page.locator(".times button").first());
  await act(button(page, "Martes 21"));
  await expect(button(page,"Continuar")).toBeDisabled();
  await act(page.locator(".times button").last());
  await expect(page.locator(".chosen-time")).toContainText("14:00");
  await shot(page, touch ? "26-agenda-mobile" : "19-horario");
  await next();
  await step(3);
  await act(page.getByLabel("Efectivo en el estudio"));
  await act(button(page,"Volver"));
  await expect(page.locator(".times [aria-pressed=true]")).toContainText("14:00");
  await act(button(page,"Cambiar"));
  await expect(page.locator(".services [aria-pressed=true]")).toContainText("Limpieza facial profunda");
  await next();
  await expect(button(page,"Continuar")).toBeEnabled();
  await next();
  await expect(page.getByLabel("Efectivo en el estudio")).toBeChecked();
  for (const label of ["$ 62.000","$ 15.000","$ 47.000"]) await expect(page.locator(".costs")).toContainText(label);
  if (!touch) await shot(page, "22-resumen");
  await privacy(page);
  await act(button(page,"Confirmar simulación"));
  await step(4);
  const pass = page.locator(".pass");
  for (const text of ["Simulación","Limpieza facial profunda","Martes 21","14:00","60 min","$ 62.000","$ 15.000","$ 47.000",reservation("limpieza","mar-1400").code]) await expect(pass).toContainText(text);
  await privacy(page);
  await shot(page, touch ? "31-pase-mobile" : "23-lumen-pass", pass);
  await act(button(page,"Cancelar reserva simulada"));
  await step(1);
  await expect(pass).toHaveCount(0);
  await act(page.locator(".services button").last());
  await expect(page.locator(".costs")).toContainText("$ 225.000");
  await next();
  await act(button(page,"Cambiar"));
  await act(page.locator(".branches").getByText("Yoga"));
  await act(page.locator(".services button").filter({hasText:"Fuerza"}));
  await next();
  await expect(page.locator(".times button")).toHaveCount(1);
  await expect(page.locator(".times button")).toContainText("18:30");
  await expect(button(page,"Continuar")).toBeDisabled();
  console.log(`✓ ${touch ? "Touch" : "Desktop"}: activity, slot, changes, prices, confirmation, pass, cancellation`);
}

async function layouts(page) {
  for (const path of ["", "estetica/", "yoga/", "reservar/", "contacto/", "legal/"]) {
    await go(page, path);
    await privacy(page);
    await expect(page.locator("main h1")).toHaveCount(1);
    for (const [width,height] of [[320,640],[390,844],[768,1024],[844,390],[1024,768],[1440,960],[1920,1080]]) {
      await page.setViewportSize({width,height});
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}`).toBe(width);
      await expect(page.locator(".mast .reserve-link")).toBeInViewport();
      if (width === 320) await shot(page, `32-${path.replace("/","") || "inicio"}-320`);
      if (width === 1440 && path === "contacto/") await shot(page, "24-contacto");
      if (width === 1440 && path === "legal/") await shot(page, "33-legales");
    }
  }
  console.log("✓ 42 route/viewport combinations and privacy checks");
}

try {
  const page = await open();
  await home(page);
  await treatments(page);
  await booking(page);
  await yoga(page);
  await page.close();
  const phone = await open({ viewport: mobile, hasTouch:true, isMobile:true, deviceScaleFactor:2 });
  await go(phone);
  await checkGlass({open, go, shot, phone, desktop, mobile, layouts});
  await phone.keyboard.press("Tab");
  await expect(phone.locator(".skip")).toBeFocused();
  await phone.locator(".menu-toggle").press("Enter");
  await phone.keyboard.press("Tab");
  await expect(phone.locator("#navigation a").first()).toBeFocused();
  await phone.keyboard.press("Escape");
  await expect(phone.locator(".menu-toggle")).toBeFocused();
  await expect(phone.locator("#navigation")).toBeHidden();
  await compare(phone,true);
  await booking(phone,true);
  await phone.close();
  expect(errors).toEqual([]);
  console.log("✓ No uncaught exceptions, HTTP errors, external requests or submissions");
} finally {
  await browser.close();
}
