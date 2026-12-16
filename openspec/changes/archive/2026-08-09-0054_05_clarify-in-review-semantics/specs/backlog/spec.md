## ADDED Requirements

### Requirement: `in-review` is defined as converged-but-not-archived and the no-performer clause is retired

No live sentence of this capability SHALL assert that `in-review` has no performer, is awaiting a
performer, or is defined ahead of behavior that has not shipped. The clause inherited from
`0046_01_status-enum-and-default-columns` — **"`in-review` SHALL be part of the enum and SHALL have no
performer in this version"** — is retired by the MODIFIED entry-model requirement below, which states in
its place that `in-review` is written by exactly one row and left by exactly two, cross-referenced to the
requirement that supplies those rows rather than restating them.

The capability SHALL define `in-review` as **converged but not yet archived**, and SHALL state the
`blocked` / `in-review` distinction in exactly these terms: **`blocked` is missing the human
verification** — its `/ptp:full` did not converge — **and `in-review` is missing the archive**, its
`/ptp:full` having converged while `/ptp:backlog-run` performs neither archive nor commit.

The capability SHALL further state, once, the consequence that distinction has for the automated code
review: an `in-review` epic's code review has **already converged**, every slice having landed in
`ptp-full-apply`'s `processed` bucket for the epic to reach that status, so what `/ptp:backlog-continue`
performs for it is the **archive**, and the review gate is satisfied by **re-proving** the recorded
convergence rather than by re-running the review as a matter of course. It SHALL NOT state that the
review is never re-run: an ineligible marker SHALL leave the unconditional `/ptp:review-full` behavior
exactly as it was.

That distinction SHALL be **authored** in **one** location — the `ptp-backlog` skill's `in-review`
definition, the owner of the status enum and the transition table. Every other artifact of this
repository MAY repeat it, and where it does it SHALL do so **in the owner's terms and with the owner
named**, so that the repetition is an attributed summary rather than a second definition. No other
artifact SHALL introduce a variant framing of the distinction, qualify it, or add an obligation, bound,
or exception the owner does not state. Repeating the sentence with attribution is therefore permitted
and is what the corrected surfaces do; what is forbidden is a **second author**.

Statements that narrate the **history** of the value — that `0046_01` added it to the schema, the default
option table, and the configuration surface with no performer on any row, and that `0046_03` supplied its
two transitions — SHALL be preserved as history and SHALL NOT be read as live claims. This requirement
binds forward-looking prose only.

No transition-table row, guard, refusal, write shape, status value, default option name, or
configuration key SHALL be added, removed, or altered by this requirement. It is a correction of prose.

#### Scenario: The retired clause is absent from the capability

- **WHEN** the `backlog` capability's prose is searched for a clause asserting that `in-review` has no
  performer
- **THEN** no such clause is found in any forward-looking statement, and the entry model instead names
  `in-review` as written by one row and left by two, cross-referenced to the requirement supplying them

#### Scenario: A reader learns what distinguishes blocked from in-review

- **WHEN** a reader meets the `in-review` value at its definition
- **THEN** they are told it means converged but not yet archived, that `blocked` is missing the human
  verification while `in-review` is missing the archive, and that the epic's automated code review has
  already converged

#### Scenario: The distinction has exactly one author

- **WHEN** every artifact stating the `blocked` / `in-review` distinction is enumerated
- **THEN** exactly one of them authors it — the `ptp-backlog` skill's `in-review` definition — and every
  other states it in the owner's terms with that skill named as authoritative, none of them offering a
  variant framing or an obligation the owner does not state

#### Scenario: The correction claims no behavior change

- **WHEN** the transition table, its guards, the status enum, the default option table, and the
  `backlog.statusOptions` surface are compared before and after this change
- **THEN** they are identical, and no board, entry, or command behaves differently

#### Scenario: Historical narrative is not treated as a live claim

- **WHEN** a sentence recording that `0046_01` introduced `in-review` with no performer on any row is
  read after this change
- **THEN** it is preserved as provenance, is immediately qualified by the change that supplied the
  performers, and is not counted as a violation of this requirement

## MODIFIED Requirements

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be the **board item's node id**, an opaque string carrying no ptp-defined format.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of **seven** values, in this canonical order: `backlog`, `ready`, `in-progress`,
  `in-review`, `done`, `blocked`, `cancelled`. The first five SHALL be the **pipeline** values and the
  last two SHALL be **auxiliary** values that are not pipeline stages. `pending` SHALL NOT be a value of
  this enum.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report`,
  `folder-diff-unconfirmed`, or `user-confirmed-reconciliation`. Ids SHALL be unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string.

**`backlog` SHALL mean accepted but not yet ready to run, and `ready` SHALL mean ready to run.** The two
SHALL be the split of the single value `pending` that preceded them: `ready` SHALL carry every behavior
`pending` carried, and `backlog` SHALL be a state no rule of the previous version could express. The
canonical status order SHALL be the order listed above wherever an artifact enumerates the values.

**`in-review` SHALL mean converged but not yet archived**, and SHALL be written by exactly one row and
left by exactly two. Those rows SHALL NOT be restated here: they are supplied by the requirement *The
transition table brackets convergence with an `in-review` stage*. `blocked` and `in-review` are the two
statuses `/ptp:backlog-continue` settles, and they are missing different things — **`blocked` is missing
the human verification** and **`in-review` is missing the archive** — a distinction authored by the
`ptp-backlog` skill's `in-review` definition, which this capability cites rather than re-authors. The
value entered the schema, the default option table, and the configuration surface ahead of its behavior,
so neither had to be re-opened when the rows arrived; that ordering is recorded as history and SHALL NOT
be read as a live claim that the value has no performer.

Reading SHALL be tolerant. Exactly three fields — `id`, `title`, and `status` — SHALL be required; every
other recognized field MAY have no value in the store and SHALL be supplied **in memory only** with its
empty value (`""` for strings, `[]` for arrays, `null` for `runBaseline`, `createdAt`, and `updatedAt`).
An absent required field SHALL be reported as a validation problem and SHALL NOT be defaulted. `id`'s
requirement SHALL be satisfied **by construction** — the transport supplies a node id on every item — so
only `title` and `status` SHALL be able to be absent in practice, and this SHALL be stated rather than
left to inference.

A value of the wrong type, an out-of-enum `status`, or a malformed `attribution` or change-epic prefix
SHALL be reported as a validation problem and SHALL NOT be coerced to a valid value. A malformed `id`
SHALL NOT be among these conditions, a node id being unable to be malformed from ptp's perspective.

The fields `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL NOT be recognized fields of
the entry model, in the store or anywhere else. Data carrying one of those names SHALL be handled by the
unrecognized-data rule alone — preserved with its complete value, never reported as a validation problem,
and never read by any rule of this capability.

Data the entry model does not recognize SHALL be preserved with its name and its complete value, at every
recognized object scope, SHALL NOT be dropped, and SHALL NOT be reported as a validation problem.

#### Scenario: An entry supplying only the required fields is read without complaint

- **WHEN** an entry supplies only `title` and `status`, its `id` being the item's node id
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and writes nothing to the store

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry has no readable `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default status
  is assumed for it

#### Scenario: A stored `pending` status is out of enum

- **WHEN** an entry's `status` reads `pending`
- **THEN** a `malformed-entry` on `status` is raised, the value is not coerced to `ready` or to `backlog`,
  and the entry is repairable through `/ptp:backlog-edit`

#### Scenario: The entry model states no no-performer clause for `in-review`

- **WHEN** the entry model's `status` prose is read
- **THEN** `in-review` is defined as converged but not yet archived, written by one row and left by two
  which it cross-references rather than restates, and no sentence of it asserts the value has no performer
