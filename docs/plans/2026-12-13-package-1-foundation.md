# Package 1: Foundation Implementation Plan

> **For agentic workers:** Follow the phases in `AGENTS.md` (ADR 0014). With Claude Code, use superpowers:subagent-driven-development (or superpowers:executing-plans) to carry out this plan task by task. Steps use checkbox (`- [ ]`) syntax. Each task's commit ticks that task's boxes.

**Goal:** An empty but fully guarded Astrochord project. A placeholder page builds and deploys, and every later change is formatted, linted against the architecture rules, type-checked, unit-tested, browser-tested and licence-checked, locally and in CI, whichever agent makes it.

**Architecture:** A Vite + Svelte 5 + TypeScript app with the four layer folders of ADR 0006. Imports between folders use path aliases (`$core/…`, `$state/…`, `$playback/…`, `$ui/…`). With aliases, ESLint's built-in `no-restricted-*` rules can enforce the layer, entry-point and purity rules without depending on folder depth, and Vitest tests pin each rule's behaviour. Two small Node scripts in TypeScript, run with Node's built-in type stripping, enforce the approval list and licence allowlist.

**Tech Stack:** Node 24, TypeScript 6.0, Svelte 5, Vite 8, Vitest 5, Playwright 1.66, ESLint 10 with typescript-eslint and eslint-plugin-svelte, Prettier 3.

**Spec:** `docs/specs/2026-12-13-v1-work-packages.md` (section 4), within `docs/specs/2026-12-13-astrochord-v1-design.md`. Decisions: ADRs 0004, 0006–0010, 0013–0018.

**Branch:** `v1-foundation`.

## Preconditions

- The owner has accepted ADRs 0014, 0015 and 0016, and their status reads *Accepted*.
- The owner has approved this plan. That approval also counts as the ADR 0013 approval of the 15 packages listed under Global Constraints.

## Global Constraints

- TypeScript strict mode, no `any` (ADR 0006.4). Svelte 5 runes only (ADR 0004).
- Layers `src/core`, `src/playback`, `src/state`, `src/ui`. Allowed imports: `ui → state`, `ui → playback`, `ui → core`, `state → core`, `playback → core`. `core` imports nothing outside itself (ADR 0006.1). `ui → core` is allowed directly, for types and pure helpers such as note names; the ADR's chains don't forbid it.
- Modules in `core`, `state` and `playback` are **flat folders**: `src/<layer>/<module>/*.ts`, with the public entry `index.ts`. Other folders import a module only through its alias, as `$core/<module>`, never `$core/<module>/<file>` (ADR 0006.2). Relative imports never go up (`../`). A module needing subfolders is too big and must be split.
- `core` has no globals, no hidden state, no clocks and no `Math.random` (ADR 0006.3).
- Coverage thresholds per layer, checked for every file (ADR 0018): `core` 95% lines / 90% branches; `state`, `playback` and `scripts` 90/85; `ui` 80/70 via component tests in Chromium. Exclusions only by exact path with a reason. Every review finding is fixed, Minor included (ADR 0017).
- Browser tests run in Chromium and WebKit at iPhone, iPad and desktop sizes (ADR 0007).
- Only approved direct dependencies, listed in `dependencies.approved.json`. The licence allowlist applies to the whole tree: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, Unlicense, BlueOak-1.0.0. The only exception is `lightningcss` / `lightningcss-*` under MPL-2.0, and only as dev dependencies (ADR 0013, ADR 0015).
- Prefer the tools' built-in features over plugins. No hook manager, no boundaries plugin, no `globals` package (ADR 0013).
- Exact versions, all MIT unless noted:
  - Runtime: `svelte@5.60.2`.
  - Dev: `@vitest/browser-playwright@5.1.2`, `vitest-browser-svelte@3.1.0` (both added by ADR 0018), `vite@8.4.2`, `@sveltejs/vite-plugin-svelte@7.3.3`, `typescript@6.0.3` (Apache-2.0; **not 7.x**, which typescript-eslint 8.75 and svelte-check 4.8 don't support), `svelte-check@4.8.0`, `vitest@5.1.2`, `@vitest/coverage-v8@5.1.2`, `@playwright/test@1.66.0` (Apache-2.0), `eslint@10.17.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.75.0`, `eslint-plugin-svelte@3.24.1`, `@stylistic/eslint-plugin@6.1.0` (MIT; added by ADR 0019), `lint-staged@17.7.0` (MIT; added by ADR 0020), `prettier@3.10.2`, `prettier-plugin-svelte@4.2.0`, `@types/node@24.19.5`.
  - Add no others.
- Nothing in the repository depends on a specific agent (ADR 0016). Rules live in `AGENTS.md` and are enforced by npm scripts, the Git hook and CI.
- Commits (ADR 0009, ADR 0016):
  - One commit per task.
  - Imperative, capitalised title of about 50 characters; a body explaining why, wrapped at 72.
  - Trailer naming the agent. For Claude Code: `Co-Authored-By: Claude <noreply@anthropic.com>`.
  - Author: the Git identity and signing the environment provides, using a no-reply email (ADR 0010). In the Claude Code cloud environment that is `Claude <noreply@anthropic.com>`, signed. Never set a local `user.name`, `user.email` or `commit.gpgsign` (owner's decision; earlier commits under the owner's name stay as they are).
- `docs/adr/` and `docs/specs/` are immutable, and plans are working records that are frozen once executed. `.prettierignore` excludes `docs/` for that reason, so tools never reformat them.

## Review Focus

1. **A rule that silently matches nothing.** A wrong glob or pattern passes every file, so the gate looks green while it checks nothing. Every rule has a test that fails bad code, and every row also asserts that ESLint reported no fatal parse error (Task 2).
2. **A Svelte file or `src/main.ts` escaping the rules.** Layer rules scoped to `.ts` files would skip `.svelte` imports of `tone`. Task 2 has rows for both.
3. **Licence fields in odd shapes:** SPDX `OR`/`AND` with parentheses, `WITH`, the legacy `licenses` array, a missing field, `UNLICENSED`, `SEE LICENSE IN …`. Each has a test (Task 4). Anything unreadable fails the check.
4. **Gates that pass while empty.** `src/core` has no code yet. Probe steps prove that the coverage threshold, the runes-only rule and the overflow check each fail when they should (Tasks 1 and 2).
5. **Placeholder page on a narrow phone:** horizontal overflow or console errors in WebKit at iPhone size. Asserted in all six projects (Task 1).

## Deferred to package 2

- `tsconfig.core.json` (`lib: ["ES2022"]`, `types: []`, `src/core/**/*.ts` without tests), added to `typecheck` with the first core module. With it, browser APIs in `core` become compile errors. It can't be added now, because `tsc` fails with TS18003 when there are no input files. Task 6 writes this into `AGENTS.md` so it isn't lost.

---

## File structure

| Path | Responsibility |
|------|----------------|
| `package.json`, `package-lock.json`, `.nvmrc`, `.gitignore`, `.npmrc` | Manifest, scripts, lockfile, Node version (`24`), ignored outputs, `save-exact=true` |
| `index.html`, `src/main.ts`, `src/ui/App.svelte`, `src/ui/App.test.ts`, `src/ui/vitest-browser.d.ts` | Placeholder app (Svelte and Vite client types come from `tsconfig.app.json` `types`), its component test and the browser-matcher types |
| `src/core/.gitkeep`, `src/state/.gitkeep`, `src/playback/.gitkeep` | Empty files that keep the layer folders in a fresh clone |
| `vite.config.ts`, `svelte.config.js` | Build, aliases, Svelte runes mode |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | Solution file; app (DOM) and tooling (Node) type-checks |
| `playwright.config.ts`, `tests/e2e/smoke.test.ts` | Browser tests |
| `vitest.config.ts` | Unit tests and coverage |
| `tests/config/*` | Guards on the repository itself: source-file rules, test-file matching, coverage exclusions, ignore lists, `setup.sh` |
| `.prettierrc.json`, `.prettierignore` | Formatting |
| `eslint.config.js`, `tests/lint/{rows,rows-groups}.ts`, `tests/lint/architecture.test.ts`, `tests/lint/spacing.test.ts` | Lint rules, the rows that prove them and the tests that run the rows |
| `dependencies.approved.json`, `licences.policy.json` | Approved packages; licence allowlist and exceptions |
| `scripts/lib/dependencies.ts` (+ `.test.ts`), `scripts/check-dependencies.ts` | Approval check: pure logic and command-line script |
| `scripts/lib/licences.ts` (+ `.test.ts`), `scripts/lib/lockfile.ts`, `scripts/lib/policy.ts` (+ `.test.ts`), `scripts/check-licences.ts` | Licence check: pure logic, lockfile reader, policy validators and command-line script |
| `scripts/setup.sh` | Environment setup for any agent or person |
| `.githooks/pre-commit` | Local gate |
| `.claude/` | Optional Claude Code convenience: a PostToolUse hook that fixes edited files (ADR 0016) |
| `.github/workflows/ci.yml` | CI gates |
| `AGENTS.md`, `CLAUDE.md`, `README.md` | Living guidance; Claude import line; front page |

Unit tests sit next to their code as `*.test.ts`. Browser tests go in `tests/e2e/`, and tests of the lint rules in `tests/lint/`. Scripts import each other with explicit `.ts` extensions, which Node's type stripping requires.

---

### Task 1: Scaffold the app and its browser smoke test

**Files:**
- Create: `package.json`, `.nvmrc`, `.gitignore`, `index.html`, `src/main.ts`, `src/ui/App.svelte`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `playwright.config.ts`, `scripts/setup.sh`
- Test: `tests/e2e/smoke.test.ts`

**Interfaces:**
- Produces:
  - npm scripts: `dev`, `build` (`vite build` → `dist/`), `preview`, `typecheck`, `test:e2e`. Later tasks add scripts but don't rename these.
  - Aliases `$core`, `$state`, `$playback`, `$ui`, each mapped to `src/<layer>`, in both Vite and `tsconfig.app.json`.

- [x] **Step 1: Branch and identity**

The branch `v1-foundation` already exists, holding the planning documents. Work on it:

```bash
git checkout v1-foundation
```

- [x] **Step 2: Manifest, install, setup script**

`package.json` fields:
- `"name": "astrochord"`, `"version": "0.0.0"`, `"private": true`, `"license": "MIT"`, `"type": "module"`.
- `"engines": { "node": ">=24" }`. Node 24 is the current LTS line; it strips types by default and meets lint-staged 17's minimum of 22.22.1 (ADR 0020).

Other files:
- `.nvmrc`: `24` (Node 24 LTS).
- `.gitignore`: `node_modules`, `dist`, `coverage`, `playwright-report`, `test-results`, `.superpowers/`, `.vitest/`.
- `.npmrc`: `save-exact=true`.

Install with `npm install --save-exact`, at the exact versions above:
- dependency: `svelte`;
- dev: `vite`, `@sveltejs/vite-plugin-svelte`, `typescript`, `svelte-check`, `@playwright/test`, `@types/node`.

`scripts/setup.sh` (POSIX `sh`, `set -eu`, executable):
- changes to the repository root (`cd "$(dirname "$0")/.."`);
- compares the running Node major version with `.nvmrc` and fails before `npm ci`, with a message naming `.nvmrc` and the required version (the owner's decision on ADR 0020; `tests/config/setup-script.test.ts` runs it against stand-in `node`, `npm` and `npx`);
- runs `npm ci`, then `npx playwright install chromium webkit`, a quick no-op when the browsers are already present.

A comment notes that a fresh Linux machine needs `npx playwright install --with-deps chromium webkit`, run as root after this script, so the locked Playwright version is the one used.

- [x] **Step 3: Write the failing browser test** in `tests/e2e/smoke.test.ts`

```ts
test('shows the placeholder page cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
```

Compare against `clientWidth`, not `innerWidth`. Under Chromium's mobile emulation, `innerWidth` grows to fit overflowing content, so the check would miss.

`playwright.config.ts`:
- `testDir: 'tests/e2e'`, `forbidOnly: !!process.env.CI`, `retries: 0`.
- `reporter: process.env['CI'] ? [['dot'], ['html', { open: 'never' }]] : 'list'` (CI writes `playwright-report/`) and `use: { baseURL: 'http://localhost:4174', trace: 'retain-on-failure' }`.
- `webServer: { command: 'npm run build && npm run preview -- --port 4174 --strictPort', url: 'http://localhost:4174', reuseExistingServer: !process.env.CI }`.
- Six projects, each a device descriptor used unchanged except for `browserName`:

| Project | Device | Browser |
|---------|--------|---------|
| `iphone-webkit` | `iPhone 15` | webkit |
| `iphone-chromium` | `iPhone 15` | chromium |
| `ipad-webkit` | `iPad Pro 11` | webkit |
| `ipad-chromium` | `iPad Pro 11` | chromium |
| `desktop-webkit` | `Desktop Safari` | webkit |
| `desktop-chromium` | `Desktop Chrome` | chromium |

- [x] **Step 4: Run it to verify it fails**

Run: `npm run test:e2e` (script: `playwright test`)
Expected: FAIL. The webServer can't start because there's no app yet.

- [x] **Step 5: Build the placeholder app**

- `index.html`:
  - `<html lang="en">`;
  - `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`;
  - `<title>Astrochord</title>`;
  - `<div id="app">`;
  - a module script loading `/src/main.ts`.
- `src/main.ts`: call `mount(App, { target })` from `svelte`, importing `App` from `$ui/App.svelte`. Throw an `Error` if `#app` is missing, with no non-null assertion.
- `src/ui/App.svelte`:
  - `<main>` with `<h1>Astrochord</h1>` and `<p>Chord progressions to play with. Coming soon.</p>`.
  - Dark background, light text, system font stack, centred content, fluid sizes with `clamp()`.
  - Styles stay in the component.
- `svelte.config.js`: `vitePreprocess()` and `compilerOptions: { runes: true }`.
- `vite.config.ts`: the `svelte()` plugin, plus `resolve.alias` for the four aliases via `fileURLToPath(new URL('./src/<layer>', import.meta.url))`.
- `tsconfig.json`: `{ "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }] }`.
- `tsconfig.app.json`:
  - Checks: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`.
  - Modules: `verbatimModuleSyntax`, `isolatedModules`, `allowJs` (without it, svelte-check can't resolve a script-less `.svelte` import), `moduleResolution: "bundler"`, `target`/`module` `ES2022`.
  - Environment: `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `types: ["svelte", "vite/client"]`, `noEmit`.
  - `paths` for the four aliases (`"$core/*": ["./src/core/*"]`, and so on).
  - Include `src/**/*.ts` and `src/**/*.svelte`.
- `tsconfig.node.json`:
  - The same strict flags, plus `erasableSyntaxOnly` and `allowImportingTsExtensions`.
  - `module`/`moduleResolution` `nodenext`, `types: ["node"]`, `noEmit`.
  - Also `allowJs`, `checkJs` and `verbatimModuleSyntax` (Node's type stripping needs it: a value import of a type passes `tsc` but crashes at run time).
  - Include `scripts/**/*.ts`, `tests/**/*.ts`, `*.config.ts` and `*.config.js`.
- `typecheck` script: `svelte-check --tsconfig ./tsconfig.app.json --fail-on-warnings && tsc -p tsconfig.node.json`.

Don't add an ambient `declare module '*.svelte'` shim. It hides real type errors.

- [x] **Step 6: Run the checks to verify they pass**

Run: `npm run typecheck && npm run test:e2e`
Expected: 0 errors and 0 warnings; 6 passed.

- [x] **Step 7: Prove the overflow check fires**

Temporarily add `<div style="width: 2000px">wide</div>` to `App.svelte`. `npm run test:e2e` should fail in all six projects on `overflow`. Remove the element, and the tests should pass again.

- [x] **Step 8: Commit**

Title: `Scaffold the app with a placeholder page`.

---

### Task 2: Formatting, lint rules for the architecture, unit tests

**Files:**
- Create: `.prettierrc.json`, `.prettierignore`, `eslint.config.js`, `vitest.config.ts`
- Modify: `package.json`
- Test: `tests/lint/architecture.test.ts`

**Interfaces:**
- Consumes: the Task 1 project, its aliases and the `typecheck` script.
- Produces: scripts `format` (`prettier --write .`), `format:check` (`prettier --check .`), `lint` (`eslint . --max-warnings 0`), `test:unit` (`vitest run --coverage`).

- [x] **Step 1: Install and configure the tools**

Install as dev dependencies, at exact versions: `vitest`, `@vitest/coverage-v8`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-svelte`, `prettier`, `prettier-plugin-svelte`.

- `.prettierrc.json`: `{ "singleQuote": true, "printWidth": 100, "plugins": ["prettier-plugin-svelte"] }`.
- `.prettierignore`: `docs/`, `dist`, `coverage`, `playwright-report`, `test-results`, `package-lock.json`.
- `vitest.config.ts`: `mergeConfig` of `vite.config.ts` with:
  - `test.include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/lint/**/*.test.ts']`, which keeps Vitest away from `tests/e2e`;
  - `passWithNoTests: true` (removed in the branch review fixes, once both projects had tests);
  - `coverage: { provider: 'v8', include: ['src/core/**/*.ts'], exclude: ['**/*.test.ts'], thresholds: { 'src/core/**/*.ts': { lines: 90 } } }`.

- [x] **Step 2: Write the failing rule tests** in `tests/lint/architecture.test.ts`

Build an `ESLint` instance from the project config with this override:

```ts
overrideConfig: [{ ...tseslint.configs.disableTypeChecked, files: ['**/*.{ts,js,svelte}'],
  languageOptions: { parserOptions: { projectService: false, project: null } } }]
```

Without it, `lintText` fails fatally on paths that don't exist. Write the helper `lintRules(code: string, filePath: string): Promise<string[]>`:
- it asserts that no message is fatal;
- it returns the `ruleId`s.

Write the tests as tables, with one `it` per row. **Must fail** with the given rule:

| File | Code | Rule |
|------|------|------|
| `src/core/a/x.ts` | `import '$playback/p';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import '$state/s';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import '$ui/u';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'svelte';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'svelte/store';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'tone';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import 'tonal';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import '$core/b/internal';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `import '../b';` | `no-restricted-imports` |
| `src/core/a/x.ts` | `export const m = () => import('tone');` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const r = Math.random();` | `no-restricted-properties` |
| `src/core/a/x.ts` | `export const t = Date.now();` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const d = new Date();` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const s = Date();` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export let n = 0;` | `no-restricted-syntax` |
| `src/core/a/x.ts` | `export const w = window.innerWidth;` | `no-restricted-globals` |
| `src/core/a/x.ts` | `export const c = crypto.randomUUID();` | `no-restricted-globals` |
| `src/core/a/x.ts` | `export const g = globalThis;` | `no-restricted-globals` |
| `src/core/theory/x.ts` | `import '$playback/p';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import '$ui/u';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import '$playback/p';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import 'tone';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import 'tonal';` | `no-restricted-imports` |
| `src/state/s/x.ts` | `import '$core/theory/chords';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import '$state/s';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import '$ui/u';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import 'svelte';` | `no-restricted-imports` |
| `src/playback/p/x.ts` | `import '$core/theory/chords';` | `no-restricted-imports` |
| `src/ui/X.svelte` | `<script lang="ts">import 'tone';</script>` | `no-restricted-imports` |
| `src/ui/x.ts` | `import '$core/theory/chords';` | `no-restricted-imports` |
| `src/ui/x.ts` | `import '@tonaljs/note';` | `no-restricted-imports` |
| `src/ui/x.ts` | `import '../core/theory';` | `no-restricted-imports` |
| `src/main.ts` | `import 'tone';` | `no-restricted-imports` |
| `src/ui/x.ts` | `export const f = (a: any) => a;` | `@typescript-eslint/no-explicit-any` |
| `src/ui/x.ts` | a function with 5 parameters | `max-params` |
| `src/ui/x.ts` | a function with 11 `if` branches | `complexity` |
| `src/ui/x.ts` | a function body of 41 statements | `max-lines-per-function` |
| `src/ui/x.ts` | 251 lines of statements | `max-lines` |
| `src/ui/x.ts` | four nested `if` blocks | `max-depth` |
| `src/ui/x.ts` | four nested callbacks | `max-nested-callbacks` |

Generate the code for the last six rows with small helpers in the test file.

**Must pass** (no `no-restricted-*`, `max-*`, `complexity` or `no-explicit-any` messages; no fatal messages):

| File | Code |
|------|------|
| `src/ui/x.ts` | `import { c } from '$core/theory'; export const v = c;` |
| `src/ui/x.ts` | `import { p } from '$playback/p'; export const v = p;` |
| `src/ui/x.ts` | `import { s } from '$state/s'; export const v = s;` |
| `src/ui/x.ts` | `import A from './A.svelte'; export const v = A;` |
| `src/state/s/x.ts` | `import { c } from '$core/theory'; export const v = c;` |
| `src/state/s/x.svelte.ts` | `import { untrack } from 'svelte'; export const v = untrack;` |
| `src/playback/p/x.ts` | `import { c } from '$core/theory'; export const v = c;` |
| `src/playback/p/x.ts` | `import * as Tone from 'tone'; export const t = Tone;` |
| `src/core/theory/x.ts` | `import { Note } from 'tonal'; export const n = Note;` |
| `src/core/a/x.ts` | `import { y } from './y'; export const v = y;` |
| `src/core/a/x.ts` | `import { b } from '$core/b'; export const v = b;` |

- [x] **Step 3: Run it to verify it fails**

Run: `npx vitest run tests/lint`
Expected: FAIL. The rows that must fail have no rules to trigger them yet.

- [x] **Step 4: Write `eslint.config.js`**

**Base config:**
- Use `defineConfig` from `eslint/config`. `tseslint.config()` is deprecated.
- Extend `@eslint/js` recommended and `typescript-eslint` `strictTypeChecked`.
- `parserOptions`: `projectService: true`, `tsconfigRootDir: import.meta.dirname`, `extraFileExtensions: ['.svelte']`.
- Extend `eslint-plugin-svelte` `recommended`, using the TypeScript parser for `<script lang="ts">`.
- Set `'no-undef': 'off'` for `**/*.svelte`, because svelte-check covers it.
- Ignore `dist`, `coverage`, `playwright-report`, `test-results`, `docs`, `.superpowers` and `.vitest`, the folders `.gitignore` lists plus `docs`.

**Limits on all files:**
- `max-lines-per-function` 40 (skip blank lines and comments);
- `complexity` 10;
- `max-params` 4;
- `max-depth` 3;
- `max-lines` 250 (skip blank lines and comments);
- `max-nested-callbacks` 3.

Tests (`**/*.test.ts`, `tests/**`) turn off `max-lines-per-function` and allow `max-nested-callbacks` 4.

**Import restrictions.** ESLint flat config *replaces* a rule's options rather than merging them. So define pattern-group constants once, and compose each block's complete `no-restricted-imports` list from them:

| Constant | Patterns |
|----------|----------|
| `UP` | `..` |
| `INTERNALS` | `$core/*/*`, `$state/*/*`, `$playback/*/*` |
| `TONAL` | `tonal`, `@tonaljs/*` |
| `TONE` | `tone` |
| `SVELTE` | `svelte` |
| `PLAYBACK`, `STATE`, `UI` | `$playback`, `$state`, `$ui` |

A bare pattern also covers its sub-paths (`tone` blocks `tone/x`).

| Block (files `*.ts`, `*.svelte`, `*.svelte.ts`), in this order | `no-restricted-imports` groups |
|------|------|
| `src/**` | `UP`, `INTERNALS`, `TONAL`, `TONE` |
| `src/core/**` | `UP`, `INTERNALS`, `TONAL`, `TONE`, `SVELTE`, `PLAYBACK`, `STATE`, `UI` |
| `src/core/theory/**` | as `src/core/**` **without** `TONAL` |
| `src/state/**` | `UP`, `INTERNALS`, `TONAL`, `TONE`, `PLAYBACK`, `UI` |
| `src/playback/**` | `UP`, `INTERNALS`, `TONAL`, `SVELTE`, `STATE`, `UI` (no `TONE`) |

Each group gets a `message` naming the rule and its ADR.

**Core purity** (`src/core/**`):
- `no-restricted-globals`: `window`, `document`, `navigator`, `self`, `globalThis`, `localStorage`, `sessionStorage`, `crypto`, `setTimeout`, `setInterval`, `queueMicrotask`, `requestAnimationFrame`, `performance`, `fetch`, `AudioContext`.
- `no-restricted-properties`: `Math.random`.
- `no-restricted-syntax`:
  - `ImportExpression`;
  - `NewExpression[callee.name='Date']`;
  - `CallExpression[callee.name='Date']`;
  - `CallExpression[callee.object.name='Date'][callee.property.name='now']`;
  - `Program > VariableDeclaration[kind='let']`;
  - `ExportNamedDeclaration > VariableDeclaration[kind='let']`.

  Each has a message citing ADR 0006.3.

- [x] **Step 5: Run the rule tests to verify they pass**

Run: `npx vitest run tests/lint`
Expected: all rows pass.

- [x] **Step 6: Probe the gates that are still empty**

Each probe below has an expected result. Delete each probe file afterwards.

1. **Coverage:** add `src/core/probe/index.ts` with an untested exported function of several lines. `npm run test:unit` should fail with "does not meet 'src/core/**/*.ts' threshold".
2. **Runes only:** add `src/ui/Legacy.svelte` containing `<script lang="ts">export let x = 1;</script>{x}`. `npm run typecheck` should fail with svelte-check's runes-mode error.
3. **Clean again:** with both probes deleted, `npm run test:unit` and `npm run typecheck` pass.

- [x] **Step 7: Format and check everything**

Run: `npm run format && npm run format:check && npm run lint && npm run typecheck && npm run test:unit`
Expected: all pass. Fix findings in Task 1 files rather than relaxing rules.

- [x] **Step 8: Commit**

Title: `Enforce the architecture rules with ESLint`.

---

### Task 3: Coverage guards for every layer

Added during execution by the owner's decision (ADR 0018). It replaces the single `core` line threshold from Task 2.

**Files:**
- Modify: `vitest.config.ts`, `package.json`
- Create: `src/ui/App.test.ts`

**Interfaces:**
- Consumes: Task 2's `vitest.config.ts` and its `test:unit` script.
- Produces:
  - Two Vitest projects: `unit` (Node) for `src/{core,state,playback}/**/*.test.ts`, `scripts/**/*.test.ts`, `tests/lint/**/*.test.ts` and `tests/config/**/*.test.ts`; `component` (browser mode, Playwright provider, Chromium, headless) for `src/ui/**/*.test.ts`.
  - Script `test` (`vitest run --coverage`) runs both projects with coverage. It **replaces** `test:unit`: remove that script, and use `test` everywhere from here on.
  - A single, commented `COVERAGE_EXCLUSIONS` list in `vitest.config.ts`. Each entry is an exact path with a one-line reason. Later tasks append to it.

- [x] **Step 1: Install**

Dev dependencies, with `--save-exact`: `@vitest/browser-playwright@5.1.2` and `vitest-browser-svelte@3.1.0`.

- [x] **Step 2: Write the failing component test** in `src/ui/App.test.ts`

```ts
import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import App from './App.svelte';

test('App shows the name and the tagline', async () => {
  const screen = render(App);
  await expect.element(screen.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect.element(screen.getByText('Chord progressions to play with. Coming soon.')).toBeVisible();
});
```

- [x] **Step 3: Run it to verify it fails**

Run: `npx vitest run src/ui`
Expected: FAIL. With no `component` project, the file runs in Node or isn't matched.

- [x] **Step 4: Configure the projects and the coverage**

In `vitest.config.ts`, keep the `mergeConfig` with `vite.config.ts` and define `test.projects` as above. Use `browser: { enabled: true, provider: playwright(), headless: true, instances: [{ browser: 'chromium' }] }`.

Coverage (root level):
- `provider: 'v8'`.
- `include: ['src/**/*.{ts,svelte}', 'scripts/**/*.ts']`, so files with no tests count as 0%. `tests/config/source-files.test.ts` forbids code in dot-files and dot-folders under `src`, which the threshold globs would skip.
- `exclude: ['**/*.test.ts', '**/*.d.ts', ...COVERAGE_EXCLUSIONS]`.
- `COVERAGE_EXCLUSIONS` (exported) starts with `src/main.ts`. Reason: the entry point only mounts `App`, and browser tests cover it.
- `thresholds`, with `perFile: true`:

| Glob | lines | branches |
|------|-------|----------|
| `src/core/**/*.{ts,svelte}` | 95 | 90 |
| `src/state/**/*.{ts,svelte}` | 90 | 85 |
| `src/playback/**/*.{ts,svelte}` | 90 | 85 |
| `src/ui/**/*.{ts,svelte}` | 80 | 70 |
| `scripts/**/*.ts` | 90 | 85 |
| `src/*.{ts,svelte}` | 100 | 100 |
| `src/{core,state,playback,ui}?*/**/*.{ts,svelte}` | 100 | 100 |
| `src/!(core\|state\|playback\|ui)/**/*.{ts,svelte}` | 100 | 100 |

Remove Task 2's `test:unit` script and add `test`.

- [x] **Step 5: Run the tests to verify they pass**

Run: `npm run test`
Expected: both projects pass, and `src/ui/App.svelte` appears in the coverage report above its thresholds.

- [x] **Step 6: Prove each guard fires**

Delete each probe after its check.

1. **Per file:** add `src/core/probe/a.ts` (one function, fully tested by `a.test.ts`) and `src/core/probe/b.ts` (one untested function). `npm run test` should fail, naming `b.ts`. Passing on the average would mean `perFile` isn't applied.
2. **Each layer:** add an untested `src/state/probe/index.ts`, then an untested `src/playback/probe/index.ts`, then an untested `scripts/lib/probe.ts`. Each should fail its own threshold.
3. **Component:** add `src/ui/Probe.svelte` containing an `{#if}` branch that no test reaches. The `src/ui` threshold should fail.
4. **Clean:** with all probes deleted, `npm run test` passes.

If a threshold can't be made per-file in Vitest 5.1.2, stop and report. Don't fall back to averages.

- [x] **Step 7: Format, check, commit**

Run: `npm run format:check && npm run lint && npm run typecheck && npm run test && npm run test:e2e`, then commit with the title `Guard test coverage per file in every layer`.

---

### Task 4: Dependency approval and licence checks

**Files:**
- Create: `dependencies.approved.json`, `licences.policy.json`, `scripts/lib/dependencies.ts`, `scripts/lib/licences.ts`, `scripts/lib/lockfile.ts`, `scripts/lib/policy.ts`, `scripts/check-dependencies.ts`, `scripts/check-licences.ts`, `.npmrc` (`save-exact=true`)
- Test: `scripts/lib/dependencies.test.ts`, `scripts/lib/licences.test.ts`, `scripts/lib/lockfile.test.ts`, `scripts/lib/policy.test.ts`
- Modify: `package.json`, adding the scripts `check:deps` (`node scripts/check-dependencies.ts`) and `check:licences` (`node scripts/check-licences.ts`)

**Interfaces:**
- Produces, in `scripts/lib`:

```ts
// dependencies.ts
export interface Manifest { dependencies?: Record<string, string>; devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>; peerDependencies?: Record<string, string>; }
export interface ApprovalList { dependencies: Record<string, string>; devDependencies: Record<string, string>; } // name → reason
export interface ApprovalReport { unapproved: string[]; stale: string[]; misplaced: string[];
  duplicated: string[]; doubleApproved: string[]; } // each sorted
export function checkApprovals(manifest: Manifest, approved: ApprovalList): ApprovalReport;
export interface InexactVersion { name: string; section: string; version: string; }
// Exact = plain x.y.z with an optional prerelease; no ranges, tags, aliases or build metadata.
export function findInexactVersions(manifest: Manifest): InexactVersion[];
export function describeInexact(inexact: InexactVersion): string;

// licences.ts
export interface InstalledPackage { name: string; version?: string; license?: unknown; licenses?: unknown; dev?: boolean; }
export interface LicenceException { packages: string[]; licence: string; adr: string; devOnly: boolean; }
export interface LicencePolicy { allowed: string[]; exceptions: LicenceException[]; }
export interface LicenceViolation { name: string; version: string; found: string; }
export function isExpressionAllowed(expression: string, allowed: ReadonlySet<string>): boolean;
export function findLicenceViolations(packages: InstalledPackage[], policy: LicencePolicy): LicenceViolation[];
export function describeViolation(violation: LicenceViolation): string;
// An exception is stale when no package needs it: it matches nothing, matches only runtime
// packages while dev-only, or matches only packages the allowlist already accepts.
export interface StaleException { packages: string[]; licence: string; reason: 'unused' | 'runtime-only'; }
export function findStaleExceptions(packages: InstalledPackage[], policy: LicencePolicy): StaleException[];
export function describeStaleException(stale: StaleException): string;

// lockfile.ts: version 3 package-lock.json → every package, all platforms
export function lockfileToPackages(lock: unknown): InstalledPackage[];

// policy.ts: shape checks that throw an Error naming the bad field
export function parseLicencePolicy(value: unknown): LicencePolicy;
export function parseApprovalList(value: unknown): ApprovalList;
export function parseManifest(value: unknown): Manifest;
```

- [x] **Step 1: Write the failing tests**

Each test asserts the whole report with `toEqual`.

`dependencies.test.ts`:
- Unapproved: `{ devDependencies: { vite: '1' } }` against an empty list gives `{ unapproved: ['vite'], stale: [], misplaced: [], duplicated: [], doubleApproved: [] }`.
- Stale: an approved name that isn't installed gives `stale: [name]` only.
- Misplaced: a runtime dependency approved only as dev, or the other way round, gives `misplaced: [name]` only. It is not also listed as unapproved or stale. Optional and peer dependencies count as runtime.
- Duplicated: a name that is both a runtime (including optional and peer) and a dev dependency gives `duplicated: [name]`, and `unapproved` too if neither section approves it. A name approved in both sections gives `doubleApproved: [name]`.
- All matched gives five empty arrays.

`licences.test.ts`, with `allowed = new Set(['MIT', 'Apache-2.0'])`:
- Single licences: `'MIT'` → true; `'GPL-3.0'` → false.
- Expressions: `'(MIT OR GPL-3.0)'` → true; `'(MIT AND GPL-3.0)'` → false; `'MIT AND (Apache-2.0 OR GPL-3.0)'` → true.
- Exceptions to licences aren't on the list, so `'Apache-2.0 WITH LLVM-exception'` → false.
- Malformed expressions → false: `'MIT OR'` and `'(MIT'`.
- `findLicenceViolations`:
  - A missing `license` gives `found: 'none'`, and a present but unreadable one gives `'unreadable'`; `describeViolation` adds a hint to check the package's own package.json. A missing `version` is reported as `'unknown'`.
  - `'UNLICENSED'` and `'SEE LICENSE IN LICENSE.md'` are violations.
  - Legacy `licenses: [{ type: 'MIT' }, { type: 'GPL-2.0' }]` is a violation, because every entry must be allowed.
  - The `{ type: 'MIT' }` object form is allowed.
- The exception `{ packages: ['lightningcss', 'lightningcss-*'], licence: 'MPL-2.0', adr: '0015', devOnly: true }`:
  - allows `lightningcss` and `lightningcss-linux-x64-gnu` under `MPL-2.0` with `dev: true`;
  - rejects the same packages with `dev: false`;
  - rejects `lightningcss-x` under `GPL-3.0`;
  - rejects `other` under `MPL-2.0`;
  - rejects `lightningcssx` under `MPL-2.0`.

- [x] **Step 2: Run them to verify they fail**

Run: `npx vitest run scripts`
Expected: FAIL, because the modules aren't found.

- [x] **Step 3: Implement both modules**

- **SPDX parsing:** tokenise on parentheses, `AND`, `OR` and `WITH`. Use recursive descent, with `AND` binding tighter than `OR`. Malformed input → `false`.
- **Exception patterns:** a pattern ending in `-*` matches the base name followed by `-` and anything. Any other pattern matches the exact name.

- [x] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run scripts`
Expected: PASS.

- [x] **Step 5: Write the data files and command-line scripts**

- `dependencies.approved.json`: `{ "dependencies": { "svelte": "<reason>" }, "devDependencies": { … } }`. List every package from Global Constraints with a one-line reason citing its ADR, e.g. `"vite": "Dev server and static build (ADR 0004)"`.
- `licences.policy.json`: `allowed` is the allowlist from Global Constraints. `exceptions` contains only the lightningcss exception from the test.
- `scripts/check-dependencies.ts`:
  - Reads `package.json` and `dependencies.approved.json` from the repository root.
  - Prints one line per problem, naming the package and the fix (e.g. "needs owner approval, then an entry with a reason in dependencies.approved.json"). It also fails on any direct dependency whose version is not exact (`findInexactVersions`), naming the package.
  - Exits 1 if there are problems.
- `scripts/check-licences.ts`:
  - Reads `package-lock.json` from the repository root (`import.meta.dirname`), not `npm query`. The lockfile lists every platform's packages (binaries, `fsevents`) and needs no install. `lockfileToPackages` in `scripts/lib` converts it. npm's lockfile records only `license` (arborist turns legacy `{type}` objects into strings and drops `licenses`), so the legacy shapes are handled in `licences.ts` but not reached from this path. It fails unless `lockfileVersion` is 3 and there are non-root entries, skips the root and `link: true` entries, takes the name from `name` or the text after the last `node_modules/`, and treats only `dev: true` as dev-only (`devOptional` counts as runtime).
  - Validates `licences.policy.json` with a validator in `scripts/lib` (`dependencies.approved.json` is validated by `check-dependencies.ts`), then checks the packages, then prints `name@version: found` for each violation, then one line for each stale exception (`findStaleExceptions`).
  - Exits 1 on any violation or stale exception. Otherwise it prints the number of packages checked.
- Keep all logic in `scripts/lib` so the two command-line scripts are thin input/output shells. Append both to `COVERAGE_EXCLUSIONS` in `vitest.config.ts`, with the reason "command-line shell: reads files, logic is in scripts/lib and unit-tested; run by `npm run check` in the hook and CI" (ADR 0018).

- [x] **Step 6: Run the checks against the real tree**

Run: `npm run check:deps && npm run check:licences && npm run lint && npm run typecheck && npm run test`
Expected: all pass, and the licence check reports about 232 packages (every entry in the lockfile, all platforms).

- [x] **Step 7: Mark the licence ADR accepted, if the owner hasn't already**

`docs/adr/0015-licence-allowlist-amendments.md` should read *Status: Accepted*. If it still reads *Proposed*, change only that line, since the owner accepted it as a precondition.

- [x] **Step 8: Commit**

Title: `Check dependency approvals and licences`.

---

### Task 5: Pre-commit hook and CI

**Files:**
- Create: `.githooks/pre-commit` (executable), `.github/workflows/ci.yml`
- Modify: `package.json` (scripts `prepare`, `check`)

**Interfaces:**
- Consumes: all scripts from Tasks 1–4.
- Produces: `npm run check`, which runs `format:check`, `lint`, `typecheck`, `check:deps`, `check:licences` and `test` in that order. Browser tests run separately.

- [x] **Step 1: Write the hook**

`.githooks/pre-commit` (POSIX `sh`, `set -eu`):

```sh
# lint-staged fixes and restages the staged files only. `--no` stops npx
# from downloading anything when it is not installed.
npx --no -- lint-staged
# Separate lines: under set -e a failure left of && does not stop the script.
npm run check:deps
npm run check:licences
# Typecheck and tests run on the working tree, not the index, so finish or
# stash untracked and unstaged work before committing.
npm run typecheck
npm run test
```

`npx --no -- lint-staged` runs `eslint --fix` and Prettier on the staged files, using the `lint-staged` configuration in `package.json`, and stages the fixes while leaving unstaged edits alone (ADR 0020). Only errors no tool can fix block the commit.

`prepare` script: `test -e .git && git config core.hooksPath .githooks || true`. The `|| true` keeps `npm ci` working where Git is absent or there is no `.git`. The hook always runs both dependency checks, because they also read `dependencies.approved.json` and `licences.policy.json`.

- [x] **Step 2: Prove the gates reject the spec's three broken changes**

Run each case on its own and revert it before the next. Use `npm run check`, which is exactly what CI runs, and the hook run directly (`sh .githooks/pre-commit`). Running the hook directly avoids actually committing if it's broken.

| Breakage | `npm run check` | Hook (file staged) |
|----------|-----------------|--------------------|
| Formatted `src/core/probe/index.ts` with `import 'svelte';` | fails in `lint` | fails in lint-staged (eslint) |
| Unformatted content edit of `src/main.ts` (the throw becomes `  throw new Error(   'Missing the #app element' )`; a whitespace-only edit makes lint-staged stop with "Prevented an empty git commit") | fails in `format:check` | passes: lint-staged formats it and stages the result |
| `"left-pad": "1.3.0"` added to `devDependencies` in `package.json` | fails in `check:deps` | fails in `check:deps` |

Note each result for the PR description. With nothing staged and the tree clean, `sh .githooks/pre-commit` exits 0.

- [x] **Step 3: Write the workflow**

`.github/workflows/ci.yml` runs on `push` and `pull_request`, with `permissions: contents: read`. Each job:
- runs on `ubuntu-latest`;
- uses `actions/checkout@v7` and `actions/setup-node@v7` with `node-version-file: .nvmrc` and `cache: npm`;
- runs `npm ci`;
- has `timeout-minutes: 15`;
- checks out with `persist-credentials: false`.

The workflow has a top-level `concurrency` group (`${{ github.workflow }}-${{ github.ref }}`) with `cancel-in-progress: true`.

The two jobs:
- `checks`: `npx playwright install --with-deps chromium` (component tests need it), then `npm run check` (step `id: check`). When that step failed (`if: failure() && steps.check.outcome == 'failure'`), `actions/upload-artifact@v7` uploads `.vitest/attachments/` (Vitest's default `attachmentsDir`, where component-test failure screenshots go), with `if-no-files-found: ignore` (a lint failure produces none) and `retention-days: 14`.
- `browser-tests`: `npx playwright install --with-deps chromium webkit`, then `npm run test:e2e` (step `id: e2e`). When that step failed (`if: failure() && steps.e2e.outcome == 'failure'`, so a failed setup does not add a second error), `actions/upload-artifact@v7` uploads `playwright-report/` and `test-results/`, with `if-no-files-found: error` and `retention-days: 14`. A cancelled run (concurrency or timeout) uploads nothing, on purpose.

- [x] **Step 4: Verify the whole gate locally**

Run: `npm run check && npm run test:e2e`
Expected: all pass. The workflow itself is verified by its first CI run (Task 6, Step 5).

- [x] **Step 5: Commit**

Title: `Run all quality gates on commit and in CI`.

---

### Task 6: Guidance documents and handover

**Files:**
- Create: `AGENTS.md`, `CLAUDE.md`, `README.md`

- [x] **Step 1: Write `AGENTS.md`**

Keep it short: rules and commands only, pointing to the ADRs for reasons. It must not depend on any particular agent. Sections:
- **What this is:** one paragraph and a link to the v1 design.
- **Workflow (ADR 0014):**
  - the seven phases;
  - the roles with model tiers, plus the Claude Code mapping and its Superpowers skills;
  - review rules, including "state what is missing";
  - specs go in `docs/specs/` and plans in `docs/plans/`;
  - specs and ADRs are immutable, so a changed decision gets a new ADR.
- **Architecture rules (ADR 0006):**
  - the seven rules;
  - the aliases and flat module layout from Global Constraints;
  - `ui → core` is allowed;
  - the deferred `tsconfig.core.json` (add it with the first core module).
- **Commands:** every npm script and when to run it.
  - Set up with `sh scripts/setup.sh`.
  - Run `npm run fix` after editing: it adds the blank lines ADR 0019 requires and formats with Prettier.
  - Run `npm run check` before each commit; the hook does most of it. The hook type-checks and tests the working tree, so finish or stash untracked and unstaged work before committing. CI checks exactly what was committed.
  - Run `npm run test:e2e` before each push.
- **Testing (ADR 0007, 0018):**
  - TDD in `core`, and unit tests next to the code.
  - Component tests for `ui` (`src/ui/**/*.test.ts`, in Chromium).
  - Browser tests in `tests/e2e/` for every user flow, in all six projects.
  - Per-file coverage thresholds per layer. Exclusions only through `COVERAGE_EXCLUSIONS`, each with a reason.
- **Reviews (ADR 0017):** every finding is fixed, Minor included. Ask the owner only when a fix contradicts an ADR or spec, or needs considerable work.
- **Dependencies (ADR 0013, 0015):** never add a package without the owner's explicit approval, and update `dependencies.approved.json` in the same commit.
  - `package-lock.json` must come from a real install, never `--package-lock-only`: the licence check reads it, and bundled dependencies only appear after extraction. `npm ci` in CI keeps this true.
- **Git (ADR 0009, 0016):**
  - branch names describe the unit of work, with no agent prefix;
  - one PR per work package, with the merge method stated in the PR;
  - commit style, author identity and the agent trailer.
  - commit with the Git identity and signing the environment provides (owner's decision). In the Claude Code cloud environment that means Claude as the author, with commits signed and shown as Verified. Don't set `user.name`, `user.email` or `commit.gpgsign` to commit under the owner's name or unsigned. Earlier commits under the owner's name stay as they are; never rewrite them.
- **Domain conventions:** middle C = C3 (MIDI 60); standard theory terms with one-line hints (ADR 0012).

- [x] **Step 2: Write `CLAUDE.md` and `README.md`**

- `CLAUDE.md` is exactly one line: `@AGENTS.md`.
- `README.md` is five to ten lines covering:
  - what Astrochord is;
  - the live link once it exists;
  - how to run it (`sh scripts/setup.sh`, `npm run dev`);
  - that `docs/` holds the specs and decision records, and `AGENTS.md` the rules for AI agents;
  - an MIT licence line.

- [x] **Step 3: Verify and commit**

Run: `npm run check && npm run test:e2e`, then commit with the title `Add guidance for agents and contributors`.

- [x] **Step 4: Branch review** (controller)

Get a fresh reviewer (ADR 0014) to check the whole branch against this plan and the spec, listing anything missing. Fix the findings and have the fixes re-reviewed.

- [x] **Step 5: Push and confirm CI** (controller)

Run `git push -u origin v1-foundation`. Both CI jobs must pass on GitHub. If one fails, debug it systematically before going further.

- [x] **Step 6: Cloud setup for Claude Code** (controller, Claude Code only)

The cloud image puts Node 22 first on `PATH`, but `scripts/setup.sh` needs Node 24 (ADR 0020). Propose an environment setup script with `update_environment`. It is stored outside the repository, POSIX `sh` and idempotent. It points the Node 22 tools at Node 24 with symlinks, because a symlink persists for later shells and the hooks, while a `PATH` export would last only for the setup script, and it skips that part when `/opt/node24` is absent:

```sh
#!/bin/bash
set -euo pipefail

# Astrochord needs Node 24 (.nvmrc). Point the image's Node 22 tools at
# Node 24, so every later shell and the Git hook use it too.
if [ -d /opt/node24/bin ] && [ -d /opt/node22/bin ]; then
  for tool in node npm npx corepack; do
    ln -sfn "/opt/node24/bin/$tool" "/opt/node22/bin/$tool"
  done
fi
if [ -d Astrochord ]; then
  (cd Astrochord && sh scripts/setup.sh && npx --no -- playwright install --with-deps chromium webkit)
fi
```

After `setup.sh` it installs the browsers' system libraries as root with the locked Playwright, as `AGENTS.md` describes. Run the script in this container first, before proposing it. The Playwright download hosts are already reachable in this environment. If they aren't, request `cdn.playwright.dev` and `playwright.download.prss.microsoft.com` in the same call.

- [x] **Step 7: Update the PR, with the owner's settings in its description** (controller)

Draft PR #2 (`v1-foundation` → `main`) has been open since plan review. Replace its description and mark it ready for review.

The PR description contains:
- the Task 5 Step 2 results;
- merge method: **merge commit** (more than one commit);
- these settings for the owner:
  - **GitHub → Settings → General → Pull Requests:** allow merge commits and rebase merging; **disable squash merging**; tick "Always suggest updating pull request branches".
  - **GitHub → Settings → Rules (or Branches) → `main`:** require a pull request; require the status checks `checks` and `browser-tests`; require branches to be up to date.
  - **Cloudflare Pages → Connect to Git → `greyfocus/Astrochord`:** framework preset *None*; build command `npm run build`; output directory `dist`; production branch `main`; preview deployments for all pull requests. Cloudflare reads the Node version from `.nvmrc`.
  - Then open the preview link on an iPhone and confirm the placeholder page shows.
