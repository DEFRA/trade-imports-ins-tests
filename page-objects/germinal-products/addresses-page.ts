import type { Locator } from '@playwright/test';
import { AnimalsAddressesPage, type PartyRole } from '@page-objects/animals/addresses-page';
import { SET_BASES, type SetBase } from '@page-objects/shared/sets';

export class GerminalProductsAddressesPage extends AnimalsAddressesPage {
  protected override get setBase(): SetBase {
    return SET_BASES.germinalProducts;
  }

  get partySectionHeadings(): Locator {
    return this.page.getByRole('main').getByRole('heading', { level: 2 });
  }

  removeParty(role: PartyRole): Locator {
    return this.partySection(role).getByRole('button', { name: `Remove ${role.toLowerCase()}`, exact: true });
  }

  /** The href of every link in the main content and the back link, then the page form's own action when it has one. A link with no href is listed as null. */
  async pageLinkAndFormTargets(): Promise<(string | null)[]> {
    const links = this.page.locator('main a, .govuk-back-link');
    const hrefs = await links.evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
    const action = await this.page.locator('form[method="post"]').getAttribute('action');
    return action ? [...hrefs, action] : hrefs;
  }
}
