# Package 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An empty but fully guarded Astrochord project. A placeholder page builds and deploys, and every later change is formatted, linted against the architecture rules, type-checked, unit-tested, browser-tested and licence-checked, both locally and in CI.

**Architecture:** A Vite + Svelte 5 + TypeScript app with the four layer folders of ADR 0006. ESLint's built-in `no-restricted-*` rules, scoped per layer folder, enforce the layer and purity rules, and Vitest tests pin each rule's behaviour. Two small Node scripts written in TypeScript (run with Node's built-in type stripping) enforce the dependency approval list and the licence allowlist.

**Tech Stack:** Node 22, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66, ESLint 10 with typescript-eslint and eslint-plugin-svelte, Prettier 3.

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 4), within `docs/specs/2026-12-13-astrochord-v1-design.md`. Decisions: ADRs 0004, 0006, 0007, 0008, 0009, 0013, 0014, 0015.

## Global Constraints

- TypeScript strict mode, no `any` (ADR 0006.4). Svelte 5 runes only (ADR 0004).
- Layers `src/core`, `src/playback`, `src/state`, `src/ui`. Allowed imports: `ui → state → core`, `ui → playback → core`, `state → core`. `core` imports nothing outside itself (ADR 0006.1).
- Other modules are imported only through a module's `index.ts` (ADR 0006.2).
- `core` has no globals, no hidden state, no clocks and no `Math.random` (ADR 0006.3).
- Minimum 90% line coverage in `core`, enforced in CI (ADR 0007).
- Browser tests run in Chromium and WebKit at iPhone, iPad and desktop sizes (ADR 0007).
- Only approved direct dependencies, listed in `dependencies.approved.json`. The licence allowlist covers the whole tree: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, Unlicense, plus BlueOak-1.0.0 and the named `lightningcss` exception from ADR 0015 (ADR 0013).
- Prefer the tools' built-in features over plugins. No hook manager and no boundaries plugin (ADR 0013).
- Exact versions, all MIT except where noted. Runtime: `svelte@5.60.2`. Dev: `vite@8.4.2`, `@sveltejs/vite-plugin-svelte@7.3.3`, `typescript@6.0.3` (Apache-2.0; **not 7.x**, which typescript-eslint and svelte-check don't support yet), `svelte-check@4.8.0`, `vitest@5.1.2`, `@vitest/coverage-v8@5.1.2`, `@playwright/test@1.66.0` (Apache-2.0; matches the browsers preinstalled in cloud sessions at `/opt/pw-browsers`), `eslint@10.17.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.75.0`, `eslint-plugin-svelte@3.24.1`, `prettier@3.10.2`, `prettier-plugin-svelte@4.2.0`, `@types/node@22.20.8`. Add no others.
- Commits follow ADR 0009: imperative capitalised title of about 50 characters, a body explaining why, wrapped at 72, ending `Co-Authored-By: Claude <noreply@anthropic.com>`. Author `Cristian Vasilache <greyfocus@users.noreply.github.com>`, set with local `git config` (ADR 0010). One commit per task.
- `docs/adr/` and `docs/specs/` are immutable. Tools must never reformat them.

## Review Focus

1. **A rule that silently matches nothing.** A misconfigured glob or `no-restricted-imports` pattern passes every file, so the gate looks green while enforcing nothing. Each rule has a test that proves it *fails* bad code (Task 2) and a test that proves it *allows* good code.
2. **A Svelte file escaping the rules.** Layer rules scoped to `**/*.ts` would skip `src/ui/**/*.svelte` imports such as `tone`. Task 2 tests a `.svelte` file in `ui`.
3. **Licence fields in unusual shapes:** SPDX expressions with `OR`/`AND` and parentheses, the legacy `licenses` array, a missing field, `UNLICENSED`, `SEE LICENSE IN …`. Each has a test in Task 3. A missing or unreadable licence fails the check; it never passes.
4. **The empty-core coverage gate.** `src/core` has no code yet, so a coverage threshold that errors on zero files would block every commit, and one that silently passes would hide the gate. Task 2 proves the threshold fires.
5. **Placeholder page on a narrow phone:** horizontal overflow or console errors in WebKit at iPhone size. Task 1's browser test asserts both in all six projects.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `package.json`, `package-lock.json`, `.nvmrc` | Manifest, scripts, lockfile, Node version (`22`) |
| `index.html`, `src/main.ts`, `src/ui/App.svelte`, `src/vite-env.d.ts` | Placeholder app |
| `vite.config.ts`, `svelte.config.js` | Build; Svelte runes mode |
| `tsconfig.json`, `tsconfig.node.json` | App (DOM) and tooling (Node) type-check |
| `playwright.config.ts`, `tests/e2e/smoke.test.ts` | Browser tests |
| `vitest.config.ts` | Unit tests and coverage |
| `.prettierrc.json`, `.prettierignore` | Formatting |
| `eslint.config.js`, `tests/lint/architecture.test.ts` | Lint rules and tests proving them |
| `dependencies.approved.json`, `licences.policy.json` | Approved packages; licence allowlist and exceptions |
| `scripts/lib/dependencies.ts` (+ `.test.ts`), `scripts/check-dependencies.ts` | Approval check: pure logic and CLI |
| `scripts/lib/licences.ts` (+ `.test.ts`), `scripts/check-licences.ts` | Licence check: pure logic and CLI |
| `.githooks/pre-commit` | Local gate |
| `.github/workflows/ci.yml` | CI gates |
| `CLAUDE.md`, `README.md` | Living guidance; repository front page |

Unit tests sit next to their code as `*.test.ts`. Browser tests go in `tests/e2e/`. Tests of lint rules go in `tests/lint/`.

---

### Task 1: Scaffold the app and its browser smoke test

**Files:**
- Create: `package.json`, `.nvmrc`, `.gitignore`, `index.html`, `src/main.ts`, `src/ui/App.svelte`, `src/vite-env.d.ts`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`, `tsconfig.node.json`, `playwright.config.ts`
- Test: `tests/e2e/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `dev`, `build` (`vite build`, output `dist/`), `preview`, `typecheck`, `test:e2e`. Later tasks add to `package.json`. They don't rename these scripts.

- [ ] **Step 1: Set the commit identity**

```bash
git config user.name "Cristian Vasilache"
git config user.email "greyfocus@users.noreply.github.com"
```

- [ ] **Step 2: Create the manifest and install**

Set these fields in `package.json`: `"name": "astrochord"`, `"private": true`, `"license": "MIT"`, `"type": "module"`, `"engines": { "node": ">=22.18" }` (22.18 is the first version that strips TypeScript types by default). `.nvmrc` contains `22`. Install `svelte` as a dependency, and `vite`, `@sveltejs/vite-plugin-svelte`, `typescript`, `svelte-check`, `@playwright/test` and `@types/node` as dev dependencies, all at the exact versions in Global Constraints (`npm install --save-exact`). `.gitignore`: `node_modules`, `dist`, `coverage`, `playwright-report`, `test-results`.

- [ ] **Step 3: Write the failing browser test** in `tests/e2e/smoke.test.ts`

```ts
test('shows the placeholder page cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
```

`playwright.config.ts`: `testDir: 'tests/e2e'`, `forbidOnly: !!process.env.CI`, `retries: 0`, `use: { baseURL: 'http://localhost:4173', trace: 'off' }`, `webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI }`. Six projects, each a Playwright device descriptor with `browserName` overridden:

| Project | Device | Browser |
|---------|--------|---------|
| `iphone-webkit` | `iPhone 15` | webkit |
| `iphone-chromium` | `iPhone 15` | chromium |
| `ipad-webkit` | `iPad Pro 11` | webkit |
| `ipad-chromium` | `iPad Pro 11` | chromium |
| `desktop-webkit` | `Desktop Safari` | webkit |
| `desktop-chromium` | `Desktop Chrome` | chromium |

Chromium doesn't support the `iPhone 15` descriptor's `isMobile`, so spread the descriptor and set `isMobile: false` for `iphone-chromium` and `ipad-chromium`. Keep viewport, scale and touch.

- [ ] **Step 4: Run it to verify it fails**

Run: `npm run test:e2e` (script: `playwright test`)
Expected: FAIL in all six projects, because the build or heading is missing.

- [ ] **Step 5: Build the placeholder app**

- `index.html`: `<html lang="en">`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<title>Astrochord</title>`, `<div id="app">`, and a module script `/src/main.ts`.
- `src/main.ts`: `mount(App, { target })` from `svelte`, where `target` is `#app`. Throw an `Error` if `#app` is missing. Don't use a non-null assertion.
- `src/ui/App.svelte`: `<main>` with `<h1>Astrochord</h1>` and the tagline `<p>Chord progressions to play with. Coming soon.</p>`. Use a dark background, a light foreground, a system font stack, centred content and fluid sizing with `clamp()`. Keep the styles inside the component.
- `svelte.config.js`: `vitePreprocess()` and `compilerOptions: { runes: true }`.
- `vite.config.ts`: the `svelte()` plugin only.
- `tsconfig.json` (app): `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `isolatedModules`, `moduleResolution: "bundler"`, `target`/`module` `ES2022`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `types: ["svelte", "vite/client"]`, `noEmit`. Include `src/**/*.ts` and `src/**/*.svelte`.
- `tsconfig.node.json` (tooling): the same strict flags plus `erasableSyntaxOnly` (required for Node's type stripping), `allowImportingTsExtensions`, `module`/`moduleResolution` `nodenext`, `types: ["node"]`, `noEmit`. Include `scripts/**/*.ts`, `tests/**/*.ts`, `*.config.ts`.
- `typecheck` script: `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings && tsc -p tsconfig.node.json`.

- [ ] **Step 6: Run the checks to verify they pass**

Run: `npm run typecheck && npm run test:e2e`
Expected: 0 errors and 0 warnings; 6 passed.

- [ ] **Step 7: Commit**

Title: `Scaffold the app with a placeholder page`.

---

### Task 2: Formatting, lint rules for the architecture, unit tests

**Files:**
- Create: `.prettierrc.json`, `.prettierignore`, `eslint.config.js`, `vitest.config.ts`
- Modify: `package.json` (scripts, dev dependencies)
- Test: `tests/lint/architecture.test.ts`

**Interfaces:**
- Consumes: the Task 1 project and its `typecheck` script.
- Produces: scripts `format` (`prettier --write .`), `format:check` (`prettier --check .`), `lint` (`eslint .`) and `test:unit` (`vitest run --coverage`). Vitest picks up `src/**/*.test.ts`, `scripts/**/*.test.ts` and `tests/lint/**/*.test.ts`, never `tests/e2e`.

- [ ] **Step 1: Install and configure the tools**

Dev dependencies: `vitest`, `@vitest/coverage-v8`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-svelte`, `prettier`, `prettier-plugin-svelte`, at the exact versions in Global Constraints.

- `.prettierrc.json`: `{ "singleQuote": true, "printWidth": 100, "plugins": ["prettier-plugin-svelte"] }`.
- `.prettierignore`: `docs/`, `dist`, `coverage`, `playwright-report`, `test-results`, `package-lock.json`.
- `vitest.config.ts`: `passWithNoTests: true`. Coverage uses `provider: 'v8'`, `include: ['src/core/**/*.ts']`, `exclude: ['**/*.test.ts']` and `thresholds: { 'src/core/**/*.ts': { lines: 90 } }`.

- [ ] **Step 2: Write the failing rule tests** in `tests/lint/architecture.test.ts`

Use ESLint's Node API: `new ESLint()` with the project config, then `lintText(code, { filePath })` with a `filePath` inside `src/<layer>/`. A helper `ruleIds(code, filePath): Promise<string[]>` returns the rule ids of the messages. Typed linting may reject a path that doesn't exist. If so, write each fixture to that path in `beforeAll` and delete it in `afterAll`. Table-driven, one `it` per row:

| File | Code | Expect rule |
|------|------|-------------|
| `src/core/a/x.ts` | `import '../../playback/p';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'svelte';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'tone';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `export const r = Math.random();` | `no-restricted-properties` |
| `src/core/a/x.ts` | `export const t = Date.now();` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const d = new Date();` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const w = window.innerWidth;` | `no-restricted-globals` |
| `src/core/a/x.ts` | `export let n = 0;` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `import { y } from '../b/internal';` | `no-restricted-imports` (sibling internals) |
| `src/state/s/x.ts` | `import '../../ui/u';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import '../../playback/p';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import '../../state/s';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import 'svelte';` | `no-restricted-imports` |
| `src/ui/X.svelte` | `<script lang="ts">import 'tone';</script>` | `no-restricted-imports` |
| `src/ui/x.ts` | `import { c } from '../core/theory/chords';` | `no-restricted-imports` (module internals) |
| `src/state/s/x.ts` | `import 'tonal';` | `no-restricted-imports` |
| `src/ui/x.ts` | `export const f = (a: any) => a;` | `@typescript-eslint/no-explicit-any` |
| `src/ui/x.ts` | `export function f(a: number, b: number, c: number, d: number, e: number) { return a + b + c + d + e; }` | `max-params` |

Allowed (expect `[]`):

| File | Code |
|------|------|
| `src/ui/x.ts` | `import { c } from '../core/theory'; export const v = c;` |
| `src/state/s/x.ts` | `import { c } from '../../core/theory'; export const v = c;` |
| `src/core/theory/x.ts` | `import { Note } from 'tonal'; export const n = Note;` |
| `src/core/a/x.ts` | `import { y } from './y'; export const v = y;` |
| `src/playback/p/x.ts` | `import * as Tone from 'tone'; export const t = Tone;` |

Modules that don't exist yet (`tone`, `tonal`, the `../core/theory` paths) will raise type errors in a typed lint. Assert on the listed rule ids only. Filter out rules that need resolution, so that the allowed rows check that no *architecture* rule fires: `no-restricted-*`, `max-*`, `complexity`, `@typescript-eslint/no-explicit-any`.

- [ ] **Step 3: Run it to verify it fails**

Run: `npx vitest run tests/lint`
Expected: FAIL, because no config enforces these rules yet.

- [ ] **Step 4: Write `eslint.config.js`**

Base: `@eslint/js` recommended, `typescript-eslint` `strictTypeChecked` with `parserOptions.projectService: true` and `extraFileExtensions: ['.svelte']`, `eslint-plugin-svelte` `recommended` with the TS parser for `<script lang="ts">`. Ignore `dist`, `coverage`, `playwright-report`, `test-results`, `docs`.

Limits on all source files: `max-lines-per-function` 40 (skip blanks and comments), `complexity` 10, `max-params` 4, `max-depth` 3, `max-lines` 250 (skip blanks and comments), `max-nested-callbacks` 3. Tests (`**/*.test.ts`, `tests/**`) turn off `max-lines-per-function` and allow `max-nested-callbacks` 4.

Layer blocks, each matching both `.ts` and `.svelte` files in the layer folder:

| Files | Forbidden imports |
|-------|-------------------|
| `src/core/**` | anything under `playback`, `state` or `ui`; `svelte`, `svelte/*`, `tone`; another core module's internals (`../*/*`) |
| `src/playback/**` | `state`, `ui`, `svelte`, `svelte/*`; another module's internals |
| `src/state/**` | `playback`, `ui`, `tone`; another module's internals |
| `src/ui/**` | `tone`; any module's internals (`**/core/*/*`, `**/state/*/*`, `**/playback/*/*`) |
| `src/**` except `src/core/theory/**` | `tonal`, `@tonaljs/*` |

Svelte is allowed in `state`, which may use runes in `.svelte.ts` files. Because ESLint flat config replaces a rule's options rather than merging them, build each block's `no-restricted-imports` patterns from shared constants. That way the `tonal` restriction isn't lost in the layer blocks.

`core` purity (`src/core/**`):
- `no-restricted-globals`: `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `performance`, `fetch`, `AudioContext`.
- `no-restricted-properties`: `Math.random`.
- `no-restricted-syntax`: `NewExpression[callee.name='Date']`, `CallExpression[callee.object.name='Date'][callee.property.name='now']`, `Program > VariableDeclaration[kind='let']`, `ExportNamedDeclaration > VariableDeclaration[kind='let']`. Each has a message that names the ADR 0006.3 rule.

- [ ] **Step 5: Run the rule tests to verify they pass**

Run: `npx vitest run tests/lint`
Expected: all rows pass.

- [ ] **Step 6: Prove the coverage gate fires, then format and lint everything**

Temporarily add `src/core/probe/index.ts` with an untested exported function of several lines. `npm run test:unit` should fail on the `src/core` lines threshold. Delete the file, and `npm run test:unit` should pass. Then run `npm run format && npm run format:check && npm run lint && npm run typecheck && npm run test:unit`. Expected: all pass. Fix any lint findings in Task 1's files rather than relaxing rules.

- [ ] **Step 7: Commit**

Title: `Enforce the architecture rules with ESLint`.

---

### Task 3: Dependency approval and licence checks

**Files:**
- Create: `dependencies.approved.json`, `licences.policy.json`, `scripts/lib/dependencies.ts`, `scripts/check-dependencies.ts`, `scripts/lib/licences.ts`, `scripts/check-licences.ts`
- Test: `scripts/lib/dependencies.test.ts`, `scripts/lib/licences.test.ts`
- Modify: `package.json` (scripts `check:deps`: `node scripts/check-dependencies.ts`; `check:licences`: `node scripts/check-licences.ts`)

**Interfaces:**
- Consumes: the `package.json` from Tasks 1 and 2.
- Produces (in `scripts/lib`):

```ts
// dependencies.ts
export interface Manifest { dependencies?: Record<string, string>; devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>; peerDependencies?: Record<string, string>; }
export interface ApprovalList { dependencies: Record<string, string>; devDependencies: Record<string, string>; } // name → reason
export interface ApprovalReport { unapproved: string[]; stale: string[]; misplaced: string[]; }
export function checkApprovals(manifest: Manifest, approved: ApprovalList): ApprovalReport;

// licences.ts
export interface InstalledPackage { name: string; version: string; license?: unknown; licenses?: unknown; }
export interface LicencePolicy { allowed: string[]; exceptions: { package: string; licence: string; adr: string }[]; }
export interface LicenceViolation { name: string; version: string; found: string; }
export function isExpressionAllowed(expression: string, allowed: ReadonlySet<string>): boolean;
export function findLicenceViolations(packages: InstalledPackage[], policy: LicencePolicy): LicenceViolation[];
```

- [ ] **Step 1: Write the failing tests**

`dependencies.test.ts`:
- `checkApprovals({ devDependencies: { vite: '1' } }, { dependencies: {}, devDependencies: {} })` gives `unapproved: ['vite']`.
- An approved entry with no installed package gives `stale: [name]`.
- A runtime dependency approved only as a dev dependency (or the other way round) gives `misplaced: [name]`. Optional and peer dependencies count as runtime.
- Everything matched gives three empty arrays.

`licences.test.ts`, with `allowed = new Set(['MIT', 'Apache-2.0'])`:
- `'MIT'` → true. `'GPL-3.0'` → false.
- `'(MIT OR GPL-3.0)'` → true. `'(MIT AND GPL-3.0)'` → false. `'MIT AND (Apache-2.0 OR GPL-3.0)'` → true.
- `'Apache-2.0 WITH LLVM-exception'` → false. Exceptions aren't on the list. Keep it simple.
- `findLicenceViolations` with a package whose `license` is missing gives a violation with `found: 'none'`.
- `'UNLICENSED'` and `'SEE LICENSE IN LICENSE.md'` → violations.
- A legacy `licenses: [{ type: 'MIT' }, { type: 'GPL-2.0' }]` → violation. Every entry must be allowed.
- `{ type: 'MIT' }` object form → allowed.
- Exception `{ package: 'lightningcss*', licence: 'MPL-2.0', adr: '0015' }` allows `lightningcss` and `lightningcss-linux-x64-gnu` under `MPL-2.0`. It doesn't allow `lightningcss-x` under `GPL-3.0`, and it doesn't allow `other` under `MPL-2.0`.
- The root package `astrochord` is checked like any other.

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run scripts`
Expected: FAIL, with modules not found.

- [ ] **Step 3: Implement both modules**

Parse SPDX by tokenising on parentheses, `AND`, `OR` and `WITH`. Use a recursive descent where `AND` binds tighter than `OR`. Any malformed input → `false`. An exception pattern ending in `*` matches by prefix; otherwise it must match the name exactly.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run scripts`
Expected: PASS.

- [ ] **Step 5: Write the data files and CLIs**

- `dependencies.approved.json`: `{ "dependencies": { "svelte": "<reason>" }, "devDependencies": { … } }`, listing every package from Global Constraints with a one-line reason each (e.g. `"vite": "Dev server and static build (ADR 0004)"`).
- `licences.policy.json`: the allowed list from Global Constraints, including `BlueOak-1.0.0`. Exceptions: `[{ "package": "lightningcss*", "licence": "MPL-2.0", "adr": "0015" }]`.
- `scripts/check-dependencies.ts`: reads both JSON files from the repository root, prints each problem in a line naming the package and the fix ("add it to dependencies.approved.json with a reason, after approval"), and exits 1 on any problem.
- `scripts/check-licences.ts`: runs `npm query "*"` via `node:child_process` `execFileSync`, parses the JSON, checks it, and prints `name@version: found`. Exits 1 on any violation. Otherwise it prints the number of packages checked.

- [ ] **Step 6: Run the checks against the real tree**

Run: `npm run check:deps && npm run check:licences && npm run lint && npm run typecheck && npm run test:unit`
Expected: all pass, and the licence check reports about 220 packages. Then add `"left-pad": "1.3.0"` to `devDependencies` by hand. `npm run check:deps` should fail and name it. Revert the change.

- [ ] **Step 7: Commit**

Title: `Check dependency approvals and licences`.

---

### Task 4: Pre-commit hook and CI

**Files:**
- Create: `.githooks/pre-commit` (executable), `.github/workflows/ci.yml`
- Modify: `package.json` (scripts `prepare` and `check`)

**Interfaces:**
- Consumes: all scripts from Tasks 1–3.
- Produces: `npm run check`, which runs `format:check`, `lint`, `typecheck`, `check:deps`, `check:licences` and `test:unit` in that order. Browser tests run separately.

- [ ] **Step 1: Write the hook**

`.githooks/pre-commit` (POSIX `sh`, `set -eu`):
1. Collect staged files: `git diff --cached --name-only --diff-filter=ACMR`.
2. If any exist, run `npx prettier --check --ignore-unknown` on them.
3. Run `npx eslint` on the staged `.ts`, `.js` and `.svelte` files, if there are any.
4. If `package.json` or `package-lock.json` is staged, run `npm run check:deps` and `npm run check:licences`.
5. Run `npm run typecheck` and `npm run test:unit`.

Pass file names safely, with NUL-separated output (`-z`) into `xargs -0`. A commit that touches only `docs/` must still pass, because prettier ignores `docs/`.

`prepare` script: `git config core.hooksPath .githooks || true`. This keeps `npm ci` working where there is no Git, such as Cloudflare builds.

- [ ] **Step 2: Verify the hook rejects and accepts**

Create a throwaway, badly formatted `src/ui/bad.ts` and stage it. `git commit` should be rejected by prettier. Delete and unstage the file. Run the hook directly with nothing staged (`sh .githooks/pre-commit`); it should exit 0.

- [ ] **Step 3: Write the workflow**

`.github/workflows/ci.yml` runs on `push` and `pull_request`, with `permissions: contents: read`. It has two jobs, each on `ubuntu-latest`, with `actions/checkout` and `actions/setup-node` using `node-version-file: .nvmrc` and `cache: npm`, then `npm ci`. Pin each action to its current major tag (check the releases page of each action):
- `checks`: `npm run check`.
- `browser-tests`: `npx playwright install --with-deps chromium webkit`, then `npm run test:e2e`. On failure, `actions/upload-artifact` uploads `playwright-report/`.

- [ ] **Step 4: Verify the whole gate locally**

Run: `npm run check && npm run test:e2e`
Expected: all pass. The workflow is verified by its first CI run on push (Task 5, Step 4).

- [ ] **Step 5: Commit**

Title: `Run all quality gates on commit and in CI`.

---

### Task 5: Guidance documents and handover

**Files:**
- Create: `CLAUDE.md`, `README.md`

**Interfaces:**
- Consumes: every script and rule above.

- [ ] **Step 1: Write `CLAUDE.md`**

Keep it short, with rules and commands only, and point to the ADRs for reasons. Sections:
- **What this is**: one paragraph and a link to the v1 design.
- **Workflow**: ADR 0014, including the skills sequence, the models and effort per phase, and the review gates. Specs in `docs/specs/`, plans in `docs/plans/`. Specs and ADRs are immutable, and changing a decision needs a new ADR.
- **Architecture rules**: the seven rules of ADR 0006, with the module layout `src/<layer>/<module>/index.ts`.
- **Commands**: every npm script and when to run it. Run `npm run check` before each commit; the hook does most of it. Run `npm run test:e2e` before each push.
- **Testing**: TDD in `core`, unit tests next to code, browser tests in `tests/e2e/` for every user flow, and the six Playwright projects.
- **Dependencies**: ADR 0013/0015. Never add a package without the owner's explicit approval, and update `dependencies.approved.json` in the same commit.
- **Git**: ADR 0009 style, the author identity, one PR per work package, and the merge method stated in the PR description.
- **Domain conventions**: middle C = C3 (MIDI 60); standard terms with one-line hints (ADR 0012).
- **Cloud sessions**: Playwright browsers are preinstalled at `/opt/pw-browsers` for 1.66.0. Keep `@playwright/test` on a version that matches, or update the setup script.

- [ ] **Step 2: Write `README.md`**

Write it in five to ten lines: what Astrochord is, a link to the live site once it exists, how to run it (`npm ci`, `npm run dev`), and that `docs/` holds the specs and decision records. Include the MIT licence line.

- [ ] **Step 3: Format, verify and commit**

Run: `npm run check && npm run test:e2e`, then commit with the title `Add project guidance for contributors and agents`.

- [ ] **Step 4: Push and confirm CI** (controller, not subagent)

Run `git push -u origin claude/peaceful-cray-sgvdea`. Then check that both CI jobs pass on GitHub. If a job fails, debug it with superpowers:systematic-debugging before going further.

- [ ] **Step 5: Save the cloud setup script** (controller)

Propose it with `update_environment`, using the user's approval prompt. After the repository checks out, it runs `if [ -d Astrochord ]; then (cd Astrochord && npm ci); fi`. Run the script locally first. Browsers are already preinstalled for 1.66.0.

- [ ] **Step 6: Hand the owner the settings to apply** (in the PR description)

- GitHub → Settings → General → Pull Requests: allow merge commits and rebase merging; **disable squash merging**; tick "Always suggest updating pull request branches".
- GitHub → Settings → Branches (or Rules) → `main`: require a pull request before merging, require status checks `checks` and `browser-tests` to pass, require branches to be up to date.
- Cloudflare Pages → Connect to Git → `greyfocus/Astrochord`: framework preset *None*, build command `npm run build`, output directory `dist`, production branch `main`, preview deployments for all pull requests. Cloudflare reads the Node version from `.nvmrc`.
- Then confirm the preview link shows the placeholder page on an iPhone.
- PR merge method: **merge commit** (more than one commit).
