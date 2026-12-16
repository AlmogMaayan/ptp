# plugin-docs — delta for 0046_04_board-setup-docs-and-migration

`openspec/specs/plugin-docs/spec.md` today constrains the `/ptp:archive-and-deploy` catalog entry, the
selector grammar, command registration, the codex config placeholder, and the telemetry surface. It
constrains **none** of the epic-backlog documentation, which is why the board-setup table could be
rewritten twice (`0045_01`, `0045_02`) with no delta at all.

This delta adds **two** requirements. Both bind `README.md` to *agree with* the contracts owned by the
`backlog`, `backlog-github-projects`, and `github-projects-mcp` capabilities. Neither **independently
defines** the `status` enum, the mapping of enum key onto board option name(s), the ready-set rule, or
the transition table — a documentation capability that defined them would become a second source of
truth, and the first drift between the two would have no tie-break. Where a requirement below names one
of those facts (that `/ptp:backlog-run` takes the `Ready` entries, for instance), it names it **only** to
make the README's obligation to agree checkable; the owning skill decides the fact, and on any drift the
skill wins and the README — and this delta — are what is wrong.

Requirement 1 does name the five **workflow option names and their order**, and the two ptp-written
ones, for two reasons that do not make it a second source of truth: the *order* is a documentation fact
no skill states (ptp neither establishes nor enforces option order), and a docs requirement that named
no option could not be checked against the README at all. Those names stay subordinate by that
requirement's own *"SHALL agree with the default table owned by the `ptp-backlog` skill"* clause — on any
drift the skill wins.

## ADDED Requirements

### Requirement: README documents the five-column board setup and creates nothing

`README.md`'s **one-time board setup** material SHALL instruct a reader to create a `Status` single-select
field whose workflow options are, **in this order**, `Backlog`, `Ready`, `In Progress`, `In Review`,
`Done`. It SHALL additionally name the `Blocked` and `Cancelled` options as options **ptp writes** when a
run halts or an epic is cancelled — not as columns a card is moved through by hand — and SHALL NOT
present them as part of the ordered workflow sequence. It SHALL keep `Cancelled` and `Canceled` as two
accepted spellings, so a board carrying only one of them does not read as misconfigured.

The echoed default option table in that material SHALL agree with the default table owned by the
`ptp-backlog` skill, SHALL cover every entry `status` value, and SHALL NOT offer `Todo` as a default
option name for any status. The README SHALL NOT contain `Todo` or `pending` as a *currently supported
default option name* anywhere in its forward-looking prose; historical version-history entries and the
migration material below are the only places those strings may appear.

The material SHALL continue to state that ptp creates **no** project, **no** custom field, **no** `Status`
option, and **no** card, and SHALL additionally state that ptp does not **reorder** the field or its
options — the documented order being an instruction to the reader, never something ptp establishes or
enforces.

Where this material describes a rule owned by a skill, it SHALL name the owning skill as authoritative
and SHALL NOT introduce any obligation, bound, or exception the owner does not state.

#### Scenario: A new user builds a working board from the README alone

- **WHEN** a reader who has never used ptp follows `README.md`'s one-time board setup
- **THEN** they are told to create a `Status` single-select field carrying `Backlog`, `Ready`,
  `In Progress`, `In Review`, `Done` in that order, plus `Blocked` and `Cancelled` described as options
  ptp writes rather than columns to drag through, and the board they build is read by ptp without a
  further correction

#### Scenario: The default option table carries no dropped name

- **WHEN** the README's echoed default option table is compared with the default table the `ptp-backlog`
  skill owns
- **THEN** the two agree on every status, and neither offers `Todo` as a default option name

#### Scenario: The docs do not credit ptp with board mutation

- **WHEN** the board-setup material is read
- **THEN** it states that ptp creates no project, custom field, `Status` option, or card, and that it
  does not reorder the field or its options

### Requirement: README documents the migration path off the old option names and the Backlog/Ready split

`README.md` SHALL carry a dedicated migration subsection, placed with the board-setup material rather
than only in the version history, addressed to a reader whose board was built under the previous
instructions. It SHALL state, without hedging, all of the following:

- ptp still creates and reorders **nothing** on the board, unchanged by this change — the migration is
  performed by the reader, through a board edit or a configuration key, and by no ptp command.
- A board built under the previous instructions keeps working **only insofar as its option names still
  match** the current default table; the names that still match SHALL be named, so the reader can tell
  what is unaffected.
- `Todo` no longer maps to any status by default. The consequence for entries carrying it SHALL be stated
  in user-facing terms and SHALL be **cited** to the owning skill's problem vocabulary rather than
  restated with a code name.
- The supported remedies are exactly two, and both SHALL be stated: rename or add the board's columns to
  the current names, or configure `backlog.statusOptions` to restore the previous spellings.

It SHALL further state the consequence a rename alone does **not** cover: the `Backlog` / `Ready`
distinction is a **workflow change**, not a renaming, so after migrating, epics sitting in `Backlog` are
**not** taken by `/ptp:backlog-run` until they are moved to `Ready`. The README SHALL NOT describe a pure
column rename as restoring the previous behavior.

`README.md`'s backlog **command catalog** SHALL agree with this: the entry `/ptp:backlog-add` creates
SHALL be described as landing in the parked column rather than the runnable one; `/ptp:backlog-run` SHALL
be described as taking the `Ready` entries; and the state a converged epic is left in, and the command
that carries it to `done`, SHALL match the transitions the owning skills define.

The **quick-reference material** SHALL carry the first two of those facts — that an added epic lands
parked and that the runner takes the `Ready` entries — and SHALL NOT contradict the other two. It is a
one-line-per-command card, so it is bound to not being wrong rather than to being complete; the catalog
is where completeness is required.

#### Scenario: A user with an old board learns what broke and how to fix it

- **WHEN** a reader whose board carries a `Todo` column consults `README.md` after this change
- **THEN** the migration subsection tells them that ptp changed nothing on their board, which of their
  option names still match, that `Todo` maps to nothing by default, and both remedies — renaming or
  adding columns, or setting `backlog.statusOptions`

#### Scenario: The docs do not sell a rename as a full restoration

- **WHEN** the migration material is read
- **THEN** it states that `Backlog` and `Ready` are a workflow distinction rather than a renaming, and
  that migrated epics are not run until they are moved to `Ready`

#### Scenario: The command narrative matches the shipped transitions

- **WHEN** the README's backlog command catalog and quick-reference material are compared with the
  behavior the backlog skills define
- **THEN** the described landing column for a newly added epic, the set `/ptp:backlog-run` takes, and the
  state a converged epic is left in all agree with those skills, and no status name appears that the
  status enum does not contain
