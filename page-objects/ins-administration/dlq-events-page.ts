import { Locator } from '@playwright/test';
import { BasePage, type OpenOptions } from '@page-objects/shared/base-page';

export class InsAdministrationDlqEventsPage extends BasePage {
  readonly expectedUrl = '/animals/dlq-events';

  async open({ attemptSignIn = true, ...identity }: OpenOptions = {}): Promise<void> {
    await this.navigateToAdminPortal(this.expectedUrl);
    await this.signInWhenRequested(attemptSignIn, identity);
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'DLQ process' });
  }

  get emptyQueueMessage(): Locator {
    return this.page.getByText('There are no messages on the dead-letter queue.', { exact: true });
  }

  get tableRows(): Locator {
    return this.page.getByRole('table').locator('tbody tr');
  }

  rowContainingMessageId(messageId: string): Locator {
    return this.tableRows.filter({ hasText: messageId });
  }

  get btnReplayAll(): Locator {
    return this.page.getByRole('button', { name: 'Replay all', exact: true });
  }

  get btnDeleteAll(): Locator {
    return this.page.getByRole('button', { name: 'Delete all', exact: true });
  }

  get btnConfirmDeleteAll(): Locator {
    return this.page.getByRole('button', { name: 'Confirm delete all', exact: true });
  }

  get deleteAllDialog(): Locator {
    return this.page.getByRole('dialog', { name: /delete all messages/i });
  }
}
