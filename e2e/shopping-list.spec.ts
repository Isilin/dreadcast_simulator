import { expect, test, type Page } from '@playwright/test';

import {
  catalogueCards,
  createAccount,
  equipFirstItem,
  openWorkbench,
  signIn,
  slot,
} from './workbench';

const LOCKED_NAME = 'Liste de courses : réservé aux abonnés';

const openLockedPopover = async (page: Page) => {
  await page.getByRole('button', { name: LOCKED_NAME }).click();
  const popover = page.getByRole('dialog', { name: 'Liste de courses' });
  await expect(popover).toContainText('Réservé aux abonnés');
  await expect(
    popover.getByRole('link', { name: 'Voir l’abonnement' }),
  ).toBeVisible();
  return popover;
};

test('locks the shopping list for a guest and a member', async ({ page }) => {
  await openWorkbench(page);
  const guestPopover = await openLockedPopover(page);
  await expect(
    guestPopover.getByRole('link', { name: 'Se connecter' }),
  ).toBeVisible();

  await signIn(page, await createAccount(page));
  const memberPopover = await openLockedPopover(page);
  await expect(
    memberPopover.getByRole('link', { name: 'Se connecter' }),
  ).toBeHidden();
  await memberPopover.getByRole('link', { name: 'Voir l’abonnement' }).click();
  await expect(page).toHaveURL(/\/subscription$/);
});

test('copies the kits of the build for a subscriber', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signIn(page, await createAccount(page, { subscriber: true }));
  const openButton = page.getByRole('button', {
    name: 'Liste de courses',
    exact: true,
  });
  const dialog = page.getByRole('dialog', { name: 'Liste de courses' });

  await openButton.click();
  await expect(dialog).toContainText('Ce build n’a pas encore de kit');
  await dialog.getByRole('button', { name: 'Fermer' }).click();

  await equipFirstItem(page, 'Tête');
  await slot(page, 'Tête')
    .getByRole('button', { name: /Kits sur Tête/ })
    .click();
  await catalogueCards(page).first().click();
  await page
    .getByRole('button', { name: "Retour au poste d'équipement" })
    .click();

  await openButton.click();
  await expect(dialog.getByRole('textbox')).toHaveValue(
    /^Liste de kits : .+\n\nTête\n- 1 x .+$/,
  );
  await dialog.getByRole('button', { name: 'Copier la liste' }).click();
  await expect(
    dialog.getByRole('button', { name: 'Liste copiée' }),
  ).toBeVisible();
  const copied = await page.evaluate<string>('navigator.clipboard.readText()');
  // The Windows clipboard gives the line breaks back as CRLF.
  expect(copied.replaceAll('\r\n', '\n')).toBe(
    await dialog.getByRole('textbox').inputValue(),
  );
});
