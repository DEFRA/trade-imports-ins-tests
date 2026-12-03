import { AnimalsDeleteNotificationPage } from '@page-objects/animals/delete-notification-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsDeleteNotificationPage extends AnimalsDeleteNotificationPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }
}
