import { expect, test } from '@playwright/test';

import { catalogueCards, openWorkbench, selectSlot, slot } from './workbench';

test('a slot clicked after the drug slot shows the equipment again', async ({
  page,
}) => {
  await openWorkbench(page);

  await page
    .getByRole('button', { name: 'Sélectionner l’emplacement drogue' })
    .click();
  await expect(page.getByRole('tab', { name: 'Drogues' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await selectSlot(page, 'Torse');

  await expect(page.getByRole('tab', { name: 'Équipement' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await expect(
    slot(page, 'Torse').getByRole('button', { name: 'Sélectionner Torse' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', { name: /Équiper sur Torse$/ }).first(),
  ).toBeVisible();
  await expect(catalogueCards(page).first()).toBeVisible();
});

test('equips an item from the catalogue by keyboard', async ({ page }) => {
  await openWorkbench(page);
  await selectSlot(page, 'Tête');

  // Enter on a card equips it, as a click does: no keyboard drag in between.
  const card = page.getByRole('button', { name: /Équiper sur Tête$/ }).first();
  await card.focus();
  await page.keyboard.press('Enter');

  await expect(slot(page, 'Tête')).not.toContainText('Aucun équipement');
});

test('takes back a removed item with its undo', async ({ page }) => {
  await openWorkbench(page);
  await selectSlot(page, 'Torse');
  await page
    .getByRole('button', { name: /Équiper sur Torse$/ })
    .first()
    .click();
  const torse = slot(page, 'Torse');
  await expect(torse).not.toContainText('Aucun équipement');
  const equipped = (await torse.textContent()) ?? '';

  await torse.getByRole('button', { name: /^Retirer / }).click();
  await expect(torse).toContainText('Aucun équipement');

  await page.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(torse).toHaveText(equipped);
});

test('takes back a replaced item with Ctrl+Z', async ({ page }) => {
  await openWorkbench(page);
  await selectSlot(page, 'Tête');
  const cards = page.getByRole('button', { name: /Équiper sur Tête$/ });
  await cards.nth(0).click();
  const tete = slot(page, 'Tête');
  await expect(tete).not.toContainText('Aucun équipement');
  const first = (await tete.textContent()) ?? '';

  await cards.nth(1).click();
  await expect(page.getByText(/^Remplacé : /)).toBeVisible();
  await expect(tete).not.toHaveText(first);

  await page.keyboard.press('ControlOrMeta+z');
  await expect(tete).toHaveText(first);
});
