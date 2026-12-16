# Brainstorm — 0058_01_wire-analyze-run-at-model

## Decision

Land the missing `ptp-run-at-model` dispatch in **`skills/ptp-analyze/SKILL.md`**, not in
`commands/analyze.md`. `commands/analyze.md:12` only says *Invoke the `ptp-analyze` skill*, and
`skills/ptp-analyze/SKILL.md:10` merely *describes* an `opus.high` target in passive prose, so
nothing ever invokes `ptp-run-at-model` and the investigation runs inline at the session model.
The skill gains an imperative `## Run at model` section — outer-session `ptp-branch-guard` preamble
first, then one `ptp-run-at-model` call at `opus.high` wrapping classify/route/investigate/
resolve-folder/write — mirroring `skills/ptp-prd/SKILL.md:116-142`. Closing this also closes the
telemetry funnel gap recorded at `openspec/specs/telemetry/spec.md:2045` and
`skills/ptp-telemetry/references/15-the-auto-start-preamble.md:133`, which must be corrected in the
same change.

## Alternatives

- **Put the wiring in `commands/analyze.md`, copying `commands/review.md` / `commands/plan.md` /
  `commands/brainstorm-only.md`** — rejected: those three are *owner commands* (self-owned, allowlisted
  at `scripts/check-prompt-budgets.js:99-104`). `commands/analyze.md` is an *ordinary* command owned by
  `skills/ptp-analyze/SKILL.md` (`skills/ptp/SKILL.md:19`), so `openspec/specs/prompt-compaction/spec.md:48-57`
  binds it to exactly `## Arguments`, `## Owner`, `## Report`, ≤300 words, restating no other file's
  policy. Any added section fails `ordinary-command-shape` in the checker.
- **Split it: a pointer in the command plus the steps in the skill** — rejected for the same reason;
  the command has no legal section to host the pointer, and Model dispatch is a single-owner policy
  (`skills/ptp/SKILL.md` policy index).
- **Have `ptp-run-at-model` look `analyze` up in its own command table** — rejected: that table is
  labelled representative documentation and the skill's hard rules forbid hardcoding a per-command
  target; the caller always supplies it.
- **Leave the telemetry surfaces alone** — rejected: they assert `/ptp:analyze` is outside the
  auto-start funnel, which this change makes false.

## Assumptions

- `commands/analyze.md` needs **no** edit — its three-section body is already compliant and the raw
  subject reaches the skill through `$ARGUMENTS`.
- `skills/ptp-run-at-model/SKILL.md` needs one name added: `analyze` already sits in its representative
  `opus.high` table row, but the spawn-site audit row is taken from the site **files**, so its `skills/`
  half must gain `ptp-analyze` once `skills/ptp-analyze/SKILL.md` is what names the target — the same
  way `ptp-prd` sits there for `/ptp:prd`.
- No new heading may read exactly `Branch safety` or `Model dispatch` — the checker enforces
  single-owner heading uniqueness across `commands/`, `skills/`, `references/`, `agents/`.
- The `fast:`/`model:` token obligations stay generic in `ptp-run-at-model`; sibling owning skills
  (`ptp-prd`, `ptp-master`) restate neither, so this change does not either.
