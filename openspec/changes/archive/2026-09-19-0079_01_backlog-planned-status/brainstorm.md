# Brainstorm — `0079_01_backlog-planned-status`

## Decision

Add an eighth entry `status`, **`planned`**, to the `ptp-backlog` contract only — its schema enum,
its board-mapping default option table, the validator vocabulary that flows from the enum, and its
status-transition table — modelling `planned` as the exact planning-side twin of `in-review`:
`in-review` is *converged-but-not-archived*, `planned` is *plan-converged-but-not-applied*. The
enum grows to eight values in canonical order `backlog, ready, in-progress, planned, in-review,
done, blocked, cancelled` (`planned` sits between `in-progress` and `in-review`, its natural pipeline
position; pipeline values grow from five to six). The default option table gains one row
`planned` → `planned`, `Planned` (`skills/ptp-backlog/references/the-board-mapping.md:149-157`), and
`Planned` joins the recommended column layout as a pipeline column. The transition table
(`skills/ptp-backlog/references/status-transitions.md`) gains three appended rows —
`in-progress → planned` (performer `/ptp:backlog-run`), `planned → in-review` and `planned → blocked`
(performer `/ptp:backlog-continue`) — plus `planned → cancelled` through the existing unconditional
any → `cancelled` row; `planned`'s outgoing and incoming edges are enumerated as the `in-review`
requirements already do (spec `backlog` lines 1928-2059). The runner and continue commands' own
`phase:` behavior is out of scope and lands in siblings 0079_02 / 0079_03, so this slice is
**Build state RED** until both land.

## Alternatives

- **Reuse `in-review` for the planned-then-apply lifecycle instead of a new status** — rejected: an
  epic that has only been *planned* has applied no code, so calling it `in-review` would make
  `/ptp:backlog-continue`'s bare archive flow (guard 3, `status-transitions.md:217-285`) treat
  un-applied work as converged-and-ready-to-archive. The two states are genuinely distinct and the
  whole epic exists to keep them apart.
- **Give `planned` the same two outgoing edges `in-review` has (no `→ blocked`)** — rejected:
  `in-review` forbids `→ blocked` because its `/ptp:full` already converged and nothing can halt
  (`spec backlog:1993-2009`). `planned`'s exit is `/ptp:full-apply`, which *can* halt mid-apply and
  leave applied-but-unreviewed code — exactly what `blocked` records — so `planned` needs a third
  outgoing edge `planned → blocked` that `in-review` must not have.
- **Widen the `backlog.statusOptions` config surface for `planned` in this slice too** — rejected:
  the config recognized-key set lives in the `config` / `github-projects-gh` capabilities, outside
  this slice's `ptp-backlog` scope; `planned` works out of the box on its default names, so the
  override capability is deferred residue, not a blocker.

## Assumptions

- **`planned` is a pipeline value, not auxiliary** — evidence: it is a resting stage on the normal
  ready→…→done path, unlike `blocked`/`cancelled` which the schema calls auxiliary
  (`SKILL.md:152-154`); so the "first five are pipeline" sentence becomes "first six", and `Planned`
  earns a recommended column while `blocked`/`cancelled` still do not.
- **`planned` is excluded from the unset/out-of-enum repair destinations**, alongside `in-progress`,
  `in-review`, `done` — evidence: `in-progress → planned` is a runner-only row, so a repair landing
  on `planned` would forge a `/ptp:full-plan`-converged claim, the identical reason `in-review` is
  excluded (`spec backlog:2042-2045`, `status-transitions.md:120-128`).
- **`/ptp:backlog-edit` performs exactly one `planned` transition, `planned → cancelled`**, and
  refuses the runner/continue-owned rows — evidence: the direct mirror of the `in-review` edit-refusal
  requirement (`spec backlog:2029-2059`); `/ptp:backlog-edit` behavior is unchanged in mechanism,
  only extended to the new status.
- **The view (`/ptp:backlog`) recommendation for a `planned` entry is deferred to 0079_03** —
  evidence: the settling command it would name is `/ptp:backlog-continue phase:apply`, whose behavior
  ships in 0079_03; `planned` still renders through the resolved option table like any status
  (`spec backlog:2061-2077` governs only the recommendation, not rendering).
- **RED is closed by two siblings, not one** — evidence: `in-progress → planned` is entered only by
  `/ptp:backlog-run phase:plan` (0079_02) and left only by `/ptp:backlog-continue phase:apply`
  (0079_03); GREEN needs both, so both are named in the `## Build state` line and the three form one
  contiguous archive/deploy group per the artifact contract (`ptp-artifact-contract/SKILL.md:86-93`).
