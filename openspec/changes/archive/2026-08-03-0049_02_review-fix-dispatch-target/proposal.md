# 0049_02_review-fix-dispatch-target

## Context

Part of splitting "the model effort for fixing review comments in both plan and apply (implementation) may be different than the one was required for the initial plan and apply. for every review fixing agent select the correct newly evaluated model effort" into slices 0049_01_fix-effort-evaluation, 0049_02_review-fix-dispatch-target, 0049_03_full-apply-review-agent-effort. This slice depends on 0049_01_fix-effort-evaluation.

## Why

Every prompt-driven review surface in ptp fixes at a target it **inherited from the review**, never at a
target chosen for the fix.

`openspec/specs/run-at-model/spec.md` § *The review family runs at opus.high via run-at-model* pins all
twelve review-family commands — including the write-capable ones — to the **literal `opus.high`**, "supplied
by the caller as the literal `opus.high` (not read from `effort.md`)". `commands/review-fix.md` step 2 says
the same in the concrete: *"invoke the `ptp-run-at-model` skill with target `opus.high`"*. And
`skills/ptp-review-loop/SKILL.md` step **(g)** does not name a target at all — it says "Edit inline for
every CONFIRMED finding", which means the fix runs at whatever model the **reviewing** agent happens to be,
which is that same inherited `opus.high`.

So the model that decides *whether a finding is real* is also, unavoidably, the model that *writes the fix* —
and one target is being asked to serve two different jobs. Reviewing a diff for defects and repairing a
three-line spec-delta typo are not the same work, and neither are repairing that typo and re-deriving a
concurrency invariant a reviewer just called out. `0049_01_fix-effort-evaluation` supplies the missing
input: a fix-scoped `/ptp:effort` mode that, given a frozen finding set plus the change artifacts, returns a
`{model}.{effort}`. Nothing consumes it yet. This slice is the consumer for the **prompt-driven review
surface** (`0049_03_full-apply-review-agent-effort` covers the `ptp-full-apply` workflow's review agents).

Consuming it is not a one-line substitution, because of a structural obstacle that this slice is scoped to
own. `ptp-run-at-model`'s **Nesting caveat** states that "a wrapped command whose work itself spawns a
subagent or a Workflow cannot be naively wrapped: the inner spawn would be a second nesting level, which
throws (nesting is one level only)." Every `-loop` and `-full` review command already runs its **whole**
orchestration inside one `opus.high` `ptp-run-at-model` main run — `commands/review-full.md` says so
explicitly ("the **whole** orchestrator below … runs inside that **single** foreground `opus` subagent"). A
fix pass inside that loop therefore **cannot** spawn a second run at a re-evaluated target. The naive
implementation of this epic throws at runtime.

The one surface where the mechanism already exists is `/ptp:review-fix`: its outer session freezes the
finding set, then dispatches **one standalone confirm-and-fix `ptp-run-at-model` run** over that frozen set.
That is exactly the shape a re-targeted fix pass needs — which makes it this slice's proving ground, and the
reason the general contract is stated in terms of a *frozen finding set* rather than in terms of a loop.

## What Changes

- **`skills/ptp-review-loop/SKILL.md`** — the substantive change. Step **(g)** stops being "edit inline" and
  becomes a two-part fix pass with an explicit target: **(g1)** evaluate a `fixTarget` for this pass's frozen
  CONFIRMED in-scope finding set (per `0049_01`'s fix-scoped `/ptp:effort` mode), **(g2)** carry out the fix
  at that target under the resolved `fixDispatch` mode. The step **lettering (a)–(i) is preserved** — the
  sub-numbering mirrors the existing `(c1)`/`(c2)` precedent — because the `review.minSeverity` requirement
  already in force requires in-skill cross-references by letter to keep naming the same step. Two new loop
  inputs (`fixDispatch`, and the caller's running target) join the Inputs table; the per-iteration summary
  and both terminal reports gain the fix-target reporting this slice makes mandatory.
- **The Nesting-caveat resolution** — who evaluates and who dispatches, decided once and stated in
  `ptp-review-loop` with a pointer from `ptp-run-at-model`'s *Nesting caveat* section. **Evaluation** happens
  wherever the frozen finding set lives (the party that ran step (e)); **dispatch** happens only where an
  Agent-nesting level is unspent. `fixDispatch` is **caller-supplied and defaults to `inline`** — the
  fail-safe direction, so a caller that forgets to declare its budget never causes a throwing second spawn.
- **`commands/review-fix.md`** — the proving ground. Step 2's target changes from the literal `opus.high` to
  the `fixTarget` evaluated in the outer session over the already-frozen finding set; `fixDispatch =
  dispatched`. Its freeze step, marker stamping (step 7), and every hard rule are untouched.
- **The nine fixing loop call sites** (`/ptp:review-loop`, `/ptp:review-full`, `/ptp:review-plan-loop`,
  `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, `/ptp:review-prd-full`, `/ptp:codex-review-loop`,
  `/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`) — each declares
  `fixDispatch = inline` and **references** the `ptp-review-loop` fix-target contract in one sentence. None
  restates it, per the same delegation posture these commands already take toward `review.minSeverity`. The
  three `codex-*-loop` commands belong here for the same reason the other six do: each wraps its whole
  orchestration in one `opus.high` `ptp-run-at-model` run and then drives `ptp-review-loop`, whose step (g)
  fixes inline — `openspec/specs/run-at-model/spec.md` classes two of them as **write-capable** *(apply
  inline fixes)* in so many words.
- **The five read-only call sites** (`/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`,
  `/ptp:codex-review-plan`, `/ptp:codex-review-uncommitted`) — recorded as an explicit **no-op**:
  they never fix, so they gain no fix dispatch and their `opus.high` review target is unchanged. Writing the
  no-op down is the point; an unrecorded omission invites a later reader to "complete" the wiring into a
  command whose whole contract is *review never fixes*. These are exactly the five the `run-at-model`
  capability already partitions as read-only.
- **Spec deltas** — six ADDED requirements in `review-loop`; in `run-at-model`, one MODIFIED (*The review
  family runs at opus.high via run-at-model*, carving the fix work out of the `opus.high` literal while
  leaving the review pass on it) and one ADDED (the Nesting caveat naming its worked instance).

## Non-goals

- **Defining the fix-scoped effort evaluation.** Its mode, inputs, rubric, and output are
  `0049_01_fix-effort-evaluation`'s. This slice consumes the contract and never restates it.
- **`workflows/ptp-full-apply.js` and its spawned review agents.** That is
  `0049_03_full-apply-review-agent-effort`. This slice touches no `.js` file.
- **Changing the review pass's target.** Explicitly preserved, and stated as a requirement so that a later
  reader cannot mistake "the fix is re-targeted" for "the review is re-targeted".
- **Loosening the one-level Agent-nesting rule.** This slice resolves the caveat by placing the dispatch, not
  by exceeding the budget.
- **Convergence semantics.** The iteration cap, `review.minSeverity` partition, rejection carry-over, stable
  keys, the manual-check/tests-required filter, verification step (h), and the review-convergence marker are
  all unchanged.

## Assumptions

Recorded here because this slice was planned autonomously and concurrently with its dependency.

1. **`0049_01` exposes a fix-scoped `/ptp:effort` mode** that accepts a frozen finding set plus the change
   artifacts and returns a `{model}.{effort}` in the same lowercase dot-joined machine format `effort.md`
   line 1 already uses. This slice designs against that contract only, and never against its internals.
2. **The evaluation may fail or return something unparseable.** This slice reuses the fallback ptp already
   has for the same shape of problem — `ptp-run-at-model`'s "missing or unparseable → default `opus.high`,
   **noted**" — rather than inventing a second failure posture. The fallback is `opus.high`, which is also
   today's behavior, so a failed evaluation degrades to exactly the status quo.
3. **The evaluation is cheap enough to run per fix pass.** The finding set that iteration 1 produces is not
   the finding set iteration 4 produces, so a per-run target would be re-targeting in name only. If `0049_01`
   turns out to make evaluation expensive, the per-pass rule is the piece to revisit — it is deliberately
   isolated in one requirement.
4. **Agent nesting remains one level.** If the harness ever allows two, `fixDispatch = inline` becomes a
   compatibility mode rather than a necessity; nothing else in the contract changes.
5. **The `code` kind's dispatched fix run is still forbidden to invoke `/ptp:apply`**, and the artifact /
   brainstorm / prd kinds' dispatched runs are still forbidden to regenerate via `/ptp:plan` /
   `/ptp:brainstorm` / `/ptp:prd`. Re-targeting changes *who does the edit*, never *what an edit may be*.

## Impact

- **Capabilities:** `review-loop` (6 ADDED), `run-at-model` (1 MODIFIED, 1 ADDED).
- **Files:** `skills/ptp-review-loop/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
  `commands/review-fix.md`, `commands/review.md`, `commands/review-loop.md`, `commands/review-full.md`,
  `commands/review-plan.md`, `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
  `commands/review-brainstorm-full.md`, `commands/review-prd-full.md`, `commands/codex-review.md`,
  `commands/codex-review-loop.md`, `commands/codex-review-plan.md`, `commands/codex-review-plan-loop.md`,
  `commands/codex-review-prd-loop.md`, `commands/codex-review-uncommitted.md`. Prose contracts only — no
  `.js`.
- **Risk:** the one real hazard is an implementation that reads "the fix runs at its own target" and adds a
  `ptp-run-at-model` invocation inside the loop unconditionally. That throws for every `-loop`/`-full`
  caller. `tasks.md` gates on it, the `fixDispatch` default is the fail-safe direction, and the
  divergence-reporting obligation makes the inline case honest rather than silently wrong.
- **Blast radius:** seventeen prompt files and two spec capabilities; no runtime code, no config key, no
  on-disk format, and no change to any terminal state, marker schema, or machine gate value.

## Success criteria

1. `/ptp:review-fix` dispatches its confirm-and-fix run at the evaluated `fixTarget`, not at the literal
   `opus.high`, and falls back to `opus.high` with a note when evaluation fails.
2. No review-family command can reach a second Agent-nesting level: every one of the nine loop-driving
   callers resolves to `fixDispatch = inline`, and the loop's default when the caller says nothing is
   `inline`.
3. A fix pass whose evaluated model differs from the running model is **reported**, never silently absorbed.
4. The review pass still runs at `opus.high` (or the caller's resolved `model:` override) everywhere.
5. The five read-only reviewers remain fix-free, gaining only the recorded no-op sentence.
6. `npx -y openspec validate 0049_02_review-fix-dispatch-target --strict` passes.
