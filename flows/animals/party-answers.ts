import { pageLoadWait } from '@config/timeouts';
import type { PartyAnswers } from '@domain/animals/constants/journey-options';
import type { AnimalsAddressesPage, PartyRole } from '@page-objects/animals/addresses-page';
import type { AnimalsPartyPickerPage } from '@page-objects/animals/party-picker-page';
import type { InsAddressBookAddPage } from '@page-objects/ins/address-book/add-page';

export type PartyAnswer = [role: PartyRole, name: string];

type PartyPickerKey = 'consignorSelection' | 'destinationSelection' | 'placeOfOriginSelection' | 'consigneeSelection' | 'importerSelection';

/** The pages a party's answer drives: the addresses page and one picker per role. */
export type PartyPages = { addresses: AnimalsAddressesPage } & Record<PartyPickerKey, AnimalsPartyPickerPage>;

const PARTY_PICKER_KEYS: Record<PartyRole, PartyPickerKey> = {
  Consignor: 'consignorSelection',
  'Place of destination': 'destinationSelection',
  'Place of origin': 'placeOfOriginSelection',
  Consignee: 'consigneeSelection',
  Importer: 'importerSelection',
};

export function partyPickerOf(pages: PartyPages, role: PartyRole): AnimalsPartyPickerPage {
  return pages[PARTY_PICKER_KEYS[role]];
}

/** Chooses each party through its picker, from the open addresses page, saving back to the addresses page each time. */
export async function addPartiesThroughPickers(pages: PartyPages, parties: PartyAnswer[]): Promise<void> {
  for (const [role, name] of parties) {
    const picker = partyPickerOf(pages, role);
    await pages.addresses.addParty(role).click();
    await picker.select(name);
    await picker.saveAndContinue.click();
    await pages.addresses.heading.waitFor(pageLoadWait);
  }
}

/** Opens the role's picker from the open addresses page. */
export async function openPartyPickerFromAddresses(pages: PartyPages, role: PartyRole): Promise<void> {
  await pages.addresses.addParty(role).click();
  await partyPickerOf(pages, role).heading.waitFor(pageLoadWait);
}

/** Presses Add a new address on the role's open picker and waits for the INS add page. */
export async function openInsAddAddressFromPicker(
  pages: PartyPages,
  addressBookAdd: InsAddressBookAddPage,
  role: PartyRole,
): Promise<void> {
  await partyPickerOf(pages, role).addNewAddress.click();
  await addressBookAdd.completeSignInIfRequested();
  await addressBookAdd.heading.waitFor(pageLoadWait);
}

/** The five parties' answers in the order a journey adds them, the consignor first. */
export function fivePartyAnswers(names: PartyAnswers): PartyAnswer[] {
  return [
    ['Consignor', names.consignor],
    ['Place of destination', names.placeOfDestination],
    ['Place of origin', names.placeOfOrigin],
    ['Consignee', names.consignee],
    ['Importer', names.importer],
  ];
}
