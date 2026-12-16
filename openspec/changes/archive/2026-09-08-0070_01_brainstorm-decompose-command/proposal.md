# Add /ptp:brainstorm-decompose

## Why

`/ptp:plan-multiple` couples decomposition with a full `/ptp:plan` per slice, and there is no way to
get "decompose + brainstorm-only": to cut an oversized request into slices and seed each with only a
`brainstorm.md`, leaving proposal/design/tasks/spec-deltas/effort for a later `/ptp:plan` per slice.
`/ptp:brainstorm-decompose` fills that gap by reusing `plan-multiple`'s decompose machinery but
swapping the per-slice writer.

## Build state

GREEN

## What Changes

- Add `commands/brainstorm-decompose.md` — a **self-owning** command (no owning skill: the tooling's
  un-exemptible `skill-body` budget rules out a large owning skill, and every sibling beat-driven
  command is self-owning). It runs three beats mirroring `/ptp:plan-multiple`:
  - **Beat 1 (outer session):** allocate one fresh epic (`ptp-change-selector` §4), run the
    `ptp-branch-guard` preamble once, and gather read-only input (an existing change id/folder is read
    as decompose input only — never modified or deleted).
  - **Beat 2 (one `ptp-run-at-model` main run at `opus.high`):** autonomous decompose brainstorm via
    `ptp-brainstorming`, then split-or-fall-back, returning a parseable slice list or fallback
    sentinel. No per-slice work; nothing deleted.
  - **Beat 3 (outer session):** one `/ptp:brainstorm` member per slice (serial by default, or fanned
    out under the `ptp-parallel-fanout` contract), joined, then the report.
- **Simpler than `plan-multiple`:** no re-cut mode, no preserve/delete of an existing folder, no
  guaranteed-abort STOP, no per-slice cross-reference machinery, and no `model:` override token.
- Register the command **self-owning** in the router `skills/ptp/SKILL.md`
  (`commands/brainstorm-decompose.md → commands/brainstorm-decompose.md`), alphabetically before
  `brainstorm-full.md`.
- Add its `ordinary-command-body` exemption to `scripts/check-prompt-budgets.js`'s `EXEMPTIONS`, as
  every self-owning command has, so the prompt-surface budget check stays green.
- `README.md` gains the command in the Plan catalog + quick-reference card and a `0.11.0` changelog
  row; `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` bump to `0.11.0`.
- New spec capability `brainstorm-decompose`.

## Context

Sole slice of epic `0070`. Decomposed and captured via `/ptp:full`; the next step is
`/ptp:apply 0070_01_brainstorm-decompose-command`.
