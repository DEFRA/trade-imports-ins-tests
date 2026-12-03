import { test, WCAG_STANDARD } from '@fixtures/a11y';
import { ObjectId } from 'mongodb';

test.describe(`Accessibility (admin) ${WCAG_STANDARD.name}`, { tag: '@a11y' }, () => {
  test('each admin page has no accessibility violations when validation errors are shown', async ({
    insAdministrationNavigation,
    insAdministrationPages,
    runA11yScan,
  }) => {
    await test.step('Admin notifications delete with an unknown reference', async () => {
      await insAdministrationNavigation.toAnimalNotifications();
      const invalidReference = `EXIST.NON.2026.${new ObjectId().toString()}`;
      await insAdministrationPages.notifications.inputReferenceNumber.fill(invalidReference);
      await insAdministrationPages.notifications.deleteByReferenceNumber();
      await insAdministrationPages.notifications.btnConfirm.click();
      await runA11yScan();
    });
  });
});
