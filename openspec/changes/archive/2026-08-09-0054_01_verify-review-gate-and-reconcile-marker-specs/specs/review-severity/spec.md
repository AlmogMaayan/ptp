## MODIFIED Requirements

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
(`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) SHALL be unchanged.

**Review-convergence marker behavior is NOT this capability's to state.** Whether, when, and with what
content the agent writes a `kind = code` review-convergence marker is owned **solely** by the
`review-loop` capability, and this capability SHALL cite it rather than describe it. The superseded
statement that `kind = code` SHALL write no review-convergence marker SHALL be removed and SHALL NOT be
reintroduced: it was written when no code marker existed, and it contradicts both the `review-loop`
capability, which owns and states that agent's marker behavior in full, and the shipped text of
`agents/ptp-review.md`, which implements what that capability states. This capability names no marker
path, no write count, no write timing, and no exempt return value — each is `review-loop`'s to state
and to change, so a later change to any of them cannot leave a stale copy here. Nothing in this capability
SHALL be read as permitting, forbidding, delaying, or altering any marker write; where this capability
and `review-loop` could be read as disagreeing about a marker, `review-loop` governs.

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

#### Scenario: This capability makes no claim about the code marker

- **WHEN** this capability's requirement text is read as this delta leaves it — that is, the text
  `openspec/specs/review-severity/spec.md` carries once `openspec archive` has synced this change,
  the live file retaining the superseded sentence until then
- **THEN** it makes no assertion of its own about whether, when, where, or with what content a
  `kind = code` review-convergence marker is written, deferring entirely to the `review-loop`
  capability — so this capability and `review-loop` cannot disagree about the code marker, and a later
  change to the marker leaves nothing stale here to correct
