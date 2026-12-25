## MODIFIED Requirements

### Requirement: The loop measures artifact size each round and halts on a budget breach

For `kind ∈ {artifact, brainstorm}` the loop SHALL, after each fix pass, record the word count of
each artifact that kind owns — the spec deltas as their sum, words as `compact-artifact-contract`
defines them, from `scripts/ptp-check.js` — as one per-iteration entry of in-conversation
state. Round count and finding count SHALL NOT be relied on as size instruments, neither being able to
observe a growing document.

Two conditions SHALL count as a breach:

1. an artifact is over its **keyed** budget; or
2. an artifact is strictly larger than in each of the previous two entries (three consecutive growing
   rounds).

A breach that the size repair does not settle SHALL halt the loop.

The halt SHALL be the distinct terminal state **`ARTIFACT BUDGET EXCEEDED`**, whose recommendation
SHALL be a **split** rather than a longer review. `kind = code` SHALL measure nothing and SHALL never
reach this terminal state.

The marker written at this terminal state SHALL record `terminalState: "cap-reached"`, the marker's
two-value domain being unchanged; the report SHALL name the state, and so SHALL the
terminal outcome returned to an orchestrator, which SHALL carry `terminalState = budget-exceeded`.

#### Scenario: An over-budget artifact halts the loop

- **WHEN** a fix round leaves `design.md` at 842 words against a resolved budget of 800
  and the trim leaves it over 800
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` recommending a split, and does not run a
  further iteration

#### Scenario: Three growing rounds halt the loop

- **WHEN** an artifact's recorded word counts rise across three consecutive rounds while staying under
  its budget
- **AND** `trimmedDocuments` names it
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED`

#### Scenario: A code review never reaches the state

- **WHEN** a `kind = code` loop runs to its cap
- **THEN** it records no artifact sizes and terminates at `ITERATION CAP REACHED`, never at
  `ARTIFACT BUDGET EXCEEDED`

#### Scenario: Growth alone starts the extra review

- **WHEN** passes 1 to 3 leave `design.md` at 500, 520 and 540 words, every artifact is within its budget, and the trim passes its checks
- **THEN** the loop starts the extra review as pass 4, and pass 3 runs no final-pass fix check

#### Scenario: Growth beside an over-budget artifact halts directly

- **WHEN** `design.md` grew for three rounds within its budget, `tasks.md` is over its budget, and `trimmedDocuments` names only `tasks.md`
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED`, trims neither, and runs no extra review

#### Scenario: One call verifies an artifact round and measures it

- **WHEN** step (h) runs for `kind = artifact`
- **THEN** one `scripts/ptp-check.js --change <id>` run gives both the verification result and the sizes

#### Scenario: A brainstorm is measured without validation

- **WHEN** step (h) runs for `kind = brainstorm`
- **THEN** the loop reads the size from a `--sizes-only` run, and only the growth condition can fire for `brainstorm.md`

#### Scenario: A trim is measured in the sizes-only mode

- **WHEN** a size trim of either kind ends
- **THEN** the loop measures again with `--sizes-only`, which validates and lints nothing

#### Scenario: Missing sizes are counted by the loop

- **WHEN** the output has no row, or an `unreadable` row, for an artifact that the kind owns and that exists
- **THEN** the loop counts its words itself and applies the same two conditions

#### Scenario: The summary file is never measured

- **WHEN** the output has a row for `tldr.md`
- **THEN** the loop does not record it, and it can cause no breach

### Requirement: The compactness lint runs before the model review pass and findings return in one structured pass

Each artifact-review pass SHALL run, in order: (1) one `scripts/ptp-check.js` run, which gives the
`npx -y openspec validate <change-id> --strict` result, the deterministic `compactness-linter` report and
the word-count rows; and (2) exactly **one** model review pass, which
receives that output as input and SHALL return **all** findings for
that iteration in a single structured emission. An iteration SHALL NOT run a second model review pass
over the same artifact state.

Lint output SHALL NOT form a separate finding stream: each lint report SHALL be classified by the
same severity mapping as any other observation, so a lint report matching a blocking condition
becomes a blocking finding and every other lint report is Medium or Low.

When the lint is unavailable, errors, or cannot be run, the pass SHALL record a non-blocking note and
continue. A lint failure SHALL NOT STOP the review, SHALL NOT change the verdict, and SHALL NOT
change the terminal state the loop reaches.

For the closed-book Codex readers the check SHALL be run **caller-side**,
and its output inlined into the prompt as authoritative text; Codex SHALL still
run no commands.

#### Scenario: Lint precedes the model pass

- **WHEN** an artifact review pass runs for a change
- **THEN** validation and the compactness lint have both completed before the model review pass
  begins, and their results are inputs to it

#### Scenario: All findings arrive in one pass

- **WHEN** a review iteration produces validation findings, lint findings, and model findings
- **THEN** they are returned together as one structured finding set for that iteration, and no
  second model review pass is run inside the same iteration

#### Scenario: An unavailable lint does not stop the review

- **WHEN** the compactness lint cannot be run or exits with an error
- **THEN** the pass records a non-blocking note, the model review pass still runs, and the verdict
  and terminal state are unaffected

#### Scenario: Codex receives the lint report inlined

- **WHEN** a closed-book Codex artifact review is built
- **THEN** the caller runs the check once and inlines its whole output as authoritative text, the
  `openspec validate` result included, and Codex is instructed to run no commands

#### Scenario: A missing validation result is fetched directly

- **WHEN** the check output has no validation result
- **THEN** the caller runs `npx -y openspec validate <change-id> --strict` itself before the model review pass, and never treats the gap as a pass

#### Scenario: A word-count row is not a finding

- **WHEN** a row shows `design.md` over its budget on a legacy change
- **THEN** the review pass raises no finding for that row, and the loop's own size measurement decides
