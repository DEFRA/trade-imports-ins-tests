import { BasePage } from '@page-objects/shared/base-page';

export class InsAuthNextSignInStart extends BasePage {
  async open(): Promise<void> {
    const signInStartPath = '/auth/next/sign-in';
    await this.navigateToRoutingProxy(signInStartPath);
  }
}
