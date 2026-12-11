import { escapeRegex } from '@page-objects/shared/escape-regex';
import { test, expect } from '@fixtures';
import { COLD_START } from '@fixtures/auth-state';

test.use({ storageState: COLD_START });

test.describe('Authentication (ins)', { tag: '@defra-id-sign-in' }, () => {
  test.beforeEach(async ({ animalsJourney, insPages }) => {
    await animalsJourney.toSignIn((attemptSignIn) => insPages.addressBookAddressType.open({ attemptSignIn }));
  });

  test('lands on the sign in page when opening a page past the address book landing page', async ({ pages }) => {
    await expect(pages.page).toHaveURL(pages.governmentGatewaySignIn.expectedUrl);
    await expect(pages.governmentGatewaySignIn.heading).toBeVisible();
  });

  test('allows signing into a page past the address book landing page', async ({ pages, insPages }) => {
    await pages.governmentGatewaySignIn.signIn();
    await expect(pages.page).toHaveURL(new RegExp(`${escapeRegex(insPages.addressBookAddressType.expectedUrl)}$`));
    await expect(insPages.addressBookAddressType.heading).toBeVisible();
  });
});
