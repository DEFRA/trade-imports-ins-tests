import { type Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';

/** The IDM stub's own sign-in page, which asks only for an email address or CRN. */
export class IdmStubSignInPage extends BasePage {
  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Sign in', exact: true });
  }

  get inputEmailAddressOrCrn(): Locator {
    return this.page.getByLabel('Email address or CRN');
  }

  get btnSignIn(): Locator {
    return this.page.getByRole('button', { name: 'Sign in', exact: true });
  }

  async signInAs(email: string): Promise<void> {
    await this.heading.waitFor();
    await this.inputEmailAddressOrCrn.fill(email);
    await this.btnSignIn.click();
  }
}
