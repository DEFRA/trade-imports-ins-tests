import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import {
  paragraphFollowing,
  paragraphUnderResultsHeading,
  pickerAddressCell,
  pickerAddressCellText,
  pickerAddressRadio,
  pickerAddressRow,
  pickerResultRows,
  pickerResultRowsOutsideCountry,
  pickerLastCell,
  pickerNoMatchesMessage,
  pickerResultsGroup,
  pickerResultsHeading,
  pickerSearchBox,
  pickerSearchButton,
  pickerSearchRow,
} from '@page-objects/germinal-products/address-picker-results';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsPartyPickerPage extends NotificationPage {
  constructor(
    page: Page,
    slug: string,
    readonly expectedHeading: string,
  ) {
    super(page, slug);
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: this.expectedHeading });
  }

  get headingRow(): Locator {
    return this.heading.locator('xpath=ancestor::*[contains(@class, "govuk-grid-row")][1]');
  }

  get headingRowParts(): Locator {
    return this.headingRow.locator('.govuk-caption-l, h1, a, button');
  }

  get descriptionUnderHeading(): Locator {
    return paragraphFollowing(this.headingRow);
  }

  get resultsHeading(): Locator {
    return pickerResultsHeading(this.page);
  }

  get resultsSummary(): Locator {
    return paragraphUnderResultsHeading(this.page);
  }

  get resultsGroup(): Locator {
    return pickerResultsGroup(this.page);
  }

  party(name: string): Locator {
    return pickerAddressRadio(this.page, name);
  }

  partyRow(name: string): Locator {
    return pickerAddressRow(this.page, name);
  }

  partyAddressCell(name: string): Locator {
    return pickerAddressCell(this.page, name);
  }

  get listedRows(): Locator {
    return pickerResultRows(this.page);
  }

  listedRowsOutsideCountry(countryLabel: string): Locator {
    return pickerResultRowsOutsideCountry(this.page, countryLabel);
  }

  partyAddressCellText(name: string): Promise<string> {
    return pickerAddressCellText(this.page, name);
  }

  partyViewLink(name: string): Locator {
    return this.partyRow(name).getByRole('link', { name: `View ${name}`, exact: true });
  }

  partyActionCell(name: string): Locator {
    return pickerLastCell(this.page, name);
  }

  get noMatchesMessage(): Locator {
    return pickerNoMatchesMessage(this.page);
  }

  get listedParties(): Locator {
    return this.resultsGroup.getByRole('radio');
  }

  async listedPartyIds(): Promise<string[]> {
    return Promise.all((await this.listedParties.all()).map((party) => party.inputValue()));
  }

  get checkedParties(): Locator {
    return this.resultsGroup.getByRole('radio', { checked: true });
  }

  get searchBox(): Locator {
    return pickerSearchBox(this.page);
  }

  get searchRow(): Locator {
    return pickerSearchRow(this.page);
  }

  get searchButton(): Locator {
    return pickerSearchButton(this.page);
  }

  get addNewAddress(): Locator {
    return this.page.getByRole('button', { name: 'Add a new address' });
  }

  async search(term: string): Promise<void> {
    await this.page.waitForLoadState('load');
    await this.searchBox.fill(term);
    await Promise.all([this.page.waitForEvent('load'), this.searchButton.click()]);
  }

  async select(name: string): Promise<void> {
    await this.search(name);
    await this.party(name).check();
  }

  /** Ticks the named party's radio, then re-searches to commit it. */
  async selectAndCommit(name: string): Promise<void> {
    await this.select(name);
    await this.search(name);
  }
}
