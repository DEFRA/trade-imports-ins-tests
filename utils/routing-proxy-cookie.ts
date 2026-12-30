import { type BrowserContext, type Cookie } from '@playwright/test';
import { getRoutingProxyBaseUrl } from '@config/service-base-urls';

export const routingProxyCookie = async (context: BrowserContext, name: string): Promise<Cookie | undefined> => {
  const cookies = await context.cookies(getRoutingProxyBaseUrl());
  return cookies.find((cookie) => cookie.name === name);
};
