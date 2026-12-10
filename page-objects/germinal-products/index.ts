import { type Page } from '@playwright/test';
import { GerminalProductsAccompanyingDocumentsPage } from '@page-objects/germinal-products/accompanying-documents-page';
import { GerminalProductsArrivalDetailsPage } from '@page-objects/germinal-products/arrival-details-page';
import { GerminalProductsCommercialTransporterPage } from '@page-objects/germinal-products/commercial-transporter-page';
import { GerminalProductsPrivateTransporterPage } from '@page-objects/germinal-products/private-transporter-page';
import { GerminalProductsTransitedCountriesPage } from '@page-objects/germinal-products/transited-countries-page';
import { GerminalProductsTransporterAddPage } from '@page-objects/germinal-products/transporter-add-page';
import { GerminalProductsTransporterPage } from '@page-objects/germinal-products/transporter-page';
import { GerminalProductsConsignmentDetailsPage } from '@page-objects/germinal-products/consignment-details-page';
import { GerminalProductsCommoditySelectionPage } from '@page-objects/germinal-products/commodity-selection-page';
import { GerminalProductsIdentificationPage } from '@page-objects/germinal-products/identification-page';
import { GerminalProductsImportReasonPage } from '@page-objects/germinal-products/import-reason-page';
import { GerminalProductsAddressesPage } from '@page-objects/germinal-products/addresses-page';
import { GerminalProductsDashboardPage } from '@page-objects/germinal-products/dashboard-page';
import { GerminalProductsOriginOfImportPage } from '@page-objects/germinal-products/origin-of-import-page';
import { GerminalProductsConfirmationPage } from '@page-objects/germinal-products/confirmation-page';
import { GerminalProductsDeclarationPage } from '@page-objects/germinal-products/declaration-page';
import { GerminalProductsDeleteDocumentPage } from '@page-objects/germinal-products/delete-document-page';
import { GerminalProductsDeleteNotificationPage } from '@page-objects/germinal-products/delete-notification-page';
import { GerminalProductsNotificationAmendPage } from '@page-objects/germinal-products/notification-amend-page';
import { GerminalProductsNotificationCancelAmendPage } from '@page-objects/germinal-products/notification-cancel-amend-page';
import { GerminalProductsNotificationViewPage } from '@page-objects/germinal-products/notification-view-page';
import { GerminalProductsOverviewPage } from '@page-objects/germinal-products/overview-page';
import { GerminalProductsPartyPickerPage } from '@page-objects/germinal-products/party-picker-page';

export function createGerminalProductsPages(page: Page) {
  return {
    dashboard: new GerminalProductsDashboardPage(page),
    overview: new GerminalProductsOverviewPage(page),
    notificationView: new GerminalProductsNotificationViewPage(page),
    notificationAmend: new GerminalProductsNotificationAmendPage(page),
    notificationCancelAmend: new GerminalProductsNotificationCancelAmendPage(page),
    deleteDocument: (uploadId: string) => new GerminalProductsDeleteDocumentPage(page, uploadId),
    deleteNotification: new GerminalProductsDeleteNotificationPage(page),
    declaration: new GerminalProductsDeclarationPage(page),
    confirmation: new GerminalProductsConfirmationPage(page),
    originOfImport: new GerminalProductsOriginOfImportPage(page),
    commoditySelection: new GerminalProductsCommoditySelectionPage(page),
    consignmentDetails: new GerminalProductsConsignmentDetailsPage(page),
    identification: new GerminalProductsIdentificationPage(page),
    importReason: new GerminalProductsImportReasonPage(page),
    addresses: new GerminalProductsAddressesPage(page),
    arrivalDetails: new GerminalProductsArrivalDetailsPage(page),
    transitedCountries: new GerminalProductsTransitedCountriesPage(page),
    transporter: new GerminalProductsTransporterPage(page),
    transporterAdd: new GerminalProductsTransporterAddPage(page),
    commercialTransporter: new GerminalProductsCommercialTransporterPage(page),
    privateTransporter: new GerminalProductsPrivateTransporterPage(page),
    accompanyingDocuments: new GerminalProductsAccompanyingDocumentsPage(page),
    consignorSelection: new GerminalProductsPartyPickerPage(page, 'consignors/select', 'Consignor'),
    destinationSelection: new GerminalProductsPartyPickerPage(page, 'destinations/select', 'Place of destination'),
    placeOfOriginSelection: new GerminalProductsPartyPickerPage(page, 'place-of-origin/select', 'Place of origin'),
    consigneeSelection: new GerminalProductsPartyPickerPage(page, 'consignees/select', 'Consignee'),
    importerSelection: new GerminalProductsPartyPickerPage(page, 'importers/select', 'Importer'),
  };
}

export type GerminalProductsPages = ReturnType<typeof createGerminalProductsPages>;
