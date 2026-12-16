# review-severity — spec delta for 0040_04_standalone-review-verdict-threshold

## ADDED Requirements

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
the layered pattern that resolves `review.maxIterations` today — default `low`, then global
`~/.claude/ptp/config.json`, then project `<repo>/.claude/ptp/config.json` overriding.

Each file MAY carry a **one-sentence summary pointer** naming the key, its default, the layer order,
and the falls-back-never-STOPs posture, so the surface reads standalone. Each file SHALL NOT
reproduce the reader **algorithm or pseudocode**, which would constitute a second reader definition.
`0040_01_review-min-severity-config` remains the sole authority for the layer precedence, the valid
values, and the validation rules; where a summary pointer and `0040_01` ever disagree, `0040_01`
governs.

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

### Requirement: Below-threshold findings remain classified, listed, and labelled non-blocking

Raising `review.minSeverity` SHALL change only what **blocks**, never what is **seen**. Each
standalone reviewer SHALL continue to classify every finding as Critical, High, Medium, or Low using
its existing, unchanged rubric, and SHALL continue to list every finding in its report grouped by
severity.

Findings whose severity is **below** the resolved threshold SHALL be marked in the report as below
the configured `review.minSeverity` and therefore non-blocking, and SHALL NOT by themselves produce
a `WARN`, `FAIL`, `NEEDS FIXES`, `FIX BEFORE COMMIT`, or archive refusal.

A report in which every finding is below the threshold SHALL still enumerate those findings and
SHALL NOT be rendered as "no findings".

#### Scenario: A demoted High still appears in the report

- **GIVEN** `review.minSeverity` is `critical` and a High finding was classified
- **WHEN** any of the eight reviewers reports
- **THEN** the High finding is listed under its own severity heading, marked as below the configured
  threshold and non-blocking
- **AND** the outcome is that reviewer's **passing** outcome in its own vocabulary — `PASS` at the
  five `PASS`/`WARN`/`FAIL` surfaces, `READY TO ARCHIVE` at `/ptp:codex-review`, `SAFE TO COMMIT` at
  `/ptp:codex-review-uncommitted`, and "ready to archive" prose at `/ptp:review`

#### Scenario: An all-below-threshold finding set is not reported as empty

- **GIVEN** every classified finding is below the resolved threshold
- **WHEN** the reviewer reports
- **THEN** each finding is still enumerated
- **AND** the report does not claim that no findings were found

### Requirement: A softened threshold is reported, never silent

Each standalone reviewer SHALL state the **resolved** `review.minSeverity` in its report, together
with the **layer it was resolved from** — default, global (`~/.claude/ptp/config.json`), or project
(`<repo>/.claude/ptp/config.json`) — so the user can tell where a non-default threshold came from.
When the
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

### Requirement: Codex one-shot reviewers receive the threshold inlined by the caller

The Claude-side caller SHALL resolve the threshold and inline it into the closed-book Codex prompt.
The four Codex one-shot reviewers (`/ptp:codex-review`, `/ptp:codex-review-plan`,
`/ptp:codex-review-prd`, `/ptp:codex-review-uncommitted`) run Codex closed-book under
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

### Requirement: The archive gate consults the resolved threshold instead of a hardcoded Critical/High cutoff

The archive review-clean gate SHALL consult the resolved `review.minSeverity` threshold.
`/ptp:archive`'s review-clean confirmation (`commands/archive.md` step 4) and its matching hard rule
SHALL gate on unresolved **actionable** Critical or High findings — Critical or High findings whose
severity is at or above the resolved `review.minSeverity` — rather than on a hardcoded Critical/High
cutoff, so that the archive gate agrees with what the review loops actually fix. At the default `low`
the gate is unchanged, blocking on Critical and High exactly as today.

The gate SHALL NOT be expressed as blocking on "any unresolved finding at or above the resolved
`review.minSeverity`". That formulation admits every severity at the default `low` and would make an
unresolved **Low** finding block the archive, breaking default equivalence. The *actionable*
qualifier SHALL only ever narrow the pre-existing Critical/High test, never widen it.

The threshold SHALL be resolved in the **outer session** for this gate, because the review-clean
confirmation is interactive and the prompt SHALL display the resolved threshold. When the resolved
threshold is not the default, the confirmation SHALL name which severities it is no longer blocking
on, so the user confirms with that in view.

Any file that **restates** this gate in summary form SHALL be updated to match it, so no ptp
instruction file asserts a hardcoded Critical/High archive cutoff after this change. Specifically,
`skills/ptp/SKILL.md`'s *Hard rules* restatement of the archive rule and its flow-table rows
summarizing the `/ptp:review-plan` and `/ptp:review` verdicts SHALL point at the resolved
`review.minSeverity`. Such a summary mirror SHALL receive **reference-level wording only** — it
computes no verdict, resolves no threshold, and SHALL NOT carry the full threshold contract.

The **tasks-complete** gate and the `npx -y openspec validate <change-id> --strict` gate SHALL be
unaffected by `review.minSeverity` and SHALL remain absolute; the archive prose SHALL state this so
the change cannot be read as loosening all three gates. The `sonnet.medium` archive subagent SHALL
continue to re-enforce exactly the tasks-complete and validation refusals it enforces today, and
SHALL gain no new refusal.

#### Scenario: An unresolved High no longer blocks archiving at the critical threshold

- **GIVEN** `review.minSeverity` is `critical`
- **AND** a change with completed tasks, passing validation, and one unresolved **High** finding
- **WHEN** `/ptp:archive` runs its review-clean confirmation
- **THEN** the gate does not refuse over that High
- **AND** the confirmation prompt names the resolved threshold and the severities it is no longer
  blocking on

#### Scenario: No summary mirror contradicts the gate

- **GIVEN** this change has been applied
- **WHEN** the ptp instruction files are searched for an archive gate stated in terms of a hardcoded
  Critical/High cutoff
- **THEN** `skills/ptp/SKILL.md` states the rule in terms of the resolved `review.minSeverity`
- **AND** its wording matches `commands/archive.md`'s hard rule

#### Scenario: Unchecked tasks and failing validation still refuse at every threshold

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** `tasks.md` still contains an unchecked task, or `openspec validate --strict` fails
- **THEN** `/ptp:archive` stops and refuses exactly as it does today
