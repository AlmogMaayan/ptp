# 0045_02_configurable-status-options

## Why

ptp pins the meaning of a board's `Status` column to a **hardcoded** table of option names, so a team
whose Projects board already runs `Backlog / Doing / Shipped` must **rename their columns** — breaking
saved views, automations, and habits — to use it as a backlog. Every other board-shaped fact ptp needs
(which server, which owner, which board) is already configuration; this one is not.

## What Changes

- A new config key **`backlog.statusOptions`** lets a board declare its own `Status` option names for the
  five entry status values, at JSON path `["backlog","statusOptions"]`, owned by
  `skills/ptp-github-projects-mcp/SKILL.md` alongside the other `backlog.*` keys.
- The **existing fixed table is kept verbatim as the default**, so an unconfigured repository resolves
  **exactly today's names for exactly today's statuses**. Two additions are deliberately **not** gated on
  the key being set — the missing-option advisory and the write path's missing-option refusal — so an
  unconfigured board that is *missing an option* sees those; an unconfigured board that carries the
  documented options sees no difference at all.
- Configuration merges **per status key** onto the default table: a configured row **replaces** its
  default row, and an absent or invalid row falls back to **its own** default rather than discarding the
  whole map.
- `skills/ptp-backlog/SKILL.md` §*The `status` option table* is rewritten to read from **the resolved
  table**. Its four-situation outcome table survives unchanged in shape — an option name outside the
  **resolved** table is still `malformed-entry` on `status`, **never coerced**.
- A **new unactionable-configuration ground**: a resolved table in which one normalized option name is
  claimed by two statuses produces a **non-silent refusal** at the step-0 configuration gate, naming the
  key, the colliding name, and both statuses. It is never resolved by picking one.
- `skills/ptp-backlog-write/SKILL.md` gains, for the first time, an explicit rule for **which** board
  option a `status` commit writes — the **first name in the resolved row that the board offers** — and a
  **defined refusal, before W1**, when the board offers none. A creation under that condition therefore
  creates **no item**.
- `/ptp:backlog` gains a **non-problem advisory** naming any status the board can carry no option for.
- `/ptp:config` gains a new **`map` parameter kind**: after selecting `backlog.statusOptions`, a second
  menu picks which of the five status rows to set, and the row's names are entered as a comma-separated
  list. This is the registry's first **three-level** JSON path.
- The parameter set grows from **fifteen to sixteen** in every enumeration
  (`skills/ptp-config/SKILL.md`, `commands/config.md`, `README.md` are edited by this change;
  `openspec/specs/config/spec.md` receives the same count through this change's spec delta when
  `/ptp:archive` syncs it, and is **not** hand-edited during apply).

## Context

The backlog store is one GitHub Projects v2 board per repository. `skills/ptp-backlog/SKILL.md` owns the
board mapping, and its §*The `status` option table* fixes the five entry `status` values to a hardcoded
set of accepted option names (`pending`/`Todo`, `in-progress`/`In Progress`, `done`/`Done`,
`blocked`/`Blocked`, `cancelled`/`Cancelled`/`Canceled`), matched case-insensitively with whitespace
trimmed and **never coerced** when a name falls outside. That same table is mirrored in
`openspec/specs/backlog-github-projects/spec.md` and in `README.md`'s one-time board-setup table.
`skills/ptp-github-projects-mcp/SKILL.md` owns the three existing `backlog.*` keys — their table, their
layered per-key forgiving resolution, and the completeness verdict consumers act on — and
`skills/ptp-config/SKILL.md` is their strict interactive writer.

The gap is that the option table is a **board-shaped fact stated as a ptp constant**. Because `status`
is the *whole* of the readiness predicate, a board whose column names differ is not merely mislabelled:
every entry reads `malformed-entry` on `status`, the ready set is withheld, and the backlog is unusable.

Two consequences make this more than swapping a constant for a lookup. The **write path**
(`skills/ptp-backlog-write/SKILL.md`) never states which option name its `status` commit writes — the
mapping was implicit in the fixed table, and the read table's fourth situation (*the board's `Status`
field lacks an option for one of the five values*) is deferred to a write path that never defines it.
With a README telling users exactly which options to create, that case was largely theoretical; once the
table is configurable it is genuinely reachable and needs a defined refusal, because ptp creates no
SINGLE_SELECT option. And **`/ptp:config`** has fifteen scalar parameters at two-level paths and no
pattern at all for a five-key map.

**Slice note.** Part of splitting *"Remove the requirement for a Backlog ID custom field on the
ptp-backlog GitHub Projects board contract, and make the Status option-name table configurable per
board"* into slices `0045_01_node-id-entry-identity`, `0045_02_configurable-status-options`. This slice
depends on `0045_01_node-id-entry-identity`.

## Goals

- A board whose columns are `Backlog / Doing / Shipped / Blocked / Dropped` reads and writes correctly
  with only `backlog.statusOptions` configured and **no board change**.
- With the key unset, every status is **interpreted** exactly as before this slice, and a board carrying
  the documented options reads and writes exactly as before. The two additions that are not gated on the
  key — the missing-option advisory and the write path's missing-option refusal — apply on an
  unconfigured board too, and are purely additive: the advisory withholds nothing, and the refusal
  replaces a previously **undefined** write case rather than a working one.
- Configuring only `done` leaves the other four rows at their defaults.
- An option name outside the **resolved** table is still `malformed-entry` on `status`, never coerced.
- A resolved table with a colliding option name refuses non-silently before any board call.
- A commit whose status has no board option refuses **before W1**; a creation under that condition
  leaves **no item** on the board.
- `/ptp:config` can set any one of the five rows without the user typing JSON, and can never write a
  value the resolver would reject.

## Non-goals

- **No new status value.** The five entry `status` values are the schema's. This key renames the *board
  option* that carries a status; it never adds a sixth status, and an unrecognized key inside the map is
  ignored.
- **No change to how names are matched.** Case-insensitive, whitespace-trimmed, no fuzzy matching.
  Configuration changes *which names are in the table*, never *how a name is matched*.
- **No board mutation.** ptp still creates no custom field, no `Status` option, no item, no project.
- **No migration and no version bump.** Nothing stored changes — only the interpretation of names
  already on the board. The `ptp-backlog-version:` marker and its gate are untouched.
- **No new problem code.** The post-`0045_01` four-code vocabulary is unchanged; the advisory is a note,
  not a code.
- **No re-planning of `0045_01`.** Its content is cross-referenced only.
- No change to the transition table, its guards, the recovery/reconciliation machinery, the item-body
  grammar, the status-commit invariant, or the read protocol's other steps.

## Alternatives considered

**Put the mapping on the board itself** — e.g. keys inside the `ptp-backlog-version:` marker's item
body. Self-describing and travels with the board, but it makes a *read* depend on data only a *write*
could have placed there, needs a bootstrap story for a board ptp has never written, and puts a
configuration surface inside a store whose whole contract is *ptp writes only what the mapping says*.
Higher effort, larger blast radius, and it buys nothing a config key does not.

**Infer the mapping from the board's option order** (first option means `pending`, and so on). Zero
configuration, but it is a silent guess at exactly the place this contract most loudly forbids guessing,
and any column reorder would silently re-mean every entry. Rejected outright: it is the coercion the
option table exists to prevent.

**A flat inverse map, option name → status** (`{"Shipped":"done"}`). Reads naturally and makes
collisions structurally impossible, since an object cannot repeat a key. Rejected because it inverts the
direction the *write* path needs (status → name), cannot express **which** name to write, and makes
per-status merge impossible — you cannot override *the `done` row* when rows are not the unit.

**Five separate scalar keys** (`backlog.statusOption.pending`, …). Every key stays scalar, so
`/ptp:config` would need no new kind at all. Rejected: it pushes five keys into the config schema, the
README table, and every enumeration for one concept, and the editor cost it avoids is paid back as
permanent schema noise.

**Extend rather than replace a default row** (union the configured names with the built-in ones).
Tempting because it can never lose a spelling that used to work. Rejected on two grounds: it makes it
impossible to *stop* `Todo` meaning `pending`, which a board that uses `Todo` for something else needs;
and it would make a collision permanently unfixable, since a user could never remove `Done` from the
`done` row.

**On a collision, discard the whole configured map and fall back to the default table.** One rule,
easily stated — but it violates the per-status merge this slice is built on and degrades **silently**
into a table the user did not ask for, which is the same silent substitution the transport contract
already forbids for `mcpServer`. **Precedence by status order** was rejected for the same reason it is
rejected for colliding board field names: it is a silent guess. **Raising `malformed-file`** was
rejected because it misattributes a configuration typo to the board's document.

**For `/ptp:config`, one free-text JSON prompt** for the whole map (hand-writing JSON is precisely what
the editor exists to replace, and one syntax error re-prompts all five rows), and **five sequential
pre-filled prompts in one invocation** (one parameter selection performs five writes, breaking the
idempotency/no-op report, and an abandoned flow leaves a half-written map).

## Design

**The key.** `backlog.statusOptions`, JSON path `["backlog","statusOptions"]`, kind **map**, default
**unset**. Its value is an object whose **recognized** keys are the five entry `status` values and whose
values are a string, or an array of strings, that yields **at least one** name after trimming and
dropping empty elements. (The forgiving reader drops an empty element among non-empty ones; the STRICT
editor rejects one outright.)

**Ownership, split so nothing is stated twice.** `skills/ptp-github-projects-mcp/SKILL.md` owns the key
— path, kind, per-status-key validity, layered forgiving resolution — and publishes the **validated
overrides** on the configuration verdict. `skills/ptp-backlog/SKILL.md` owns the **default table**, the
**merge rule**, the **resolved table**, the matching semantics, the **collision rule**, and the
four-situation outcome table. `skills/ptp-backlog-write/SKILL.md` owns **which** name the commit writes
and the refusal when none exists. `skills/ptp-config/SKILL.md` and `commands/config.md` own the `map`
kind and its prompts. The transport skill therefore never holds the default table, which its own
*"SHALL NOT define … the backlog's entry model"* clause already forbids.

**Resolution** is the existing per-key forgiving reader one level deeper: a layer is skipped unless it
parses, its root is an object, its `backlog` is an object, and its `statusOptions` is an object; then
each of the five status keys is validated and applied **independently**, so an invalid `pending` in a
layer does not discard that layer's valid `done` and does not reset an earlier layer's valid `pending`.
Names are trimmed, case-insensitively de-duplicated within a row, and an empty row (`""`, `[]`, `[""]`)
is **invalid** — it would make a status unreadable *and* unwritable. Unrecognized keys inside the map
are ignored. Resolution never throws and never STOPs.

**The resolved table** is the default table with each status's row **replaced** where an override
resolved and left at its default otherwise. **Collision** is a property of the *resolved* table, so a
configured row colliding with an *unconfigured default* row counts — which is the realistic case.
Duplicates within one row are not a collision. A colliding resolved table is **unactionable**: the
consumer refuses non-silently at the **step-0 configuration gate**, before the preflight, as a **third
ground** after *incomplete* and *`mcpServerInvalid`*.

**The read** is unchanged in shape. All four situations keep their outcomes; only *table* now means
*resolved table*. Row 4 (*the board lacks an option for one of the five values*) stays **not a read
defect** and gains a **non-problem advisory** in the view, which raises no code, withholds nothing, and
changes no verdict.

**The write.** The commit selects the **first name in the resolved row that the board's `Status` field
offers**. `skills/ptp-backlog-write/SKILL.md` already partitions refusals into *static* (decidable
without the store, before the snapshot) and *state-derived* (evaluated **on** the snapshot and
explicitly permitted to still refuse); the board's options arrive with the snapshot, so this refusal
lands in the existing state-derived slot and needs no new ordering concept. It is evaluated **before
W1**, so a creation whose status could never have been committed creates nothing.

**The editor.** A new `kind: "map"` whose registry entry carries a `members` list (the five statuses in
canonical order). After parameter selection a second `AskUserQuestion` picks the member; the row's names
are then entered as a **comma-separated** free-text list. One invocation still sets exactly one key, on
a three-level path — the registry's first — so the parent-shape rule and parent-creation clause gain a
**second** level (`backlog`, then `backlog.statusOptions`). A one-name row is written as a JSON string
and a multi-name row as a JSON array; the idempotency check compares the **normalized row**, not the raw
JSON. The editor **rejects a collision it would create**, checked against the target layer merged onto
the default table — no cross-layer read.

## Risks & edge cases

- **A misconfigured row makes the whole backlog unready.** Every entry in that state reads
  `malformed-entry` on `status` and the ready set is withheld. Bounded: the read names every offending
  entry, the advisory names the mismatch directly, and the repair is one `/ptp:config` invocation. It is
  the same failure the *unset `Status`* case already produces, not a new class.
- **A collision locks the backlog out entirely** — the step-0 gate refuses before any board call, so
  `/ptp:backlog` itself will not render. Accepted, and it is the correct direction: the alternative is
  computing a ready set over a table that means two things at once. The refusal names the key, the
  colliding name, and both statuses, so the repair is unambiguous.
- **A cross-layer collision the editor could not have seen** is caught by the consumer refusal. Both
  surfaces exist deliberately and neither makes the other redundant.
- **An option name containing a comma** cannot be entered through the editor; hand-editing the config
  file works and the forgiving resolver accepts it. Accepted and documented — there is no separator that
  cannot appear in a GitHub option name, so some escape hatch was always required.
- **An empty row** falls back to its own default row rather than locking the status out. This is
  precisely why the merge is per key rather than whole-map.
- **A board offering two options whose names normalize identically** (`Done` and `done`) is a **write**
  concern only. The **read** is unaffected — an item carries exactly one option and both normalize into
  the same row, so its `status` is unambiguous. The **write** is genuinely ambiguous: the selected *name*
  matches two distinct board *options*, and "take the first the board offers" would be exactly the
  board-order dependence the selection rule forbids. It is folded into that rule's **existing** refusal
  (see `design.md` §5) rather than given a rule of its own.
- **A stale configuration after a board column rename** is identical in shape to a stale
  `projectNumber` — reported by the read, and ptp changes nothing on the board.
- **Only some rows configured** is the expected case, not an edge case.

## Impact

- **Spec capabilities:** `openspec/specs/config/spec.md`, `openspec/specs/github-projects-mcp/spec.md`,
  `openspec/specs/backlog-github-projects/spec.md`, `openspec/specs/backlog/spec.md`. Deltas for all
  four ship under `specs/` in this change folder.
- **Shipped surfaces:** `skills/ptp-github-projects-mcp/SKILL.md`, `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-backlog-write/SKILL.md`, `skills/ptp-config/SKILL.md`, `commands/config.md`,
  `commands/backlog.md`, `README.md`.
- **Backwards compatibility:** **non-breaking**. The default table is the built-in table verbatim, so an
  unconfigured repository whose board offers the documented options is byte-identical in behavior. Three
  additions are not gated on the key and so also reach an unconfigured repository whose board's `Status`
  options differ from the documented set — and each is additive rather than a regression: the
  missing-option **advisory** raises no code, withholds nothing, and changes no verdict; and the write
  path's **refusals** (no board option for a status, and two board options matching one selected name)
  each replace a previously **undefined** case, not a working one.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Docs:** `README.md` gains a `backlog.statusOptions` subsection, its board-setup `Status` row is
  re-framed as *defaults you may override*, and its `/ptp:config` walkthrough goes to sixteen
  parameters and gains the map case.
- **Upstream:** depends on `0045_01_node-id-entry-identity` and MUST be applied after it.

## Success criteria

- `npx -y openspec validate 0045_02_configurable-status-options --strict` passes.
- `skills/ptp-backlog/SKILL.md` §*The `status` option table* presents the built-in table as the
  **default**, defines the resolved table and the merge, defines the collision outcome, and still has a
  four-row situation table whose first row is `malformed-entry` on `status`, never coerced.
- `skills/ptp-backlog-write/SKILL.md` states which option name the commit writes and refuses **before
  W1** when the board offers none.
- `skills/ptp-github-projects-mcp/SKILL.md`'s `backlog.*` table has four rows, its resolution
  pseudocode resolves `statusOptions` per status key, and its verdict carries the validated
  **overrides**. It does **not** carry the collision fact — collision is a property of the *resolved*
  table, which only `skills/ptp-backlog/SKILL.md` holds (see `design.md` §1, §3).
- `rg -c "sixteen" skills/ptp-config/SKILL.md commands/config.md README.md` shows the count updated in
  every edited surface, and no enumeration in them still says fifteen. (`openspec/specs/config/spec.md`
  is updated by `/ptp:archive` from this change's delta, not during apply.)
- `skills/ptp-config/SKILL.md` defines a `map` kind, a member-selection step, and a two-level parent
  rule for `backlog.statusOptions`.
- `rg -n "Todo|In Progress|Canceled" README.md` shows the board-setup row framed as defaults that
  `backlog.statusOptions` overrides.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0045_02_configurable-status-options\brainstorm.md` — the
  brainstorm this proposal is transcribed from, including every option table and rejected alternative.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0045_01_node-id-entry-identity\design.md` — the authoritative
  statement of the post-`0045_01` contract this slice is written against.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-mcp\SKILL.md` — the contracts being amended.
