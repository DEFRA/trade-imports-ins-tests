import { type Cookie } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';
import { getRoutingProxyBaseUrl } from '@config/service-base-urls';

export class InsAuthNextSignInStart extends BasePage {
  readonly path = '/auth/next/sign-in';

  async open(query: { relationshipId?: string } = {}): Promise<void> {
    const search = new URLSearchParams(query).toString();
    await this.navigateToRoutingProxy(search ? `${this.path}?${search}` : this.path);
  }

  async routingProxyCookie(name: string): Promise<Cookie | undefined> {
    const cookies = await this.page.context().cookies(getRoutingProxyBaseUrl());
    return cookies.find((cookie) => cookie.name === name);
  }
}
