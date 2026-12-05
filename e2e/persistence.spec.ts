import { expect, test, type Page } from '@playwright/test';

import {
  accountBuilds,
  activateFirstDrug,
  addFirstImplantLevel,
  boardSummary,
  createAccount,
  equipFirstItem,
  expectSaved,
  openWorkbench,
  renameBuild,
  signIn,
  slot,
} from './workbench';

/** Builds a little of everything: four items, a drug, an implant, a name. */
const fillBuild = async (page: Page) => {
  for (const label of ['Tête', 'Torse', 'Jambes', 'Pieds']) {
    await equipFirstItem(page, label);
  }
  await activateFirstDrug(page);
  await addFirstImplantLevel(page);
  await renameBuild(page, 'Tank PvP');
};

test.describe('guest', () => {
  test('keeps the whole build after a reload', async ({ page }) => {
    await openWorkbench(page);
    await fillBuild(page);
    await expectSaved(page);
    const before = await boardSummary(page);

    await page.reload();

    await expect.poll(() => boardSummary(page)).toEqual(before);
  });
});

test.describe('account', () => {
  test('keeps every edit made while slow saves are in flight', async ({
    page,
  }) => {
    await signIn(page, await createAccount(page));
    await openWorkbench(page);
    // Every save takes 800 ms: the next edits land while it is in flight.
    await page.route('**/api/builds', async (route) => {
      if (route.request().method() === 'PUT') {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
      await route.continue();
    });

    await fillBuild(page);
    const before = await boardSummary(page);
    // Nothing reverted on screen by the answers of the earlier saves.
    await page.waitForTimeout(3_000);
    expect(await boardSummary(page)).toEqual(before);
    await expectSaved(page);

    await page.reload();

    await expect.poll(() => boardSummary(page)).toEqual(before);
    const builds = await accountBuilds(page);
    expect(builds).toHaveLength(1);
    expect(builds[0].snapshot.name).toBe('Tank PvP');
  });

  test('saves nothing over the builds it could not load', async ({ page }) => {
    await signIn(page, await createAccount(page));
    await openWorkbench(page);
    await equipFirstItem(page, 'Tête');
    await expectSaved(page);
    const saved = await boardSummary(page);

    let failLoads = true;
    const puts: string[] = [];
    await page.route('**/api/builds', async (route) => {
      const method = route.request().method();
      if (method === 'PUT') puts.push(route.request().url());
      if (method === 'GET' && failLoads) {
        await route.fulfill({ status: 500, json: { error: 'boom' } });
        return;
      }
      await route.continue();
    });

    await page.reload();
    await expect(page.getByRole('alert')).toContainText('Builds non chargés');
    await equipFirstItem(page, 'Torse');
    await page.waitForTimeout(1_000);
    expect(puts).toEqual([]);

    failLoads = false;
    await page.getByRole('button', { name: 'Réessayer' }).click();

    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect.poll(() => boardSummary(page)).toEqual(saved);
  });

  test('shows a failed save and saves it again on retry', async ({ page }) => {
    await signIn(page, await createAccount(page));
    await openWorkbench(page);
    let failSaves = true;
    await page.route('**/api/builds', async (route) => {
      if (route.request().method() === 'PUT' && failSaves) {
        await route.fulfill({ status: 500, json: { error: 'boom' } });
        return;
      }
      await route.continue();
    });

    await equipFirstItem(page, 'Tête');
    await expect(page.getByRole('alert')).toContainText('Non sauvegardé');

    failSaves = false;
    await page.getByRole('button', { name: 'Réessayer' }).click();

    await expectSaved(page);
    expect(await accountBuilds(page)).toHaveLength(1);
  });

  test('shows the existing builds only, and opens the next one with +', async ({
    page,
  }) => {
    await signIn(page, await createAccount(page));
    await openWorkbench(page);

    await expect(page.getByRole('tab', { name: /^Build \d+$/ })).toHaveCount(1);
    await expect(page.getByText('0/5')).toBeVisible();

    await equipFirstItem(page, 'Tête');
    await expectSaved(page);
    await expect(page.getByText('1/5')).toBeVisible();

    await page.getByRole('button', { name: 'Nouveau build' }).click();

    await expect(page.getByRole('tab', { name: 'Build 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('opens a new build with + for a subscriber', async ({ page }) => {
    await signIn(page, await createAccount(page, { subscriber: true }));
    await openWorkbench(page);
    await equipFirstItem(page, 'Tête');
    await expectSaved(page);

    // The builds only: no empty or disabled placeholders.
    await expect(page.getByRole('tab', { name: /^Build \d+$/ })).toHaveCount(1);

    await page.getByRole('button', { name: 'Nouveau build' }).click();

    await expect(page.getByRole('tab', { name: 'Build 2' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(slot(page, 'Tête')).toContainText('Aucun équipement');
  });

  test('explains the sign-in before the + leaves a guest workbench', async ({
    page,
  }) => {
    await openWorkbench(page);
    await page.getByRole('button', { name: 'Nouveau build' }).click();

    await expect(page.getByText('Garder plusieurs builds')).toBeVisible();
    await page.getByRole('button', { name: 'Fermer', exact: true }).click();
    await expect(page.getByText('Garder plusieurs builds')).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe('guest build at sign in', () => {
  test('becomes the first build of an empty account', async ({ page }) => {
    const account = await createAccount(page);
    await openWorkbench(page);
    await equipFirstItem(page, 'Tête');
    await expectSaved(page);
    const guestBuild = await boardSummary(page);

    await signIn(page, account);
    await openWorkbench(page);

    await expect.poll(() => boardSummary(page)).toEqual(guestBuild);
    expect(await accountBuilds(page)).toHaveLength(1);
  });

  test('joins an account that has room after its builds', async ({
    page,
    browser,
  }) => {
    const account = await createAccount(page);
    const owner = await browser.newPage();
    await signIn(owner, account);
    await openWorkbench(owner);
    await equipFirstItem(owner, 'Tête');
    await expectSaved(owner);
    await owner.close();

    await openWorkbench(page);
    await equipFirstItem(page, 'Pieds');
    await expectSaved(page);
    const guestBuild = await boardSummary(page);

    await signIn(page, account);
    await openWorkbench(page);
    await expect(
      page.getByText('Votre build invité est gardé dans votre compte'),
    ).toBeVisible();
    await page.getByRole('tab', { name: 'Build 2', exact: true }).click();

    await expect
      .poll(() => boardSummary(page))
      .toEqual({
        ...guestBuild,
        name: 'Build 2',
      });
    expect(await accountBuilds(page)).toHaveLength(2);
  });

  test('is dropped when the free account is full', async ({
    page,
    browser,
  }) => {
    const account = await createAccount(page);

    // Five builds in the account, made in another browser.
    const owner = await browser.newPage();
    await signIn(owner, account);
    await openWorkbench(owner);
    await equipFirstItem(owner, 'Tête');
    await expectSaved(owner);
    const [first] = await accountBuilds(owner);
    for (const slotNumber of [2, 3, 4, 5]) {
      const response = await owner.request.put('/api/builds', {
        data: {
          slot: slotNumber,
          snapshot: { ...first.snapshot, name: `Build ${slotNumber}` },
        },
      });
      expect(response.ok()).toBe(true);
    }
    await owner.close();

    await openWorkbench(page);
    await equipFirstItem(page, 'Pieds');
    await expectSaved(page);

    await signIn(page, account);
    await openWorkbench(page);

    await expect(page.getByRole('tab', { name: 'Build 5' })).toBeEnabled();
    await expect(
      page.getByText('n’a pas pu rejoindre votre compte : il a déjà 5 builds'),
    ).toBeVisible();
    expect(await accountBuilds(page)).toHaveLength(5);
    expect(
      await page.evaluate(() => localStorage.getItem('dreadcast.builds.v3')),
    ).toBeNull();
  });
});
