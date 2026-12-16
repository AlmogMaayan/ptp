## MODIFIED Requirements

### Requirement: Review-loop writes a per-kind review-convergence marker at its terminal states

The `ptp-review-loop` skill SHALL, at each of its two terminal states, write a small durable JSON marker
recording the review's convergence outcome, for **every** kind — `brainstorm`, `artifact`, `prd`, and
`code`.

For `kind ∈ {brainstorm, artifact, code}` the marker SHALL be written under
`openspec/changes/<change-id>/stages/`, a subfolder sibling to `specs/`, with one file per review
kind: `kind = brainstorm` → `stages/brainstorm.json`, `kind = artifact` → `stages/plan.json`,
`kind = code` → `stages/code.json`.

For `kind = prd` — which is epic-scoped, anchored to the epic's lowest-numbered story — the marker
SHALL be written to `openspec/changes/<id>/stages/prd.json` (the `stages/` subfolder created on demand
under the change folder, a sibling of `stages/brainstorm.json`, `stages/plan.json`, and
`stages/code.json`), with its `kind` field recorded as `"prd"`. No `/ptp:status` column is required to
exist for the `prd` or the `code` marker to be written. No separate epic-scoped
`openspec/prds/reviews/` location is used.

At the `DONE` terminal state the marker's `terminalState` SHALL be `"converged"`; at the
`ITERATION CAP REACHED` terminal state it SHALL be `"cap-reached"`. The marker SHALL record: `kind`
(`"brainstorm"`, `"plan"`, `"prd"`, or `"code"`), `terminalState` (`"converged"` or `"cap-reached"`),
`reviewers` (the reviewer(s) that actually ran, a subset of `["ptp","codex"]`), `iterations` (the
iteration count of the last phase that ran), `minSeverity` (the effective resolved severity threshold of
the run that produced the marker — one of `"low"`, `"medium"`, `"high"`, `"critical"`, in lowercase
canonical form, never the raw config text), and `timestamp` (an ISO-8601 UTC instant). A `kind = code`
marker SHALL additionally record `gateState` and, when it can be computed, `fingerprint` — both defined
by the code-marker fingerprint requirement below and neither written for any other kind. The
`minSeverity` field SHALL be purely additive: **any** reader that consumes it SHALL read an absent field
as `"low"`, so pre-existing markers remain valid and require no migration. No reader is required to
*start* consuming the field: the `/ptp:status` review columns key only on `kind`, `terminalState`,
`reviewers`, and `iterations`, and SHALL continue to work unchanged against markers both with and
without `minSeverity` — their existing optional-field tolerance already ignores fields they do not key
on, and their existing rule that a marker's `kind` must match the row being read means a
`kind: "code"` marker SHALL NOT be rendered by any existing `/ptp:status` row. A re-review SHALL, on a
successful write, overwrite the same per-kind file (last-write-wins); if a re-review's write fails the
prior marker SHALL remain intact (the accepted staleness case). To guarantee that intact-on-failure
property, the marker SHALL be written atomically — serialized to a uniquely named temporary file in the
SAME `stages/` directory and, only after the complete write succeeds, used to replace the live marker
file via a replace-if-exists rename (the existing destination SHALL NOT cause the replace to fail). On
any write or replace failure the temporary file SHALL be cleaned up and the live marker left untouched,
so a partial or failed write never truncates or corrupts the existing marker.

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
use the same atomic write-temp-then-rename protocol so that a failed write never truncates or corrupts
an existing marker. The marker SHALL be the loop's only durable on-disk side effect beyond the artifact
edits it already makes; the existing rule that loop control state (`iteration`, `rejected_findings`,
`per_iteration_summary`) is NEVER persisted SHALL remain in force and SHALL NOT be read as forbidding
this terminal marker. The marker placement SHALL NOT break `openspec validate --strict` or
`openspec archive`, and `openspec archive` SHALL carry the `openspec/changes/<change-id>/stages/`
folder and its marker files along with the archived change (it SHALL NOT drop or reject them as
unrecognized artifacts); the `openspec/changes/<id>/stages/prd.json` marker for `kind = prd` lives
inside the anchor change folder and is carried along when that change is archived. A failure to write the
marker SHALL be reported but
SHALL NOT change the terminal state the loop already reached. The existing `artifact`, `brainstorm`, and
`prd` kind behaviors (dispatch, fix pass, verification, stable key, iteration cap) SHALL be unchanged,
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

#### Scenario: PRD kind writes a change-folder marker

- **WHEN** the loop reaches either terminal state for `kind = prd`
- **THEN** it writes `openspec/changes/<id>/stages/prd.json` (under the change folder of the epic's lowest-numbered story, alongside `stages/brainstorm.json`, `stages/plan.json`, and `stages/code.json`), with `kind: "prd"`, the terminal state, the reviewer(s) that ran, the iteration count, the effective `minSeverity`, and an ISO-8601 UTC timestamp, using the same atomic write-temp-then-rename protocol; the `openspec/changes/<id>/stages/` subfolder is created on demand

#### Scenario: Code kind writes a code marker

- **WHEN** the loop reaches either terminal state for `kind = code`
- **THEN** it writes `openspec/changes/<change-id>/stages/code.json` with `kind: "code"`, the terminal state, a `gateState`, the reviewer(s) that ran, the iteration count, the effective `minSeverity`, an ISO-8601 UTC timestamp, and — when it can be computed — a `fingerprint`, using the same atomic write-temp-then-rename protocol, and its existing terminal report is otherwise unchanged

#### Scenario: An existing status row ignores a code marker

- **WHEN** `/ptp:status` reads the brainstorm-review or plan-review row for a change whose folder contains `stages/code.json`
- **THEN** the `kind: "code"` marker matches no row being read and is not rendered by any existing row, and no `/ptp:status` column is added by this change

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
