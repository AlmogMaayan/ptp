## ADDED Requirements

### Requirement: A skill may be split by kind

A skill whose run handles one of several kinds MAY keep its shared steps in `SKILL.md` and put the rules of each kind in `references/<kind>-kind.md`.  This split MAY reword text and remove repeats.  It SHALL change no behavior: every rule in the text it moves or trims SHALL still stand in `SKILL.md` or in the file of each kind it binds.  A path citation or anchor link from an active surface into moved text SHALL name the file that now holds it.

#### Scenario: A repeated rule is stated once

- **WHEN** a rule for one kind stands in both `SKILL.md` and that kind's file before the split
- **THEN** the split may keep only the copy in the kind file

#### Scenario: A lost rule is a defect

- **WHEN** a ban, filter, exit or report item of the moved or trimmed text is in neither `SKILL.md` nor the file of a kind it binds
- **THEN** the split does not meet this requirement

#### Scenario: A citation by skill name stays

- **WHEN** an active surface cites moved text by the skill's name, without a path
- **THEN** it stays as it is

### Requirement: A review-loop run loads the shared steps and one kind file

`ptp-review-loop` SHALL hold the rules of each kind in `references/code-kind.md`, `references/artifact-kind.md`, `references/brainstorm-kind.md` and `references/prompt-kind.md`.  Each file SHALL hold its kind's precondition or inputs, review pass, fix rules, verification, end-of-run rules and finding key.  The section index SHALL tell a run to load exactly the file of its `kind`.  Every other reference SHALL keep its own trigger.

#### Scenario: A code review loads only the code file

- **WHEN** a loop run starts with `kind = code`
- **THEN** it loads `SKILL.md` and `references/code-kind.md`, and no other kind file

#### Scenario: The review agent reads the same two files

- **WHEN** the `ptp-review` agent runs its two code review phases
- **THEN** its prompt cites `SKILL.md` for the shared steps and `references/code-kind.md` for the code rules

#### Scenario: Every kind computes its key from its own file

- **WHEN** step (d) computes a finding key for a kind
- **THEN** the key shape comes from that kind's file, and `references/stable-finding-key.md` does not exist

## MODIFIED Requirements

### Requirement: No SKILL.md is a ten-thousand-word entry point

No `skills/*/SKILL.md` body SHALL exceed **10,000 words**. A skill whose contract is larger SHALL be
sectioned: operation-scoped sections are moved into `skills/<name>/references/<section>.md`
files, and `SKILL.md` retains the contract summary plus a section index naming each reference file and
the trigger that loads it. Outside a split by kind, the move SHALL NOT reword any normative sentence: every top-level
heading of the pre-split file SHALL appear in exactly one of `SKILL.md` or its reference files, every
moved section body SHALL be byte-identical to its pre-split counterpart apart from the leading loader
line, and every **retained** section body SHALL stay byte-identical, new text being only the index and loader lines. Any
`path:line` citation in an **active** surface — `commands/`, `skills/`, `agents/`, `scripts/`,
`workflows/`, or `README.md` — that pointed into moved text SHALL be re-pointed at its new location;
archived changes and historical analyses SHALL be left as they are.

#### Scenario: an oversized skill is sectioned without behavior change

- **WHEN** a skill whose `SKILL.md` exceeded 10,000 words is sectioned other than by kind
- **THEN** its `SKILL.md` body is at most 10,000 words, each moved section exists byte-for-byte under
  `skills/<name>/references/`, each retained section is byte-for-byte unchanged in `SKILL.md`, every
  top-level heading of the pre-split file appears in exactly one of those files, and no normative
  sentence has been reworded

#### Scenario: a narrow action loads only the section it needs

- **WHEN** an agent routes to a sectioned skill for one narrow operation
- **THEN** `SKILL.md` names the single reference file that carries that operation and its trigger, so
  the other sections are not part of the entry-point load

#### Scenario: citations into moved text are re-pointed

- **WHEN** a `skills/<name>/SKILL.md:<line>` citation in an active surface pointed at text that
  the split moved
- **THEN** that citation now names the reference file that carries the text

### Requirement: Operation-scoped contract prose is trigger-scoped independent of the word ceiling

A `skills/*/SKILL.md` SHALL be sectioned to bound read-time entry-point load **even when its body is
under the 10,000-word ceiling** the *No SKILL.md is a ten-thousand-word entry point* requirement sets:
an operation-scoped or historical section — write-path prose a read-only operation never consults,
recovery prose, or a historical or provenance scope note that no live operation reads — SHALL be
movable into a `skills/<name>/references/<section>.md` trigger-scoped file so that an unrelated
operation does not carry it in its always-loaded entry point. Bounding read-time load is a sufficient
reason to section; the ceiling is not the only trigger.

This paragraph and the next do not bind a split by kind. The move SHALL follow that requirement's **byte-identical manner**: the moved section
body SHALL be byte-identical to its pre-split counterpart apart from a leading loader line, every
**retained** section body SHALL be byte-identical apart from any citation re-point below, every
top-level heading SHALL appear in exactly one of `SKILL.md` or its reference files, and the only other
new text SHALL be the `## Section index` entry naming the new reference and its trigger. No normative
sentence SHALL be reworded, and this permission SHALL NOT be used to trim, de-duplicate or alter
contract prose.

A citation into moved text from an **active** surface — a `path:line` citation **or** an in-file
anchor link — SHALL be re-pointed at the reference that now carries the text; that re-point SHALL be
the only permitted edit to an otherwise byte-identical retained body. A **by-name** citation of a
section whose name is unchanged SHALL be left as-is.

#### Scenario: A write-only section is trigger-scoped below the ceiling

- **WHEN** a `SKILL.md` under 10,000 words carries a section only one operation's trigger consults
- **THEN** that section may be moved to a `skills/<name>/references/<section>.md` file, its body
  byte-identical apart from the leading loader line, the `SKILL.md` `## Section index` naming the
  reference and its trigger, and an operation that does not hit that trigger no longer loads it

#### Scenario: An anchor citation into moved text is re-pointed

- **WHEN** an active surface links, by in-file anchor, into a section that a move other than a split by kind relocated to a
  reference file
- **THEN** that link is re-pointed to name the reference file that now carries the section, and no
  other prose in the retained body changes

#### Scenario: A moved fact still resolves by its trigger

- **WHEN** an operation whose trigger the moved section names runs against the sectioned skill
- **THEN** the `## Section index` names the single reference carrying that section, so every fact in
  it resolves identically to before the move, with no consumer-visible behavior changed
