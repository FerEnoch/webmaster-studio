import { expect } from "@playwright/test";

// Count the actual indexed mesh draws, including any on detached canvases.
// This lives only in the instrumentation context of the test browser.
function observe() {
  const proto = WebGL2RenderingContext.prototype;
  const draw = proto.drawElements;
  window.mesh = { draws: 0, detached: 0, triangles: 0, samples: [] };
  proto.drawElements = function(mode, count, ...args) {
    if (this.canvas.closest?.(".sculpture") && count > 3000) {
      window.mesh.draws++;
      if (window.mesh.draws <= 40) window.mesh.samples.push(performance.now());
      if (!this.canvas.isConnected) window.mesh.detached++;
      window.mesh.triangles = count / 3;
    }
    return draw.call(this, mode, count, ...args);
  };
}

const state = (page, name) => expect(page.locator(".sculpture")).toHaveAttribute("data-render", name, { timeout:15000 });
const draws = page => page.evaluate(() => window.mesh.draws);
const frames = (page, n) => page.evaluate(n => new Promise(resolve => {
  function tick() { if (--n <= 0) resolve(); else requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}), n);
async function still(page) {
  await frames(page, 3);
  const before = await draws(page);
  await frames(page, 12);
  expect(await draws(page)).toBe(before);
}
async function ready(page) {
  await state(page, "glass");
  await expect(page.locator(".sculpture canvas")).toHaveCount(1);
  await expect(page.locator(".sculpture canvas")).toHaveCSS("opacity","1");
  await expect(page.locator(".sculpture img")).toHaveCSS("opacity","0");
}
async function fallback(page) {
  await state(page,"poster");
  const poster = page.locator(".sculpture img");
  await expect(poster).toBeInViewport();
  await expect(poster).toHaveCSS("opacity","1");
  expect(await poster.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBe(1500);
  await expect(page.locator("[data-motion]")).toBeHidden();
}

export async function checkGlass({open,go,shot,phone,desktop,mobile,layouts}) {
  const page = await open({ viewport: desktop, reducedMotion:"no-preference" });
  await page.addInitScript(observe);
  await go(page);
  await ready(page);
  const canvas = page.locator(".sculpture canvas");
  const pause = page.locator("[data-motion]");
  const stats = await canvas.evaluate(c => {
    const gl = c.getContext("webgl2");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      width: c.width, ratio:c.width / c.clientWidth, triangles:window.mesh.triangles,
    };
  });
  expect(stats.ratio).toBeLessThanOrEqual(1.7);
  expect(stats.triangles).toBeGreaterThan(0);
  console.log("Desktop WebGL",stats);
  await page.mouse.move(1250, 370);
  await page.waitForFunction(() => window.mesh.samples.length === 40, null, {timeout:30000});
  const settled = await canvas.evaluate(c => {
    const { samples, triangles } = window.mesh;
    return {width: c.width, triangles, drawsPerSecond: 19000 / (samples[39] - samples[20])};
  });
  expect(settled.width).toBeGreaterThan(0);
  expect(settled.width).toBeLessThanOrEqual(stats.width);
  expect(settled.triangles).toBeLessThanOrEqual(stats.triangles);
  console.log("Desktop WebGL, last 20 of 40 draws",settled);
  await pause.click();
  await still(page);
  await shot(page,"01-portada");
  await shot(page,"03-escultura",canvas);
  const box = await canvas.boundingBox();
  await shot(page,"04-detalle-vidrio",page,{ clip: {
    x:box.x + .24 * box.width, y:box.y + .12 * box.height,
    width:.54 * box.width, height:.52 * box.height,
  }});
  await pause.click();
  await page.emulateMedia({ reducedMotion:"reduce" });
  await expect(pause).toBeHidden();
  await still(page);
  const initial = await canvas.screenshot();
  await page.mouse.move(450,580);
  await still(page);
  expect(initial.equals(await canvas.screenshot())).toBe(true);
  for (const [tone,name] of [["estetica","05-ambar"],["yoga","06-salvia"]]) {
    const control = page.locator(`[data-light=${tone}]`);
    const before = await draws(page);
    await control.press("Enter");
    await expect(control).toHaveAttribute("aria-pressed","true");
    await expect.poll(() => draws(page)).toBeGreaterThan(before);
    await still(page);
    expect(initial.equals(await canvas.screenshot())).toBe(false);
    await shot(page,name);
  }
  await canvas.evaluate(c => {
    window.loss = c.getContext("webgl2").getExtension("WEBGL_lose_context");
    window.loss.loseContext();
  });
  await fallback(page);
  await page.evaluate(() => window.loss.restoreContext());
  await ready(page);
  await page.emulateMedia({ reducedMotion:"no-preference" });
  await expect(pause).toBeVisible();
  await page.locator("#antes-despues").evaluate(el => el.scrollIntoView());
  await expect(canvas).not.toBeInViewport();
  await still(page);
  await page.evaluate(() => scrollTo(0,0));
  await expect(canvas).toBeInViewport();
  await page.emulateMedia({reducedMotion:"reduce"});
  for (const route of ["Estética","Yoga","Contacto"]) {
    await page.locator("#navigation").getByText(route,{exact:true}).click();
    await expect(page.locator("canvas")).toHaveCount(0);
    await still(page);
    await page.locator(".mast .brand").click();
    await ready(page);
    await still(page);
    expect(await page.evaluate(() => window.mesh.detached)).toBe(0);
  }
  await page.close();
  console.log("✓ Glass, lighting, motion toggle, reduced motion, context restoration, off-screen suspension and three return trips");

  await ready(phone);
  await shot(phone,"02-portada-mobile");
  const small = phone.locator(".sculpture canvas");
  const portrait = await small.evaluate(c => ({ width:c.width, ratio:c.width/c.clientWidth }));
  expect(portrait.ratio).toBeLessThanOrEqual(1.2);
  await phone.setViewportSize({width:844,height:390});
  await expect.poll(() => small.evaluate(c => c.width)).not.toBe(portrait.width);
  await ready(phone);
  await shot(phone,"34-horizontal");
  await phone.setViewportSize(mobile);
  await expect.poll(() => small.evaluate(c => c.width)).toBe(portrait.width);
  console.log("Mobile WebGL",portrait);

  const failed = await open({},true);
  await go(failed);
  await fallback(failed);
  await failed.close();
  const offline = await open();
  await offline.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type.startsWith("webgl") ? null : context.call(this,type,...args);
    };
  });
  await go(offline);
  await fallback(offline);
  await shot(offline,"25-sin-webgl");
  await offline.locator("[data-light=yoga]").click();
  await expect(offline.locator("[data-wm-hero]")).toHaveAttribute("data-tone","yoga");
  await offline.locator(".cover .button").click();
  await offline.locator("#detalle .button").click();
  await expect(offline.locator(".chosen")).toContainText("Limpieza facial profunda");
  await offline.locator(".times button").first().click();
  await offline.locator(".step-content .button").click();
  await offline.locator(".recap .button").click();
  await expect(offline.locator(".pass")).toContainText("Simulación");
  await layouts(offline);
  await offline.close();
  console.log("✓ Orientation, failed import and full booking without WebGL");
}
