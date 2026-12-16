# Brainstorm — `0045_02_configurable-status-options`

Produced by `superpowers:brainstorming` run in **autonomous mode** from `/ptp:plan`: no clarifying
questions were asked, no approval gates were taken, and every ambiguity was decided and recorded under
*Assumptions* rather than raised. This file is the source-of-truth input for `proposal.md`, `design.md`,
`tasks.md`, and the spec deltas that sit beside it.

---

## 1. Context

`skills/ptp-backlog/SKILL.md` §*The `status` option table* pins the five entry `status` values to a
**hardcoded** set of accepted board option names:

| Entry `status` | Accepted option names |
|---|---|
| `pending` | `pending`, `Todo` |
| `in-progress` | `in-progress`, `In Progress` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

Matching is case-insensitive with surrounding whitespace trimmed, and an option name **outside** the
table is `malformed-entry` on `status`, **never coerced**. The same table is mirrored in
`openspec/specs/backlog-github-projects/spec.md` (*The five status values map to Status option names
through a fixed table*) and in `README.md`'s one-time board-setup table.

The gap is that this is a **board-shaped** fact stated as a **ptp-shaped** constant. A team whose
Projects board already runs `Backlog / Doing / Shipped / Blocked / Dropped` — a completely ordinary
Projects board — cannot use it as a ptp backlog without **renaming their columns**, which breaks every
saved view, every automation, and every human habit on that board. And because `status` is the *whole*
of the readiness predicate, the failure is not cosmetic: every entry reads `malformed-entry` on
`status`, so the ready set is withheld and the backlog is unusable rather than merely mislabelled.

Every other board-shaped fact ptp needs is already configuration: which server
(`backlog.mcpServer`), which owner (`backlog.projectOwner`), which board (`backlog.projectNumber`) —
all three owned by `skills/ptp-github-projects-mcp/SKILL.md`, all three resolved through the same
layered, per-key, forgiving reader, all three enumerated in the `config` capability and settable
through `/ptp:config`. The status option names are the one board-shaped fact that is not.

**Two things make this more than a table swap.**

First, the write path. `skills/ptp-backlog-write/SKILL.md` commits `status` at its final stage, and
today it never states **which option name it writes** — the mapping is implicit in the fixed table, and
the read-side table's fourth situation (*the board's `Status` field lacks an option for one of the five
values*) is dismissed as *"not a read defect at all — it becomes the write path's problem when it needs
to write that value"*, a problem the write path never actually defines. With a hardcoded table and a
README that tells you exactly which options to create, that case was largely theoretical. Once the
table is configurable it is **genuinely reachable**: a user configures `done: "Shipped"` against a board
whose column is `Done`, and the first write of `done` has no option to select. ptp creates no
SINGLE_SELECT option — that prohibition is an absolute of the read protocol and is not being weakened —
so the write path needs a **defined refusal**.

Second, `/ptp:config`. Every one of the fifteen registered parameters is a **scalar**: an `enum`, an
`integer`, or a `string` at a **two-level** JSON path. This key is a **map of five keys, each holding a
name or a list of names, at a three-level path**. The interactive editor has no pattern for that, and
inventing one is real design work rather than a registry append.

## 2. Goals

- A board whose `Status` column names differ from the built-in table is usable as a ptp backlog with
  **no board change** — the names are declared in configuration instead.
- The built-in table survives **verbatim as the default**, so every existing board and every existing
  configuration behaves **byte-identically** to today.
- Configuration merges **per status**, so a board that renames only one column configures only that one
  row and the other four keep their defaults.
- A writer that cannot find a board option for the status it must commit **refuses before it writes
  anything**, naming what it looked for and what the board offers.
- `/ptp:config` can set the key without the user hand-writing JSON.
- An option name outside the **resolved** table is still `malformed-entry` on `status`, never coerced.

## 3. Non-goals

- **No new status value.** The five entry `status` values are the schema's and are unchanged. This key
  renames the *board option* that carries a status; it never adds a sixth status.
- **No change to how names are matched.** Case-insensitive, whitespace-trimmed, no fuzzy matching —
  unchanged. Configuration changes *which names are in the table*, never *how a name is matched*.
- **No board mutation.** ptp still creates no custom field, no `Status` option, no item, no project.
- **No migration, no version bump.** Nothing stored changes; only the interpretation of names already
  on the board. The `ptp-backlog-version:` marker and its gate are untouched.
- **No re-planning of `0045_01`.** The node-id identity substitution is the sibling slice's work; this
  slice only records the cross-reference and writes against `0045_01`'s intended end state.
- **No change to the transition table, its guards, the recovery machinery, the item-body grammar, the
  read protocol's other steps, or the problem-code vocabulary.**

## 4. Option exploration

### 4.1 Where the configuration lives

| Option | Tradeoff | Verdict |
|---|---|---|
| **(A) A `backlog.statusOptions` config key** owned by `ptp-github-projects-mcp` alongside the other `backlog.*` keys | Reuses the layered per-key forgiving reader, the completeness verdict, the `/ptp:config` registry, the README schema section — every mechanism already exists and is already documented in one place | **CHOSEN** |
| (B) A block on the **board itself** — e.g. keys in the `ptp-backlog-version:` marker's item body | Self-describing and travels with the board; but it makes a *read* depend on data only a *write* could have put there, needs a bootstrap story for a board ptp has never written, and puts a configuration surface inside a store whose whole contract is "ptp writes only what the mapping says" | Rejected |
| (C) **Infer** the mapping from the board's option order (first option = `pending`, …) | Zero configuration; but it is a silent guess at the exact place this contract most loudly forbids guessing, and any column reorder silently re-means every entry | Rejected outright — it is the coercion the option table exists to prevent |

### 4.2 The value's shape

| Option | Tradeoff | Verdict |
|---|---|---|
| **(A) An object of the five status keys → a string or an array of strings** | Directly mirrors the default table, which already carries multiple spellings per row (`cancelled` / `Cancelled` / `Canceled`); a one-name row stays readable as a bare string | **CHOSEN** |
| (B) A flat inverse map, option name → status (`{"Shipped":"done"}`) | Reads naturally as "what does this column mean" and makes collisions structurally impossible (an object cannot have two identical keys); but it inverts the direction of the default table, cannot express *which* name to write, and makes per-status merge impossible — you cannot "override the `done` row" when rows are not the unit | Rejected — the write path needs status → name, not name → status |
| (C) Five separate scalar keys (`backlog.statusOption.pending`, …) | Every key stays scalar, so `/ptp:config` needs no new kind at all; but it puts five keys into the config schema, the README table, and every enumeration, for one concept | Rejected — the editor cost it avoids is paid back in schema noise, and the map is the honest shape |

### 4.3 Does a configured row **replace** or **extend** its default row?

**CHOSEN: replace.** A configured row is the row.

Extending (union with the default) was tempting because it can never *lose* a spelling that used to
work. It is rejected on two grounds. First, it makes it **impossible to stop** `Todo` meaning `pending`,
which a board that uses `Todo` for something else genuinely needs. Second, it makes the collision rule
below unavoidable and unfixable: a user who configures `pending: "Done"` on a board where `Done` is
their pending column could never remove `Done` from the `done` row, so the collision would be permanent
and the configuration unusable by construction. Replace keeps the user in control of the whole row, and
a user who wants both spellings simply lists both.

### 4.4 Two statuses claiming one option name

Configuring `pending: "Done"` while `done` keeps its default row puts the normalized name `done` on
**two** rows. The default table has no such collision, so this is a new, config-only, genuinely
reachable state.

| Option | Tradeoff | Verdict |
|---|---|---|
| **(A) The resolved table is *unactionable*: a non-silent refusal at the configuration gate, naming the colliding option name and both statuses** | Mirrors `mcpServerInvalid` exactly — resolution still never throws, the verdict carries the fact, and the *consumer* refuses; and it mirrors `ptp-backlog`'s own normalized-name field collision, which is fatal and *"never resolved by picking one"* | **CHOSEN** |
| (B) Discard the **whole** configured map and fall back to the default table | One rule, easy to state; but it violates the per-status merge this slice is built on, and it degrades **silently** into a table the user did not ask for — the exact silent substitution the transport contract forbids for `mcpServer` | Rejected |
| (C) Precedence — the earlier status key in canonical order wins | Never refuses; but it is a **silent guess** at which status the user meant, and it is the first-declared/last-declared coercion `ptp-backlog` explicitly names as forbidden for field-name collisions | Rejected |
| (D) Raise `malformed-file` (fatal) from the read | Reuses an existing outcome; but it misattributes a **configuration** typo to the **board's** document, reports it in the board's problem table, and would have the user hunting the board for a fault that is in a JSON file | Rejected |

Two refinements the chosen rule needs, decided here:

- The collision is a property of the **resolved** table, not of the configured fragment: a configured
  row colliding with an **unconfigured default** row counts, which is in fact the realistic case.
- **Duplicates within one row** (`pending: ["Todo", "todo"]`) are **not** a collision — they normalize
  to one name on one row. Only two *distinct* statuses claiming one normalized name collide.

### 4.5 Which name does the writer write?

A row can hold several names; a board may offer several of them.

**CHOSEN: the first name in the resolved row that the board's `Status` field actually offers.** The row
is an ordered list, so the rule is deterministic, and it is the user's own ordering rather than ptp's
preference. Under the default table it selects `Todo` on a README-shaped board (which offers `Todo` but
not `pending`) and the canonical lowercase spelling on a board that offers it — both correct.

Rejected: *always write the row's first name* (fails on the README-shaped board, which is the common
case), and *write whichever the board offers, unspecified* (non-deterministic, and two boards would
diverge for no reason).

### 4.6 The refusal when no option matches

The board's `Status` options are read by `list_project_fields` on the read path, so they are present in
`ptp-backlog-write`'s **pre-dispatch snapshot**. That contract already distinguishes *static* refusals
(decidable without the store, evaluated before the snapshot) from *state-derived* ones (evaluated **on**
the snapshot, and explicitly permitted to still refuse) — so this refusal has a slot waiting for it and
needs no new ordering concept.

**CHOSEN: a state-derived refusal evaluated on the snapshot, before W1.** Nothing is dispatched, the
verdict is `refused`, and — decisively — **a creation never creates an item it could not have
committed**, so no orphan is produced by a misconfiguration.

Rejected: *refuse at the commit stage* (a creation would already have landed W1, leaving exactly the
orphan the pre-W1 placement avoids), and *fall back to writing a raw string into the single-select*
(ptp cannot invent an option; the transport would reject it, and pretending otherwise would be a blind
write).

### 4.7 The read view when the board has no option for a status

Row 4 of the four-situation table says this is *not a read defect at all*. That stays true — no entry
can be malformed over an option nobody selected. But once the table is configurable, the read is the
**cheapest possible place** to tell the user their configuration and their board disagree, and it costs
nothing: the options are already in hand.

**CHOSEN: the view emits an advisory note** naming the statuses no board option can carry. It is
**not** a problem code, does **not** enter the problem vocabulary, does **not** withhold the ready set,
and does **not** change any verdict. Rejected alternative: say nothing and let the user discover it at
their first write — honest, but it wastes free information and turns a config typo into a failed write.

### 4.8 `/ptp:config` — entering a five-key map interactively

The hard part. Fifteen existing parameters are scalars at two-level paths, prompted by one
`AskUserQuestion` (enum) or one free-text prompt (string/integer).

| Option | Tradeoff | Verdict |
|---|---|---|
| **(A) A new `map` kind whose registry entry lists five *members*; after parameter selection, a second `AskUserQuestion` picks the status row, then the existing free-text path takes that row's names. One row per invocation.** | Adds exactly one menu step and one kind; every downstream step — current-value display, validation, safe merge-write, the no-op report, the error table — works unchanged on a three-level path; preserves the editor's core contract that **one invocation sets exactly one key** | **CHOSEN** |
| (B) One free-text prompt taking the whole map as JSON | No new machinery at all; but hand-writing JSON into a prompt is precisely what `/ptp:config` exists to replace, and one syntax error re-prompts all five rows | Rejected |
| (C) Five sequential prompts in one invocation, each pre-filled, enter-to-keep | Fewest invocations to configure a whole board; but one parameter selection now performs **five** writes, which breaks the idempotency/no-op report, and an abandoned flow leaves a half-written map | Rejected |

Sub-decisions inside (A), each decided here:

- **Row entry is a comma-separated list**, trimmed per element, de-duplicated case-insensitively, and
  the exact written value is echoed in the report. **Accepted limitation:** an option name *containing a
  comma* cannot be entered through the editor and must be hand-edited into the config file, which the
  forgiving resolver accepts. Rejected alternative: a one-name-at-a-time "add another?" loop — comma-safe,
  but it introduces an unbounded interactive loop into a flow that has none, and a three-name row costs
  six prompts. There is no separator that cannot appear in a GitHub option name, so some escape hatch was
  always going to be needed; naming it plainly is the honest version.
- **A one-name row is written as a JSON string; a multi-name row as a JSON array.** The shortest
  faithful form keeps the config file readable and matches the documented shape. The idempotency check
  compares the **normalized row**, not the raw JSON, so re-entering `Backlog` over a stored
  `["Backlog"]` reports a no-op and leaves the stored form alone.
- **Returning a row to its default requires deleting that key by hand** — the editor writes values and
  never removes them, the same limitation `codex.model`, `codex.reasoningEffort`, and
  `backlog.mcpServer` already carry. The friendlier half is stated too: re-typing the default row's
  names is equivalent in effect.
- **The editor rejects a collision it would create**, checked against the target layer merged onto the
  default table — no cross-layer read, so the editor's file scope does not grow. The residual is stated
  honestly: a **cross-layer** collision can still arise without the editor ever having written a bad
  value, which is exactly why the consumer refusal in §4.4 exists as well. Neither surface makes the
  other redundant.

## 5. The design, assembled

**The key.** `backlog.statusOptions`, JSON path `["backlog","statusOptions"]`, kind **map**, default
**unset**. Its value is an object whose recognized keys are the five entry `status` values and whose
values are a non-empty string or a non-empty array of non-empty strings.

```jsonc
{ "backlog": { "statusOptions": {
    "pending":     "Backlog",
    "in-progress": ["Doing", "WIP"],
    "done":        "Shipped",
    "blocked":     "Blocked",
    "cancelled":   ["Dropped", "Won't do"]
} } }
```

**Ownership, split so nothing is stated twice.**

| Owner | Owns |
|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | the key: its path, its kind, per-status-key validity, the layered forgiving resolution, and the **validated overrides** published on the configuration verdict |
| `skills/ptp-backlog/SKILL.md` | the **default table** (verbatim), the **merge rule**, the **resolved table** concept, the matching semantics, the **collision rule**, and the four-situation outcome table |
| `skills/ptp-backlog-write/SKILL.md` | **which** name the commit writes, and the **refusal** when the board offers none |
| `skills/ptp-config/SKILL.md` + `commands/config.md` | the `map` kind, the member menu, row validation, the three-level parent rules |

That split keeps `ptp-github-projects-mcp` ignorant of the default table (it publishes overrides, not a
merged table) and keeps `ptp-backlog` the single place the table's *content* and *semantics* live.

**Resolution, per status key.** The existing per-key forgiving reader, one level deeper:

```
overrides = {}                       # validated per-status overrides
for layer in [ global, project ]:                 # project overrides, key by key
    skip the layer unless it parses, its root is an object,
        its `backlog` is an object, and its `statusOptions` is an object
    for s in [pending, in-progress, done, blocked, cancelled]:
        if s is a key of statusOptions:
            names = normalize(value)     # string -> [trim]; array -> [trim of each string element]
                                         # drop case-insensitive duplicates, preserving first order
            if names is non-empty and every element is a non-empty trimmed string:
                overrides[s] = names     # else: leave the prior value in force
# unrecognized keys inside the map are ignored, never an error
# resolution never throws and never STOPs
```

**The resolved table** = the default table with each status's row **replaced** by `overrides[s]` where
one resolved, and left at its default otherwise.

**The collision verdict.** After merging, if one normalized option name appears on two or more rows, the
configuration is **unactionable** — the verdict carries the colliding name and the statuses claiming it,
and the consumer refuses non-silently at the **step-0 configuration gate**, before the preflight, as a
**third ground** alongside *incomplete* and *`mcpServerInvalid`*.

**The read.** Unchanged in shape, reading the **resolved** table instead of the fixed one. The
four-situation table keeps all four rows and all four outcomes; only the word *table* now means
*resolved table*, and row 4 gains the advisory note of §4.7.

**The write.** The commit selects the **first name in the resolved row that the board offers**. If the
board offers none, the operation is **refused before W1** on the pre-dispatch snapshot, naming the
entry, the target status, the row's accepted names, the board's actual options, and both repairs
(`/ptp:config → backlog.statusOptions`, or add the option on the board) — restating that ptp never
creates an option.

## 6. Risks and edge cases

- **A misconfigured row makes the whole backlog unready.** Every entry in that state reads
  `malformed-entry` on `status` and the ready set is withheld. Bounded by: the read names every
  offending entry, the §4.7 advisory names the mismatch directly, and the repair is one `/ptp:config`
  invocation. This is the same failure the *unset `Status`* case already produces, not a new class.
- **A collision locks the backlog out entirely** — the step-0 gate refuses before any board call, so
  `/ptp:backlog` itself will not render. Accepted, and it is the correct direction: the alternative is
  computing a ready set over a table that means two things at once. The refusal names the exact key,
  the colliding name, and both statuses, so the repair is unambiguous.
- **A stale config after a board column rename.** Identical in shape to a stale `projectNumber`; the
  read reports it, ptp changes nothing on the board.
- **An empty row (`""` / `[]` / `[""]`)** would make a status unreadable *and* unwritable — a
  self-inflicted lockout. It is **invalid**, so that key falls back to its own default row. This is why
  per-key fallback rather than whole-map discard matters.
- **Only some rows configured** is the expected case, not an edge case, and is what the per-key merge is
  for.
- **A comma inside an option name** cannot be typed into the editor; hand-editing the config file works
  and is documented. Accepted, §4.8.
- **A cross-layer collision** the editor could not have seen is caught by the consumer refusal. Both
  surfaces exist deliberately, §4.8.
- **A board offering two options whose names normalize identically** (`Done` and `done `) is already
  governed: they are two options on the same row, the writer picks the first the board offers, and no
  new rule is needed.

## 7. Assumptions

Recorded because this ran autonomously; each was **decided**, not asked.

1. **Per-status replace, not union** (§4.3).
2. **Per-status-key layered merge onto the default table**, so an invalid or absent row falls back to
   its *own* default rather than discarding the whole map (§5).
3. **A collision in the resolved table is a configuration-gate refusal**, not a fallback, not a
   precedence rule, and not a board problem code (§4.4).
4. **The writer writes the first row name the board offers**, and refuses **before W1** when it offers
   none (§4.5, §4.6).
5. **The read view emits a non-problem advisory** when the board can carry no option for a status
   (§4.7).
6. **`/ptp:config` gains a `map` kind with a member menu**, setting one row per invocation, on a
   **three-level** JSON path — the first in the registry (§4.8).
7. **Row entry is comma-separated**, with an option name containing a comma an accepted, documented
   hand-edit-only case (§4.8).
8. **A one-name row is written as a string, a multi-name row as an array**, with idempotency compared on
   the normalized row (§4.8).
9. **The editor rejects a collision against the target layer merged onto the defaults**, with the
   cross-layer residual accepted and covered by the consumer refusal (§4.8).
10. **No new status value, no new problem code, no board mutation, no migration, no version bump** (§3).
11. **This slice is written against the post-`0045_01` contract and must be applied after it.**
    `0045_01` deliberately leaves the `status` option table alone (its `design.md` §8 names it as this
    slice's subject), so the section text this slice amends is the text standing today — but the
    surrounding contract (the one-row README board-setup table, the five-carrier mapping, the widened
    *unset or out of enum* repair, the four problem codes) is `0045_01`'s.
12. **Unrecognized keys inside the map are ignored silently** by the forgiving reader and are never
    written by the editor.

## 8. Success criteria

- A board whose columns are `Backlog / Doing / Shipped / Blocked / Dropped` reads and writes correctly
  with only `backlog.statusOptions` configured and **no board change**.
- With `backlog.statusOptions` unset, every read and every write behaves **exactly** as before this
  slice — the default table is the built-in table verbatim.
- Configuring only `done` leaves the other four rows at their defaults.
- An option name outside the **resolved** table is still `malformed-entry` on `status`, never coerced.
- A resolved table with a colliding option name refuses non-silently at the configuration gate, naming
  the key, the colliding name, and both statuses; nothing on the board is read or written.
- A commit whose status has no board option refuses **before W1**; a creation under that condition
  leaves **no item** on the board.
- `/ptp:config` can set any one of the five rows without the user typing JSON, and never writes a value
  the resolver would reject.
- Every enumeration of the parameter set — the registry, the count sentence, the menu, the parent-shape
  rules, the value-selection subsections, the parent-creation clause, the error table, the hard rules,
  `commands/config.md`, `README.md`, and `openspec/specs/config/spec.md` — lists **sixteen** parameters.
