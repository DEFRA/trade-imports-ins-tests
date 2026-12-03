import { AnimalsNotificationCancelAmendPage } from '@page-objects/animals/notification-cancel-amend-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsNotificationCancelAmendPage extends AnimalsNotificationCancelAmendPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
