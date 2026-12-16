## MODIFIED Requirements

### Requirement: The linter implements a fixed nine-code finding vocabulary

The linter SHALL emit findings drawn from exactly these eleven codes, each with the stated fixed
severity, and SHALL define no twelfth code:

| Code | Severity | Detects |
|---|---|---|
| `TLDR_PRESENT` | high | a `TLDR.md` in the change directory |
| `EFFORT_FORMAT` | high | `effort.md` absent, or whose whole content — CRLF normalized to LF and at most one trailing LF stripped — fails `^(haiku\|sonnet\|opus)\.(low\|medium\|high\|xhigh)$`; the test is whole-file, so an empty file, a trailing blank line, and a justification paragraph all fail |
| `HISTORY_SECTION` | high | a history or amendment section — a heading or bold lead-in matching `Amendment`, `Correction`, `Previously`, `Earlier draft`, `Historical record`, `What changed`, `SUPERSEDED`, or `CORRECTED`. A heading match is a signal, not a verdict: the owner permits a historical statement that a documented migration or backward-compatibility behavior depends on, so every message SHALL say so |
| `REQUIREMENT_UNCOVERED` | high | a `### Requirement:` in `specs/**/spec.md` that no task line appears to implement |
| `DUPLICATE_OWNERSHIP` | medium | a section heading owned by one artifact appearing in another, such as `brainstorm.md`'s alternatives section reappearing in `proposal.md`. The pairs SHALL follow the contract owner's table, so a heading an artifact legitimately owns — implementation-level alternatives in `design.md` — SHALL NOT be reported |
| `TASK_RATIONALE_HEAVY` | medium | a checkbox whose text, continuation lines included and fenced code excluded, exceeds the resolved `artifact.maxTaskWords` |
| `DESIGN_EMPTY` | low | a `design.md` that exists but carries no non-empty content under any heading naming a category the contract owner says `design.md` owns — decisions, implementation-level alternatives, invariants, interfaces, data flow, failure or migration behavior, or risks |
| `TASK_MANUAL_PHRASE` | low | a checkbox containing one of the `tasks-authoring` capability's published manual-task phrases |
| `BUILD_STATE_MISSING` | high | a `proposal.md` whose `## Build state` section body is not exactly one line reading `GREEN` or `RED — <what breaks> until <change-id>`; a bare `RED` fails, leaving the contiguous group's closing change unidentifiable |
| `BUDGET_EXCEEDED` | high | an artifact over a **keyed** budget — `proposal.md`, `design.md`, `tasks.md`, or the summed spec deltas — or a `tasks.md` outside the `5`–`artifact.maxTaskCount` checkbox range |
| `BUDGET_OVERRUN` | low | an artifact over a **soft** budget (the linter currently defines none; the code is kept) |

Two of the codes rest on published, fixed heuristics that this capability owns, so an implementation
cannot silently substitute another. `REQUIREMENT_UNCOVERED` SHALL judge coverage by distinctive-token
overlap: lowercase the requirement heading and each task line, split on runs of non-alphanumeric
characters, drop tokens shorter than four characters and a published stopword set, and treat a
requirement as covered when some task line shares at least **two** remaining tokens with it or
contains the requirement's capability directory name. `DUPLICATE_OWNERSHIP` SHALL use a fixed table of
`##`-level heading-to-owner pairs derived from the contract owner's ownership table, and SHALL report
a heading only in an artifact that does not own it. Both parameter sets — the threshold, the stopword
set, and the heading pairs — SHALL be stated in the linter source, and changing either SHALL amend
this capability.

Each finding SHALL carry its code, its severity, the artifact it concerns, a line number where one
applies, and a message. Findings SHALL be ordered by the code order of the table above, then by
artifact path, then by line number.

`--format=json` SHALL print a single JSON object carrying the resolved contract, the contract version,
the change id and path, the findings array, the notes array, and a per-severity summary.
`--format=text` SHALL print one line per finding, then one line per note, followed by a one-line
summary.

#### Scenario: A multi-line effort file is flagged

- **WHEN** the linter runs against a change whose `effort.md` holds `opus.high`, a blank line, and a
  justification paragraph
- **THEN** it emits one `EFFORT_FORMAT` finding at severity `high`

#### Scenario: A compliant change produces no findings

- **WHEN** the linter runs against a change with no `TLDR.md`, a one-line `effort.md`, no history
  sections, no duplicated section ownership, concise covered tasks, and every artifact within budget
- **THEN** it emits no findings and exits `0`

#### Scenario: A requirement is covered by its capability directory name

- **WHEN** a `### Requirement:` lives in `specs/review-cycle-tally/spec.md` and a task line reads
  "wire the review-cycle-tally writer", sharing fewer than two distinctive tokens with the heading
- **THEN** the requirement counts as covered, because a task line contains the requirement's
  capability directory name, and no `REQUIREMENT_UNCOVERED` finding is emitted

#### Scenario: An amendment section is flagged wherever it appears

- **WHEN** any artifact in the change contains a heading reading `## Amendment` or a bold lead-in
  reading `**Correction**`
- **THEN** it emits a `HISTORY_SECTION` finding naming that artifact and line, whose message states
  that a historical statement a documented migration or backward-compatibility behavior depends on is
  permitted by the contract, so the match is a signal to check rather than a proven violation

### Requirement: The linter accepts `--workspace` as an alias of its root argument

`scripts/ptp-compact-lint.js` SHALL accept `--workspace <path>` and `--workspace=<path>` as an alias
of its existing `--repo` argument, writing the same internal root that `--repo` writes and taking part
in the same `<root>/openspec/changes/<change-id>` resolution. The alias SHALL extend, and SHALL NOT
alter, the existing `--repo` behavior or its working-directory default: every existing invocation SHALL
continue to behave exactly as before.

When both `--repo` and `--workspace` appear in one invocation, the **last occurrence SHALL win** — the
parser's existing behavior for a repeated flag — and SHALL NOT be a usage error. `--path <change-dir>`
SHALL continue to name a change directory directly and SHALL remain unaffected by either root
argument. The script's usage line SHALL name `--workspace`.

The alias SHALL exist so that the flag name `--workspace` matches the root that every other ptp
caller passes, without one flag name carrying two meanings across ptp scripts. Renaming `--repo` here is explicitly SHALL NOT.

#### Scenario: The alias resolves the same change directory

- **WHEN** the linter is run with `--workspace <root> --change <id>`
- **THEN** it resolves `<root>/openspec/changes/<id>` exactly as `--repo <root> --change <id>` does, and
  produces the same report

#### Scenario: The existing flag is unchanged

- **WHEN** the linter is run with `--repo <root> --change <id>`, or with neither root argument
- **THEN** its behavior is identical to its behavior before this change, including the
  working-directory default

#### Scenario: The last root argument wins

- **WHEN** the linter is run with both `--repo a` and `--workspace b`, in that order
- **THEN** it resolves against `b`, exits with no usage error, and the reverse order resolves against
  `a`
