# review-loop — delta for `0049_02_review-fix-dispatch-target`

Six ADDED requirements. Together they give the loop's fix pass a target of its own — freshly evaluated per
pass from the frozen finding set — and place that pass so it never exceeds the one-level Agent-nesting
budget the loop already sits inside.

**Scope note.** Nothing existing is modified or removed. The iteration cap, the `review.minSeverity`
partition, rejection carry-over, the stable-key schema, the manual-check/tests-required filter, the
per-kind dispatch of the **review** pass, verification step (h), the terminal states, and the
review-convergence marker are all untouched. The per-iteration step lettering `(a)`–`(i)` is preserved, as
the `review.minSeverity` requirement already in force demands.

## ADDED Requirements

### Requirement: The review-loop fix pass runs at a freshly evaluated fix target

The `ptp-review-loop` skill's fix pass — step **(g)** — SHALL run at a **fix target** (`fixTarget`), a
`{model}.{effort}` pair evaluated for the fix work itself, rather than implicitly inheriting the target the
review pass is running at.

Step (g) SHALL be expressed as two sub-steps, preserving the letter `(g)` and following the existing
`(c1)`/`(c2)` sub-numbering precedent, so that in-skill cross-references to a step by letter continue to
name the same step:

- **(g1) Evaluate the fix target.** Evaluate `fixTarget` by invoking the **fix-scoped `/ptp:effort` mode**
  defined by `0049_01_fix-effort-evaluation`, passing this pass's **frozen CONFIRMED in-scope finding set**,
  the loop `kind`, and the change artifacts for the resolved change. This skill SHALL reference that mode and
  SHALL NOT restate its rubric, its inputs beyond the ones it passes, or its internal decision table.
- **(g2) Carry out the fix at that target,** under the resolved `fixDispatch` mode defined by the
  fix-dispatch requirement below.

`fixTarget` SHALL be evaluated **once per fix pass** — on each iteration that reaches step (g) — and SHALL
NOT be resolved once at loop start and held for the run. `MAX_ITERATIONS` and `MIN_SEVERITY` are run-scoped
policy and remain resolved-once; `fixTarget` is a function of the finding set of the pass it serves, and that
set differs by iteration. An iteration with zero CONFIRMED in-scope findings never reaches step (g) — step
(f) exits to `DONE` first — and SHALL therefore perform no evaluation.

When the evaluation is unavailable, errors, or returns a value that is not a parseable `{model}.{effort}`,
the loop SHALL fall back to the literal `opus.high` and SHALL **note the defaulting** — the identical
fallback and wording `ptp-run-at-model` already applies to a missing or unparseable `effort.md`. A failed
evaluation SHALL NOT throw, SHALL NOT stop the loop, and SHALL NOT cause the fix pass to be skipped; because
`opus.high` is the target the fix pass inherits today, the fallback degrades to exactly the pre-existing
behavior.

The evaluation SHALL be performed by the party holding the frozen finding set it scores, regardless of which
party subsequently performs the fix. Within the loop that is the party that ran step (e) — the context
holding the frozen CONFIRMED in-scope set.

`/ptp:review-fix` SHALL be an explicit exception, because it confirms findings **inside** the very run whose
target is being chosen: its outer session SHALL evaluate over the frozen **pre-confirmation** finding set,
since no CONFIRMED set exists before that run is dispatched. This exception SHALL NOT be read as moving
confirmation into the outer session, and SHALL NOT be read as permitting an unconfirmed finding to be treated
as confirmed or fixed — confirmation remains a step of the dispatched run. The resulting target may be scored
over a set larger than the one ultimately fixed; that over-estimate is accepted and is bounded by the same
`opus.high` fallback.

#### Scenario: review-fix evaluates over its pre-confirmation set

- **WHEN** `/ptp:review-fix` freezes a review's findings in its outer session and must choose a target before
  dispatching the run that will confirm them
- **THEN** the outer session evaluates `fixTarget` over the frozen **pre-confirmation** set, confirmation
  still happens inside the dispatched run, and no unconfirmed finding is fixed on the strength of having been
  scored

#### Scenario: The fix pass evaluates its own target instead of inheriting the review's

- **WHEN** an iteration reaches step (g) with one or more CONFIRMED in-scope findings
- **THEN** step (g1) evaluates a `fixTarget` from the frozen CONFIRMED in-scope finding set, the loop `kind`,
  and the change artifacts via the fix-scoped `/ptp:effort` mode, and step (g2) carries out the fix at that
  target rather than at the target the review pass happened to run at

#### Scenario: The target is re-evaluated on every fix pass

- **WHEN** a loop run reaches step (g) on iteration 1 and again on iteration 3 with a different finding set
- **THEN** a fresh `fixTarget` is evaluated for each of those passes, and the iteration-1 value is not reused
  for iteration 3

#### Scenario: A converging run performs no evaluation

- **WHEN** a review pass returns zero CONFIRMED in-scope findings and the loop exits at step (f)
- **THEN** step (g) is never reached, no `fixTarget` is evaluated, and the run costs nothing for this
  mechanism

#### Scenario: A failed or unparseable evaluation falls back to opus.high, noted

- **WHEN** the fix-scoped effort evaluation is unavailable, errors, or returns a value that is not a
  parseable `{model}.{effort}`
- **THEN** the loop uses the literal `opus.high` as `fixTarget`, notes the defaulting in the iteration
  record, and proceeds with the fix pass — it does not throw, does not stop the loop, and does not skip the
  fix

#### Scenario: The step lettering is preserved

- **WHEN** a reader consults the per-iteration steps after this change
- **THEN** the steps are still lettered `(a)` through `(i)`, the fix pass is still step `(g)` with sub-steps
  `(g1)` and `(g2)`, and every in-skill cross-reference to a step by letter names the same step it named
  before

### Requirement: Fix dispatch mode resolves the run-at-model nesting caveat

The `ptp-review-loop` skill SHALL accept a `fixDispatch` input with the domain `dispatched` | `inline`,
supplied by the calling command, which decides how step (g2) carries out the fix at `fixTarget`. This input
is the loop's resolution of `ptp-run-at-model`'s **Nesting caveat**: evaluation happens where the frozen
finding set lives, and dispatch happens only where an Agent-nesting level is unspent, and those need not be
the same party.

The skill SHALL additionally accept a `runningTarget` input — the `{model}.{effort}` the **caller's own main
run** is executing at — supplied by the same calling command, in the same lowercase dot-joined form
`fixTarget` uses. It exists solely so the fix pass can detect the model divergence the reporting requirement
below obliges it to surface, and SHALL NOT influence which findings are fixed, how they are fixed, the step
(f) exit check, or any terminal state. When `runningTarget` is absent or is not a parseable
`{model}.{effort}`, the loop SHALL NOT throw, SHALL NOT stop, and SHALL NOT fabricate a running model:
it SHALL record the running model as **unknown** and SHALL emit the divergence line naming the evaluated
model and `unknown`, because an undeterminable comparison is reported as undeterminable rather than silently
resolved to "fully honored".

#### Scenario: The caller supplies the target its own run is executing at

- **WHEN** a wrapped loop caller running at `opus.high` invokes the loop
- **THEN** it passes `runningTarget = opus.high`, and the loop uses that value only to decide whether a
  divergence line is owed — never to change which findings are fixed or how

#### Scenario: An absent or unparseable runningTarget is reported as unknown

- **WHEN** the loop reaches step (g) under `fixDispatch = inline` and `runningTarget` was not supplied, or
  is not a parseable `{model}.{effort}`
- **THEN** the loop records the running model as `unknown`, emits the divergence line naming the evaluated
  model and `unknown`, and continues — it does not throw, does not stop, and does not report the target as
  fully honored

**`fixDispatch = dispatched`** SHALL be passed **only** by a caller that runs the loop — or an equivalent
freeze-then-fix pass — in the **outer session**, with its one Agent-nesting level unspent. In this mode step
(g2) SHALL invoke `ptp-run-at-model` once per fix pass at `fixTarget`, over the frozen CONFIRMED in-scope
finding set, and SHALL relay that run's terminal result (`completed` / `refused` / `needs-human-action`) into
the iteration record without downgrading a refusal to success.

Both halves of the target — model and effort — are honored in the `roles.main = claude` direction only, where
`ptp-run-at-model` spawns a subagent at the named model with the effort injected as a prompt directive.
Under `roles.main = codex` the dispatched run is a `codex exec` shell-out whose model and reasoning effort
are sourced **solely** from `codex.model` and `codex.reasoningEffort`; there `fixTarget` SHALL be treated as
**advisory** — evaluated and reported as usual, optionally carried as a natural-language prompt hint, and
recorded as **not fully honored** by the same reporting requirement that covers an `inline` model
divergence. This SHALL NOT be read as authorizing a `codex exec` invocation to be introduced for the purpose
of re-targeting a fix pass in any other direction.

**`fixDispatch = inline`** SHALL be the **default** when the caller supplies no value, and SHALL be the mode
for every caller that already runs the loop inside a `ptp-run-at-model` main run. In this mode step (g2)
SHALL NOT invoke `ptp-run-at-model`, SHALL NOT spawn an Agent, and SHALL NOT launch a Workflow — a second
nesting level throws. It SHALL instead perform the fix in the running context, restating `fixTarget`'s
**effort directive verbatim** — the directive `ptp-run-at-model`'s effort-directive table maps that effort
token to — at the head of the fix pass, so the effort half of the target is honored by the same
prompt-directive mechanism `ptp-run-at-model` uses in the `claude` direction.

The default SHALL be `inline` because it is the mode that cannot throw: a caller that omits the input gets
the fail-safe direction rather than a runtime failure at the moment the loop has confirmed findings to fix.

Under `inline` the **model** half of `fixTarget` SHALL NOT be honored — a running agent cannot change its
model — and this SHALL be surfaced per the fix-target reporting requirement below rather than silently
absorbed.

A dispatched fix run SHALL be bound by every prohibition an inline fix pass is bound by, and those
prohibitions SHALL be carried explicitly in the dispatched run's prompt: it SHALL NOT invoke `/ptp:apply`,
SHALL NOT regenerate artifacts via `/ptp:plan`, `/ptp:brainstorm`, or `/ptp:prd`, SHALL NOT archive, and
SHALL NOT commit. Re-targeting changes which party performs the edit, never what an edit is permitted to be.

Verification — step (h) — SHALL remain in the loop's own context and SHALL run after step (g) returns in
both modes. The dispatched run performs edits and reports; it SHALL NOT decide convergence, evaluate the
step (f) exit check, reach a terminal state, or write the review-convergence marker.

#### Scenario: An outer-session caller dispatches the fix at the evaluated target

- **WHEN** a caller that runs its freeze-then-fix pass in the outer session passes `fixDispatch = dispatched`
  and step (g1) evaluates `fixTarget = sonnet.medium`
- **THEN** step (g2) invokes `ptp-run-at-model` once at `sonnet.medium` over the frozen CONFIRMED in-scope
  finding set, and that run's terminal result is relayed into the iteration record — a refusal never
  reported as success

#### Scenario: A loop already inside a main run fixes inline and never spawns

- **WHEN** the loop is driven by a caller whose whole orchestration already runs inside one
  `ptp-run-at-model` main run, so `fixDispatch = inline`
- **THEN** step (g2) performs the fix in the running context, restates `fixTarget`'s effort directive
  verbatim at the head of the fix pass, and invokes no `ptp-run-at-model`, spawns no Agent, and launches no
  Workflow — so no second nesting level is ever reached

#### Scenario: An absent fixDispatch defaults to inline

- **WHEN** a caller invokes the loop without supplying `fixDispatch`
- **THEN** the loop resolves `fixDispatch = inline` and performs no spawn, so a caller that omits the input
  gets the mode that cannot throw rather than a runtime failure

#### Scenario: A dispatched fix run inherits every prohibition

- **WHEN** step (g2) dispatches a fix run for `kind = artifact`
- **THEN** the dispatched run's prompt carries the prohibitions explicitly — never regenerate the artifacts
  via `/ptp:plan`, never invoke `/ptp:apply`, never archive, never commit — so a fresh main run is bound by
  the same rules an inline fix pass is bound by

#### Scenario: Verification and convergence stay with the loop

- **WHEN** a dispatched fix run returns
- **THEN** the loop itself runs step (h) verification, evaluates the step (f) exit check on the next
  iteration, owns the terminal states, and writes the review-convergence marker — the dispatched run does
  none of these

### Requirement: Fix re-targeting covers all four review-loop kinds

The fix-target contract SHALL apply uniformly to all four loop kinds — `code`, `artifact`, `brainstorm`, and
`prd` — sitting above step (g)'s existing per-kind branch rather than replacing it. What varies per kind is
only the artifact surface the step (g1) evaluation reads alongside the frozen finding set, and the fix
surface step (g2) edits:

- `code` — evaluation reads the change artifacts plus the cited source locations; the fix edits source files;
  it SHALL NOT invoke `/ptp:apply`.
- `artifact` — evaluation reads `proposal.md`, `design.md`, `tasks.md`, and `specs/**`; the fix makes minimal
  targeted edits to the affected artifacts; it SHALL NOT regenerate them via `/ptp:plan`.
- `brainstorm` — evaluation reads `brainstorm.md`; the fix makes minimal targeted edits to `brainstorm.md`;
  it SHALL NOT regenerate it via `/ptp:brainstorm`.
- `prd` — evaluation reads `openspec/changes/<id>/prd.md`; the fix makes minimal targeted edits to that PRD
  file; it SHALL NOT regenerate it via `/ptp:prd`.

Each kind's existing corrections-only posture and its never-regenerate rule SHALL be preserved verbatim in
meaning under both `fixDispatch` modes. A finding the loop cannot fix — such as the missing-`brainstorm.md`
or missing-PRD Critical — SHALL remain unfixed with the iteration cap as the backstop, and SHALL NOT cause a
fix dispatch to be attempted over an absent file.

#### Scenario: Every kind's fix pass gets its own evaluated target

- **WHEN** the loop reaches step (g) for `kind = code`, `artifact`, `brainstorm`, or `prd`
- **THEN** step (g1) evaluates a `fixTarget` for that pass, reading the artifact surface named for that kind
  alongside the frozen finding set, and step (g2) carries out that kind's existing corrections-only fix at
  that target

#### Scenario: Never-regenerate rules survive re-targeting in every kind

- **WHEN** a fix pass for `kind = brainstorm` or `kind = prd` runs at a re-evaluated `fixTarget`, in either
  dispatch mode
- **THEN** the fix is still minimal targeted edits to `brainstorm.md` or the PRD file, and the artifact is
  still never regenerated via `/ptp:brainstorm` or `/ptp:prd`

#### Scenario: An unfixable finding triggers no dispatch over an absent file

- **WHEN** the only CONFIRMED in-scope finding is the missing-`brainstorm.md` or missing-PRD Critical
- **THEN** no fix dispatch is attempted over the absent file, the finding stays unfixed, and the iteration
  cap remains the backstop — exactly as before this change

### Requirement: The review pass target is unchanged by fix re-targeting

Re-targeting the fix pass SHALL NOT change the target the **review** pass runs at. Every review-family
command SHALL continue to run its review work at its own stated target — the literal `opus.high`, or the
caller's resolved `model:<model>.<effort>` override where that command supports one — and `fixTarget` SHALL
apply to step (g) alone.

`fixTarget` SHALL NOT be read from `effort.md`, SHALL NOT be derived from the review pass's target, and SHALL
NOT be persisted to any file or config key. It is evaluated per fix pass and lives only in the run's
in-conversation state, consistent with the loop's existing rule that loop control state is never persisted.

#### Scenario: The review pass stays at opus.high while the fix is re-targeted

- **WHEN** a review-family command's review pass runs at `opus.high` and step (g1) evaluates
  `fixTarget = haiku.low`
- **THEN** the review pass still runs at `opus.high` and only the fix work is affected by the evaluated
  target

#### Scenario: A caller-side model override still governs the review pass only

- **WHEN** a command that supports the `model:<model>.<effort>` override resolves its target from a valid
  token
- **THEN** that resolved target governs the review pass, and the fix pass's target is still the separately
  evaluated `fixTarget`

#### Scenario: The fix target is never persisted

- **WHEN** a loop run evaluates one or more `fixTarget` values
- **THEN** none of them is written to `effort.md`, to a config file, to the review-convergence marker, or to
  any other on-disk location — the marker records review convergence, not how fixes were executed

### Requirement: Review command call sites adopt the fix-target contract by reference

The fifteen review command call sites SHALL adopt the fix-target contract according to whether they fix, and
SHALL **reference** `ptp-review-loop`'s fix-target and fix-dispatch sections rather than restating the
contract — the identical delegation posture these commands already take toward `review.minSeverity`. The set
SHALL be defined by behavior — every command that drives `ptp-review-loop` or runs an equivalent
freeze-then-fix pass, plus every review command whose contract is that review never fixes — and SHALL NOT be
narrowed to the `review-*` filename prefix, since the `codex-*` reviewers are the same machinery under a
different reviewer.

The nine **fixing loop callers** — `/ptp:review-loop`, `/ptp:review-full`, `/ptp:review-plan-loop`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, `/ptp:review-prd-full`, `/ptp:codex-review-loop`,
`/ptp:codex-review-plan-loop`, and `/ptp:codex-review-prd-loop` — SHALL each pass
`fixDispatch = inline`, because each already runs its whole orchestration inside one `ptp-run-at-model` main
run and therefore has no unspent Agent-nesting level. For the `-full` orchestrators this SHALL apply to both
phases. Each SHALL state the adoption in a single referencing sentence and SHALL NOT restate the evaluation
rule, the dispatch-mode table, the fallback, or the reporting obligation.

Each of the nine SHALL also pass `runningTarget` — the target its own `ptp-run-at-model` main run is
**actually** executing at, which is direction-dependent and SHALL NOT be hardcoded:

- At `roles.main = claude` (the default) the main run is a subagent spawned at the caller-supplied target, so
  `runningTarget` is that target — the literal `opus.high` for all nine today, or the resolved value should a
  command ever gain a `model:<model>.<effort>` override.
- At `roles.main = codex` the main run is a `codex exec` shell-out whose model and effort come from
  `codex.model` / `codex.reasoningEffort`; the caller-supplied `opus.high` has no runtime effect there, so
  `runningTarget` SHALL be derived from those two config keys, and SHALL be `unknown` when `codex.model` is
  unset. Passing `opus.high` in this direction is a **fabrication** and SHALL NOT be done: it would let the
  loop claim a fully-honored target, or suppress a divergence line, on the strength of a model that is not
  running.

A caller that can determine its running target SHALL pass it rather than leaving the loop to record
`unknown`; the absent/unparseable fallback exists for callers that genuinely cannot determine it, not as a
substitute for wiring the value through.

#### Scenario: A caller under roles.main=codex passes its real running model, not opus.high

- **WHEN** any of the nine fixing loop callers runs while `roles.main = codex`, so its main run is a
  `codex exec` shell-out taking `codex.model` / `codex.reasoningEffort`
- **THEN** it passes `runningTarget` derived from those two keys — or `unknown` when `codex.model` is unset —
  and never the literal `opus.high`, so no divergence line is suppressed on the strength of a model that is
  not actually running

A `codex-*-loop` caller's Codex reviewer SHALL NOT change this classification: the `codex exec` shell-out
belongs to its **review** pass and consumes no Agent-nesting level, while its step (g) fix pass is ordinary
inline editing performed by the wrapping agent. Each of the three SHALL declare `fixDispatch = inline`
explicitly even though the default would already resolve there, so that the non-spawning outcome is recorded
as a decision rather than left to the default.

`/ptp:review-fix` SHALL adopt the **`dispatched`** semantics directly rather than by passing a loop input:
it drives no `ptp-review-loop` invocation — it has no iterations, no iteration cap, and no per-iteration
record — so it has nothing to pass `fixDispatch` to. What it adopts is the substance of that mode: the
**outer session** evaluates `fixTarget` over the frozen set, dispatches **one** `ptp-run-at-model` run at
that target, and relays that run's terminal result (`completed` / `refused` / `needs-human-action`) into its
own per-finding report without downgrading a refusal to success — its existing report and marker stamping
standing in for the iteration record the loop would otherwise use. Its outer session already freezes the
finding set
and already dispatches one standalone confirm-and-fix `ptp-run-at-model` run over that frozen set; this
change SHALL alter only the target of that run — from the literal `opus.high` to the `fixTarget` evaluated in
the outer session over the frozen set. Its freeze step, its all-`REJECTED` no-op outcome, its
review-convergence marker stamping, and every one of its hard rules SHALL be unchanged.

The five **read-only reviewers** — `/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`,
`/ptp:codex-review-plan`, and `/ptp:codex-review-uncommitted`, exactly the set the `run-at-model` capability
already partitions as read-only — SHALL each be recorded as an explicit **no-op** for this contract: they
never fix, so they gain no fix dispatch and their `opus.high` review target is unchanged. Recording the no-op
is required rather than optional, so that the omission reads as a decision instead of an oversight and no
later reader wires a fix dispatch into a command whose contract is that review never fixes.

#### Scenario: A wrapped loop caller declares the inline mode

- **WHEN** `/ptp:review-loop` or `/ptp:review-plan-loop` invokes `ptp-review-loop`
- **THEN** it passes `fixDispatch = inline` and states the adoption in one sentence that references
  `ptp-review-loop`'s fix-target contract, without restating the evaluation rule, the dispatch-mode table,
  the fallback, or the reporting obligation

#### Scenario: A Codex-reviewer loop caller is inline like its Superpowers twin

- **WHEN** `/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`, or `/ptp:codex-review-prd-loop` invokes
  `ptp-review-loop` from inside its single `opus.high` main run
- **THEN** it passes `fixDispatch = inline` exactly as its Superpowers twin does, its `codex exec` review
  shell-out is not treated as an unspent Agent-nesting level, and its step (g) fix pass spawns nothing

#### Scenario: Both phases of a -full orchestrator are inline

- **WHEN** `/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, or
  `/ptp:review-prd-full` runs its two phases inside its single main run
- **THEN** both phases pass `fixDispatch = inline`, and neither phase spawns a second main run for its fix
  pass

#### Scenario: review-fix dispatches at the evaluated target instead of the literal opus.high

- **WHEN** `/ptp:review-fix` has frozen a review's findings in its outer session
- **THEN** the outer session evaluates a `fixTarget` over that frozen set and dispatches its single
  confirm-and-fix `ptp-run-at-model` run at that target rather than at the literal `opus.high`, with its
  freeze step, all-`REJECTED` no-op outcome, marker stamping, and hard rules unchanged

#### Scenario: The read-only reviewers are an explicit documented no-op

- **WHEN** a reader consults any of the five read-only reviewers — `/ptp:review`, `/ptp:review-plan`,
  `/ptp:codex-review`, `/ptp:codex-review-plan`, or `/ptp:codex-review-uncommitted` — for how the
  fix-target contract applies
- **THEN** each states that it never fixes, that it gains no fix dispatch, and that its `opus.high` review
  target is unchanged — so the omission is recorded as a decision rather than left as an apparent gap

### Requirement: The fix target and any target divergence are reported, never silent

The loop SHALL surface the fix target on the same surfaces it already surfaces the below-threshold bucket,
and SHALL NEVER let a partially-honored target pass unreported.

Each `per_iteration_summary` entry for an iteration that reached step (g) SHALL record: the evaluated
`fixTarget` (lowercase `{model}.{effort}`), whether it was **defaulted** to `opus.high` because evaluation
failed, the resolved `fixDispatch` mode, and — under `inline` — whether the target was fully honored. The
per-iteration table rendered in both terminal reports SHALL carry the same information.

When `fixDispatch = inline` and `fixTarget`'s **model** differs from the model the fix pass is actually
running on, the loop SHALL emit a mandatory divergence line naming **both** the evaluated model and the
running model, in that iteration's summary entry and in both terminal reports. Emitting it is mandatory:
omitting it is a violation of this requirement, not an optimization — the same posture the loop already takes
toward below-threshold findings.

The target SHALL be recorded as **fully honored**, with no divergence line, in exactly two cases: (a)
`fixDispatch = inline` with `fixTarget`'s model equal to the running model, and (b)
`fixDispatch = dispatched` in the `roles.main = claude` direction. A `dispatched` fix run in the
`roles.main = codex` direction SHALL NOT be recorded as fully honored: its model and reasoning effort come
from `codex.model` / `codex.reasoningEffort`, so the loop SHALL record `fixTarget` as **advisory** and emit
the divergence line naming the evaluated model alongside the configured `codex.model` — or `unknown` when
that value is unset — by the same never-silent rule that governs the `inline` case.

An iteration that never reached step (g) SHALL record no fix target rather than a fabricated one.

**This requirement binds `/ptp:review-fix` too.** That command drives no loop, so it has no
`per_iteration_summary`; its **per-finding report** stands in for one. It SHALL record the evaluated
`fixTarget`, whether that value was defaulted to `opus.high`, and whether the target was fully honored — and
under `roles.main = codex`, where its dispatched `ptp-run-at-model` run is a `codex exec` shell-out taking
`codex.model` / `codex.reasoningEffort`, it SHALL record the target as **advisory** and emit the same
divergence line, naming the evaluated model alongside the configured `codex.model` or `unknown`. A single
dispatched pass is not exempt from the never-silent rule merely because it is not a loop.

#### Scenario: review-fix reports an advisory target under roles.main=codex

- **WHEN** `/ptp:review-fix` evaluates `fixTarget` over its frozen set and dispatches its single
  confirm-and-fix run while `roles.main = codex`
- **THEN** its report records the evaluated target as **advisory** rather than fully honored and emits the
  divergence line naming the evaluated model alongside the configured `codex.model` (or `unknown`), while its
  terminal-result relay, freeze step, and marker stamping are unchanged

#### Scenario: Each fix pass records its target and mode

- **WHEN** an iteration reaches step (g)
- **THEN** its `per_iteration_summary` entry records the evaluated `fixTarget`, whether it was defaulted to
  `opus.high`, the resolved `fixDispatch` mode, and whether the target was fully honored — and the same
  information appears in the per-iteration table of whichever terminal report the run reaches

#### Scenario: An inline model divergence is reported in full

- **WHEN** `fixDispatch = inline`, the fix pass is running on `opus`, and step (g1) evaluated
  `fixTarget = sonnet.medium`
- **THEN** the loop applies the `medium` effort directive to the fix pass and emits a divergence line naming
  both the evaluated model (`sonnet`) and the running model (`opus`), in that iteration's summary entry and
  in both terminal reports — it does not silently absorb the difference

#### Scenario: A fully honored target emits no divergence line

- **WHEN** `fixDispatch = dispatched` in the `roles.main = claude` direction, or `fixDispatch = inline` with
  `fixTarget`'s model equal to the running model
- **THEN** the target is recorded as fully honored and no divergence line is emitted

#### Scenario: A dispatched fix run under roles.main=codex is recorded as advisory

- **WHEN** `fixDispatch = dispatched` and `roles.main = codex`, so the dispatched run is a `codex exec`
  shell-out whose model and effort come from `codex.model` / `codex.reasoningEffort`
- **THEN** `fixTarget` is recorded as **advisory**, the record does **not** claim the target was fully
  honored, and a divergence line names the evaluated model alongside the configured `codex.model` (or
  `unknown` when that key is unset)

#### Scenario: An iteration that never fixed records no target

- **WHEN** a run converges at step (f) without reaching step (g) on its final iteration
- **THEN** that iteration's record carries no fix target rather than a fabricated or carried-over one
