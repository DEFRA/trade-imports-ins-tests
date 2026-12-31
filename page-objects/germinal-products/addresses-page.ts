import { GERMINAL_ADDRESSES_HEADING } from '@domain/germinal-products/constants/germinal-products-pages';
import { type Locator, type Page } from '@playwright/test';
import { NotificationPage } from '@page-objects/shared/base-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export type PartyRole = 'Consignor' | 'Place of destination' | 'Place of origin' | 'Consignee' | 'Importer';

const ADD_LINK_BY_ROLE: Record<PartyRole, string> = {
  Consignor: 'Add a consignor',
  'Place of destination': 'Add a place of destination',
  'Place of origin': 'Add a place of origin',
  Consignee: 'Add a consignee',
  Importer: 'Add an importer',
};

const SAME_AS_LABEL_BY_ROLE: Partial<Record<PartyRole, string>> = {
  Consignor: 'Same as place of origin',
  Importer: 'Same as consignee',
  'Place of destination': 'Same as consignee',
};

export type AddressTextParts = {
  name: string;
  addressLine1: string;
  townOrCity: string;
  postcode: string;
  country: string;
};

export class GerminalProductsAddressesPage extends NotificationPage {
  constructor(page: Page) {
    super(page, 'addresses');
  }

  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  static expectedAddressText({ name, addressLine1, townOrCity, postcode, country }: AddressTextParts): string {
    return `${name} ${addressLine1} ${townOrCity}, ${postcode}, ${country}`;
  }

  static addLinkName(role: PartyRole): string {
    return ADD_LINK_BY_ROLE[role];
  }

  static sameAsLabel(role: PartyRole): string {
    const label = SAME_AS_LABEL_BY_ROLE[role];
    if (!label) {
      throw new Error(`${role} offers no same-as shortcut`);
    }
    return label;
  }

  static partyLinkNames(role: PartyRole): { change: string; editDetails: string } {
    const party = role.toLowerCase();
    return { change: `Change ${party}`, editDetails: `Edit details ${party}` };
  }

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: GERMINAL_ADDRESSES_HEADING });
  }

  get intro(): Locator {
    return this.page.getByText('Add all the addresses that are involved in the consignment.', { exact: true });
  }

  get partySectionHeadings(): Locator {
    return this.page.getByRole('main').getByRole('heading', { level: 2 });
  }

  partySection(role: PartyRole): Locator {
    return this.page.getByRole('region', { name: role, exact: true });
  }

  partyAddressLines(role: PartyRole): Locator {
    return this.partySection(role).locator('.govuk-inset-text');
  }

  partyLinks(role: PartyRole): Locator {
    return this.partySection(role).getByRole('link');
  }

  addParty(role: PartyRole): Locator {
    return this.partySection(role).getByRole('link', { name: GerminalProductsAddressesPage.addLinkName(role), exact: true });
  }

  changeParty(role: PartyRole): Locator {
    return this.partySection(role).getByRole('link', { name: 'Change' });
  }

  sameAsParty(role: PartyRole): Locator {
    return this.partySection(role).getByRole('button', { name: GerminalProductsAddressesPage.sameAsLabel(role) });
  }

  editPartyDetails(role: PartyRole): Locator {
    return this.partySection(role).getByRole('link', { name: 'Edit details' });
  }

  removeParty(role: PartyRole): Locator {
    return this.partySection(role).getByRole('button', { name: `Remove ${role.toLowerCase()}`, exact: true });
  }

  get continueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue' });
  }

  /** The href of every link in the main content and the back link, then the page form's own action when it has one. A link with no href is listed as null. */
  async pageLinkAndFormTargets(): Promise<(string | null)[]> {
    const links = this.page.locator('main a, .govuk-back-link');
    const hrefs = await links.evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
    const action = await this.page.locator('form[method="post"]').getAttribute('action');
    return action ? [...hrefs, action] : hrefs;
  }
}
