# backlog-continue — delta for `0079_03_backlog-continue-phase-apply`

Adds the `phase:apply` mode, the `planned` candidate class, and the `/ptp:full-apply` settle flow.

## ADDED Requirements

### Requirement: The `phase:apply` mode selector and its accompanying issue text

`/ptp:backlog-continue` SHALL accept an optional `phase:apply` mode selector whose grammar,
detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule,
recognized-but-invalid refusal, and outer-session strip-before-use ordering are defined **by reference**
to `ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated. The body SHALL be an enum,
exactly `apply`; a body that is not `apply` (`phase:plan`, `phase:PLAN`, `phase:`) SHALL be
recognized-but-invalid and refuse exactly as `count:0` does. The token
SHALL persist nothing and SHALL be **recognized** rather than caught by the token-only refusal.

This **widens the precondition step-1 classification** (*The capability preflight is an aborting
precondition ahead of target selection*) to **bare, issue-text, or apply-mode**, detecting and
stripping a valid `phase:apply` candidate **first**; the precondition order, its count of **three**,
and branch-guard placement are unchanged. Apply-mode SHALL be a mode token, not a target selector: the
target stays store-resolved and the command still takes no change id, `epic:`/`story:` selector, or
backlog identifier.

A valid `phase:apply` candidate SHALL be **stripped before the residue is classified** by the existing
bare/issue-text rule: empty or whitespace-only residue carries **no brief**; residue containing issue
prose is the **verbatim brief**; residue that is **solely** other token-shaped words is a **refusal**
naming them, exactly as the standing token-only refusal specifies, and no apply flow runs.

**An accompanying brief SHALL be pass-through**: carried **verbatim** into every applied slice's apply
work as supplementary context, scoping, filtering, or reordering no slice.

#### Scenario: A valid apply body is recognized and bare apply carries no brief

- **WHEN** `/ptp:backlog-continue phase:apply` is invoked with no other text
- **THEN** the invocation is apply-mode with no brief, not caught by the token-only refusal

#### Scenario: An out-of-enum phase body refuses rather than falling back

- **WHEN** `phase:plan`, `phase:PLAN`, or `phase:` is supplied
- **THEN** the command refuses as recognized-but-invalid, exactly as `count:0` does, and no invalid body
  falls through to bare or issue-text

#### Scenario: Apply mode with only token-shaped residue refuses

- **WHEN** `/ptp:backlog-continue phase:apply model:opus.high` is invoked
- **THEN** the token is stripped, the residue `model:opus.high` is solely token-shaped, and the command
  refuses naming it as an unaccepted argument, running no apply flow

### Requirement: Apply-mode selects a `planned` candidate and drives `/ptp:full-apply` per prefix

Under `phase:apply`, the candidate class SHALL be every entry whose `status` is `planned` and whose
`changeEpics` is non-empty, superseding the bare/issue-text `blocked`/`in-review` set (*The candidate
set spans `blocked` and `in-review` with `blocked` taking precedence*) **for this mode only**; the
bare and issue-text flows SHALL NOT select a `planned` entry. The `malformed-entry` exclusion is
unchanged. Selection SHALL take the **head of `ptp-backlog`'s canonical order** and SHALL NOT refuse
for multiplicity, every `planned` candidate needing identical treatment. The report SHALL name the
entry chosen, how many `planned` candidates remain, and
`/ptp:backlog-continue phase:apply` for the next. With **zero** `planned` candidates the command SHALL
refuse, worded over the recorded change, pointing at `/ptp:backlog-edit` and
`/ptp:backlog-run phase:plan`.

For the selected candidate, for each prefix in `changeEpics` in **array order**, and for each of that
prefix's change folders in **ascending story order** under the **bound resolved workspace root**, the
command SHALL drive **`/ptp:full-apply`** — one drive per prefix, `/ptp:full-apply` owning per-slice
apply and review-full iteration. The lookup SHALL be anchored at that one bound root as the bare
flow's is; a prefix naming no folder SHALL be skipped and noted, and a wholly-absent prefix set SHALL
be disclosed rather than refused.

`/ptp:full-apply` SHALL own per-slice apply, `/ptp:review-full`, and `codex.mode` resolution;
`/ptp:backlog-continue` SHALL invoke `/ptp:review-full` **nowhere directly** and SHALL resolve
`codex.mode` **nowhere**, in apply-mode as on every other flow. Apply-mode SHALL run **unwrapped in the
outer session**, so the inline `/ptp:full-apply` Workflow is **level 1**, and apply-mode SHALL NOT be
wrapped in a `ptp-run-at-model` main run. A present brief SHALL be passed **verbatim** to each drive.

#### Scenario: Apply mode selects a `planned` candidate and applies every prefix

- **WHEN** `/ptp:backlog-continue phase:apply` runs against a `planned` entry whose `changeEpics` holds
  two prefixes
- **THEN** the command drives `/ptp:full-apply` for each prefix in array order, over each prefix's
  folders in ascending story order under the bound workspace root

#### Scenario: Zero `planned` candidates refuse

- **WHEN** `/ptp:backlog-continue phase:apply` runs against a board with no `planned` candidate
- **THEN** apply-mode refuses worded over the recorded change, pointing at `/ptp:backlog-edit` and
  `/ptp:backlog-run phase:plan`

#### Scenario: The bare flow never selects `planned`

- **WHEN** a bare `/ptp:backlog-continue` runs against a board whose only recorded-change entries are
  `planned`
- **THEN** the bare flow selects no `planned` entry

### Requirement: Apply-mode settles `planned` to `in-review` or `blocked` and reports the outcome

Apply-mode's convergence decision SHALL be **mechanical and all-or-nothing**: **converged** when every
slice of every prefix in `changeEpics` landed in `ptp-full-apply`'s `processed` bucket, **not
converged** on anything else — a slice left `applied (review pending)` or `never-started`, or an empty,
absent, or mixed report. A non-converged drive SHALL halt the settle.

On convergence the command SHALL commit **`planned → in-review`** (the row `0079_01` added) as **one
write group** — the `runBaseline` clear as a payload write, normally `skipped-identical`, and
`status: in-review` as the single commit dispatched last — with **`changeEpics` retained, no row planned
for it**, and **no `notes` line**. On a halt it SHALL commit **`planned → blocked`** as one write group,
appending a terminal-state `notes` line, clearing `runBaseline`, and retaining `changeEpics`. In both
branches the pre-write step — re-read and re-confirm the target is still `planned` with the same
`changeEpics` — SHALL be discharged by the write contract's two re-reads, and the command SHALL
**refuse rather than write** if the target changed.

A partial or failed settle write SHALL reuse the existing partial-resume contract with `planned` as the
source status, and the epic SHALL NOT be reported as settled on any non-`complete` write.

The command SHALL act on **at most one** backlog entry per invocation and SHALL never chain into
`/ptp:backlog-run`. A later **bare** `/ptp:backlog-continue` SHALL take a resulting `in-review` entry to
`done` under the unchanged `in-review → done` row; apply-mode SHALL write `done` nowhere. The apply-mode
report SHALL name the selected candidate, each prefix's results, the convergence outcome, the resulting
status, any brief, every unselected `planned` candidate with its next-invocation pointer, and the next
command.

#### Scenario: Apply-mode convergence settles `planned` to `in-review`

- **WHEN** apply-mode drives `/ptp:full-apply` and every slice of every prefix lands in the `processed`
  bucket
- **THEN** the command commits `planned → in-review` in one write group, the `runBaseline` clear
  dispatched first, `changeEpics` retained with no row planned, and no `notes` line appended

#### Scenario: A non-converged apply halts and settles `planned` to `blocked`

- **WHEN** apply-mode drives `/ptp:full-apply` and one slice is left `applied (review pending)`
- **THEN** the settle halts, the command commits `planned → blocked`, appending a terminal-state
  `notes` line and clearing `runBaseline`, with `changeEpics` retained

#### Scenario: An in-review result is taken to done by a later bare invocation

- **WHEN** apply-mode has settled an entry to `in-review` and `/ptp:backlog-continue` is later invoked
  bare
- **THEN** the bare flow takes it to `done` under the unchanged `in-review → done` row, apply-mode
  having written `done` nowhere
