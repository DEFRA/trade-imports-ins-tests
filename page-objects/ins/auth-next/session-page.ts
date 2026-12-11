import { type Locator } from '@playwright/test';
import { BasePage } from '@page-objects/shared/base-page';
import { valueOfTerm } from '@page-objects/shared/summary-list';

export class InsAuthNextSessionPage extends BasePage {
  readonly path = '/administration/next/session';

  async open(): Promise<void> {
    await this.navigateToRoutingProxy(this.path);
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Your session', exact: true });
  }

  private get summary(): Locator {
    return this.page.locator('.govuk-summary-list');
  }

  get name(): Locator {
    return valueOfTerm(this.summary, 'Name');
  }

  get organisation(): Locator {
    return valueOfTerm(this.summary, 'Organisation');
  }

  get roles(): Locator {
    return valueOfTerm(this.summary, 'Roles');
  }

  get lastSeen(): Locator {
    return valueOfTerm(this.summary, 'Last seen');
  }

  async lastSeenAt(): Promise<number> {
    return Date.parse((await this.lastSeen.innerText()).trim());
  }
}
