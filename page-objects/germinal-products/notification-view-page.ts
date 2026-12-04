import {
  ADDITIONAL_DETAILS_CARD,
  ARRIVAL_DETAILS_CARD,
  CONSIGNMENT_ADDRESSES,
  MAIN_IMPORT_REASON_CARD,
  ORIGIN_OF_IMPORT_CARD,
} from '@domain/animals/constants/consignment-addresses-page';
import { type Locator, type Page } from '@playwright/test';
import { pageLoadWait } from '@config/timeouts';
import { commodityCardTitle, speciesBlockHeading, type CommodityLine } from '@domain/animals/constants/commodity-lines';
import { GERMINAL_REVIEW } from '@domain/animals/constants/germinal-products-pages';
import { NotificationPage, type OpenViewOptions } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';
import { NOTIFICATION_REFERENCE_PATTERN, ViewHeader } from '@page-objects/shared/view-header';
import { rowByKey, valueOfTerm } from '@page-objects/shared/summary-list';

const SPECIES_BLOCK_SELECTOR = '[id^="species-block-"]';

const reviewHeadingText = 'Review your notification';
const resubmitHeadingText = 'Review before re-submitting';

export class GerminalProductsNotificationViewPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'notification-view');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  readonly viewHeader = new ViewHeader(this.page);

  get heading(): Locator {
    const reviewHeadings = [NOTIFICATION_REFERENCE_PATTERN, reviewHeadingText, resubmitHeadingText].join('|');
    return this.page.getByRole('main').getByRole('heading', { level: 1, name: new RegExp(`^(${reviewHeadings})$`) });
  }

  get continueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue' });
  }

  changeLink(name: string | RegExp): Locator {
    return this.page.getByRole('link', { name });
  }

  summaryCard(name: string): Locator {
    return this.page.locator('.govuk-summary-card').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  get whatAreYouImportingCard(): Locator {
    return this.summaryCard('What are you importing?');
  }

  get addressesCard(): Locator {
    return this.summaryCard(CONSIGNMENT_ADDRESSES);
  }

  get originOfImportCard(): Locator {
    return this.summaryCard(ORIGIN_OF_IMPORT_CARD);
  }

  get mainImportReasonCard(): Locator {
    return this.summaryCard(MAIN_IMPORT_REASON_CARD);
  }

  get additionalDetailsCard(): Locator {
    return this.summaryCard(ADDITIONAL_DETAILS_CARD);
  }

  get arrivalDetailsCard(): Locator {
    return this.summaryCard(ARRIVAL_DETAILS_CARD);
  }

  commodityCard(line: CommodityLine): Locator {
    return this.summaryCard(commodityCardTitle(line));
  }

  get commodityDetailsHeaderLinks(): Locator {
    return this.summaryCard(GERMINAL_REVIEW.commodityDetailsCard).locator('.govuk-summary-card__title-wrapper').getByRole('link');
  }

  get temperatureChangeLink(): Locator {
    return this.summaryCard(GERMINAL_REVIEW.commodityDetailsCard).locator('.govuk-summary-list__actions').getByRole('link');
  }

  get whatAreYouImportingSpecies(): Locator {
    return this.summaryValue(this.whatAreYouImportingCard, 'Species');
  }

  changeCommodityLink(line: CommodityLine): Locator {
    return this.changeLink(`Change commodity ${commodityCardTitle(line)}`);
  }

  get commodityCardTitles(): Locator {
    return this.page
      .locator('.govuk-summary-card')
      .filter({ has: this.page.locator(SPECIES_BLOCK_SELECTOR) })
      .locator('.govuk-summary-card__title');
  }

  speciesBlock(line: CommodityLine): Locator {
    return this.commodityCard(line)
      .locator(SPECIES_BLOCK_SELECTOR)
      .filter({ has: this.page.getByRole('heading', { name: speciesBlockHeading(line), exact: true }) });
  }

  async speciesBlockId(line: CommodityLine): Promise<string> {
    const id = await this.speciesBlock(line).getAttribute('id');
    if (id === null) {
      throw new Error('The species block has no id to link to');
    }
    return id;
  }

  identificationDetails(line: CommodityLine): Locator {
    return this.speciesBlock(line).locator(`h5:text-is("${GERMINAL_REVIEW.identificationHeading}") ~ dl`);
  }

  speciesBlockHeadingsInCommodityCardOf(line: CommodityLine): Locator {
    return this.commodityCard(line).locator(SPECIES_BLOCK_SELECTOR).getByRole('heading', { level: 4 });
  }

  documentCard(position: number): Locator {
    return this.summaryCard(`Document ${position}`);
  }

  async openRefused(referenceNumber: string): Promise<void> {
    await this.navigateToService(`${this.expectedUrl(referenceNumber)}?refused=1`);
    await this.completeSignInIfRequested();
    await this.heading.waitFor(pageLoadWait);
  }

  summaryValue(card: Locator, key: string): Locator {
    return valueOfTerm(card, key);
  }

  summaryKeys(card: Locator): Locator {
    return card.getByRole('term');
  }

  get regionOfOriginCode(): Locator {
    return this.summaryValue(this.originOfImportCard, 'Region of origin code');
  }

  partyRow(card: string, role: string): Locator {
    return rowByKey(this.summaryCard(card), role);
  }

  editPartyDetails(card: string, role: string): Locator {
    return this.partyRow(card, role).getByRole('link', { name: 'Edit details' });
  }

  cardLinks(card: string): Locator {
    return this.summaryCard(card).getByRole('link');
  }

  cardSubsection(card: string, heading: string): Locator {
    return this.summaryCard(card).locator(`h4:text-is("${heading}") + dl`);
  }

  partyError(card: string, role: string): Locator {
    return this.partyRow(card, role).getByRole('definition').first();
  }

  async open(referenceNumber: string, { attemptSignIn = true, waitForReview = true, ...identity }: OpenViewOptions = {}): Promise<void> {
    await super.open(referenceNumber, { attemptSignIn, ...identity });
    if (attemptSignIn && waitForReview) {
      await this.heading.waitFor(pageLoadWait);
    }
  }
}
