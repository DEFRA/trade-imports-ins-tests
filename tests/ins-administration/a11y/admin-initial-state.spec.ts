import { test, WCAG_STANDARD } from '@fixtures/a11y';

test.describe(`Accessibility (admin) ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('each admin page has no accessibility violations on initial load', async ({
    insAdministrationNavigation,
    insAdministrationPages,
    runA11yScan,
  }) => {
    await test.step('Admin dashboard', async () => {
      await insAdministrationNavigation.toAdminDashboard();
      await insAdministrationPages.dashboard.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Admin notifications', async () => {
      await insAdministrationPages.dashboard.btnAnimalNotifications.click();
      await insAdministrationPages.notifications.heading.waitFor();
      await runA11yScan();
    });

    await test.step('Admin outbox events', async () => {
      await insAdministrationNavigation.toOutboxEvents();
      await insAdministrationPages.outboxEvents.heading.waitFor();
      await runA11yScan();
    });

    // DLQ page still in progress.
    // await test.step('Admin DLQ events', async () => {
    //   await insAdministrationNavigation.toDlqEvents();
    //   await insAdministrationPages.dlqEvents.heading.waitFor();
    //   await runA11yScan();
    // });
  });
});
