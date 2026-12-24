## ADDED Requirements

### Requirement: The optional `dispatch` field records the model and effort a run used

A stage record of any kind except `opus-recut` SHALL be permitted to carry the optional field `dispatch`.  On a lifecycle record it SHALL be one object `{"model": <string>, "effort": <string>}` for the run that did the work.

The writers of `stages/apply.json` and `stages/archive.json` SHALL write it in the record's existing single atomic write.  It SHALL be non-deciding, and no gate, skip rule or fingerprint SHALL read it.

#### Scenario: Both apply writers record their run

- **WHEN** `/ptp:apply` or the `ptp-apply` workflow agent runs at `sonnet.high` and writes `stages/apply.json` at any terminal state
- **THEN** the record carries `"dispatch": {"model": "sonnet", "effort": "high"}`, and the agent's returned JSON is unchanged

#### Scenario: Archive and force-archive record their run

- **WHEN** `/ptp:archive` or `/ptp:archive-force` runs at `sonnet.medium` and the archive succeeds
- **THEN** `stages/archive.json` in the archived folder carries `"dispatch": {"model": "sonnet", "effort": "medium"}`

#### Scenario: An old record stays valid

- **WHEN** a reader resolves a record with no `dispatch`, or with a malformed one
- **THEN** the record still resolves to its `terminalState`, nothing errors or blocks, and the file is not rewritten

#### Scenario: The code-review skip rule ignores the field

- **WHEN** two `stages/code.json` records differ only in `dispatch`
- **THEN** the six-condition skip predicate and the fingerprint comparison give the same answer for both

### Requirement: Review records key `dispatch` by reviewer

On `stages/brainstorm.json`, `stages/plan.json` and `stages/code.json`, `dispatch` SHALL be an object with one `{"model", "effort"}` entry per reviewer that ran, keyed as in `reviewers`.  Every writer of these records SHALL write it: the standalone loops, the `-full` orchestrators and the `ptp-review` agent.

`/ptp:review-fix` runs no reviewer, so it SHALL write its own run under the single key `fix`.

#### Scenario: A dual-reviewer run records both reviewers

- **WHEN** a `-full` review or the `ptp-review` agent runs its `ptp` pass at `opus.high` and its `codex` pass with model `gpt-6-astra` and effort `high`
- **THEN** the record carries `"dispatch": {"ptp": {"model": "opus", "effort": "high"}, "codex": {"model": "gpt-6-astra", "effort": "high"}}`

#### Scenario: A phase that did not run has no entry

- **WHEN** Phase 1 hits its cap, or `codex.mode` skips the Codex phase
- **THEN** `dispatch` holds only the key of the phase that ran

#### Scenario: A standalone Codex loop records the Codex values

- **WHEN** `/ptp:codex-review-loop` writes `stages/code.json`
- **THEN** `dispatch` holds the single key `codex` with the model and effort sent to `codex exec`, not those of the run driving the loop

#### Scenario: review-fix records its own run

- **WHEN** `/ptp:review-fix` fixes a frozen Codex artifact review at `sonnet.high`
- **THEN** `stages/plan.json` carries `reviewers: ["codex"]` and `"dispatch": {"fix": {"model": "sonnet", "effort": "high"}}`

### Requirement: `dispatch` values are copied, never self-reported

A writer SHALL copy `dispatch` values from the prompt that started the run or, for a `codex exec` call the run started, from the model and effort it sent.  It SHALL NOT report a model or effort from its own knowledge.

A Codex value ptp left unset SHALL be recorded as `codex-default`.  An entry missing either value SHALL be omitted whole, and `dispatch` SHALL be omitted when no entry remains.  An omission SHALL NOT change the terminal state or stop the write.

#### Scenario: A Codex run with an unset model

- **WHEN** an apply runs under `roles.main=codex` with effort `high` sent and no model sent
- **THEN** `stages/apply.json` carries `"dispatch": {"model": "codex-default", "effort": "high"}`

#### Scenario: A run that was given no values

- **WHEN** a writer reaches its terminal state and its prompt named no model
- **THEN** it writes the record without that entry, guesses nothing, and its report says the values were left out
