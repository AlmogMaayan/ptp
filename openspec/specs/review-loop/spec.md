# review-loop Specification

## Purpose
TBD - created by archiving change 0010_01_configurable-review-iteration-cap. Update Purpose after archive.

## Requirements

### Requirement: Review-loop supports a brainstorm kind

The `ptp-review-loop` skill SHALL accept `kind = brainstorm` in addition to `code` and
`artifact`, driving the same review→confirm→fix→verify iteration protocol over the corresponding
artifact.

For `kind = brainstorm` the skill SHALL: (1) require `openspec/changes/<change-id>/` to exist as a
caller precondition, while treating the existence of `brainstorm.md` itself as a Phase-1 Critical
finding handled inside the review pass rather than an abort; (2) dispatch the review pass to
`reviewer = superpowers` (the `ptp-review-brainstorm` rubric applied inline over the located
`brainstorm.md`) or `reviewer = codex` (the `codex-review-plan.md` closed-book protocol retargeted to
`brainstorm.md`, piped to `codex exec -s read-only` over stdin, Codex running no commands); (3) fix
confirmed findings by minimal targeted edits to `brainstorm.md` and SHALL NOT regenerate the brainstorm
via `/ptp:brainstorm`; (4) run NO `openspec validate` as verification — verification is N/A because a
brainstorm precedes any proposal or spec delta — and report `verify = N/A (brainstorm precedes any
spec)` in the per-iteration summary; and (5) compute the stable finding key using the artifact-style key
with `artifact_filename = "brainstorm.md"`. Its `DONE` terminal report SHALL recommend
`/ptp:plan <change-id>`.

The `brainstorm` kind SHALL reach the same `DONE` and `ITERATION CAP REACHED` terminal states
as the other kinds. The existing `code` and `artifact` kinds SHALL be unchanged by these additions.

#### Scenario: Brainstorm kind dispatches to the brainstorm reviewers

- **WHEN** the loop runs with `kind = brainstorm` and `reviewer = superpowers`
- **THEN** its review pass applies the existing `ptp-review-brainstorm` rubric inline over the located `brainstorm.md`; and with `reviewer = codex` it runs the `codex-review-plan.md` closed-book protocol retargeted to `brainstorm.md`, piping the self-contained prompt to `codex exec -s read-only` over stdin with Codex running no commands

#### Scenario: Brainstorm kind fixes brainstorm.md without regenerating

- **WHEN** the loop confirms a finding for `kind = brainstorm`
- **THEN** it applies minimal targeted edits to `brainstorm.md` (corrections only — add a missing option, expand a thin tradeoff, document an assumption) and does NOT regenerate the brainstorm via `/ptp:brainstorm`

#### Scenario: Brainstorm kind verification is N/A

- **WHEN** the loop runs the verify step for `kind = brainstorm`
- **THEN** it runs NO `openspec validate` (a brainstorm precedes any proposal or spec delta, so there is nothing to validate) and records `verify = N/A (brainstorm precedes any spec)` in the per-iteration summary

#### Scenario: Brainstorm kind uses an artifact-style stable key on brainstorm.md

- **WHEN** the loop computes a stable finding key for `kind = brainstorm`
- **THEN** it uses the artifact-style key with `artifact_filename = "brainstorm.md"`, the nearest enclosing section heading, and the truncated summary — so findings deduplicate across iterations as section headings renumber

#### Scenario: Missing brainstorm is an unfixable Critical, not an abort precondition

- **WHEN** the loop runs with `kind = brainstorm` and no `brainstorm.md` exists for the change
- **THEN** the missing brainstorm is recorded as a Phase-1 Critical finding inside the review pass (not a caller abort precondition); the loop cannot fix it and terminates at the iteration-cap backstop with the open Critical finding, rather than looping indefinitely

#### Scenario: Brainstorm kind DONE recommends plan

- **WHEN** the loop reaches `DONE` for `kind = brainstorm`
- **THEN** its terminal report recommends `/ptp:plan <change-id>` as the next command

#### Scenario: Existing kinds are unaffected

- **WHEN** the loop runs with `kind = code` or `kind = artifact`
- **THEN** its dispatch, fix-pass, verification (`tests/lint/typecheck` for code; `npx -y openspec validate <change-id> --strict` for artifact), and stable-key behavior are unchanged by the addition of the `brainstorm` kind

### Requirement: Every review pass is dispatched with an acceptance criterion

The loop SHALL carry an **acceptance criterion** into every review pass it dispatches, for every
`kind` and every `reviewer`, the Codex prompt included, alongside whatever rubric the `(kind,
reviewer)` pair dispatches to. The criterion SHALL be: *does the artifact or diff contain a defect
that would produce wrong behaviour, wrong data, or a failed apply?* Style, thoroughness, and
completeness-of-rationale SHALL NOT be findings.

The loop SHALL NOT dispatch an open-ended adversarial instruction, which has no finite stopping point.
The criterion SHALL narrow what counts as a finding and SHALL change no severity label, no
`review.minSeverity` partition, and no stable finding key.

The loop SHALL additionally require that **rejecting** a finding states what was checked — the file
read, the grep run, the requirement cited — and that stated check SHALL be what the terminal report's
rejection reason carries. A bare "not actionable" SHALL NOT be a rejection.

#### Scenario: A style observation is not a finding

- **WHEN** a reviewer reports that a design section's rationale could be more thorough, naming no
  behaviour, data, or apply consequence
- **THEN** it is not a finding under the acceptance criterion and does not enter the loop's finding set

#### Scenario: A rejection names its check

- **WHEN** the loop discards a finding demanding a database `CHECK` constraint
- **THEN** the rejection states the check it ran — a grep confirming zero bare literals outside the
  named constant — and that statement is what the terminal report carries

### Requirement: Fixes prefer removal and pay for additions by deleting

The fix pass SHALL resolve a confirmed finding by **removing or tightening** text rather than adding,
where that resolves it. A review pass that grows the artifact SHALL be treated as suspect,
each addition enlarging the surface the next round reviews.

When a round must add text to fix a defect, the fix pass SHALL delete equivalent duplicated or
pure-rationale text in the same round. Neither rule SHALL license dropping content a defect depends
on: a removal that loses a normative fact SHALL be a new defect rather than a fix.

#### Scenario: A round is net-negative while fixing defects

- **WHEN** a round fixes three confirmed defects and, in the same round, removes a restated test,
  duplicated mapping prose, and an aside no requirement depends on
- **THEN** the round satisfies this requirement, its net word change being negative

### Requirement: The loop measures artifact size each round and halts on a budget breach

For `kind ∈ {artifact, brainstorm}` the loop SHALL, after each fix pass, record the word count of
each artifact that kind owns — the spec deltas as their sum, words as `compact-artifact-contract`
defines them, from `scripts/ptp-check.js` — as one per-iteration entry of in-conversation
state. Round count and finding count SHALL NOT be relied on as size instruments, neither being able to
observe a growing document.

Two conditions SHALL count as a breach:

1. an artifact is over its **keyed** budget; or
2. an artifact is strictly larger than in each of the previous two entries (three consecutive growing
   rounds).

A breach that the size repair does not settle SHALL halt the loop.

The halt SHALL be the distinct terminal state **`ARTIFACT BUDGET EXCEEDED`**, whose recommendation
SHALL be a **split** rather than a longer review. `kind = code` SHALL measure nothing and SHALL never
reach this terminal state.

The marker written at this terminal state SHALL record `terminalState: "cap-reached"`, the marker's
two-value domain being unchanged; the report SHALL name the state, and so SHALL the
terminal outcome returned to an orchestrator, which SHALL carry `terminalState = budget-exceeded`.

#### Scenario: An over-budget artifact halts the loop

- **WHEN** a fix round leaves `design.md` at 842 words against a resolved budget of 800
  and the trim leaves it over 800
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` recommending a split, and does not run a
  further iteration

#### Scenario: Three growing rounds halt the loop

- **WHEN** an artifact's recorded word counts rise across three consecutive rounds while staying under
  its budget
- **AND** `trimmedDocuments` names it
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED`

#### Scenario: A code review never reaches the state

- **WHEN** a `kind = code` loop runs to its cap
- **THEN** it records no artifact sizes and terminates at `ITERATION CAP REACHED`, never at
  `ARTIFACT BUDGET EXCEEDED`

#### Scenario: Growth alone starts the extra review

- **WHEN** passes 1 to 3 leave `design.md` at 500, 520 and 540 words, every artifact is within its budget, and the trim passes its checks
- **THEN** the loop starts the extra review as pass 4, and pass 3 runs no final-pass fix check

#### Scenario: Growth beside an over-budget artifact halts directly

- **WHEN** `design.md` grew for three rounds within its budget, `tasks.md` is over its budget, and `trimmedDocuments` names only `tasks.md`
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED`, trims neither, and runs no extra review

#### Scenario: One call verifies an artifact round and measures it

- **WHEN** step (h) runs for `kind = artifact`
- **THEN** one `scripts/ptp-check.js --change <id>` run gives both the verification result and the sizes

#### Scenario: A brainstorm is measured without validation

- **WHEN** step (h) runs for `kind = brainstorm`
- **THEN** the loop reads the size from a `--sizes-only` run, and only the growth condition can fire for `brainstorm.md`

#### Scenario: A trim is measured in the sizes-only mode

- **WHEN** a size trim of either kind ends
- **THEN** the loop measures again with `--sizes-only`, which validates and lints nothing

#### Scenario: Missing sizes are counted by the loop

- **WHEN** the output has no row, or an `unreadable` row, for an artifact that the kind owns and that exists
- **THEN** the loop counts its words itself and applies the same two conditions

#### Scenario: The summary file is never measured

- **WHEN** the output has a row for `tldr.md`
- **THEN** the loop does not record it, and it can cause no breach

### Requirement: Review-loop writes a per-kind review-convergence marker at its terminal states

The `ptp-review-loop` skill SHALL, at each of its terminal states, write a small durable JSON marker
recording the review's convergence outcome, for the kinds `brainstorm`, `artifact`, and
`code`.  For `kind = prompt` loop and orchestrator SHALL write none.

The marker SHALL be written under
`openspec/changes/<change-id>/stages/`, a subfolder sibling to `specs/`, with one file per review
kind: `kind = brainstorm` → `stages/brainstorm.json`, `kind = artifact` → `stages/plan.json`,
`kind = code` → `stages/code.json`. No `/ptp:status` column is required to
exist for the `code` marker to be written.

At the `DONE` terminal state the marker's `terminalState` SHALL be `"converged"`; at the
`ITERATION CAP REACHED` terminal state it SHALL be `"cap-reached"`. The marker SHALL record: `kind`
(`"brainstorm"`, `"plan"`, or `"code"`), `terminalState` (`"converged"` or `"cap-reached"`),
`reviewers` (the reviewer(s) that actually ran, a subset of `["ptp","codex"]`), `iterations` (the
iteration count of the last phase that ran), `minSeverity` (the effective resolved severity threshold of
the run that produced the marker — one of `"low"`, `"medium"`, `"high"`, `"critical"`, in lowercase
canonical form, never the raw config text), and `timestamp` (an ISO-8601 UTC instant). A `kind = code`
marker SHALL additionally record `gateState` and, when it can be computed, `fingerprint` — both defined
by the code-marker fingerprint requirement below and neither written for any other kind. The
`minSeverity` field SHALL be purely additive: **any** reader that consumes it SHALL read an absent field
as `"low"`, so pre-existing markers remain valid and require no migration. No reader is required to
*start* consuming the field: the `/ptp:status` review columns read only `kind`, `terminalState`,
`reviewers`, `iterations` and `dispatch`, and SHALL work unchanged with or without `minSeverity` —
their optional-field tolerance ignores every other field, and their existing rule that a marker's `kind` must match the row being read means a
`kind: "code"` marker SHALL NOT be rendered by the brainstorm-review or plan-review row. A re-review SHALL, on a
successful write, overwrite the same per-kind file (last-write-wins); if a re-review's write fails the
prior marker SHALL remain intact (the accepted staleness case). The marker
SHALL be written by `scripts/ptp-stage-record.js write`, which guarantees that property.

`reviewers` names the review **phases** that ran, each by the skill set that governs it — not the agent
that filled the role — which is why its members are the same in either `roles.main` direction. The main
phase's identity is the literal `"ptp"`. A reader SHALL accept the legacy literal `"superpowers"` as
naming that same main-phase identity wherever `"ptp"` is specified here, so a marker written before the
Superpowers migration is read exactly as an equivalent `"ptp"` marker; a writer SHALL emit `"ptp"` only
and SHALL NOT rewrite a stored legacy value. The alias is owned by the `superpowers-migration` capability
and is restated here because a reader that missed it would fail silently rather than error.

When the loop runs as a phase of a `-full` orchestrator it SHALL be invoked with a `deferMarker` signal
and SHALL NOT write the marker itself — it SHALL instead return its terminal outcome (`terminalState`,
reviewer, `iterations`, `minSeverity`) to the orchestrator, which performs exactly one combined marker
write after the whole `-full` run resolves (so a `-full` run never leaves a provisional single-reviewer
marker on disk). This SHALL apply to `kind = code` under `/ptp:review-full` exactly as it applies to
`kind = artifact` under `/ptp:review-plan-full`. The `ptp-review` workflow agent SHALL reach the same
end state — no per-phase marker, exactly one combined write at its terminal point — but by construction
rather than by signal: it inlines its two phase loops instead of invoking this skill, so it receives no
`deferMarker` input and none is required of it. The combined
marker's `minSeverity` SHALL be the threshold used by the last phase that ran, the same rule already
applied to `iterations`.
A standalone `-loop` run writes its single-reviewer marker directly. Every writer of the marker — the
standalone `-loop` run, the `-full` orchestrator's single combined write, and `/ptp:review-fix` — SHALL
use that script. The marker SHALL be the loop's only durable on-disk side effect beyond the artifact
edits it already makes; the existing rule that loop control state (`iteration`, `rejected_findings`,
`per_iteration_summary`) is NEVER persisted SHALL remain in force and SHALL NOT be read as forbidding
this terminal marker. The marker placement SHALL NOT break `openspec validate --strict` or
`openspec archive`, and `openspec archive` SHALL carry the `openspec/changes/<change-id>/stages/`
folder and its marker files along with the archived change. A failure to write the
marker SHALL be reported but
SHALL NOT change the terminal state the loop already reached. The existing `artifact` and `brainstorm`
kind behaviors (dispatch, fix pass, verification, stable key, iteration cap) SHALL be unchanged,
the `code` kind's dispatch, fix pass, verification, stable key, and iteration cap SHALL be unchanged
apart from the marker write added here, and convergence semantics SHALL be unchanged except for the
severity-threshold scoping defined by the `review.minSeverity` requirement.

`/ptp:review-fix` does NOT drive this loop — it performs a single confirm→fix→verify pass over a frozen
finding set — but it SHALL stamp the same per-kind marker using the same schema and location, mapped to
its loop-less pass: `kind` from the frozen review (a frozen **code** review SHALL still write NO marker,
because a single frozen-set fix pass is not a convergence proof); `reviewers` = the frozen review's
reviewer(s) (never a synthesized combined set), normalized to the current literals before writing — a
frozen pre-migration review whose reviewer set carries `"superpowers"` SHALL be written out as `"ptp"`,
the writer-emits-`ptp`-only rule binding `/ptp:review-fix` exactly as it binds the loop, while the frozen
input itself SHALL NOT be rewritten; `terminalState` = `"converged"` ONLY when the post-fix
verification is fully clean (including the all-findings-`REJECTED` no-op outcome) and `"cap-reached"` in
every other (non-clean) post-fix outcome — whether CONFIRMED findings remain unfixed OR all findings were
applied but the post-fix verification is still not clean; `iterations` = `1`; `minSeverity` = `"low"`,
because `/ptp:review-fix` fixes every CONFIRMED finding in its frozen set without applying a severity
floor. `/ptp:review-fix` runs no loop and hits no iteration cap.

#### Scenario: DONE writes a converged marker

- **WHEN** the loop reaches the `DONE` terminal state for `kind = brainstorm`
- **THEN** it writes `openspec/changes/<change-id>/stages/brainstorm.json` with `terminalState: "converged"`, `reviewers` set to the reviewer(s) that ran, `iterations` set to the final iteration count, `minSeverity` set to the effective resolved threshold, and an ISO-8601 UTC `timestamp`

#### Scenario: ITERATION CAP REACHED writes a cap-reached marker

- **WHEN** the loop reaches the `ITERATION CAP REACHED` terminal state for `kind = artifact`
- **THEN** it writes `openspec/changes/<change-id>/stages/plan.json` with `terminalState: "cap-reached"` and the same `kind` / `reviewers` / `iterations` / `minSeverity` / `timestamp` fields

#### Scenario: Marker records the effective severity threshold

- **WHEN** a loop run resolves `review.minSeverity` to `high` and terminates for `kind = artifact`
- **THEN** the written `stages/plan.json` carries `"minSeverity": "high"`, so a later reader of the change (including an archived one) can tell that `converged` meant "clean at High and above" rather than "clean at every severity"

#### Scenario: A marker without minSeverity reads as low

- **WHEN** a reader encounters a `stages/<kind>.json` marker written before this change, with no `minSeverity` field
- **THEN** the absent field is read as `"low"` and the marker remains valid — no migration, rewrite, or version bump is required; and `/ptp:status`, which does not key on `minSeverity` at all, renders such a marker exactly as it does today

#### Scenario: Code kind writes a code marker

- **WHEN** the loop reaches either terminal state for `kind = code`
- **THEN** it writes `openspec/changes/<change-id>/stages/code.json` with `kind: "code"`, the terminal state, a `gateState`, the reviewer(s) that ran, the iteration count, the effective `minSeverity`, an ISO-8601 UTC timestamp, and — when it can be computed — a `fingerprint`, written through the stage-record script, and its existing terminal report is otherwise unchanged

#### Scenario: An existing status row ignores a code marker

- **WHEN** `/ptp:status` reads the brainstorm-review or plan-review row for a change whose folder contains `stages/code.json`
- **THEN** the `kind: "code"` marker does not match the row being read and is not rendered by it

#### Scenario: Dual-reviewer combined marker records both reviewers

- **WHEN** a dual-reviewer `-full` run completes with Phase 1 (`ptp`) converged and Phase 2 (`codex`) having run
- **THEN** the per-kind marker's `reviewers` is `["ptp","codex"]`, its `terminalState` reflects the last phase that ran, and `iterations` and `minSeverity` are that last phase's count and threshold; **WHEN** Phase 2 did not run (Phase 1 capped, or Codex skipped by mode) the marker's `reviewers` is `["ptp"]`

#### Scenario: Combined marker is written once by the orchestrator, never under-reporting reviewers

- **WHEN** a dual-reviewer `-full` run drives its phase loops with `deferMarker = true`
- **THEN** no phase writes the marker itself; the orchestrator performs exactly one marker write after the run resolves, recording `reviewers` as the union of phases that ran (`["ptp","codex"]` when Phase 2 ran) and `minSeverity` as the last phase's threshold; because there is never a provisional per-phase marker on disk, a failure of that single write — on a first review — leaves no marker (the consumer falls back) rather than a fabricated single-reviewer marker

#### Scenario: A code -full run defers to one combined write

- **WHEN** `/ptp:review-full` or the `ptp-review` workflow agent runs its two `kind = code` phases
- **THEN** no phase writes the marker — `/ptp:review-full` achieving this by driving each `ptp-review-loop` phase with `deferMarker = true`, and the `ptp-review` workflow agent, which inlines its phase loops rather than invoking the skill, simply by writing only at its own terminal point — and exactly one combined `stages/code.json` write happens at every terminal outcome of the run, recording `gateState` as the run's own overall verdict (`BOTH_PHASES_DONE`, `PHASE1_DONE_CODEX_SKIPPED`, `PHASE1_CAP`, or `PHASE2_CAP`)

#### Scenario: Re-review overwrites the prior marker on a successful write

- **WHEN** a loop terminates for a `kind` whose marker file already exists and the marker write succeeds
- **THEN** the file is overwritten with the latest marker (last-write-wins), so it reflects the most recent terminal state and the most recently resolved threshold

#### Scenario: A failed re-review overwrite leaves the prior marker intact

- **WHEN** a loop (or `-full` orchestrator) terminates for a `kind` whose marker file already exists but the marker write fails (e.g. read-only FS)
- **THEN** the failure is reported and does not change the terminal state the loop reached, and the prior run's marker remains on disk unchanged (the accepted staleness case; there is no freshness/expiry mechanism)

#### Scenario: review-fix stamps a marker for its single pass

- **WHEN** `/ptp:review-fix` finishes fixing the frozen findings of a latest **artifact** review by `codex` and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `stages/plan.json` with `terminalState: "converged"`, `reviewers: ["codex"]`, `iterations: 1`, `minSeverity: "low"`, and a `timestamp`; **WHEN** instead one or more CONFIRMED findings remained unfixed, OR all findings were applied but the post-fix verification is still not clean, it writes `terminalState: "cap-reached"`; **WHEN** the frozen review was a **code** review it writes NO marker

#### Scenario: review-fix all-REJECTED no-op stamps converged

- **WHEN** `/ptp:review-fix` processes a frozen **artifact** review whose findings are ALL `REJECTED` (it fixes nothing) and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `stages/plan.json` with `terminalState: "converged"`, `reviewers` set to the frozen review's reviewer(s), `iterations: 1`, and `minSeverity: "low"` — the artifact is clean as-reviewed, so the no-op is a converged outcome

#### Scenario: Marker placement does not break OpenSpec

- **WHEN** a `stages/<kind>.json` marker exists under a change folder
- **THEN** `npx -y openspec validate <change-id> --strict` still passes and `openspec archive <change-id>` still succeeds AND carries the `stages/` folder and its marker files along with the archived change (it does not drop or reject them), because `stages/` is a sibling of `specs/` and is not an OpenSpec artifact

#### Scenario: A legacy marker is read as its renamed equivalent

- **WHEN** a `stages/code.json` written before the Superpowers migration carries `reviewers: ["superpowers","codex"]`
- **THEN** every reader treats it exactly as `["ptp","codex"]`, no reader rewrites the stored value, and the next marker this loop writes for that change carries `["ptp","codex"]`

### Requirement: Dual-reviewer orchestrators order phases as main-then-reviewer

The dual-reviewer orchestrators SHALL order their two review phases as **Phase 1 = the main
agent's review loop** (always runs) followed by **Phase 2 = the reviewer agent's review loop**
(gated per the `ptp-codex-mode` symmetric gate), where the main and reviewer agents are those
resolved from `roles.main`. This applies to the three `*-full` review orchestrators
(`/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:review-brainstorm-full`), their skills, the shared
loop protocol (`ptp-review-loop`), the `-full`
family orchestrators (`/ptp:full`, `/ptp:full-apply`, `/ptp:brainstorm-full`), and
the `ptp-full-apply` workflow. Phase 2 SHALL start only if Phase 1 converges.

#### Scenario: Default roles run Superpowers-then-Codex, byte-identical

- **WHEN** `roles.main` resolves to `claude`
- **THEN** Phase 1 is the Superpowers (Claude) review loop and Phase 2 is the gated Codex review
  loop, and every terminal state, skip line, and convergence decision is byte-identical to before
  this change

#### Scenario: Reversed roles run Codex-then-Claude

- **WHEN** `roles.main` resolves to `codex`
- **THEN** Phase 1 is the Codex main review loop and Phase 2 is the Claude reviewer loop, which
  always runs (a Claude reviewer is never gated)

### Requirement: Terminal-state and skip labels name the actual reviewer

Terminal-state and skip labels that **identify the reviewing agent** SHALL name the actual reviewer
rather than hardcoding the word "Codex"; reviewer-neutral terminal labels (`BOTH PHASES DONE`,
`PHASE 2 ITERATION CAP REACHED`) name no agent and SHALL remain unchanged. When the reviewer is
Codex, the printed strings (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `Codex phase skipped (mode=…)`,
`BOTH PHASES DONE`, `PHASE 2 ITERATION CAP REACHED`) SHALL remain byte-identical to today. Because a
Claude reviewer always runs, no Claude-specific skip terminal state SHALL be introduced.

#### Scenario: Codex reviewer skip label is unchanged

- **WHEN** the reviewer is Codex and `codex.mode` skips the Codex phase
- **THEN** the orchestrator prints `PHASE 1 DONE — CODEX SKIPPED (mode=…)` and the
  `Codex phase skipped (mode=…)` summary line, exactly as before this change

#### Scenario: Reversed direction runs both phases with no skip state

- **WHEN** the reviewer is Claude
- **THEN** both phases run (the Claude reviewer is never skipped), and no Claude-skip terminal
  state is printed

### Requirement: Convergence gates preserve mode-skip-as-success symmetrically

The machine `terminalState` contract consumed by `workflows/ptp-full-apply.js` SHALL be unchanged:
the enum values (`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) and the gate check keying on
`BOTH_PHASES_DONE` SHALL remain as today. A reviewer phase skipped by its gate (only possible for a
Codex reviewer) SHALL still yield the `BOTH_PHASES_DONE` gate-success value, so the `/ptp:full`
plan-convergence gate and `ptp-full-apply`'s review-convergence gate treat a mode-skipped review as
converged, regardless of which agent is the reviewer.

#### Scenario: Machine gate value is stable

- **WHEN** any `*-full` review terminates successfully — whether both phases ran or the Codex
  reviewer phase was mode-skipped
- **THEN** the workflow receives `terminalState = BOTH_PHASES_DONE` and the convergence gate
  passes, with no change to the enum values from before this change

### Requirement: Review-loop convergence threshold resolved from review.minSeverity

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve a minimum severity
threshold (`MIN_SEVERITY`) from layered ptp config under the key `review.minSeverity`, with the JSON
shape `{ "review": { "minSeverity": "<enum>" } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence already used to resolve `review.maxIterations`. The valid domain SHALL be the four values `low`, `medium`,
`high`, and `critical`, matched case-insensitively on read and canonicalized to lowercase. The default
value SHALL be `low`. Each layer SHALL be evaluated independently: a layer whose file is missing, is
unparseable JSON, lacks the key, or carries an invalid value (a non-string such as `2`, `true`, or an
object; or an out-of-domain string such as `"none"`, `"all"`, or `""`) SHALL be ignored, leaving the
value established by the prior valid layer in force. The resolved threshold SHALL fall back to the
default `low` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT stop
the command over a configuration typo. The threshold SHALL be resolved once at the start of a loop run
and held fixed for the duration of that run.

Severity SHALL be ordered `Low < Medium < High < Critical`. A finding SHALL be **in scope** when its
severity ranks at or above the resolved `MIN_SEVERITY`, and **below threshold** otherwise; a
`MIN_SEVERITY` of `low` therefore admits every finding, preserving the loop's pre-existing behavior
exactly. A finding whose severity is absent or is not one of the four recognized labels SHALL be
treated as **in scope** (fail-safe), so an unlabeled finding is never silently excluded.

The loop's existing per-iteration filter step SHALL apply the severity partition **after** the
existing manual-check / tests-required drop, so that a filtered suggestion is not additionally
reported as below threshold. Below-threshold findings SHALL NOT be confirmed, SHALL NOT be edited by
the fix pass, SHALL NOT be appended to `rejected_findings`, and SHALL NOT count toward the loop's
convergence check — which SHALL be stated in terms of zero CONFIRMED **in-scope** findings. The
existing lettering of the per-iteration steps SHALL be preserved so that in-skill cross-references to
a step by letter continue to name the same step.

Below-threshold findings SHALL NEVER be silently dropped. The loop SHALL surface them on three
surfaces: (1) a loop-start line naming the effective `MIN_SEVERITY`, rendered on every run including
runs at the default `low`; (2) a below-threshold **count** in each `per_iteration_summary` entry and
in the terminal per-iteration table; and (3) a `Below threshold — not blocking convergence` section in
BOTH terminal reports, sourced from the last completed review pass, listing each such finding with its
severity label and an explicit `unconfirmed` marker, rendering the literal word `None` when the bucket
is empty, and placed before the `DONE` next-command recommendation so convergence is not misread as
"the reviewer found nothing".

The iteration cap, the rejection carry-over mechanism, the stable-key schema, the manual-check /
tests-required filter, the per-kind dispatch, the fix-pass rules, and the verification step SHALL
otherwise be unchanged.

#### Scenario: Default threshold is low and preserves existing behavior

- **WHEN** no configuration layer exists, or no layer defines
  `review.minSeverity`
- **THEN** the resolved threshold is `low`, every finding is in scope, the below-threshold bucket is
  empty, the terminal `Below threshold` section renders `None`, and the loop's convergence behavior is
  indistinguishable from its behavior before this change

#### Scenario: Threshold excludes lower-severity findings from convergence

- **WHEN** the resolved `review.minSeverity` is `high` and a review pass returns one High finding, one
  Medium finding, and one Low finding
- **THEN** only the High finding is confirmed, fixed, and counted toward convergence, and the Medium
  and Low findings are reported as below threshold without being confirmed or edited

#### Scenario: Below-threshold-only review converges immediately without fixing anything

- **WHEN** the resolved `review.minSeverity` is `critical` and the first review pass returns only High
  and Medium findings
- **THEN** the loop reaches `DONE` on iteration 1 having applied no fixes, and its terminal report
  lists every High and Medium finding under `Below threshold — not blocking convergence` — each marked
  `unconfirmed` — before the next-command recommendation

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.minSeverity` to `medium` and the project config sets it to
  `critical`
- **THEN** the resolved threshold is `critical`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.minSeverity` to `high` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"none"`, `2`, `true`, or `""`)
- **THEN** the invalid project layer is ignored, the resolved threshold is `high`, and the command
  proceeds without stopping, mirroring the forgiving-reader posture used for `review.maxIterations`

#### Scenario: Value is matched case-insensitively

- **WHEN** a config layer sets `review.minSeverity` to `"High"` or `"HIGH"`
- **THEN** the resolved threshold is `high` and the lowercase canonical form is what the loop reports
  and records

#### Scenario: Unlabeled severity is treated as in scope

- **WHEN** the resolved `review.minSeverity` is `critical` and a review pass returns a finding with no
  severity label or with an unrecognized label such as `Blocker`
- **THEN** that finding is treated as in scope — confirmed, fixed if CONFIRMED, and counted toward
  convergence — rather than being classified below threshold

#### Scenario: Below-threshold findings do not enter the rejection set

- **WHEN** a finding is classified below threshold
- **THEN** it is not appended to `rejected_findings`, is not assigned a stable key for carry-over
  deduplication, and is re-derived from each subsequent iteration's fresh review pass

#### Scenario: Threshold is resolved once per run

- **WHEN** a loop run is in progress and a config file's `review.minSeverity` is edited mid-run
- **THEN** the run continues using the threshold resolved at its start, with no mid-loop re-read

#### Scenario: Loop-command prose describes a configurable threshold

- **WHEN** a reader consults `/ptp:review-loop`, `/ptp:codex-review-loop`, `/ptp:review-plan-loop`,
  `/ptp:codex-review-plan-loop`, the `ptp-review-loop` skill
  description, `skills/ptp/SKILL.md`, or `README.md`
- **THEN** none of them describes the loop as resolving findings "at all severities"; each instead
  names the configured `review.minSeverity` floor and its `low` default (= every severity)

#### Scenario: Orchestrator prose defers the threshold rule to the loop

- **WHEN** a reader consults a `-full` review orchestrator — `commands/review-full.md`,
  `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`, or
  `skills/ptp-review-brainstorm-full/SKILL.md`
- **THEN** each describes a phase as converging on findings **at or above** the configured threshold,
  with below-threshold findings reported, and does NOT restate the partition rule, the domain, or the
  default — those live in `ptp-review-loop`, which the orchestrators delegate to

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
SHALL NOT invoke `ptp-run-at-model`, SHALL NOT spawn a Claude Agent, and SHALL NOT launch a Workflow — a
second Agent-nesting level throws. How the fix is performed under `inline` is **role-aware**, resolved from
`roles.main` per `ptp-agent-roles`:

- Under `roles.main = claude` (the default) step (g2) SHALL perform the fix **in the running Claude
  session**, restating `fixTarget`'s **effort directive verbatim** — the directive `ptp-run-at-model`'s
  effort-directive table maps that effort token to — at the head of the fix pass, so the effort half of the
  target is honored by the same prompt-directive mechanism `ptp-run-at-model` uses in the `claude`
  direction. This SHALL be **byte-identical** to the behavior before this change.
- Under `roles.main = codex` the Claude reviewer holding the loop context SHALL edit **nothing** — neither
  code nor artifacts — and the fix SHALL be performed by the **Codex main** via the write-capable
  `codex exec` (`-s workspace-write`) shell-out that `ptp-run-at-model` owns for its `main = codex`
  direction. That shell-out is a **Bash shell-out, not a Claude Agent-tool nesting level**, so it never
  throws and consumes no nesting budget, preserving `inline`'s non-throwing guarantee in this direction too.
  Its model and reasoning effort come **solely** from `codex.model` / `codex.reasoningEffort` (resolved by
  `ptp-codex-mode`), reusing that existing mechanism and adding no new config key; the read-only Codex
  **reviewer** rule `ptp-codex-mode` owns SHALL remain untouched. There `fixTarget` SHALL be **advisory** —
  evaluated and reported as usual, optionally a soft prompt hint, and recorded as **not fully honored** by
  the reporting requirement below, exactly as the `dispatched` + `roles.main = codex` case above.
  `kind = prompt` instead uses the read-only call of *A prompt fix edits only the passed text*.

The default SHALL be `inline` because it is the mode that cannot throw: a caller that omits the input gets
the fail-safe direction rather than a runtime failure at the moment the loop has confirmed findings to fix.

Under `inline` at `roles.main = claude` the **model** half of `fixTarget` SHALL NOT be honored when it
differs from the running model — a running agent cannot change its model — and under `inline` at
`roles.main = codex` `fixTarget` is advisory because the shell-out takes `codex.model` /
`codex.reasoningEffort`; in **both** cases the outcome SHALL be surfaced per the fix-target reporting
requirement rather than silently absorbed — that requirement, not this paragraph, decides fully-honored
versus not, recording a matching-model `inline` fix at `roles.main = claude` as fully honored and every
other `inline` fix — a model-diverging `claude` fix, or any `codex` fix, which stays advisory even when
the models happen to match — as not.

A dispatched fix run, and a `roles.main = codex` inline fix performed by the Codex main, SHALL each be bound
by every prohibition an in-session inline fix pass is bound by, and those prohibitions SHALL be carried
explicitly in the fixing run's prompt: it SHALL NOT invoke `/ptp:apply`, SHALL NOT regenerate artifacts via
`/ptp:plan` or `/ptp:brainstorm`, SHALL NOT archive, and SHALL NOT commit. Re-targeting or
re-routing changes which party performs the edit, never what an edit is permitted to be.

Verification — step (h) — SHALL remain in the loop's own context and SHALL run after step (g) returns in
every mode and direction. The dispatched run, and the Codex-main inline fix, perform edits and report; they
SHALL NOT decide convergence, evaluate the step (f) exit check, reach a terminal state, or write the
review-convergence marker.

#### Scenario: An outer-session caller dispatches the fix at the evaluated target

- **WHEN** a caller that runs its freeze-then-fix pass in the outer session passes `fixDispatch = dispatched`
  and step (g1) evaluates `fixTarget = sonnet.medium`
- **THEN** step (g2) invokes `ptp-run-at-model` once at `sonnet.medium` over the frozen CONFIRMED in-scope
  finding set, and that run's terminal result is relayed into the iteration record — a refusal never
  reported as success

#### Scenario: A loop already inside a main run fixes inline and never spawns

- **WHEN** the loop is driven by a caller whose whole orchestration already runs inside one
  `ptp-run-at-model` main run, so `fixDispatch = inline`, at `roles.main = claude`
- **THEN** step (g2) performs the fix in the running Claude session, restates `fixTarget`'s effort directive
  verbatim at the head of the fix pass, and invokes no `ptp-run-at-model`, spawns no Agent, and launches no
  Workflow — so no second nesting level is ever reached

#### Scenario: An inline fix under roles.main=codex is performed by the Codex main, not the Claude reviewer

- **WHEN** the loop reaches step (g) under `fixDispatch = inline` while `roles.main = codex`, with CONFIRMED
  in-scope findings to fix, for any kind but `prompt`
- **THEN** the Claude reviewer edits nothing, and the fix is performed by the Codex main via the
  write-capable `codex exec` (`-s workspace-write`) shell-out `ptp-run-at-model` owns for its `main = codex`
  direction — a Bash shell-out that consumes no Agent-nesting level and never throws — taking its model and
  effort from `codex.model` / `codex.reasoningEffort`, with `fixTarget` advisory and recorded not fully
  honored

#### Scenario: An absent fixDispatch defaults to inline

- **WHEN** a caller invokes the loop without supplying `fixDispatch`
- **THEN** the loop resolves `fixDispatch = inline` and performs no Agent spawn in either direction, so a
  caller that omits the input gets the mode that cannot throw rather than a runtime failure

#### Scenario: A dispatched or codex-main fix run inherits every prohibition

- **WHEN** step (g2) dispatches a fix run for `kind = artifact`, or performs a `roles.main = codex` inline
  fix via the Codex main
- **THEN** the fixing run's prompt carries the prohibitions explicitly — never regenerate the artifacts
  via `/ptp:plan`, never invoke `/ptp:apply`, never archive, never commit — so the fixing party is bound by
  the same rules an in-session inline fix pass is bound by

#### Scenario: Verification and convergence stay with the loop

- **WHEN** a dispatched fix run, or a `roles.main = codex` Codex-main inline fix, returns
- **THEN** the loop itself runs step (h) verification, evaluates the step (f) exit check on the next
  iteration, owns the terminal states, and writes the review-convergence marker — the fixing run does
  none of these

### Requirement: Fix re-targeting covers every review-loop kind

The fix-target contract SHALL apply to every loop kind, above step (g)'s per-kind branch, not replacing it. What varies per kind is
only the artifact surface the step (g1) evaluation reads alongside the frozen finding set, and the fix
surface step (g2) edits:

- `code` — evaluation reads the change artifacts plus the cited source locations; the fix edits source files;
  it SHALL NOT invoke `/ptp:apply`.
- `artifact` — evaluation reads `proposal.md`, `design.md`, `tasks.md`, and `specs/**`; the fix makes minimal
  targeted edits to the affected artifacts; it SHALL NOT regenerate them via `/ptp:plan`.
- `brainstorm` — evaluation reads `brainstorm.md`; the fix makes minimal targeted edits to `brainstorm.md`;
  it SHALL NOT regenerate it via `/ptp:brainstorm`.
- `prompt` — evaluation reads the passed text; the fix edits that text only.

Each kind's existing corrections-only posture and its never-regenerate rule SHALL be preserved verbatim in
meaning under both `fixDispatch` modes. A finding the loop cannot fix — such as the missing-`brainstorm.md`
Critical — SHALL remain unfixed with the iteration cap as the backstop, and SHALL NOT cause a
fix dispatch to be attempted over an absent file.

#### Scenario: Every kind's fix pass gets its own evaluated target

- **WHEN** the loop reaches step (g) for `kind = code`, `artifact`, `brainstorm`, or `prompt`
- **THEN** step (g1) evaluates a `fixTarget` for that pass, reading the artifact surface named for that kind
  alongside the frozen finding set, and step (g2) carries out that kind's existing corrections-only fix at
  that target

#### Scenario: Never-regenerate rules survive re-targeting in every kind

- **WHEN** a fix pass for `kind = brainstorm` runs at a re-evaluated `fixTarget`, in either
  dispatch mode
- **THEN** the fix is still minimal targeted edits to `brainstorm.md`, and the artifact is
  still never regenerated via `/ptp:brainstorm`

#### Scenario: An unfixable finding triggers no dispatch over an absent file

- **WHEN** the only CONFIRMED in-scope finding is the missing-`brainstorm.md` Critical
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

The thirteen review command call sites SHALL adopt the fix-target contract according to whether they fix, and
SHALL **reference** `ptp-review-loop`'s fix-target and fix-dispatch sections rather than restating the
contract — the identical delegation posture these commands already take toward `review.minSeverity`. The set
SHALL be defined by behavior — every command that drives `ptp-review-loop` or runs an equivalent
freeze-then-fix pass, plus every review command whose contract is that review never fixes — and SHALL NOT be
narrowed to the `review-*` filename prefix, since the `codex-*` reviewers are the same machinery under a
different reviewer.

The seven **fixing loop callers** — `/ptp:review-loop`, `/ptp:review-full`, `/ptp:review-plan-loop`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full`, `/ptp:codex-review-loop`, and
`/ptp:codex-review-plan-loop` — SHALL each pass
`fixDispatch = inline`, because each already runs its whole orchestration inside one `ptp-run-at-model` main
run and therefore has no unspent Agent-nesting level. For the `-full` orchestrators this SHALL apply to both
phases. Each SHALL state the adoption in a single referencing sentence and SHALL NOT restate the evaluation
rule, the dispatch-mode table, the fallback, or the reporting obligation.

Each of the seven SHALL also pass `runningTarget` — the target its own `ptp-run-at-model` main run is
**actually** executing at, which is direction-dependent and SHALL NOT be hardcoded:

- At `roles.main = claude` (the default) the main run is a subagent spawned at the caller-supplied target, so
  `runningTarget` is that target — the literal `opus.high` for all seven today, or the resolved value should a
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

- **WHEN** any of the seven fixing loop callers runs while `roles.main = codex`, so its main run is a
  `codex exec` shell-out taking `codex.model` / `codex.reasoningEffort`
- **THEN** it passes `runningTarget` derived from those two keys — or `unknown` when `codex.model` is unset —
  and never the literal `opus.high`, so no divergence line is suppressed on the strength of a model that is
  not actually running

A `codex-*-loop` caller's Codex reviewer SHALL NOT change this classification: the `codex exec` shell-out
belongs to its **review** pass and consumes no Agent-nesting level, while its step (g) fix pass is ordinary
inline editing performed by the wrapping agent. Each of the two SHALL declare `fixDispatch = inline`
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

- **WHEN** `/ptp:codex-review-loop` or `/ptp:codex-review-plan-loop` invokes
  `ptp-review-loop` from inside its single `opus.high` main run
- **THEN** it passes `fixDispatch = inline` exactly as its Superpowers twin does, its `codex exec` review
  shell-out is not treated as an unspent Agent-nesting level, and its step (g) fix pass spawns nothing

#### Scenario: Both phases of a -full orchestrator are inline

- **WHEN** `/ptp:review-full`, `/ptp:review-plan-full`, or `/ptp:review-brainstorm-full` runs its two phases inside its single main run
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

### Requirement: The code review-convergence marker carries a content fingerprint

A `kind = code` marker SHALL carry a `gateState` naming the terminal vocabulary of the run that produced
it — `"BOTH_PHASES_DONE"`, `"PHASE1_DONE_CODEX_SKIPPED"`, `"PHASE1_CAP"`, or `"PHASE2_CAP"` for a
two-phase `-full` run, and `"LOOP_DONE"` or `"LOOP_CAP"` for a standalone single-reviewer `kind = code`
loop run — so a mode-skipped run is never flattened into a plain both-phases run by a later reader.
`terminalState` SHALL keep its two-value `"converged"` / `"cap-reached"` domain; the mode-skip green
state SHALL be recorded as `"converged"`.

The `gateState` SHALL be sourced from the run's **own terminal outcome**, not solely from the verdict
list a `-full` command renders past its Phase-1 gate: a Phase-1 cap STOPs before that summary, and it
SHALL still write a marker with `terminalState: "cap-reached"` and `gateState: "PHASE1_CAP"`. Conversely,
the `ptp-review` workflow agent's `"FIX_TARGET_ESCALATION"` return SHALL NOT be mapped to any
`gateState` and SHALL write **no** marker, that value being a dispatch signal returned before any edit
for the triggering finding set rather than a terminal outcome; the re-spawned escalated run performs the
write when it terminates.

A `kind = code` marker SHALL additionally carry a `fingerprint` object describing **the content the
review evaluated**, with fields `version` (the integer `2` for the algorithm defined here), `algorithm`
(the string `"sha256"`), `value` (the composite hex digest), `footprint` (the path set the digests were
taken over, recorded verbatim so a later reader recomputes over exactly the writer's paths), and
`inputs` (the individual component digests and scalars, recorded so that a mismatch can be attributed to
a component rather than reported as an opaque boolean).

The fingerprint SHALL claim only that **the content this review evaluated has not moved**, and SHALL
NOT be defined so as to claim that the working tree as a whole is unchanged. Content outside the
reviewed change's own footprint is content this review did not evaluate, and is covered by the review
gate of whatever change owns it; a marker authorizes skipping a review only for its own change.

**The footprint.** The `footprint` object SHALL carry three bytewise-sorted, duplicate-free lists of
repository-root-relative, forward-slash-separated paths, captured at marker-write time:

- `codeTracked` — every path returned by `git diff --no-renames --name-only -z <merge base>`, the
  **one-revision form**;
- `codeUntracked` — every path returned by `git ls-files --others --exclude-standard -z --full-name`;
- `contract` — the change folder's **review contract set** (`tasks.md`, `proposal.md`, `design.md`, and
  every `specs/**/spec.md`, relative to `openspec/changes/<change-id>/`), recorded for attribution.

The footprint SHALL be captured at the same ordering point as the fingerprint itself — after the run's
final fix edit and final verification, immediately before the marker write — so that every file the
review evaluated, including files the review's own fixes touched, falls inside it. The marker-directory
exclusion SHALL be applied **at capture**, so that no path under any `openspec/changes/*/stages/`
directory ever enters a recorded list, and a reader SHALL apply no further exclusion of its own. A
footprint whose lists are empty because the change touched no tracked and no untracked file SHALL be a
valid footprint, distinct from an uncomputable fingerprint.

The `value` SHALL be the `sha256` of the LF-joined sequence of the literal domain tag
`ptp-code-fingerprint/2`, the base branch name, the merge base, the footprint digest, the tracked
digest, the untracked digest, and the contract digest, where:

- the **base branch** is the base branch `ptp-branch-guard` recognizes (`master`, else `main`);
- the **merge base** is `git merge-base HEAD <base branch>`;
- the **footprint digest** is the `sha256` over the LF-joined lines `T\0<path>` for each `codeTracked`
  path, then `U\0<path>` for each `codeUntracked` path, then `C\0<relpath>` for each `contract` path,
  each list in bytewise-sorted order and the three groups in that fixed order;
- the **tracked digest** is the `sha256` of the bytes of
  `git diff --no-renames --no-ext-diff --no-textconv --no-color <merge base> -- :(literal)<path> …`
  taken over **exactly** the recorded
  `codeTracked` paths in bytewise-sorted order, and is the `sha256` of the empty byte string when that
  list is empty, the command not being run at all;
- the **untracked digest** is the `sha256` over the LF-joined `<path>\0<sha256 of bytes>` lines — or
  `<path>\0<absent>` where the path does not exist at hash time — for **exactly** the recorded
  `codeUntracked` paths in bytewise-sorted order; `git ls-files --others --exclude-standard` SHALL NOT
  be re-run when the fingerprint is recomputed;
- the **contract digest** is the `sha256` over the LF-joined, bytewise-path-sorted
  `<relpath>\0<sha256 of bytes>` lines for the change folder's review contract set **enumerated by rule
  at the moment of computation**, not from the recorded `contract` list, where a member that does not
  exist contributes `<relpath>\0<absent>`.

The one-revision `git diff` rule SHALL apply to both the `--name-only` capture and the scoped diff:
written with neither `..` nor `...`, it diffs the merge base against the **working tree** including
staged and unstaged changes, because ptp never commits during apply or review and the reviewed work is
therefore uncommitted; the two-dot and three-dot forms are commit-to-commit and SHALL NOT be used, both
omitting the working tree entirely.

`--no-renames` SHALL be mandatory on the scoped tracked diff, because rename detection under a pathspec
can pair a footprint path against a counterpart outside that pathspec, which would make the digest a
function of content the footprint deliberately excludes and could differ between writer and reader.
Each recorded path SHALL be passed with `:(literal)` pathspec magic, so that a path containing glob or
pathspec-magic characters selects itself and nothing else.

`--no-renames` SHALL likewise be mandatory on the **`--name-only` capture**, for an independent reason:
under the default rename detection `git diff --name-only` reports a rename as its destination path
alone, so the source path — a deletion the review evaluated — would never enter `codeTracked` and no
digest would cover it, letting that file be restored after the marker was written without denying the
skip. With `--no-renames` a rename renders as an unpaired deletion and an unpaired addition, so both
paths enter `codeTracked`.

The scoped tracked diff SHALL additionally be taken with `--no-ext-diff`, `--no-textconv`, and
`--no-color`, so that its hashed bytes never depend on an external diff driver, a `textconv` filter
(either of which can render differing content identically, and either of which can be introduced via
`.gitattributes` between write and read), or a terminal's color settings. Writer and reader SHALL use
the byte-identical invocation.

Every capture, digest, and read-time recomputation command SHALL be executed with the **repository root**
as its working directory, and `git ls-files` SHALL be passed `--full-name`, because that command is
otherwise implicitly scoped to — and renders paths relative to — the current directory, which would
silently omit untracked paths outside a subdirectory and record the remainder under wrong path strings.

Both capture commands SHALL be NUL-delimited (`-z`), so that no recorded path is C-quoted. In their
default output git C-quotes any path carrying a non-ASCII or shell-special byte, and a quoted string
recorded as a path matches nothing when passed back as a `:(literal)` pathspec — which would drop that
file from the footprint silently and identically for writer and reader, authorizing every later edit to
it. That is silent under-scoping and SHALL NOT be reachable through an ordinary filename.

Paths SHALL be hashed as their raw bytes and sorted bytewise over those same bytes, so that ordering is
locale-independent. A captured path containing an LF byte, which the LF-joined serializations above
cannot represent unambiguously, or a captured path that is not valid UTF-8, which has no faithful
JSON-string representation and so could not round-trip identically between writer and reader, SHALL make
the fingerprint **uncomputable** and be handled by the omit-the-field rule below, never serialized
ambiguously.

The footprint digest SHALL be a fingerprint input rather than merely recorded metadata, so that a
footprint mismatch is attributable as its own component and so that the composite value commits to the
exact path set the other digests were taken over: an altered `footprint` moves the value and the marker
fails recomputation rather than authorizing a skip over a narrower set than the writer hashed.

The contract digest SHALL be computed by hashing those files directly rather than through git, because
`openspec/` may be gitignored (it is in this repository), which would otherwise make the marker blind to
a `tasks.md` edit. `HEAD` SHALL NOT be a fingerprint input, so a content-preserving commit does not
invalidate a valid marker. A marker SHALL never be an input to its own digest. `TLDR.md`,
`brainstorm.md`, and `effort.md` SHALL be excluded from the contract set, none of them being loaded by a
code review.

The fingerprint SHALL be computed **after the run's final fix edit and final verification**, immediately
before the marker write, so it describes the state the reviewer signed off. If any input cannot be
computed — no git, no merge base, a command error, an unreadable file, or a captured path carrying an
LF byte or invalid UTF-8 — the marker SHALL still be
written with the `fingerprint` field **omitted entirely** and the omission noted; there SHALL be no
partial fingerprint and no fabricated one, and an empty footprint SHALL NOT be substituted for an
uncomputable one.

#### Scenario: A converged code review records a footprint-scoped recomputable fingerprint

- **WHEN** a `/ptp:review-full` run over a change converges and writes `stages/code.json`
- **THEN** the marker carries `fingerprint.version: 2`, `fingerprint.algorithm: "sha256"`, a `value`, a `footprint` object carrying `codeTracked`, `codeUntracked` and `contract`, and an `inputs` object carrying `baseBranch`, `mergeBase`, `footprintDigest`, `trackedDigest`, `untrackedDigest` and `contractDigest`, and recomputing the value while nothing has changed yields the identical `value`

#### Scenario: An edit outside the footprint leaves the marker valid

- **WHEN** a file that is in neither `footprint.codeTracked` nor `footprint.codeUntracked` is edited, or a brand-new file is created, after the marker was written
- **THEN** the recomputed value equals the recorded one, because every digest is taken over exactly the recorded footprint and the contract set, and the marker remains eligible

#### Scenario: An edit inside the footprint invalidates the marker

- **WHEN** any file listed in `footprint.codeTracked` or `footprint.codeUntracked` is edited after the marker was written
- **THEN** the recomputed tracked digest or untracked digest — and therefore the composite value — differs from the recorded one

#### Scenario: A deletion or rename inside the footprint invalidates the marker

- **WHEN** a path listed in `footprint.codeTracked` is deleted or renamed away, or a path listed in `footprint.codeUntracked` no longer exists
- **THEN** the scoped diff renders the tracked path as a deletion, or the untracked path hashes as `<absent>`, so the composite value differs from the recorded one and the marker is invalid; the rename's new path is outside the footprint and is hashed by nothing

#### Scenario: A tasks.md edit changes the fingerprint even though openspec is gitignored

- **WHEN** a `- [ ]` line in the change folder's `tasks.md` is flipped to `- [x]` after the marker was written, in a repository where `/openspec/` is gitignored
- **THEN** the recomputed contract digest — and therefore the composite value — differs from the recorded one, even though `git diff`, `git status`, and `git ls-files --others --exclude-standard` all report no change

#### Scenario: A spec delta added after the write is caught by re-enumeration

- **WHEN** a new `specs/<capability>/spec.md` is added to the change folder after the marker was written
- **THEN** the contract digest, enumerated by rule rather than from the recorded `contract` list, includes the new file and the composite value differs from the recorded one

#### Scenario: A moved merge base invalidates the marker

- **WHEN** the branch is rebased or the base branch advances so that `git merge-base HEAD <base branch>` resolves to a different commit
- **THEN** the recomputed merge-base input differs and the composite value no longer matches the recorded one

#### Scenario: A content-preserving commit does not invalidate the marker

- **WHEN** the working tree is committed with no byte changed and the merge base is unchanged
- **THEN** the recomputed value equals the recorded one, because `HEAD` is not a fingerprint input

#### Scenario: An empty footprint is valid and an uncomputable one omits the field

- **WHEN** the change's merge-base diff names no path and no untracked path exists, every capture command having succeeded
- **THEN** the footprint's code lists are empty, the digests are computed over that empty input, and the marker carries a normal fingerprint — whereas if any capture or digest command had failed, the marker would instead have been written with no `fingerprint` field at all and the omission noted, and the terminal state the review reached would be unchanged either way

#### Scenario: A renamed file's source path is still covered by the footprint

- **WHEN** a file the review evaluated was renamed before the marker was written, and the old path is later restored in the working tree
- **THEN** the `--no-renames` capture had recorded both the old and the new path in `codeTracked`, the scoped diff over the old path differs from what was recorded, and the marker is invalid

#### Scenario: A path git would C-quote is still recorded and still denies

- **WHEN** the change touches a file whose path carries a non-ASCII or shell-special byte, so that git's default output would render it C-quoted, and that file is edited after the marker was written
- **THEN** the NUL-delimited capture recorded the raw path, the `:(literal)` pathspec selects that very file, the recomputed digest differs from the recorded one, and the marker is invalid — the path having never been silently dropped from the footprint

#### Scenario: The mode-skip green state is recorded distinguishably

- **WHEN** a `/ptp:review-full` run converges Phase 1 and skips a Codex Phase 2 per `codex.mode`
- **THEN** the marker records `terminalState: "converged"` and `gateState: "PHASE1_DONE_CODEX_SKIPPED"` with `reviewers: ["superpowers"]`, so a later report can name the skip instead of flattening it into a both-phases run

#### Scenario: A Phase-1 cap still writes a cap-reached marker

- **WHEN** a `kind = code` `-full` run's Phase 1 reaches its iteration cap and STOPs at the Phase-1 gate, before the combined-summary verdict list is reached
- **THEN** the single combined write still happens, recording `terminalState: "cap-reached"`, `gateState: "PHASE1_CAP"`, and `reviewers: ["superpowers"]` — and that marker authorizes no skip, condition 2 of the skip predicate rejecting it

#### Scenario: A fix-target escalation writes no marker

- **WHEN** the `ptp-review` workflow agent returns `terminalState: "FIX_TARGET_ESCALATION"`, a dispatch signal emitted before any edit for the triggering finding set
- **THEN** no `stages/code.json` is written and no `gateState` is assigned, the phases not having resolved; the workflow's single re-spawned escalated run performs the write when it reaches a terminal state

### Requirement: A code marker authorizes skipping a review only under six conjunctive conditions

An otherwise-mandatory `/ptp:review-full` SHALL be skipped only on a code marker satisfying every condition below.

A caller MAY skip an otherwise-mandatory `/ptp:review-full` for a change **only** when all six of the
following hold, evaluated at the moment the review would have been invoked:

1. `openspec/changes/<change-id>/stages/code.json` exists, is readable, parses as JSON, and its `kind`
   is exactly `"code"`.
2. Its `terminalState` is `"converged"` (a `"cap-reached"` marker SHALL never authorize a skip). The
   `gateState` SHALL be reported and SHALL NOT decide *this* condition; a `"PHASE1_DONE_CODEX_SKIPPED"`
   marker satisfies condition 2, that state already being a green, gate-success terminal state under
   `ptp-codex-mode`. Reviewer sufficiency is decided solely by condition 6.
3. It carries a **well-formed** `fingerprint` whose `version` and `algorithm` the reader recognizes.
   Well-formed means the whole object is present: `version`, `algorithm`, `value`, a `footprint` object
   carrying all three lists by name (`codeTracked`, `codeUntracked`, `contract` — any of which may be
   empty), and an `inputs` object carrying all six component entries by name (`baseBranch` and
   `mergeBase`, which are a branch name and a commit id rather than digests, plus `footprintDigest`,
   `trackedDigest`, `untrackedDigest`, and `contractDigest`). A fingerprint that is merely *partial* is
   **malformed** and therefore ineligible. A `version` the reader does not recognize — including
   `version: 1`, the superseded repo-wide algorithm, which SHALL NOT be recognized by a reader
   implementing the algorithm above — makes the marker ineligible, with the fail-closed consequence that
   the review runs exactly as it would without any marker.
4. The fingerprint **recomputed at check time** equals the recorded `value`. The recomputation SHALL use
   the marker's recorded `footprint` as its path set — never a path set re-derived at check time — and
   SHALL enumerate the contract set by rule.
5. `rank(marker.minSeverity, absent read as "low") <= rank(the currently resolved review.minSeverity)` —
   a run that converged at a stricter floor proves the looser requirement, and the converse does not
   hold.
6. The marker's `reviewers` set is **sufficient for the reviewer set a `/ptp:review-full` invoked at
   this moment would run**, per `ptp-codex-mode`'s decision contract resolved at check time. The
   reader SHALL perform that resolution — the `codex.mode` value *and*, under `auto`, the `codex`
   CLI-presence test that contract already specifies — at the moment it evaluates the marker, and
   SHALL NOT read a mode captured in the marker or otherwise cached from the marker's write time.
   Neither `codex.mode` nor the presence of the `codex` CLI is stable between the review that wrote
   the marker and this evaluation, and it is the *current* requirement the skip must satisfy.
   Sufficiency is defined as:

   - When the decision contract would run **both** phases — `codex.mode = required`, and
     `codex.mode = auto` with the `codex` CLI **present** — `reviewers` SHALL contain **both**
     `"ptp"` and `"codex"`, the two agents a completed two-phase run always comprises in
     either `roles.main` direction. **Every** single-reviewer marker SHALL therefore be ineligible:
     neither the `["ptp"]` marker a standalone `/ptp:review-loop` writes, nor the `["codex"]`
     marker a standalone `/ptp:codex-review-loop` writes (both `gateState` `"LOOP_DONE"`), nor a
     `PHASE1_DONE_CODEX_SKIPPED` marker written while the CLI was absent — a lone `"codex"` being no
     more sufficient than a lone `"ptp"`, since what is required is both phases and not merely
     the Codex one.
   - When the decision contract would run **one** phase — `codex.mode = off`, and `codex.mode = auto`
     with the `codex` CLI **absent**, both of which make a single-reviewer terminal state the run's own
     green outcome — a single-reviewer marker SHALL be sufficient **provided it records the phase that
     one-phase run would actually perform**. That phase is the main one, so `reviewers` SHALL contain
     `"ptp"`; a lone `["codex"]` marker SHALL NOT be sufficient in these modes, since the review it would
     stand in for is a main-phase review it never performed. This is not a second rule but the governing
     sentence above applied to the one-phase case: sufficiency is always measured against the reviewer set
     a `/ptp:review-full` invoked at this moment would run.

   This is keyed on what a review run **now** would produce, not on what the marker's run happened to
   face: a user who installs the `codex` CLI under `auto` thereby makes the second reviewer part of the
   review the skip would replace, and a marker recording one reviewer no longer stands in for it.
   `gateState` remains reported and never deciding — `reviewers` is the load-bearing field, so a
   marker whose `gateState` and `reviewers` disagree (a combination no writer defined by this
   capability can produce) is decided by `reviewers` alone.

Any other outcome — absent, unreadable, malformed, wrong-`kind`, `cap-reached`, fingerprint-less,
unrecognized-version, mismatched, weaker-floor, or reviewer-insufficient — SHALL make the marker
ineligible, and an ineligible marker SHALL cause the review to run exactly as it does without this
feature. Ineligibility SHALL never be an error, a refusal, or a halt, and SHALL NOT be reported as a
failure. Evaluating eligibility SHALL NOT write, repair, or delete the marker.

A caller that skips a review on this basis SHALL report the skip explicitly, naming the marker's
`timestamp`, `reviewers`, `gateState`, and `minSeverity`, and SHALL NOT report a review as having run in
that invocation. A caller that finds an ineligible marker SHALL name the reason it was ineligible.

`reviewers` names the review **phases** that ran, each by the skill set that governs it — not the agent
that filled the role — which is why its members are the same in either `roles.main` direction. The main
phase's identity is the literal `"ptp"`. A reader SHALL accept the legacy literal `"superpowers"` as
naming that same main-phase identity wherever `"ptp"` is specified here, so a marker written before the
Superpowers migration is read exactly as an equivalent `"ptp"` marker; a writer SHALL emit `"ptp"` only
and SHALL NOT rewrite a stored legacy value. The alias is owned by the `superpowers-migration` capability
and is restated here because a reader that missed it would fail silently rather than error.

#### Scenario: A marker whose fingerprint recomputes over its recorded footprint authorizes the skip

- **WHEN** all six conditions hold and the value recomputed over the marker's recorded `footprint` equals the recorded `value`
- **THEN** the caller skips the otherwise-mandatory `/ptp:review-full` for that change and reports the skip with the marker's evidence

#### Scenario: A version-1 marker authorizes nothing

- **WHEN** a `stages/code.json` carries `fingerprint.version: 1`
- **THEN** condition 3 fails on an unrecognized version, the marker is ineligible, and `/ptp:review-full` runs exactly as it would without any marker — no error, no refusal, no halt

#### Scenario: A fingerprint missing its footprint object is malformed

- **WHEN** a marker carries `version: 2`, a `value`, and a full `inputs` object but no `footprint`
- **THEN** condition 3 fails, because the reader cannot recompute over the writer's path set, and the marker is ineligible

#### Scenario: An edited footprint does not narrow what the marker covers

- **WHEN** a marker's recorded `footprint.codeTracked` is edited to remove a path, leaving `value` untouched
- **THEN** the recomputed footprint digest differs, the composite value no longer equals the recorded `value`, condition 4 fails, and the marker is ineligible

#### Scenario: A cap-reached marker never authorizes a skip

- **WHEN** a marker records `terminalState: "cap-reached"` and a fingerprint that still recomputes to its recorded value
- **THEN** condition 2 fails and `/ptp:review-full` runs

#### Scenario: A single-reviewer marker is rejected under codex.mode = required

- **WHEN** the marker records `terminalState: "converged"`, `gateState: "LOOP_DONE"`, and `reviewers: ["ptp"]` — written by a standalone `/ptp:review-loop` run — its fingerprint still matches, and the `codex.mode` resolved at check time is `required`
- **THEN** condition 6 fails, the marker is ineligible, and the mandatory two-phase `/ptp:review-full` runs exactly as it would without any marker, the report naming reviewer insufficiency under `required` as the reason

#### Scenario: A codex-only single-reviewer marker is rejected under codex.mode = required just as a main-agent-only one is

- **WHEN** the marker records `terminalState: "converged"`, `gateState: "LOOP_DONE"`, and `reviewers: ["codex"]` — written by a standalone `/ptp:codex-review-loop` run — its fingerprint still matches, and the `codex.mode` resolved at check time is `required`
- **THEN** condition 6 fails because `reviewers` does not contain both `"ptp"` and `"codex"`, the marker is ineligible, and the mandatory two-phase `/ptp:review-full` runs — the presence of `"codex"` alone never satisfying a mode that mandates both phases

#### Scenario: A main-phase single-reviewer marker is accepted when the current mode requires no second reviewer

- **WHEN** the `LOOP_DONE` marker carrying `reviewers: ["ptp"]` is evaluated while the `codex.mode` resolved at check time is `off`, or is `auto` with the `codex` CLI absent
- **THEN** condition 6 holds, a review run now requiring no second reviewer, and the marker is eligible on the strength of the other five conditions

#### Scenario: A codex-only marker is insufficient even where only one phase would run

- **WHEN** the `LOOP_DONE` marker carrying `reviewers: ["codex"]` is evaluated while `codex.mode` resolves to `off`
- **THEN** condition 6 fails, because the single phase a `/ptp:review-full` would run now is the **main** phase and this marker records only the reviewer phase, so it stands in for a review that never happened

#### Scenario: Installing the codex CLI under auto makes a single-reviewer marker ineligible

- **WHEN** a converged single-reviewer marker (`gateState: "LOOP_DONE"` or `"PHASE1_DONE_CODEX_SKIPPED"`, `reviewers: ["ptp"]`) whose fingerprint still matches is evaluated while `codex.mode` resolves to `auto` and the `codex` CLI is now present on PATH
- **THEN** condition 6 fails, because a `/ptp:review-full` invoked at this moment would run both phases and the marker records only one, and the review runs exactly as it would without any marker

#### Scenario: Reviewer sufficiency is resolved at check time, never inherited from the marker

- **WHEN** a marker was written while `codex.mode` was `off` and `codex.mode` is `required` by the time a caller evaluates it
- **THEN** condition 6 is decided against the `required` resolved now — not against any mode captured in, or inferred from, the marker — and the marker is ineligible

#### Scenario: A mismatched fingerprint runs the review with the reason named

- **WHEN** the recomputed fingerprint differs from the recorded value
- **THEN** condition 4 fails, the review runs exactly as it would without a marker, and the report names the mismatch and the component that changed — `footprintDigest` included among the components it can name

#### Scenario: A weaker recorded floor is rejected

- **WHEN** the marker records `minSeverity: "critical"` and the currently resolved `review.minSeverity` is `low`
- **THEN** condition 5 fails and the review runs, because convergence at Critical-only does not prove cleanliness at every severity

#### Scenario: A stricter recorded floor is accepted

- **WHEN** the marker records `minSeverity: "low"` (or omits the field, which reads as `low`) and the currently resolved `review.minSeverity` is `high`
- **THEN** condition 5 holds, the recorded run having converged against a strictly larger finding set

#### Scenario: An absent marker is exactly today's behavior

- **WHEN** no `stages/code.json` exists for the change — as for every change created before this capability
- **THEN** the marker is ineligible, the review runs, no error or refusal is produced, and no migration or backfill is performed

#### Scenario: The eligibility check never mutates the marker

- **WHEN** a caller evaluates a malformed or mismatched marker
- **THEN** it does not repair, overwrite, or delete the file; producing a marker remains the reviewer's job

#### Scenario: A pre-migration two-phase marker still authorizes its skip

- **WHEN** a converged code marker whose fingerprint still matches carries `reviewers: ["superpowers","codex"]` and `codex.mode` resolves to `required` at check time
- **THEN** condition 6 is satisfied — the legacy literal naming the same main-agent identity as `"ptp"` — and the skip is authorized exactly as for a `["ptp","codex"]` marker, so the rename revokes no already-earned skip

### Requirement: The manual-check drop carves out findings whose subject is a banned manual task in tasks.md

The review loop's per-iteration manual-check / tests-required drop (step `(c1)`) SHALL NOT drop a
finding when **both** of the following hold:

1. the finding's **subject** is a task line inside the change's own `tasks.md` that the
   `tasks-authoring` capability bans — the offending task text being quoted as evidence; **and**
2. the finding's **remedy** is a concrete edit to that same `tasks.md` — replacing the offending task
   with one the implementing agent can perform or, where no automated equivalent exists, relocating
   its intent out of `tasks.md` as the `tasks-authoring` capability's substitute-then-relocate rule
   directs. The remedy SHALL NOT be stated as bare deletion: `tasks-authoring` forbids silently
   dropping a verification intent, and this requirement SHALL NOT be read as licensing it.

Both conditions SHALL be required; either one alone SHALL NOT exempt a finding from the drop. The
banned task shapes SHALL be referenced from the `tasks-authoring` capability and SHALL NOT be
re-enumerated by the review loop, so the two cannot drift.

The drop SHALL be stated as keying on what a finding asks the reviewer **to do**, never on which
words appear in the finding's text. A finding satisfying the two conditions above therefore survives
`(c1)` even though its quoted evidence contains manual-check vocabulary, because its remedy is an
artifact edit rather than a request that a human go check something.

The pre-existing drops SHALL be unchanged: a suggestion whose only remedy is a manual check
(`manually verify`, `needs manual QA`, `manual check required`, `verify by hand`) with no defect
pointer SHALL still be dropped, and a suggestion whose only remedy is a missing test (`should be
covered by a test`, `add a regression test`, `test required`, `needs a test`) with no defect
pointer SHALL still be dropped, **subject to the `tdd=mandatory` narrowing stated below**. The
existing carve-out for a finding that names a concrete code or artifact
defect **and** additionally mentions a missing test SHALL remain in force alongside this one.

Under the `tdd` enforcement key resolving `mandatory` — the top-level key `["tdd"]`, an enum of
`advisory | mandatory` defaulting to `advisory`, read through the forgiving layered contract
`ptp-workspace` owns and whose validity `ptp-test-driven-development` owns — the missing-test drop
SHALL be **narrowed**: a finding that cites a **specific spec requirement**, naming **both** the
requirement's spec file (a `…/spec.md` path) **and** the requirement's name or title (a
`Requirement: <name>` pointer, for example `openspec/specs/foo/spec.md`'s `Requirement: Bar`), and
observes that no test covers it, SHALL NOT be dropped by `(c1)`, because the spec-requirement
pointer is a concrete defect pointer rather than a bare request for more tests. A finding whose only
remedy is a vague `needs more tests` / `should be covered by a test` with **no** such
spec-requirement pointer SHALL still be dropped exactly as above. Under `tdd` resolving `advisory`
— including an unset key and every unrecognized value degrading to `advisory` — `(c1)` SHALL behave
**byte-identically** to its pre-`tdd` behavior: this narrowing SHALL add no carve-out and change no
drop. The resolved `tdd` value SHALL be read **once** at the start of the pass, alongside
`MIN_SEVERITY`, and held fixed for the pass; an absent or unreadable value SHALL degrade to
`advisory` without stopping the review. The discriminator SHALL live entirely in the finding text —
the spec-file path and the requirement name it names — so both the main-agent review loop and the
closed-book Codex reviewer reach the same drop decision without opening any file.

This requirement SHALL be a deliberate later amendment to the filter's boundary. The clause in
`Requirement: Review-loop convergence threshold resolved from review.minSeverity` stating that the
manual-check / tests-required filter "SHALL otherwise be unchanged" SHALL be read as scoped to that
requirement's own change — it asserts that introducing the severity threshold altered nothing else —
and SHALL NOT be read as forbidding this amendment.

Surviving `(c1)` SHALL NOT exempt a finding from the severity partition `(c2)`: a carved-out finding
SHALL be ranked against the resolved `MIN_SEVERITY` like any other surviving finding, and MAY
therefore land in the below-threshold bucket.

The carve-out SHALL be stated wherever the two-part Filter is restated for an agent, and every such
restatement SHALL state the same test. Where a single document restates the Filter for more than one
review phase, the later phase SHALL carry the carve-out **by reference** to the earlier phase rather
than re-enumerating it, so the phases cannot drift.

A one-line summary that states only that a manual-check or missing-test remediation does not count
toward convergence, without enumerating the Filter's two parts, SHALL NOT count as such a
restatement: it remains true under the carve-out — a banned-manual-task finding's remediation is an
artifact edit, not a manual check — and SHALL NOT be required to carry the carve-out.

The step lettering and the `(c1)`/`(c2)` sub-numbering SHALL be preserved, so existing
cross-references to a step by letter continue to name the same step. The iteration cap, the rejection
carry-over mechanism, the stable-key schema, the severity partition, the below-threshold bucket, the
per-kind dispatch, the fix-pass rules, and the verification step SHALL be unchanged by this
requirement.

#### Scenario: A banned manual task in tasks.md is reported and survives the drop

- **WHEN** a review pass returns a finding stating that task 4 of the change's `tasks.md` reads
  `- [ ] Manually verify the receiver comes up`, which the `tasks-authoring` capability bans, and
  whose suggested remedy is to replace that task with an automatable one (or, absent an automated
  equivalent, to relocate its intent as `tasks-authoring` directs — never to delete it outright)
- **THEN** step `(c1)` SHALL NOT drop the finding
- **AND** the finding SHALL continue to the severity partition `(c2)` and, if in scope, to carry-over,
  confirmation, the fix pass, and the convergence count like any other artifact finding

#### Scenario: A pure manual-check suggestion is still dropped

- **WHEN** a review pass returns a finding whose only suggested remedy is `manually verify that the
  receiver comes up`, with no defect pointer and no task line in `tasks.md` as its subject
- **THEN** step `(c1)` SHALL drop the finding exactly as before
- **AND** the finding SHALL NOT count against convergence, SHALL NOT trigger a fix pass, and SHALL
  NOT additionally be reported as below threshold

#### Scenario: A pure tests-required suggestion against tasks.md is still dropped

- **WHEN** a review pass returns a finding suggesting only that the change's `tasks.md` should gain a
  task adding a regression test, with no banned manual task line as its subject
- **THEN** step `(c1)` SHALL drop the finding exactly as before, the citation of `tasks.md` alone not
  satisfying the carve-out's first condition

#### Scenario: A carved-out finding is still subject to the severity threshold

- **WHEN** a finding survives `(c1)` under the carve-out and the resolved `MIN_SEVERITY` is `high`
  while the finding is labelled `Low`
- **THEN** the finding SHALL be placed in the below-threshold bucket by `(c2)`
- **AND** it SHALL be reported there rather than confirmed, fixed, or counted toward convergence

#### Scenario: Restatements state the same test and the later phase defers to the earlier

- **WHEN** a document restates the two-part Filter for a first and a second review phase
- **THEN** the first phase's restatement SHALL state the carve-out with both of its conditions
- **AND** the second phase's restatement SHALL name the carve-out and carry it by reference to the
  first phase rather than re-enumerating it

#### Scenario: Under tdd=mandatory a finding citing a specific spec requirement survives the tests-required drop

- **WHEN** `tdd` resolves `mandatory` and a review pass returns a finding stating that the diff
  implements `openspec/specs/foo/spec.md`'s `Requirement: Bar` but that no test covers it, its only
  remedy being to add that test
- **THEN** step `(c1)` SHALL NOT drop the finding, because it names both the requirement's spec file
  and its requirement name
- **AND** the finding SHALL continue to the severity partition `(c2)` like any other surviving finding

#### Scenario: Under tdd=mandatory a vague tests-required finding with no requirement pointer is still dropped

- **WHEN** `tdd` resolves `mandatory` and a review pass returns a finding whose only remedy is
  `this should be covered by a test`, naming no spec file and no `Requirement: <name>` pointer
- **THEN** step `(c1)` SHALL drop the finding exactly as under `advisory`, the narrowing not applying
  to a finding that carries no spec-requirement pointer

#### Scenario: Under tdd=advisory the tests-required drop is byte-identical to today

- **WHEN** `tdd` resolves `advisory` — including an unset key or a value degrading to `advisory` —
  and a review pass returns a finding citing `openspec/specs/foo/spec.md`'s `Requirement: Bar` whose
  only remedy is to add a missing test
- **THEN** step `(c1)` SHALL drop the finding exactly as it did before the `tdd` key existed, the
  narrowing being inert under `advisory`

### Requirement: The review-convergence markers are members of the stage-record family

The per-kind review-convergence markers SHALL be members of the **stage-record family** defined by the
`stage-records` capability. The markers written by `ptp-review-loop`, the `-full` orchestrators, and
`/ptp:review-fix` are the family's three **review** kinds (`brainstorm`, `plan`,
`code`), one file per kind under the change's stage-record folder, written with the shared
stage-record script.

Their behavior SHALL be unchanged by that membership. The review kinds' terminal states (`converged` /
`cap-reached`), their fields (`reviewers`, `iterations`, `minSeverity`, and — for `code` only —
`gateState` and `fingerprint`), the `deferMarker` rule, the `/ptp:review-fix` mapping, review convergence,
and review eligibility SHALL all remain exactly as specified. Where the `stage-records` capability and
this capability both describe a review kind, this capability SHALL remain authoritative for that kind.

#### Scenario: Membership adds no behavior to the review kinds

- **WHEN** a review loop or `-full` orchestrator writes a `brainstorm`, `plan`, or `code` record
- **THEN** the file it writes, the fields it records, the terminal-state values it uses, and the deferral
  rule it follows are exactly as already specified, family membership adding nothing and removing nothing

### Requirement: Widening the stage family creates no new review gate

The addition of the lifecycle stage kinds (`apply`, `archive`) SHALL NOT change the code-review skip
decision in any way. The six-condition predicate SHALL continue to be evaluated over the `code` record
alone, and SHALL be neither widened, narrowed, nor restated by the existence of any other stage kind. No
lifecycle stage record SHALL be an input to that predicate, and no lifecycle stage record SHALL carry a
`fingerprint` or a `gateState`.

A caller SHALL NOT treat a `completed` apply record, an `archived` record, or any combination of stage
records as evidence that a code review converged, is unnecessary, or may be shortened.

#### Scenario: A completed apply authorizes no review skip

- **WHEN** a change carries `stages/apply.json` with `terminalState: "completed"` but no `code` record
  satisfying the six-condition predicate
- **THEN** an otherwise-mandatory `/ptp:review-full` still runs in full, the apply record having
  authorized nothing

#### Scenario: The predicate's inputs are unchanged

- **WHEN** a caller evaluates whether it may skip an otherwise-mandatory code review
- **THEN** it evaluates the six-condition predicate over the `code` record alone, consulting no lifecycle
  stage record

### Requirement: Artifact review blocks only on eight semantic-sufficiency conditions

The artifact-review rubric SHALL be authored once in `commands/review-plan.md` and SHALL block only
when at least one of the following eight conditions holds:

1. `npx -y openspec validate <change-id> --strict` fails.
2. Scope/capability mapping is missing or contradictory — `proposal.md` does not name the
   capabilities the spec deltas touch, or names capabilities the spec deltas do not touch.
3. A normative requirement (SHALL/MUST) has no `#### Scenario:`.
4. A requirement has no implementing task in `tasks.md`.
5. A task is not agent-executable, or is not verifiable by an automated check.
6. A non-obvious implementation decision or invariant is missing, such that apply could not proceed
   without a human re-deciding it.
7. Two artifacts disagree.
8. One artifact carries current and obsolete truth at the same time — an obsolete statement together
   with its correction is defective even when the later statement is correct.

The rubric SHALL NOT require, and no reader SHALL raise a blocking finding for: a fixed number of
alternatives; boilerplate sections populated with `None`; rationale present in both `proposal.md` and
`design.md`; effort justification; the absence of `tldr.md`, the compactness lint's `TLDR_MISSING`
report included; or restated happy-path /
unhappy-path prose where the spec scenarios already express those cases.

The four-label severity vocabulary and the verdict thresholds SHALL be unchanged. The blocking
conditions SHALL map onto that vocabulary as: **Critical** — a missing `proposal.md`, condition 1, or
a spec delta contradicting the proposal's stated scope; **High** — conditions 2 (missing mapping), 3,
4, 5, 6, 7, and 8. Every other observation SHALL be **Medium** or **Low** and SHALL NOT by itself
produce `WARN` or `FAIL`. `PASS` / `WARN` / `FAIL` SHALL continue to mean no actionable Critical or
High / an actionable High / an actionable Critical.

This rubric SHALL be applied identically by `commands/review-plan.md`, `commands/review-plan-loop.md`,
`commands/review-plan-full.md`, `commands/codex-review-plan.md`,
`commands/codex-review-plan-loop.md`, and both review passes of
`skills/ptp-review-loop/references/artifact-kind.md`. Every surface other than
`commands/review-plan.md` SHALL **reference** the two lists rather than restate them.

Artifact review SHALL load `proposal.md`, `design.md` (which may be absent, absence never being a
finding on its own), `tasks.md`, `specs/**/spec.md`, and **line 1 only** of `effort.md`. It SHALL
also load the change's `tldr.md`, matched without regard to case, when one is present, and a
`tldr.md` that contradicts `proposal.md` SHALL be condition 7. A closed-book Codex payload SHALL NOT
inline `tldr.md`, so the Codex readers skip that one check.
`brainstorm.md` SHALL NOT be a default input and SHALL be read only to adjudicate a
disputed decision source; a `Source` path that does not resolve SHALL NOT be a blocking condition.

`review.maxIterations` (default `1`), `review.minSeverity` (default `low`) with its report / fix /
convergence behaviour, the main/reviewer phase gate, the codex-mode skip terminal states, the
terminal states themselves, `stages/<kind>.json` and its `gateState`, `reviewers`, `minSeverity` and
code-fingerprint contents, rejection carry-over, confirmation before any fix, the `(c1)` manual-check
drop with its banned-manual-task carve-out, and the exclusion of `TLDR.md`, `brainstorm.md` and
`effort.md` from the code-review contract and its fingerprint SHALL all be unchanged by this
requirement.

#### Scenario: A compact artifact that satisfies every condition passes

- **WHEN** an artifact review audits a change whose `proposal.md` is a few hundred words with no
  `Alternatives considered` section, whose `design.md` is absent, and whose `effort.md` is a single
  line, and whose spec deltas validate, map to capabilities named in the proposal, carry a scenario
  per requirement, and are each covered by an agent-executable verifiable task
- **THEN** the review raises no Critical or High finding and the verdict is `PASS`

#### Scenario: The retired pressures produce no finding

- **WHEN** an artifact review audits a change with exactly one alternative and no reason stated for
  the absence of a second, no `tldr.md`, an `effort.md` with no justification lines, and no
  restatement of happy-path or unhappy-path prose outside the spec scenarios
- **THEN** the review raises no finding on account of the alternative count, the missing `tldr.md`,
  the missing effort justification, or the absent path prose

#### Scenario: A tldr that contradicts the proposal blocks

- **WHEN** an in-session artifact review audits a change whose `tldr.md` states a scope the
  `proposal.md` does not
- **THEN** the review raises a High finding under condition 7 and the verdict is `WARN`

#### Scenario: A requirement without a scenario still blocks

- **WHEN** a spec delta contains a `### Requirement:` with SHALL text and no `#### Scenario:`
- **THEN** the review raises a High finding and the verdict is `WARN` (or `FAIL` if an actionable
  Critical is also present)

#### Scenario: Coexisting current and obsolete truth blocks

- **WHEN** an artifact states a rule and, later in the same artifact, states that the rule was
  previously different and has been corrected, without migration or backward-compatibility semantics
  depending on the historical fact
- **THEN** the review raises a High finding for coexisting current and obsolete truth

#### Scenario: A non-agent-executable task still blocks at High

- **WHEN** `tasks.md` contains a checkbox whose completion depends on a person acting outside the
  reach of the agent that runs `/ptp:apply`
- **THEN** the review raises a High finding, exactly as the `manual-task-rubric` capability requires,
  and the severity is not lowered by this rubric rewrite

#### Scenario: Every reader references one authored rubric

- **WHEN** a reader consults `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
  `commands/codex-review-plan.md`, `commands/codex-review-plan-loop.md`, or the review passes of
  `skills/ptp-review-loop/references/artifact-kind.md`
- **THEN** each names the blocking conditions and the must-not-require list by reference to
  `commands/review-plan.md` and none of them restates a competing rubric

#### Scenario: Loop semantics are untouched

- **WHEN** an artifact review loop runs under this rubric
- **THEN** its iteration cap, severity floor and below-threshold reporting, phase gate, terminal
  states, `stages/plan.json` contents, rejection carry-over, and confirmation-before-fix behave
  exactly as their own requirements define, unaltered by this rubric

### Requirement: The compactness lint runs before the model review pass and findings return in one structured pass

Each artifact-review pass SHALL run, in order: (1) one `scripts/ptp-check.js` run, which gives the
`npx -y openspec validate <change-id> --strict` result, the deterministic `compactness-linter` report and
the word-count rows; and (2) exactly **one** model review pass, which
receives that output as input and SHALL return **all** findings for
that iteration in a single structured emission. An iteration SHALL NOT run a second model review pass
over the same artifact state.

Lint output SHALL NOT form a separate finding stream: each lint report SHALL be classified by the
same severity mapping as any other observation, so a lint report matching a blocking condition
becomes a blocking finding and every other lint report is Medium or Low.

When the lint is unavailable, errors, or cannot be run, the pass SHALL record a non-blocking note and
continue. A lint failure SHALL NOT STOP the review, SHALL NOT change the verdict, and SHALL NOT
change the terminal state the loop reaches.

For the closed-book Codex readers the check SHALL be run **caller-side**,
and its output inlined into the prompt as authoritative text; Codex SHALL still
run no commands.

#### Scenario: Lint precedes the model pass

- **WHEN** an artifact review pass runs for a change
- **THEN** validation and the compactness lint have both completed before the model review pass
  begins, and their results are inputs to it

#### Scenario: All findings arrive in one pass

- **WHEN** a review iteration produces validation findings, lint findings, and model findings
- **THEN** they are returned together as one structured finding set for that iteration, and no
  second model review pass is run inside the same iteration

#### Scenario: An unavailable lint does not stop the review

- **WHEN** the compactness lint cannot be run or exits with an error
- **THEN** the pass records a non-blocking note, the model review pass still runs, and the verdict
  and terminal state are unaffected

#### Scenario: Codex receives the lint report inlined

- **WHEN** a closed-book Codex artifact review is built
- **THEN** the caller runs the check once and inlines its whole output as authoritative text, the
  `openspec validate` result included, and Codex is instructed to run no commands

#### Scenario: A missing validation result is fetched directly

- **WHEN** the check output has no validation result
- **THEN** the caller runs `npx -y openspec validate <change-id> --strict` itself before the model review pass, and never treats the gap as a pass

#### Scenario: A word-count row is not a finding

- **WHEN** a row shows `design.md` over its budget on a legacy change
- **THEN** the review pass raises no finding for that row, and the loop's own size measurement decides

### Requirement: Artifact readers tolerate legacy change folders

Artifact-review readers SHALL accept change folders created under the pre-compaction contract. The
presence of `TLDR.md`, an `effort.md` with more than one line, or a `design.md` on mechanical work
SHALL NOT be a finding at any severity, and SHALL NOT affect a verdict, a convergence decision, or a
terminal state. A present `TLDR.md` SHALL still get the `tldr.md` agreement check, so its
disagreement with `proposal.md` stays condition 7.

An absent `effort.md`, or a first line that does not match `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`,
SHALL remain at most a **Medium** finding and SHALL NOT block `/ptp:apply`. Content on lines 2 and
beyond of `effort.md` SHALL be ignored rather than validated.

#### Scenario: A legacy change produces no legacy-shape findings

- **WHEN** an artifact review audits an archived-era change carrying `TLDR.md`, a multi-line
  `effort.md`, and a `design.md` that only restates the proposal
- **THEN** no finding is raised on account of the `TLDR.md`'s presence, the extra `effort.md` lines,
  or the presence of `design.md`

#### Scenario: A malformed effort first line stays Medium

- **WHEN** `effort.md` is absent, or its first line does not match the `{model}.{effort}` pattern
- **THEN** the finding is at most Medium, it does not block `/ptp:apply`, and the verdict rules are
  unchanged

### Requirement: Dual-reviewer orchestrators aggregate the two phase tallies by one shared rule

The rule that combines the two phases' `reviewTally` returns into one per-change aggregate SHALL be
stated exactly once, in `skills/ptp-review-loop/SKILL.md`'s `## Review-convergence marker` section
beside the `deferMarker` contract. The three dual-reviewer orchestrators — `/ptp:review-full`,
`/ptp:review-plan-full`, `/ptp:review-brainstorm-full` — SHALL cite that rule
and the shared tally format by reference and SHALL NOT restate either.

The aggregate SHALL come from the `tally` job of `scripts/ptp-stage-record.js`.  A phase that ran SHALL be passed with its returned tally **verbatim**; the orchestrator SHALL NOT re-derive, clamp, or zero any counter.  A phase that did **not** run SHALL be passed as skipped and render as the shared format's skip row.  A phase that ran but whose
tally is absent or unparseable SHALL be passed as unknown and render as that format's `unknown`, never `0`; neither case
SHALL abort the run or change its terminal state.

#### Scenario: The capping phase supplies the capped column

- **WHEN** a `-full` run terminates `PHASE 2 ITERATION CAP REACHED`
- **THEN** the aggregate's reviewer-phase row carries that phase's own non-zero `capped`, the main
  phase's row carries the `capped` its converged return stated, and no counter is recomputed by the
  orchestrator

#### Scenario: A mode-skipped phase is a skip row, not unknown

- **WHEN** the reviewer is Codex and `codex.mode` skips the reviewer phase, or Phase 1 capped so
  Phase 2 never started
- **THEN** that phase adds no key to the aggregate and renders as the shared format's skip row, distinct from
  the `unknown` rendering used for a phase that ran without a readable tally

### Requirement: The aggregate review tally is printed at every dual-reviewer terminal state

Each of the three dual-reviewer orchestrators SHALL print the rendered aggregate in its terminal
report at **every** terminal state it can reach: `BOTH PHASES DONE`,
`PHASE 1 DONE — CODEX SKIPPED (mode=…)`, and an iteration cap or artifact budget halt in either phase. The table SHALL be placed after the two phase summaries and before the
overall verdict.

For `/ptp:review-full` and `/ptp:review-plan-full`, whose Phase-1 halt **STOPs at the gate** and so
never reaches the combined summary, that STOP path SHALL print the table as well — the same carve-out
those commands already make for the combined marker write.

#### Scenario: The Phase-1-cap STOP still prints the table

- **WHEN** `/ptp:review-full` terminates because Phase 1 reached `ITERATION CAP REACHED` and STOPs at
  the gate without reaching the combined summary
- **THEN** the report still carries the rendered aggregate, with the main phase's capped counts and a
  skip row for the reviewer phase that never started

#### Scenario: A green run prints the table before its verdict

- **WHEN** a `-full` run terminates `BOTH PHASES DONE`
- **THEN** the report renders the phase summaries, then the aggregate table, then the overall verdict
  and next-command recommendation

### Requirement: The combined marker write carries the aggregate review tally

Each dual-reviewer orchestrator SHALL carry the same aggregate into `reviewTally` on its **single**
combined `stages/<kind>.json` write. This SHALL add no second write, no additional file, and no
change to the atomic write-temp-then-rename protocol. A marker-write failure SHALL remain reported
and SHALL NOT change the terminal state, and the table SHALL be printed whether or not the write
succeeded.

The `unknown` rendering is a **print-side** fallback only. Where a phase that ran has no readable
tally, the written record SHALL follow the `stage-records` capability's own unproducible-tally rule
rather than persisting an `unknown`, while the table still prints `unknown` for that phase; this
requirement adds no second rule for the write side.

#### Scenario: An unreadable phase tally prints unknown but is not persisted as unknown

- **WHEN** a phase ran but its returned tally is absent or unparseable
- **THEN** the printed table carries `unknown` for that phase, the combined marker write applies the
  `stage-records` unproducible-tally rule instead of writing `unknown`, and the terminal state is
  unchanged

#### Scenario: One write carries both the outcome and the tally

- **WHEN** a `-full` run resolves and performs its one combined marker write
- **THEN** that single record carries the run's `terminalState`, `reviewers`, `iterations`,
  `minSeverity` and the aggregate `reviewTally`, written through the unchanged atomic protocol

#### Scenario: A failed marker write does not suppress the table

- **WHEN** the combined marker write fails
- **THEN** the failure is reported, the terminal state is unchanged, and the aggregate table is still
  printed

### Requirement: The inlining review agent carries the aggregate as structured data

The inlining review agent (`agents/ptp-review.md`) SHALL aggregate the two phases it inlines by the
same shared rule, SHALL carry the aggregate into its single `stages/code.json` write, and SHALL carry
it as an additive `reviewTally` field in its returned JSON. It reaches the combined state by
construction rather than by `deferMarker`. It SHALL NOT render a table, because its final message is
consumed as JSON with no prose. Its two no-marker cases — a `FIX_TARGET_ESCALATION` return and the aborting
`codex.mode = required` with no `codex` on PATH — SHALL remain marker-free and tally-free, since no
phase resolved.

#### Scenario: The agent returns the aggregate without prose

- **WHEN** the agent terminates at `BOTH_PHASES_DONE`, `PHASE1_CAP`, or `PHASE2_CAP`
- **THEN** its returned JSON carries the additive `reviewTally` aggregate and no prose, and the same
  aggregate is present in the `stages/code.json` it wrote

#### Scenario: An escalation return carries no tally

- **WHEN** the agent returns `FIX_TARGET_ESCALATION` before any edit
- **THEN** it writes no marker and reports no aggregate, because no phase resolved

### Requirement: A process that wraps no review prints no tally

A ptp process whose run wraps **no** review orchestrator SHALL print no review-tally table in its
terminal report and SHALL NOT print an `unknown` placeholder table in its place. The `unknown`
rendering is reserved for a process that **did** wrap a review step which returned no tally; it is
not a stand-in for "no review ran". `/ptp:plan` and `/ptp:apply` are governed by this rule: neither
invokes a review orchestrator, so neither report carries a tally. Each of the two command files
SHALL state this explicitly in its terminal-report section, naming the command where the tally for
that stage does appear (`/ptp:review-plan-full` for `/ptp:plan`, `/ptp:review-full` for
`/ptp:apply`), so the rule is not later misread as an omission.

#### Scenario: /ptp:plan's step-6 report carries no tally

- **WHEN** `/ptp:plan` reaches its terminal STOP report
- **THEN** the report contains the change id, effort, validation result, linter findings, and the
  next command, and contains no review-tally table and no `unknown` tally placeholder

#### Scenario: /ptp:apply's closing report carries no tally

- **WHEN** `/ptp:apply` reaches its closing report for a change at any outcome
- **THEN** the report contains no review-tally table and no `unknown` tally placeholder

#### Scenario: unknown is not repurposed for no-review-ran

- **WHEN** a report surface must decide between omitting the tally and rendering `unknown`
- **THEN** it renders `unknown` only where a wrapped review step ran or was expected to run and
  returned no tally, and omits the table entirely where no review orchestrator was wrapped

### Requirement: The reviewer loop input names the review dispatch, not the main phase

The `ptp-review-loop` skill's `reviewer` input SHALL name the **review dispatch that runs the pass** —
`ptp` naming the in-session PTP/Claude review dispatch and `codex` naming the read-only `codex exec`
review dispatch. It SHALL NOT be defined as "the main phase" or any main-vs-reviewer phase label,
because the value carried for the main phase differs by `roles.main` direction.

A `-full` orchestrator, and the inlining `agents/ptp-review.md`, SHALL derive the value from the
resolved `{ main, reviewer }` pair per `ptp-agent-roles`, passing the dispatch of the agent playing
that phase's role: the agent playing `main` for Phase 1 and the agent playing `reviewer` for Phase 2.
Step (b) SHALL key the review-pass dispatch on `(kind, reviewer)`.

This requirement governs the loop **input** only and SHALL leave the marker `reviewers` field, the
review-convergence marker, convergence, and the review tally unchanged. It SHALL introduce no loop
behavior change: the `roles.main=claude` direction SHALL remain byte-identical.

#### Scenario: The reviewer input selects the dispatch, not a phase

- **WHEN** a `-full` orchestrator runs its two phases with `roles.main=codex`
- **THEN** Phase 1 (the main phase) is invoked with `reviewer = codex` (the `codex exec` dispatch) and
  Phase 2 with `reviewer = ptp` (the in-session dispatch), the value naming the dispatch that runs the
  pass rather than the main-vs-reviewer phase

#### Scenario: The default direction is unchanged

- **WHEN** a `-full` orchestrator runs its two phases with `roles.main=claude` (the default)
- **THEN** Phase 1 is invoked with `reviewer = ptp` and Phase 2 with `reviewer = codex`, and the loop's
  dispatch, convergence, marker, and tally behavior are byte-identical to before this change

### Requirement: Single-pass main-agent review commands resolve the role and run the resolved main agent

The single-pass "main-agent" review surfaces SHALL resolve the `{ main, reviewer }` pair from
`roles.main` per `ptp-agent-roles` and run the **resolved main agent's** review pass, rather than
hardcoding an in-session PTP/Claude dispatch. The surfaces in scope are exactly the read-only
single-pass reviewers `/ptp:review` (`commands/review.md`, `kind = code`), `/ptp:review-plan`
(`commands/review-plan.md`, `kind = artifact`), and the `ptp-review-brainstorm` skill
(`skills/ptp-review-brainstorm/SKILL.md`, `kind = brainstorm`); and the single-reviewer main-phase loop commands
`/ptp:review-loop` (`commands/review-loop.md`, `kind = code`) and `/ptp:review-plan-loop`
(`commands/review-plan-loop.md`, `kind = artifact`).

For the three read-only single-pass reviewers: at `main = claude` the review pass SHALL be the
in-session PTP/Claude pass, **byte-identical** to before this change; at `main = codex` it SHALL be a
**read-only** `codex exec -s read-only` pass assembled per `ptp-codex-mode`'s canonical flag-append
rule (the `(kind, reviewer = codex)` review-pass dispatch), taking model and effort from
`codex.model` / `codex.reasoningEffort`. These reviewers SHALL remain read-only in **both**
directions — they classify and report findings and SHALL NOT edit, fix, commit, or run a branch
guard — and the `main = codex` pass SHALL use the read-only reviewer invocation, never
`ptp-run-at-model`'s write-capable `-s workspace-write` main-implementer invocation. Their descriptions
SHALL remain "main-agent" passes and SHALL NOT be renamed to a "Claude pass".

For the two single-reviewer main-phase loop commands: they SHALL pass `ptp-review-loop`'s `reviewer`
input as the **dispatch of the agent playing `main`** — `ptp` at `main = claude`, `codex` at
`main = codex` — instead of hardcoding `reviewer = ptp`, per the reviewer-input dispatch-naming rule.
The role-aware inline fix SHALL be the one the fix-dispatch requirement already resolves from
`roles.main`; these commands SHALL add no fix wiring of their own.

When the resolved dispatch is `codex` (i.e. `main = codex`), each surface SHALL verify `codex` is on
PATH before running the pass and SHALL STOP with an install-or-set-`roles.main = claude` message when
it is absent, because a *main* phase carries no `codex.mode` gate. The `roles.main = claude` direction
SHALL introduce no behavior change on any of the five surfaces.

#### Scenario: A single-pass code review runs the resolved main agent

- **WHEN** `/ptp:review` runs with `roles.main = codex` and `codex` on PATH
- **THEN** it resolves `{ main, reviewer }`, runs the code review pass as a read-only
  `codex exec -s read-only` dispatch assembled per `ptp-codex-mode`'s flag-append rule, classifies and
  reports the findings, and edits nothing

#### Scenario: The default direction is byte-identical

- **WHEN** any of the five surfaces runs with `roles.main = claude` (the default)
- **THEN** the single-pass reviewers run the in-session PTP/Claude review pass and the loop commands
  pass `reviewer = ptp`, and every dispatch, verdict, convergence, marker, and fix behavior is
  byte-identical to before this change

#### Scenario: A single-reviewer loop derives the reviewer dispatch from the role

- **WHEN** `/ptp:review-loop` or `/ptp:review-plan-loop` runs with `roles.main = codex`
- **THEN** it passes `ptp-review-loop`'s `reviewer = codex` (the dispatch of the agent playing `main`)
  rather than `reviewer = ptp`, and the loop's inline fix is performed by the Codex main per the
  fix-dispatch requirement

#### Scenario: main=codex with codex absent stops

- **WHEN** any of the five surfaces resolves `main = codex` but `codex` is not on PATH
- **THEN** the surface STOPs and tells the user to install `codex` or set `roles.main = claude`, rather
  than running a Claude pass in its place

#### Scenario: The single-pass reviewers stay read-only under both directions

- **WHEN** `/ptp:review`, `/ptp:review-plan`, or `ptp-review-brainstorm` runs at
  `main = claude` or `main = codex`
- **THEN** it edits no file, commits nothing, runs no branch guard, and — for the brainstorm
  surface — runs no `openspec validate`; at `main = claude` the pass is the in-session PTP/Claude
  pass, and at `main = codex` it is the read-only Codex reviewer invocation, never the write-capable
  main-implementer invocation

### Requirement: A brainstorm reviewer payload forwards the running scout map

When the run executing `ptp-review-loop` with `kind=brainstorm` carries a scout map as
`ptp-run-at-model` part (i), every `codex`/`brainstorm` payload SHALL inline that map verbatim under
its `Scout map — INDEX, NOT EVIDENCE` header on every iteration, as prompt context outside the
required set that SHALL NOT serve as a finding's evidence. With no map, the payload SHALL be
unchanged. The required set, the iteration steps, the terminal states, the tally, the Codex fallback
and the artifact budget SHALL be unchanged.

#### Scenario: The Codex reviewer receives the held map

- **WHEN** Phase 2 runs a Codex brainstorm review inside a Phase B run that carries a scout map
- **THEN** each iteration's payload holds `brainstorm.md`, the cited excerpts and the verbatim map, and a finding cites code rather than a map line

#### Scenario: No map, no change

- **WHEN** the running prompt carries no part (i)
- **THEN** the `codex`/`brainstorm` payload is byte-identical to today's

### Requirement: The last allowed pass ends with a fix check limited to the fix

On the pass numbered by the resolved cap, and on the extra review, after the fix and verify steps, the loop SHALL run a final-pass fix check in place of looping back.  Other passes SHALL loop as before.  The check SHALL NOT run when that pass confirmed zero in-scope findings, or its size check found a breach.

The reviewer that raised the findings SHALL perform the check: in session for `reviewer = ptp`, and as a second `codex exec -s read-only` call for `reviewer = codex`.  The Codex payload SHALL be only the fixed confirmed findings and the fix diff, not the review pass's required set.  The fix diff SHALL be each edit's own before and after text, recorded by the party that made the edit, and SHALL NOT be taken from `git diff`.  A fixed finding with no complete record or no verdict, and every fixed finding of a failed check, SHALL count as unresolved.

The check SHALL return one verdict per fixed finding, `resolved` or `unresolved`, plus any defect inside the fix's own hunks.  Each unresolved verdict and each new defect SHALL pass the loop's filter, carry-over and confirm steps before it counts.  A finding the fix step could not fix, and a failed verify, SHALL count as open.  A `kind = brainstorm` verify is `N/A` and SHALL never count as failed.

With nothing open the loop SHALL end at `DONE`.  Otherwise it SHALL report the open items at `ITERATION CAP REACHED`, or at `ARTIFACT BUDGET EXCEEDED` after the extra review.  A fixed finding left open SHALL lose its fixed-candidate key.  The check SHALL fix nothing, start no further pass and count as no review cycle.  Every kind and reviewer SHALL use it.  Each `-full` phase SHALL keep its own cap.

Only `ARTIFACT BUDGET EXCEEDED` SHALL be reported as a sign that the change is too large.

#### Scenario: A passed fix check ends in DONE

- **WHEN** a regular last allowed pass fixes two confirmed findings, its verify passes, and the fix check returns `resolved` for both with no new defect
- **THEN** the run terminates at `DONE` carrying `Fix check passed on the final round (N of N)`, and recommends no split

#### Scenario: A failed fix check ends in ITERATION CAP REACHED

- **WHEN** a regular pass's fix check returns `unresolved` for one fixed finding and the confirm step confirms it
- **THEN** the run terminates at `ITERATION CAP REACHED` with that finding open, its fixed-candidate key removed, and no statement that the change is too large

#### Scenario: A failed verify keeps the run open

- **WHEN** a regular pass's fix check resolves every fixed finding but its verify step failed
- **THEN** the run terminates at `ITERATION CAP REACHED` and lists the failed verify as an open item

#### Scenario: Earlier passes are unchanged

- **WHEN** pass 2 of 5 fixes confirmed findings
- **THEN** no fix check runs and the loop starts review pass 3

#### Scenario: The Codex check carries only the fixes

- **WHEN** the last allowed pass with `reviewer = codex` reaches its loop-back step
- **THEN** the check is a second `codex exec -s read-only` call whose prompt carries only the fixed findings and the fix diff

#### Scenario: A clean final round is not a split signal

- **WHEN** a regular pass returns clean on round 5 of 5
- **THEN** the run terminates at `DONE` carrying `Converged on the final round (5 of 5)`, runs no fix check, and recommends no split

### Requirement: Review-loop iteration cap is resolved from layered config over a built-in default

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve its maximum iteration
count (`MAX_ITERATIONS`) from layered ptp config under the key `review.maxIterations`, with the JSON
shape `{ "review": { "maxIterations": <int> } }`. Resolution SHALL follow the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its precedence — the
identical layers and precedence used to resolve `codex.mode`. The default value SHALL be `1`. A valid value SHALL be a positive
integer (`>= 1`); no upper bound SHALL be enforced. Each layer SHALL be evaluated independently: a
layer whose file is missing, is unparseable JSON, lacks the key, or carries an invalid value (a
non-integer, a non-positive integer, or a wrong type such as a string or boolean) SHALL be ignored,
leaving the value established by the prior valid layer in force. The resolved cap SHALL fall back to
the default `1` only when no layer supplies a valid value. Resolution SHALL NOT throw and SHALL NOT
stop the command over a configuration typo. The cap SHALL be resolved once at the start of a loop run and
held fixed for the duration of that run.

The cap SHALL count full review passes, and only the extra review SHALL run past it.  Any other pass numbered by the resolved cap that reaches its loop-back step SHALL run the final-pass fix check, terminating at `DONE` when that check leaves nothing open and otherwise reporting and stopping at the `ITERATION CAP REACHED` terminal state.

#### Scenario: The built-in default applies when no config is present

- **WHEN** no configuration layer exists, or no layer defines
  `review.maxIterations`
- **THEN** the resolved iteration cap is `1`, and the loop proceeds
  without stopping

#### Scenario: Project value overrides global

- **WHEN** the global config sets `review.maxIterations` to `3` and the project config sets it to `8`
- **THEN** the resolved iteration cap is `8`

#### Scenario: Valid positive integer is honored

- **WHEN** the resolved `review.maxIterations` is a positive integer such as `10`
- **THEN** the loop uses `10` as its iteration cap and stops at `ITERATION CAP REACHED` only after
  `10` iterations

#### Scenario: No valid value anywhere falls back to the built-in default

- **WHEN** no layer supplies a valid `review.maxIterations` — for example every config file is absent,
  is unparseable JSON, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`,
  or `true`)
- **THEN** the resolved iteration cap is `1` and the command proceeds without stopping, mirroring the
  forgiving-reader posture used for `codex.mode`

#### Scenario: An invalid layer is ignored, retaining the prior valid layer

- **WHEN** the global config validly sets `review.maxIterations` to `3` and the project config is
  unparseable, omits the key, or carries an invalid value (such as `"5"`, `5.5`, `0`, `-1`, or `true`)
- **THEN** the invalid project layer is ignored, the resolved iteration cap is `3`, and the command
  proceeds without stopping

#### Scenario: Reaching the cap reports and stops

- **WHEN** a regular last allowed pass fixes confirmed findings and its final-pass fix check leaves a finding open
- **THEN** the loop terminates at `ITERATION CAP REACHED`, reports the open findings, and runs no review pass past the resolved cap

#### Scenario: The extra review runs when the cap is used up

- **WHEN** the resolved cap is `3` and pass 3 breaches the size check by growth alone
- **THEN** a completed extra review is pass 4, the resolved cap stays `3`, and the run reports 4 iterations

### Requirement: Review-loop supports a prompt kind

The `ptp-review-loop` skill SHALL accept `kind = prompt`, whose subject is text the caller passes in.  The caller SHALL supply `promptText`, `requestContext` and `reviewRubric`.

The loop SHALL need no change folder and no change id, and SHALL name no rubric owner.

When one of the three inputs is missing or empty, the loop SHALL refuse before iteration 1 and name it.

#### Scenario: A prompt review runs with no change folder

- **WHEN** a caller drives `kind = prompt` with the three inputs and no change id
- **THEN** the loop runs

#### Scenario: A missing rubric is refused

- **WHEN** a caller drives `kind = prompt` without `reviewRubric`
- **THEN** the loop refuses before iteration 1 and names `reviewRubric`

#### Scenario: The other kinds are unaffected

- **WHEN** the loop runs with `kind = code`, `artifact` or `brainstorm`
- **THEN** its behavior is unchanged

### Requirement: A prompt review pass applies the caller's rubric to the current text

Each pass SHALL apply `reviewRubric` and the acceptance criterion to the current `promptText`, checked against `requestContext`.

With `reviewer = ptp` the pass SHALL run in session.  With `reviewer = codex` it SHALL pipe one closed-book prompt to `codex exec -s read-only` over stdin, holding the payload the `prompt-compaction` capability fixes for this kind.

#### Scenario: Codex reviews the latest text

- **WHEN** a Codex review follows a fix
- **THEN** its prompt carries the fixed text

### Requirement: A prompt fix edits only the passed text

The fix step SHALL make minimal edits to `promptText`, and SHALL change no file, `requestContext` or `reviewRubric`.  A `dispatched` value SHALL resolve to `inline`.

At `roles.main = claude` the running session SHALL edit the text.  At `roles.main = codex` the Claude context SHALL edit nothing, and the Codex main SHALL return the whole fixed text and each edit's before and after text from a `codex exec -s read-only` call.

#### Scenario: A Codex main fixes without write access

- **WHEN** a pass confirms two findings at `roles.main = codex`
- **THEN** one `codex exec -s read-only` call returns the whole fixed text, the loop holds that text, and no file changes

#### Scenario: An unusable Codex fix changes nothing

- **WHEN** that call fails, returns no whole text, or returns text its listed edits do not produce
- **THEN** the held text stays as it was and the confirmed findings stay unfixed

### Requirement: A prompt iteration needs no file

The verify step SHALL be `N/A` for `kind = prompt` and SHALL never count as failed.  The loop SHALL measure no artifact size for it and SHALL never reach `ARTIFACT BUDGET EXCEEDED`.

The stable finding key SHALL be the artifact-style key with `artifact_filename = "<prompt text>"`, the nearest enclosing heading or bold label as `section_heading`, or `"<no heading>"` when there is none, and the truncated summary.

#### Scenario: A rejected prompt finding is not confirmed again

- **WHEN** iteration 1 rejects a finding under `Key assumptions` and iteration 2 raises it with the same summary
- **THEN** both keys match and it is marked `REJECTED (carry-over)`

### Requirement: A prompt run returns its text and writes no marker

At `DONE` and at `ITERATION CAP REACHED` the terminal outcome SHALL carry the latest `promptText` beside `terminalState`, `reviewer`, `iterations`, `minSeverity` and `reviewTally`.

The loop SHALL write no marker and no other file in either `deferMarker` mode.  It SHALL leave the next command to the caller.

#### Scenario: A capped run still returns the fixed text

- **WHEN** the last allowed pass fixes one finding and leaves another open
- **THEN** the run ends at `ITERATION CAP REACHED` and returns the text with that fix, and the tally

#### Scenario: A standalone run writes nothing

- **WHEN** a `kind = prompt` run with `deferMarker = false` reaches `DONE`
- **THEN** no `stages/` file is written and the report names no next command

### Requirement: The terminal outcome lists the open findings

For `kind ∈ {artifact, brainstorm}` every terminal outcome SHALL carry `openFindings`: severity, location, description and suggested fix of each finding still open, or an empty list at `DONE`.  A failed verify of the last completed pass SHALL be listed with only the description `verify failed: <result>`.  A halt without a final-pass fix check SHALL also list that pass's fixes, marked `(fixed, not checked)`.  Both `deferMarker` modes SHALL return it, and it SHALL NOT enter the stage marker.

#### Scenario: A direct halt lists the unchecked fixes

- **WHEN** a size breach halts the run after a pass that fixed two findings and left none unfixed
- **THEN** `openFindings` lists both, each marked `(fixed, not checked)`
- **AND** the tally counts them as `fixed`, with `capped` at `0`

#### Scenario: A failed fix check lists only what it left open

- **WHEN** the last allowed pass fixes two findings and the fix check leaves one open
- **THEN** `openFindings` lists that one finding, without the mark

#### Scenario: A converged run lists nothing

- **WHEN** a run ends in `DONE`
- **THEN** `openFindings` is an empty list, even when the run fixed findings

#### Scenario: A failed verify is an open item

- **WHEN** a size halt ends a pass whose verify step failed
- **THEN** `openFindings` lists `verify failed: <result>`

#### Scenario: The marker keeps its format

- **WHEN** a standalone run halts with open findings and writes its stage marker
- **THEN** the run returns `openFindings`, and the marker has no such field

### Requirement: The extra review ends the run

The extra review SHALL be one more full iteration, exempt from the iteration cap, and always the last pass of its loop run.  It SHALL end at `DONE` when it confirms no in-scope finding, or when its fixes cause no size breach and the final-pass fix check leaves nothing open.  Every other result SHALL end at `ARTIFACT BUDGET EXCEEDED`, never at `ITERATION CAP REACHED`.

#### Scenario: A clean extra review converges

- **WHEN** the cap is 5, pass 3 starts the extra review, and that review confirms no in-scope finding
- **THEN** the run ends at `DONE` after pass 4, carrying `Converged on the extra review` in place of any final-round line

#### Scenario: The extra review's own fixes are checked

- **WHEN** the extra review fixes one finding, no artifact breaches, and the fix check reads the fix diff and leaves nothing open
- **THEN** the run ends at `DONE` carrying `Converged on the extra review`

#### Scenario: An open item halts the run, whatever the pass number

- **WHEN** the extra review runs as pass 5 of 5, and its fix check leaves a finding or a failed verify open
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED`, and the report names the extra review and its open items as the reason
- **AND** it recommends a split and starts none

#### Scenario: A second breach halts at once

- **WHEN** the extra review's fixes breach either size condition
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED` with no fix check and no second extra review

#### Scenario: A failed review call is not a pass

- **WHEN** pass 3 starts the extra review and its review call fails
- **THEN** the run ends at `ARTIFACT BUDGET EXCEEDED`, lists `review failed: <result>` in `openFindings`, and reports 3 iterations and 3 cycles

### Requirement: A size breach is repaired once before it halts the loop

On a size breach the loop SHALL trim every breaching document, at most once per run, and run the extra review if and only if the trim passes its checks.  It SHALL halt with no trim when the breach is on the extra review, or when the optional input `trimmedDocuments` names a breaching document.  An absent input SHALL count as empty.  All spec deltas SHALL count as one document, named `specs`.

#### Scenario: A growing brainstorm is trimmed and reviewed

- **WHEN** `brainstorm.md` grows for three rounds and its trim passes the checks
- **THEN** the extra review runs

#### Scenario: A breach on the extra review halts

- **WHEN** a fix on the extra review leaves a document breaching
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` and keeps the trimmed text

#### Scenario: A breach at a cap of one can still converge

- **WHEN** the cap is 1, pass 1 breaches, the trim passes its checks, and the extra review is clean
- **THEN** the loop ends `DONE` with 2 iterations and 2 cycles, carrying `Converged on the extra review after a size trim`

### Requirement: A size trim cuts only repeats and rationale, and records each edit

The party that carries out fixes SHALL trim only the breaching documents, in one separate call, and SHALL never remove a required fact.  The trim record SHALL hold each edit's file, before text and after text, in the conversation only.  It SHALL be incomplete when its edits do not turn the pre-trim text into the current text.  The extra review's reviewer SHALL receive it, and SHALL report a required fact the trim removed as a finding.

#### Scenario: A lost required fact is a finding

- **WHEN** the extra review's trim record shows a required fact cut from `design.md`
- **THEN** the review reports it as a finding

#### Scenario: Nothing could be cut

- **WHEN** a trim caused only by growth finds nothing to cut
- **THEN** the empty record is complete and the extra review still runs

### Requirement: A trim that misses the keyed budget is undone

When a trimmed document is still over its keyed budget, the trim failed or edited another document, or the record is incomplete, the loop SHALL write the pre-trim text back to every document, name any not restored, and halt at `ARTIFACT BUDGET EXCEEDED`.

#### Scenario: A trim that stays over budget is restored

- **WHEN** the trim takes `design.md` from 950 to 860 words against a budget of 800
- **THEN** the 950-word text is restored, no extra review runs, and `trimmedDocuments` is empty

#### Scenario: A failed restore is named

- **WHEN** one spec file still differs after the undo
- **THEN** the report names `specs` as not restored, and the halt stands

### Requirement: Growth on the extra review is compared with pre-trim sizes

The growth condition SHALL NOT read the sizes measured after a trim.

#### Scenario: A small fix after the trim is not growth

- **WHEN** a brainstorm measured 380, 400 and 430 words, was trimmed to 390, and a later fix makes it 395
- **THEN** it does not breach

### Requirement: The loop returns the documents it trimmed

For kinds `artifact` and `brainstorm`, every terminal outcome SHALL carry `trimmedDocuments`, in both `deferMarker` modes and never in the marker.  It SHALL name each document of this run's repair that was not restored, even when nothing was cut.  After a repair, the report SHALL give each document's word counts before and after, or say `restored` or `not restored`.

#### Scenario: A trimmed document is returned

- **WHEN** `design.md` was trimmed and the run ends without an undo
- **THEN** `trimmedDocuments` holds `design.md`

### Requirement: Dual-reviewer runs trim each document at most once

`/ptp:review-plan-full` and `ptp-review-brainstorm-full` SHALL pass the document names that Phase 1's loop returned as trimmed into the Phase 2 loop, as its already-trimmed input.  A missing list SHALL be passed as an empty one.  All other Phase 2 loop state SHALL start fresh.

#### Scenario: A document trimmed in Phase 1 breaches again in Phase 2

- **WHEN** Phase 1 trims `design.md` and ends `DONE`, and `design.md` then breaks the size check in Phase 2
- **THEN** Phase 2 does not trim it and runs no extra review for it
- **AND** the run ends in `PHASE 2 ARTIFACT BUDGET EXCEEDED`

#### Scenario: Another document can still be trimmed in Phase 2

- **WHEN** Phase 1 trimmed only `design.md`, and `tasks.md` breaks the size check in Phase 2
- **THEN** the Phase 2 loop may trim `tasks.md` under its own rules

#### Scenario: Rejected findings do not cross the gate

- **WHEN** Phase 1 rejected a finding and trimmed a document
- **THEN** Phase 2 receives the document name and not the rejected finding

#### Scenario: The names last for one run of one change

- **WHEN** one invocation reviews two changes, or a change is reviewed again later
- **THEN** each review run starts with no already-trimmed documents

### Requirement: A dual-reviewer budget halt carries its open findings

On `ARTIFACT BUDGET EXCEEDED` and `PHASE 2 ARTIFACT BUDGET EXCEEDED`, both orchestrators SHALL put the halted phase's halt reason, any documents it names, and its open findings in the report and the returned outcome.  An empty list SHALL show `None`, and a list the loop did not return SHALL show `unknown`.  When Phase 1 halted, both SHALL also carry `Second reviewer never ran: Phase 1 halted on the artifact budget.`

#### Scenario: Phase 1 halts with open findings

- **WHEN** Phase 1 ends in `ARTIFACT BUDGET EXCEEDED` with two open findings
- **THEN** the report and the returned outcome list both findings and carry the second-reviewer line

#### Scenario: Phase 2 halts with open findings

- **WHEN** Phase 2 ends in `ARTIFACT BUDGET EXCEEDED` with one open finding
- **THEN** the report and the returned outcome list that finding under `PHASE 2 ARTIFACT BUDGET EXCEEDED`, without the second-reviewer line

#### Scenario: The halt recommends a split and starts none

- **WHEN** either budget halt ends a run
- **THEN** the report recommends `/ptp:plan-multiple <change-id>`, and the run does not invoke it

#### Scenario: The stage marker keeps its format

- **WHEN** either budget halt ends a run
- **THEN** the one combined marker records `cap-reached`, with no field for trimmed names or open findings

### Requirement: The stage-record script computes the code fingerprint

Without `--update`, `scripts/ptp-stage-record.js write --kind code` SHALL compute the `fingerprint` for the passed change folder itself, right before it writes the record.  The result SHALL be the one that "The code review-convergence marker carries a content fingerprint" defines.

The script SHALL refuse a fingerprint from its caller and then write nothing.  With `--update` it SHALL keep the recorded fingerprint, or its absence, unchanged.

#### Scenario: A code record is written

- **WHEN** the script writes a code record without `--update`, in a repository where every input can be computed
- **THEN** the record holds a version 2 `fingerprint`, equal to the one the commands of that requirement give for the same files

#### Scenario: Nothing changed between two writes

- **WHEN** the script writes the code record of an active change twice, in a repository that tracks `openspec/`, and nothing but that record changed in between
- **THEN** both records hold the same `value`

#### Scenario: The workspace sits below the repository root

- **WHEN** the passed folder is `products/a/openspec/changes/<change-id>` and git does not ignore it
- **THEN** no path under its `stages/` folder is in the footprint

#### Scenario: The caller passes a fingerprint

- **WHEN** the fields on stdin hold a `fingerprint`
- **THEN** the script exits non-zero with a one-line reason and leaves any old record as it was

#### Scenario: An update after an edit

- **WHEN** a reviewed file changed after the record was written, and the script then runs with `--update`
- **THEN** the record still holds the fingerprint of the first write

### Requirement: The number of changed paths does not limit the fingerprint

The script SHALL compute the fingerprint for a path set that is longer than the command-line limit of the operating system.

For the scoped tracked diff it MAY use other path arguments than one `:(literal)` argument per recorded path.  This is the only exception to the invocation rules of "The code review-convergence marker carries a content fingerprint".  The bytes it hashes SHALL be those of the invocation defined there.

#### Scenario: More paths than one command line can hold

- **WHEN** the changed tracked paths together are longer than 32,767 characters
- **THEN** the record holds a fingerprint that lists every one of them

#### Scenario: A configured file order

- **WHEN** the git setting `diff.orderFile` changes the order of files in a diff
- **THEN** the tracked digest is that of one call in the configured order

### Requirement: The script leaves out a fingerprint it cannot compute

When any fingerprint input cannot be computed, the script SHALL write the code record without the `fingerprint` field, print one line that says so with the reason, and exit `0`.

#### Scenario: No git

- **WHEN** git is not on the path, or the passed folder is in no git repository
- **THEN** the record is written without `fingerprint`, one line gives the reason, and the exit code is `0`

#### Scenario: A path that JSON cannot hold

- **WHEN** a changed path holds an LF byte or is not valid UTF-8
- **THEN** the record is written without `fingerprint`, and the reason still fits on one line

#### Scenario: The path list changes during the run

- **WHEN** the list of changed tracked paths after the scoped diff differs from the recorded one
- **THEN** the record is written without `fingerprint`, and one line gives the reason

### Requirement: Review records are written only by the stage-record script

Every writer of `stages/brainstorm.json`, `stages/plan.json` or `stages/code.json` SHALL write it with `node scripts/ptp-stage-record.js write`.

It SHALL pass only the fields it decides, and SHALL NOT pass `kind`, `timestamp` or `fingerprint` as fields.  It SHALL NOT write the file in any other way, also not after a failed run.

#### Scenario: A loop run passes only its outcome

- **WHEN** a standalone code loop converges
- **THEN** it runs `write --kind code` with `terminalState`, `gateState`, `reviewers`, `iterations`, `minSeverity`, and `dispatch` and `reviewTally` when known
- **AND** `kind`, `timestamp` and `fingerprint` come from the script

#### Scenario: The run is made after the last fix

- **WHEN** a code review fixed findings in its last pass
- **THEN** its record is written after the last fix edit and its verification, so the fingerprint describes the reviewed state

#### Scenario: A failed run is reported only

- **WHEN** the script exits non-zero at the end of a review
- **THEN** the report gives the script's reason, the review keeps its result, and an older record stays as it was
- **AND** the writer does not create the file by hand or with a script of its own

#### Scenario: Two reviewers still make one record

- **WHEN** a dual-reviewer run ends, also at a Phase 1 cap
- **THEN** the script is run once, for the combined record

#### Scenario: Codex plays main and Phase 1 caps

- **WHEN** a dual-reviewer run under `roles.main=codex` ends at a Phase 1 cap
- **THEN** the record has `reviewers: ["ptp"]`, and the main phase's `dispatch` and `reviewTally` entries stand under `ptp` with unchanged values

### Requirement: A failed recheck changes only the outcome of the plan record

After a failed recheck, the outer session SHALL run the stage-record script with `--update`, passing only `terminalState: "cap-reached"`.

When the script reports that no usable record exists, the outer session SHALL write a whole `cap-reached` record.  Any other failure SHALL only be reported.

#### Scenario: The fields of the full review survive

- **WHEN** a slice's plan record says `converged` with two reviewers and its recheck fails
- **THEN** the record says `cap-reached` with a new timestamp, and every other field is as the full review wrote it

#### Scenario: No usable record

- **WHEN** the slice has no plan record, or one that is not usable
- **THEN** a whole record is written with `reviewers: ["ptp"]`, `iterations: 1` and `minSeverity: "low"`

#### Scenario: Another failure writes nothing

- **WHEN** the update fails for any other reason, such as a read-only folder
- **THEN** the failure is reported, no whole record is written, and the recheck result stays the same
