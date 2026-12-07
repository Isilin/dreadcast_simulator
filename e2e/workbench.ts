import { expect, type Page } from '@playwright/test';

/** API of the end-to-end run (playwright.config.ts). */
export const API_URL = 'http://localhost:3101';

export interface Account {
  dreadcastId: string;
  name: string;
  /** Session cookie opened by the local API (dc-auth is never reached). */
  token: string;
}

/** A fresh player on the local API: tests never share builds. */
export const createAccount = async (
  page: Page,
  { subscriber = false } = {},
): Promise<Account> => {
  const response = await page.request.post(
    `${API_URL}/__local/accounts${subscriber ? '?subscriber=1' : ''}`,
  );
  expect(response.ok()).toBe(true);
  return (await response.json()) as Account;
};

/**
 * Signs in as dc-auth's callback would: the session cookie, then a reload
 * (the sign-in always comes back to a fresh page).
 */
export const signIn = async (page: Page, { token }: Account) => {
  await page.context().addCookies([
    {
      name: 'dc_session',
      value: token,
      domain: 'localhost',
      path: '/api',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    },
  ]);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^Compte de / })).toBeVisible();
};

export const openWorkbench = async (page: Page) => {
  await page.goto('/');
  await expect(catalogueCards(page).first()).toBeVisible();
};

/** Cards of the catalogue panel (items, kits or drugs, by its filter). */
export const catalogueCards = (page: Page) =>
  page
    .getByRole('complementary', { name: 'Catalogue du build' })
    .locator('button[data-catalogue-index]');

export const selectSlot = (page: Page, label: string) =>
  page
    .getByRole('button', { name: `Sélectionner ${label}`, exact: true })
    .click();

export const slot = (page: Page, label: string) =>
  page.getByRole('region', { name: `Emplacement ${label}`, exact: true });

/** Equips the first item the catalogue offers for a slot of the board. */
export const equipFirstItem = async (page: Page, label: string) => {
  await selectSlot(page, label);
  await page
    .getByRole('button', { name: new RegExp(`Équiper sur ${label}$`) })
    .first()
    .click();
  await expect(slot(page, label)).not.toContainText('Aucun équipement');
};

export const activateFirstDrug = async (page: Page) => {
  await page
    .getByRole('button', { name: 'Sélectionner l’emplacement drogue' })
    .click();
  await catalogueCards(page).first().click();
  await expect(slot(page, 'drogue')).not.toContainText('Aucune drogue active');
};

export const renameBuild = async (page: Page, name: string) => {
  const input = page.getByRole('textbox', { name: 'Nom du build' });
  await input.fill(name);
  await input.press('Enter');
};

/** Implants sit in the catalogue, next to the equipment and the drugs. */
export const addFirstImplantLevel = async (page: Page) => {
  await page.getByRole('tab', { name: 'Implants' }).click();
  await page
    .getByRole('button', { name: /^Ajouter un niveau de / })
    .first()
    .click();
  await page.getByRole('tab', { name: 'Équipement' }).click();
};

/**
 * What the workbench shows: every slot, the drug, the build name and the
 * final statistics (they add up the items, the implants and the drug). The
 * stats are the base, bonus and total cells of every line: the names never
 * change, and the difference an edit highlights for a moment sits by them.
 */
export const boardSummary = async (page: Page) => ({
  name: await page.getByRole('textbox', { name: 'Nom du build' }).inputValue(),
  slots: await page
    .getByRole('region', { name: /^Emplacement / })
    .allInnerTexts(),
  stats: await page
    .getByRole('region', { name: 'Statistiques', exact: true })
    .locator('tbody td')
    .allInnerTexts(),
});

/** Builds of the signed-in account, as the API stores them. */
export const accountBuilds = async (page: Page) => {
  const response = await page.request.get('/api/builds');
  expect(response.ok()).toBe(true);
  return (await response.json()) as Array<{
    slot: number;
    snapshot: Record<string, unknown>;
  }>;
};

/** Last save of the active slot landed: its time replaces "Pas encore enregistré". */
export const expectSaved = async (page: Page) => {
  const status = page.getByRole('contentinfo').getByRole('tabpanel');
  await expect(status).toContainText(/Enregistré .*\d{2}:\d{2}/);
  await expect(status).not.toContainText('Non sauvegardé');
};
