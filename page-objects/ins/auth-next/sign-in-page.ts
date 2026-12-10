import { getRoutingProxyBaseUrl } from '@config/service-base-urls';
import { BasePage } from '@page-objects/shared/base-page';

/** The INS front door's sign-in through the auth service, reached through the routing proxy. */
export class InsAuthNextSignInPage extends BasePage {
  readonly expectedUrl = '/auth/next/sign-in';

  async open(): Promise<void> {
    await this.page.goto(`${getRoutingProxyBaseUrl()}${this.expectedUrl}`);
  }
}
