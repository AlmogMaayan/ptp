# plugin-docs — delta for 0051_01_backlog-run-board-column-order

The board's card order becomes the run order, so the one-time board-setup material has to say so — and has
to state the one bound that keeps the claim honest.

## MODIFIED Requirements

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
option, and **no** card, and SHALL additionally state that ptp does not **reorder** the field, its
options, or any **card** — the documented order being an instruction to the reader, never something ptp
establishes or enforces.

The material SHALL additionally state that the **vertical order of the cards inside the `Ready` column is
the run order**: a backlog runner takes the top card first and works down, so re-prioritising is dragging a
card up the column, an act performed by the reader and never by ptp. It SHALL name **`ptp-backlog`** as the
owner of that order, per the naming obligation below, and SHALL introduce no bound or exception that skill
does not state. It SHALL also state the one bound that
makes that claim honest — that ptp reads the **project's** card order, which is what a board view shows when
that view applies no sort of its own, and that a view the reader has explicitly sorted by some other field
displays an order ptp neither sees nor follows. It SHALL NOT describe ptp as detecting, honoring, or
correcting such a view.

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
  does not reorder the field, its options, or any card

#### Scenario: A reader learns how to choose what runs next

- **WHEN** a reader of the board-setup material wants a particular epic to run before the others
- **THEN** the material tells them to drag its card to the top of the `Ready` column, states that the
  runner takes the top card first, names `ptp-backlog` as the owner of that order, and notes that a view
  they have explicitly sorted by another field shows an order ptp does not follow
