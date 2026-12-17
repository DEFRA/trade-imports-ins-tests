# trade-imports-ins-tests

End-to-end, accessibility and security tests for the trade imports services — the animals frontend, the high-risk plants frontend, the Import Notification Service front door (including the address book), and the administration service that serves every journey. Tests are split by domain so each service's deploy can run only its own suite.

## Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Editor Setup](#editor-setup)
- [Running Tests](#running-tests)
- [Local Testing](#local-testing)
- [Cross-browser tests](#cross-browser-tests)
- [Visual Regression Tests](#visual-regression-tests)
- [Security Testing](#security-testing)
- [Running Tests on GitHub](#running-tests-on-github)
- [Running Tests via CDP Portal](#running-tests-via-cdp-portal)
- [Developer Workflow](#developer-workflow)
- [Troubleshooting](#troubleshooting)
- [Resources](#resources)
- [Licence](#licence)

## Prerequisites

- Node.js 26.13.1, the version in `.nvmrc`
- npm package manager

## Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd trade-imports-ins-tests
   ```

2. Use the correct version of Node.js:

   ```bash
   nvm use
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Install Playwright browsers:

   ```bash
   npx playwright install
   ```

   Or install only Chromium (for faster setup):

   ```bash
   npx playwright install chromium
   ```

   The Chromium-only install skips Firefox and WebKit, which the
   [cross-browser tests](#cross-browser-tests) need.

## Editor Setup

### TypeScript version (VS Code and Cursor)

To keep TypeScript checks and editor behaviour consistent with this repository and CI, use the workspace TypeScript version in your editor:

1. Open any `.ts` or `.tsx` file.
2. Open Command Palette (`Cmd+Shift+P` on macOS).
3. Run `TypeScript: Select TypeScript Version`.
4. Select `Use Workspace Version`.

## Running Tests

This project uses **Playwright Test** as the test runner, with TypeScript for type-safe test development.

| Command                                       | Test scope                                                       | Target                                                   | Config                                | Generates Report |
| --------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------- | ---------------- |
| `npm test`                                    | E2E suite, excluding `@compose` and the opt-in tags              | CDP                                                      | `playwright.config.ts`                | ✓                |
| `npm run test:a11y`                           | Accessibility (`@a11y`) test suite                               | CDP                                                      | `playwright.config.ts`                | ✓                |
| `npm run test:dynamics`                       | Dynamics integration (`@dynamics`) test suite                    | CDP                                                      | `playwright.config.ts`                | ✓                |
| `npm run test:cross-browser`                  | Cross-browser (`@cross-browser`) suite                           | CDP                                                      | `playwright.config.ts`                | ✓                |
| `npm run test:browserstack`                   | `@cross-browser` and `@ios` suites on BrowserStack               | CDP (from your machine, set `RUN_ID`)                    | `playwright.config.ts`                | ✓                |
| `npm run test:docker-compose`                 | E2E + E2E integration (`@compose`) test suites, excluding `@idm` | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:idm`             | Sign-in through the INS auth service (`@idm`)                    | docker-compose stack plus `--profile idm --profile auth` | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:idm:ci`          | The same, with the CI reporter, for the e2e workflow             | docker-compose stack plus `--profile idm --profile auth` | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:a11y`            | Accessibility (`@a11y`) test suite                               | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:visual`          | Visual regression (`@visual`) suite                              | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:cross-browser`   | Cross-browser (`@cross-browser`) suite                           | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:browserstack`    | `@cross-browser` and `@ios` suites on BrowserStack               | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:security`        | ZAP passive scan against the e2e suite                           | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:security:active` | Security (`@active`, ZAP passive + active scan) suite            | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |
| `npm run test:docker-compose:ci`              | E2E, for the workspace CI stack job, excluding `@idm`            | docker-compose stack                                     | `playwright.docker-compose.config.ts` | ✓                |

### Running one domain

The scripts above run every domain. Against the docker-compose stack, each
domain also has its own scripts, named `test:docker-compose:<domain>[:<suite>]`
to match the [CDP domain profiles](#running-tests-via-cdp-portal). They run
the same suite as the all-domain script, limited to that domain's `tests/<domain>/` directory.

| Domain              | e2e                                     | a11y                               | visual                               | security (ZAP passive)                       | security:active (ZAP active, scoped)                    |
| ------------------- | --------------------------------------- | ---------------------------------- | ------------------------------------ | -------------------------------------------- | ------------------------------------------------------- |
| `animals`           | `test:docker-compose:animals`           | `test:docker-compose:animals:a11y` | `test:docker-compose:animals:visual` | `test:docker-compose:animals:security`       | `test:docker-compose:animals:security:active`           |
| `admin`             | `test:docker-compose:admin`             | —                                  | —                                    | `test:docker-compose:admin:security`         | `test:docker-compose:admin:security:active`             |
| `admin-animals`     | `test:docker-compose:admin-animals`     | —                                  | —                                    | `test:docker-compose:admin-animals:security` | `test:docker-compose:admin-animals:security:active`     |
| `admin-animals-dlq` | `test:docker-compose:admin-animals-dlq` | —                                  | —                                    | —                                            | `test:docker-compose:admin-animals-dlq:security:active` |
| `admin-plants`      | `test:docker-compose:admin-plants`      | —                                  | —                                    | —                                            | —                                                       |
| `ins`               | `test:docker-compose:ins`               | —                                  | —                                    | `test:docker-compose:ins:security`           | `test:docker-compose:ins:security:active`               |
| `plants`            | `test:docker-compose:plants`            | —                                  | `test:docker-compose:plants:visual`  | —                                            | —                                                       |

A dash means the domain has no specs of that test type yet.

Per-domain `security:active` sets `ZAP_SCOPE` so the no-traffic gate only covers
that domain's ZAP contexts; the report is labelled scoped. Full-corpus active
remains `npm run test:docker-compose:security:active`.

Optional: append these Playwright parameters to the command you're running (e.g. `npm test`) when needed.

| Playwright Parameters      | Action                                     |
| -------------------------- | ------------------------------------------ |
| `-- --headed`              | Run tests in headed mode (see the browser) |
| `-- tests/example.spec.ts` | Run a specific test file                   |
| `-- --grep "@smoke"`       | Run tests with a specific tag              |
| `-- --debug`               | Run tests in debug mode                    |
| `-- --ui`                  | Run tests with UI mode                     |
| `-- tests/animals/`        | Run one domain or test suite directory     |

### Test Reports

| Command                      | Report                 | Generates Report |
| ---------------------------- | ---------------------- | ---------------- |
| `npx playwright show-report` | Open HTML report       | n/a              |
| `npm run report`             | Generate Allure report | ✓                |

After tests run, Playwright results and report are generated automatically, and Allure results are also generated automatically. Run `npm run report` to generate the Allure report.

### Test Configuration

Shared settings (projects, reporters, `retries: 1`, `trace: on-first-retry`)
live in `utils/playwright/shared-config.ts`. The target-specific configs extend
those settings:

| File                                  | Target               |
| ------------------------------------- | -------------------- |
| `playwright.config.ts`                | CDP services         |
| `playwright.docker-compose.config.ts` | docker-compose stack |

From a workspace clone, the docker-compose config runs only when that clone
owns the stack (`tim docker owner` in the workspace prints the owner). From
another clone it stops before the first test with "The stack belongs to
`<clone>`. Run E2E there, or push and let GitHub Actions run it." Set
`ALLOW_FOREIGN_STACK=1` to run anyway. A checkout outside a workspace, such as
the tests image, is never stopped.

`@a11y` tests use the same configs; per-test timeout is longer in
`fixtures/a11y.ts`.

The animals journey scans leave out govuk-frontend's conditional-reveal radios
(`govukConditionalRevealRadioOnOrigin` and
`govukConditionalRevealRadiosOnReason` in `utils/a11y-exclusions.ts`). govuk-frontend sets `aria-expanded` on
each radio that opens a conditional reveal (`radios.mjs`), and axe's
`aria-allowed-attr` rule rejects it. That is a disagreement between
govuk-frontend and axe, not a service defect.

The CDP config sets a 60s test timeout and a 15s expect timeout, against
Playwright's 30s and 5s defaults that the docker-compose config keeps. Each CDP
page load is a real network hop, so CDP needs a longer budget than the local
stack. The suite once also timed out in bursts: a
leaked address book on dev (grown to 4,882 records) made every
contact address page load, which listed the whole address book, fan out dozens of concurrent reads through the
CDP SSL sidecar, which returned 502/504s for a few minutes at a time. Session
reuse, a per-test address-book teardown and a one-off purge removed the leak
and the outage; three clean CDP runs then kept every test under
three-quarters of its new budget (45s, or 135s for tests marked
`test.slow()`), so the timeout came down from 90s to 60s.

`documents-limits`' fifteen-document test sets its own 120s timeout: its real
uploads and virus scans take 57–60s on the local stack and about 67s on CDP,
which left too thin a margin under the 90s a slow test gets on compose.
Re-check it if the base timeouts change.

The flow helpers wait for each page's heading with `pageLoadWait`
(`config/timeouts.ts`, 30s) rather than the test timeout, so a transient 502
fails the step that hit it within 30s and names the page it was waiting for.
Sign-in waits for either the landing page or the "Sorry, we are unable to sign
you in." page before deciding whether to try again.

### Address-book records made by a test

The `addressBookApi` and `isolatedOrganisationAddressBookApi` fixtures delete
every address and transporter created through them once the test ends, pass or
fail, retries included. A record a test saves through the UI is not created
through them: call `addressBookApi.trackTransporterNamed(name)` after saving a
transporter so it is deleted too. A delete that fails is logged with the
record's id and never fails the test. Records saved through the UI in any other
way, such as an address added on the add-address page or through the
handshake, are not deleted.

In CDP dev, test, perf-test and ext-test the address book also removes every
address about 7 days after it was created. That needs both `ADDRESS_TTL_DAYS`
and `ADDRESS_TTL_EXPIRY_ENABLED` set; the local docker-compose stack sets
neither. Make each name unique (a timestamp or UUID suffix) so a search finds
only this run's record. Where expiry is on, the shared journey addresses
seeded in `globalSetup` expire too; the next run's `ensureE2eAddressBook`
creates them again. `globalSetup` seeds them through its own client, so no
test's clean-up deletes them.

A spec that edits or deletes an address makes its own record rather than
using one of the shared journey addresses, because every spec running
alongside it reads those. A spec that checks a copied address against the
notification's rules makes a record whose country is a country name rather
than a listed code: the address book checks only that a country is present,
so that is the one way through the services alone to copy an address the
notification refuses.

The address book is shared and, locally, never wiped, so a spec that counts
rows either searches for a token only its own run created, or uses
`isolatedOrganisationAddressBookApi`, which writes to an organisation of its
own whose book starts empty. The picker lists newest
first, so a spec that needs a record off page one creates it, then enough
newer records to fill page one. Other workers add records while a spec pages
through the list, so the spec follows Next until the record shows or Next
runs out, rather than to a last page worked out before it started.

### Resetting the shared e2e address book

`npm run reset:e2e-address-book` brings the shared e2e organisation's address
book on a CDP environment back to a small known state. It soft-deletes only
records whose name matches a name a test creates, listed in
`domain/shared/constants/test-record-names.ts`. It keeps the seeded journey
addresses, the performance tests' records and every other record. A spec that
creates a record with a new name adds that name to the list.

Run it from your own machine with your developer API key, set up as in
[Target CDP environments](#target-cdp-environments-from-local-machine). Never
run it from CI.

```bash
npm run reset:e2e-address-book                          # dry run: reports, deletes nothing
npm run reset:e2e-address-book -- --apply               # deletes the addresses
npm run reset:e2e-address-book -- --apply --transporters  # deletes transporters too
```

It prints the environment and organisation first and refuses prod. A dry run
reports how many records it would delete and keep, the deletes by name, and
the 30 commonest kept names, so a leak the list misses shows up. `--apply`
deletes one record at a time, then seeds the journey addresses again.
Transporters are left alone unless you pass `--transporters`, because
deleting one changes the drafts that use it.

### Commodity lines in the animals specs

`domain/animals/constants/commodity-lines.ts` names each line a spec chooses
by its search term, its CN commodity code, its scientific name and the common
name MDM's search gives it. The commodity page labels each tick box with the
species' scientific name followed by its common name in round brackets, under
a heading of the commodity code, and with the scientific name alone where the
reference data holds no common name for that species. One scientific name can
sit under several codes (`Bos taurus` is under four), so a line needs the code
as well as the name. The file also owns the one helper that builds a label
from a scientific-and-common-name pair, and the one declaration of that pair
type, which `ReferenceDataApiClient` imports rather than redeclaring. The
stack's MDM stub answers only the searches saved from MDM, so each line's
`searchTerm` is a saved term whose first page of results lists that line; the
first page is the frontend's 100 results. The
frontend saves only a species its search showed, so a seeded journey posts the
search before it posts the chosen species. A constant line's own common name,
copied from the stub's canned responses, is what a spec builds an expected
label from; a spec that instead needs reference-data's own live answer for a
species, to prove the common name still travels end to end, reads it through
`ReferenceDataApiClient` and hands it to the same label helper, rather than
keeping a second copy that could go stale.

Stored commodity names for the codes the specs drive live in
`domain/animals/constants/commodity-names.ts`. The INS aggregated notification
commodity label uses the first GBN-AG trade line description (for example
`Live bovine animals`).

### DLQ specs in admin-animals-dlq

The DLQ specs drive the admin portal's dead-letter queue page, which calls the
dynamics gateway. They have a domain of their own so their stack is the admin
portal and the gateway alone, with no animals services and no Service Bus.

- **One spec at a time.** Replay-all and delete-all each act on the whole
  dead-letter queue, and the stack has one queue. Every spec that seeds or
  empties it declares the `notification-dlq` lock (`NOTIFICATION_DLQ_LOCK`),
  so no two run at once, while the rest of the suite runs in parallel.
- **What the seeded message is.** `seedDlqMessage` puts a copy of the
  `NotificationEdited` event sample from `trade-imports-schemas` straight onto
  the queue. The specs find the message by its id and read nothing that
  depends on its type.
- **What the specs prove.** The banner shows the admin portal's call to the
  gateway, made with the admin secret, succeeded. After delete-all, the page
  showing an empty queue shows the purge ran. Replay-all moves each message
  back to the queue it was redriven from, and a message put straight onto the
  dead-letter queue has none, so the replay spec ends at its banner. The
  gateway's own `DlqServiceIT` proves the move, with a message redriven into
  the queue from its source.

### Authenticated session reuse

Each worker signs in once per domain and its tests restore that session
instead of driving the identity provider every time (`fixtures/auth-state.ts`).
Saved state lives under `playwright/.auth/` (gitignored, removed by `_clean`),
holds only the `sid` auth cookie, and is never written unless a fresh context
has proved it restores to a signed-in landing page. A spec that must start
unauthenticated opts out with `test.use({ storageState: COLD_START })`: a spec
that drives the sign-in journey itself starts from `COLD_START`.

How a worker's sessions are minted:

- Each domain's session is minted on first use and reused for the rest of the
  worker, because a worker runs specs from every domain.
- The services share the localhost cookie domain but keep separate
  session-store prefixes, so a session minted against one is a cache miss
  against the others. Each domain and base URL gets its own state file.
- Each target asserts its own landing page heading after sign-in, not any
  level-1 heading, because the sign-in failure page has one too and would
  otherwise be saved as a signed-in state.
- `browser.newContext()` does not inherit the project's options, so the mint
  passes the project's `proxy` and `ignoreHTTPSErrors` on. Without them a
  security-profile mint bypasses the ZAP proxy and a CDP mint fails TLS.
- Only the auth cookie is saved. The yar `session` cookie carries per-user
  journey state that would bleed across a worker's tests.
- The saved file is restored into a fresh context before it is kept, so a bad
  strip fails at mint time, not in every test that later restores it.

The Government Gateway sign-in page object sets the password field's value
from inside the page rather than with `fill()`, because `fill()` records the
value in Playwright traces. Under `PWDEBUG` it uses `fill()`.

The fixtures that sign in have their own timeout, longer than a test's, because
signing in takes longer than a test's own budget.

A spec that needs the same user in a new browser session uses the
`openFreshSession` fixture. It opens a page in a new browser context that keeps
only the auth cookie of the test's own page, so the service holds none of the
first session's journey state. The fixture closes every context it opened.

`E2E_SESSION_REUSE=off` is the kill switch: every test signs in for itself
again. The CDP config caps workers at 4 when reuse is off; against the
docker-compose stack re-cap them yourself (e.g. `-- --workers=4`).
Reuse is on by default against both the docker-compose stack and CDP.
`ENVIRONMENT=dev npm run probe:cdp-session-reuse` passed against dev on
2026-09-15 for animals-frontend, admin and ins-frontend — it signs in once per
service and proves load-balanced replicas honour a session minted against
another. Re-run it before relying on reuse against a different CDP
environment.

The `docker-compose` config targets `localhost:3000` / `localhost:3002` /
`localhost:3003` / `localhost:3005`, so start the workspace stack first. CI
runs `npm run test:docker-compose:ci` against that stack via the workspace
reusable workflow.

### Asserting which journey page is open

- Which page is open: the page object's `expectedUrlPattern(reference)`. It matches the page whichever trail its address carries.
- The exact trail: the page object's `expectedUrlPatternOnTrail(reference, places)` for a `toHaveURL` matcher, or `expectedUrlOnTrail(reference, places)` for an exact `href` value. Pass the page objects' own `slug`s and the `TRAIL_START` places. A spec never types a `?from=` query.
- Opening a page on a trail: `openOnTrail(reference, places)` builds its address the same way.
- An assertion two specs share lives in a `*-checks.ts` module under `page-objects/shared/` (`journey-checks.ts`, `type-ahead-checks.ts`). A flow or page object holds no assertion.
- A new browser session for a Back check uses `openFreshSession`, described under "Authenticated session reuse".

### Domains, test suites and projects

Tests are split into domains, each a functional area of the product. One
or more services serve a domain: `animals` covers the animals frontend and
backend, and `ins` covers the ins frontend, ins backend and address book.
The admin app has several domains, which share its front end and base URL:
`admin` for what every journey shares, `admin-animals` and `admin-plants`
for each journey's pages, and `admin-animals-dlq`, whose specs reach a
service (the dynamics gateway) the other admin specs do not. Their flows and
page objects live under `flows/admin/` and `page-objects/admin/`.
A domain's specs live under its own
`tests/<domain>/` directory, and its base URL is resolved from the spec's
directory. `DOMAINS` in
[`utils/playwright/domain-base-urls.ts`](utils/playwright/domain-base-urls.ts)
is the single source of this roster; every other list of domains in the repo
is derived from it or kept in step with it by hand:

| Domain              | Front end                          | Directory                  |
| ------------------- | ---------------------------------- | -------------------------- |
| `animals`           | `trade-imports-animals-frontend`   | `tests/animals/`           |
| `admin`             | `trade-imports-ins-administration` | `tests/admin/`             |
| `admin-animals`     | `trade-imports-ins-administration` | `tests/admin-animals/`     |
| `admin-animals-dlq` | `trade-imports-ins-administration` | `tests/admin-animals-dlq/` |
| `admin-plants`      | `trade-imports-ins-administration` | `tests/admin-plants/`      |
| `ins`               | `trade-imports-ins-frontend`       | `tests/ins/`               |
| `plants`            | `trade-imports-plants-frontend`    | `tests/plants/`            |

A test suite is a group of specs you run together: a domain's directory, or one
test type within it such as `tests/animals/e2e/`. Select one or several by path:

```bash
npm run test:docker-compose -- tests/animals/ tests/ins/e2e/
```

Always end a directory with `/`. Playwright reads the path as a regex, so
`tests/admin` would also run `tests/admin-animals/`, and
`tests/admin-animals` would also run `tests/admin-animals-dlq/`.

A Playwright project is browser config only. Both configs have `chromium`, which
runs every domain, plus opt-in `firefox`, `webkit`, `mobile-webkit` and `mobile-chromium` projects for the
[cross-browser tests](#cross-browser-tests).

Within a domain directory, specs are grouped by test type, then by feature:

```text
tests/<domain>/
  a11y/
  e2e/
    features/
      address-book/   (animals and ins)
    pages/
    journeys/
    visual/
  security/
```

Folders only organise specs: type tags (`@a11y`, `@active`, `@compose`, `@dynamics`, `@idm`, `@visual`)
select the test type, and the directory selects the domain. A service tag, such as
`@ins-backend`, is a different kind: it names a service whose pull request
should also run the spec, whatever test type or domain the spec is in (see
[GitHub Actions workflow](#github-actions-workflow)).

`@idm` marks specs that sign in through the INS auth service, so they need the
stack's `idm` and `auth` profiles. Locally they run through
`npm run test:docker-compose:idm`. On a pull request, the workspace's e2e
workflow runs them through `npm run test:docker-compose:idm:ci`, in a job of
their own, for the repos whose entry in its `config/e2e-tests-pr-scope.json`
sets `idm`.

The runs that take the whole suite (`test` and `test:security` on CDP;
`test:docker-compose`, `test:docker-compose:ci` and the passive security run on
the stack) set `LEAVE_OUT_OPT_IN_TAGS=true`. Both Playwright configs then leave
out every spec tagged with an opt-in tag (`@a11y`, `@active`, `@dynamics`,
`@idm`), and `@visual` too under `PROFILE=security`; the CDP config also leaves
out `@compose`. The list lives in `utils/playwright/opt-in-tags.ts`, so a new
opt-in tag goes there alone. A run of one opt-in tag picks it with `--grep`.

`npm run lint` runs `lint:suite-tags` to keep the two in step: a test under `a11y/` must carry
`@a11y`, one under `security/` must carry `@active`, and one under `e2e/` neither.

`@duplicated-in-frontend` marks an end-to-end spec whose behaviour the frontend's own FIT suite also proves, so a reader knows the check exists in both places.

## Local Testing

### Local workspace stack

1. From the [workspace root](https://github.com/DEFRA/trade-imports-workspace),
   start the locally built stack:

   ```bash
   tim docker dev
   ```

2. Run every domain with `npm run test:docker-compose`, or one domain with
   its own script, e.g. `npm run test:docker-compose:plants` (see
   [Running one domain](#running-one-domain)).

`npm run test:docker-compose` targets the stack animals frontend on :3000, the
ins frontend on :3002, the high-risk plants frontend on :3003 and the
administration service on :3005.

To debug, append Playwright flags, e.g.
`npm run test:docker-compose -- --headed --workers=1`.

The suite does not wipe the database before it runs, and does not need to.
Every spec creates the state it asserts on through the front door (the
backend API), scoped to that run, so the specs pass against a database that
already holds the records of earlier runs.

For the security (OWASP ZAP) profiles against this stack, see
[Security Testing](#security-testing) below.

The `@idm` specs sign in through the INS auth service, the IDM stub and the
routing proxy on :3004, so they need the stack's every default profile plus the
opt-in `idm` and `auth` ones. They reach three services through the proxy: the
INS front door's `/auth/next`, the proxy's own `/administration/next`
forwarding, and ins-administration's `/next/session`. To try a change to any of
them, start the stack on your branch's images, then run the specs:

```bash
tim docker up --branch <your-branch> --profile database --profile infrastructure --profile servicebus --profile stubs --profile backend --profile frontend --profile idm --profile auth
npm run test:docker-compose:idm
```

Naming one `--profile` starts only the profiles named, so name them all. The
workspace's `docker/stack/AGENTS.md`, "Signing in end to end through the auth
service", says more.

`IDM_STUB_USERS` (`domain/ins/constants/idm-stub-users.ts`) copies users from
the workspace's `docker/stack/idm/accounts.json`, which the IDM stub seeds.
`STACK_SESSION_SEALING_KEY_VERSION`
(`domain/ins/constants/auth-session.ts`) is the `SESSION_SEALING_KEY_VERSION`
the workspace stack sets on `trade-imports-auth`.

#### Workspace stack commands (run from the workspace root)

| Command                     | Purpose                                                |
| --------------------------- | ------------------------------------------------------ |
| `tim docker up`             | Start the full stack from published images             |
| `tim docker dev`            | Start the stack built from local source under `repos/` |
| `tim docker down`           | Stop the stack and wipe volumes                        |
| `tim docker bounce-backend` | Rebuild and recreate the backend container             |

See `docker/stack/AGENTS.md` in the workspace for the full flag reference.

### Target CDP environments (from local machine)

To run tests against a CDP environment from your local machine (on the CCoE AWS OpenVPN):

1. Set these in your `.env`:

   ```bash
   PLAYWRIGHT_ENVIRONMENT=dev   # or test, perf-test
   CDP_LOCAL=true
   DEVELOPER_API_KEY=<your developer API key from the CDP Portal>
   ```

2. Run tests with `npm test`.

CDP blocks direct calls to its backend services from outside its network, so
global set-up cannot reach the backend or the address book without
`CDP_LOCAL=true`. That setting sends those calls through the protected
ephemeral gateway, which needs `DEVELOPER_API_KEY` as `x-api-key`. The run
stops at once if `CDP_LOCAL=true` and the key is missing. The CDP Portal run
sits inside CDP and needs neither.

Use `.env.example` as a template.
When running via the CDP Portal, `ENVIRONMENT` is provided by the portal; use `PLAYWRIGHT_ENVIRONMENT` and avoid setting `ENVIRONMENT` locally.

### Capping parallel browsers (`PLAYWRIGHT_WORKERS`)

Set `PLAYWRIGHT_WORKERS` to limit how many browsers Playwright runs at once, because the device is usually the bottleneck. Use a whole number or a percentage, for example `PLAYWRIGHT_WORKERS=2` on a 16 GB machine running the full Docker stack.
If it is not set, Playwright's default applies (50% of cores on CI).

## Cross-browser tests

Tests tagged `@cross-browser` run in Playwright's browsers (Firefox, WebKit, an emulated iPhone 17 and an emulated Pixel 10) and on BrowserStack (Edge and Chrome on Windows 11, WebKit on macOS, and `@ios` tests on real iPhones). Commands for each domain:
[animals](tests/animals/cross-browser/README.md) and
[ins](tests/ins/cross-browser/README.md).

See [`docs/cross-browser.md`](docs/cross-browser.md) for the strategy and how it works.

## Visual Regression Tests

Visual regression tests (tagged `@visual`) guard rendered composition — layout, spacing, colour, and typography as the user sees the page. They compare screenshots against committed baseline images and fail if any pixels differ outside the masked regions.

Baselines are stored alongside their spec files in `*-snapshots/` directories and must be committed. They are Linux-only (`*-linux.png`). Visual specs import `test` from `@fixtures/visual`, which skips them on any other platform, so they run only in the e2e suite on GitHub Actions and on CDP, and in the Linux update script below. Run locally on macOS, they are reported as skipped.

Visual specs run headless whatever the project setting, because headed mode uses OS font rendering, which produces pixel differences against a headless baseline.

The declaration specs set the date of declaration to a fixed string before the screenshot instead of masking it, because the server writes today's date into the page text and a mask is as wide as that text, which changes with the day and month. `freezeDatePickersAt` does not reach that text: it stops the browser clock and moves each date picker's served bounds, and changes nothing the server has already written. The date's strong emphasis is proved by the declaration e2e specs.

On Linux, run against the stack with `npm run test:docker-compose:visual` (or
`test:docker-compose:animals:visual` for `animals` alone, `test:docker-compose:plants:visual` for `plants` alone). `animals` and `plants` have `@visual` specs.

Regenerate the baselines against the stack frontend with
`npm run test:visual:update:linux`, which renders them in a Linux container. It runs
every `@visual` spec and writes the updated snapshots into the working tree for commit.
Narrow to one spec (or title via `--grep`) by passing Playwright args after the command,
and add `--update-snapshots=missing` to write only new baselines:

```bash
./bin/update-visual-baselines-linux.sh tests/animals/e2e/visual/origin-of-import.visual.spec.ts
```

The Linux script points the service URLs at `host.docker.internal`, because inside the container `localhost` is the container. It also runs the container with `--add-host=localhost:host-gateway`, which maps `localhost` to the host, so any URL the script does not override and that still names `localhost` reaches the stack too.

Every full-page screenshot of a notification page masks the whole status strip. It renders
from the first request and holds the notification reference, which is minted per run. The
whole strip is masked, not the reference alone, so the masked box stays a fixed size. The
strip's own content is covered by `tests/animals/e2e/features/reference-strip.spec.ts`.

A calendar screenshot depends on today's date twice: the browser's today picks the month and
the highlighted day, and the server's today sets each picker's `data-min-date` and
`data-max-date`. `freezeDatePickersAt` (`utils/frozen-date-picker.ts`) stops the browser clock
on a fixed day and moves the served bounds by the same number of days, so the calendar looks
as it would if that day were today.

## Security Testing

Two profiles run a DAST scan with [OWASP ZAP](https://www.zaproxy.org/) as a proxy, driven by real Playwright journeys rather than a crawler:

- `security` — passive scan across the e2e suite, cheap enough to run broadly
- `security:active` — passive plus a scoped active scan against the `@active` suite; docker-compose only, because that suite is destructive

See [`docs/security.md`](docs/security.md) for how to run it, what is scanned and why, and how the run is gated.

## Running Tests on GitHub

E2E tests run in GitHub Actions via the workspace's reusable workflow, which starts the workspace stack with `tim docker up --branch <branch>` and runs this repo's published test image against it, with reports published to GitHub Pages.

### GitHub Actions workflow

The `/.github/workflows/workspace-e2e-tests.yml` workflow triggers after `Publish Branch Image` completes and calls `DEFRA/trade-imports-workspace/.github/workflows/e2e-tests.yml@main` with the branch name, then reports the result back to the PR.

A service tag (`config/service-tags.ts`, for example `@ins-backend`) marks a spec in another domain that the service's pull request should also run. `npm run lint` fails if a spec carries the tag of a service whose pull request already runs the spec's domain by path, as `config/service-tags.ts` maps it.

### Scheduled security scan

`.github/workflows/scheduled-security-scan.yml` calls the workspace's `security-active-scan.yml` at 01:00 UTC on weekdays, and on manual dispatch. See [`docs/security.md`](docs/security.md).

## Running Tests via CDP Portal

Test Suite URL: https://portal.cdp-int.defra.cloud/test-suites/trade-imports-ins-tests (requires CCoE AWS OpenVPN).

In the CDP Portal, provide a `PROFILE` value to choose which test suite the container runs via `entrypoint.sh`.
If `PROFILE` is not set, the `default` profile is used.

| PROFILE              | Test suite                                                                                     | NPM script                   |
| -------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------- |
| `default` (or unset) | the same as `e2e`                                                                              | `npm test`                   |
| `e2e`                | e2e test suite                                                                                 | `npm test`                   |
| `a11y`               | accessibility test suite                                                                       | `npm run test:a11y`          |
| `dynamics`           | Dynamics checks (`@dynamics`), see [Dynamics checks](#dynamics-checks)                         | `npm run test:dynamics`      |
| `cross-browser`      | `@cross-browser` tests in Firefox, WebKit, iPhone 17 and Pixel 10                              | `npm run test:cross-browser` |
| `browserstack`       | `@cross-browser` tests on BrowserStack Windows and macOS, `@ios` tests on its iPhones          | `npm run test:browserstack`  |
| `security`           | security test suite (ZAP passive scan)                                                         | `npm run test:security`      |
| `security:active`    | **not supported on CDP** — refused by `entrypoint.sh`; run it against the docker-compose stack | —                            |

The profiles above run every domain. To run one domain's suite only, prefix the
suite with its domain name as `<domain>:<suite>`:

| PROFILE                    | Test suite                                                                                          |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| `<domain>:e2e`             | that domain's e2e suite (`npm test -- tests/<domain>/`)                                             |
| `<domain>:a11y`            | that domain's accessibility suite                                                                   |
| `<domain>:dynamics`        | that domain's Dynamics checks (`@dynamics`)                                                         |
| `<domain>:cross-browser`   | that domain's `@cross-browser` tests                                                                |
| `<domain>:browserstack`    | that domain's `@cross-browser` tests on BrowserStack Windows and macOS, `@ios` tests on its iPhones |
| `<domain>:security`        | that domain's security suite (ZAP passive scan)                                                     |
| `<domain>:security:active` | **not supported on CDP**, as `security:active`                                                      |

`<domain>` is one of `animals`, `admin`, `admin-animals`,
`admin-animals-dlq`, `admin-plants`, `ins` or `plants`, e.g.
`animals:a11y` or `plants:e2e`. A domain with no specs of a test type (for example
`plants:a11y` today) fails with Playwright's "No tests found".

Calls that leave CDP for the internet go through the CDP proxy
(`HTTP_PROXY`), which the `externalRequest` fixture uses. Journey and
service calls stay direct.

### Dynamics checks

`@dynamics` tests prove a submitted notification reaches a domain's Dynamics
instance (animals: PIMS Dynamics). They run only through `PROFILE=dynamics` or
`<domain>:dynamics`, and are excluded from the e2e, a11y, security and
docker-compose runs.

They query the Dataverse Web API, so they need these settings (from the test suite's
app-config and secrets on CDP, `.env` locally; see `.env.example`):

- `ANIMALS_DYNAMICS_URL` — the PIMS Dynamics environment
- `DATAVERSE_TENANT_ID`, `DATAVERSE_CLIENT_ID` — the app registration
- `DATAVERSE_CLIENT_SECRET` — its secret

A missing setting fails the test at once, naming the variable, before any journey
runs. The tests skip on the docker-compose stack, which has no PIMS Dynamics. On CDP their
Dataverse calls go through the CDP proxy (see [Running Tests via CDP Portal](#running-tests-via-cdp-portal)),
which must allow `login.microsoftonline.com` and the Dynamics host for this test suite.

**The suite is for CDP.** Run `npm run test:dynamics` from a laptop only to debug it or
write a new test: use the laptop-to-CDP `.env` (`CDP_LOCAL=true`, `PLAYWRIGHT_ENVIRONMENT`)
plus the settings above.

Tests are run from the CDP Portal under the Test Suites section. See the requirements below for how the portal run executes and publishes results.

### CDP Portal requirements

- The CDP Portal run depends on the image being built/published by `/.github/workflows/publish.yml` (from this repo's `Dockerfile`).
- The container entrypoint (`entrypoint.sh`) must exit `0` on success and a non-zero code on failure.
- Reports are published to S3 by `npm run report:publish` (which runs `./bin/publish-tests.sh` and uses `RESULTS_OUTPUT_S3_PATH`).

## Developer Workflow

### Linting

This project uses **ESLint** and **Prettier** for code quality and formatting.

| Action                   | Command                | Tool       |
| ------------------------ | ---------------------- | ---------- |
| Check for linting issues | `npm run lint`         | ESLint     |
| Auto-fix linting         | `npm run lint:fix`     | ESLint     |
| Format code              | `npm run format`       | Prettier   |
| Check code formatting    | `npm run format:check` | Prettier   |
| Type check TypeScript    | `npm run typecheck`    | TypeScript |

### Commit Checklist

Before committing changes:

- Run `npm run lint:fix` to auto-fix linting issues
- Run `npm run format` to format code
- Run `npm run typecheck` to check types (recommended)

### Pre-commit Hooks

This project uses **Husky** and **lint-staged** to automatically validate code quality before commits. The pre-commit hook checks linting (ESLint) and formatting (Prettier) on staged files only. If checks fail, the commit is blocked.

## Troubleshooting

### Tests fail with browser not found

Run `npx playwright install` to install required browsers.

### TypeScript errors

Ensure TypeScript is properly installed and `tsconfig.json` is configured correctly.

### Tests timeout

Raise the run-wide timeout in `playwright.config.ts`. Raise a single test's timeout with `setTestTimeout` from `@utils/playwright/test-timeout`, which leaves a test with no timeout, as in debug mode, with none.

### Apple Silicon Docker build fails

Build with `--platform=linux/amd64` due to the AWS CLI v2 dependency:

```bash
docker build --platform=linux/amd64 .
```

## Resources

- [Playwright Documentation](https://playwright.dev/)
- [Playwright TypeScript Guide](https://playwright.dev/docs/intro)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
