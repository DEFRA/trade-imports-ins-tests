import { Locator } from '@playwright/test';
import { BasePage, type OpenOptions } from '@page-objects/shared/base-page';

export class InsAdministrationDashboardPage extends BasePage {
  readonly expectedUrl = '/';

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Home' });
  }

  get linkSignOut(): Locator {
    return this.page.getByRole('link', { name: 'Sign out' });
  }

  get btnAnimalNotifications(): Locator {
    return this.page.getByRole('button', { name: 'Animal notifications', exact: true });
  }

  get btnPlantNotifications(): Locator {
    return this.page.getByRole('button', { name: 'Plant notifications', exact: true });
  }

  get btnOutboxEvents(): Locator {
    return this.page.getByRole('button', { name: 'Outbox events' });
  }

  get btnDlqProcess(): Locator {
    return this.page.getByRole('button', { name: 'DLQ process' });
  }

  async open({ attemptSignIn = true, ...identity }: OpenOptions = {}): Promise<void> {
    await this.navigateToAdminPortal(this.expectedUrl);
    await this.signInWhenRequested(attemptSignIn, identity);

    if (attemptSignIn) {
      // The auth stub can fail under concurrent load. If we don't land on the
      // dashboard within a short grace period, retry the whole auth flow once.
      try {
        await this.heading.waitFor({ state: 'visible', timeout: 5000 });
      } catch {
        console.warn('Auth retry triggered — initial sign-in did not land on dashboard within 5s');
        await this.page.goto('/');
        await this.signInWhenRequested(true);
      }
    }
  }
}
