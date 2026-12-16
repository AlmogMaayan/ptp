# tdd-plugin config key

## Why

A later epic (0073) lets ptp run its brainstorm/plan/apply/review/analyze discipline on the external
Superpowers plugin's skills again, selected by config rather than hard-wired, with ptp's own skills
the default. Every consuming slice needs one thing first: a config key that exists, reads through the
layered merge, and is resolved once in the outer session **before** any subagent spawn or Codex
shell-out — a Codex main run has no Skill tool, so the choice must be made before it starts.

## What Changes

- Add a **top-level** enum `tdd-plugin` (`superpowers | ptp`, default `ptp`) to the `/ptp:config`
  registry in `skills/ptp-config/SKILL.md`, mirroring the `tdd` entry pattern (registry entry, the
  parameter-count sentence, the selection menu, an enum value-selection subsection, the error-handling
  table row, the safe-merge top-level-key clause, and the never-write-out-of-enum hard rule). `tdd` is
  a **sibling** left completely untouched.
- Add an ADDED requirement to `openspec/specs/config/spec.md` mirroring *The top-level tdd
  configuration key*, stating the enum, the default `ptp`, the top-level shape, the forgiving layered
  resolution, and that the value is **resolve-only** in this change (no consumer).
- Add the outer-session resolution point to `skills/ptp-run-at-model/SKILL.md` step 4 ("Resolve the
  main agent"), at the same slot `roles.main` is resolved — a pure, forgiving config read that spawns
  nothing and STOPs on nothing, whose value nothing yet consumes.
- Add one README config row beside the `tdd` row (`README.md`), and one key-owner entry
  (`tdd-plugin` → `ptp-skill-contract`) to the list in `skills/ptp-workspace/SKILL.md`.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice has no dependencies — it is the foundational
slice other slices in the epic depend on.

## Build state

GREEN

## Success criteria

- `tdd-plugin` resolves through the layered merge with the same forgiving posture as `tdd` (missing /
  malformed / out-of-enum layer ignored; default `ptp`; never throws or STOPs).
- The outer session resolves `tdd-plugin` once at the step-4 slot; no ptp command's behavior changes
  for any configured value, including unset (resolve-only).
- Every parameter enumeration in `skills/ptp-config/SKILL.md` lists the same set including
  `tdd-plugin` (no enumeration drift).
