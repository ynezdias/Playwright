# Loop Playwright Automation Framework

A data-driven Playwright + TypeScript suite for the Loop technical evaluation. It logs in to the [Asana-like demo board](https://create-asana-like-pr-39y5.bolt.host/), opens a project, and checks that a task sits in the expected status column with exactly the expected tags.

All six acceptance scenarios live in one JSON file, and a single test definition turns each entry into its own independently named test. To add a scenario, you add a JSON entry. No test code changes.

## Tech stack

| Tool | Purpose |
| --- | --- |
| TypeScript (strict) | Test code, page objects, typed test data |
| Playwright Test | Browser automation, runner, fixtures, HTML report, traces |
| Node.js 22 / npm | Runtime and package management |
| dotenv | Loads credentials from a git-ignored `.env` |
| GitHub Actions | CI: type check, run suite, upload report and diagnostics |

## Features

- **Data-driven acceptance tests**: `src/data/task-scenarios.json` is the single source of truth.
- **Test-data validation before any browser starts**: missing, blank or space-padded fields, duplicate IDs, unknown statuses, bad tag arrays and typo'd field names all fail at collection with one combined error message.
- **Page Object Model**: login, project navigation and board checks each live in one class.
- **Scoped assertions**: the task is looked up inside its expected column, and tags are read only from that task's card.
- **Login automation** using credentials from environment variables, with a real post-login check.
- **Dynamic project navigation**: a single `openProject(name)` handles any project in the sidebar.
- **Failure diagnostics**: screenshot, video, trace and a custom assertion message on every failure.
- **HTML + list reporting**, plus GitHub annotations on CI.

## Architecture

```mermaid
flowchart LR
    JSON["task-scenarios.json"] --> V["validateScenarios()<br/>fail fast on bad data"]
    V --> Spec["task-validation.spec.ts<br/>one test per scenario"]
    Spec --> F["Fixtures<br/>inject page objects"]
    F --> LP["LoginPage"]
    F --> PP["ProjectsPage"]
    F --> BP["BoardPage"]
    LP & PP & BP --> PW["Playwright / Chromium"]
    PW --> A["Web-first assertions<br/>column → card → tags"]
    A --> R["List + HTML report<br/>screenshots · video · trace"]
```

## Project structure

```
├── src/
│   ├── data/task-scenarios.json     # Acceptance scenarios (single source of truth)
│   ├── pages/
│   │   ├── LoginPage.ts             # Login form, success and error states
│   │   ├── ProjectsPage.ts          # Sidebar navigation, current-project check
│   │   └── BoardPage.ts             # Column / card / tag lookups, verifyTask()
│   └── utils/
│       ├── validation.ts            # TaskScenario type + runtime validator
│       ├── test-data.ts             # Loads and validates the JSON
│       └── env.ts                   # Reads credentials, fails clearly if missing
├── tests/
│   ├── task-validation.spec.ts      # Data-driven acceptance suite
│   ├── login.spec.ts                # Negative login check
│   ├── unit/scenario-validation.spec.ts  # Validator tests (no browser)
│   └── fixtures/test-fixtures.ts    # Extends `test` with page objects
├── .github/workflows/playwright.yml
├── playwright.config.ts
└── .env.example
```

## Installation

```bash
git clone <this-repo-url>
cd <repo-folder>
npm ci
npx playwright install chromium
```

## Environment configuration

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `APP_USERNAME` | yes | Demo app username (given in the evaluation brief) |
| `APP_PASSWORD` | yes | Demo app password (given in the evaluation brief) |
| `BASE_URL` | no | Defaults to `https://create-asana-like-pr-39y5.bolt.host/` |

`.env` is git-ignored. On CI, set `APP_USERNAME` and `APP_PASSWORD` as repository secrets (Settings → Secrets and variables → Actions).

## Running the tests

| Command | What it does |
| --- | --- |
| `npm test` | Full suite, headless |
| `npm run test:headed` | Full suite with a visible browser |
| `npm run test:debug` | Step through with Playwright Inspector |
| `npm run test:ui` | Playwright UI mode (watch, time-travel) |
| `npm run test:report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` in strict mode |

Run a single scenario with `npx playwright test -g "TC-003"`.

## Acceptance test coverage

| ID | Project | Task | Expected column | Expected tags |
| --- | --- | --- | --- | --- |
| TC-001 | Web Application | Implement user authentication | To Do | Feature, High Priority |
| TC-002 | Web Application | Fix navigation bug | To Do | Bug |
| TC-003 | Web Application | Design system updates | In Progress | Design |
| TC-004 | Mobile Application | Push notification system | To Do | Feature |
| TC-005 | Mobile Application | Offline mode | In Progress | Feature, High Priority |
| TC-006 | Mobile Application | App icon design | Done | Design |

Every scenario logs in, opens its project, then calls `BoardPage.verifyTask(task, status, tags)`, which asserts, in order:

1. The status column exists.
2. The task title appears **exactly once inside that column**.
3. The task title appears exactly once on the whole board, so a duplicate in another column fails.
4. The card's tags are **exactly** the expected set: order-independent, no missing tags, no extra tags.

## Engineering decisions

- **The DOM was inspected first.** I explored the app with Playwright before writing locators. Findings that shaped the code:
  - The URL never changes after login (it's an SPA), so login success is confirmed by the Logout button appearing, not by the URL.
  - A project is pre-selected after login, so `openProject` checks that the header changed to the requested project.
  - Column headings include a live count (`To Do (2)`), so they are matched with an anchored regex: `^To Do \(\d+\)$`.
- **Locators are role-based and scoped.** Columns and cards have no ARIA roles or test IDs, so each is reached from its heading (`getByRole('heading')` → parent). Tags are `card > div > span`. Assignee and date spans sit one level deeper, so they are never matched, and no Tailwind class names are used.
- **Assertions are scoped to avoid false positives.** Checking "the task is on the page" or "a Feature tag is on the page" would pass even if the task were in the wrong column or the tag belonged to another card. Every check is scoped column → card → tags.
- **The JSON is validated before it is trusted.** A typo such as `"staus"` or `"In progress"` would otherwise run as a confusing browser failure. Bad data fails at collection, with every problem listed at once.
- **Tests are isolated.** Each test logs in within its own browser context, with no shared state, so any scenario runs alone (`-g TC-005`) or in parallel.
- **No fixed sleeps.** All synchronisation uses Playwright's auto-waiting and web-first assertions.
- **Parallelism was measured, not assumed.** The app is a static SPA with client-side auth, and the browser tests passed 35/35 at 6 workers × `--repeat-each=5` with no flakes. The config uses 4 workers locally and 2 on CI to be gentle on the shared host. CI allows 1 retry for network blips; a retried pass shows as **flaky** in the report and is never hidden.

## Test results

Local run (Windows 11, Node 22, Playwright 1.65.1, Chromium):

```
npm run typecheck     → no errors
npm test              → 22 passed (9.6s)
                         6 acceptance scenarios · 1 negative login · 15 validator tests
--repeat-each=5 --workers=6 (browser tests) → 35 passed, 0 flaky
```

![HTML report](docs/html-report.png)

### Negative experiments (do the assertions actually catch bugs?)

I temporarily corrupted the scenario data, ran the suite, then restored the file and re-ran it green.

| Experiment | Change | Result |
| --- | --- | --- |
| Wrong status | TC-002 `To Do` → `Done` | ✘ `Task "Fix navigation bug" should appear exactly once in the "Done" column`: expected 1, received 0 |
| Wrong tag | TC-005 `High Priority` → `Urgent` | ✘ `Tags on the "Offline mode" card should be exactly [Feature, Urgent]`, with a diff showing `"High Priority"` was received |
| Extra tag on card | TC-001 expects only `Feature` (card also has `High Priority`) | ✘ `Tags on the "Implement user authentication" card should be exactly [Feature]`, with a diff showing the extra `"High Priority"` |
| Nonexistent task | TC-003 title → `Nonexistent task title` | ✘ `Task "Nonexistent task title" should appear exactly once in the "In Progress" column` |
| Unknown project | TC-004 project → `Mobile App` | ✘ `Project "Mobile App" should be listed exactly once in the sidebar`: expected 1, received 0 |
| Duplicate ID + bad status | TC-006 id → `TC-005`, TC-004 status → `Doing` | ✘ Collection fails before any browser launches, listing both problems; exit code 1 |
| Duplicate ID + padded name | TC-006 id → `TC-005`, TC-003 task → `"Design system updates "` | ✘ Collection fails listing both problems; exit code 1 |
| Missing credentials | `.env` removed | ✘ `Missing environment variable APP_USERNAME…` |
| Scalability | Appended TC-007 (`API integration` / Review) to the JSON only | ✔ New test generated and passed with no code change |

Every failing test attached a screenshot, video, trace (`npx playwright show-trace …`) and an error-context snapshot.

## Known limitations

- **Structural locators.** Columns, cards and tag chips have no ARIA role or `data-testid`. They are reached from their headings via the parent element, and tags via `card > div > span`. If the app wraps a heading in another element, these locators break loudly: the column or task resolves to 0 elements. They do not break silently, as the negative experiments confirm.
- **Traces contain the password.** Playwright records typed values in traces, and CI uploads traces when a test fails. That's acceptable for the public demo credentials in the brief, but not for real secrets.
- **The status list is fixed.** `TASK_STATUSES` mirrors the board's four columns. A scenario for a brand-new column needs that list updated too.
- **Pre-selected project.** Web Application is open by default after login, so for TC-001 to TC-003 the project click is effectively a no-op. The header check still confirms the right project is open.
- **CI is untested.** The GitHub Actions workflow has not run yet. It needs the `APP_USERNAME` and `APP_PASSWORD` secrets.

## Future improvements

- Add Firefox and WebKit projects to the config.
- Log in once per worker with `storageState` if login itself stops being under test.
- Add a `data-testid` to columns and cards in the app, if the team owns it, to replace the heading → parent traversal.
- Generate the JSON from an API or seed fixture so expected data can't drift from the app.
- Cover more of the app: the Review column, empty columns, the Marketing Campaign project, logout.
