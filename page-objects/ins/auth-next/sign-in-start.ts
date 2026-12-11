import { BasePage } from '@page-objects/shared/base-page';

export class InsAuthNextSignInStart extends BasePage {
  async open(query: { relationshipId?: string } = {}): Promise<void> {
    const signInStartPath = '/auth/next/sign-in';
    const search = new URLSearchParams(query).toString();
    await this.navigateToRoutingProxy(search ? `${signInStartPath}?${search}` : signInStartPath);
  }
}
