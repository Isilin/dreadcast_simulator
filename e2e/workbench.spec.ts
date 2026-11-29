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
  await expect(page.getByTitle(/^Équiper .+ sur Torse$/).first()).toBeVisible();
  await expect(catalogueCards(page).first()).toBeVisible();
});
