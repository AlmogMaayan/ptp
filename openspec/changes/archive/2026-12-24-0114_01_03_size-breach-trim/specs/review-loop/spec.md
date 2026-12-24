## ADDED Requirements

### Requirement: A size breach is repaired once before it halts the loop

On a size breach the loop SHALL trim every breaching document, at most once per run, and run the extra review if and only if the trim passes its checks.  It SHALL halt with no trim when the breach is on the extra review, or when the optional input `trimmedDocuments` names a breaching document.  An absent input SHALL count as empty.  All spec deltas SHALL count as one document, named `specs`.

#### Scenario: A growing brainstorm is trimmed and reviewed

- **WHEN** `brainstorm.md` grows for three rounds and its trim passes the checks
- **THEN** the extra review runs

#### Scenario: A breach on the extra review halts

- **WHEN** a fix on the extra review leaves a document breaching
- **THEN** the loop halts at `ARTIFACT BUDGET EXCEEDED` and keeps the trimmed text

#### Scenario: A breach at a cap of one can still converge

- **WHEN** the cap is 1, pass 1 breaches, the trim passes its checks, and the extra review is clean
- **THEN** the loop ends `DONE` with 2 iterations and 2 cycles, carrying `Converged on the extra review after a size trim`

### Requirement: A size trim cuts only repeats and rationale, and records each edit

The party that carries out fixes SHALL trim only the breaching documents, in one separate call, and SHALL never remove a required fact.  The trim record SHALL hold each edit's file, before text and after text, in the conversation only.  It SHALL be incomplete when its edits do not turn the pre-trim text into the current text.  The extra review's reviewer SHALL receive it, and SHALL report a required fact the trim removed as a finding.

#### Scenario: A lost required fact is a finding

- **WHEN** the extra review's trim record shows a required fact cut from `design.md`
- **THEN** the review reports it as a finding

#### Scenario: Nothing could be cut

- **WHEN** a trim caused only by growth finds nothing to cut
- **THEN** the empty record is complete and the extra review still runs

### Requirement: A trim that misses the keyed budget is undone

When a trimmed document is still over its keyed budget, the trim failed or edited another document, or the record is incomplete, the loop SHALL write the pre-trim text back to every document, name any not restored, and halt at `ARTIFACT BUDGET EXCEEDED`.

#### Scenario: A trim that stays over budget is restored

- **WHEN** the trim takes `design.md` from 950 to 860 words against a budget of 800
- **THEN** the 950-word text is restored, no extra review runs, and `trimmedDocuments` is empty

#### Scenario: A failed restore is named

- **WHEN** one spec file still differs after the undo
- **THEN** the report names `specs` as not restored, and the halt stands

### Requirement: Growth on the extra review is compared with pre-trim sizes

The growth condition SHALL NOT read the sizes measured after a trim.

#### Scenario: A small fix after the trim is not growth

- **WHEN** a brainstorm measured 380, 400 and 430 words, was trimmed to 390, and a later fix makes it 395
- **THEN** it does not breach

### Requirement: The loop returns the documents it trimmed

For kinds `artifact` and `brainstorm`, every terminal outcome SHALL carry `trimmedDocuments`, in both `deferMarker` modes and never in the marker.  It SHALL name each document of this run's repair that was not restored, even when nothing was cut.  After a repair, the report SHALL give each document's word counts before and after, or say `restored` or `not restored`.

#### Scenario: A trimmed document is returned

- **WHEN** `design.md` was trimmed and the run ends without an undo
- **THEN** `trimmedDocuments` holds `design.md`

## MODIFIED Requirements

### Requirement: The loop measures artifact size each round and halts on a budget breach

For `kind ∈ {artifact, brainstorm}` the loop SHALL, after each fix pass, record the word count of
each artifact that kind owns — the spec deltas counted as their sum, words counted as the
`compact-artifact-contract` capability defines them — as one per-iteration entry of in-conversation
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
