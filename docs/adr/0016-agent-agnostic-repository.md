# 0016. Agent-agnostic repository

- **Date:** 2026-12-13
- **Status:** Accepted
- **Amends:** ADR 0001, ADR 0006 and the v1 design (where they name
  `CLAUDE.md` as the living guidance document); ADR 0009 (commit trailer, branch names)

## Context

Astrochord is developed with AI agents, and that need not always be the
same agent. Claude Code, Codex and other agents should all be able to pick
up the repository and follow the same rules. Earlier records name
`CLAUDE.md`, which only Claude Code reads, as the single living guidance
document. They also prescribe a Claude-specific commit trailer.

Most agents now read **`AGENTS.md`** at the repository root. Claude Code
reads `CLAUDE.md`, which can import another file with an `@path` line.

## Decision

- **`AGENTS.md` is the single living guidance document.** It holds the
  rules every agent follows: workflow, architecture, commands, testing,
  dependencies, Git. `CLAUDE.md` contains only `@AGENTS.md`, so Claude
  Code loads the same text. Other agents' instruction files are added only
  if one turns out to need them, and they too only point to `AGENTS.md`.
- **Rules are enforced by tools any agent runs:** npm scripts, a plain Git
  hook and CI. Correctness never depends on an agent-specific hook, skill
  or configuration. Agent-specific folders (such as `.claude/` or
  `.codex/`) may add conveniences, never rules.
- **One setup script for every environment:** `scripts/setup.sh`
  installs dependencies and the Playwright browsers. Agent cloud
  environments call it rather than repeating its steps.
- **The workflow is described by role, not by tool** (ADR 0014).
- **Commit trailer:** commits end with a `Co-Authored-By` trailer naming
  the agent that did the work. Claude Code uses
  `Co-Authored-By: Claude <noreply@anthropic.com>`; other agents use their
  own name and no-reply address.
- **Branch names describe the unit of work**, in lowercase words joined
  by hyphens (e.g. `v1-foundation`), never an agent or tool prefix such
  as `claude/` or `codex/`. The rest of ADR 0009 stands.

## Consequences

- Switching agents, or mixing them, needs no change to the repository.
- Guidance lives in one file, so it can't drift between agents.
- Agent-specific features such as skills or hooks can't be relied on for
  correctness. Anything that matters has to be a script or a CI check.

## Alternatives considered

- **Keep `CLAUDE.md` as the main file and copy it for other agents:**
  copies drift apart.
- **Symlink `CLAUDE.md` to `AGENTS.md`:** works on most systems, but
  symlinks behave badly on Windows checkouts and in some tools. An import
  line is simpler.
- **One file per agent with agent-specific rules:** the rules would
  differ by agent, which defeats the point.
