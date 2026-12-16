# review-severity Specification

## Purpose
TBD - created by archiving change 0040_03_full-apply-review-agent-severity. Update Purpose after archive.

## Requirements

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
Phase 2 gate and mode-skip terminal state, its prohibition on committing,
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

### Requirement: Workflow review agent reports its effective threshold and below-threshold findings

The workflow review agent's returned JSON object SHALL carry a `minSeverity` field alongside its existing
`terminalState`, `mainFixes`, `reviewerFixes`, `openFindings`, and `notes` fields. Its value SHALL be
the effective resolved threshold in lowercase canonical form (`"low"`, `"medium"`, `"high"`, or
`"critical"`), never the raw config text, and SHALL be emitted on every run including runs at the default
`low`. The fix-count fields are role-named: `mainFixes` and `reviewerFixes` count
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

The fix-count fields SHALL be role-named rather than agent-named, and the agent that filled each role
SHALL be carried explicitly: the result SHALL also carry optional `mainAgent` and `reviewerAgent`
string fields naming the agent that ran each phase (`"claude"` or `"codex"`), so no information the
previously agent-named fields carried is lost. `workflows/ptp-full-apply.js` SHALL declare
`mainFixes`, `reviewerFixes`, `mainAgent` and `reviewerAgent` as optional properties of its review
result schema and SHALL add none of them to `required`.

Precedence SHALL be resolved per role rather than per pair, the four fields being independently optional:
for each role the reader SHALL prefer the role-named field when present and fall back to that role's legacy
field otherwise, so a mixed result is read correctly instead of being undefined.

A result produced before the rename — carrying `superpowersFixes` and `codexFixes` and neither new
fix-count field — SHALL be read by mapping `superpowersFixes` onto `mainFixes` and `codexFixes` onto
`reviewerFixes`, with `mainAgent` read as `"claude"` and `reviewerAgent` as `"codex"` — the pairing
implied by `roles.main`'s default. Those two agent values SHALL be reported as **inferred**, not as
recorded: the agent-named fields do not predate `roles.main`, so a legacy result produced under
`roles.main = codex` carries the opposite pairing and the payload does not distinguish the two. The
mapped **counts** are exact regardless; only the agent labels are inferred, and a reader SHALL NOT present
them as evidence of which agent ran. Unknown SHALL likewise be decided per role, not per
pair: for a role whose role-named field **and** whose corresponding legacy field are both absent, that
role's count SHALL be reported as unknown — independently of whether the other role resolved — and `0`
SHALL NOT be substituted for an absent value. A result in which neither role resolves therefore reports
both counts unknown.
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

#### Scenario: A legacy agent-named result still yields fix counts

- **WHEN** a review result carries `superpowersFixes: 3` and `codexFixes: 1` and neither `mainFixes` nor `reviewerFixes`
- **THEN** it is read as `mainFixes: 3`, `reviewerFixes: 1`, `mainAgent: "claude"`, `reviewerAgent: "codex"`, and no field is reported as `0` on account of the rename

#### Scenario: A mixed result resolves each role on its own field

- **WHEN** a review result carries `mainFixes: 2` and `codexFixes: 5`, with neither `reviewerFixes` nor `superpowersFixes`
- **THEN** the main role reads `2` from its role-named field and the reviewer role falls back to `5` from its legacy field, `reviewerAgent` reads as `"codex"`, and neither role is reported as unknown or `0` because the other role used the other naming

#### Scenario: An absent fix count is unknown, not zero

- **WHEN** a review result carries neither the role-named nor the legacy agent-named fix-count pair
- **THEN** the fix counts are reported as unknown with that reason, and no zero is rendered in their place

### Requirement: Standalone one-shot reviewers compute their verdict against the resolved review.minSeverity threshold

Every **standalone, one-shot, read-only** ptp reviewer SHALL resolve the layered ptp config key
`review.minSeverity` and SHALL compute its verdict against that resolved threshold instead of a
hardcoded Critical/High cutoff. The reviewers in scope are exactly: `/ptp:review`
(`commands/review.md`), `/ptp:review-plan` (`commands/review-plan.md`), the `ptp-review-brainstorm`
skill (`skills/ptp-review-brainstorm/SKILL.md`), `/ptp:codex-review` (`commands/codex-review.md`),
`/ptp:codex-review-plan` (`commands/codex-review-plan.md`), and `/ptp:codex-review-uncommitted`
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
branch guard, edit a file, run git, or — for the brainstorm skill — run `openspec validate`.

#### Scenario: High-only findings pass at the critical threshold

- **GIVEN** `review.minSeverity` is set to `critical` in the project config
- **AND** a change whose worst finding is a **High**
- **WHEN** `/ptp:review-plan`, `/ptp:review-brainstorm`, or `/ptp:codex-review-plan` runs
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
- **WHEN** any of the six reviewers runs over a finding set
- **THEN** the resolved threshold is `low`
- **AND** the emitted verdict is identical to the verdict the same reviewer produced before this
  change for that finding set

#### Scenario: Missing brainstorm is not threshold-able away

- **GIVEN** `review.minSeverity` is set to `critical`
- **WHEN** `ptp-review-brainstorm` finds no `brainstorm.md`
- **THEN** the "nothing to review" finding is still **Critical**, hence actionable
- **AND** the verdict is `FAIL` with the existing author-it-first next-step recommendation unchanged

#### Scenario: An unrecognized threshold value never stops a review

- **GIVEN** a config layer sets `review.minSeverity` to an unrecognized value such as `"Medium"`,
  `"med"`, `7`, or `true`
- **WHEN** a reviewer resolves the threshold
- **THEN** that layer is ignored in favor of the prior valid value (ultimately the default `low`)
- **AND** the reviewer proceeds and emits a verdict rather than erroring or stopping

### Requirement: Below-threshold findings remain classified, listed, and labelled non-blocking

Raising `review.minSeverity` SHALL change only what **blocks**, never what is **seen**. Each
standalone reviewer SHALL continue to classify every finding as Critical, High, Medium, or Low using
**its own rubric**, and SHALL continue to list every finding in its report grouped by severity. The
four-label vocabulary and each reviewer's PASS/WARN/FAIL thresholds SHALL be independent of the
content of that rubric: a change to what a rubric requires SHALL NOT change the labels, the
threshold machinery, or the reporting obligations defined by this capability.

Findings whose severity is **below** the resolved threshold SHALL be marked in the report as below
the configured `review.minSeverity` and therefore non-blocking, and SHALL NOT by themselves produce
a `WARN`, `FAIL`, `NEEDS FIXES`, `FIX BEFORE COMMIT`, or archive refusal.

A report in which every finding is below the threshold SHALL still enumerate those findings and
SHALL NOT be rendered as "no findings".

#### Scenario: A demoted High still appears in the report

- **GIVEN** `review.minSeverity` is `critical` and a High finding was classified
- **WHEN** any of the six reviewers reports
- **THEN** the High finding is listed under its own severity heading, marked as below the configured
  threshold and non-blocking
- **AND** the outcome is that reviewer's **passing** outcome in its own vocabulary — `PASS` at the
  three `PASS`/`WARN`/`FAIL` surfaces, `READY TO ARCHIVE` at `/ptp:codex-review`, `SAFE TO COMMIT` at
  `/ptp:codex-review-uncommitted`, and "ready to archive" prose at `/ptp:review`

#### Scenario: An all-below-threshold finding set is not reported as empty

- **GIVEN** every classified finding is below the resolved threshold
- **WHEN** the reviewer reports
- **THEN** each finding is still enumerated
- **AND** the report does not claim that no findings were found

#### Scenario: A rewritten rubric does not disturb the threshold machinery

- **GIVEN** the artifact rubric has been rewritten around semantic sufficiency
- **WHEN** a reviewer classifies and reports findings under it
- **THEN** the labels are still Critical/High/Medium/Low, the resolved threshold is still stated with
  its source layer, below-threshold findings are still listed and marked non-blocking, and every
  verdict rule this capability defines is unchanged

### Requirement: A softened threshold is reported, never silent

Each standalone reviewer SHALL state the **resolved** `review.minSeverity` in its report, together
with the **layer it was resolved from**, named by one of the provenance labels the layered
configuration contract owned by `ptp-workspace` defines, so the user can tell where a non-default
threshold came from. When the
resolved threshold demoted at least one classified finding out of the blocking set, the reviewer
SHALL say so **beside the verdict**, so a `PASS` that only passes because a High was demoted is
attributable rather than mysterious. This mirrors the non-silent-skip posture `ptp-codex-mode`
requires of a skipped reviewer phase.

For the multi-change and empty-argument modes of `/ptp:review-plan` and `ptp-review-brainstorm`, the resolved threshold SHALL be stated once for the pass alongside the summary
table, consistent with the resolve-once-per-pass rule.

#### Scenario: A passing verdict names the threshold that produced it

- **GIVEN** `review.minSeverity` is `critical` and a High finding was demoted
- **WHEN** the reviewer reports `PASS`
- **THEN** the report names the resolved threshold and the layer it came from
- **AND** states beside the verdict that a finding was demoted out of the blocking set by that
  threshold

### Requirement: Codex one-shot reviewers receive the threshold inlined by the caller

The Claude-side caller SHALL resolve the threshold and inline it into the closed-book Codex prompt.
The three Codex one-shot reviewers (`/ptp:codex-review`, `/ptp:codex-review-plan`,
`/ptp:codex-review-uncommitted`) run Codex closed-book under
`codex exec -s read-only` with the prompt passed over stdin and no `npx`, network, or install
commands. The **Claude-side caller** SHALL therefore resolve `review.minSeverity` itself and SHALL
**inline the resolved value as a literal** into the closed-book prompt, together with the
instruction that every finding be classified and listed, that findings below the threshold be marked
non-blocking, and that they not affect the verdict line.

These commands SHALL NOT instruct Codex to read `config.json`, to resolve the threshold itself, or
to run any additional command; the existing sandbox and stdin constraints SHALL be preserved
unchanged.

The single terminal verdict line each command already emits SHALL retain its exact existing format,
because those commands may poll the output file for that line.

After relaying Codex's output, the caller SHALL apply the threshold rule itself in its own summary,
and SHALL flag the disagreement and report the threshold-correct verdict if Codex's emitted verdict
line is inconsistent with the resolved threshold.

#### Scenario: The threshold reaches Codex without a config read

- **WHEN** a Codex one-shot reviewer builds its prompt
- **THEN** the resolved `review.minSeverity` value appears as a literal in the inlined prompt
- **AND** Codex is asked to run no command and to read no config file

#### Scenario: The caller corrects a threshold-inconsistent Codex verdict

- **GIVEN** the resolved threshold is `critical` and Codex emits `NEEDS FIXES` for a finding set
  whose worst finding is a High
- **WHEN** the caller summarizes
- **THEN** the caller flags the disagreement
- **AND** reports the threshold-correct verdict `READY TO ARCHIVE`

### Requirement: The archive flow prints the resolved threshold and gates on no review finding

`/ptp:archive` SHALL NOT gate on review findings and SHALL ask no review-clean question.  Its
step 4 SHALL print one non-blocking line in the outer session naming the resolved
`review.minSeverity` and the layer it resolved from.  An unresolvable value falls back to `low`.

A file that restates the archive gates SHALL name only tasks-complete and strict validation.

The **tasks-complete** gate and the `npx -y openspec validate <change-id> --strict` gate SHALL be
unaffected by `review.minSeverity` and SHALL remain absolute; the archive prose SHALL state this so
the change cannot be read as loosening the remaining gates. The `sonnet.medium` archive subagent SHALL
continue to re-enforce exactly the tasks-complete and validation refusals it enforces today, and
SHALL gain no new refusal.

#### Scenario: An unresolved High no longer blocks archiving at the critical threshold

- **GIVEN** `review.minSeverity` is `critical`
- **AND** a change with completed tasks, passing validation, and one unresolved **High** finding
- **WHEN** `/ptp:archive` runs its step 4
- **THEN** it prints one line naming `critical` and the layer it resolved from
- **AND** it asks no question and continues to step 5

#### Scenario: No summary mirror contradicts the gate

- **GIVEN** this change has been applied
- **WHEN** the ptp instruction files are searched for an archive gate stated in terms of review
  findings
- **THEN** none is found
- **AND** `commands/archive.md`'s hard rules name exactly tasks-complete and strict validation as gates

#### Scenario: Unchecked tasks and failing validation still refuse at every threshold

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** `tasks.md` still contains an unchecked task, or `openspec validate --strict` fails
- **THEN** `/ptp:archive` stops and refuses exactly as it does today
