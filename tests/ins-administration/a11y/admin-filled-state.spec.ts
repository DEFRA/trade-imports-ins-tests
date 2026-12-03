import { test, WCAG_STANDARD } from '@fixtures/a11y';

const REFERENCE_NUMBER_WITH_NO_EVENTS = 'GBN-AG-00-000000';

test.describe(`Accessibility (admin) ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('each admin page has no accessibility violations after user input', async ({
    animalsSeededJourney,
    journeyContext,
    insAdministrationNavigation,
    insAdministrationPages,
    runA11yScan,
  }) => {
    await animalsSeededJourney.createSubmittedNotification();
    const { referenceNumber } = journeyContext;

    await test.step('Admin notifications', async () => {
      await insAdministrationNavigation.toAnimalNotifications();
      await insAdministrationPages.notifications.inputReferenceNumber.fill(referenceNumber);
      await insAdministrationPages.notifications.checkBoxSelectAll.check();
      await runA11yScan();
    });

    await test.step('Admin notifications delete confirmation', async () => {
      await insAdministrationPages.notifications.checkBoxSelectAll.uncheck();
      await insAdministrationPages.notifications.deleteByReferenceNumber();
      await runA11yScan();
    });

    // Outbox-events search results and replay are not scanned: that page's DLQ status check 502s while the DLQ is unstable.

    await test.step('Admin outbox events with no results', async () => {
      await insAdministrationNavigation.toOutboxEvents(REFERENCE_NUMBER_WITH_NO_EVENTS);
      await insAdministrationPages.outboxEvents.emptyStateMessage.waitFor();
      await runA11yScan();
    });
  });
});
