import { type Page } from '@playwright/test';
import { IdmStubSignInPage } from '@page-objects/shared/auth/idm-stub-sign-in-page';
import { OrganisationPickerPage } from '@page-objects/shared/auth/organisation-picker-page';
import { SignInErrorPage } from '@page-objects/shared/auth/sign-in-error-page';
import { GovernmentGatewaySignInPage } from '@page-objects/shared/auth/government-gateway-sign-in-page';
import { SignOutPage } from '@page-objects/shared/auth/sign-out-page';

export function createSharedPages(page: Page) {
  return {
    page,
    governmentGatewaySignIn: new GovernmentGatewaySignInPage(page),
    signInError: new SignInErrorPage(page),
    signOut: new SignOutPage(page),
    organisationPicker: new OrganisationPickerPage(page),
    idmStubSignIn: new IdmStubSignInPage(page),
  };
}

export type SharedPages = ReturnType<typeof createSharedPages>;
