import { test, expect, hydrate } from './browser.mjs';
import { inventory } from './inventory.mjs';
import { RUBROS, getRubroGroups } from '../../packages/webmaster-kit/rubros.ts';

const scope = inventory();
const portfolioSelected = scope.selected.some((app) => app.name === 'wm-portfolio');
const groups = getRubroGroups();

// Approved Spanish copy from the Soluciones explorer artboard, keyed by the
// canonical family id (the family keeps id "estetica"; only its label changes).
const families = [
  { id: 'concesionario', nombre: 'Concesionarios', subtitle: 'Gestiona tu salón, agenda test-drives, visitas y muestras.' },
  { id: 'lavadero', nombre: 'Multiservicios', subtitle: 'Ofrecé tus productos y servicios con valor agregado y un toque distintivo.' },
  { id: 'estetica', nombre: 'Salud', subtitle: 'Gestiona y automatiza la agenda para tratamientos y sesiones, turnos profesionales y prestaciones de salud' },
  { id: 'universidad', nombre: 'Institucional y educativo', subtitle: 'Muestra la institución de manera única, presenta tu oferta académica y de servicios, acompaña en el on-boarding online' },
  { id: 'inmobiliaria', nombre: 'Inmobiliaria', subtitle: 'Publicá tus propiedades con fichas, recorridos fotográficos y asoleamiento 3D.' },
  { id: 'arquitectura', nombre: 'Estudios profesionales', subtitle: 'Presenta tus proyectos, arma tu portfolio, gestiona y automatiza turnos, consultas y presupuestos.' },
  { id: 'locales-y-tiendas', nombre: 'Locales y tiendas', subtitle: 'Ofrecé tu catálogo digital y tu tienda online con stock, envío o retiro y checkout.' },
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
  expect((await page.goto('/demos/')).status()).toBe(200);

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
    await expect(details).toHaveAttribute('id', `grupo-${family.id}`);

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
      expect(await card.locator('video[poster], img').count(), `${demo.id}: poster or image`).toBeGreaterThan(0);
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

  const summary = explorer.locator('summary').first();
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
  expect((await page.goto('/demos/')).status()).toBe(200);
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
  }
});

test('rubro deep link opens the matching family and scrolls it under the site header', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const target = 'estetica';
  expect((await page.goto(`/demos/?rubro=${target}`)).status()).toBe(200);
  const explorer = page.locator('[data-wm-rubro-explorer]');
  const details = explorer.locator(`details[data-wm-rubro-grupo="${target}"]`);
  await expect(details).toHaveJSProperty('open', true);
  await expect(details.getByRole('heading', { level: 2, name: 'Salud', exact: true })).toBeVisible();

  const chip = page.getByRole('button', { name: 'Estética', exact: true });
  await hydrate(chip);
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wm-rubro-card]').filter({ visible: true })).toHaveCount(1);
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

test('selecting a filter reopens its family and Todas opens every group while manual toggles still work', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/demos/')).status()).toBe(200);
  const filter = page.getByRole('group', { name: 'Filtrar soluciones por industria' });
  const chip = filter.getByRole('button', { name: 'Estética', exact: true });
  await hydrate(chip);
  const explorer = page.locator('[data-wm-rubro-explorer]');
  const details = explorer.locator('details[data-wm-rubro-grupo="estetica"]');
  const summary = details.locator('summary');
  const card = details.locator('[data-wm-rubro-card="estetica"]');

  // Manual real click closes the group; selecting its filter must reopen it.
  await expect(details).toHaveJSProperty('open', true);
  await center(summary);
  await summary.click();
  await expect(details).toHaveJSProperty('open', false);
  await expect(card).toBeHidden();
  await chip.click();
  await expect(page).toHaveURL(/\?rubro=estetica$/);
  await expect(page.locator('[data-wm-filter-live]')).toHaveText('Mostrando 1 solución: Estética.');
  await expect(details).toHaveJSProperty('open', true);
  await expect(card).toBeVisible();

  // A manual toggle after filtering must stay closed (no forced reopen).
  await center(summary);
  await summary.click();
  await expect(details).toHaveJSProperty('open', false);
  await page.waitForTimeout(150);
  await expect(details).toHaveJSProperty('open', false);

  // Todas/reset announces all and opens every group again.
  await filter.getByRole('button', { name: /^Todas/ }).click();
  await expect(page.locator('[data-wm-filter-live]')).toHaveText('Mostrando las 11 soluciones por industria.');
  await expect(explorer.locator('details[data-wm-rubro-grupo][open]')).toHaveCount(families.length);
  await expect(page.locator('[data-wm-rubro-card]').filter({ visible: true })).toHaveCount(RUBROS.length);
  expect(new URL(page.url()).searchParams.get('rubro')).toBeNull();

  // Another family follows the same behavior.
  const other = explorer.locator('details[data-wm-rubro-grupo="arquitectura"]');
  await center(other.locator('summary'));
  await other.locator('summary').click();
  await expect(other).toHaveJSProperty('open', false);
  await filter.getByRole('button', { name: 'Estudios profesionales', exact: true }).click();
  await expect(page.locator('[data-wm-filter-live]')).toHaveText('Mostrando 2 soluciones: Estudios profesionales.');
  await expect(other).toHaveJSProperty('open', true);
  await expect(page.locator('[data-wm-rubro-card]').filter({ visible: true })).toHaveCount(2);
});

test('without JavaScript native summaries close and reopen by keyboard and real click at 390px', async ({ browser }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const origin = 'http://127.0.0.1:4173';
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    await route.abort('blockedbyclient');
  });
  const page = await context.newPage();
  try {
    expect((await page.goto('/demos/')).status()).toBe(200);
    const details = page.locator('details[data-wm-rubro-grupo="concesionario"]');
    const summary = details.locator('summary');
    await expect(details).toHaveJSProperty('open', true);

    await center(summary);
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', false);
    await page.keyboard.press('Enter');
    await expect(details).toHaveJSProperty('open', true);

    await center(summary);
    await summary.click();
    await expect(details).toHaveJSProperty('open', false);
    await center(summary);
    await summary.click();
    await expect(details).toHaveJSProperty('open', true);
    expect(new URL(page.url()).search).toBe('');
  } finally {
    await context.close();
  }
});

test('targeting a group anchor opens it and scrolls it under the header', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/demos/')).status()).toBe(200);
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
