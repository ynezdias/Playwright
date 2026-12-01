<div align="center">

# 🎭 Loop Playwright Automation Framework

**One JSON file. One test definition. Every scenario covered.**

A data-driven end-to-end test suite that logs in to an Asana-style project board and proves each task is in the right column, with the right tags.

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Tests](https://img.shields.io/badge/tests-22%20passing-brightgreen)

</div>

---

## 👋 What this is

This is my submission for the Loop technical evaluation. The brief asked for six checks against a [demo project board](https://create-asana-like-pr-39y5.bolt.host/). Each check logs in, opens a project, and confirms that a task sits in the expected column with the expected tags.

The easy route would have been six copy-pasted tests. Instead, **all six scenarios live in a single JSON file**, and one test definition turns each entry into its own named, independent test. Want a seventh scenario? Add seven lines of JSON. No code changes. (I tried it, and it worked first time.)

## ⚡ Quick start

```bash
git clone <this-repo-url>
cd <repo-folder>
npm ci
npx playwright install chromium

cp .env.example .env      # then add the credentials from the evaluation brief
npm test
```

That's it. You should see **22 passing tests** in about ten seconds.

## 🧭 How it works

```mermaid
flowchart LR
    JSON["📄 task-scenarios.json"] --> V["✅ Validate data<br/>fail fast on typos"]
    V --> Spec["🔁 One test per scenario"]
    Spec --> F["🧩 Fixtures<br/>inject page objects"]
    F --> LP["LoginPage"]
    F --> PP["ProjectsPage"]
    F --> BP["BoardPage"]
    LP & PP & BP --> PW["🌐 Chromium"]
    PW --> A["🎯 Scoped checks<br/>column → card → tags"]
    A --> R["📊 HTML report<br/>screenshots · video · trace"]
```

Every test reads like the brief itself:

```ts
await loginPage.login(getCredentials());
await projectsPage.openProject(scenario.project);
await boardPage.verifyTask(scenario.task, scenario.status, scenario.tags);
```

And here's what a scenario looks like:

```json
{
  "id": "TC-005",
  "project": "Mobile Application",
  "task": "Offline mode",
  "status": "In Progress",
  "tags": ["Feature", "High Priority"]
}
```

## ✅ What gets tested

| ID | Project | Task | Column | Tags |
| --- | --- | --- | --- | --- |
| TC-001 | Web Application | Implement user authentication | To Do | Feature, High Priority |
| TC-002 | Web Application | Fix navigation bug | To Do | Bug |
| TC-003 | Web Application | Design system updates | In Progress | Design |
| TC-004 | Mobile Application | Push notification system | To Do | Feature |
| TC-005 | Mobile Application | Offline mode | In Progress | Feature, High Priority |
| TC-006 | Mobile Application | App icon design | Done | Design |

For each one, `verifyTask` checks four things, in this order:

1. 🗂️ The status column exists.
2. 📌 The task appears **exactly once inside that column**, not just somewhere on the page.
3. 🔍 The task appears exactly once on the whole board, so a stray duplicate in another column would fail.
4. 🏷️ The card's tags are **exactly** the expected set: nothing missing, nothing extra, in any order.

On top of the six acceptance tests, there's one test that a bad password is rejected and 15 browser-free tests for the data validator.

## 🧠 The thinking behind it

**I looked before I wrote.** Before writing a single locator, I opened the app with Playwright and studied the real page. Three findings shaped the code:

- The URL never changes after login (it's a single-page app), so checking the URL would prove nothing. Instead, the test waits for the **Logout** button to appear.
- A project is already selected when you log in, so after clicking a project the test confirms the header actually shows it.
- Column headings include a live count, like `To Do (2)`, so they're matched with a pattern instead of exact text.

**Scoped checks prevent false passes.** "Is the task on the page?" would happily pass with the task in the wrong column. "Is there a Feature tag?" would pass if the tag belonged to a different card. So every check narrows down: column, then card, then that card's tags.

**Bad data never reaches the browser.** A typo like `"staus"` or `"In progress"` would otherwise turn into a confusing browser failure. The JSON is validated when it's loaded, so problems such as duplicate IDs, unknown statuses, blank or space-padded values and malformed tag lists are all reported together, before a browser even launches.

**Every test stands on its own.** Each test gets a fresh browser, logs in itself and shares nothing with the others. Run one with `-g TC-005`, or run them all in parallel.

**No sleeps, no guesswork.** There isn't a single `waitForTimeout` in the suite. Everything waits on real conditions through Playwright's auto-waiting assertions.

**Parallelism was measured, not assumed.** I stress-tested the browser tests at 6 workers, repeated 5 times: **35/35 passed, with zero flakes.** The config uses 4 workers locally and 2 on CI to be kind to the shared demo host. CI gets one retry for network blips, and any retried pass is labelled **flaky** in the report, never hidden.

## 🧪 Proving the tests can fail

Green checkmarks only mean something if the tests can also go red. So I deliberately broke the test data, watched each test fail for the right reason, then restored the file and re-ran everything green.

<details>
<summary><b>See all the experiments</b></summary>

<br>

| Experiment | What I changed | What happened |
| --- | --- | --- |
| Wrong status | TC-002 `To Do` → `Done` | ❌ `Task "Fix navigation bug" should appear exactly once in the "Done" column`: expected 1, received 0 |
| Wrong tag | TC-005 `High Priority` → `Urgent` | ❌ `Tags on the "Offline mode" card should be exactly [Feature, Urgent]`, with a diff showing `"High Priority"` |
| Extra tag on card | TC-001 expects only `Feature` | ❌ Diff shows the card also has `"High Priority"` |
| Task doesn't exist | TC-003 → `Nonexistent task title` | ❌ `should appear exactly once in the "In Progress" column`: received 0 |
| Project doesn't exist | TC-004 → `Mobile App` | ❌ `Project "Mobile App" should be listed exactly once in the sidebar` |
| Duplicate ID + bad status | TC-006 id → `TC-005`, TC-004 status → `Doing` | ❌ Stopped before any browser launched, listing both problems |
| Duplicate ID + padded name | TC-003 → `"Design system updates "` | ❌ Stopped before any browser launched, listing both problems |
| Missing credentials | `.env` removed | ❌ `Missing environment variable APP_USERNAME…` |
| Adding a scenario | Appended TC-007 to the JSON only | ✅ New test appeared and passed with no code change |

Every failure came with a screenshot, a video, a step-by-step trace and an error summary.

</details>

## 📊 Results

Local run on Windows 11, Node 22, Playwright 1.65.1, Chromium:

```
npm run typecheck   →  no errors
npm test            →  22 passed (9.6s)
stress run          →  35 / 35 passed at 6 workers × 5 repeats, 0 flaky
```

![HTML report showing all browser tests passing](docs/html-report.png)

## 🛠️ Commands

| Command | What it does |
| --- | --- |
| `npm test` | Run everything, headless |
| `npm run test:headed` | Watch it run in a real browser window |
| `npm run test:demo` | One visible browser at a time; add `SLOW_MO=500` (ms) to slow each step |
| `npm run test:ui` | Playwright's interactive UI mode |
| `npm run test:debug` | Step through line by line with the Inspector |
| `npm run test:report` | Open the latest HTML report |
| `npm run typecheck` | Strict TypeScript check |

Run a single scenario with `npx playwright test -g "TC-003"`.

## 🔐 Configuration

Credentials never live in the code. Copy `.env.example` to `.env` (it's git-ignored) and fill it in:

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_USERNAME` | ✔ | From the evaluation brief |
| `APP_PASSWORD` | ✔ | From the evaluation brief |
| `BASE_URL` | – | Defaults to the demo app |
| `SLOW_MO` | – | Milliseconds to pause between browser actions, handy for demos. Off by default |

For GitHub Actions, add `APP_USERNAME` and `APP_PASSWORD` as repository secrets under **Settings → Secrets and variables → Actions**. On every push, the workflow installs dependencies, type-checks, runs the suite and uploads the HTML report. When something fails, it also uploads the screenshots, videos and traces.

## 📁 Project structure

```
├── src/
│   ├── data/task-scenarios.json        ← the scenarios (single source of truth)
│   ├── pages/
│   │   ├── LoginPage.ts                ← login form, success and error states
│   │   ├── ProjectsPage.ts             ← sidebar navigation
│   │   └── BoardPage.ts                ← columns, cards, tags, verifyTask()
│   └── utils/
│       ├── validation.ts               ← scenario type + data validator
│       ├── test-data.ts                ← loads and validates the JSON
│       └── env.ts                      ← reads credentials, clear error if missing
├── tests/
│   ├── task-validation.spec.ts         ← the data-driven suite
│   ├── login.spec.ts                   ← invalid-login check
│   ├── unit/scenario-validation.spec.ts← validator tests (no browser)
│   └── fixtures/test-fixtures.ts       ← hands page objects to each test
├── .github/workflows/playwright.yml    ← CI pipeline
└── playwright.config.ts
```

## ⚖️ Honest trade-offs

No framework is perfect. Here's what I'd want a reviewer to know:

- **Some locators follow the page structure.** The board's columns and cards have no test IDs or accessibility roles, so they're found through their headings. If the layout changes, these break loudly (nothing found), never silently.
- **Traces record typed values, including the password.** That's fine for the public demo credentials in the brief, but with real secrets I'd restrict who can download CI artifacts.
- **The list of valid statuses is fixed** to the board's four columns. A scenario for a brand-new column needs that list updated too.
- **Web Application is already open after login**, so for TC-001 to TC-003 the project click changes nothing. The header check still confirms the right project is showing.

## 🚀 What I'd do next

- Run the suite on Firefox and WebKit too.
- Log in once per worker (`storageState`) once login itself no longer needs testing every time.
- Add `data-testid` attributes to columns and cards, if the team owns the app, to make locators sturdier.
- Generate the expected data from an API or seed file so it can never drift from the app.
- Extend coverage to the Review column, empty columns, the Marketing Campaign project and logout.

---

<div align="center">

Built with TypeScript and Playwright · Thanks for taking the time to review it 🙏

</div>
