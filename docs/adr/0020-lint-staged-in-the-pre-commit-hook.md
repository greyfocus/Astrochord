# 0020. lint-staged in the pre-commit hook

- **Date:** 2026-12-13
- **Status:** Accepted
- **Amends:** ADR 0008 (the pre-commit hook fixes formatting and lint
  instead of only checking them)

## Context

The pre-commit hook (ADR 0008) checks formatting and lint on the staged
files and blocks the commit when they fail. With the blank-line rules of
ADR 0019, an agent or person who forgot `npm run fix` gets a failed commit
for something a tool could have fixed. A plain hook can't fix files safely:
running `eslint --fix` on a file with both staged and unstaged edits would
commit the unstaged ones too.

## Decision

- **lint-staged** (MIT, three small dependencies) is approved as a dev
  dependency (ADR 0013). It sets unstaged edits aside, runs the commands on
  the staged files only, stages the fixes, then restores the other edits.
- The plain Git hook (`.githooks/pre-commit`, set up by the `prepare`
  script) stays. It calls `npx lint-staged` in place of its Prettier and
  ESLint lines; the other steps are unchanged. **husky is not used**: the
  `prepare` script already installs the hook, so husky would add nothing.
- The configuration lives in `package.json`:
  - `*.{ts,js,svelte}`: `eslint --fix`, then `prettier --write`;
  - `*.{json,md,css,html,yml,yaml}`: `prettier --write`.
- A commit is blocked only by errors no tool can fix. CI still runs the full
  checks, so a commit made with `--no-verify` is caught there.
- lint-staged 17 needs Node 22.22.1 or later. The project moves to Node 24
  (the owner's decision), which meets it: `.nvmrc` is `24` and
  `engines.node` is `>=24`.

## Consequences

- Fixable problems never fail a commit, so agents' pull requests don't fail
  on formatting or spacing.
- The hook changes files during a commit; the fixes are part of the commit.
- One more development dependency to keep up to date.

## Alternatives considered

- **Check only, and print "Run npm run fix":** no dependency, but a failed
  commit for a mechanical fix.
- **husky as well:** a hook manager, which ADR 0013 asks to avoid when a
  plain Git hook does the job.
- **A home-made stash, fix and restore script:** easy to get wrong with
  partially staged files, renames and deletions; lint-staged is the
  standard tool for this.
