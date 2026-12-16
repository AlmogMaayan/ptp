# Brainstorm — `0079_02_backlog-run-phase-token`

## Decision

Add a `phase:{plan,full}` per-invocation token to `/ptp:backlog-run`, reusing `ptp-run-at-model`'s
`fast:`/`count:`/`ticket:` detect-then-validate / lowercase-prefix / at-most-one-candidate /
strip-before-use grammar **by reference** (`skills/ptp-run-at-model/SKILL.md` § *Optional caller-side
`fast:` switch*), exactly as `count:` and `ticket:` already do. Enum body `{plan, full}`; an
out-of-enum body refuses like `count:0` (`skills/ptp-backlog-run/SKILL.md:126`); the token joins the
residual-argument allowlist and is **freely combinable** with both `count:` and `ticket:` (a cap or a
selector is meaningful in either phase, so — unlike the `count:`/`ticket:` pair — no mutual exclusion
applies). Under **`phase:plan`** the runner drives the `/ptp:full-plan` flow (Phase A only, owned by
the `ptp-full` skill — `skills/ptp-full/SKILL.md:9,53-55`) inline in place of `/ptp:full`, gates on
plan-and-dual-review convergence instead of apply-convergence, and on convergence writes
`in-progress → planned` (slice `0079_01`'s new row) in place of `in-progress → in-review`
(`openspec/changes/0079_01_backlog-planned-status/specs/backlog/spec.md:156-160`); a non-converged
plan halts the run and writes `in-progress → blocked`, unchanged in mechanism. **`phase:full`** is the
explicit synonym for today's default (`/ptp:full`, converged epics land `in-review`), and an absent
token resolves to `phase:full` — so the default path is byte-identical. The nested per-slice report
shape today labelled "stopped at plan convergence — the apply phase was never entered", which under
`phase:full` is a **halt** (a `/ptp:full` that never entered apply — `skills/ptp-backlog-run/SKILL.md:668-670`),
becomes the **success** case under `phase:plan`; the report must distinguish "deliberately stopped at
plan, now `planned`" from "failed to converge → `blocked`".

## Alternatives

- **A runner-level `model:`/`fast:`-style flag instead of an enum token** — rejected: `phase` picks
  between two named flows, not a boolean or a model; the enum body `{plan, full}` mirrors the
  `count:` integer-body precedent (a token whose owning concept the runner owns) far better than a
  boolean `plan:on`, and gives `phase:full` an explicit name for the default.
- **Make `phase:` mutually exclusive with `ticket:` (as `count:` is)** — rejected: `count:`×`ticket:`
  conflict because a round cap is meaningless for one selected epic
  (`skills/ptp-backlog-run/SKILL.md:234-238`); `phase:` names *which flow* runs, which is orthogonal
  to *how many / which* epics run, so `ticket:<id> phase:plan` (plan one selected epic) and
  `count:3 phase:plan` (plan three) are both coherent and useful.
- **Reuse the existing `processed`→`in-review` terminal wording for `phase:plan` too** — rejected:
  a plan-only run applies no code, so calling it `in-review` would let `/ptp:backlog-continue`'s bare
  archive flow treat un-applied work as ready to archive — the exact confusion slice `0079_01` created
  `planned` to prevent; `processed` under `phase:plan` must report entry status `planned`.
- **Treat a `/ptp:full-plan` `NEEDS SPLIT` as its own runner outcome** — rejected: it introduces no
  new loop-terminal state; `NEEDS SPLIT` means plan-convergence was not reached, so it falls into the
  existing non-convergence branch (→ `blocked`, halt), with the `NEEDS SPLIT` re-cut payload preserved
  verbatim in the nested report so the user can act on it.

## Assumptions

- **`phase:full` and absent are behaviorally identical** — evidence: the default flow is `/ptp:full`
  landing `in-review` (`openspec/specs/backlog-run/spec.md:1059-1072`); `phase:full` only names it, so
  the absent path stays byte-identical and every existing `count:`/`ticket:` scenario is unaffected.
- **`phase:plan` convergence = `/ptp:full-plan`'s plan-and-dual-review gate for every slice** —
  evidence: `ptp-full`'s Phase A is the `/ptp:full-plan` flow and its plan-convergence gate refuses to
  enter apply unless every slice's plan-review converged (`skills/ptp-full/SKILL.md:17-22,53-85`); the
  runner's all-or-nothing slice-to-epic collapse and halt-the-whole-run rule
  (`openspec/specs/backlog-run/spec.md:554-566`) apply unchanged, only re-pointed at that gate.
- **The one permitted nesting level is unchanged** — evidence: the runner stays unwrapped in the outer
  session at level 0 and `/ptp:full-plan`'s own per-slice subagents are the single permitted level,
  exactly as the existing inline `/ptp:full` invocation already is
  (`skills/ptp-backlog-run/SKILL.md:44-49,64-73`); Phase A launches no `ptp-full-apply` Workflow, so
  `phase:plan` consumes strictly fewer spawns than the default, never more.
- **`phase:apply` is out of scope** — evidence: settling a `planned` epic through `/ptp:full-apply` is
  sibling slice `0079_03_backlog-continue-phase-apply` on `/ptp:backlog-continue`; this slice touches
  `/ptp:backlog-continue` nowhere.
- **The `blocked` outcome of a failed `phase:plan` needs no new status** — evidence: a non-converged
  plan leaves no applied code, but `blocked` already means "halted, needs disposition"; the runner's
  existing non-convergence → `blocked` write (`openspec/specs/backlog-run/spec.md:1062-1063`) is
  re-used verbatim, the terminal-state `notes` line naming the plan-convergence failure.
