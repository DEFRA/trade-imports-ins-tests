import { type Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';
import { valueOfTerm } from '@page-objects/shared/summary-list';

export class AdminSessionPage extends BasePage {
  readonly expectedUrl = '/administration/next/session';

  async open(): Promise<void> {
    await this.navigateToRoutingProxy(this.expectedUrl);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Your session', exact: true });
  }

  private get main(): Locator {
    return this.page.getByRole('main');
  }

  get name(): Locator {
    return valueOfTerm(this.main, 'Name');
  }

  get organisation(): Locator {
    return valueOfTerm(this.main, 'Organisation');
  }

  get roles(): Locator {
    return valueOfTerm(this.main, 'Roles');
  }

  get lastSeen(): Locator {
    return valueOfTerm(this.main, 'Last seen');
  }

  async lastSeenAt(): Promise<number> {
    return Date.parse((await this.lastSeen.innerText()).trim());
  }
}
