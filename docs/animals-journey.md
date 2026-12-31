# Animals test flows and page objects

Why the animals flows and page objects are written the way they are. The code carries no comments, so the reasons live here. Sections without a file name are steps of `flows/animals/journey.ts`.

## Starting a notification

- `startNotification` answers origin and then opens the overview.
- `createNotificationAtOrigin` ends on the origin page with nothing answered. The entry guard admits a notification on an answer the user entered, so opening its overview before origin is saved shows origin again.
- `toOriginOfImport` shows origin unanswered, as a brand-new notification first shows it.
- `startNotification` waits for the origin page to leave before it opens the overview. Opening the overview regardless hides a failed save: the run then fails several steps later on a task stuck at "Not yet started", pointing at the wrong page.

## Reaching a page unfilled

- The `to*` steps land on a page without filling it, so a per-page spec can drive it.

## Dates

- `ARRIVAL_DATE` (in `domain/animals/constants/journey-options.ts`) falls inside the arrival-date window (one week back to six months ahead) wherever the wall clock is, written in the unpadded d/m/yyyy the application renders. A check-your-answers assertion then compares against the application's shape, not the typed string it echoes back.
- `TEMPORARY_ADMISSION_EXIT_DATE` falls after the arrival date, in the same format.

## Documents

- `answerAccompanyingDocument` adds the answers' accompanying document, waiting for the virus scan to finish, and does nothing when the answers carry none.

## Answer sets

- `submitNotification` gives only the answers the frontend requires (`MANDATORY_ANSWERS`), unless the caller passes a fuller set such as `ALL_ANSWERS`.
- The import reason's purpose is a conditional reveal under the reason, so both answers go in on one submit.

## Transport

- `reachTransporterFromHub` goes back to the transporter list from the hub within a journey that is already unlocked. The page saves through unfilled. Arrival details are filled on the way because the default means, Road, keeps transited countries in scope, and transit countries are answered next.
- `chooseTransporterType` adds a transporter of the given type from the transporter list.
- `toCommercialTransporter` follows the add route's commercial arm: the list first, then the transporter type question, then the form for a commercial transporter that is not on the list.
- `fillAndSavePrivateTransporterAddForm` fills the open private transporter form with the details given and saves it, waiting for the transporter list the save lands back on with the new transporter first and chosen.
- `fillAndSaveCommercialTransporterAddFormToOverview` fills and saves the open commercial transporter form, then saves the transporter list it lands on, reaching the overview — the one path specs that only need the overview, not the list's own state, take through the save.
- `uniquelyNamedCommercialTransporter` (in `domain/animals/constants/transporters.ts`) is the hand-typed commercial transporter with a name no other running test uses. Every test signs in to the same organisation, and its transporter list shows only the newest address-book entry of each name. When two tests add a transporter of the same name at once, the later add replaces the entry the earlier test's list chose, and that list's save is refused with "Select a transporter from the list". The accessibility journey specs add a transporter and then save the list while running in parallel, so they use this.

## The overview task list

- `AIR_OR_SEA_OVERVIEW_TASKS` is the overview's task rows for a consignment that identifies an animal and travels by air or sea, in the order the overview lists them.
- `OVERLAND_OVERVIEW_TASKS` is the overview's task rows for an overland consignment, in the order the overview lists them. It is stated outright rather than derived from `AIR_OR_SEA_OVERVIEW_TASKS`, because the order is what the assertion that reads it exists to prove.

## Walks by Save and continue

- `walkToImportReason` carries a fresh notification from creation to the main import reason page, leaving the caller on that page with a chosen species and no reason answered. `walkToConsignmentAddressesWithoutCph`, `walkCattleByAir`, `walkHorseBySea`, `walkPoultryByRail` and `walkCatsByAir` each call it before they diverge on its own reason and species, and a spec that only needs to start at the main import reason page — rather than the fuller walk one of the named consignments gives it — calls this one directly instead of taking on a whole consignment's worth of unrelated answers.
- `walkPoultryByRail` walks a rail consignment in transit from creation to the review. It passes through the identification page straight after saving commodity details, leaving both of the chosen commodity's free-text fallback answers blank there, because the chosen commodity declares no identifier of its own and the two answers are optional. It ends on the review rather than submitting, because the MDM stub serves no species page for this commodity and Continue from the review is refused.
- `walkCatsByAir` walks a two-cat air consignment from creation to the review. It answers the permanent address page from the consignment addresses page, which the walk reaches only inside `walkFromTransporterToReview`, so the caller's permanent-address step is supplied to that method rather than run before or after it. It answers neither a CPH number nor the unweaned-animals question, because the commodity code cats share is not on the CPH-required list (`CPH_REQUIRED_CODES`) and is not an unweaned code (`UNWEANED_CODES`).

## Addresses

- `addCphAndLeaveAddresses` runs from the addresses page: it answers the CPH number and then leaves the page.
- The API seed unlocks only origin and commodity, so a spec that needs the review walks the whole journey rather than seeding it. The walk's addresses leg picks the canned parties whose names and countries a review assertion reads.
- `PartyNames` (`flows/animals/seed-form-steps.ts`) names the address-book record each role's answer picks. Every name must match a record `flows/shared/address-book-seed.ts` seeds holding that role, since a picker now refuses a record that does not carry its own role.
- `selectAndCommit` (`page-objects/animals/party-picker-page.ts`) ticks a party's radio, then re-searches to commit it: the picker only threads its checked party through a server round trip, so a link off the page before that round trip carries the previously-saved party, not the just-ticked one.

## Notification view

### Party rows (`page-objects/animals/notification-view-page.ts`)

- `partyRow` selects the summary-list row of the card, found by its title, whose term is the role.
- `cardLinks` lists every link in a summary card, the heading Change link and any row link such as Edit details, so a spec can assert exactly which links a card offers. `editPartyDetails` finds the Edit details link on a party row. `cardSubsection` selects the summary list under a card's titled subsection, such as "Permanent address".
- `partyError` reads the first definition of the row. A summary list has no error state of its own, so an outstanding role carries its message in the row's value cell.

## Documents (`page-objects/animals/accompanying-documents-page.ts`)

- `uploadDocumentAndWaitForScan` waits for the virus scan to finish so the submission carries the document.

## Choosing species (`page-objects/animals/commodity-selection-page.ts`)

- `searchAndCheckSpecies` searches for each species before ticking it, because a species has no tick box until its own search lists it, and ticks it inside the group for the species' own commodity code.

## The transit port of exit (`page-objects/animals/import-reason-page.ts`)

- `selectTransitPortOfExit` chooses the transit port of exit by its code, beside the by-position `selectTransitPortOfExitByIndex` that remains for a spec that only needs any port, so an assertion naming a particular port does not depend on the port list's order.

## The germinal products set (`tests/animals/*/germinal-products`, `page-objects/germinal-products`)

- The animals project holds the germinal products specs in `germinal-products` folders under `e2e`, `a11y` and `security`, beside the live animals ones. No separate project exists for them.
- Each set has its own page objects, flows, answers and constants. A germinal products page object in `page-objects/germinal-products` is a full copy of the page it drives: it extends the set-neutral `NotificationPage` (or `BasePage` for the list) in `page-objects/shared/base-page.ts`, never a live animals page object, and sets `setBase` (or `expectedUrl` for the list) to the germinal products base. It keeps its own copy even where the live animals page object is the same, so one set's page can change without touching the other's.
- Only the framework every set runs on stays in `page-objects/shared`: the base pages, sign-in, and components that carry no page wording, such as the type-ahead, the date picker and the summary list.
- A helper that carries a page or its wording is copied into each set that uses it, and none sits in `page-objects/shared`: the address picker results, the declaration content, the delete page, the view header and the accessibility exclusions sit in both `page-objects/animals` and `page-objects/germinal-products`; the amend page and the party edit form sit in `page-objects/animals`. Plants keeps its own copy of each in `page-objects/plants`.
- The search that saves an address and waits for the picker to list it reads the picker's results wording, so each set has its own: `flows/animals/address-picker-search.ts` and `flows/plants/address-picker-search.ts`. `flows/shared/address-book-seed.ts` holds only the address-book records and the seeding.
- `adapters/db/animals-backend-outbox.ts` and `adapters/db/animals-backend-notification.ts` read the animals backend's `outbox` and `notification` collections, typed by `domain/animals/models/db`. Both sets store their notifications in that backend, so `animals` there names the backend, not the live animals set, and both sets' specs read them. They are data access only and carry no page wording or expected values.
- The actor the admin outbox specs expect on an event, and the shaping that compares one, live in `domain/animals/constants/outbox-actor.ts`.
- `GerminalProductsJourney` in `flows/germinal-products/journey.ts` reaches the germinal products pages and answers every one of them itself: origin, arrival details, the transporter, documents and the party pickers included. It calls no live animals step, and `AnimalsJourney` calls no germinal products one.
- Germinal products answers, task names, page copy and constants live in `domain/germinal-products/constants`, copied where they match live animals, never read from `domain/animals`. That includes the countries, ports, means of transport, import reasons, commodity lines, document types, transporters and upload limits.
- A germinal products page object reads errors through the base page's `errorSummary`, `errorSummaryLink` and `errorMessages`, not a second set of its own.
