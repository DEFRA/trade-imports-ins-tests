import { type Locator, type Page } from '@playwright/test';
import { rowByKey } from '@page-objects/shared/summary-list';

export const deleteNotificationHeading = (page: Page): Locator =>
  page.getByRole('heading', { level: 1, name: 'Delete this notification?' });

export const deleteNotificationConfirm = (page: Page): Locator => page.getByRole('button', { name: 'Yes, delete', exact: true });

export const deleteNotificationSentence = (page: Page): Locator =>
  page.getByText('Confirm that you want to delete this notification.', { exact: true });

export const deleteNotificationWarning = (page: Page): Locator => page.getByText('This action cannot be undone.', { exact: true });

export const deleteNotificationCancelLink = (page: Page): Locator => page.getByRole('link', { name: 'No, cancel', exact: true });

export const deleteNotificationSummaryRow = (page: Page, key: string): Locator => rowByKey(page, key);
