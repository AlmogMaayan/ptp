## ADDED Requirements

### Requirement: The full-apply pipeline carries no telemetry wiring

`workflows/ptp-full-apply.js` SHALL read no `telemetry` arg, SHALL capture no per-agent timestamp, SHALL mint no run id, SHALL inject no telemetry note into any prompt, and SHALL return no `timings` field on any story record.  A launch whose `args` still carries `telemetry: true` SHALL behave exactly like one without it.

`skills/ptp-full-apply/SKILL.md` SHALL resolve no `telemetry.mode`, SHALL document a single launch form, and SHALL append no ledger rows.  `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL declare no telemetry run id input.

#### Scenario: A legacy telemetry arg changes nothing

- **WHEN** the workflow is launched with `telemetry: true` and a story whose review escalates once
- **THEN** no prompt mentions telemetry or a run id, and no story record carries a `timings` field

#### Scenario: The launcher and agents cite no telemetry

- **WHEN** `skills/ptp-full-apply/SKILL.md`, `agents/ptp-apply.md` and `agents/ptp-review.md` are searched for `telemetry`
- **THEN** no match is found

## MODIFIED Requirements

### Requirement: The ptp-full-apply review agent's model and effort are per-story args, not literals

`workflows/ptp-full-apply.js` SHALL spawn each story's review agent at a **resolved review target**
rather than at the literals `model: 'opus'` and `Work at **high** effort`. The per-story `stories` entry
SHALL therefore carry two additional optional fields — `reviewModel` and `reviewEffort` — giving the
shape `{ id, model, effort, reviewModel, reviewEffort }`. `fast` SHALL remain a
**top-level** arg and SHALL NOT become per-story.

The script SHALL resolve each field by **strict membership** in its closed vocabulary — `reviewModel` in
`haiku` / `sonnet` / `opus`, `reviewEffort` in `low` / `medium` / `high` / `xhigh` — and SHALL fall back
to `opus` and `high` respectively for an absent, `null`, non-string, or unrecognized value. Those two
fallbacks are exactly the literals being replaced, so a launch that supplies neither field — a resume,
a hand-built launch, or any caller predating this capability — SHALL spawn the review agent at the same
model and render the same effort as before this capability. A fallback that fired because a *supplied*
value was unrecognized SHALL be recorded in the workflow's existing per-story `log(...)` line, which
SHALL also record the resolved review target alongside the apply target it already records.

The review prompt's effort clause SHALL be rendered from the resolved `reviewEffort` through the
**existing** `effortDirective()` helper, in the same form the apply prompt already uses — no second
effort vocabulary and no second directive helper SHALL be introduced. The review prompt SHALL
additionally state the model the agent is running on, because an agent cannot otherwise know it and the
model comparison required below depends on it.

The producers of `stories` — `commands/full-apply.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`,
and the documented handoff snippet in `skills/ptp-full-apply/SKILL.md` — SHALL derive the two fields
from the story's `effort.md` pair they already parse, by this rule: **`reviewModel` is the story's model
floored at `sonnet`; `reviewEffort` is the story's effort floored at `high`.** A missing or unparseable
`effort.md` SHALL continue to yield `opus.high` for both the apply target and the review target, and
SHALL continue to be noted. All four documented occurrences SHALL be updated together; an occurrence
still showing `{ id, model, effort }` is a defect, because either launch path could otherwise silently
drop the review target.

No surface SHALL continue to advertise that review "always runs at `opus.high`" or that the review agent
is spawned at a hardcoded `opus` — specifically `commands/full-apply.md`, `commands/full.md`,
`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`, and `README.md`. `commands/full-plan.md`
runs no apply stage and SHALL NOT change behaviorally; it SHALL only clarify that the `opus.high` it
names is a plan-phase target and says nothing about code-review targets.

#### Scenario: A launch that omits the review fields reproduces the previous spawn

- **WHEN** the workflow is launched with `stories` entries carrying only `{ id, model, effort }` —
  including a resume from a stored run id
- **THEN** `reviewModel` resolves to `opus` and `reviewEffort` to `high`, and that story's review agent
  is spawned at the same model and given the same effort level as before this capability

#### Scenario: An unrecognized supplied value falls back and is logged

- **WHEN** a story entry carries `reviewModel: 'gpt'` or `reviewEffort: 'HIGH'` or a non-string value
- **THEN** the strict membership check rejects it, the resolved target is `opus` / `high`, and the
  per-story log line records that a supplied value was unrecognized — the run is not halted

#### Scenario: A sonnet story reviews at sonnet.high

- **WHEN** a story's `effort.md` line 1 reads `sonnet.medium`
- **THEN** the producer emits `reviewModel: 'sonnet'` and `reviewEffort: 'high'`, and that story's
  review agent is spawned at `sonnet` with a `high` effort directive rendered through
  `effortDirective()`

#### Scenario: A haiku story is floored at sonnet

- **WHEN** a story's `effort.md` line 1 reads `haiku.low`
- **THEN** the producer emits `reviewModel: 'sonnet'` — never `haiku` — so finding confirmation is never
  performed by `haiku`, while the apply agent still runs at `haiku`

#### Scenario: An opus story is unchanged

- **WHEN** a story's `effort.md` line 1 reads `opus.medium` or `opus.xhigh`
- **THEN** the review target is `opus.high` or `opus.xhigh` respectively — never below today's model or
  effort — so the **spawn model, the resolved effort level, and the absence of any escalation** are what
  they were before this capability. This scenario asserts those three preserved properties only: the
  review prompt's text still changes (its effort clause is rendered through `effortDirective()` and a
  running-model line is added) and the fix work is still sized by evaluation, for every story including
  this one

#### Scenario: No surface still advertises an unconditional opus.high review

- **WHEN** the shipped text of `commands/full-apply.md`, `commands/full.md`,
  `skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`, or `README.md` is read
- **THEN** none of them states that review always runs at `opus.high` or that the review agent is
  hardcoded to `opus`; each states the resolved review-target rule instead

### Requirement: The workflow threads each story's review tally to its launcher

`workflows/ptp-full-apply.js`'s `REVIEW_SCHEMA` SHALL carry an **optional** `reviewTally` object —
the reviewer-keyed tally `0059_01_review-cycle-tally-capture` defines — so a review agent's returned
tally survives the structured-result boundary. It SHALL NOT be added to the schema's `required` list,
and no gate SHALL read it: `terminalState` remains the only gate key and `BOTH_PHASES_DONE` its only
gate-success value.

Each story record the workflow returns **for a story whose review call was reached** — the records
carrying `applyOk: true`, exactly the records that carry `fixCounts` today — SHALL carry a
`reviewTally` field derived from the **final** review result for that story (the escalated run's when
an escalation was honored), set to the string `"unknown"` when that result is absent or carries no
tally — never to zeroes. The apply-failure record, which carries no `fixCounts` today because no
review ran, SHALL likewise carry **no** `reviewTally` field: its story lands in the `never-started`
bucket, which renders no table, so a field there would assert a review that never happened. The first
run's result,
including its own tally, SHALL remain available under the existing `reviewEscalatedFrom` field, which
is unchanged. The workflow SHALL read no file for a tally: its sandbox has no file access, so the
returned value is the only in-run source.

The workflow's `args`, its agent prompts, and its halt
and escalation rules SHALL be unchanged by this requirement, so a launch that supplies nothing new
behaves exactly as before.

#### Scenario: A returned tally reaches the story record

- **WHEN** a story's review agent returns a `reviewTally` object with its `BOTH_PHASES_DONE` result
- **THEN** the workflow's story record for that story carries that tally, the run continues to the
  next story, and no gate decision is affected

#### Scenario: A missing tally becomes unknown, not zeroes

- **WHEN** a story's review result is `null`, or carries no `reviewTally`
- **THEN** the story record's `reviewTally` is the string `"unknown"`, and the halt decision is taken
  exactly as it is today

#### Scenario: An apply-failure record carries no tally field at all

- **WHEN** a story's apply does not complete, so its review call is never reached and the workflow
  pushes the apply-failure record
- **THEN** that record carries no `reviewTally` field, exactly as it carries no `fixCounts` field
  today, and the halt decision is taken exactly as it is today

#### Scenario: An escalated story records the escalated run's tally

- **WHEN** a story's review escalates once and the escalated run returns a tally
- **THEN** the story record's `reviewTally` is the escalated run's, and the first run's result and
  tally remain under `reviewEscalatedFrom`

### Requirement: The ptp-full-apply apply and review prompts carry the skill-set directive

`workflows/ptp-full-apply.js` SHALL emit exactly one **skill-set directive line** — the same directive
`ptp-run-at-model`'s main-run prompts carry, in its two `tdd-plugin=ptp` / `tdd-plugin=superpowers`
variants — into the `applyPrompt` array (after the effort line) and into `reviewPromptLines()` (after
its effort line), so it reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL be emitted **unconditionally** — a
plain array element, not a conditional `fast`-style guarded line — so it appears whatever
the resolved value, deliberately adding one line to the previously byte-identical default prompts.

The script SHALL read a new top-level `tddPlugin` arg by **strict identity**: the value SHALL select
the `superpowers` directive variant **iff** it is exactly the string `superpowers`; an absent, `null`,
non-string, or any other value SHALL resolve to `ptp` — the same strict convention the existing `fast`
arg uses, so a resume or a hand-built launch that omits the field renders the `ptp`
variant rather than crashing or leaking an out-of-enum value. The directive text SHALL be produced by
a single helper (alongside `effortDirective`/`fastNote`) so the apply and review prompts carry
identical wording.

Both launchers — `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md` (Phase B) — SHALL
resolve `tdd-plugin` through the layered, forgiving configuration reader (`ptp-workspace` contract:
missing/malformed/out-of-enum layer ignored, default `ptp`, never STOP) once before the launch and
pass it as the top-level `tddPlugin` workflow arg beside `stories`/`workspaceRoot`/`fast`. Resolution
happens in the launcher because the workflow sandbox has no config or file access.

`APPLY_SCHEMA`, `REVIEW_SCHEMA`, the workflow's `{ results, halted, total }` return shape, and the halt
and escalation rules SHALL be unchanged. This requirement owns the
**emission mechanism** only; the coexistence policy the directive rests on is owned by
`superpowers-migration`.

#### Scenario: The apply and review prompts carry the directive

- **WHEN** the workflow is launched with `tddPlugin: 'superpowers'`
- **THEN** the story's `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the `superpowers` variant of the skill-set directive

#### Scenario: An omitted or invalid tddPlugin renders the ptp variant

- **WHEN** the workflow is launched with no `tddPlugin` arg, or with a non-string / unrecognized value
- **THEN** the strict-identity parse resolves `ptp`, and the prompts carry the `ptp` variant of the
  directive — the run is not halted and no out-of-enum value reaches the prompt

#### Scenario: Both launchers resolve and pass the value

- **WHEN** `skills/ptp-full-apply/SKILL.md` or `skills/ptp-full/SKILL.md` launches the workflow
- **THEN** it has resolved `tdd-plugin` through the forgiving layered reader (default `ptp`) and passes
  it as the top-level `tddPlugin` arg, so the workflow never resolves config itself

### Requirement: The workflow injects the resolved Codex target into the apply and review prompts

`workflows/ptp-full-apply.js` SHALL read the four optional per-story Codex fields with the
same forgiving discipline it uses for `reviewModel`/`reviewEffort` (a trimmed string, else
absent). It SHALL emit a single Codex dispatch directive — produced by one new helper
alongside `effortDirective`/`fastNote` — into `applyPrompt` **iff** an apply Codex field is
present, and into `reviewPromptLines()` **iff** a review Codex field is present, so the
directive reaches the apply spawn, the first review spawn, **and** the escalated review
re-spawn that reuses `reviewPromptLines()`. The directive SHALL name only the dimensions
that are set, so a set effort with an unset model leaves Codex's own default model in place.

When no Codex field is present the prompts SHALL be byte-identical to today. `APPLY_SCHEMA`,
`REVIEW_SCHEMA`, the `{ results, halted, total }` return shape, the apply and convergence
gates, and the fix-target escalation logic SHALL be unchanged.

#### Scenario: Apply and review prompts carry the Codex directive

- **WHEN** a story carries non-empty `codexApplyModel`/`codexApplyEffort` and
  `codexReviewModel`/`codexReviewEffort`
- **THEN** its `applyPrompt`, its first `reviewPromptLines()` prompt, and any escalated
  re-spawn prompt each carry the Codex dispatch directive naming the resolved target

#### Scenario: Absent Codex fields leave prompts unchanged

- **WHEN** a story carries none of the four Codex fields (a `claude` run, a resume, or a
  hand-built launch)
- **THEN** no Codex directive is emitted and the apply and review prompts are byte-identical
  to before this change

## REMOVED Requirements

### Requirement: An escalated re-spawn contributes one more timing entry under the existing per-call rule

**Reason**: The workflow no longer measures agent windows, so no story record carries `timings`.

**Migration**: None.  With `telemetry.mode` off, the default, no `timings` field was emitted.
