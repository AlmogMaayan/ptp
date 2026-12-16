# review-loop Specification Delta

## ADDED Requirements

### Requirement: Review-loop convergence threshold resolved from review.minSeverity

The review/codex loop protocol (the `ptp-review-loop` skill) SHALL resolve a minimum severity
threshold (`MIN_SEVERITY`) from layered ptp config under the key `review.minSeverity`, with the JSON
shape `{ "review": { "minSeverity": "<enum>" } }`. Resolution SHALL read the global config
(`~/.claude/ptp/config.json`) and then the project config (`<repo>/.claude/ptp/config.json`), with the
project value overriding the global value key-by-key — the identical two files and precedence already
used to resolve `review.maxIterations`. The valid domain SHALL be the four values `low`, `medium`,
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

- **WHEN** neither the global nor the project config file exists, or neither defines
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
  `/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`, the `ptp-review-loop` skill
  description, `skills/ptp/SKILL.md`, or `README.md`
- **THEN** none of them describes the loop as resolving findings "at all severities"; each instead
  names the configured `review.minSeverity` floor and its `low` default (= every severity)

#### Scenario: Orchestrator prose defers the threshold rule to the loop

- **WHEN** a reader consults a `-full` review orchestrator — `commands/review-full.md`,
  `commands/review-plan-full.md`, `commands/review-brainstorm-full.md`,
  `commands/review-prd-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, or
  `skills/ptp-review-prd-full/SKILL.md`
- **THEN** each describes a phase as converging on findings **at or above** the configured threshold,
  with below-threshold findings reported, and does NOT restate the partition rule, the domain, or the
  default — those live in `ptp-review-loop`, which the orchestrators delegate to

## MODIFIED Requirements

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
count of the last phase that ran), `minSeverity` (the effective resolved severity threshold of the run
that produced the marker — one of `"low"`, `"medium"`, `"high"`, `"critical"`, in lowercase canonical
form, never the raw config text), and `timestamp` (an ISO-8601 UTC instant). The `minSeverity` field
SHALL be purely additive: **any** reader that consumes it SHALL read an absent field as `"low"`, so
pre-existing markers remain valid and require no migration. No reader is required to *start* consuming
the field: the sole marker reader today, the `/ptp:status` review columns, keys only on `kind`,
`terminalState`, `reviewers`, and `iterations`, and SHALL continue to work unchanged against markers
both with and without `minSeverity` — its existing optional-field tolerance already ignores fields it
does not key on. This requirement therefore adds no reader-side work; it binds the interpretation of
the field for whichever consumer reads it first. A re-review SHALL, on a
successful write, overwrite the same per-kind file (last-write-wins); if a re-review's write fails the
prior marker SHALL remain intact (the accepted staleness case). To guarantee that intact-on-failure
property, the marker SHALL be written atomically — serialized to a uniquely named temporary file in the
SAME `reviews/` directory and, only after the complete write succeeds, used to replace the live marker
file via a replace-if-exists rename (the existing destination SHALL NOT cause the replace to fail). On
any write or replace failure the temporary file SHALL be cleaned up and the live marker left untouched,
so a partial or failed write never truncates or corrupts the existing marker.

When the loop runs as a phase of a `-full` orchestrator it SHALL be invoked with a `deferMarker` signal
and SHALL NOT write the marker itself — it SHALL instead return its terminal outcome (`terminalState`,
reviewer, `iterations`, `minSeverity`) to the orchestrator, which performs exactly one combined marker
write after the whole `-full` run resolves (so a `-full` run never leaves a provisional single-reviewer
marker on disk). The combined marker's `minSeverity` SHALL be the threshold used by the last phase that
ran, the same rule already applied to `iterations`.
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
`brainstorm` kind behaviors (dispatch, fix pass, verification, stable key, iteration cap) SHALL
otherwise be unchanged, and convergence semantics SHALL be unchanged except for the severity-threshold
scoping defined by the `review.minSeverity` requirement.

`/ptp:review-fix` does NOT drive this loop — it performs a single confirm→fix→verify pass over a frozen
finding set — but it SHALL stamp the same per-kind marker using the same schema and location, mapped to
its loop-less pass: `kind` from the frozen review (a frozen code review writes NO marker); `reviewers` =
the frozen review's reviewer(s) (never a synthesized combined set); `terminalState` = `"converged"` ONLY
when the post-fix verification is fully clean (including the all-findings-`REJECTED` no-op outcome) and
`"cap-reached"` in every other (non-clean) post-fix outcome — whether CONFIRMED findings remain unfixed
OR all findings were applied but the post-fix verification is still not clean; `iterations` = `1`;
`minSeverity` = `"low"`, because `/ptp:review-fix` fixes every CONFIRMED finding in its frozen set
without applying a severity floor. `/ptp:review-fix` runs no loop and hits no iteration cap.

#### Scenario: DONE writes a converged marker

- **WHEN** the loop reaches the `DONE` terminal state for `kind = brainstorm`
- **THEN** it writes `openspec/changes/<change-id>/reviews/brainstorm.json` with `terminalState: "converged"`, `reviewers` set to the reviewer(s) that ran, `iterations` set to the final iteration count, `minSeverity` set to the effective resolved threshold, and an ISO-8601 UTC `timestamp`

#### Scenario: ITERATION CAP REACHED writes a cap-reached marker

- **WHEN** the loop reaches the `ITERATION CAP REACHED` terminal state for `kind = artifact`
- **THEN** it writes `openspec/changes/<change-id>/reviews/plan.json` with `terminalState: "cap-reached"` and the same `kind` / `reviewers` / `iterations` / `minSeverity` / `timestamp` fields

#### Scenario: Marker records the effective severity threshold

- **WHEN** a loop run resolves `review.minSeverity` to `high` and terminates for `kind = artifact`
- **THEN** the written `reviews/plan.json` carries `"minSeverity": "high"`, so a later reader of the change (including an archived one) can tell that `converged` meant "clean at High and above" rather than "clean at every severity"

#### Scenario: A marker without minSeverity reads as low

- **WHEN** a reader encounters a `reviews/<kind>.json` marker written before this change, with no `minSeverity` field
- **THEN** the absent field is read as `"low"` and the marker remains valid — no migration, rewrite, or version bump is required; and `/ptp:status`, which does not key on `minSeverity` at all, renders such a marker exactly as it does today, so no reader-side change is part of this slice

#### Scenario: PRD kind writes a change-folder marker

- **WHEN** the loop reaches either terminal state for `kind = prd`
- **THEN** it writes `openspec/changes/<id>/reviews/prd.json` (under the change folder of the epic's lowest-numbered story, alongside `reviews/brainstorm.json` and `reviews/plan.json`), with `kind: "prd"`, the terminal state, the reviewer(s) that ran, the iteration count, the effective `minSeverity`, and an ISO-8601 UTC timestamp, using the same atomic write-temp-then-rename protocol; the `openspec/changes/<id>/reviews/` subfolder is created on demand

#### Scenario: Code kind writes no review-column marker

- **WHEN** the loop reaches either terminal state for `kind = code`
- **THEN** it writes NO marker file (there is no code-review column in `/ptp:status`) and its existing terminal report is unchanged apart from the below-threshold reporting required of every kind

#### Scenario: Dual-reviewer combined marker records both reviewers

- **WHEN** a dual-reviewer `-full` run completes with Phase 1 (`superpowers`) converged and Phase 2 (`codex`) having run
- **THEN** the per-kind marker's `reviewers` is `["superpowers","codex"]`, its `terminalState` reflects the last phase that ran, and `iterations` and `minSeverity` are that last phase's count and threshold; **WHEN** Phase 2 did not run (Phase 1 capped, or Codex skipped by mode) the marker's `reviewers` is `["superpowers"]`

#### Scenario: Combined marker is written once by the orchestrator, never under-reporting reviewers

- **WHEN** a dual-reviewer `-full` run drives its phase loops with `deferMarker = true`
- **THEN** no phase writes the marker itself; the orchestrator performs exactly one marker write after the run resolves, recording `reviewers` as the union of phases that ran (`["superpowers","codex"]` when Phase 2 ran) and `minSeverity` as the last phase's threshold; because there is never a provisional per-phase marker on disk, a failure of that single write — on a first review — leaves no marker (status falls back) rather than a fabricated single-reviewer marker (on a re-review a failed overwrite leaves the prior run's real marker, which is the accepted staleness case, not a fabricated partial)

#### Scenario: Re-review overwrites the prior marker on a successful write

- **WHEN** a loop terminates for a `kind` whose marker file already exists and the marker write succeeds
- **THEN** the file is overwritten with the latest marker (last-write-wins), so it reflects the most recent terminal state and the most recently resolved threshold

#### Scenario: A failed re-review overwrite leaves the prior marker intact

- **WHEN** a loop (or `-full` orchestrator) terminates for a `kind` whose marker file already exists but the marker write fails (e.g. read-only FS)
- **THEN** the failure is reported and does not change the terminal state the loop reached, and the prior run's marker remains on disk unchanged (the accepted staleness case; there is no freshness/expiry mechanism)

#### Scenario: review-fix stamps a marker for its single pass

- **WHEN** `/ptp:review-fix` finishes fixing the frozen findings of a latest **artifact** review by `codex` and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `reviews/plan.json` with `terminalState: "converged"`, `reviewers: ["codex"]`, `iterations: 1`, `minSeverity: "low"`, and a `timestamp`; **WHEN** instead one or more CONFIRMED findings remained unfixed, OR all findings were applied but the post-fix verification is still not clean, it writes `terminalState: "cap-reached"`; **WHEN** the frozen review was a **code** review it writes NO marker

#### Scenario: review-fix all-REJECTED no-op stamps converged

- **WHEN** `/ptp:review-fix` processes a frozen **artifact** review whose findings are ALL `REJECTED` (it fixes nothing) and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `reviews/plan.json` with `terminalState: "converged"`, `reviewers` set to the frozen review's reviewer(s), `iterations: 1`, and `minSeverity: "low"` — the artifact is clean as-reviewed, so the no-op is a converged outcome

#### Scenario: Marker placement does not break OpenSpec

- **WHEN** a `reviews/<kind>.json` marker exists under a change folder
- **THEN** `npx -y openspec validate <change-id> --strict` still passes and `openspec archive <change-id>` still succeeds AND carries the `reviews/` folder and its marker files along with the archived change (it does not drop or reject them), because `reviews/` is a sibling of `specs/` and is not an OpenSpec artifact
