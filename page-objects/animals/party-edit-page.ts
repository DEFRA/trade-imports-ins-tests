import { NotificationPage } from '@page-objects/shared/base-page';
import { withPartyEditForm } from '@page-objects/animals/party-edit-form';

export class AnimalsPartyEditPage extends withPartyEditForm(NotificationPage) {}
