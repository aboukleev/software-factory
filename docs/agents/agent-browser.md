# Giving the agent a browser

This is how you drive a page in the app, and ask it questions.

It uses [agent-browser](https://github.com/vercel-labs/agent-browser), a CLI
built for exactly this — one command per action, an answer on stdout.

## Once, per machine

```bash
npm install -g agent-browser
agent-browser install
```

## Asking your own question

Start the app with `npm run dev` first. The examples below use
`http://localhost:5173`, the dev server's default address — if `npm run dev`
printed a different one, use that.

A screenshot is pixels. To verify a fix you need a yes or a no, so read the
DOM:

```bash
agent-browser open http://localhost:5173/courses
agent-browser find placeholder "Search courses..." fill "typescript"
agent-browser find role button click --name "Search"

# Did the search reach the URL?
agent-browser get url

# How many course cards came back?
agent-browser get count 'a[href^="/courses/"]'

# What does the empty state say, if there is one?
agent-browser get text main

# Did anything break?
agent-browser errors
agent-browser console
```

The commands worth knowing: `open`, `click`, `fill`,
`find <role|text|label|placeholder> …`, `wait`, `get text|html|attr|count|url`,
`is visible|enabled|checked`, `eval`, `snapshot` (the accessibility tree, with
refs), `screenshot`, `console`, `errors`, `close`. `agent-browser --help` has
the rest.

**Ask the page, do not ask the person.** A change you have not looked at is a
change you are reporting on trust.

Screenshots are PR evidence: a before and an after for a change that shows in
the UI.

## Two things that will bite you

**Hydration lags "networkidle".** The button is in the server HTML before
React attaches its `onClick`, so the first click can be a silent no-op. Poll
for the click's effect and click again, rather than waiting a fixed time.

**Vite re-optimizes on the first load.** On a fresh checkout, the first page
load discovers dependencies Vite has not pre-bundled, and pushes a full-page
reload a moment after the response has finished. Absorb it once against a
throwaway load before the real loop; otherwise it lands mid-interaction and
every click after it hits a page that is already navigating away.

## Factory browser

Implementation and review install the same lockfile-pinned Playwright Chromium.
Run `npm run test:browser` against the migrated and seeded SQLite database.
Playwright starts Vite on a dedicated port, waits for HTTP readiness, and stops
it when the command ends. The lesson smoke test signs in as the seeded Emma
Wilson and checks that navigating to the next lesson leaves the old draft behind.

For UI changes, use the ticket's seeded user and route, assert the affected
behavior, and capture the changed element. The evidence helper signs in as Emma
by default, or as the seeded user specified by `EVIDENCE_USER_ID`, and scrolls the requested element into view before taking the screenshot.

```bash
EVIDENCE_ROUTE=/courses/introduction-to-typescript/lessons/1 \
EVIDENCE_SELECTOR='form:has(input[value="save-note"])' \
EVIDENCE_FILE=/tmp/evidence/after.png \
npm run browser:evidence
```

Capture the baseline before editing when possible. During review, use a detached
worktree at the pinned review base for a baseline. Keep it on its own seeded
database. Install dependencies in the worktree and pass its absolute path as
`FACTORY_BROWSER_CHECKOUT` to run the same evidence command against it.

For local setup, run `npx playwright install chromium --only-shell` after
installing the project dependencies.
