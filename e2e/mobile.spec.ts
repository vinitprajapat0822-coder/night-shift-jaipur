import { expect, test } from '@playwright/test';

test('mobile garage and race controls stay within the viewport', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('PHYSICS READY', { exact: true })).toBeVisible();
  await page.getByLabel('QUALITY').selectOption('low');

  await page.getByRole('button', { name: /ENTER GARAGE/i }).click();
  await expect(page.getByRole('heading', { name: /YOUR GARAGE/i })).toBeVisible();

  const garageOverflow = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(garageOverflow.scrollWidth).toBeLessThanOrEqual(garageOverflow.width + 1);

  await page.getByRole('button', { name: 'BACK' }).click();
  await page.getByRole('button', { name: 'QUICK RACE' }).click();

  const accelerate = page.getByRole('button', { name: 'Accelerate' });
  const brake = page.getByRole('button', { name: 'Brake and reverse' });
  const steerLeft = page.getByRole('button', { name: 'Steer left' });
  const steerRight = page.getByRole('button', { name: 'Steer right' });
  await expect(accelerate).toBeVisible();
  await expect(brake).toBeVisible();
  await expect(steerLeft).toBeVisible();
  await expect(steerRight).toBeVisible();

  const controlBounds = await Promise.all([accelerate, brake, steerLeft, steerRight].map(async (control) => (
    control.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.x,
        y: rect.y,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      };
    })
  )));
  for (const bounds of controlBounds) {
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(361);
    expect(bounds.bottom).toBeLessThanOrEqual(801);
  }

  const raceOverflow = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(raceOverflow.scrollWidth).toBeLessThanOrEqual(raceOverflow.width + 1);
});
