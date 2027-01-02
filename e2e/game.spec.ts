import { expect, test, type Page } from '@playwright/test';

async function selectLowQualityAndWaitForReady(page: Page): Promise<void> {
  await page.getByLabel('QUALITY').selectOption('low');
  await expect(page.getByText('PHYSICS READY', { exact: true })).toBeVisible();
}

async function openReadyGame(page: Page): Promise<void> {
  await page.goto('/?debugPerf=1');
  await selectLowQualityAndWaitForReady(page);
  await expect(page.locator('canvas')).toBeVisible();
}

test('home, garage purchase, upgrade and local save survive reload', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await openReadyGame(page);
  await expect(page.getByRole('heading', { name: /OWN THE NIGHT/i })).toBeVisible();

  await page.getByRole('button', { name: /ENTER GARAGE/i }).click();
  await expect(page.getByRole('heading', { name: /YOUR GARAGE/i })).toBeVisible();

  const garage = page.locator('.event-panel');
  await expect(garage.getByRole('button', { name: /ROOKIE NIGHT RUN/i })).toBeEnabled();
  await expect(garage.getByRole('button', { name: /MIDNIGHT SPRINT/i })).toBeDisabled();
  await expect(garage.getByRole('button', { name: /PINK CITY GRAND PRIX/i })).toBeDisabled();

  const powertrain = page.locator('.upgrade-row').filter({ hasText: 'POWERTRAIN' });
  await powertrain.getByRole('button', { name: /UPGRADE · 260 CR/i }).click();
  await expect(powertrain.locator('[aria-label="Level 1 of 3"]')).toBeVisible();
  await expect(page.locator('.career-stat-strip')).toContainText('90');

  await page.reload();
  await selectLowQualityAndWaitForReady(page);
  await page.getByRole('button', { name: /ENTER GARAGE/i }).click();
  await expect(page.getByRole('heading', { name: /YOUR GARAGE/i })).toBeVisible();
  await expect(page.locator('.career-stat-strip')).toContainText('90');
  await expect(
    page.locator('.upgrade-row').filter({ hasText: 'POWERTRAIN' }).locator('[aria-label="Level 1 of 3"]'),
  ).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test('race screen exposes rivals, timer and explicit race controls', async ({ page }) => {
  // SwiftShader software rendering makes desktop pointer-stability checks much slower than a real GPU.
  // Keep every assertion and interaction; allow this UI smoke test a bounded 90-second budget.
  test.setTimeout(90_000);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await openReadyGame(page);
  await page.getByRole('button', { name: 'QUICK RACE' }).click();

  const raceHud = page.getByRole('region', { name: 'Race and driving telemetry' });
  await expect(raceHud).toBeVisible();
  await expect(raceHud.getByRole('timer', { name: 'Elapsed race time' })).toHaveAttribute('aria-live', 'off');
  await expect(page.getByText('NOVA', { exact: true })).toBeVisible();
  await expect(page.getByText('PULSE', { exact: true })).toBeVisible();
  await expect(page.getByText('APEX', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'RESET · R' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'CAMERA · C' })).toBeVisible();

  await page.getByRole('button', { name: 'AUDIO · ON' }).click();
  await expect(page.getByRole('button', { name: 'AUDIO · OFF' })).toBeVisible();

  const resetButton = page.getByRole('button', { name: 'RESET · R' });
  await resetButton.focus();
  await resetButton.press('Enter');
  await expect(page.getByText('CROSS THE START LINE TO BEGIN', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'EXIT RACE' }).click();
  await expect(page.getByRole('heading', { name: /OWN THE NIGHT/i })).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test('opt-in renderer probe reports frame and renderer counters during a race', async ({ page }) => {
  await openReadyGame(page);
  await page.getByRole('button', { name: 'QUICK RACE' }).click();

  await expect.poll(async () => page.evaluate(() => {
    const perf = (window as Window & { __NEON_DRIVE_PERF__?: {
      sampleCount: number;
      averageFrameTimeMs: number;
      p95FrameTimeMs: number;
      drawCalls: number;
      triangles: number;
      geometries: number;
      textures: number;
    } }).__NEON_DRIVE_PERF__;
    return Boolean(perf && perf.sampleCount >= 5);
  }), { timeout: 20_000 }).toBe(true);

  const metrics = await page.evaluate(() => {
    const perf = (window as Window & { __NEON_DRIVE_PERF__?: Record<string, number> }).__NEON_DRIVE_PERF__;
    return perf ?? null;
  });
  expect(metrics).not.toBeNull();
  expect(metrics?.averageFrameTimeMs).toBeGreaterThan(0);
  expect(metrics?.p95FrameTimeMs).toBeGreaterThan(0);
  expect(metrics?.drawCalls).toBeGreaterThan(0);
  expect(metrics?.triangles).toBeGreaterThan(0);
  expect(metrics?.geometries).toBeGreaterThan(0);
  expect(metrics?.textures).toBeGreaterThanOrEqual(0);

  await test.info().attach('neon-drive-renderer-metrics.json', {
    body: JSON.stringify(metrics, null, 2),
    contentType: 'application/json',
  });
});

test('operating-system reduced-motion preference initializes the setting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await selectLowQualityAndWaitForReady(page);
  await expect(page.getByRole('checkbox', { name: /REDUCED MOTION/i })).toBeChecked();
});
