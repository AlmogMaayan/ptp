# review-loop Specification — delta for 0021_01_prd-review-and-loop

## MODIFIED Requirements

### Requirement: Review-loop supports a brainstorm kind

The `ptp-review-loop` skill SHALL accept `kind = brainstorm` and `kind = prd` in addition to `code` and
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

For `kind = prd` the skill SHALL, parallel to `kind = brainstorm` but **epic-scoped**: (1) receive from
the caller a resolved **epic** and the **PRD file path** `openspec/changes/<id>/prd.md` (where `<id>`
is the epic's lowest-numbered story, resolved by scanning active + archived changes per `ptp-prd`) in
place of a change folder, and treat the existence of the PRD file as a Critical finding handled inside
the review pass rather than an abort precondition; (2) dispatch the review pass to
`reviewer = superpowers` (the `ptp-review-prd` rubric applied inline over the resolved PRD file) or
`reviewer = codex` (the `codex-review-plan.md` closed-book protocol retargeted to the PRD file, piped
to `codex exec -s read-only` over stdin, Codex running no commands); (3) fix confirmed findings by
minimal targeted edits to the PRD file and SHALL NOT regenerate the PRD via `/ptp:prd`; (4) run NO
`openspec validate` as verification — verification is N/A because a PRD precedes any proposal or spec
delta — and report `verify = N/A (PRD precedes any spec)` in the per-iteration summary; and (5) compute
the stable finding key using the artifact-style key with `artifact_filename = "prd.md"` (the constant
PRD basename; the missing-PRD Critical using the sentinel `section_heading = "<missing file>"`). Its
`DONE` terminal report SHALL recommend `/ptp:plan <change-id>`.

The `brainstorm` and `prd` kinds SHALL reach the same `DONE` and `ITERATION CAP REACHED` terminal states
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

#### Scenario: PRD kind dispatches to the PRD reviewers over the change-folder PRD file

- **WHEN** the loop runs with `kind = prd` and `reviewer = codex`
- **THEN** the caller passes the resolved epic and the PRD file path `openspec/changes/<id>/prd.md`, and the review pass runs the `codex-review-plan.md` closed-book protocol retargeted to that PRD file with NO `openspec validate`, piping the self-contained prompt to `codex exec -s read-only` over stdin with Codex running no commands; with `reviewer = superpowers` it applies the `ptp-review-prd` rubric inline over the PRD file

#### Scenario: PRD kind verification is N/A and fixes the PRD without regenerating

- **WHEN** the loop runs the verify and fix steps for `kind = prd`
- **THEN** it runs NO `openspec validate` and records `verify = N/A (PRD precedes any spec)`, and it fixes confirmed findings by minimal targeted edits to the PRD file without regenerating it via `/ptp:prd`

#### Scenario: PRD kind uses an artifact-style stable key on the constant PRD basename

- **WHEN** the loop computes a stable finding key for `kind = prd`
- **THEN** it uses the artifact-style key with `artifact_filename = "prd.md"` (the constant PRD basename; the missing-PRD Critical using the sentinel `section_heading = "<missing file>"`), so findings deduplicate across iterations as section headings renumber

#### Scenario: Missing PRD is an unfixable Critical, not an abort precondition

- **WHEN** the loop runs with `kind = prd` and no `openspec/changes/<id>/prd.md` exists for the epic
- **THEN** the missing PRD is recorded as a Critical finding inside the review pass (not a caller abort precondition); the loop cannot fix it and terminates at the iteration-cap backstop with the open Critical finding

#### Scenario: Existing kinds are unaffected

- **WHEN** the loop runs with `kind = code` or `kind = artifact`
- **THEN** its dispatch, fix-pass, verification (`tests/lint/typecheck` for code; `npx -y openspec validate <change-id> --strict` for artifact), and stable-key behavior are unchanged by the addition of the `brainstorm` and `prd` kinds

### Requirement: Review-loop writes a per-kind review-convergence marker at its terminal states

The `ptp-review-loop` skill SHALL, at each of its two terminal states, write a small durable JSON marker
recording the review's convergence outcome, for `kind ∈ {brainstorm, artifact, prd}` only. For
`kind = code` the loop SHALL write NO marker (there is no code-review column to feed).

For `kind ∈ {brainstorm, artifact}` the marker SHALL be written under
`openspec/changes/<change-id>/reviews/`, a subfolder sibling to `specs/`, with one file per review
column: `kind = brainstorm` → `reviews/brainstorm.json`, `kind = artifact` → `reviews/plan.json`.

For `kind = prd` — which is epic-scoped, anchored to the epic's lowest-numbered story — the marker
SHALL be written to `openspec/changes/<id>/reviews/prd.json` (the `reviews/` subfolder created on demand
under the change folder, a sibling of `reviews/brainstorm.json` and `reviews/plan.json`), with its
`kind` field recorded as `"prd"`. No `/ptp:status` column is required to exist for the `prd` marker to
be written. No separate epic-scoped `openspec/prds/reviews/` location is used.

At the `DONE` terminal state the marker's `terminalState` SHALL be `"converged"`; at the
`ITERATION CAP REACHED` terminal state it SHALL be `"cap-reached"`. The marker SHALL record: `kind`
(`"brainstorm"`, `"plan"`, or `"prd"`), `terminalState` (`"converged"` or `"cap-reached"`), `reviewers`
(the reviewer(s) that actually ran, a subset of `["superpowers","codex"]`), `iterations` (the iteration
count of the last phase that ran), and `timestamp` (an ISO-8601 UTC instant). A re-review SHALL, on a
successful write, overwrite the same per-kind file (last-write-wins); if a re-review's write fails the
prior marker SHALL remain intact (the accepted staleness case). To guarantee that intact-on-failure
property, the marker SHALL be written atomically — serialized to a uniquely named temporary file in the
SAME `reviews/` directory and, only after the complete write succeeds, used to replace the live marker
file via a replace-if-exists rename (the existing destination SHALL NOT cause the replace to fail). On
any write or replace failure the temporary file SHALL be cleaned up and the live marker left untouched,
so a partial or failed write never truncates or corrupts the existing marker.

When the loop runs as a phase of a `-full` orchestrator it SHALL be invoked with a `deferMarker` signal
and SHALL NOT write the marker itself — it SHALL instead return its terminal outcome (`terminalState`,
reviewer, `iterations`) to the orchestrator, which performs exactly one combined marker write after the
whole `-full` run resolves (so a `-full` run never leaves a provisional single-reviewer marker on disk).
A standalone `-loop` run writes its single-reviewer marker directly. Every writer of the marker — the
standalone `-loop` run, the `-full` orchestrator's single combined write, and `/ptp:review-fix` — SHALL
use the same atomic write-temp-then-rename protocol so that a failed write never truncates or corrupts
an existing marker. The marker SHALL be the loop's only durable on-disk side effect beyond the artifact
edits it already makes; the existing rule that loop control state (`iteration`, `rejected_findings`,
`per_iteration_summary`) is NEVER persisted SHALL remain in force and SHALL NOT be read as forbidding
this terminal marker. The marker placement SHALL NOT break `openspec validate --strict` or
`openspec archive`, and `openspec archive` SHALL carry the `openspec/changes/<change-id>/reviews/`
folder and its marker files along with the archived change (it SHALL NOT drop or reject them as
unrecognized artifacts); the `openspec/changes/<id>/reviews/prd.json` marker for `kind = prd` lives
inside the anchor change folder and is carried along when that change is archived. A failure to write the
marker SHALL be reported but
SHALL NOT change the terminal state the loop already reached. The existing `code`, `artifact`, and
`brainstorm` kind behaviors (dispatch, fix pass, verification, stable key, convergence semantics,
iteration cap) SHALL otherwise be unchanged.

`/ptp:review-fix` does NOT drive this loop — it performs a single confirm→fix→verify pass over a frozen
finding set — but it SHALL stamp the same per-kind marker using the same schema and location, mapped to
its loop-less pass: `kind` from the frozen review (a frozen code review writes NO marker); `reviewers` =
the frozen review's reviewer(s) (never a synthesized combined set); `terminalState` = `"converged"` ONLY
when the post-fix verification is fully clean (including the all-findings-`REJECTED` no-op outcome) and
`"cap-reached"` in every other (non-clean) post-fix outcome — whether CONFIRMED findings remain unfixed
OR all findings were applied but the post-fix verification is still not clean; `iterations` = `1`.
`/ptp:review-fix` runs no loop and hits no iteration cap.

#### Scenario: DONE writes a converged marker

- **WHEN** the loop reaches the `DONE` terminal state for `kind = brainstorm`
- **THEN** it writes `openspec/changes/<change-id>/reviews/brainstorm.json` with `terminalState: "converged"`, `reviewers` set to the reviewer(s) that ran, `iterations` set to the final iteration count, and an ISO-8601 UTC `timestamp`

#### Scenario: ITERATION CAP REACHED writes a cap-reached marker

- **WHEN** the loop reaches the `ITERATION CAP REACHED` terminal state for `kind = artifact`
- **THEN** it writes `openspec/changes/<change-id>/reviews/plan.json` with `terminalState: "cap-reached"` and the same `kind` / `reviewers` / `iterations` / `timestamp` fields

#### Scenario: PRD kind writes a change-folder marker

- **WHEN** the loop reaches either terminal state for `kind = prd`
- **THEN** it writes `openspec/changes/<id>/reviews/prd.json` (under the change folder of the epic's lowest-numbered story, alongside `reviews/brainstorm.json` and `reviews/plan.json`), with `kind: "prd"`, the terminal state, the reviewer(s) that ran, the iteration count, and an ISO-8601 UTC timestamp, using the same atomic write-temp-then-rename protocol; the `openspec/changes/<id>/reviews/` subfolder is created on demand

#### Scenario: Code kind writes no review-column marker

- **WHEN** the loop reaches either terminal state for `kind = code`
- **THEN** it writes NO marker file (there is no code-review column in `/ptp:status`) and its existing terminal report is unchanged

#### Scenario: Dual-reviewer combined marker records both reviewers

- **WHEN** a dual-reviewer `-full` run completes with Phase 1 (`superpowers`) converged and Phase 2 (`codex`) having run
- **THEN** the per-kind marker's `reviewers` is `["superpowers","codex"]`, its `terminalState` reflects the last phase that ran, and `iterations` is that last phase's count; **WHEN** Phase 2 did not run (Phase 1 capped, or Codex skipped by mode) the marker's `reviewers` is `["superpowers"]`

#### Scenario: Combined marker is written once by the orchestrator, never under-reporting reviewers

- **WHEN** a dual-reviewer `-full` run drives its phase loops with `deferMarker = true`
- **THEN** no phase writes the marker itself; the orchestrator performs exactly one marker write after the run resolves, recording `reviewers` as the union of phases that ran (`["superpowers","codex"]` when Phase 2 ran); because there is never a provisional per-phase marker on disk, a failure of that single write — on a first review — leaves no marker (status falls back) rather than a fabricated single-reviewer marker (on a re-review a failed overwrite leaves the prior run's real marker, which is the accepted staleness case, not a fabricated partial)

#### Scenario: Re-review overwrites the prior marker on a successful write

- **WHEN** a loop terminates for a `kind` whose marker file already exists and the marker write succeeds
- **THEN** the file is overwritten with the latest marker (last-write-wins), so it reflects the most recent terminal state

#### Scenario: A failed re-review overwrite leaves the prior marker intact

- **WHEN** a loop (or `-full` orchestrator) terminates for a `kind` whose marker file already exists but the marker write fails (e.g. read-only FS)
- **THEN** the failure is reported and does not change the terminal state the loop reached, and the prior run's marker remains on disk unchanged (the accepted staleness case; there is no freshness/expiry mechanism)

#### Scenario: review-fix stamps a marker for its single pass

- **WHEN** `/ptp:review-fix` finishes fixing the frozen findings of a latest **artifact** review by `codex` and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `reviews/plan.json` with `terminalState: "converged"`, `reviewers: ["codex"]`, `iterations: 1`, and a `timestamp`; **WHEN** instead one or more CONFIRMED findings remained unfixed, OR all findings were applied but the post-fix verification is still not clean, it writes `terminalState: "cap-reached"`; **WHEN** the frozen review was a **code** review it writes NO marker

#### Scenario: review-fix all-REJECTED no-op stamps converged

- **WHEN** `/ptp:review-fix` processes a frozen **artifact** review whose findings are ALL `REJECTED` (it fixes nothing) and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `reviews/plan.json` with `terminalState: "converged"`, `reviewers` set to the frozen review's reviewer(s), and `iterations: 1` — the artifact is clean as-reviewed, so the no-op is a converged outcome

#### Scenario: Marker placement does not break OpenSpec

- **WHEN** a `reviews/<kind>.json` marker exists under a change folder
- **THEN** `npx -y openspec validate <change-id> --strict` still passes and `openspec archive <change-id>` still succeeds AND carries the `reviews/` folder and its marker files along with the archived change (it does not drop or reject them), because `reviews/` is a sibling of `specs/` and is not an OpenSpec artifact
