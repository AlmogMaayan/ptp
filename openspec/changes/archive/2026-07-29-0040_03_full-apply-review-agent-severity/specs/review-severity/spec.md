# review-severity Specification Delta

## ADDED Requirements

### Requirement: Workflow review agent applies the review.minSeverity threshold

The workflow-embedded reviewer agent (`agents/ptp-review.md`) SHALL resolve a minimum severity threshold.
That agent — which `/ptp:full-apply`'s workflow spawns once per story for the code-review phase, and which
restates the two-phase review loop inline rather than delegating to the `ptp-review-loop` skill — SHALL
resolve the threshold (`MIN_SEVERITY`)
from layered ptp config under the key `review.minSeverity`, using the identical resolution the
`ptp-review-loop` skill defines: the global config (`~/.claude/ptp/config.json`) then the project config
(`<repo>/.claude/ptp/config.json`) with the project value overriding key-by-key; the domain `low`,
`medium`, `high`, `critical` matched case-insensitively and canonicalized to lowercase; the default `low`;
and a forgiving reader in which a layer that is missing, unparseable, key-less, or carries an invalid
value (a non-string, or an out-of-domain string) is ignored and leaves the prior valid value in force.
Resolution SHALL NOT throw and SHALL NOT stop the agent over a configuration typo.

The threshold SHALL be resolved once at the start of the agent's run and held fixed, and BOTH phases
SHALL use that same single value — unlike `MAX_ITERATIONS`, which grants each phase an independent cap.

Severity SHALL be ordered `Low < Medium < High < Critical`. A finding SHALL be **in scope** when its
severity ranks at or above the resolved `MIN_SEVERITY` and **below threshold** otherwise. A finding whose
severity is absent or is not one of the four recognized labels SHALL be treated as **in scope**
(fail-safe). A `MIN_SEVERITY` of `low` SHALL admit every finding, so at the default the agent SHALL
confirm, fix, count, and converge over exactly the finding set it did before this change, and SHALL
return the same `terminalState`. This equivalence covers reviewing behavior only; the additive reporting
surfaces required by the reporting requirement below — the always-emitted `minSeverity` field and the
below-threshold `notes` listing rendering `None` — SHALL still be produced at the default `low`.

The agent's existing filter step SHALL apply the severity partition **after** its existing manual-check /
tests-required drop, so that a filtered suggestion is not additionally reported as below threshold.
Below-threshold findings SHALL NOT be confirmed, SHALL NOT be edited by the fix pass, SHALL NOT be added
to the rejected-finding carry-over list, and SHALL NOT count toward the agent's convergence check — which
SHALL be stated in terms of zero confirmed **in-scope** findings. The below-threshold bucket SHALL be
re-derived from each iteration's fresh review pass, SHALL NOT be persisted, and SHALL NOT carry over from
Phase 1 into Phase 2.

Both phases SHALL apply the partition. When the reviewer is Codex, the closed-book prompt piped to
`codex exec -s read-only` SHALL continue to request findings at every severity, and the partition SHALL
be applied by the agent to the findings the reviewer returns — the reviewer SHALL NOT be instructed to
withhold below-threshold findings, so that such findings remain reportable.

The agent's iteration cap (`MAX_ITERATIONS`, per phase), its `roles.main` resolution, its `codex.mode`
Phase 2 gate and mode-skip terminal state, its telemetry run-id protocol, its prohibition on committing,
archiving, and editing planning artifacts, and its three terminal states
(`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) SHALL be unchanged. `kind = code` SHALL continue to write
no review-convergence marker.

#### Scenario: Default threshold preserves existing workflow-review behavior

- **WHEN** neither the global nor the project config defines `review.minSeverity` and the workflow spawns
  the review agent for a story
- **THEN** the resolved threshold is `low`, every finding is in scope, the below-threshold bucket is
  empty, and the agent's convergence behavior is indistinguishable from its behavior before this change

#### Scenario: Threshold excludes lower-severity findings from workflow convergence

- **WHEN** the resolved `review.minSeverity` is `high` and a phase's review pass returns one High, one
  Medium, and one Low finding
- **THEN** only the High finding is confirmed, fixed, and counted toward that phase's convergence, and the
  Medium and Low findings are reported as below threshold without being confirmed or edited

#### Scenario: Workflow path and interactive path agree

- **WHEN** the same OpenSpec change is reviewed once through `/ptp:review-full` and once through
  `/ptp:full-apply` under the same `review.minSeverity` configuration
- **THEN** both paths scope confirmation, fixing, and convergence to the same in-scope finding set, with
  the same manual-check-before-severity filter ordering and the same fail-safe treatment of unlabeled
  severities

#### Scenario: Manual-check drop precedes the severity partition

- **WHEN** a review pass returns a finding whose only remedy is "add a regression test", labeled Low, and
  the resolved threshold is `high`
- **THEN** that finding is dropped by the manual-check / tests-required filter and is NOT additionally
  reported in the below-threshold bucket

#### Scenario: Unlabeled severity is in scope

- **WHEN** the resolved `review.minSeverity` is `critical` and a review pass returns a finding with no
  severity label or an unrecognized label such as `Blocker`
- **THEN** that finding is treated as in scope — confirmed, fixed if confirmed, and counted toward
  convergence — rather than classified below threshold

#### Scenario: Both phases share one resolved threshold

- **WHEN** the agent runs Phase 1 and then Phase 2 in a single invocation
- **THEN** both phases apply the threshold resolved at the start of the run, with no mid-run re-read, and
  Phase 2 starts with a fresh empty below-threshold bucket rather than inheriting Phase 1's

#### Scenario: Below-threshold findings do not enter the rejection carry-over

- **WHEN** a finding is classified below threshold in some iteration
- **THEN** it is not added to the rejected-finding carry-over list and is re-derived from the next
  iteration's fresh review pass

### Requirement: Workflow review agent reports its effective threshold and below-threshold findings

The workflow review agent's returned JSON object SHALL carry a `minSeverity` field alongside its existing
`terminalState`, `superpowersFixes`, `codexFixes`, `openFindings`, and `notes` fields. Its value SHALL be
the effective resolved threshold in lowercase canonical form (`"low"`, `"medium"`, `"high"`, or
`"critical"`), never the raw config text, and SHALL be emitted on every run including runs at the default
`low`. The existing fields SHALL keep their current meanings: `superpowersFixes` and `codexFixes` count
confirmed in-scope fixes, and `openFindings` counts open **in-scope** findings — below-threshold findings
SHALL NOT be folded into it.

Below-threshold findings SHALL NEVER be silently dropped. The agent's `notes` field SHALL carry a
`Below threshold — not blocking convergence (minSeverity = <value>)` listing, sourced from the last
completed review pass of each phase that ran, naming each such finding with its severity label and an
explicit `unconfirmed` marker, and rendering the literal word `None` when the bucket is empty.

The below-threshold listing and the agent's existing `Codex phase skipped (mode=…)` note SHALL be
additive rather than mutually exclusive: when both apply, `notes` SHALL carry both, on separate lines,
with the mode-skip line first. Neither message SHALL replace, truncate, or suppress the other.

`workflows/ptp-full-apply.js` SHALL declare `minSeverity` as an optional string property of its review
result schema so the field survives the structured-output boundary. It SHALL NOT be added to that schema's
`required` list, and an absent value SHALL be read as `low`, so a review result produced without the field
neither fails a story nor renders blank. The property SHALL NOT be constrained to an enum: unlike
`terminalState`, whose enum the run gate keys on, this field is reporting-only and an out-of-domain value
SHALL NOT be able to fail an otherwise converged story. The `terminalState` enum, the
`BOTH_PHASES_DONE` convergence gate, the halt record, the three-bucket membership rules, and the apply
result schema SHALL be unchanged.

The `/ptp:full-apply` terminal report's per-story outcome table SHALL surface each story's returned
`minSeverity` beside its `terminalState`, rendering `low` when the field is absent, and the report's
existing never-silent `notes` rule SHALL extend to the below-threshold listing so that a story which
converged with unfixed below-threshold findings is never presented as one where the reviewer found
nothing.

#### Scenario: Returned payload names the effective threshold

- **WHEN** the review agent finishes a story with the resolved threshold `high`
- **THEN** its returned JSON carries `"minSeverity": "high"` alongside `terminalState` and the fix counts

#### Scenario: Default run still names its threshold

- **WHEN** the review agent finishes a story with no `review.minSeverity` configured
- **THEN** its returned JSON carries `"minSeverity": "low"` and its `notes` renders the below-threshold
  section as `None`, so the reader can distinguish an empty bucket from an omission

#### Scenario: Below-threshold findings are listed in notes

- **WHEN** a phase's last review pass produced a Medium and a Low finding under the threshold `high`
- **THEN** the agent's `notes` carries a `Below threshold — not blocking convergence (minSeverity = high)`
  listing naming both findings with their severity labels and an `unconfirmed` marker

#### Scenario: Absent minSeverity does not fail a story

- **WHEN** a review result arrives without a `minSeverity` field (for example from a resumed run
  journalled before this change)
- **THEN** the schema accepts it because the field is optional, the story's outcome and bucket are
  determined by `terminalState` exactly as before, and the report renders the threshold as `low`

#### Scenario: Convergence gate is unaffected by the threshold

- **WHEN** a story's review returns `terminalState: "BOTH_PHASES_DONE"` with `minSeverity: "critical"` and
  a non-empty below-threshold bucket
- **THEN** the workflow treats the story as gate-success and proceeds to the next story exactly as today,
  and the terminal report surfaces both the `critical` threshold and the below-threshold listing for that
  story

#### Scenario: A mode-skipped run at a raised threshold reports both notes messages

- **WHEN** a story's review converges with a Codex reviewer skipped by `codex.mode` and a non-empty
  below-threshold bucket under the threshold `high`
- **THEN** the returned `notes` carries the `Codex phase skipped (mode=…)` line and, on a separate line
  after it, the `Below threshold — not blocking convergence (minSeverity = high)` listing, with neither
  message suppressing the other

#### Scenario: Outcome table surfaces the per-story threshold

- **WHEN** the `/ptp:full-apply` terminal report renders its per-story outcome table
- **THEN** each row shows that story's `minSeverity` beside its review `terminalState`, so a reader can
  tell which threshold each story converged at
