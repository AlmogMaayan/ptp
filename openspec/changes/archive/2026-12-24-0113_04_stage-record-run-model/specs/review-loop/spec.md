## MODIFIED Requirements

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
