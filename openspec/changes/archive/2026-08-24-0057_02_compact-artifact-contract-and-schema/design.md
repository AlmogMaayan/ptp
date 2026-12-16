# Design — 0057_02_compact-artifact-contract-and-schema

`proposal.md > Design` is the summary. This file carries the exact shapes, tables, and orderings the
implementer transcribes.

## 1. Surface map and why each one exists

| Surface | Tracked? | Role |
|---|---|---|
| `skills/ptp-artifact-contract/SKILL.md` | yes | **Normative owner** of the contract. Reference skill; invoked by nothing in this slice. |
| `schemas/ptp-compact/schema.yaml` + `templates/*.md` | yes | Canonical source of the OpenSpec-facing projection. Derived from the skill. |
| `openspec/schemas/ptp-compact/**` | no (gitignored) | Installed copy at OpenSpec's project-local resolution path. Byte-identical to the tracked source. |
| `scripts/ptp-compact-lint.js` | yes | The contract's **one executable copy**. Derived from the skill. |

`/openspec/` is gitignored, so the tracked source must live outside it; the installed copy exists only
so `openspec schema which|validate ptp-compact` and, later, `0057_03`'s writers can resolve it. On any
disagreement the skill wins, and all four surfaces are edited in one change — the same rule
`scripts/ptp-telemetry-analyze.js` states in its header for `skills/ptp-telemetry-analyze`.

What the owner owns is scoped: the **compact-contract rules** of §2–§5 (ownership, must-not-contain,
budgets, shapes, current-state policy, version). It does **not** own OpenSpec's artifact grammar —
§6's preserved headings, delta operations, and checkbox syntax belong to upstream `spec-driven` — and
it does **not** own the linter's operational protocol: §7–§7.5's CLI, exit codes, finding codes and
severities, emission order, output shape, and detection heuristics belong to the `compactness-linter`
capability. "Derived surfaces add no rule" binds the first class only.

## 2. The ownership table (contract v1)

Nine rows. `Soft budget` is words, counted per §7.4; exceeding it requires an explicit written
justification in the artifact, never truncation. Exact contracts, security invariants, migration
rules, concurrency rules, and complex state machines may legitimately need more space: the control
this table imposes is "no duplicate information," never "delete necessary information."

| Artifact | Owns | Must not contain | Soft budget |
|---|---|---|---|
| `brainstorm.md` | Problem framing, the chosen direction, the material *approach-level* alternatives weighed to choose it, assumptions | Full design, implementation plan, history | 400 |
| `proposal.md` | Why, scope/change summary, capabilities, impact | Detailed design, scenarios, task plan, alternative essay | 400 |
| `specs/**/spec.md` | Normative behavior and scenarios | Motivation, implementation detail, review/history prose | none (minimal normative text) |
| `design.md` | Only non-obvious *implementation* decisions and the technical alternatives rejected within the chosen direction, plus invariants, interfaces, data flow, failure/migration behavior | Proposal repetition, the approach-level choice `brainstorm.md` already made, task list, history | 800 (absent for mechanical work) |
| `tasks.md` | Ordered agent-executable actions and verification | Rationale essays, copied requirements, review history | 600 (5–15 checkboxes) |
| `effort.md` | The apply complexity recommendation | Explanation, blank section, Codex runtime configuration | one line |
| `TLDR.md` | Nothing required by the model workflow | Everything | not created |
| `prd.md` | Epic-level problem, outcomes, scope, requirements | Per-story design/task repetition, empty boilerplate | 1200 (real multi-story epics only) |
| `analysis.md` | Conclusion, evidence, unknowns | Investigation diary, revision history | none (current conclusions only) |

The 1200-word PRD budget, the 600-word `tasks.md` budget, and the 60-word per-checkbox limit in §3 are
set by this contract (the analysis gives none of the three); every other number is the analysis's.

The `brainstorm.md` / `design.md` split is a boundary, not an overlap: `brainstorm.md` owns the
**approach-level** choice — which direction to take and which directions were rejected to get there —
and `design.md` owns the **implementation-level** decisions taken inside the chosen direction, with
the technical alternatives rejected at that level. A decision therefore has exactly one owner: ask
whether rejecting it would change the approach (brainstorm) or only the implementation (design).

## 3. Shape rules

- **No TLDR.** A change created under this contract does not create `TLDR.md`. Legacy changes keep
  theirs; nothing deletes them.
- **`effort.md` is exactly one line** matching `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$`, with
  no second line and no justification. The vocabulary is `effort-rubric`'s, unchanged.
- **`design.md` is conditional** — created only for a cross-cutting change, a new architectural
  pattern, a new external dependency or significant data-model change, security/performance/migration
  complexity, or an ambiguity better settled before coding. Absent otherwise; never an empty stub.
- **One checkbox is at most 60 words**, counting the checkbox line plus its indented continuation
  lines and excluding fenced code. A task longer than that is carrying rationale that `design.md` or
  `proposal.md` owns; split it or move the reasoning to its owner.
- **A budget overrun is declared, not silent.** The written justification §2 requires takes the
  machine-readable form `<!-- budget-exception: <reason> -->` in the over-budget artifact, with a
  non-empty `<reason>`. This is the contract's own form for that justification, not a linter
  invention — §7.4 only reads it.
- **A "word" is defined.** An artifact's word count is its whitespace-separated tokens after CRLF is
  normalized to LF and fenced code blocks and HTML comments are removed. Fenced code and markers
  therefore never push an artifact over budget; Markdown tables are prose and do count.
- **Every requirement is covered by a task.** Each `### Requirement:` in `specs/**/spec.md` has at
  least one `tasks.md` checkbox that implements or verifies it. This is the contract rule;
  §7.1's token overlap is only a detection heuristic for it and decides nothing.
- **`proposal.md > Why` is 1–3 sentences.** The motivation is stated once, at that length; anything
  longer is the essay `brainstorm.md` owns.
- **Each `tasks.md` checkbox names its automated check** in the line itself, in the form
  `<edit/action>; verify: <automated check>`. This makes visible the verification `tasks-authoring`
  already requires of every checkbox; it is a shape rule about where the check is written, and the
  rule that the check must be agent-executable stays `tasks-authoring`'s.

These two are the only compact-specific constraints §6's target shapes carry beyond the ownership
table; every other line of those shapes is `spec-driven`'s preserved grammar, which upstream owns.

## 4. Current-state-only update policy

Every planning artifact describes only the latest intended state.

- Replace obsolete text in place; delete contradicted or superseded paragraphs.
- Never append `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`,
  `What changed`, `SUPERSEDED`, or `CORRECTED` sections merely to preserve history.
- Do not explain that a field, rule, or number used to be different unless backward compatibility or
  migration behavior depends on that fact.
- Git is the history; `stages/<kind>.json` is the latest workflow state.
- A review fix may rewrite a whole small section when that is the shortest way to restore one coherent
  current truth. "Targeted" constrains scope, not append-only editing.
- **Defect rule:** an artifact containing both an obsolete statement and its correction is defective
  *even when the latest statement is correct*.

## 5. Contract version and legacy interpretation

The contract version is the pair **(schema name, schema `version` integer)** — here
`ptp-compact` / `1`. There is no separate version file.

- A change records its creating contract in OpenSpec's own `.openspec.yaml` (`schema: ptp-compact`),
  which OpenSpec already writes and reads (`dist/utils/change-metadata.js`).
- A change with no `.openspec.yaml`, or with `schema: spec-driven`, is **legacy** and is interpreted
  under the pre-existing PTP contract: `TLDR.md` present, multi-line `effort.md` per `effort-rubric`,
  mandatory `design.md`. Readers tolerate it; nothing rewrites it.
- A **breaking** contract change takes a new schema **name** (`ptp-compact-v2`); a compatible one
  bumps the integer. `.openspec.yaml` carries only the name, so the name must change whenever an old
  change would be misread under the new rules.
- **Boundary with `effort-rubric`:** the one-line rule binds only changes recorded as `ptp-compact`.
  `effort-rubric`'s line-1/blank/justification contract continues to bind every other change and is
  not amended here. `0057_03` resolves the overlap when it makes a writer emit the compact shape.

## 6. Schema fork — what changes and what must not

Fork of the package's `spec-driven` schema. **Unchanged** (assert mechanically):

- artifact ids and order: `proposal`, `specs`, `design`, `tasks`;
- `requires` edges: `proposal: []`, `specs: [proposal]`, `design: [proposal]`,
  `tasks: [specs, design]`;
- `generates` values: `proposal.md`, `specs/**/*.md`, `design.md`, `tasks.md`;
- `apply`: `requires: [tasks]`, `tracks: tasks.md`;
- proposal template headings `## Why`, `## What Changes`, `## Capabilities` (with the
  `### New Capabilities` / `### Modified Capabilities` sub-lists), `## Impact`;
- spec template grammar: `## ADDED Requirements`, `### Requirement: …`, `#### Scenario: …` with
  `- **WHEN**` / `- **THEN**`, four hashes for scenarios;
- tasks template checkbox syntax `- [ ] N.M …` under `## N. <group>` headings.

Keeping `tasks: [specs, design]` while §3 makes `design.md` conditional is **upstream's** combination,
not one this fork introduces: `spec-driven` 1.3.1 declares design conditional in its own artifact
instruction and still lists it in `tasks.requires`. The consequence is confined to sequencing views —
with `design.md` absent, `openspec status` / `openspec instructions` report `tasks` as blocked on
`design` — and `openspec validate --strict` is unaffected. The fork preserves the edge rather than
diverging the graph, because graph parity is this slice's stated invariant; whether PTP wants a
different edge is `0057_03`'s question, not this slice's.

**Changed:** `name: ptp-compact`, `version: 1`, `description`, and each artifact's `instruction`
body, which becomes a compact restatement of §2–§4 plus the shapes below. Instructions cite
`skills/ptp-artifact-contract/SKILL.md` as the owner and add no rule of their own.

`openspec schema fork <source> <name>` already writes `name: <name>` and `version: 1` into the copy,
so those two lines need no hand-edit — they are listed as "changed" relative to `spec-driven`, not as
work. In OpenSpec 1.3.1's `spec-driven` schema every **artifact** `instruction` is a folded block
(`instruction: >`) while the **`apply`** block's is a literal block (`instruction: |`); any mechanical
comparison over the file must match both scalar styles rather than one (task 2.5).

Target shapes carried in the instructions (from the analysis's *Proposed shapes*):

```md
## Why
<1–3 sentences>

## What Changes
- <observable change>

## Capabilities

### New Capabilities
- `<name>`: <scope>

### Modified Capabilities
- `<existing-name>`: <requirement that changes>

## Impact
- <code/API/data/compatibility surface>
```

The proposal heading text and the `### New Capabilities` / `### Modified Capabilities` sub-lists are
`spec-driven`'s and are reproduced exactly; only the bullet bodies get shorter. The compact
instruction shortens what is written under each heading, never the heading set.

```md
## Decisions
- <decision> — <reason>; rejected: <alternative/reason>

## Invariants / flow
- <implementation-critical rule>

## Risks
- <risk> → <mitigation>
```

```md
## 1. <area>
- [ ] 1.1 <edit/action>; verify: <automated check>
```

The design instruction states the conditionality first and "absent is the correct output when none of
the triggers fires" explicitly.

## 7. Linter

`scripts/ptp-compact-lint.js`, Node, CommonJS, `'use strict'`, no dependencies — matching
`scripts/ptp-telemetry-analyze.js`. Header comment names `skills/ptp-artifact-contract/SKILL.md` as
the normative owner and states the one-executable-copy rule.

**Invocation**

```
node scripts/ptp-compact-lint.js --change <change-id> [--repo <root>] [--format=text|json]
                                 [--assume-contract=ptp-compact]
node scripts/ptp-compact-lint.js --path <change-dir> [--format=text|json] [--assume-contract=...]
```

`--repo` defaults to `process.cwd()`; `--change <id>` resolves to `<repo>/openspec/changes/<id>`.
`--format` defaults to `text`.

**Contract gate.** Read `<dir>/.openspec.yaml`; a `schema:` value of `ptp-compact` (line-prefix match,
no YAML dependency) selects the compact contract. An **absent** `.openspec.yaml`, or one recording
`schema: spec-driven`, makes the change **legacy** and the run
produces the §7.5 report shape with `"contract": "legacy"`, `"skipped": true`, and an empty
`findings` array, plus an explanatory line.

Any **other** schema name — a future `ptp-compact-v2`, or any unknown value — is neither compact nor
legacy: the linter exits `2` naming the unsupported schema, because silently skipping it would read a
compact-contract change as though the contract did not apply, and reading it as `ptp-compact` would
apply the wrong version's rules. This is the third usage error alongside the two in **Exit codes**.

`--assume-contract=ptp-compact` overrides the gate in every non-compact case — legacy or unsupported —
linting the change as compact and recording `"assumed": true`.

**Exit codes.** `0` whenever a report was produced (findings or not). `2` for usage errors, a missing
or unreadable change directory, an unreadable artifact, or an `.openspec.yaml` naming a schema that is
neither `ptp-compact` nor `spec-driven`. Nothing else. The linter creates, modifies,
and deletes no file.

**Finding record.** `{ code, severity, artifact, line|null, message }`. Findings are emitted in a
fixed order: by the code order of the table below, then by artifact path, then by line.

| # | Code | Severity | Detects |
|---|---|---|---|
| 1 | `TLDR_PRESENT` | high | `TLDR.md` exists in the change directory |
| 2 | `EFFORT_FORMAT` | high | `effort.md` is absent, or its whole content — CRLF normalized to LF, at most one trailing LF stripped, nothing else trimmed — fails `^(haiku\|sonnet\|opus)\.(low\|medium\|high\|xhigh)$`. Whole-file, not per-line: an empty file, a trailing blank line, and a justification paragraph all fail |
| 3 | `HISTORY_SECTION` | high | a heading or bold lead-in matching `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, `What changed`, `SUPERSEDED`, `CORRECTED` (case-insensitive, whole word) in any artifact. §4 permits a historical statement that a documented migration or backward-compatibility behavior depends on, so the message ends with *"heading signal — a migration- or compatibility-dependent historical fact is permitted; check before editing."* |
| 4 | `REQUIREMENT_UNCOVERED` | high | a `### Requirement:` heading in `specs/**/spec.md` with no task line sharing ≥2 distinctive tokens (§7.1) |
| 5 | `DUPLICATE_OWNERSHIP` | medium | a section heading owned by one artifact appearing in another (§7.2) |
| 6 | `TASK_RATIONALE_HEAVY` | medium | a checkbox item whose text (checkbox line plus its indented continuation lines, code fences excluded) exceeds 60 words |
| 7 | `DESIGN_EMPTY` | low | `design.md` exists but has no non-empty content under any heading naming a category §2 says `design.md` owns — case-insensitive `##` match on `Decisions`, `Alternatives`, `Alternatives considered`, `Invariants`, `Invariants / flow`, `Interfaces`, `Data flow`, `Failure`, `Migration`, `Risks`. A design carrying only `## Context` or `## Why` is a stub and fires |
| 8 | `TASK_MANUAL_PHRASE` | low | a checkbox containing one of `tasks-authoring`'s published phrases (§7.3) |
| 9 | `BUDGET_OVERRUN` | low | an artifact over its §2 budget, or `tasks.md` outside 5–15 checkboxes, with no budget exception |

### 7.1 Coverage heuristic

A **detection heuristic** for §3's "every requirement is covered by a task" rule, not a rule of its
own. Tokenize the requirement heading text and each `- [ ]` task line: lowercase, split on
`[^a-z0-9]+`, drop tokens shorter than 4 characters and the stopword set
`{shall,must,should,with,that,this,from,into,when,then,change,changes,file,files,task,tasks,spec,specs,openspec,requirement,requirements,ptp}`.
A requirement is covered when some task line shares **at least two** remaining tokens with it, or when
some task line contains the requirement's capability directory name. Deterministic, and heuristic; the
message says so.

### 7.2 Duplicate ownership

A **detection heuristic** for §2's "a fact has exactly one owning artifact" rule, not a rule of its
own. Fixed pairs, checked as `## `-level headings only:

| Heading (case-insensitive, `##`) | Owner | Reported when it appears in |
|---|---|---|
| `Alternatives` / `Alternatives considered` | `brainstorm.md` | `proposal.md` only — **not** `design.md`, which §2 assigns the implementation-level alternatives |
| `Why` / `Motivation` | `proposal.md` | `design.md`, `tasks.md` |
| `Tasks` / `Implementation plan` | `tasks.md` | `proposal.md`, `design.md` |
| `Effort` / `Model + effort` | `effort.md` | `proposal.md`, `design.md`, `tasks.md` |

### 7.3 Manual-phrase signal

The phrase list carries exactly the seven shapes `tasks-authoring` publishes — **manual QA**; **manual
or exploratory testing**; **"manually verify"**; **"verify by hand"**; **"check in the browser"**;
**"have a human confirm"**; **"ask the user to try"** — as literal, case-insensitive substrings,
adding none and dropping none:
`manual qa`, `manual or exploratory testing`, `manually verify`, `verify by hand`,
`check in the browser`, `have a human confirm`, `ask the user to try`.

That the disjunctive phrase rarely appears verbatim is intended, not a gap to close by inventing
`manual testing` / `exploratory testing` variants: the signal is deliberately narrow and
under-inclusive because the rule it hints at is `tasks-authoring`'s semantic executor test, detected
by `manual-task-rubric`, and a wider substring list would read as a competing rule while still
catching nothing a paraphrase could evade. A checkbox matching more than one substring yields one
finding, not several. Every
`TASK_MANUAL_PHRASE` message ends with: *"phrase signal only — the rule is the executor test owned by
`tasks-authoring` / `manual-task-rubric`; absence of this finding is not evidence of compliance."*

### 7.4 Word counting and the complexity exception

Per artifact: normalize CRLF to LF, remove fenced code blocks (``` and ~~~), extract HTML comments,
then count whitespace-separated tokens in what remains. Before removal, scan the extracted comments
for `<!-- budget-exception: <reason> -->`; a non-empty `<reason>` suppresses `BUDGET_OVERRUN` for that
artifact and instead appends `{ artifact, reason }` to the report's separate **`notes`** array. An
exception marker with an empty reason does not suppress.

The note is deliberately **not** a finding: each of the nine codes has exactly one fixed severity
(§7's table), so emitting `BUDGET_OVERRUN` at a tenth severity would break that invariant. `notes` is
its own array, carries no `code` and no `severity`, and never counts toward `summary`.

### 7.5 Output

`--format=json` prints one JSON object:
`{ contract, contractVersion, change, path, skipped, assumed, findings: [...], notes: [...], summary: { high, medium, low } }`.
`--format=text` prints one line per finding — `<severity> <code> <artifact>[:<line>] — <message>` —
then one `note <artifact> — budget exception: <reason>` line per note, then a one-line summary. Both
are stable across runs on identical input.

`contract` is `ptp-compact` or `legacy`. `contractVersion` is the integer the linter implements —
the constant `1`, which task 4.1 asserts equals `schemas/ptp-compact/schema.yaml`'s `version`. It is **not** read from
`.openspec.yaml` (which carries only the schema name) and **not** read from
`openspec/schemas/`, which is gitignored and may be absent wherever the plugin is installed; the
linter stays dependency-free and self-contained. Task 4.1's agreement check covers the constant.
For a `legacy` run `contractVersion` is `null`.

## 8. Dormancy

Nothing in this slice reads or writes a runtime decision from any of the four surfaces:
`openspec/config.yaml` keeps `schema: spec-driven`; no `.openspec.yaml` is written into any change;
no file under `commands/` is edited; no existing skill is edited; the linter's name appears in no
command, skill, workflow, or agent file. Each of those is asserted by a task.
