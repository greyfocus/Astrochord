# 0009. Git workflow and commit style

- **Date:** 2026-12-13
- **Status:** Accepted

## Context

The history should read as if written by a careful person: grouped by unit of
work, with useful messages. Type prefixes such as `feat:` and `fix:` read as
machine-like. AI involvement is not hidden, but the project should not
look carelessly "vibe coded".

## Decision

- **Branch and pull request per spec**, reviewed before merging.
- **Merge method depends on the number of commits:**
  - more than one commit: a **merge commit**, with a meaningful message,
    so the pull request stays visible as one unit in the history;
  - a single commit: a **rebase merge**, avoiding a merge commit that wraps
    just one change.
  - Squash merging is disabled. Each pull request description states which
    method to use.
- **Branches must be up to date with `main` before merging**, so the preview
  and CI test exactly what lands.
- **One commit per unit of work**, each leaving the tests passing.
- **Classic Git message style:**
  - Title: imperative mood, capitalised, about 50 characters, no trailing
    period, no type prefix ("Add borrowed chords to the chord palette").
  - Blank line, then a body explaining *why*, wrapped at 72 characters.
  - Ends with `Co-Authored-By: Claude <noreply@anthropic.com>`.
- No emoji, no "This commit…", no file-by-file lists, no inflated wording.

## Consequences

- History is readable on its own and per pull request:
  `git log --first-parent main` shows one entry per pull request, either its
  merge commit or its single commit.
- Each production deployment maps to one pull request, and a whole pull
  request can be reverted in one step.
- The merge method is a choice at every merge, so it must be stated in the
  pull request.
- Fewer, larger commits mean a coherent piece of work is finished before
  committing.

## Alternatives considered

- Conventional Commits (`feat:`, `fix:`): enables tooling such as changelogs,
  not needed here, and reads as machine-made.
- Squash merge: one commit per pull request, losing the grouping.
- Rebase merge for everything: linear history, but pull request boundaries
  disappear from Git and the deployed commits differ from the tested ones.
- Merge commits for everything: consistent, but adds a merge commit around
  single-commit changes.
- Committing straight to `main`: no review or preview before going live.
