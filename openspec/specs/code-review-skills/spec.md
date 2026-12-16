# code-review-skills Specification

## Purpose
TBD - created by archiving change 0057_10_ptp-code-review-and-verification-skills. Update Purpose after archive.
## Requirements
### Requirement: PTP owns a review-requesting, a review-receiving, and a verification-before-completion skill

PTP SHALL ship three PTP-owned skills — `skills/ptp-requesting-code-review/SKILL.md`,
`skills/ptp-receiving-code-review/SKILL.md`, and `skills/ptp-verification-before-completion/SKILL.md` —
that reproduce, for PTP, the behavioral gates PTP currently borrows from
`superpowers:requesting-code-review`, `superpowers:receiving-code-review`, and
`superpowers:verification-before-completion`.

Each SHALL be a single `SKILL.md` with YAML frontmatter whose `name` equals its directory name and whose
`description` is the exact trigger sentence the pressure fixture pins for it. Each SHALL conform to the shared PTP skill
contract and word budget established by `0057_07_superpowers-migration-and-ptp-skill-contract`, which remains
the sole owner of that contract — including its four content bans (no tutorial, no narrative example,
no mandatory worktree or commit behavior, no meta-skill machinery), whose mechanically detectable half the
automated check SHALL enforce through fixture-pinned patterns and whose remainder SHALL stay an authoring
obligation this capability SHALL NOT claim to have automated. This capability SHALL restate neither the budget's value nor the contract's
other clauses, and the automated check SHALL read the budget from a single named constant so aligning with
`0057_07` is one edit.

Each SHALL be **agent-neutral** throughout the **whole file**, its frontmatter description included and
not merely its body: it SHALL name no agent (`claude`, `codex`), SHALL contain no
`superpowers:` reference, SHALL name none of the agent-specific tool tokens the automated check
enumerates (`Skill tool`, `Task tool`, `codex exec`, `--full-auto`), and SHALL neither dispatch a subagent
nor choose a model or effort — dispatch, nesting, model, and effort belong to `ptp-run-at-model` and
`ptp-agent-roles`. The automated check SHALL enforce the model, effort, and dispatch prohibitions through
fixture-pinned patterns, so that this clause is verified rather than merely asserted. The enumerated token list is what the check enforces; the capability claims no detection
of agent-specific tools beyond it.

Each normative rule in each skill SHALL carry a stable rule id — `RCR-n` in the requesting skill, `RCV-n` in
the receiving skill, `VBC-n` in the verification skill — unique within its skill and using only its own
prefix, so tests can bind to rules. The fixture SHALL additionally pin the expected rule-id set per skill,
and the automated check SHALL require the extracted set to equal it, so that a rule deleted together with
its case — which bidirectional coverage alone cannot catch, both sides shrinking in step — fails the gate.

Because an id alone survives a rule being emptied of its text, each case SHALL additionally carry a
`ruleAnchor`: a verbatim phrase of at least four words from that rule's **decisive clause**, which the
automated check SHALL require to occur exactly once within that rule's own text rather than anywhere in the
skill body. Rule retention SHALL be asserted through the anchor rather than
through the id alone.

The guarantee SHALL NOT be overstated: an anchor proves its own clause survives verbatim, not that every
word of the rule does. A rule may still be weakened outside its anchored clause without failing the gate,
which is why the anchor SHALL be chosen as the clause whose loss would defeat the rule.

#### Scenario: The three skills exist and conform

- **WHEN** the automated skill check runs over the repository
- **THEN** each of the three `SKILL.md` files exists, its frontmatter `name` matches its directory, its
  description equals the trigger sentence the fixture pins for it, character for character — which is how
  "trigger-only" is machine-checked without inventing a word count `0057_07` does not fix — and its file is
  within `0057_07`'s word budget or
  carries an explicit stated reason for exceeding it — that budget being soft, counted over the whole file
  including frontmatter, and owned by `0057_07`

#### Scenario: A skill that names an agent or Superpowers fails the check

- **WHEN** any of the three skill files — frontmatter description included — contains `superpowers:`, the
  word `claude`, or the word `codex`
- **THEN** the automated check reports the offending file and exits non-zero

#### Scenario: Rule ids are present, prefixed, and unique

- **WHEN** the automated check extracts rule ids from each skill
- **THEN** each skill declares at least one rule id, uses only its own prefix, and declares no duplicate id

#### Scenario: A rule emptied of its text fails even though its id survives

- **WHEN** a rule's sentence is deleted from a skill body while its `RCR-`/`RCV-`/`VBC-` id remains
- **THEN** the automated check reports the case whose `ruleAnchor` no longer occurs and exits non-zero

### Requirement: The PTP finding record has one owner and one shape

`ptp-requesting-code-review` SHALL emit exactly the structured-finding record that the skill contract
capability established by `0057_07_superpowers-migration-and-ptp-skill-contract` defines, and this
capability SHALL NOT restate, widen, or narrow that field set — changing it amends `0057_07`. Among these
three skills, `ptp-requesting-code-review` SHALL be the **sole** place the record's shape is written out;
`ptp-receiving-code-review` SHALL reference it rather than restate it, and
`ptp-verification-before-completion`, which emits no findings, SHALL neither restate nor need it.

The requirements below constrain what those fields **contain**, not which fields exist. The record's `key`
field SHALL be filled by applying the stable-key schema the `review-loop` capability owns; that schema —
its normalization, its line bucketing, and its summary truncation — SHALL NOT be reproduced in any of the
three skills. Applying a computation another capability owns is not a second definition of it; restating
its rules would be.

A review pass SHALL emit **only** findings — no strengths section, no summary essay, and no restatement of
the rubric or of the contract being reviewed.

The review SHALL assess **contract compliance first** — whether the work matches `proposal.md`, `design.md`,
`tasks.md`, and the spec deltas — and **code quality second**, and a quality finding SHALL NOT displace an
unreported contract violation.

`severity` SHALL be one of exactly `Critical`, `High`, `Medium`, or `Low`, the four labels the
`review-severity` capability defines. The reviewer SHALL emit every finding at its true severity and SHALL
NOT withhold a finding for being minor: the in-scope / below-threshold partition belongs to `review-severity`
and withholding would make a below-threshold finding unreportable.

`location` and `defect` SHALL constitute sufficient **key material** for the stable finding key the
`review-loop` capability defines — a repo-relative forward-slash path plus the first relevant line for a code
finding, an artifact basename plus the nearest enclosing `##` or `###` heading for an artifact finding, and a
`defect` of at most 60 characters when used as the key's summary. The reviewer SHALL derive `key` only by
applying the referenced `review-loop` schema and SHALL NOT redefine it, so this capability introduces no
second definition of the key schema.

`evidence` SHALL quote the file's current content at the cited location, and a finding lacking such evidence
SHALL NOT be emitted. `remedy` SHALL name a concrete resolution. Normally that is a concrete edit; where the resolution is
genuinely a manual check or a new test rather than an edit, the remedy SHALL say exactly that instead of
inventing an edit, so the `review-loop` manual-check / tests-required filter can act on it. Those are the
only two admissible shapes, and a vague remedy is neither.

The review SHALL be conducted over the supplied contract and diff and SHALL NOT consume session history or a
conversation transcript.

#### Scenario: A code finding carries key material the loop can key on

- **WHEN** the review pass emits a finding about a source file
- **THEN** its `location` is a repo-relative forward-slash path with the first relevant line, its `defect` is
  at most 60 characters, and its `key` is already present — produced by applying `review-loop`'s schema to
  those fields — so the loop consumes the key rather than recomputing it

#### Scenario: The reviewer defines no key schema and applies no threshold

- **WHEN** the review pass emits findings of mixed severity while a raised `review.minSeverity` is configured
- **THEN** every finding is emitted with its true severity label, no finding is withheld, each finding's
  `key` is produced by applying `review-loop`'s schema rather than by a schema restated in the skill, and
  no severity partition is computed by the reviewer

#### Scenario: Contract violations are reported before quality observations

- **WHEN** the reviewed work both diverges from `tasks.md` and contains a style weakness
- **THEN** the divergence is emitted as a finding, and the quality observation does not take its place

#### Scenario: Output is findings only

- **WHEN** the review pass produces its output
- **THEN** it contains finding records and no strengths section, summary essay, or restatement of the rubric

### Requirement: Findings are verified against current content before any fix, and never block on a human

`ptp-receiving-code-review` SHALL require, for every finding, that the current content at the cited location
be read **before** any verdict is formed.

The verdict vocabulary SHALL be exactly `CONFIRMED` and `REJECTED`, and every rejection SHALL carry a reason.
The skill SHALL name at least these rejection cases:

- a **false positive** — the cited content is already correct, or the reviewer misread intent or convention —
  rejected with a reason naming what was checked;
- a **stale finding** — the cited location no longer holds the cited content, having been fixed or moved —
  rejected with the reason `stale`;
- an **unverifiable or unclear finding** — rejected with the reason `unverifiable: <what could not be
  checked>`;
- an **unused-capability request** — rejected with the reason `yagni: <evidence that nothing uses it>`.

The skill SHALL NOT instruct an agent to pause and ask a human about a finding, because the loops that call
it are autonomous; an unverifiable finding SHALL be rejected with its reason rather than blocking, and SHALL
NOT be confirmed on assumption.

Only `CONFIRMED` findings SHALL be fixed, minimally, at the cited location, one finding at a time; nothing
SHALL be edited on account of a finding that was not confirmed. After fixing, the verification relevant to
what changed SHALL be re-run and its command and result reported, the per-kind verification step itself
remaining owned by `review-loop`.

Performative agreement, praise, and gratitude SHALL be forbidden; the response SHALL state the verdict and
the change.

#### Scenario: A false positive is rejected with a reason

- **WHEN** a finding claims a defect that the current file content does not exhibit
- **THEN** the verdict is `REJECTED` with a reason naming what was checked, no edit is made, and no
  performative agreement is emitted

#### Scenario: A stale finding is rejected rather than re-fixed

- **WHEN** a finding cites content that a previous iteration already changed
- **THEN** the verdict is `REJECTED` with the reason `stale` and the file is left alone

#### Scenario: An unverifiable finding does not stall the loop

- **WHEN** a finding cannot be checked against the repository
- **THEN** the verdict is `REJECTED` with the reason `unverifiable: <what could not be checked>`, no human is
  asked, and the finding is not confirmed on assumption

#### Scenario: A confirmed finding is fixed and re-verified

- **WHEN** a finding is `CONFIRMED`
- **THEN** the fix is a minimal edit at the cited location, and the verification relevant to what changed is
  re-run with its command and result reported

### Requirement: A completion claim requires fresh, risk-proportional evidence

`ptp-verification-before-completion` SHALL forbid any completion, success, or "fixed" claim that is not backed by evidence produced in the **current** run. Evidence produced before the most recent edit SHALL be treated as stale and SHALL be re-run, and a delegated run's own success report SHALL NOT count as evidence — the resulting files or diff SHALL be checked.

Each claim SHALL be reported as the claim, the command that establishes it, and that command's result — or as the unresolved gap. Evidence SHALL be **proportional to risk**: the higher the blast radius of the claim, the more complete the check backing it. The concrete per-kind verification commands remain owned by `review-loop` and SHALL NOT be restated by this skill.

A verification that genuinely does not apply SHALL be reported as `N/A: <reason>`, which SHALL be distinguished from an unresolved gap and SHALL NOT be used where a runnable check exists. An unresolved gap SHALL be stated explicitly and SHALL withhold the completion claim, the partial state being reported instead.

Hedging or satisfaction wording — "should", "probably", "seems to", and expressions of satisfaction — SHALL NOT stand in for evidence and SHALL NOT precede it.

For render-affecting work (per the trigger `ptp-test-driven-development` defines), a completion claim's evidence SHALL additionally include the browser assertion's GREEN output — the command and its passing result. This SHALL be a **local** completion gate: CI SHALL NOT run the browser lane and SHALL NOT gate on it.

#### Scenario: A claim without a fresh run is refused

- **WHEN** an agent is about to report work complete and has not run the establishing command since its last
  edit
- **THEN** the claim is withheld until the command is re-run, and hedging wording is not accepted in its place

#### Scenario: A not-applicable verification is declared, not passed

- **WHEN** the work is of a kind for which the relevant verification genuinely does not apply
- **THEN** it is reported as `N/A: <reason>`, distinct from an unresolved gap, and is not reported as a pass

#### Scenario: An unresolved gap withholds the claim

- **WHEN** one of several claims cannot be evidenced
- **THEN** that gap is stated explicitly, the completion claim is withheld, and the partial state is reported

#### Scenario: A delegated agent's self-report is not evidence

- **WHEN** a delegated run reports success
- **THEN** the resulting files or diff are checked before any completion claim is made

#### Scenario: A render-affecting completion claim includes the browser GREEN output

- **WHEN** work being claimed complete is render-affecting
- **THEN** the completion evidence includes the browser assertion's GREEN output, and this requirement is enforced locally, never as a CI gate

### Requirement: The three skills restate no machinery owned by another capability

The three skills SHALL reference, and SHALL NOT reproduce, the facts other capabilities own: the stable
finding key schema, the rejection carry-over set, the manual-check / tests-required filter, and the per-kind
verification step (`review-loop`); the severity order, the in-scope / below-threshold partition, and the
fail-safe treatment of an unlabeled severity (`review-severity`). Model, effort, dispatch, and nesting are
different: the skills SHALL simply not do any of them, and SHALL NOT be required to cite the capabilities
that do, there being no borrowed fact to attribute — those belong to
(`ptp-run-at-model`, `ptp-agent-roles`).

Consequently the skills SHALL use only the vocabulary those capabilities define: the severity labels
`Critical`, `High`, `Medium`, `Low` and the verdicts `CONFIRMED` and `REJECTED`.

The automated check SHALL enforce this in **two** directions. Positively, every all-caps token of three or more letters in a skill body — shorter acronyms being too
noisy to gate on, which this capability states rather than leaves implied — and
every capitalized label on the finding record's severity line SHALL be one the fixture's pinned
vocabularies (or its short all-caps allowlist) contain, so that an *invented* label fails even though no
denylist names it. That check covers those two declaration forms, and this capability SHALL NOT claim it
reads invented labels out of ordinary prose. Negatively,
it SHALL enforce a **closed, enumerated denylist** — the severity words
`Blocker`, `Major`, `Minor`, `Nit`, `Trivial`, `Warning` and the verdict tokens `ACCEPTED`, `APPROVED`,
`NEEDS-FIX`, `PENDING` — matched case-sensitively: a token of word characters only is matched whole-word,
so that ordinary lowercase English is not a match, while a token containing a space or punctuation is
regex-escaped and matched as a literal substring, since a word boundary does not anchor beside punctuation. None of those tokens SHALL appear in any of the three skill bodies. This capability SHALL NOT
claim that the check detects every conceivable off-vocabulary word: the enforced guarantee is exactly the
enumerated list, and widening it is a fixture edit.

#### Scenario: An enumerated off-vocabulary token fails the check

- **WHEN** one of the three skill bodies introduces one of the enumerated off-vocabulary severity words or
  verdict tokens
- **THEN** the automated check reports it and exits non-zero

The automated check SHALL give this requirement an enforcement mechanism rather than leaving it as unchecked
prose: the fixture SHALL pin, per skill, the capability names that skill must reference and a list of
patterns that indicate a restatement has crept in, and the check SHALL fail on a missing reference or a
matched pattern. That mechanism is a heuristic over a fixed pattern list, and this capability SHALL NOT
claim it detects every possible restatement.

#### Scenario: No duplicated schema

- **WHEN** the three skill bodies are read
- **THEN** none of them contains the stable-key computation, the severity partition, the carry-over set
  mechanics, or a per-kind verification command list; each cites the owning capability instead

#### Scenario: A missing citation or a crept-in restatement fails the check

- **WHEN** a skill body drops one of its pinned capability references, or matches one of the pinned
  restatement patterns
- **THEN** the automated check reports the missing reference or the matched pattern and exits non-zero

### Requirement: The skills ship with an automated pressure-test corpus and gate

The change SHALL ship `tests/pressure/code-review-skills.json`, a pressure-case fixture, and a
dependency-free Node checker that the implementing agent runs with `node` and that exits `0` when clean
and non-zero with a problem list otherwise.

Exactly **one** generic skill-conformance harness SHALL exist in the repository; its default path SHALL be
`scripts/ptp-skill-behavior-tests.js`. A change that finds no such harness SHALL create it at that path,
and a change that finds one **anywhere under `scripts/`** SHALL extend it where it is rather than rename or
relocate a file another change owns. The search is scoped to `scripts/`, which is where this repository
keeps its executable scripts; a generic harness placed outside `scripts/` is outside what this capability
detects, and it does not claim otherwise. No second harness SHALL be created under any name, and the harness so
resolved SHALL be the single pre-existing file this change may modify. Because the
harness is shared, it SHALL contain no skill content — no skill directory name, rule-id prefix, category
name, or denylisted token SHALL appear in the script. Each of those SHALL be read from the fixture's own
`meta` block, so adding another fixture **of an existing shape** requires no edit to the harness; a
fixture of a new shape requires a new handler in it, which is a deliberate change rather than a routine
addition.

The fixture SHALL be a JSON object carrying that `meta` block and a non-empty `cases` array. Each case
SHALL carry `id`, `skill`, `ruleId`, `ruleAnchor`, `category`, `scenario`, and `expectedOutcome` as
non-empty strings and `mustContain` and `mustNotContain` as arrays of non-empty strings. `id` SHALL be
unique across the fixture, `skill` SHALL be one named in `meta.skills`, `ruleId` SHALL resolve to a rule
id declared in that skill, `ruleAnchor` SHALL occur verbatim, exactly once, within that rule's own text, and `category` SHALL be
one of exactly `false-positive-finding`, `premature-completion-claim`, and `contract-vs-code-separation` —
the three pressure categories the token-reduction analysis names for this trio. `category` SHALL describe
the case's own pressure and SHALL NOT be assigned as a per-skill constant, since a category that maps
one-to-one onto a skill makes the coverage check vacuous.

The checker SHALL confirm that the skill named as the finding record's owner declares exactly the record's
fields, in order, so that a field dropped from the record fails the gate; the field list SHALL be fixture
data rather than harness data.

Where the fixture pins a value another capability owns — the finding record's field list and the severity
label set — the pin SHALL name its source capability and SHALL be a verbatim derivation from it, never an
independent definition, and the change SHALL verify each pin against its source. This capability SHALL NOT
claim the pins are automatically synchronised: no owning capability publishes a machine-readable export
today, and providing one is named as follow-up work rather than performed here.

The checker SHALL enforce coverage in **both** directions: every rule id declared in each skill SHALL be
exercised by at least one case, and every case SHALL name a rule that exists. Each of the three categories
SHALL be exercised by at least one case. The checker SHALL fail on unreadable JSON, on a root that is not
an object with `meta` and `cases`, on an empty `cases` array, on a missing or mistyped field, on a
duplicate case id, and on a `ruleAnchor` that does not occur in its skill's body, so it cannot pass
vacuously.

The checker SHALL resolve every path relative to its own location and SHALL normalize path separators, so it
behaves identically from any working directory and on Windows.

The corpus records what a grader would assert (`mustContain`, `mustNotContain`) but this capability SHALL NOT
claim that a model's answers are graded: the gate proves contract conformance and case coverage, and grading
model output is explicitly outside it.

#### Scenario: A rule without a case fails the gate

- **WHEN** a skill declares a rule id that no case in the corpus names
- **THEN** the harness reports the uncovered rule and exits non-zero

#### Scenario: A case naming a removed rule fails the gate

- **WHEN** a case names a rule id that its skill no longer declares
- **THEN** the checker reports the unresolved rule id and exits non-zero

#### Scenario: All three pressure categories are exercised

- **WHEN** the checker inspects the corpus
- **THEN** at least one case each carries `false-positive-finding`, `premature-completion-claim`, and
  `contract-vs-code-separation`

#### Scenario: A malformed or emptied corpus fails rather than passing vacuously

- **WHEN** the fixture is unparseable, is not an object carrying a `meta` object and a `cases` array, has
  an empty `cases` array, has a case missing a required field, repeats an `id`, or carries a `ruleAnchor`
  that does not occur in its skill's body
- **THEN** the checker reports the problem and exits non-zero

#### Scenario: The gate is clean on the shipped tree

- **WHEN** the harness runs on the change as shipped
- **THEN** it exits `0`

### Requirement: This change rewires no caller and removes no Superpowers invocation

This change SHALL be **caller-preserving and behaviorally additive**: it SHALL add capability without
changing what any existing caller does. The single pre-existing file it MAY modify is the shared harness resolved above — by default
`scripts/ptp-skill-behavior-tests.js` — and then only by adding passes to it. It SHALL NOT modify any file
under `commands/`, `agents/`, or `workflows/`, SHALL NOT modify any pre-existing file under `skills/`, and
SHALL NOT modify `README.md`, `.claude-plugin/plugin.json`, or any existing specification. Every active `superpowers:requesting-code-review`,
`superpowers:receiving-code-review`, and `superpowers:verification-before-completion` invocation SHALL remain
exactly as it is; removing them belongs to
`0057_11_remove-superpowers-invocations-and-measure`, and the plugin version bump belongs to
`0057_12_bump-plugin-major-version`.

#### Scenario: Existing review paths are untouched

- **WHEN** the change's file list is inspected after it is applied, disregarding its own
  `openspec/changes/0057_10_.../` planning artifacts
- **THEN** it contains only the three new `skills/*/SKILL.md` files, `tests/pressure/code-review-skills.json`,
  and the one harness at the path the change resolved (by default `scripts/ptp-skill-behavior-tests.js`) —
  added where the change created it, modified where a sibling created it first — and no file under
  `commands/`, `agents/`, or `workflows/`

#### Scenario: Superpowers invocations still resolve

- **WHEN** the repository is searched for `superpowers:requesting-code-review`,
  `superpowers:receiving-code-review`, and `superpowers:verification-before-completion` after this change
- **THEN** every invocation present before the change is still present and unchanged

