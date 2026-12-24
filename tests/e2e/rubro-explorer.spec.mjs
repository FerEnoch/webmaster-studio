import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';
import { RUBROS, getRubroGroups } from '../../packages/webmaster-kit/rubros.ts';

const scope = inventory();
const portfolioSelected = scope.selected.some((app) => app.name === 'wm-portfolio');
const groups = getRubroGroups();

// Approved Spanish copy from the Soluciones explorer artboard, keyed by the
// canonical family id (the family keeps id "estetica"; Salud is its public key and label).
const families = [
  { key: 'concesionarios', id: 'concesionario', nombre: 'Concesionarios', subtitle: 'Stock, fichas y financiación' },
  { key: 'multiservicios', id: 'lavadero', nombre: 'Multiservicios', subtitle: 'Lavado, bar y reservas' },
  { key: 'salud', id: 'estetica', nombre: 'Salud', subtitle: 'Tratamientos y clases' },
  { key: 'institucional', id: 'universidad', nombre: 'Institucional y educativo', subtitle: 'Carreras, becas y admisión' },
  { key: 'inmobiliaria', id: 'inmobiliaria', nombre: 'Inmobiliaria', subtitle: 'Propiedades y visitas' },
  { key: 'estudios-profesionales', id: 'arquitectura', nombre: 'Estudios profesionales', subtitle: 'Obras y presupuestos' },
  { key: 'locales-y-tiendas', id: 'locales-y-tiendas', nombre: 'Locales y tiendas', subtitle: 'Catálogo y tienda online' },
];

function alphaOf(color) {
  if (/^rgba?\(/i.test(color)) {
    const parts = color.slice(color.indexOf('(') + 1, color.lastIndexOf(')')).split(/[\s,/]+/).filter(Boolean);
    return parts.length >= 4 ? Number(parts[3]) : 1;
  }
  const slash = color.match(/\/\s*([\d.]+%?)\s*\)/);
  if (slash) return slash[1].endsWith('%') ? Number(slash[1].slice(0, -1)) / 100 : Number(slash[1]);
  return 1;
}

async function center(element) {
  await element.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
}

test('rubro explorer renders one native group per family with subtitles, links and glass summaries', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);

  expect(groups.map((group) => group.id)).toEqual(families.map((family) => family.id));
  const explorer = page.locator('[data-wm-rubro-explorer]');
  await expect(explorer).toHaveCount(1);
  await expect(explorer).toBeVisible();
  await expect(explorer.locator('details[data-wm-rubro-grupo]')).toHaveCount(families.length);
  await expect(explorer.locator('[data-wm-rubro-card]')).toHaveCount(RUBROS.length);

  for (const family of families) {
    const familyGroup = groups.find((group) => group.id === family.id);
    expect(familyGroup, `${family.id}: canonical group`).toBeTruthy();
    const details = explorer.locator(`details[data-wm-rubro-grupo="${family.id}"]`);
    await expect(details).toHaveCount(1);
    await expect(details).toHaveAttribute('data-wm-rubro-grupo-section', family.id);
    await expect(details).toHaveAttribute('id', `grupo-${family.key}`);

    await expect(details).toHaveJSProperty('open', false);
    const summary = details.locator('summary');
    await expect(details.locator('summary > h2'), `${family.id}: valid heading structure`).toHaveCount(1);
    await expect(summary.getByRole('heading', { level: 2, name: family.nombre, exact: true })).toBeVisible();
    await expect(summary.getByText(family.subtitle, { exact: true })).toBeVisible();
    const chevron = summary.locator('svg');
    await expect(chevron, `${family.id}: chevron`).toHaveCount(1);
    await expect(chevron).toHaveAttribute('aria-hidden', 'true');

    for (const demo of familyGroup.demos) {
      const card = details.locator(`[data-wm-rubro-card="${demo.id}"]`);
      await expect(card, `${family.id}/${demo.id}: card`).toHaveCount(1);
      await expect(card).toHaveAttribute('data-wm-rubro-grupo', demo.rubroId);
      // The cover can also have a decorative SVG wordmark; the hero is the sole <img>.
      await expect(card.locator('img'), `${demo.id}: preview image`).toHaveCount(1);
      const link = card.locator(`a[href="${demo.demoUrl}"]`);
      await expect(link, `${demo.id}: demo link`).toHaveCount(1);
      await expect(link).toHaveAttribute('href', demo.demoUrl);
      await expect(link).toHaveAttribute('data-astro-reload', '');
    }
  }

  // No separator rules between groups (only each summary carries its own border).
  const separators = await explorer.evaluate((root) => {
    const edges = (node) => {
      const style = getComputedStyle(node);
      return { top: parseFloat(style.borderTopWidth), bottom: parseFloat(style.borderBottomWidth) };
    };
    return {
      root: edges(root),
      groups: [...root.querySelectorAll('details[data-wm-rubro-grupo]')].map(edges),
    };
  });
  expect(separators.root).toEqual({ top: 0, bottom: 0 });
  for (const edges of separators.groups) expect(edges).toEqual({ top: 0, bottom: 0 });

  const summary = explorer.locator('#grupo-concesionarios > summary');
  const style = await summary.evaluate((node) => {
    const computed = getComputedStyle(node);
    const details = node.closest('details');
    const body = details.querySelector('.rubro-explorer__body');
    const backdrop = (element) => {
      const value = getComputedStyle(element);
      return value.backdropFilter || value.webkitBackdropFilter || 'none';
    };
    return {
      backgroundColor: computed.backgroundColor,
      backdropFilter: backdrop(node),
      detailsBackdrop: backdrop(details),
      bodyBackdrop: body ? backdrop(body) : 'none',
      borderTopWidth: parseFloat(computed.borderTopWidth),
      borderTopStyle: computed.borderTopStyle,
      borderRadius: computed.borderTopLeftRadius,
      supportsBlur: CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)'),
    };
  });
  expect(style.borderTopWidth, 'summary 1px border').toBe(1);
  expect(style.borderTopStyle).toBe('solid');
  expect(style.borderRadius, 'radius from the radius token').not.toBe('0px');
  const cardRadius = await explorer.locator('[data-wm-rubro-card]').first().evaluate((node) => getComputedStyle(node).borderTopLeftRadius);
  expect(cardRadius, 'summary and card share a radius').toBe(style.borderRadius);
  if (style.supportsBlur) {
    expect(alphaOf(style.backgroundColor), 'translucent glass surface').toBeLessThan(1);
    expect(alphaOf(style.backgroundColor)).toBeGreaterThan(0);
    expect(style.backdropFilter, 'blur on the summary').toContain('blur');
  } else {
    expect(alphaOf(style.backgroundColor), 'solid glass fallback').toBe(1);
    expect(style.backdropFilter).toBe('none');
  }
  expect(style.detailsBackdrop, 'blur only on the summary').toBe('none');
  expect(style.bodyBackdrop, 'blur only on the summary').toBe('none');

  const contrast = await summary.evaluate((node, subtitle) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    const pixel = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = 'rgba(0, 0, 0, 0)';
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const alphaFrom = (color) => {
      const rgba = color.match(/^rgba?\(/i);
      if (rgba) {
        const parts = color.slice(color.indexOf('(') + 1, color.lastIndexOf(')')).split(/[\s,/]+/).filter(Boolean);
        return parts.length >= 4 ? Number(parts[3]) : 1;
      }
      const slash = color.match(/\/\s*([\d.]+%?)\s*\)/);
      if (slash) return slash[1].endsWith('%') ? Number(slash[1].slice(0, -1)) / 100 : Number(slash[1]);
      return 1;
    };
    const body = pixel(getComputedStyle(document.body).backgroundColor);
    const summaryColor = getComputedStyle(node).backgroundColor;
    const summaryPixel = pixel(summaryColor);
    const alpha = alphaFrom(summaryColor);
    const surface = [
      summaryPixel[0] * alpha + body[0] * (1 - alpha),
      summaryPixel[1] * alpha + body[1] * (1 - alpha),
      summaryPixel[2] * alpha + body[2] * (1 - alpha),
    ];
    const luminance = ([r, g, b]) => {
      const linear = (value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    };
    const ratio = (foreground) => {
      const values = [luminance(foreground), luminance(surface)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const name = node.querySelector('h2');
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let sub = null;
    while (walker.nextNode()) {
      if (walker.currentNode.textContent.trim() === subtitle) sub = walker.currentNode.parentElement;
    }
    if (!name || !sub) return null;
    const nameColor = pixel(getComputedStyle(name).color);
    const subColor = pixel(getComputedStyle(sub).color);
    return { name: ratio(nameColor), subtitle: ratio(subColor), surface, nameColor, subColor };
  }, families[0].subtitle);
  expect(contrast, 'name and subtitle elements resolved').not.toBeNull();
  expect(contrast.name, `nombre contrast ${JSON.stringify(contrast)}`).toBeGreaterThanOrEqual(4.5);
  expect(contrast.subtitle, `subtítulo contrast ${JSON.stringify(contrast)}`).toBeGreaterThanOrEqual(4.5);

  const typography = await summary.evaluate((node, subtitle) => {
    const sub = [...node.querySelectorAll('span')].find((element) => element.textContent?.trim() === subtitle);
    const cardHeading = node.closest('details')?.querySelector('[data-wm-rubro-card] h3');
    return {
      name: getComputedStyle(node.querySelector('h2')).fontFamily,
      subtitle: sub ? getComputedStyle(sub).fontFamily : '',
      cardHeading: cardHeading ? getComputedStyle(cardHeading).fontFamily : '',
    };
  }, families[0].subtitle);
  const sansFallback = /(?:ui-sans-serif|system-ui|sans-serif)\s*$/;
  expect(typography.name, `name typography ${typography.name}`).toMatch(sansFallback);
  expect(typography.subtitle, `subtitle typography ${typography.subtitle}`).toMatch(sansFallback);
  expect(typography.cardHeading, `card heading typography ${typography.cardHeading}`).toMatch(sansFallback);
});

test('rubro explorer summaries open by keyboard and rotate the chevron with reduced motion', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  const explorer = page.locator('[data-wm-rubro-explorer]');
  await expect(explorer).toHaveCount(1);

  for (const family of families) {
    const details = explorer.locator(`details[data-wm-rubro-grupo="${family.id}"]`);
    const summary = details.locator('summary');
    const chevron = summary.locator('svg');
    const firstCard = details.locator('[data-wm-rubro-card]').first();

    if (await details.evaluate((node) => node.open)) {
      await summary.focus();
      await expect(summary).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(details).toHaveJSProperty('open', false);
    }
    await expect(firstCard).toBeHidden();
    const closedTransform = await chevron.evaluate((node) => getComputedStyle(node).transform);
    await summary.blur();
    const neutralBorder = await summary.evaluate((node) => getComputedStyle(node).borderTopColor);

    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', true);
    await expect(firstCard).toBeVisible();
    await expect.poll(() => chevron.evaluate((node) => getComputedStyle(node).transform)).not.toBe(closedTransform);
    await expect(summary).toHaveCSS('transition-duration', '0s');
    await expect(chevron).toHaveCSS('transition-duration', '0s');
    const outline = await summary.evaluate((node) => {
      const style = getComputedStyle(node);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
    });
    expect(outline.style, `${family.id}: focus outline`).not.toBe('none');
    expect(outline.width).toBeGreaterThan(0);
    await expect(summary).not.toHaveCSS('border-top-color', neutralBorder);
  }
});

test('rubro deep link opens the matching family and scrolls it under the site header', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const target = 'estetica';
  expect((await page.goto(`/soluciones/?rubro=${target}`)).status()).toBe(200);
  const explorer = page.locator('[data-wm-rubro-explorer]');
  const details = explorer.locator(`details[data-wm-rubro-grupo="${target}"]`);
  await expect(details).toHaveJSProperty('open', true);
  await expect(details.getByRole('heading', { level: 2, name: 'Salud', exact: true })).toBeVisible();

  await expect(explorer.locator('details[open]')).toHaveCount(1);
  await expect(details.getByRole('link', { name: /Ver demo en vivo: Estética/ })).toBeVisible();
  expect(new URL(page.url()).searchParams.get('rubro')).toBe(target);

  await expect.poll(() => details.evaluate((node) => {
    const header = document.querySelector('[data-wm-header]');
    const top = node.getBoundingClientRect().top;
    const headerHeight = header ? header.offsetHeight : 0;
    return top >= headerHeight && top < window.innerHeight;
  }), 'deep link scrolls the group under the header').toBe(true);
  await expect(details.locator('summary')).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('without JavaScript native summaries close and reopen by keyboard and real click at 390px', async ({ browser, baseURL }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const origin = new URL(baseURL).origin;
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    await route.abort('blockedbyclient');
  });
  const page = await context.newPage();
  try {
    expect((await page.goto('/soluciones/')).status()).toBe(200);
    const details = page.locator('details[data-wm-rubro-grupo="concesionario"]');
    const summary = details.locator('summary');
    await expect(details).toHaveJSProperty('open', false);

    await center(summary);
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', true);
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', false);

    await center(summary);
    await summary.click();
    await expect(details).toHaveJSProperty('open', true);
    await center(summary);
    await summary.click();
    await expect(details).toHaveJSProperty('open', false);
    expect(new URL(page.url()).search).toBe('');
  } finally {
    await context.close();
  }
});

test('targeting a group anchor opens it and scrolls it under the header', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  const explorer = page.locator('[data-wm-rubro-explorer]');
  const target = 'arquitectura';
  const details = explorer.locator(`details[data-wm-rubro-grupo="${target}"]`);
  const summary = details.locator('summary');
  await center(summary);
  await summary.focus();
  await expect(summary).toBeFocused();
  if (await details.evaluate((node) => node.open)) await page.keyboard.press('Enter');
  await expect(details).toHaveJSProperty('open', false);

  await page.evaluate((id) => { window.location.hash = `#grupo-${id}`; }, target);
  await expect(details).toHaveJSProperty('open', true);
  await expect.poll(() => details.evaluate((node) => {
    const header = document.querySelector('[data-wm-header]');
    const top = node.getBoundingClientRect().top;
    const headerHeight = header ? header.offsetHeight : 0;
    return top >= headerHeight && top < window.innerHeight;
  }), 'anchor target scrolls the group under the header').toBe(true);
  await expect(summary).toBeInViewport();
});

test('Escape closes the selected family from its demo link, returns focus and supports Back', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  await page.goto('/soluciones/?rubro=salud#soluciones');
  const group = page.locator('#grupo-salud');
  const summary = group.locator('summary');
  const demo = group.getByRole('link', { name: /^Ver demo en vivo: Estética/ });
  await demo.press('Escape');
  await expect(summary).toBeFocused();
  await expect(demo).toBeHidden();
  await expect(page).toHaveURL('/soluciones/#soluciones');
  await page.goBack();
  await expect(demo).toBeVisible();
  await expect(page).toHaveURL('/soluciones/?rubro=salud#soluciones');
});

test('opening, switching and closing animate the panel height with ordinary motion', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/soluciones/');

  const [retail, health] = ['#grupo-locales-y-tiendas', '#grupo-salud'];
  const sizesAfterEnter = (trigger) => page.evaluate(async ({ trigger, retail, health }) => {
    const groups = [retail, health].map((selector) => document.querySelector(selector));
    const size = () => groups.map((group) =>
      group.getBoundingClientRect().height - group.querySelector('summary').getBoundingClientRect().height
    );
    const summary = document.querySelector(trigger + ' > summary');
    const frames = [size()];
    // Native <summary> dispatches click for keyboard activation as well.
    summary.click();
    const end = performance.now() + 400;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      frames.push(size());
    }
    return frames;
  }, { trigger, retail, health });
  const verifyMotion = (frames, panel, opening) => {
    const start = frames[0][panel];
    const end = frames.at(-1)[panel];
    expect(opening ? end - start : start - end).toBeGreaterThan(100);
    expect(frames.some((sizes) => sizes[panel] > Math.min(start, end) + 5 &&
      sizes[panel] < Math.max(start, end) - 5)).toBe(true);
  };
  verifyMotion(await sizesAfterEnter(retail), 0, true);
  const switching = await sizesAfterEnter(health);
  verifyMotion(switching, 0, false);
  verifyMotion(switching, 1, true);
  await expect(page.locator('#catalogue > details[open]')).toHaveAttribute('id', 'grupo-salud');
  verifyMotion(await sizesAfterEnter(health), 1, false);
  await expect(page.locator('#catalogue > details[open]')).toHaveCount(0);
});
