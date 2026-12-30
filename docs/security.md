# Security testing

A DAST scan with [OWASP ZAP](https://www.zaproxy.org/) as a proxy. Playwright drives real signed-in journeys through ZAP rather than letting it crawl, so ZAP sees what a real session touches and attacks that. A route no spec drives is invisible to the scan, which is why the `@active` specs are chosen by hand.

## Profiles

| Profile           | Suite                                               | Attacks           | Use                             |
| ----------------- | --------------------------------------------------- | ----------------- | ------------------------------- |
| `security`        | The e2e suite, without the opt-in tags or `@visual` | No — passive only | Cheap, run broadly              |
| `security:active` | The `@active` suite only                            | Yes               | Deliberate; docker-compose only |

`@active` is left out of the passive profile because it walks the same journeys a second time and includes destructive steps. The profile comes from the `PROFILE` environment variable rather than `--grep @active`, because Playwright's config cannot see `--grep`.

## Where it runs

- **CDP portal.** `PROFILE` (`security` or `<domain>:security`) runs `entrypoint.sh` with `playwright.config.ts` against the deployed environment. It refuses `security:active`, since the `@active` suite deletes notifications, documents and DLQ messages and the scan replays each with fuzzed payloads, and it refuses prod. Both refusals come before ZAP starts.
- **GitHub Actions.** `.github/workflows/scheduled-security-scans.yml` calls the workspace's `security-scans.yml` at 01:00 UTC on weekdays and on manual dispatch. It runs the full `security` profile and the full `security:active` profile in parallel, each against its own stack on its own runner. Each report is encrypted with the `ZAP_REPORT_PASSWORD` secret and published to GitHub Pages, under `security-passive/<date>/` and `security-active/<date>/`. Reports older than 7 days are pruned from both.
- **Locally**, with `playwright.docker-compose.config.ts`, as below.

## Running locally

1. From the [workspace root](https://github.com/DEFRA/trade-imports-workspace), start the stack and ZAP: `tim docker up`, then `tim docker up --profile security`. The compose healthcheck waits until ZAP answers.
2. Run `npm run test:docker-compose:security` or `npm run test:docker-compose:security:active`.
   - Per domain: `test:docker-compose:<domain>:security[:active]` for `animals`, `admin`, `admin-animals` and `ins`, and `test:docker-compose:admin-animals-dlq:security:active`. `plants` and `admin-plants` have no local per-domain scripts yet; CDP accepts `plants:security` and `admin-plants:security`.
   - A per-domain run sets `ZAP_SCOPE`, so the gate checks only that domain's contexts and the report says it is scoped. Only the full `security:active` run is a clean bill of health.
3. Leave ZAP running between runs, or `docker stop trade-imports-zap-1`.

Reports land in `zap-report/` (gitignored). Each run clears the reports first, so two domains run back to back keep only the second. `_zap_clean` never removes the folder itself, because ZAP bind-mounts it.

ZAP writes its own log to `zap-report/zap.log`; `docker logs -f trade-imports-zap-1` shows it live. Locally and on GitHub Actions, `zap-log.html` and the gate's error count cover only this run: emptying a file ZAP holds open pads it with NUL bytes on a Mac, so the gate starts reading at an offset `_zap_prime_context` records. On CDP, `entrypoint.sh` publishes the whole log once ZAP has exited.

> **Docker Desktop for Mac:** ZAP needs `network_mode: host` to resolve the stack's `localhost` OIDC redirects. OrbStack supports this out of the box; Docker Desktop needs 4.34+ with host networking turned on in Settings.

Locally ZAP is the `docker/stack/security.compose.yml` container. On CDP it is a background `zap.sh -daemon` in the test container, and `wait_for_zap` waits up to 120 seconds for its API. Both start it with `-silent`, so it makes no update, news or telemetry calls, and both leave its heap at `zap.sh`'s default of a quarter of the memory it can see.

- ZAP listens on port 9095, outside the 3000s range the Node apps use and the 8085-and-up range the Java services use.
- On CDP `ZAP_PLAN_DIR` is absolute (`/app/zap`), because `zap.sh` changes directory to `/zap` before it starts.
- The gate wraps `zap.log` and the JSON report as HTML, because CDP's report viewer answers 403 for a file that is not `.html` and staticrypt encrypts only `.html`.
- The gate copies `playwright-report` whole, because its attachments sit in `data/`.

## What gets scanned

| Service                            | Local port | ZAP context       |
| ---------------------------------- | ---------- | ----------------- |
| `trade-imports-animals-frontend`   | 3000       | `frontend`        |
| `trade-imports-ins-administration` | 3005       | `admin`           |
| `trade-imports-ins-frontend`       | 3002       | `ins`             |
| `trade-imports-animals-backend`    | 8085       | `animals-backend` |
| `trade-imports-plants-backend`     | 8091       | `plants-backend`  |
| `trade-imports-address-book`       | 8089       | `address-book`    |

The active scan attacks only the three frontend contexts (`activelyScannedContexts` in `config/zap.ts`); their own calls carry attacks on to the APIs. The APIs are scanned passively: the API clients are `request.newContext` calls handed the project's proxy (`fixtures/seed-context.ts`), so seeding and assertion calls reach ZAP. `utils/playwright/global-setup.ts`'s calls do not go through ZAP. Fuzzing the APIs for other organisations' ids (IDOR) is off by choice.

Each context leaves out `/health` and static assets on the Node apps, and the actuator endpoints on the Java services. The frontend contexts also leave out sign-out (`/auth/sign-out`, `/auth/sign-out-oidc` and admin's `/signout`), because attacking it would end the session the scan relies on. Sign-in stays in scope.

The three `zap/automation-*.yaml` plans are hand-written and cannot share a block, so `utils/zap/plans.test.ts` (in `npm run test:unit:security-tooling`) keeps their contexts and jobs in step.

The active scan cannot attack the animals upload form's body: ZAP 2.17 throws on a `multipart/form-data` body, so `automation-active.yaml`'s `activeScan-config` job turns that input vector off. The page's URL, path, headers and cookies are still attacked, and the passive scan sees all of it.

| Not scanned                          | Why                                                                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `trade-imports-defra-id-stub` (3007) | A temporary stub we do not own, seen passively and never attacked. Our own `/auth/sign-in` and `/auth/sign-in-oidc` handlers are in scope. |
| `cdp-uploader` (7337)                | A platform component. The frontend forwards uploads to it server-side, so it never enters the site tree.                                   |
| `trade-imports-ins-backend` (8090)   | An SQS consumer with no HTTP routes. Its boundary is the queue, which DAST cannot reach; the API that produces its events is scanned.      |

Every other spec starts signed in, so the three `@active` `*-auth.spec.ts` specs (admin, animals, ins) are the only ones that drive sign-in through ZAP, from `COLD_START`. They never sign out: that would end the sessions the active scan replays.

## Gating

`utils/zap/run-and-gate.ts` fails a run on any of these:

- **A High alert** (riskcode 3). Every other risk only warns.
- **A time cap.** Every `activeScan` job sets `maxScanDurationInMins: 90`, written in each job because ZAP 2.17 rejects a variable there with only an "Invalid value" log line. The gate reads the cap with `activeScanCapMins`, which refuses a plan whose jobs do not share one numeric cap. 90 minutes because the frontend job takes about 40 locally and CI runs 2-3 times slower. A scan that ends at the cap was cut short, and an incomplete scan with no findings is a false clean.
- **An actively scanned context that was not scanned** (active profile): a context with an empty URL, no recorded traffic, or no active scan reaching its site.
- **A context with no traffic, or an unfinished passive scan** (passive profile): every context in scope, the APIs included.
- **An error**: a failed ZAP plan, a ZAP API error or a missing JSON report.

The germinal products routes are driven in `tests/animals/security/germinal-products/journey.spec.ts`: every page from the start address through the declaration and confirmation, the private transporter add pages, Upload documents and its scan status route, the overview and the list.

`_zap_prime_context` starts a new ZAP session, so a run holds nothing from the one before. The gate writes `index.html` before it exits. Its Failures box lists scan problems, and an error shows its stack; a failing High shows in the sites table and ZAP's own report. The gate's error gives only counts, by risk and by kind of failure, and those counts are all a failing nightly run writes to the public Actions log.

On CDP, `entrypoint.sh` runs the gate even when the passive specs fail: `PLAYWRIGHT_OUTCOME=failure` makes `index.html` say the run was partial, and the run stays red. Its fallback `index.html` appears only when the gate stopped before writing one.

### Alert filters

An accepted alert is a filter in the `alertFilter` job of `zap/automation-context.yaml`, which runs before the specs, since ZAP filters only alerts raised after the job. The filters are global, and `deleteGlobalAlerts: true` drops the previous run's. Use ZAP's own fields (`ruleId`, `newRisk`, `url` with `urlRegex: true`, and `parameter`, `evidence` or `attack` to narrow it), with a one-line YAML comment giving the reason. The list is empty: no alert is accepted.

A `False Positive` filter sets the alert's confidence to 0, and every report job leaves confidence 0 out, so the alert leaves the JSON report the gate reads. A `newRisk: Info` filter keeps the alert at Info, which the gate only warns on.
