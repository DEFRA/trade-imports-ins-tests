# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: animals/e2e/germinal-products/identification.spec.ts >> Germinal products Identification details >> gives each species a panel with its heading, a Change number of animals link to Commodity details and one form heading, with no panel button
- Location: tests/animals/e2e/germinal-products/identification.spec.ts:30:3

# Error details

```
Test timeout of 30000ms exceeded while running "beforeEach" hook.
```

```
Error: locator.waitFor: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('heading', { name: 'Identification details', level: 1 }) to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=f5e1]:
  - link "Skip to main content" [ref=f5e2] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=f5e3]:
    - link [ref=f5e7] [cursor=pointer]:
      - /url: https://www.gov.uk/
      - img "GOV.UK" [ref=f5e8]
    - region "Service information" [ref=f5e21]:
      - generic [ref=f5e23]:
        - link "Import notification service" [ref=f5e25] [cursor=pointer]:
          - /url: /germinal-products
        - navigation "Menu" [ref=f5e26]:
          - list [ref=f5e27]:
            - listitem [ref=f5e28]:
              - link [ref=f5e29] [cursor=pointer]:
                - /url: /germinal-products
                - strong [ref=f5e30]: Dashboard
            - listitem [ref=f5e31]:
              - link "Address book" [ref=f5e32] [cursor=pointer]:
                - /url: http://localhost:3002/address-book
            - listitem [ref=f5e33]:
              - link "Manage account" [ref=f5e34] [cursor=pointer]:
                - /url: "#"
            - listitem [ref=f5e35]:
              - link "Log out" [ref=f5e36] [cursor=pointer]:
                - /url: /auth/sign-out
  - generic [ref=f5e37]:
    - paragraph [ref=f5e39]:
      - strong [ref=f5e40]: Alpha
      - generic [ref=f5e41]:
        - text: This is a new service. Help us improve it and
        - link "give your feedback by email" [ref=f5e42] [cursor=pointer]:
          - /url: mailto:APHAServiceDesk@apha.gov.uk
        - text: .
    - paragraph [ref=f5e44]:
      - strong [ref=f5e45]:
        - generic [ref=f5e46]: "This page’s status:"
        - text: Detailing
        - generic [ref=f5e47]: .
      - generic [ref=f5e48]: We’re keeping this page. We’re still working out the detail.
    - link "Back" [ref=f5e49] [cursor=pointer]:
      - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/consignment-details?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason
    - main [ref=f5e50]:
      - generic [ref=f5e52]:
        - generic [ref=f5e53]:
          - strong [ref=f5e54]: Draft
          - text: Germinal products - GBN-AG-26-P2KGN7
        - generic [ref=f5e55]: Addresses
        - heading "Consignment addresses" [level=1] [ref=f5e56]
        - paragraph [ref=f5e57]: Add all the addresses that are involved in the consignment.
        - generic [ref=f5e58]:
          - generic [aria-hidden] [ref=f5e59]: "!"
          - strong [ref=f5e60]:
            - generic [ref=f5e61]: Warning
            - text: Providing a false address is an act of fraud
        - generic [ref=f5e62]:
          - region "Place of origin" [ref=f5e63]:
            - heading "Place of origin" [level=2] [ref=f5e64]
            - paragraph [ref=f5e65]: The address where the consignment begins its journey to Great Britain
            - paragraph [ref=f5e66]:
              - link "Add a place of origin" [ref=f5e67] [cursor=pointer]:
                - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/place-of-origin/select?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details
          - region "Consignor" [ref=f5e68]:
            - heading "Consignor" [level=2] [ref=f5e69]
            - paragraph [ref=f5e70]: This is the sender of the consignment.
            - paragraph [ref=f5e71]:
              - link "Add a consignor" [ref=f5e72] [cursor=pointer]:
                - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/consignors/select?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details
          - region "Consignee" [ref=f5e73]:
            - heading "Consignee" [level=2] [ref=f5e74]
            - paragraph [ref=f5e75]: This is the receiver or buyer of the consignment being shipped or transported.
            - paragraph [ref=f5e76]:
              - link "Add a consignee" [ref=f5e77] [cursor=pointer]:
                - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/consignees/select?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details
          - region "Importer" [ref=f5e78]:
            - heading "Importer" [level=2] [ref=f5e79]
            - paragraph [ref=f5e80]: This is usually the same as the consignee. You can select a different person if needed.
            - paragraph [ref=f5e81]:
              - link "Add an importer" [ref=f5e82] [cursor=pointer]:
                - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/importers/select?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details
          - region "Place of destination" [ref=f5e83]:
            - heading "Place of destination" [level=2] [ref=f5e84]
            - paragraph [ref=f5e85]: This is where the consignment will be unloaded. If a health certificate is required, it will show this address.
            - paragraph [ref=f5e86]:
              - link "Add a place of destination" [ref=f5e87] [cursor=pointer]:
                - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7/destinations/select?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details
          - generic [ref=f5e88]:
            - button "Save and continue" [ref=f5e89] [cursor=pointer]
            - button "Save and return to overview" [ref=f5e90] [cursor=pointer]
          - paragraph [ref=f5e91]:
            - link "Cancel and return to overview" [ref=f5e92] [cursor=pointer]:
              - /url: /germinal-products/notifications/GBN-AG-26-P2KGN7
  - contentinfo [ref=f5e93]:
    - generic [ref=f5e106]:
      - generic [ref=f5e107]:
        - heading "Support links" [level=2] [ref=f5e108]
        - list [ref=f5e109]:
          - listitem [ref=f5e110]:
            - link "Privacy" [ref=f5e111] [cursor=pointer]:
              - /url: https://www.gov.uk/help/privacy-notice
          - listitem [ref=f5e112]:
            - link "Cookies" [ref=f5e113] [cursor=pointer]:
              - /url: https://www.gov.uk/help/cookies
          - listitem [ref=f5e114]:
            - link "Accessibility statement" [ref=f5e115] [cursor=pointer]:
              - /url: https://www.gov.uk/help/accessibility-statement
        - generic [ref=f5e118]:
          - text: All content is available under the
          - link "Open Government Licence v3.0" [ref=f5e119] [cursor=pointer]:
            - /url: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
          - text: ", except where otherwise stated"
      - link "© Crown copyright" [ref=f5e121] [cursor=pointer]:
        - /url: https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/
```

# Test source

```ts
  59  |   async toInsTypeQuestionFromNewGerminalProductsOrigin(notificationTypePage: InsNotificationTypePage): Promise<string> {
  60  |     const reference = await this.startGerminalProductsNotificationFromInsTypeQuestion(notificationTypePage);
  61  |     await this.backToInsTypeQuestion();
  62  |     return reference;
  63  |   }
  64  | 
  65  |   /** Starts a germinal products draft from the INS question, answers origin, reopens it, follows Back to the question and returns the draft's reference. */
  66  |   async toInsTypeQuestionFromAnsweredGerminalProductsNotification(notificationTypePage: InsNotificationTypePage): Promise<string> {
  67  |     const reference = await this.startGerminalProductsNotificationFromInsTypeQuestion(notificationTypePage);
  68  |     await this.answerOriginAndWaitForNextPage();
  69  |     await this.reopenInsTypeQuestionFromOrigin(reference);
  70  |     return reference;
  71  |   }
  72  | 
  73  |   /** Opens the notification's origin page as reached from INS and follows Back to the INS question. */
  74  |   async reopenInsTypeQuestionFromOrigin(reference: string): Promise<void> {
  75  |     await this.germinalProductsPages.originOfImport.openOnTrail(reference, ['ins']);
  76  |     await this.backToInsTypeQuestion();
  77  |   }
  78  | 
  79  |   /** Waits for the origin page and returns the reference number of the notification it belongs to. */
  80  |   async recordReferenceOfOriginPage(): Promise<string> {
  81  |     await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
  82  |     const referenceNumber = this.germinalProductsPages.originOfImport.referenceNumberFromUrl();
  83  |     this.context.recordReferenceNumber(referenceNumber);
  84  |     return referenceNumber;
  85  |   }
  86  | 
  87  |   async fillOriginOfImport(options: OriginOptions = {}): Promise<void> {
  88  |     await fillOriginOfImportPage(this.germinalProductsPages.originOfImport, options);
  89  |   }
  90  | 
  91  |   async saveOriginOfImport(): Promise<void> {
  92  |     await saveOriginOfImportPage(this.germinalProductsPages.originOfImport);
  93  |   }
  94  | 
  95  |   /** Answers and saves origin on the open page. */
  96  |   async answerOrigin(options: OriginOptions = {}): Promise<void> {
  97  |     await answerOriginOfImportPage(this.germinalProductsPages.originOfImport, options);
  98  |   }
  99  | 
  100 |   /** Answers and saves origin, then waits for the browser to leave the origin page. */
  101 |   async answerOriginAndWaitForNextPage(options: OriginOptions = {}): Promise<void> {
  102 |     await this.answerOrigin(options);
  103 |     await this.germinalProductsPages.originOfImport.heading.waitFor({ ...pageLoadWait, state: 'hidden' });
  104 |   }
  105 | 
  106 |   /** Starts from the list, answers origin and opens the overview. */
  107 |   async toOverview(options: OriginOptions = {}): Promise<string> {
  108 |     const referenceNumber = await this.toOriginFromList();
  109 |     await this.answerOriginAndWaitForNextPage(options);
  110 |     await this.germinalProductsPages.overview.open(referenceNumber);
  111 |     await this.germinalProductsPages.overview.heading.waitFor(pageLoadWait);
  112 |     return referenceNumber;
  113 |   }
  114 | 
  115 |   /** Starts from the list, answers origin and waits for What are you importing?. */
  116 |   async toCommodities(): Promise<string> {
  117 |     const referenceNumber = await this.toOriginFromList();
  118 |     await this.answerOriginAndWaitForNextPage();
  119 |     await this.germinalProductsPages.commoditySelection.heading.waitFor(pageLoadWait);
  120 |     return referenceNumber;
  121 |   }
  122 | 
  123 |   /** Searches for each line, ticks it and saves, then waits for Main import reason. */
  124 |   async answerCommodities(lines: CommodityLine[] = [germinalCattleLine]): Promise<void> {
  125 |     await this.germinalProductsPages.commoditySelection.searchAndCheckSpecies(lines);
  126 |     await this.germinalProductsPages.commoditySelection.saveAndContinue.click();
  127 |     await this.germinalProductsPages.importReason.heading.waitFor(pageLoadWait);
  128 |   }
  129 | 
  130 |   /** Starts from the list, answers origin and What are you importing? and waits for Main import reason. */
  131 |   async toImportReason(): Promise<string> {
  132 |     const referenceNumber = await this.toCommodities();
  133 |     await this.answerCommodities();
  134 |     return referenceNumber;
  135 |   }
  136 | 
  137 |   /** Chooses Internal market with Breeding on the open page, saves and waits for Commodity details. */
  138 |   async answerImportReason(): Promise<void> {
  139 |     await this.germinalProductsPages.importReason.reason(importReasons.internalMarket.display).check();
  140 |     await this.germinalProductsPages.importReason.purpose(internalMarketPurposes.breeding.display).check();
  141 |     await this.germinalProductsPages.importReason.saveAndContinue.click();
  142 |     await this.germinalProductsPages.consignmentDetails.heading.waitFor(pageLoadWait);
  143 |   }
  144 | 
  145 |   /** Starts from the list, answers origin, What are you importing? and Main import reason and waits for Commodity details. */
  146 |   async toConsignmentDetails(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
  147 |     const referenceNumber = await this.toCommodities();
  148 |     await this.answerCommodities(lines);
  149 |     await this.answerImportReason();
  150 |     return referenceNumber;
  151 |   }
  152 | 
  153 |   async answerQuantities(lines: CommodityLine[] = [germinalCattleLine]): Promise<void> {
  154 |     const details = this.germinalProductsPages.consignmentDetails;
  155 |     for (const line of lines) {
  156 |       await details.fillQuantityFor(line, germinalCommodityAnswers.quantity);
  157 |     }
  158 |     await details.saveAndContinue.click();
> 159 |     await this.germinalProductsPages.identification.heading.waitFor(pageLoadWait);
      |                                                             ^ Error: locator.waitFor: Test timeout of 30000ms exceeded.
  160 |   }
  161 | 
  162 |   /** Starts from the list and answers every earlier page, then waits for Identification details. */
  163 |   async toIdentification(lines: CommodityLine[] = [germinalCattleLine]): Promise<string> {
  164 |     const referenceNumber = await this.toConsignmentDetails(lines);
  165 |     await this.answerQuantities(lines);
  166 |     return referenceNumber;
  167 |   }
  168 | 
  169 |   /** Saves Identification details as it stands and waits for the consignment addresses page. */
  170 |   async passIdentification(): Promise<void> {
  171 |     await this.germinalProductsPages.identification.saveAndContinue.click();
  172 |     await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
  173 |   }
  174 | 
  175 |   async openOriginFromOverview(): Promise<void> {
  176 |     await this.germinalProductsPages.overview.task(ORIGIN_TASK).click();
  177 |     await this.germinalProductsPages.originOfImport.heading.waitFor(pageLoadWait);
  178 |   }
  179 | 
  180 |   async openConsignmentAddressesFromOverview(): Promise<void> {
  181 |     await this.germinalProductsPages.overview.task(CONSIGNMENT_ADDRESSES).click();
  182 |     await this.germinalProductsPages.addresses.heading.waitFor(pageLoadWait);
  183 |   }
  184 | 
  185 |   async toConsignmentAddresses(): Promise<string> {
  186 |     const referenceNumber = await this.toOverview();
  187 |     await this.openConsignmentAddressesFromOverview();
  188 |     return referenceNumber;
  189 |   }
  190 | 
  191 |   async openPartyPicker(role: PartyRole): Promise<void> {
  192 |     await openPartyPickerFromAddresses(this.germinalProductsPages, role);
  193 |   }
  194 | 
  195 |   async toPartyPicker(role: PartyRole): Promise<string> {
  196 |     const referenceNumber = await this.toConsignmentAddresses();
  197 |     await this.openPartyPicker(role);
  198 |     return referenceNumber;
  199 |   }
  200 | 
  201 |   async addFiveParties(names: PartyAnswers = MANDATORY_ANSWERS.parties): Promise<void> {
  202 |     await this.addParties(fivePartyAnswers(names));
  203 |   }
  204 | 
  205 |   async addParties(parties: PartyAnswer[]): Promise<void> {
  206 |     await addPartiesThroughPickers(this.germinalProductsPages, parties);
  207 |   }
  208 | 
  209 |   async toInsAddAddressFromPicker(addressBookAdd: InsAddressBookAddPage, role: PartyRole): Promise<string> {
  210 |     const referenceNumber = await this.toPartyPicker(role);
  211 |     await openInsAddAddressFromPicker(this.germinalProductsPages, addressBookAdd, role);
  212 |     return referenceNumber;
  213 |   }
  214 | }
  215 | 
```