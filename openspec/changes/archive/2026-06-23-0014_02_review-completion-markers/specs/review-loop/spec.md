# review-loop Specification (delta)

This delta ADDs a requirement to the existing `review-loop` capability (the `ptp-review-loop` shared
skill): at its terminal states the loop writes a small durable per-kind review-convergence marker under
`openspec/changes/<id>/reviews/`. The existing `review.maxIterations` and `brainstorm`-kind requirements
are unaffected.

## ADDED Requirements

### Requirement: Review-loop writes a per-kind review-convergence marker at its terminal states

The `ptp-review-loop` skill SHALL, at each of its two terminal states, write a small durable JSON marker
recording the review's convergence outcome, for `kind ∈ {brainstorm, artifact}` only. For `kind = code`
the loop SHALL write NO marker (there is no code-review column to feed). The marker SHALL be written under
`openspec/changes/<change-id>/reviews/`, a subfolder sibling to `specs/`, with one file per review column:
`kind = brainstorm` → `reviews/brainstorm.json`, `kind = artifact` → `reviews/plan.json`. At the `DONE`
terminal state the marker's `terminalState` SHALL be `"converged"`; at the `ITERATION CAP REACHED`
terminal state it SHALL be `"cap-reached"`. The marker SHALL record: `kind` (`"brainstorm"` or `"plan"`),
`terminalState` (`"converged"` or `"cap-reached"`), `reviewers` (the reviewer(s) that actually ran, a
subset of `["superpowers","codex"]`), `iterations` (the iteration count of the last phase that ran), and
`timestamp` (an ISO-8601 UTC instant). A re-review SHALL, on a successful write, overwrite the same per-kind file
(last-write-wins); if a re-review's write fails the prior marker SHALL remain intact (the accepted
staleness case). To guarantee that intact-on-failure property, the marker SHALL be written atomically —
serialized to a uniquely named temporary file in the SAME `reviews/` directory and, only after the complete
write succeeds, used to replace `reviews/<kind>.json` via a replace-if-exists rename (the existing
destination SHALL NOT cause the replace to fail). On any write or replace failure the temporary file SHALL
be cleaned up and the live marker left untouched, so a partial or failed write never truncates or corrupts
the existing marker. When the loop runs as a phase of a `-full` orchestrator it SHALL be invoked with a
`deferMarker` signal and SHALL NOT write the marker itself — it SHALL instead return its terminal outcome
(`terminalState`, reviewer, `iterations`) to the orchestrator, which performs exactly one combined marker
write after the whole `-full` run resolves (so a `-full` run never leaves a provisional single-reviewer
marker on disk). A standalone `-loop` run writes its single-reviewer marker directly. Every writer of the marker — the standalone `-loop` run, the `-full` orchestrator's single combined write, and `/ptp:review-fix` — SHALL use the same atomic write-temp-then-rename protocol so that a failed write never truncates or corrupts an existing marker. The marker SHALL be the loop's only durable on-disk side effect beyond the artifact
edits it already makes; the existing rule that loop control state (`iteration`, `rejected_findings`,
`per_iteration_summary`) is NEVER persisted SHALL remain in force and SHALL NOT be read as forbidding this
terminal marker. The marker placement SHALL NOT break `openspec validate --strict` or `openspec archive`, and `openspec archive` SHALL carry the `reviews/` folder and its marker files along with the archived change (it SHALL NOT drop or reject them as unrecognized artifacts).
A failure to write the marker SHALL be reported but SHALL NOT change the terminal state the loop already
reached. The existing `code`, `artifact`, and `brainstorm` kind behaviors (dispatch, fix pass,
verification, stable key, convergence semantics, iteration cap) SHALL otherwise be unchanged.

`/ptp:review-fix` does NOT drive this loop — it performs a single confirm→fix→verify pass over a frozen
finding set — but it SHALL stamp the same per-kind marker using the same schema and location, mapped to
its loop-less pass: `kind` from the frozen review (a frozen code review writes NO marker); `reviewers` =
the frozen review's reviewer(s) (never a synthesized combined set); `terminalState` = `"converged"` ONLY when
the post-fix verification is fully clean (including the all-findings-`REJECTED` no-op outcome) and
`"cap-reached"` in every other (non-clean) post-fix outcome — whether CONFIRMED findings remain unfixed OR
all findings were applied but the post-fix verification is still not clean; `iterations` = `1`.
`/ptp:review-fix` runs no loop and hits no iteration cap.

#### Scenario: DONE writes a converged marker

- **WHEN** the loop reaches the `DONE` terminal state for `kind = brainstorm`
- **THEN** it writes `openspec/changes/<change-id>/reviews/brainstorm.json` with `terminalState: "converged"`, `reviewers` set to the reviewer(s) that ran, `iterations` set to the final iteration count, and an ISO-8601 UTC `timestamp`

#### Scenario: ITERATION CAP REACHED writes a cap-reached marker

- **WHEN** the loop reaches the `ITERATION CAP REACHED` terminal state for `kind = artifact`
- **THEN** it writes `openspec/changes/<change-id>/reviews/plan.json` with `terminalState: "cap-reached"` and the same `kind` / `reviewers` / `iterations` / `timestamp` fields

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

- **WHEN** a loop terminates for a `kind` whose `reviews/<kind>.json` already exists and the marker write succeeds
- **THEN** the file is overwritten with the latest marker (last-write-wins), so it reflects the most recent terminal state

#### Scenario: A failed re-review overwrite leaves the prior marker intact

- **WHEN** a loop (or `-full` orchestrator) terminates for a `kind` whose `reviews/<kind>.json` already exists but the marker write fails (e.g. read-only FS)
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
