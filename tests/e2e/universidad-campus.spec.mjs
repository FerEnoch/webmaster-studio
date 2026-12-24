import { expect, test } from '@playwright/test';

const base = '/demos/universidad/';

async function expectPhoto(page, file) {
  const photo = page.getByRole('figure', { name: 'Fotografías del campus' }).getByRole('img');
  await expect(photo).toHaveAccessibleName(/\S+/);
  await expect.poll(() => photo.evaluate((img) =>
    img.complete && img.naturalWidth > 0 ? img.currentSrc : '',
  )).toMatch(new RegExp(`${base}images/campus/${file}-(720|1440)\\.webp$`));
}

test('each campus shows its own photo, degree links and visit information', async ({ page }) => {
  await page.goto(base);
  await expectPhoto(page, 'galeria');
  const hero = page.getByRole('figure', { name: 'Fotografías del campus' });
  const frame = await hero.boundingBox();
  expect(frame.width).toBe(page.viewportSize().width);
  expect(frame.height).toBeGreaterThan(page.viewportSize().height / 2);
  for (const [name, file, degree] of [
    ['Norte', 'lectura', 'ingenieria-software'],
    ['Centro', 'diseno', 'diseno-grafico'],
    ['Sur', 'auditorio', 'administracion-finanzas'],
  ]) {
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expectPhoto(page, file);
    await expect(page.getByRole('link', { name: /Consultar visita/ })).toHaveAttribute(
      'href', `${base}admision/?carrera=${degree}#admision`,
    );
    await expect(page.locator(`a[href="${base}carreras/?carrera=${degree}#buscador"]`).first()).toBeVisible();
  }
  await page.getByRole('button', { name: 'Vista general' }).click();
  await expectPhoto(page, 'galeria');
  await expect(page.getByRole('link', { name: /Consultar visita/ })).toHaveCount(0);
});

test('the guided visit follows all five photographs and preserves the itinerary', async ({ page }) => {
  await page.goto(`${base}campus/`);
  await expectPhoto(page, 'entrada');
  for (const [file, minutes] of [
    ['plaza', 10], ['laboratorio', 30], ['clase', 55], ['biblioteca', 70], ['comedor', 90],
  ]) {
    await page.getByRole('button', { name: /Iniciar recorrido|Siguiente/ }).click();
    await expectPhoto(page, file);
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', String(minutes));
  }
  await page.getByRole('button', { name: 'Reiniciar' }).click();
  await expectPhoto(page, 'entrada');
  await page.getByRole('button', { name: /Clase de muestra/ }).click();
  await expectPhoto(page, 'clase');
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expectPhoto(page, 'laboratorio');
  await expect(page.getByRole('link', { name: /Consultar agenda de visitas/ })).toBeVisible();
});
