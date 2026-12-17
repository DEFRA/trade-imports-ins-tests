import { SET_BASES } from '@page-objects/shared/sets';

import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

test.use({ storageState: COLD_START });

test.describe('Authentication', { tag: '@defra-id-sign-in' }, () => {
  test.beforeEach(async ({ animalsJourney, animalsPages }) => {
    await animalsJourney.toSignIn((attemptSignIn) => animalsPages.dashboard.open({ attemptSignIn }));
  });

  test('lands on the sign in page when opening the notification dashboard', async ({ pages }) => {
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });

  test('allows signing into the notification dashboard', { tag: ['@smoke', '@cross-browser'] }, async ({ pages, animalsPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(animalsPages.dashboard.expectedUrl);
    await expect(animalsPages.dashboard.heading).toBeVisible();
  });

  test('displays an error message when signing in with invalid user id', async ({ pages }) => {
    await pages.governmentGatewaySignIn.signIn({ userId: 'invalid' });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.errorSummary).toContainText(
      'Enter a valid 10-digit customer reference number (CRN) and password',
    );
  });

  test('displays an error message when signing in with invalid password', async ({ pages }) => {
    await pages.governmentGatewaySignIn.signIn({ password: 'invalid' });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.errorSummary).toContainText(
      'Enter a valid 10-digit customer reference number (CRN) and password',
    );
  });

  test('redirects the service root to the default set’s dashboard', async ({ pages, animalsPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await pages.page.goto('/');
    await expect(pages.page).toHaveURL(SET_BASES.liveAnimals);
    await expect(animalsPages.dashboard.heading).toBeVisible();
  });

  test('allows signing out after signing in', async ({ pages, animalsPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(animalsPages.dashboard.linkSignOut).toHaveAttribute('href', pages.signOut.path);
    await animalsPages.dashboard.linkSignOut.click();
    await expect(pages.page).toHaveURL(pages.signOut.expectedUrl);
    await expect(pages.signOut.heading).toBeVisible();
  });

  test('does not display the signed in user after signing in', async ({ pages, animalsPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(animalsPages.dashboard.expectedUrl);
    await expect(animalsPages.dashboard.heading).toBeVisible();
    await expect(animalsPages.dashboard.user()).toHaveCount(0);
  });

  test('lands on the sign in page when reopening the notification dashboard after sign out', async ({ pages, animalsPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await animalsPages.dashboard.linkSignOut.click();
    await pages.signOut.heading.waitFor();
    await animalsPages.dashboard.open({ attemptSignIn: false });
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });

  test.describe('Origin of the import (unauthenticated entry)', () => {
    let referenceNumber: string;

    test.beforeEach(async ({ pages, animalsPages }) => {
      await pages.governmentGatewaySignIn.signIn();
      await animalsPages.dashboard.btnCreateNewNotification.click();
      referenceNumber = animalsPages.originOfImport.referenceNumberFromUrl();
      await animalsPages.originOfImport.country.choose('France');
      await animalsPages.originOfImport.radioRequiresOriginCode('No').check();
      await animalsPages.originOfImport.saveAndContinue.click();
      const journeyCookies = (await pages.page.context().cookies()).filter(({ name }) => name.startsWith('liveAnimals'));
      await pages.page.context().clearCookies();
      await pages.page.context().addCookies(journeyCookies);
      await animalsPages.originOfImport.open(referenceNumber, { attemptSignIn: false });
    });

    test('lands on the sign in page when opening a page further in the journey', async ({ pages }) => {
      await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
      await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
    });

    test('allows signing into a page further in the journey', async ({ pages, animalsPages }) => {
      await pages.governmentGatewaySignIn.signIn();
      await expect(pages.page).toHaveURL(new RegExp(`${SET_BASES.liveAnimals}/notifications/${referenceNumber}/origin$`));
      await expect(animalsPages.originOfImport.heading).toBeVisible();
    });
  });
});
