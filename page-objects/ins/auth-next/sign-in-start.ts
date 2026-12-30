import { BasePage } from '@page-objects/shared/base-page';

export class InsAuthNextSignInStart extends BasePage {
  readonly path = '/auth/next/sign-in';

  async open(query: { relationshipId?: string } = {}): Promise<void> {
    const search = new URLSearchParams(query).toString();
    await this.navigateToRoutingProxy(search ? `${this.path}?${search}` : this.path);
  }
}
