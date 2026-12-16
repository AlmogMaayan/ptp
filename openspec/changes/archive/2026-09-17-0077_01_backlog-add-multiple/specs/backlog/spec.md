## ADDED Requirements

### Requirement: `/ptp:backlog-add-multiple` creates several backlog entries from one free-text request

`/ptp:backlog-add-multiple` SHALL accept one free-text request describing several epics, segment it
into **N deliverable-epic descriptions**, and create one backlog entry per description, each persisted
as its **own operation** of the ordered write sequence and reported in its own right.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require a **non-empty request** in the text remaining after that
token is stripped, and otherwise STOP in the outer session — before the branch guard and before any
main run — never inventing an epic to fill an empty request; run the `ptp-branch-guard` preamble; then
start exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose
prompt states that the main run's own branch-guard check is a no-op and that it must not launch
`ptp-branch-prep`. The main run SHALL start no further main run.

Inside the main run the command SHALL segment the request into N self-contained deliverable-epic
descriptions autonomously — asking no clarifying question and imposing no delimiter grammar on the
prose — and, for each description in order, compose the entry in memory and persist it exactly as
`/ptp:backlog-add` persists one entry: an item creation carrying the composed title and body, then
**`status: backlog`** as the single commit write, with the pre-dispatch snapshot, the pre-write field
check, and the write journal all applying per operation. A request that segments to **exactly one**
description SHALL be created as one operation, behaving as `/ptp:backlog-add`.

Each epic SHALL be **one operation** of the ordered write sequence, never one operation carrying more
than one commit: an operation writing `status` on more than one entry is refused before its first
dispatch, so N epics are N operations. No identifier SHALL be allocated and none SHALL be written; each
created entry's `id` is the node id its creation returned.

The command SHALL settle the operations sequentially and **fail-stop across operations**: on the first
operation that does not settle it SHALL halt, report that operation's verdict, name the entries already
created by `id`, `title`, and `status: backlog`, and report the remaining descriptions as
not-attempted. It SHALL issue no compensating write, so an earlier settled create is never rolled back,
and it SHALL NOT claim that a mid-run failure left the store unchanged.

On the settled entries the report SHALL, in addition to each created entry's `id`, `title`, and
`status`, **state that the entries are not yet ready to run** and name **`/ptp:backlog-edit` performing
`backlog` → `ready`** — the transition table's row, cited and never copied — as the promotion that
makes `/ptp:backlog-run` able to take them. That statement is withheld with the status for any operation
whose verdict does not settle a `backlog` status.

The command SHALL be autonomous — it SHALL ask no clarifying questions and SHALL NOT pause for approval
— and SHALL NOT chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and
SHALL NOT commit or archive.

#### Scenario: A multi-epic request creates one entry per description

- **WHEN** `/ptp:backlog-add-multiple` is given a request that segments into three deliverable-epic
  descriptions
- **THEN** three entries are created, each as its own operation whose single commit is `status:
  backlog` written last, no identifier write is dispatched, and the report names each entry and states
  it is not yet ready to run, naming `/ptp:backlog-edit` performing `backlog` → `ready`

#### Scenario: A single-epic request behaves as `/ptp:backlog-add`

- **WHEN** the request segments into exactly one description
- **THEN** one entry is created as one operation, `status: backlog` written last as the single commit

#### Scenario: An empty request STOPs before any write

- **WHEN** the text remaining after the `model:` token is stripped is empty
- **THEN** the command STOPs in the outer session before the branch guard and before any main run, and
  invents no epic

#### Scenario: A failure mid-run halts and reports what landed

- **WHEN** an earlier operation settled and a later operation's commit fails
- **THEN** the command halts, names the already-created entries by node id and title, reports the
  failing operation's verdict and the remaining descriptions as not-attempted, issues no compensating
  write, and does not claim the store is unchanged

#### Scenario: No operation carries more than one commit

- **WHEN** the command creates N entries from one request
- **THEN** it dispatches N operations, each with at most one `status` commit, and never one operation
  writing `status` on more than one entry

### Requirement: README documents `/ptp:backlog-add-multiple`

The README SHALL document `/ptp:backlog-add-multiple` in both its command catalog and its
Quick-reference card, each in the format its own location already uses: the command catalog in the
established table-row format, and the Quick-reference card in that card's existing arrow-and-comment
column format. The entry SHALL state that the command takes one free-text request, creates several
backlog entries parked in `Backlog`, and is autonomous.

The plugin manifests SHALL remain command-free: `/ptp:backlog-add-multiple` SHALL be discovered from
`commands/backlog-add-multiple.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added to
any manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-add-multiple` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as the
  surrounding entries

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-add-multiple.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it
