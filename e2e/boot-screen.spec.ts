import { expect, test } from '@playwright/test';

/**
 * The grid connection screen (index.html, src/boot). Automated browsers skip
 * it unless the URL forces it with ?boot, so the other tests never wait.
 */
const screen = (page: import('@playwright/test').Page) => page.locator('#boot');

test('plays its readout, then gives way to the workbench', async ({ page }) => {
  await page.goto('/?boot');

  await expect(screen(page)).toBeVisible();
  await expect(screen(page)).toContainText('Connexion à la grille Impériale');
  await expect(screen(page)).toContainText('GLACE active');
  // The mobile browser bar wears the film's black meanwhile.
  const browserBar = page.locator('meta[name="theme-color"]');
  await expect(browserBar).toHaveAttribute('content', '#090a06');

  // It leaves on its own once the app is on screen, in a few seconds.
  await expect(screen(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('html')).not.toHaveAttribute('data-boot');
  await expect(page.getByRole('main')).toBeVisible();
  await expect(browserBar).toHaveAttribute('content', '#0ea5e9');
});

test('a key skips it', async ({ page }) => {
  // ?boot=hold keeps it until a click or a key.
  await page.goto('/?boot=hold');
  await expect(screen(page)).toBeVisible();

  // A modifier alone, as in a shortcut being typed, does not.
  await page.keyboard.press('Shift');
  await expect(screen(page)).not.toHaveAttribute('data-state', 'leaving');

  await page.keyboard.press('Escape');

  // The exit lasts about a second.
  await expect(screen(page)).toHaveCount(0, { timeout: 3000 });
  await expect(page.getByRole('main')).toBeVisible();
});

test('plays the short reconnection, gone in a moment', async ({ page }) => {
  await page.goto('/?boot=short');

  await expect(page.locator('html')).toHaveAttribute('data-boot', 'short');
  await expect(screen(page)).toHaveCount(0, { timeout: 3000 });
  await expect(page.getByRole('main')).toBeVisible();
});

test('stays away under automation without ?boot', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('main')).toBeVisible();
  await expect(screen(page)).toHaveCount(0);
});
