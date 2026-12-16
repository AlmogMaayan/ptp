## MODIFIED Requirements

### Requirement: Workflow review agent applies the review.minSeverity threshold

The workflow-embedded reviewer agent (`agents/ptp-review.md`) SHALL resolve a minimum severity threshold.
That agent — which `/ptp:full-apply`'s workflow spawns once per story for the code-review phase, and which
restates the two-phase review loop inline rather than delegating to the `ptp-review-loop` skill — SHALL
resolve the threshold (`MIN_SEVERITY`)
from layered ptp config under the key `review.minSeverity`, using the identical resolution the
`ptp-review-loop` skill defines: the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence; the domain `low`,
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

- **WHEN** no configuration layer defines `review.minSeverity` and the workflow spawns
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

### Requirement: Standalone one-shot reviewers compute their verdict against the resolved review.minSeverity threshold

Every **standalone, one-shot, read-only** ptp reviewer SHALL resolve the layered ptp config key
`review.minSeverity` and SHALL compute its verdict against that resolved threshold instead of a
hardcoded Critical/High cutoff. The reviewers in scope are exactly: `/ptp:review`
(`commands/review.md`), `/ptp:review-plan` (`commands/review-plan.md`), the `ptp-review-brainstorm`
skill (`skills/ptp-review-brainstorm/SKILL.md`), the `ptp-review-prd` skill
(`skills/ptp-review-prd/SKILL.md`), `/ptp:codex-review` (`commands/codex-review.md`),
`/ptp:codex-review-plan` (`commands/codex-review-plan.md`), `/ptp:codex-review-prd`
(`commands/codex-review-prd.md`), and `/ptp:codex-review-uncommitted`
(`commands/codex-review-uncommitted.md`).

The severity order SHALL be `low < medium < high < critical`. A finding SHALL be **actionable** when
its severity is **at or above** the resolved threshold. Each reviewer's existing verdict test SHALL
be qualified with that predicate, preserving its existing verdict vocabulary and its existing
terminal-line format:

- `PASS` / `WARN` / `FAIL` surfaces SHALL emit `FAIL` on any actionable **Critical**, `WARN` on any
  actionable **High** with no actionable Critical, and `PASS` otherwise.
- `/ptp:codex-review` SHALL emit `NEEDS FIXES` on any actionable Critical or High and
  `READY TO ARCHIVE` otherwise.
- `/ptp:codex-review-uncommitted` SHALL emit `FIX BEFORE COMMIT` on any actionable Critical or High
  and `SAFE TO COMMIT` otherwise.
- `/ptp:review` SHALL tell the user to address the findings and not archive when an actionable
  Critical or High exists, and SHALL otherwise report the change ready to archive.

The threshold SHALL be resolved **once per pass** and held fixed for that pass, so a multi-change or
empty-argument run cannot apply different thresholds to different changes. Resolution SHALL follow
the layered configuration contract owned by `ptp-workspace` — the same one that resolves
`review.maxIterations` today, default `low` — restating neither its layer list nor its precedence.

Each file MAY carry a **one-sentence summary pointer** naming the key, its default, the contract that
owns the layers, and the falls-back-never-STOPs posture, so the surface reads standalone. Each file SHALL NOT
reproduce the reader **algorithm or pseudocode**, which would constitute a second reader definition.
`ptp-workspace` remains the sole authority for the layer list and its precedence, and
`0040_01_review-min-severity-config` remains the sole authority for this key's valid values and its
validation rules; where a summary pointer and an owner ever disagree, that owner governs.

Because these verdicts never counted Medium or Low toward their outcome, thresholds `low`, `medium`,
and `high` SHALL behave identically at these surfaces and only `critical` SHALL change an outcome, by
demoting High to reported-only. Each reviewer's prose SHALL state this explicitly so the apparent
no-op is not later "repaired" by making Medium findings produce a non-passing verdict.

These reviewers SHALL remain read-only: reading the config file SHALL NOT cause any of them to run a
branch guard, edit a file, run git, or — for the brainstorm and PRD skills — run `openspec validate`.

#### Scenario: High-only findings pass at the critical threshold

- **GIVEN** `review.minSeverity` is set to `critical` in the project config
- **AND** a change whose worst finding is a **High**
- **WHEN** `/ptp:review-plan`, `/ptp:review-brainstorm`, `/ptp:review-prd`, `/ptp:codex-review-plan`,
  or `/ptp:codex-review-prd` runs
- **THEN** the verdict is `PASS`
- **AND** `/ptp:review` reports the change ready to archive for the same finding set
- **AND** `/ptp:codex-review` emits `READY TO ARCHIVE` and `/ptp:codex-review-uncommitted` emits
  `SAFE TO COMMIT` for the same finding set

#### Scenario: Critical findings block at every threshold

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** a reviewer classifies at least one **Critical** finding
- **THEN** the verdict is `FAIL` (or `NEEDS FIXES` / `FIX BEFORE COMMIT` at the Codex surfaces)
- **AND** `/ptp:review`, whose outcome is prose rather than a verdict token, tells the user to
  address the findings and not archive

#### Scenario: Default configuration reproduces today's verdicts

- **GIVEN** no ptp config file sets `review.minSeverity`
- **WHEN** any of the eight reviewers runs over a finding set
- **THEN** the resolved threshold is `low`
- **AND** the emitted verdict is identical to the verdict the same reviewer produced before this
  change for that finding set

#### Scenario: Missing brainstorm or PRD is not threshold-able away

- **GIVEN** `review.minSeverity` is set to `critical`
- **WHEN** `ptp-review-brainstorm` finds no `brainstorm.md`, or `ptp-review-prd` / `/ptp:codex-review-prd`
  finds no `prd.md`
- **THEN** the "nothing to review" finding is still **Critical**, hence actionable
- **AND** the verdict is `FAIL` with the existing author-it-first next-step recommendation unchanged

#### Scenario: An unrecognized threshold value never stops a review

- **GIVEN** a config layer sets `review.minSeverity` to an unrecognized value such as `"Medium"`,
  `"med"`, `7`, or `true`
- **WHEN** a reviewer resolves the threshold
- **THEN** that layer is ignored in favor of the prior valid value (ultimately the default `low`)
- **AND** the reviewer proceeds and emits a verdict rather than erroring or stopping

### Requirement: A softened threshold is reported, never silent

Each standalone reviewer SHALL state the **resolved** `review.minSeverity` in its report, together
with the **layer it was resolved from**, named by one of the provenance labels the layered
configuration contract owned by `ptp-workspace` defines, so the user can tell where a non-default
threshold came from. When the
resolved threshold demoted at least one classified finding out of the blocking set, the reviewer
SHALL say so **beside the verdict**, so a `PASS` that only passes because a High was demoted is
attributable rather than mysterious. This mirrors the non-silent-skip posture `ptp-codex-mode`
requires of a skipped reviewer phase.

For the multi-change and empty-argument modes of `/ptp:review-plan`, `ptp-review-brainstorm`, and
`ptp-review-prd`, the resolved threshold SHALL be stated once for the pass alongside the summary
table, consistent with the resolve-once-per-pass rule.

#### Scenario: A passing verdict names the threshold that produced it

- **GIVEN** `review.minSeverity` is `critical` and a High finding was demoted
- **WHEN** the reviewer reports `PASS`
- **THEN** the report names the resolved threshold and the layer it came from
- **AND** states beside the verdict that a finding was demoted out of the blocking set by that
  threshold
