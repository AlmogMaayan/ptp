# Proposal — 0008_02_update-command

## Why

There is no in-plugin way to actually *update* ptp once `/ptp:version` (slice 01) reports an
update is available; the user must drop out to the CLI and hand-run `claude plugin update`, and —
critically — easily miss that a Claude Code **restart is required** before the new version takes
effect. This slice adds the one-command front door that updates the installed plugin and always
surfaces that restart caveat.

## What Changes

- Add a thin `/ptp:update` command (`commands/update.md`) that delegates to the shared
  `ptp-version` skill (from slice 01) for the installed-vs-latest verdict, runs
  `claude plugin update ptp@ptp` to update to the latest version, and **always** prints the
  verified CLI caveat that a Claude Code restart is required to apply the update.
- Document `/ptp:update` in `README.md` (near the Updating section and the command list).
- Bump the plugin version `0.1.17 → 0.1.18` in BOTH `.claude-plugin/plugin.json` (`.version`) and
  `.claude-plugin/marketplace.json` (`.plugins[0].version`).
- No new skill, and no change to slice 01's `skills/ptp-version/SKILL.md` — resolution stays in
  the skill, the single mutation lives in the command.

## Context

Part of splitting the `/ptp:version` + `/ptp:update` request into slices
`0008_01_version-command-and-shared-skill` and `0008_02_update-command`. This slice depends on
`0008_01_version-command-and-shared-skill` (reuses the shared `ptp-version` resolution skill it
creates).

This repository is the source of the `ptp` Claude Code plugin. The plugin version is stored in two
manifests that must stay in lockstep — `.claude-plugin/plugin.json` (`.version`) and
`.claude-plugin/marketplace.json` (`.plugins[0].version`). Slice 01 bumps both `0.1.16 → 0.1.17`;
this slice bumps both `0.1.17 → 0.1.18`, one past slice 01.

The repo already has a clean "thin command → delegated skill" convention: `commands/config.md`
delegates to `skills/ptp-config/SKILL.md`, and slice 01's `commands/version.md` delegates to
`skills/ptp-version/SKILL.md`. This slice mirrors that convention for `/ptp:update`, except the
substance it adds (a single CLI mutation plus a mandatory caveat) is small enough to live directly
in the thin command rather than in a new skill.

## Goals

- A user can run `/ptp:update`, see the resolved installed-vs-latest verdict, have the installed
  ptp plugin updated to the latest version, and be told — on every path where the `claude` CLI was
  reachable (i.e. not only the CLI-not-found no-op) — that a Claude Code restart is required to
  apply the update.
- Version resolution is reused from slice 01's `ptp-version` skill, not re-derived; the only new
  behavior is the mutation and the caveat.
- The command is a pure plugin-cache mutation via the CLI: it writes no repository files, performs
  no git operations, runs no branch guard, and takes no change selector.
- Both manifests read `0.1.18` after the bump.

## Non-goals

- The read-only `/ptp:version` viewer and the **creation** of the shared `ptp-version` skill —
  both already shipped in slice 01. This slice does not touch slice 01's artifacts.
- Auto-updating, scheduling update checks, or prompting before updating (running `/ptp:update` is
  itself the consent to update).
- Updating any plugin other than `ptp@ptp`, or supporting a non-`user` scope.
- Restarting Claude Code on the user's behalf — the command can only surface the caveat; it cannot
  apply the restart.

## Alternatives considered

- **Thin command does the mutation; resolution stays in the `ptp-version` skill (CHOSEN).**
  Smallest surface, honors "resolution in the skill, mutation in the command", zero risk to slice
  01's files, mirrors the house thin-command pattern. The mutation is a single deterministic CLI
  call with one hard caveat — no reusable methodology to extract.
- **Extend `skills/ptp-version/SKILL.md` with an update capability (REJECTED).** Would touch slice
  01's file (explicitly out of scope) and couple a read-only resolution skill to a mutating
  operation, muddying its read-only contract.
- **New dedicated `skills/ptp-update/SKILL.md` (REJECTED as over-engineering).** A second skill for
  a single CLI call adds a file and an invocation hop for no reuse — nothing else updates the
  plugin. YAGNI.

## Design

**`commands/update.md` (new, thin).** Frontmatter `description` + `argument-hint`
("(no arguments)"). Body: `## Steps` — (1) invoke the `ptp-version` skill via the Skill tool to
resolve and report the installed-vs-latest verdict; (2) on an up-to-date verdict, short-circuit
with a no-op message; otherwise run `claude plugin update ptp@ptp` to update to the latest; (3)
**always** print the restart caveat ("a Claude Code restart is required to apply the update"),
including on the up-to-date and failure paths; (4) STOP. `## Hard rules` mark it: mutates only the
installed plugin cache via the CLI; writes no repo files; no git; no `ptp-branch-guard`; no change
selector; the restart caveat is printed on every terminal path.

**Restart-caveat wiring (non-obvious).** The caveat is printed on *every* terminal path — update
applied, already up to date, partial/unknown resolution, and update failure — not only when an
update was applied. This is documented so a maintainer does not "optimize away" the caveat on the
up-to-date path.

**Branch-guard-exempt / read-only-wrt-git contract.** `/ptp:update` performs no git operations and
runs no `ptp-branch-guard`; the only mutation is `claude plugin update ptp@ptp`, which changes the
CLI's installed-plugin cache, not the repo. This is the same branch-guard-exempt posture as the
read-only reviewers and `/ptp:status`.

**`README.md`.** A `/ptp:update` entry near the Updating section and the command list.

**Manifests.** `0.1.17 → 0.1.18` in both files, in lockstep.

## Risks & edge cases

- **`claude` CLI absent** → cannot update; report the CLI was not found and that no update was
  applied. No crash.
- **`ptp-version` verdict = up-to-date** → short-circuit the mutation, report a no-op, still print
  the restart caveat.
- **`ptp-version` verdict = partial/unknown** (latest could not be resolved) → still attempt the
  idempotent update, report what was unknown, print the caveat — never claim a false result.
- **`claude plugin update ptp@ptp` exits non-zero** → report the failure verbatim, do NOT claim
  success, still print the caveat (a partial/earlier update may still need a restart).
- **User forgets to restart** → mitigated by always printing the caveat; the command cannot
  restart on the user's behalf.
- **Manifest drift** → a tasks.md step asserts both manifests read `0.1.18` after the bump.
- **Slice 01 not yet applied** → `/ptp:update` depends on `skills/ptp-version/SKILL.md` existing;
  this slice is sequenced after slice 01 and tasks.md notes the dependency.

## Impact

- Affected spec capability: new `update-command` capability (spec delta in this slice's
  `specs/update-command/spec.md`).
- Backwards compatibility: N/A — pre-production; purely additive (one new command + a doc entry +
  a version bump).
- Telemetry / docs / migration: README gains a `/ptp:update` entry; no telemetry; no migration.
- No change to slice 01's `/ptp:version`, `skills/ptp-version/SKILL.md`, or any other command.

## Success criteria

- `/ptp:update` exists, is a thin front door, delegates resolution to the `ptp-version` skill, and
  runs `claude plugin update ptp@ptp` to update to the latest version.
- `/ptp:update` **always** prints the Claude-Code-restart caveat — on the update-applied,
  already-up-to-date, partial/unknown, and update-failed paths.
- `/ptp:update` is read-only with respect to git: no git operations, no `ptp-branch-guard`, no
  change selector, and it writes no repository file (it mutates only the installed plugin cache via
  the CLI).
- README documents `/ptp:update`.
- Both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` read `0.1.18`.
- Slice 01's `skills/ptp-version/SKILL.md` and `commands/version.md` are unchanged.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0008_02_update-command\brainstorm.md`
- Pattern reference: `commands/config.md` + `skills/ptp-config/SKILL.md`; slice 01's
  `commands/version.md` + `skills/ptp-version/SKILL.md`.
- Depends on `0008_01_version-command-and-shared-skill` (reuses the shared `ptp-version`
  resolution skill it creates).
- Verified mutation command: `claude plugin update ptp@ptp` — the CLI states a restart is required
  to apply, which `/ptp:update` surfaces.
