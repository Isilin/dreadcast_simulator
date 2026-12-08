import { expect, test, type Page } from '@playwright/test';

import { openWorkbench } from './workbench';

/**
 * The account switcher of the previews, on the local API. The test accounts
 * are shared by every test: these only read them.
 */
const switchTo = async (page: Page, account: string) => {
  await page.getByRole('button', { name: 'Comptes de test' }).click();
  const dialog = page.getByRole('dialog', { name: 'Comptes de test' });
  await dialog.getByRole('button', { name: new RegExp(`^${account}`) }).click();
  await expect(dialog).toBeHidden();
};

test('signs in as each profile, then out', async ({ page }) => {
  await openWorkbench(page);
  await expect(page.getByRole('button', { name: 'Connexion' })).toBeVisible();

  await switchTo(page, 'Inscrit gratuit');
  await expect(
    page.getByRole('button', { name: 'Compte de Inscrit gratuit' }),
  ).toBeVisible();
  await expect(page.getByText('5/5')).toBeVisible();

  await switchTo(page, 'Abonné 1 an');
  await expect(
    page.getByRole('button', { name: 'Compte de Abonné 1 an' }),
  ).toBeVisible();
  await page.goto('/communaute');
  await expect(page.getByText('Orc frappeur au corps à corps')).toBeVisible();

  await switchTo(page, 'Visiteur');
  await expect(page.getByRole('button', { name: 'Connexion' })).toBeVisible();
});

test('marks the account signed in', async ({ page }) => {
  await openWorkbench(page);
  await switchTo(page, 'Admin test');

  await page.getByRole('button', { name: 'Comptes de test' }).click();
  const dialog = page.getByRole('dialog', { name: 'Comptes de test' });
  await expect(
    dialog.getByRole('button', { name: /^Admin test/ }),
  ).toHaveAttribute('aria-current', 'true');
});
