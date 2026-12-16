## Decision

Add `phase:apply` as a recognized per-invocation **mode selector** to `/ptp:backlog-continue`, making
the command the settle performer 0079_01 named for `planned` epics. It resolves the token by reference
to `ptp-run-at-model`'s `fast:` grammar (body enum `{apply}`, out-of-enum refuses like `count:0`,
persists nothing) — exactly as sibling `0079_02` does for `phase:{plan,full}` on `/ptp:backlog-run`
(`openspec/changes/0079_02_backlog-run-phase-token/specs/backlog-run/spec.md`). In apply mode the
candidate class is `planned` (non-empty `changeEpics`) rather than the bare/issue-text flows' `blocked`
or `in-review` (`skills/ptp-backlog-continue/SKILL.md:109-115`); the head of `ptp-backlog`'s canonical
order is selected with no multiplicity refusal, exactly as the `in-review` path resolves. For each
prefix in `changeEpics` (array order), each folder in ascending story order under the bound workspace
root, it drives `/ptp:full-apply` — genuinely new work: today the command only drives `/ptp:archive`
and never applies or reviews (`skills/ptp-backlog-continue/SKILL.md:54-61`). On all-or-nothing
apply-convergence it writes `planned → in-review`; on halt, `planned → blocked` (0079_01's rows,
`openspec/changes/0079_01_backlog-planned-status/specs/backlog/spec.md:151-206`).

**Accompanying issue text (the question left open for planning):** when text accompanies `phase:apply`,
it is carried **verbatim as a pass-through brief** to every applied slice's apply work, and it does
**not** scope, filter, or reorder which slices run — all planned slices under all recorded prefixes
still run per the settle contract. This mirrors the existing issue-text flow, which already carries the
user's text "verbatim as the brief" (`skills/ptp-backlog-continue/SKILL.md:392-397, 430-448`). Bare
`phase:apply` (no accompanying text) is the pure-resume case with no brief.

## Alternatives

- **Accompanying text scopes which epic/slice to apply** — rejected: contradicts the settle contract's
  "for each recorded prefix's already-planned slices ... drives `/ptp:full-apply`" (all slices), and
  `/ptp:backlog-continue` accepts no target selector by design, so a text-borne scope would smuggle one
  in.
- **Reject any text alongside `phase:apply` (strictly bare)** — rejected: the original request
  explicitly confirmed `phase:apply` ACCEPTS accompanying text; refusing it would drop a decided
  requirement.
- **Wrap the command in a `ptp-run-at-model` main run for apply mode** — rejected: the command's
  execution contract is "unwrapped, outer session only" so its spawned Workflows stay level 1; wrapping
  would push `/ptp:full-apply`'s Workflow to level 2 and throw
  (`skills/ptp-backlog-continue/SKILL.md:32-52`).
- **Run code review directly from this command in apply mode** — rejected: `/ptp:full-apply` owns
  apply+review-full per slice; the command drives it and never invokes `/ptp:review-full` directly,
  keeping that hard rule literally true.

## Assumptions

- **`planned` is apply-mode-only; bare/issue-text never pick it up.** Basis: a bare invocation's meaning
  (sign-off → archive → `done`) has no coherent reading for a `planned` epic (no code applied), so the
  candidate class is partitioned by mode. Matches 0079_01's transition table where `planned` is left
  only by `/ptp:backlog-continue phase:apply` (`.../0079_01_.../specs/backlog/spec.md:187-206`).
- **Several `planned` candidates resolve to the canonical-order head, not a refusal** — like the
  `in-review` path: every one needs identical treatment (apply all slices), so the only open question is
  order, which `ptp-backlog`'s canonical order already answers (`skills/ptp-backlog-continue/SKILL.md:131-166`).
- **`/ptp:full-apply` is driven once per prefix**, and it owns per-slice iteration, apply, review-full,
  and `codex.mode` resolution; the command resolves none of those itself, mirroring how the bare flow
  drives `/ptp:archive` without reimplementing it.
- **Convergence is all-or-nothing across every slice of every prefix** (every slice in
  `ptp-full-apply`'s `processed` bucket), mirroring sibling 0079_02's phase-keyed convergence gate on
  the run side.
- **Version bump is 0.17.0 → 0.18.0**, assuming the epic's natural apply order runs sibling 0079_02
  (0.16.0 → 0.17.0) before this apply-half slice; standalone against 0.16.0 the concrete target stays
  0.18.0 (a skipped number is harmless). 0079_01 bumps no version.
- **Partial/failed and `unresolved-commit` write handling reuses the existing partial-resume contract**
  verbatim (`openspec/specs/backlog-continue/spec.md:207-269`), with `planned` substituted for the
  source status.
