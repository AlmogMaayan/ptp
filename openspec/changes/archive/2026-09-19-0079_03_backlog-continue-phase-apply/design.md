# Design — `0079_03_backlog-continue-phase-apply`

## Decisions

**`phase:apply` is a mode selector, not a target selector.** It is a per-invocation token resolved by
reference to `ptp-run-at-model`'s `fast:` grammar — the same machinery sibling `0079_02` reuses for
`phase:{plan,full}`. Body enum is exactly `{apply}`; `phase:plan`, `phase:full`, `phase:PLAN`, and
`phase:` are recognized-but-invalid and refuse like `count:0`. It selects no epic and carries no
override; which epic is acted on stays store-resolved. So the command's standing "takes no selector"
posture is intact — a mode token is not a change/backlog selector.

**Classification becomes three-way, ordered so `phase:apply` is detected and stripped first.** Detect
the at-most-one `phase:` candidate; if present and valid (`apply`), the invocation is **apply mode**
and the token is stripped. The stripped residue is then classified by the **existing** bare/issue-text
rule to yield the accompanying brief: empty/whitespace → no brief; prose → the verbatim brief;
residue that is solely other token-shaped words → the existing token-only refusal, naming them. With
no `phase:` candidate, classification is today's bare/issue-text/token-only, byte-identical.

**Accompanying text is a pass-through brief, not a scope.** It is carried verbatim into every applied
slice's apply work, exactly as the existing issue-text flow carries the user's text as its fix brief.
It never filters or reorders slices: all planned slices under all recorded prefixes still run. A
scoping reading was rejected — it would contradict the "apply every prefix's slices" settle contract
and smuggle in a target selector the command refuses by design.

**The candidate class is partitioned by mode.** Bare/issue-text keep `blocked`/`in-review`
unchanged; apply mode's class is `planned` with non-empty `changeEpics`. The malformed-`status`/
`changeEpics` exclusion applies identically. A bare invocation never picks up a `planned` entry: its
sign-off→archive→`done` meaning has no reading for an epic with no code applied.

**Selection mirrors the `in-review` path, not the `blocked` path.** Several `planned` candidates
resolve to the head of `ptp-backlog`'s canonical order with no multiplicity refusal, because every
`planned` entry needs the identical treatment (apply all slices) and the only open question is order —
a schedule the canonical order already answers. There is no "which halt did you mean" intent
ambiguity, so the `blocked` multiplicity refusal does not reach apply mode. Zero `planned` candidates
refuse, worded over the recorded change.

**Apply mode drives `/ptp:full-apply`, which owns apply + review-full.** For each prefix in
`changeEpics` (array order), over each folder in ascending story order under the bound workspace root,
the command drives `/ptp:full-apply` — one drive per prefix, `full-apply` owning per-slice iteration.
This is the review carve-out: the bare/issue-text flows never review because `/ptp:full` already
converged them, but a `planned` epic has no applied code, so review happens now — inside
`/ptp:full-apply`. The command still invokes `/ptp:review-full` **nowhere directly** and resolves
`codex.mode` nowhere; `/ptp:full-apply` owns both. The hard rule "never invoke `/ptp:review-full` from
this command" stays literally true.

**Nesting stays at one level.** The command stays unwrapped in the outer session, so the
`/ptp:full-apply` Workflow launched inline is level 1 — consistent with the existing contract, where
`/ptp:archive`'s subagent and the fix-pass main run are level 1 only because the command takes no
level of its own. Apply mode is therefore never wrapped in a `ptp-run-at-model` main run.

**The settle write reuses the existing write machinery.** On all-or-nothing convergence (every slice
of every prefix in `ptp-full-apply`'s `processed` bucket) the command commits `planned → in-review` as
one write group — `runBaseline` clear as a payload row (a no-op, `planned` entries carry a null
baseline), `status` as the single last commit, `changeEpics` retained with no row planned. On halt it
commits `planned → blocked`, appending a terminal-state `notes` line (mirroring the runner's blocked
branch). The pre-write re-read re-confirms the target is still `planned` with the same `changeEpics`,
refusing rather than writing on drift.

## Invariants

- **`in-review` and `blocked` are each the settle write's single commit**, so a partial write can no
  more produce either than the bare flow's write can produce `done`; the candidate predicate
  (`planned` + non-empty `changeEpics`) survives every partial failure, making a `phase:apply` retry
  (with or without a brief) idempotent by construction.
- **`unresolved-commit` names both possible statuses and asserts neither**, per the existing
  partial-resume contract, with `planned` substituted for the source status.
- **`planned` reaches `done` only indirectly** — via `planned → in-review` then the guarded
  `in-review → done`, or via `planned → blocked` then the guarded `blocked → done` — each the guarded
  row a later bare `/ptp:backlog-continue` performs, never a direct `planned → done` edge; unchanged by
  this slice.
- **The precondition order and count are unchanged** — classify (now three-way), configuration +
  preflight (binds the workspace root), target selection, branch guard; the workspace binding adds no
  step, exactly as the workspace-root slice established.

## Alternatives

The material alternatives — text-as-scope, strictly-bare `phase:apply`, wrapping the command, and
running review directly — were weighed and rejected in `brainstorm.md`.
