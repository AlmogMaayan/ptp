# plugin-docs Specification

## Purpose
TBD - created by archiving change 0009_03_readme-and-registration. Update Purpose after archive.

## Requirements

### Requirement: README command catalog lists `/ptp:archive-and-deploy`

The README command catalog SHALL list `/ptp:archive-and-deploy` alongside the other ptp commands, in
the same entry format used for the existing `/ptp:archive` and `/ptp:deploy` entries (the command name
wrapped in backticks inside a bold span — e.g. ``**`/ptp:archive-and-deploy`**`` — an em-dash, then a
prose description). The entry SHALL describe the command as: archive each
resolved change through the existing archive gates in story order, then run the deploy pipeline once on
the current branch only if every archive succeeded; it accepts a change selector (including `epic:all`),
refuses to run on `master`/`main`, and never self-approves a PR. The command SHALL also appear in the
README Quick-reference card.

#### Scenario: README documents /ptp:archive-and-deploy in the Shipping subsection

- **WHEN** a reader opens `README.md` at the Shipping subsection of the step-by-step workflow (where
  `/ptp:deploy` and `/ptp:merge-to-master` are documented)
- **THEN** a `/ptp:archive-and-deploy` entry is present in the same bold-command + prose format as its
  archive/deploy siblings, stating it archives each resolved change through the existing gates in story
  order and then deploys once on the current branch only if every archive succeeded, accepts a selector,
  refuses on `master`/`main`, and never self-approves

#### Scenario: Quick-reference card surfaces the command

- **WHEN** a reader scans the README Quick-reference card
- **THEN** a one-line `/ptp:archive-and-deploy` entry is present in a ship-related group, consistent with
  the prose catalog entry

### Requirement: README selector grammar documents the `epic:all` form

The README selector-grammar documentation SHALL include the `epic:all` form. Because `README.md`
contains a selector-grammar table under **## Change ids and selectors**, an `epic:all` row SHALL be
added to that table, with resolution text matching slice 0009_01 — all active changes across every epic,
`(epic, story)` ascending, with legacy/unprefixed ids appended after. The `epic:all` form SHALL also
appear in the Quick-reference card's selectors line so the two representations stay consistent.

#### Scenario: selector table includes an epic:all row matching slice 0009_01 semantics

- **WHEN** a reader opens the README **## Change ids and selectors** selector table
- **THEN** an `epic:all` row is present whose "resolves to" text states all active changes across every
  epic in `(epic, story)` ascending order with legacy ids appended after — the same semantics slice
  0009_01 defines for the `epic:all` selector

#### Scenario: Quick-reference card selectors line includes epic:all

- **WHEN** a reader scans the Quick-reference card's `Selectors (...)` line
- **THEN** `epic:all` is listed alongside the other selector forms (`epic:XXXX`, `epic:XXXX story:NN`,
  `story:NN`, bare id, omit), consistent with the prose selector table

### Requirement: command registration is consistent with the plugin's discovery mechanism

Command registration SHALL be consistent with how the plugin discovers commands. The ptp plugin
auto-discovers slash commands from `commands/*.md`; the `.claude-plugin` manifest files
(`plugin.json`, `marketplace.json`) do not enumerate commands. Therefore the new
`/ptp:archive-and-deploy` command SHALL require no manifest command entry, and this slice SHALL make no
manifest edit — it SHALL verify (as a no-op) that neither manifest file contains a command list.

#### Scenario: manifest needs no command entry (auto-discovery verify-no-op)

- **WHEN** the `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` files are inspected for
  the new `/ptp:archive-and-deploy` command's registration
- **THEN** neither manifest enumerates commands, the command is auto-discovered from
  `commands/archive-and-deploy.md`, and no manifest edit is required or made by this slice

### Requirement: README codex config example uses an unmistakable placeholder model id

The README config example block in the **## Configuration** section SHALL express its `codex.model`
value as an unmistakable fill-in placeholder — specifically the angle-bracket form
`"<your-codex-model-id>"` — rather than any real-looking concrete or fictional model id (in particular
it SHALL NOT use `"gpt-5.6"`). The README SHALL NOT contain the string `gpt-5.6` anywhere.

Immediately adjacent to that example block (after its closing code fence and before the first per-key
subsection), the README SHALL include a caveat stating that the `model` value is an illustrative
placeholder that must be replaced with a model id the reader's own Codex CLI/account supports (or the
key omitted to fall back to the reader's `~/.codex/config.toml`), and that a value Codex does not
recognize is rejected and Codex falls back to its own default model.

#### Scenario: config example shows a placeholder, not a real-looking id

- **WHEN** a reader opens `README.md` at the **## Configuration** section and reads the example config
  JSON block
- **THEN** the `codex.model` value is the angle-bracket placeholder `"<your-codex-model-id>"`, and the
  string `gpt-5.6` does not appear anywhere in `README.md`

#### Scenario: a caveat warns the value must be an account-supported model id

- **WHEN** a reader reads the lines immediately after the config example block, before the first
  per-key subsection
- **THEN** a caveat is present stating the `model` value is an illustrative placeholder to be replaced
  with a model id the reader's own Codex CLI/account supports (or omitted to use their
  `~/.codex/config.toml`), and that an unrecognized value is rejected and Codex falls back to its
  default model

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

### Requirement: README documents the plan-review banned-manual-task check

The README entry for **`/ptp:review-plan`** in the step-by-step workflow SHALL state that the
artifact-quality gate enforces the no-manual-task rule for `tasks.md` — that it flags any task a human
rather than the implementing agent must perform, and that such a finding is a High. The entry SHALL
keep its existing format (the bold backticked command, its optional/single-reviewer marker, an
em-dash, then prose) and its existing statements that the gate reports PASS / WARN / FAIL and is
advisory.

Because this change adds no command, no new Quick-reference card row and no new selector-grammar row
SHALL be added; the Quick-reference card SHALL be left unchanged.

#### Scenario: README states the check under /ptp:review-plan

- **WHEN** a reader opens `README.md` at the `/ptp:review-plan` entry in the Step 2 — Plan subsection
- **THEN** the entry states that the gate flags `tasks.md` tasks requiring manual QA, manual testing,
  or any human executor, and that such a finding is classified High

#### Scenario: The command catalog gains no new command row

- **WHEN** a reader scans the README Quick-reference card
- **THEN** it is unchanged by this change, no new command having been added

### Requirement: README glosses the `In Review` column and describes the settle command's review as a gate

`README.md`'s **one-time board setup** material SHALL gloss the `In Review` option where it lists the
ordered workflow options. The gloss SHALL state that `In Review` means **converged but not yet archived**
and SHALL NOT describe it as a column awaiting a code review. It SHALL be attached to the option list
itself, so a reader building a board from the README alone cannot learn the column's name without also
learning its meaning. Adding the gloss SHALL change neither the option names, their order, nor the
existing obligations governing `Blocked` and `Cancelled`.

The gloss SHALL be a **citation** of the `ptp-backlog` skill's definition, per this capability's existing
rule that material describing a rule owned by a skill names the owning skill as authoritative and
introduces no obligation, bound, or exception the owner does not state. It SHALL NOT author a new
definition, and it SHALL NOT restate the transition table, the guards, or the marker's eligibility
predicate.

`README.md`'s backlog **command catalog** SHALL describe `/ptp:backlog-continue`'s review step as a
**gate** rather than as an automated review the epic still owes: the gate satisfied either by an eligible
review-convergence marker, which skips the review, or by `/ptp:review-full` driven to convergence when it
is not. No sentence of the catalog or of the quick-reference material SHALL present a converged
`in-review` epic as awaiting an automated code review. The catalog SHALL continue to name
`/ptp:backlog-continue` as the only command that reaches `done`, and its description of the archive as
the remaining work SHALL be preserved.

Where the README distinguishes the two settle-able statuses, it SHALL do so in the owner's terms —
`blocked` is missing the human verification, `in-review` is missing the archive — and SHALL NOT invent a
third framing.

The **quick-reference material** SHALL not contradict either fact. It is a one-line-per-command card, so
it is bound to not being wrong rather than to being complete; the catalog and the board-setup material
are where completeness is required.

Historical version-history entries SHALL be exempt from these obligations, which bind forward-looking
prose only.

#### Scenario: A board builder learns what the column means

- **WHEN** a reader who has never used ptp follows `README.md`'s one-time board setup
- **THEN** the ordered option list still reads `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`, and
  `In Review` carries a gloss stating it means converged but not yet archived

#### Scenario: The gloss cites rather than authors

- **WHEN** the `In Review` gloss is compared with the `ptp-backlog` skill's definition of the status
- **THEN** the gloss agrees with it, names that skill as authoritative, and introduces no obligation,
  bound, or exception the skill does not state

#### Scenario: The catalog does not present the review as outstanding work

- **WHEN** the README's `/ptp:backlog-continue` catalog row is read
- **THEN** it describes the review as a gate satisfied by an eligible marker or by a converged
  `/ptp:review-full`, names the archive as the work an `in-review` epic still owes, and still names the
  command as the only one that reaches `done`

#### Scenario: The two settle-able statuses are distinguished in the owner's terms

- **WHEN** the README distinguishes `blocked` from `in-review`
- **THEN** it says `blocked` is missing the human verification and `in-review` is missing the archive, and
  offers no third framing

#### Scenario: The quick reference does not contradict the catalog

- **WHEN** the quick-reference material is compared with the catalog and the board-setup material
- **THEN** no line of it presents `in-review` as awaiting an automated code review, and none contradicts
  the gloss

### Requirement: Documentation names the single source of the vendored OpenSpec skills

`README.md` SHALL document that the OpenSpec skills are maintained in exactly one place —
`skills/openspec-*/` — that `.claude/skills/openspec-*/` and `.codex/skills/openspec-*/` are generated
copies that SHALL NOT be hand-edited, and that `node scripts/sync-openspec-skills.js` regenerates them
while `node scripts/sync-openspec-skills.js --check` verifies them without writing.

#### Scenario: A contributor learns where to edit an OpenSpec skill

- **WHEN** a contributor reads the README looking for where to change `openspec-explore`'s behavior
- **THEN** the README directs the edit to `skills/openspec-explore/SKILL.md`, states that the two
  vendored copies are generated and must not be edited directly, and names both the regeneration and
  the verification command

### Requirement: README records that an installed Superpowers SessionStart hook is outside PTP's reach

`README.md` SHALL carry a short caveat, placed with the prerequisites material, stating that an
installed Superpowers plugin registers its own `SessionStart` hook, that the hook can inject
`superpowers:using-superpowers` and direct an agent toward applicable Superpowers skills, and that PTP
cannot neutralize another plugin's hook — so an installed Superpowers plugin can put Superpowers
instructions in play **independently of** PTP's own invocations. The caveat SHALL NOT claim that PTP's
own invocations are irrelevant, because PTP does still invoke Superpowers today.

The caveat SHALL NOT state or imply that Superpowers is optional, deprecated, or no longer used by PTP,
and SHALL NOT describe a migration to PTP-owned replacement skills, because neither is true until the
slice that removes the invocations lands. The existing Superpowers prerequisite row SHALL be left
unchanged.

Because this change adds no command and alters no runtime behavior, it SHALL make no plugin version bump
and no README version-history entry: `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
SHALL be byte-identical after the change, the epic's single version bump being owned by its
version-bump slice.

#### Scenario: A reader learns the hook is not something PTP controls

- **WHEN** a reader consults `README.md`'s prerequisites material
- **THEN** a caveat states that an installed Superpowers plugin's `SessionStart` hook can inject
  `superpowers:using-superpowers` and that PTP cannot neutralize another plugin's hook

#### Scenario: The caveat does not announce a dependency removal

- **WHEN** the caveat is read alongside the existing Superpowers prerequisite row
- **THEN** the two do not contradict each other, the prerequisite row is unchanged, and no sentence says
  Superpowers is optional, deprecated, or no longer used

#### Scenario: The manifests are untouched

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared before and
  after the change
- **THEN** both are byte-identical and the README version history has gained no entry

### Requirement: The 0.3.0 bump is declared in lockstep and recorded as a milestone, not a compatibility break

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`) — the bump moving both declarations
together to the same string, whatever that string is at the time — and both files SHALL remain valid
JSON after it. The two declarations must
match because `/ptp:version` and `/ptp:update` resolve the installed version from the former and the
latest available version from the latter, so any drift between them produces a false verdict for
every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s version-history table SHALL gain exactly one new entry for `0.3.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table. That
entry SHALL state that the bump is a deliberate milestone marker for the token-reduction program
rather than a compatibility break, and that no command, skill, agent, workflow, or behavior changed
with it — because PTP publishes no API-compatibility contract tied to its version number.

Existing version-history entries SHALL NOT be modified: the table is append-only history, so the
`0.2.38` row SHALL still read `0.2.38` and describe what shipped under that version.

The bump SHALL alter no command, skill, agent, workflow, or script, and SHALL NOT change how
`/ptp:version` or `/ptp:update` resolve or compare versions — only the value those commands read
moves. In particular the `version-command` capability SHALL be untouched by it, since it hardcodes
no version number anywhere.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after a
  version bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are the same bumped
  string, and both files parse as valid JSON

#### Scenario: The bump changes no other manifest field

- **WHEN** the bump's diff for each manifest is inspected
- **THEN** the only difference in each file is its version value, every other key, value, and
  ordering being unchanged

#### Scenario: The README records the bump as a milestone, not a compatibility break

- **WHEN** `README.md`'s version-history table is read
- **THEN** a `0.3.0` entry heads the table, and it states that the bump is a deliberate milestone
  marker rather than a compatibility break and that no command, skill, agent, workflow, or behavior
  changed with it

#### Scenario: Historical version-history entries are preserved

- **WHEN** the version-history rows below the new entry are read
- **THEN** the `0.2.38` row is present and unmodified, still describing what shipped under `0.2.38`,
  and no earlier row has been renumbered or rewritten

#### Scenario: Version resolution behavior is unchanged

- **WHEN** `/ptp:version` runs after the bump
- **THEN** it resolves the installed and latest versions by exactly the method it used before,
  reporting the new value with no change to the resolution, fallback, or comparison rules

### Requirement: The 0.7.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.7.0`,
and both files SHALL remain valid JSON after it. The two declarations must match because
`/ptp:version` and `/ptp:update` resolve the installed version from the former and the latest
available version from the latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL gain exactly one new entry for `0.7.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table. That
entry SHALL name the new top-level `tdd` config key (values `advisory | mandatory`, default
`advisory`) and summarize the epic's behavior changes across its slices. Existing version-history
entries SHALL NOT be modified: the table is append-only history.

The bump SHALL alter no command, skill, agent, workflow, or script, and SHALL NOT change how
`/ptp:version` or `/ptp:update` resolve or compare versions — only the value those commands read
moves.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the
  bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.7.0"`, and
  both files parse as valid JSON

#### Scenario: The bump changes no other manifest field

- **WHEN** the bump's diff for each manifest is inspected
- **THEN** the only difference in each file is its version value, every other key, value, and
  ordering being unchanged

#### Scenario: The README records the bump as one changelog entry naming the tdd key

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.7.0` entry heads the table, naming the `tdd` config key and its
  `advisory | mandatory` values and `advisory` default, and the historical rows below it are
  unmodified

#### Scenario: Version resolution behavior is unchanged

- **WHEN** `/ptp:version` runs after the bump
- **THEN** it resolves the installed and latest versions by exactly the method it used before,
  reporting the new value with no change to the resolution, fallback, or comparison rules

### Requirement: The 0.8.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.8.0`,
and both files SHALL remain valid JSON after it. The two declarations must match because
`/ptp:version` and `/ptp:update` resolve the installed version from the former and the latest
available version from the latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL gain exactly one new entry for `0.8.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table. That
entry SHALL summarize epic 0067's behavior across all five prior slices, each clause tagged with its
owning slice id (`0067_01`–`0067_05`). Existing version-history entries SHALL NOT be modified: the
table is append-only history.

The bump SHALL alter no command, skill, agent, workflow, or script behavior, and SHALL NOT change
how `/ptp:version` or `/ptp:update` resolve or compare versions — only the value those commands read
moves.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the
  bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.8.0"`, and
  both files parse as valid JSON

#### Scenario: The bump changes no other manifest field

- **WHEN** the bump's diff for each manifest is inspected
- **THEN** the only difference in each file is its version value, every other key, value, and
  ordering being unchanged

#### Scenario: The README records the bump as one changelog entry covering all five slices

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.8.0` entry heads the table, summarizing epic 0067 with each clause tagged by
  its owning slice id `0067_01` through `0067_05`, and the historical rows below it are unmodified

#### Scenario: Version resolution behavior is unchanged

- **WHEN** `/ptp:version` runs after the bump
- **THEN** it resolves the installed and latest versions by exactly the method it used before,
  reporting the new value with no change to the resolution, fallback, or comparison rules

### Requirement: README documents `/ptp:backlog-draft-to-ready`

`README.md` SHALL document `/ptp:backlog-draft-to-ready` in both its command catalog and its
Quick-reference card, each in the format its own location already uses (the command catalog's table
and the Quick-reference card's arrow-and-comment column).  The entry SHALL state that the command promotes every `backlog`
(parked) entry to `Ready` in one invocation, that it touches no entry in any other status, and that it
is autonomous.  It SHALL NOT state that the command creates, deletes, or runs entries.

The plugin manifests SHALL remain command-free: `/ptp:backlog-draft-to-ready` SHALL be discovered from
`commands/backlog-draft-to-ready.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added
to any manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-draft-to-ready` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as
  the surrounding entries, describing a one-shot promotion of every parked entry to `Ready`

### Requirement: The 0.15.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.15.0`,
and both files SHALL remain valid JSON after it.  The two declarations must match because
`/ptp:version` and `/ptp:update` resolve the installed version from the former and the latest
available version from the latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL gain exactly one new entry for `0.15.0`, in the table's
existing `| **version** | prose |` row shape and at the top of its descending-order table.  That
entry SHALL name the new `/ptp:backlog-draft-to-ready` command (0077_02).  Existing version-history
entries SHALL NOT be modified: the table is append-only history.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the
  bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.15.0"`, and
  both files parse as valid JSON

#### Scenario: The README records the bump as one changelog entry naming the command

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.15.0` entry heads the table, naming `/ptp:backlog-draft-to-ready`, and the
  historical rows below it are unmodified

### Requirement: README documents the `/ptp:backlog` title and GitHub-id display

`README.md` SHALL document, in both its backlog command catalog and its Quick-reference card, that the
`/ptp:backlog` view shows each entry's ticket title and its GitHub board node id.  Each location SHALL
keep the format it already uses: the command catalog's table row and the Quick-reference card's
arrow-and-comment column.  The documentation SHALL NOT describe the displayed id as a human GitHub
issue/PR number, and SHALL NOT claim the view shows an issue/PR number or URL.

The plugin manifests SHALL remain command-free: this documentation change SHALL add no manifest command
list entry.

#### Scenario: The README notes the title and GitHub id in both locations

- **WHEN** a reader looks up `/ptp:backlog` in the README command catalog and Quick-reference card
- **THEN** both note that the view shows each entry's title and its GitHub board node id, in the format
  the surrounding entries use, and neither calls the id a human issue/PR number

### Requirement: The 0.16.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL be bumped in lockstep in `.claude-plugin/plugin.json` (`.version`) and in
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both moving to the same string `0.16.0`, and
both files SHALL remain valid JSON after it.  The two declarations must match because `/ptp:version` and
`/ptp:update` resolve the installed version from the former and the latest available version from the
latter, so any drift produces a false verdict for every installation.

The bump SHALL change nothing in either manifest but that version value: no other key, value, or
ordering in either file is touched by it.

`README.md`'s `## Changelog` table SHALL carry a `0.16.0` entry, in the table's existing
`| **version** | prose |` row shape and at the top of its descending-order table.  That entry SHALL name
the `/ptp:backlog` title-and-GitHub-id display change (0078_03).  Where a sibling slice of epic 0078 has
already created the `0.16.0` row, this change SHALL extend that one row's prose rather than add a second
`0.16.0` row, and SHALL preserve the sibling text.  Existing version-history entries below it SHALL NOT
be modified: the table is append-only history.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the bump
- **THEN** `.version` in the former and `.plugins[0].version` in the latter are both `"0.16.0"`, and both
  files parse as valid JSON

#### Scenario: The README records the bump in one changelog entry

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** exactly one `0.16.0` entry heads the table, its prose names the `/ptp:backlog` title-and-id
  display change, and the historical rows below it are unmodified

### Requirement: README documents no telemetry surface

`README.md` SHALL document no telemetry surface in any section above `## Changelog`.  That text SHALL contain no `/ptp:telemetry` command, no `telemetry.*` configuration key, no `## Telemetry` section, no `ptp-telemetry` skill name, no telemetry receiver prerequisite, and no mention of `spans.csv` or `otelcol-contrib`.

The `## Changelog` rows that describe telemetry as it shipped SHALL stay unchanged, because the changelog is append-only history.

#### Scenario: The forward-looking README carries no telemetry text

- **WHEN** the text of `README.md` above `## Changelog` is searched, ignoring case, for `telemetry`, `otelcol` and `spans.csv`
- **THEN** no match is found

#### Scenario: Historical rows are preserved

- **WHEN** the `## Changelog` table is read
- **THEN** the rows from `0.2.5` to `0.20.0` that mention telemetry are present and unmodified

### Requirement: The 0.21.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.20.0` to `0.21.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.21.0` entry, in the existing `| **version** | prose |` row shape, directly above the `0.20.0` row.  That entry SHALL state that the telemetry capability is removed — the `/ptp:telemetry*` commands, their skills, the receiver and analysis scripts, the `telemetry.*` keys and the run wiring — tagged with slice ids `0085_01` to `0085_06`.  Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after the bump
- **THEN** both declare `"0.21.0"`, neither contains `0.20.0`, and both parse as valid JSON

#### Scenario: The README records the removal in one changelog entry

- **WHEN** `README.md`'s `## Changelog` table is read
- **THEN** a single `0.21.0` entry heads the table, names the telemetry removal, and the rows below it are unmodified

### Requirement: The 0.22.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.21.0` to `0.22.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.22.0` entry, directly above the `0.21.0` row.  It SHALL state that `/ptp:full` gains a reviewed brainstorm phase, its convergence gate and `scout:` forwarding, tagged `0086_01`.  Existing entries SHALL NOT be modified.

The README's `scout:on` / `scout:off` row SHALL list `/ptp:full`.  Its `/ptp:full` command row SHALL name the brainstorm phase.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.22.0"`, neither contains `0.21.0`, and both parse as valid JSON

#### Scenario: The README documents the new phase

- **WHEN** `README.md` is read
- **THEN** a single `0.22.0` entry heads the changelog, and the `scout:` row lists `/ptp:full`

### Requirement: The 0.22.1 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.22.0` to `0.22.1` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.22.1` entry, directly above the `0.22.0` row.  It SHALL state that `ptp-run-at-model` now pins the `general-purpose` agent type, fixing the "Agent type 'ptp:ptp-run-at-model' not found" spawn failure, and that `node scripts/ptp-test.js` gains an agent-type check, tagged `0087_01`.  Existing entries SHALL NOT be modified.

The README paragraph describing `node scripts/ptp-test.js` SHALL list the agent-type check among the suite's steps.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.22.1"`, neither contains `0.22.0`, and both parse as valid JSON

#### Scenario: The README records the fix in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.22.1` entry heads the changelog, and the `ptp-test.js` paragraph names the agent-type check

### Requirement: The 0.23.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.22.2` to `0.23.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).

Both files SHALL remain valid JSON.

The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.23.0` entry, directly above the `0.22.2` row.

It SHALL state that the contract's prose-readability rule now breaks at sentences rather than lines, covers `prompt.md` and `openspec/brainstorms/*.md`, and is cited by every writer, tagged `0088_01`.

Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.23.0"`, neither contains `0.22.2`, and both parse as valid JSON

#### Scenario: The README records the change in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.23.0` entry heads the changelog, directly above the `0.22.2` row

### Requirement: The README scopes tdd-plugin to everything but brainstorming

`README.md`'s *Migration note* and its `tdd-plugin` configuration row SHALL state that `tdd-plugin` selects the skill set for planning, TDD, debugging, verification and review.

Both SHALL state that brainstorming always runs `ptp-brainstorming`, under both values.

Neither SHALL name a `superpowers:brainstorming` token.

#### Scenario: The README names the brainstorming exception

- **WHEN** the README's migration note and `tdd-plugin` row are read
- **THEN** each says brainstorming always runs `ptp-brainstorming`, and `node scripts/ptp-superpowers-invocation-gate.js` still exits `0`

### Requirement: The 0.24.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.23.0` to `0.24.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).

Both files SHALL remain valid JSON.

The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.24.0` entry, directly above the `0.23.0` row.

It SHALL state that brainstorming always runs `ptp-brainstorming` while `tdd-plugin=superpowers` still switches planning, TDD, debugging, verification and review, tagged `0089_01`.

Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.24.0"`, neither contains `0.23.0`, and both parse as valid JSON

#### Scenario: The README records the change in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.24.0` entry heads the changelog, directly above the `0.23.0` row

### Requirement: Documentation describes the compact `/ptp:plan` output set with tldr.md

`README.md` SHALL describe `/ptp:plan`'s outputs as `proposal.md`, a plain-language `tldr.md`,
`tasks.md`, a one-line `{model}.{effort}` `effort.md`, the spec deltas, and a conditional `design.md`,
followed by `npx -y openspec validate <id> --strict`. `skills/ptp/SKILL.md` SHALL NOT restate that
set. Neither SHALL call a folder holding a legacy `TLDR.md` or a multi-line `effort.md` invalid.

#### Scenario: README plan table names tldr and marks design conditional

- **WHEN** a reader consults the README's `/ptp:plan` row
- **THEN** it names `tldr.md` and the other outputs, marks `design.md` conditional, and names the strict validate

### Requirement: The 0.25.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.24.0` to `0.25.0`, changing nothing else. `README.md`'s changelog SHALL gain
one `0.25.0` row directly above `0.24.0`, naming `tldr.md` and tagged `0090_01`.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.25.0`, and one `0.25.0` row heads the changelog

### Requirement: The 0.25.1 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.25.0` to `0.25.1`, changing nothing else. `README.md`'s changelog SHALL gain
one `0.25.1` row directly above `0.25.0`, saying the scout map check strips uncited lines instead of
failing the map, tagged `0091_01`. Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.25.1`, and one `0.25.1` row heads the changelog

### Requirement: The 0.26.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.25.1` to `0.26.0`, changing nothing else.  `README.md`'s changelog SHALL gain
one `0.26.0` row directly above `0.25.1`, saying epic numbers are now claimed on the git remote, tagged `0092_01–0092_02`.  Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.26.0`, and one `0.26.0` row heads the changelog

### Requirement: The README documents epic-id-generator and its conditional claim

`README.md`'s *Key reference* table SHALL carry an `epic-id-generator` row: values `self` | `github`, default `self`, saying `self` allocates from the local scan and `github` claims each number on the git remote.  The row SHALL say that a clone whose layers do not set `github` allocates under `self`.  The `/ptp:backlog-run` row SHALL except the §4 epic claim from "never … pushes" only under `github`.

#### Scenario: The key row and the claim exception agree

- **WHEN** the README is read
- **THEN** one `epic-id-generator` key row exists, and the backlog-run row's epic-claim exception names `github`

### Requirement: The 0.27.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.26.0` to `0.27.0`, changing nothing else.  `README.md`'s changelog SHALL gain one `0.27.0` row directly above `0.26.0`, saying the `epic-id-generator` key picks local or git-remote epic numbering with `self` the default, tagged `0093_01–0093_02`.  Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.27.0`, one `0.27.0` row heads the changelog, and the `0.26.0` row is unchanged

### Requirement: README documents `/ptp:backlog-continue-and-deploy` and the 0.31.0 bump

`README.md` SHALL list `/ptp:backlog-continue-and-deploy` in the Epic backlog command table, in the quick-reference card, and its skill in the Skills list.  The table row SHALL say the command runs the `/ptp:backlog-continue` flow unchanged and deploys once when every prefix settled.  It SHALL keep `/ptp:backlog-continue`'s flow as the only one that writes `done`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.30.0` to `0.31.0`.  The changelog SHALL gain one `0.31.0` row directly above `0.30.0`, tagged `0098_01`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:backlog-continue-and-deploy` appears in the Epic backlog table and the quick-reference card, and `ptp-backlog-continue-and-deploy` appears in the Skills list

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.31.0`, one `0.31.0` row heads the changelog, and the `0.30.0` row is unchanged

### Requirement: README documents the workspace-init git step and the 0.32.0 bump

The `/ptp:workspace-init` row in `README.md` SHALL say that outside a git repository the command runs `git init` first, with no commit, remote or branch.  It SHALL say a first commit must come before any write-capable ptp command.  It SHALL no longer say the command refuses when no git root is found.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.31.0` to `0.32.0`.  The changelog SHALL gain one `0.32.0` row directly above `0.31.0`, tagged `0100_01`.  Existing rows SHALL NOT change.

#### Scenario: The command row describes the git step

- **WHEN** the README command table is read
- **THEN** the `/ptp:workspace-init` row names `git init` and the first commit, and does not say the command refuses when no git root is found

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.32.0`, one `0.32.0` row heads the changelog, and the `0.31.0` row is unchanged

### Requirement: README documents ptp-learn and its release

`README.md`'s Skills list SHALL name `ptp-learn`.  Its dogfooding-suite sentence SHALL name the learnings resolver self-test.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_01`.  Existing rows SHALL NOT change.

#### Scenario: The skill list names ptp-learn

- **WHEN** the README Skills section is read
- **THEN** it names `ptp-learn`, and the suite sentence names the learnings resolver self-test

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it, tagged `0101_01`, heads the changelog

### Requirement: README documents prompt-fix lesson recording

The `/ptp:prompt-fix` command row and quick-reference line in `README.md` SHALL say it writes no file unless `learning-mode` is not `off`, and then records the correction as a lesson.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied, with one changelog row for it, tagged `0101_02`, directly above the previous top row.

#### Scenario: The command row describes recording

- **WHEN** the README command table and quick reference are read
- **THEN** the `/ptp:prompt-fix` row names `learning-mode` and the lesson, and neither says it always writes no file

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and its `0101_02` row heads the changelog

### Requirement: README documents the learnings size line and the 0101_03 bump

The `## Commands` section of `README.md` SHALL say that, only when `learning-mode` is not `off`, every command the user invokes ends its report with the learnings size line, and SHALL show the example `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this slice is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_03`.  Existing rows SHALL NOT change.

#### Scenario: The README explains the size line

- **WHEN** the README `## Commands` section is read
- **THEN** it shows the size-line example and says the line is printed only when learning is on

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it heads the changelog

### Requirement: README documents learnings read-back and its release bump

`README.md` SHALL say that under `learn-and-suggest` and `learn-and-use` the prompt and brainstorm runs read stored insights back: suggest shows an insight beside the run's own default, use adopts and names it, and a project insight beats a user insight.  It SHALL say that `off` and `learn-only` read nothing back.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this slice is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_04`.  Existing rows SHALL NOT change.

#### Scenario: Read-back is documented

- **WHEN** the README is read
- **THEN** it names both read-back modes, the suggest and use behavior, and that `off` and `learn-only` read nothing back

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, and one row for it heads the changelog, tagged `0101_04`

### Requirement: The README documents learning-mode as an opt-in key

`README.md`'s *Key reference* table SHALL carry one `learning-mode` row, directly after the `epic-id-generator` row.  Its values SHALL read `off` | `learn-only` | `learn-and-suggest` | `learn-and-use`, and its default SHALL read `off`.

The row SHALL say that learning is opt-in and that `off` records nothing and reads nothing back.  It SHALL say what each of the other three values does.  It SHALL recommend setting the key at the global layer (`~/.claude/ptp/config.json`) for learning across all repos, and SHALL say that a repo can still opt out by setting `off` at its own layer.

#### Scenario: The key row states the default and the opt-in scope

- **WHEN** the README is read
- **THEN** exactly one `learning-mode` key row exists, its default is `off`, and it names the global layer and the per-repo opt-out

### Requirement: README documents `/ptp:learn` and its release bump

`README.md` SHALL list `/ptp:learn` in the Prompt command table and in the quick-reference card.  The table row SHALL say that it records one lesson from a pasted model message and the user's answer, and that it writes nothing while `learning-mode` is `off`.

The `model:` and `codex-model:` rows of the per-invocation switches table SHALL name `/ptp:learn`.  The Skills list SHALL name `ptp-learn`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0101_06`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:learn` appears in the Prompt table, the quick-reference card and both switch rows, and `ptp-learn` appears in the Skills list

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0101_06`, and the row below it is unchanged

### Requirement: README documents `/ptp:prompt-new` and its release bump

`README.md` SHALL list `/ptp:prompt-new` in the Prompt command table, directly after `/ptp:prompt-fix`, and in the quick-reference card.  The table row SHALL say that it discards the understanding held from earlier prompt turns, restates the new text as a first request, and writes no file.

The `model:` and `codex-model:` rows of the per-invocation switches table, and the learnings read-back paragraph, SHALL name `/ptp:prompt-new`.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0102_01`.  Existing rows SHALL NOT change.

#### Scenario: The command is documented

- **WHEN** the README is read
- **THEN** `/ptp:prompt-new` appears in the Prompt table after `/ptp:prompt-fix`, in the quick-reference card, in both switch rows and in the read-back paragraph

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0102_01`, and the row below it is unchanged

### Requirement: README documents the opus re-cut and the 0.40.0 bump

The `/ptp:full` and `/ptp:full-plan` rows of `README.md` SHALL say that, when `plan.recutOpusSlices` is `true`, a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut aimed at sonnet-rated children, and that a declined attempt is a no-op.  They SHALL keep their existing `NEEDS SPLIT` re-cut text.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.39.0` to `0.40.0`, changing nothing else.  The changelog SHALL gain one `0.40.0` row directly above the `0.39.0` row, tagged `0103_01–0103_05`.  Existing rows SHALL NOT change.

#### Scenario: Both orchestrator rows describe the opus re-cut

- **WHEN** the README `/ptp:full` and `/ptp:full-plan` rows are read
- **THEN** each says that, when `plan.recutOpusSlices` is `true`, an explicitly `opus`-rated slice is offered a best-effort re-cut aimed at sonnet-rated children and that a declined attempt is a no-op, and each still names the `NEEDS SPLIT` re-cut

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare `0.40.0`, one `0.40.0` row tagged `0103_01–0103_05` heads the changelog, and the `0.39.0` row below it is unchanged

### Requirement: README documents plan.recutOpusSlices and its release bump

The README *Key reference* table SHALL carry a `plan.recutOpusSlices` row directly after the `review.autoRecutOnBudgetExceeded` row, with values `boolean` and default `false`.  Its effect cell SHALL say that `true` runs the opus re-cut pass of `/ptp:full` and `/ptp:full-plan`, and that `false` skips it, so opus-rated slices are applied at opus.

The `/ptp:full` and `/ptp:full-plan` rows SHALL say that the opus re-cut runs only when `plan.recutOpusSlices` is `true`, which is off by default.

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move to the next minor version after the one current when this change is applied.  The changelog SHALL gain one row for that version directly above the previous top row, tagged `0108_01`.  Existing rows SHALL NOT change.

#### Scenario: The key is documented

- **WHEN** the README is read
- **THEN** the `plan.recutOpusSlices` row follows the `review.autoRecutOnBudgetExceeded` row, and both orchestrator rows say the opus re-cut is off by default

#### Scenario: Versions and changelog agree for the opus key

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests declare the same new minor version, one row for it heads the changelog tagged `0108_01`, and the row below it is unchanged

### Requirement: README documents the prompt-full commands and their release

`README.md` SHALL list both commands in the Prompt table after `/ptp:prompt-new`, the quick-reference card, the `model:` and `codex-model:` switch rows and the read-back paragraph.  Its Skills list SHALL name `ptp-prompt-full`.

Both manifests SHALL move to the next minor version, with one changelog row tagged `0112_02` above the previous top row.

#### Scenario: Versions and changelog agree

- **WHEN** `node scripts/check-version-consistency.js` runs
- **THEN** it exits 0, and the older rows are unchanged

### Requirement: README shows the scored default of models.brainstorm

The `models.brainstorm` row of `README.md`'s *Key reference* table SHALL show the default `scored per task` and say that brainstorm reviews default to `opus.high`.  Both manifests SHALL move to 0.55.0, with one changelog row tagged `0113_02` above the previous top row.

#### Scenario: Versions and changelog agree

- **WHEN** `node scripts/check-version-consistency.js` runs
- **THEN** it exits 0
