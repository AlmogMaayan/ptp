# Design — `0045_02_configurable-status-options`

`proposal.md > Design` is the summary. This is the substance: the exact replacement text for the rules
that change shape, the derivations behind each decision, the relationship to `0045_01`, and the
assumptions taken without the user in the loop.

---

## 0. This slice is written against the **post-`0045_01`** contract

`0045_01_node-id-entry-identity` is planned and validated at
`openspec/changes/0045_01_node-id-entry-identity/` but **has not been applied**. The skill files on disk
today are therefore the **pre-`0045_01`** text. Everything below is written against `0045_01`'s
**intended end state**, taken from its `design.md` and its spec deltas, which are authoritative for what
those sections will say after apply.

**This slice MUST be applied after `0045_01`.** Concretely, the following are `0045_01`'s and are
assumed already in force, never re-litigated and never re-edited here:

| Surface | Post-`0045_01` state this slice assumes |
|---|---|
| `README.md` board setup | a **one-row** table (`Status` only) plus the do-not-park-cards note |
| `ptp-backlog` carrier table | **five** carriers; `Status` is the **only** required custom field |
| `ptp-backlog` problem codes | **four** (`duplicate-id` deleted) |
| `ptp-backlog` §*Repairing an out-of-enum `status`* | widened to *unset **or** out of enum* |
| `ptp-backlog-write` stages | **W1 existence, W2 payload, W3 commit** — the identity stage is gone |
| `backlog-github-projects` mapping requirement | *The ten entry fields map to **five** board carriers*, whose clause *"`status` from the board's `Status` single-select through the option table"* is left **as written** and now denotes the **resolved** table |

**What `0045_01` deliberately did *not* touch is exactly this slice's subject.** Its `design.md` §8
lists *"The **`status` option table** — that is `0045_02`'s subject"* among the things it leaves alone,
and its `tasks.md` global constraints repeat the same prohibition. So §*The `status` option table* in
`skills/ptp-backlog/SKILL.md` and the requirement *The five status values map to Status option names
through a fixed table* in `openspec/specs/backlog-github-projects/spec.md` are, post-`0045_01`,
**byte-identical to what is on disk today** — which is why this slice's delta can be written against the
text as it currently reads.

**Delta collision check.** `0045_01` and this slice both write into
`openspec/changes/*/specs/backlog/spec.md` and `.../backlog-github-projects/spec.md`. They touch
**disjoint requirement headers**:

| Capability | `0045_01` touches | this slice touches |
|---|---|---|
| `backlog` | the identity, ordering, orphan, problem-vocabulary, ready-set, write-sequence, and snapshot requirements | **one new ADDED requirement** — *The status commit selects a board option from the resolved table and refuses when none exists* |
| `backlog-github-projects` | membership, the custom-field floor, the carrier mapping, id allocation, timestamps, degraded scope | **only** *The five status values map to Status option names through a fixed table* |

In particular this slice does **not** MODIFY *Backlog writes are dispatched in a deterministic ordered
sequence with `status` last`*, which `0045_01` already MODIFIES. Restating that requirement's whole body
a second time would make the two deltas order-dependent in a fragile way; the option-selection rule is a
genuinely **new** obligation, so it ships as its own ADDED requirement and the sequence requirement is
left entirely to `0045_01`.

## 1. The key, and why it belongs to the transport skill

`skills/ptp-github-projects-mcp/SKILL.md` already owns *which board, through which server* — three keys,
one two-level `backlog` parent, one layered per-key forgiving reader, one completeness verdict. The
status option names are the fourth board-shaped fact of the same kind: they say nothing about the entry
model and everything about the board sitting under it.

The `backlog.*` table gains a fourth row:

| Key | `jsonPath` | Kind | Default | Meaning |
|---|---|---|---|---|
| `backlog.statusOptions` | `["backlog","statusOptions"]` | **map** | **unset** | per-status board option names; unset means **the built-in default table**, and each unconfigured status keeps **its own** default row |

**One sentence in that skill is falsified and must be amended, not deleted.** It reads today:

> Three keys, one new two-level `backlog` parent, **matching every existing ptp parameter's depth**.

Replacement:

> **Four** keys under one `backlog` parent. Three are scalars at the two-level depth every other ptp
> parameter uses; `backlog.statusOptions` is a **map**, so its members sit one level deeper at
> `["backlog","statusOptions",<status>]` — the **first three-level path in the schema**, and the reason
> `/ptp:config`'s parent-shape rule and parent-creation clause each gain a second level.

Stating the divergence in place is what keeps a later reader from "correcting" the depth back.

## 2. Resolution — the per-key reader, one level deeper

The existing pseudocode's four load-bearing properties (per-key independence, default-applies-last,
trim-the-resolved-value, never-throw-never-STOP) all carry over unchanged; the only new thing is that
the unit of independence is a **status key inside the map**, not the map itself.

```
overrides = {}                                  # validated per-status overrides; {} means none

for path in [ ~/.claude/ptp/config.json,        # global first
              <repo>/.claude/ptp/config.json ]: # then project (overrides)
    if file missing, unreadable, or not parseable JSON: continue
    obj = parsed root;      if obj is not an object:  continue
    b   = obj.backlog;      if b is not an object:    continue
    m   = b.statusOptions;  if m is not an object:    continue   # supplies NO status key

    for s in [ "pending", "in-progress", "done", "blocked", "cancelled" ]:   # canonical order
        if s is a key of m:
            raw = (m[s] is a string) ? [ m[s] ] : (m[s] is an array ? m[s] : nothing)
            if raw is nothing: continue                       # wrong type -> ignore THIS key only
            if any element of raw is not a string: continue   # wrong shape -> ignore THIS key only
            names = [ trim(x) for x in raw ]
            drop from `names` every element that is empty,
              and every element equal to an earlier one ignoring case   # order-preserving
            if names is non-empty:
                overrides[s] = names
            # else: leave the prior value in force (ultimately the default row)

# keys of `m` outside the five are IGNORED — never an error, never written by the editor
# resolution never throws and never STOPs
```

Four consequences, each separately load-bearing and each stated in the skill:

- **(a) Per-status independence.** An invalid `pending` in a layer does not discard that same layer's
  valid `done`, and does not reset an earlier layer's valid `pending`.
- **(b) The default applies per row, last — and it is applied by the MERGE, not by this resolver.** A
  status for which no layer supplied a valid override simply gets **no entry** in `overrides`; the
  resolver never substitutes a default row, because it does not hold the default table (§1). The merge in
  `ptp-backlog` (§3) is what leaves that status at its own built-in row. The net effect is that a
  status's built-in row applies only when **no** layer supplied a valid override for **that status**.
- **(c) Trimming applies to the resolved value.** A hand-edited `" Shipped "` reaches the table as
  `Shipped`, exactly as `projectOwner` already does.
- **(d) An empty row is invalid, not a wildcard.** `""`, `[]`, `[""]`, and `["   "]` all resolve to no
  names, which would make the status **unreadable and unwritable** — a self-inflicted lockout with no
  repair path except a hand edit. Falling back to the row's own default is the only safe reading, and it
  is why the merge is per key rather than whole-map. **An empty element among non-empty ones is dropped,
  not fatal:** `["Backlog", ""]` resolves to `Backlog`, because the row still yields a usable name and
  the reader's posture is to survive a hand-edit typo rather than punish it. Only a row that survives
  with **no** names is invalid. (The STRICT editor still **rejects** such input outright — it can never
  write it — which is the ordinary STRICT/FORGIVING asymmetry, not a divergence.)

**Why a wrong-typed member is ignored rather than fatal.** The reader's first prohibition — *it must not
throw or STOP* — is absolute, and a `backlog.*` typo must never fail an unrelated command that merely
happens to resolve config. The strict editor cannot produce any of these values; only a hand edit can,
which is exactly the class of input the forgiving posture exists to survive.

## 3. The resolved table, and the merge

`skills/ptp-backlog/SKILL.md` keeps the built-in table **verbatim**, relabelled as the **default**:

| Entry `status` | Default accepted option names |
|---|---|
| `pending` | `pending`, `Todo` |
| `in-progress` | `in-progress`, `In Progress` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

> **The resolved table** is this table with each status's row **replaced** by that status's resolved
> override where one exists, and left at its default row where none does. Matching is unchanged: on the
> selected option's **name**, **case-insensitively** and **whitespace-trimmed**. Configuration changes
> *which names are in the table*; it never changes *how a name is matched*, and it never adds a sixth
> status.

### Why replace and not extend

Extending (union with the default) can never lose a spelling that used to work, which is genuinely
attractive. It is rejected for two reasons, the second decisive:

1. It makes it **impossible to stop** `Todo` meaning `pending`. A board that uses `Todo` for something
   else — a triage column, say — would have every card in it read as a `pending` epic.
2. It would make a collision **permanently unfixable**. A user whose pending column is literally named
   `Done` configures `pending: "Done"`; under extension the `done` row still contains `Done`, and there
   is no configuration that removes it. The collision rule below would then refuse a configuration the
   user has no way to repair — turning a safety rule into a lockout.

A user who wants both spellings lists both. Replace keeps the row entirely in the user's hands.

### The collision rule

> **No normalized option name may appear on two rows of the resolved table.** Where one does, the
> configuration is **unactionable**: the consumer refuses non-silently, naming `backlog.statusOptions`,
> the colliding option name, and **every** status claiming it. It is **never** resolved by picking one —
> first-listed, last-listed, and canonical-status-order are all silent guesses at which status the user
> meant, which is the coercion this whole section forbids.

Three refinements, each stated in place:

- **It is a property of the *resolved* table, not of the configured fragment.** A configured row
  colliding with an **unconfigured default** row counts — and that is in fact the realistic case
  (`pending: "Done"` against the untouched `done` row).
- **Duplicates within one row are not a collision.** `["Todo","todo"]` normalizes to one name on one
  row; only two **distinct** statuses claiming one normalized name collide.
- **It is a configuration defect, not a board defect.** This is why it is not `malformed-file`: raising a
  board problem code for a JSON typo would report the fault in the board's problem table and send the
  user hunting the board for something that is in a config file.

The precedent it follows is exact in **shape**: `ptp-github-projects-mcp`'s `mcpServerInvalid` carve-out
also has resolution never throw, has the fact computed and carried as a **verdict**, and leaves the
**refusal** to the **consumer**. It differs in **where** the fact is computed, and that difference is
forced by the ownership split of §1: `mcpServerInvalid` is decidable from the key alone, so the transport
skill's completeness verdict carries it; a collision is a property of the **resolved** table, which needs
the default table, which the transport skill deliberately does not hold. So the transport skill publishes
**only** `statusOptionOverrides`, and the collision is computed — and refused on — in `ptp-backlog`, at
the step-0 gate below. `ptp-backlog`'s own normalized-name collision on a required carrier is the same
principle: *never resolved by picking one*.

### Where the refusal lands

`ptp-backlog`'s read protocol already opens with a **configuration-completeness-then-preflight**
precondition. The collision joins it as a **third ground**, in this fixed order:

1. the configuration is **incomplete** (`projectOwner` / `projectNumber` missing);
2. **`mcpServerInvalid`**;
3. the **resolved status-option table collides**.

All three are decidable from configuration alone, so all three precede the preflight and precede every
board call. Refusing before the preflight is right on its own terms: there is no point probing a
transport for a configuration that cannot be acted on whatever the transport says.

## 4. The four-situation table survives, in shape

The section's outcome table keeps all four rows and all four outcomes. Only the word *table* now means
**resolved table**:

| Situation | Outcome |
|---|---|
| the selected option's name is **outside the resolved table** | `malformed-entry` on `status`, **never coerced** |
| the item has **no `Status` value set** | `malformed-entry` on `status` — required on read, **never invented** |
| the board **has no `Status` field**, or it is not a SINGLE_SELECT | `malformed-file`, **fatal** |
| the board's `Status` field **lacks an option** for one of the five values | **not a read defect** — no item can carry an option that does not exist. It is the **write path's** refusal (§5), and the view **notes it** (below) |

Row 4's tail changes from *"it becomes the write path's problem when it needs to write that value"* — a
deferral to a rule that did not exist — to a **citation of a rule that now does**.

### The advisory, and why it is not a problem code

Once the table is configurable, the read is the cheapest possible place to tell a user that their
configuration and their board disagree, and it costs nothing: `list_project_fields` already returned the
options. So `/ptp:backlog` emits a **note** naming every status the board can carry no option for.

Its bounds are stated as absolutes, because a note that quietly grew teeth would be worse than no note:
it raises **no problem code**, enters **no problem vocabulary** (the post-`0045_01` set stays at four),
withholds **nothing** (not the ready set, not the entries table), changes **no verdict**, and makes the
store **no less writer-eligible**. It is information, not a gate.

The rejected alternative — say nothing, and let the user discover it at their first write — is honest
but wastes free information and converts a config typo into a failed write.

## 5. The write path

### Which name is written

> **When an operation commits `status = S`, it writes the board `Status` option whose normalized name is
> the FIRST name in the resolved table's row for `S` that the board's `Status` field actually offers.**

Three properties, in order of importance:

- **Deterministic.** Two boards offering the same options resolve the same name.
- **User-controlled.** The row is an ordered list the user writes, so "which spelling do you prefer" is
  answered by the configuration rather than by a ptp preference.
- **Correct under the default table on a README-shaped board.** The `pending` row is `pending`, `Todo`;
  a board created per the README offers `Todo` and not `pending`, so the rule selects `Todo`. A naive
  *always write the row's first name* would select `pending` and fail on the most common board there is.

This rule is **new text, not a restatement**: `ptp-backlog-write` today names `the Status custom field`
as `status`'s carrier and never says which option value goes into it. The section that gains it is *A
field is the unit of planning; a carrier is the unit of dispatch* — the carrier table's `Status` row —
because that is where the carrier's content is otherwise decided.

### The refusal, and why it is before W1

> **Where the board's `Status` field offers NONE of the names in the resolved row for the status the
> operation must commit — or offers MORE THAN ONE option matching the selected name — the operation is
> REFUSED on the pre-dispatch snapshot, before W1.** Nothing is dispatched, the verdict is `refused`, and
> the refusal names: the entry, the target status, the resolved row's accepted names, the board's actual
> `Status` option names, and both repairs — `/ptp:config → backlog.statusOptions`, or fix the options on
> the board. It restates that **ptp creates no `Status` option**.

**Why the ambiguous case joins the missing case rather than getting a rule of its own.** Two board
options whose names normalize identically (`Done` and `done`) make the selected *name* match two distinct
board *options*. Picking one — by board order, position, or color — is precisely the board-order
dependence the selection rule above forbids, and it is the same *never resolved by picking one* doctrine
`ptp-backlog` already applies to a normalized-name collision on a required carrier. Both branches are the
same defect in the same place at the same moment — *the resolved row does not identify exactly one board
option* — so they share one refusal, one verdict, and one placement. The **read** is untouched by this:
an item carries exactly one option and both normalize into the same row, so its `status` is unambiguous.

`ptp-backlog-write` already partitions refusals into **static** (decidable without the store, run before
the snapshot) and **state-derived** (*"evaluated **on** the snapshot, so it necessarily comes after it,
and it **may still refuse**"*). The board's `Status` options arrive with the snapshot, so this refusal
drops into the existing state-derived slot: **no new ordering concept, no new stage, no new verdict.**

**Why before W1 rather than at the commit.** On a **creation**, refusing at the commit would mean W1 had
already landed, leaving an item on the board with no `Status` — which post-`0045_01` is an **entry**
carrying a `malformed-entry` on `status`, withholding the ready set for the whole backlog, and requiring
the orphan repair. And the repair would not work: the repair sets `Status` to `pending`, which is the
very write that has no option to select. So a commit-time refusal would manufacture an **unrepairable**
orphan out of a config typo. Refusing before W1 creates nothing and leaves nothing behind.

**Why it is not a "no-op refusal".** The existing rule *a status write that changes nothing is refused
as a no-op* is a different case entirely — there the board **has** the option and already holds it. This
refusal fires when the option does not exist, and it must not be reported as a no-op.

**The status-commit invariant is untouched.** It governs what must have landed **before** a commit is
dispatched; this rule governs whether a commit is **dispatchable at all**, and it is evaluated before
any payload row exists. Neither reads the other.

## 6. `/ptp:config` — the first non-scalar parameter

### The `map` kind

A fourth kind joins `enum`, `integer`, and `string`. Its registry entry differs from a scalar's in
exactly two ways: it carries a **`members`** list, and its `jsonPath` is a **prefix** to which the
selected member is appended.

```
{
  key:      "backlog.statusOptions",
  label:    "Backlog status option names",
  jsonPath: ["backlog", "statusOptions"],       // a PREFIX; the member is appended
  kind:     "map",
  members: [                                    // the schema's canonical status order
    { member: "pending",     label: "pending",     default: ["pending", "Todo"] },
    { member: "in-progress", label: "in-progress", default: ["in-progress", "In Progress"] },
    { member: "done",        label: "done",        default: ["done", "Done"] },
    { member: "blocked",     label: "blocked",     default: ["blocked", "Blocked"] },
    { member: "cancelled",   label: "cancelled",   default: ["cancelled", "Cancelled", "Canceled"] }
  ],
  memberKind: "stringList",
  default:  undefined                           // unset = the built-in default table
}
```

### The flow change — one inserted step, and nothing else

| Step | Scalar parameter | `map` parameter |
|---|---|---|
| 1 Target | unchanged | unchanged |
| 2 Parameter | menu of **sixteen** labels | menu of **sixteen** labels |
| **2b Member** | *(not reached)* | **NEW** — `AskUserQuestion` over the five `members`, each shown with its default row; the effective path becomes `jsonPath + [member]` |
| 3 Current value | unchanged | unchanged, on the three-level path; unset displays the **member's own default row** |
| 4 Value | per `kind` | `memberKind: "stringList"` — one free-text prompt |
| 5 Merge-write | unchanged | unchanged, with a **two-level** parent creation |
| 6 Report | unchanged | unchanged |

**Why one row per invocation.** The editor's core contract is *one invocation sets exactly one key*, and
every downstream mechanism depends on it — the idempotency/no-op report, the "written: `<path>` /
`<key>` = `<value>`" report, and the merge-write's *set only the targeted key*. Setting five rows in one
flow would break all three and would leave a half-written map behind an abandoned prompt. The chosen
shape adds a menu and changes nothing else.

**Why not five separate scalar registry entries** (which would need no new kind): see
`proposal.md > Alternatives considered` — it puts five keys into the config schema, the README table,
and every enumeration for one concept.

### Row entry, validated

> Prompt for a **comma-separated** list of option names. **Accept** a value that, after splitting on
> commas and trimming each element, yields **at least one** element, **every** element non-empty.
> Normalize by dropping case-insensitive duplicates, preserving first-seen order. **Reject and
> re-prompt** on empty or whitespace-only input, on any empty element (a leading, trailing, or doubled
> comma), and on a value whose normalized row **would collide** with another row of the resolved table
> (§3), naming the colliding name and the other status.

Written form: a **one-name** row as a JSON **string**, a **multi-name** row as a JSON **array of
strings**. The shortest faithful form keeps the file readable and matches the documented shape. The
**idempotency check compares the normalized row**, not the raw JSON — so re-entering `Backlog` over a
stored `["Backlog"]` reports a no-op and leaves the stored form alone, rather than performing a
semantically empty rewrite.

### Two limitations, named at the point of entry

1. **An option name containing a comma cannot be entered here.** Hand-edit the config file; the
   forgiving resolver accepts it. There is no separator that cannot appear in a GitHub option name, so
   an escape hatch was always required — a one-name-at-a-time "add another?" loop was the alternative
   and was rejected for introducing an unbounded interactive loop into a flow that has none, at six
   prompts for a three-name row.
2. **Returning a row to its default requires deleting that key by hand** — this editor writes values and
   never removes them, exactly as `codex.model`, `codex.reasoningEffort`, and `backlog.mcpServer`
   already state. The friendlier half is stated with it: re-typing the default row's names is
   equivalent in effect.

### The editor's collision check, and its honest residual

The doctrine is that *the editor's writable set is a subset of what the resolver accepts*, so a STRICT
editor must not write a value the consumer then refuses on. Hence the check.

Its scope is deliberately narrow: **the target layer merged onto the default table** — not the resolved
combination across both layers. The editor today reads exactly one file, and making it read the other
layer would grow its file scope for a case it still could not fully close, since the other layer can
change after the write.

**The residual is stated rather than hidden:** a **cross-layer** collision can arise without the editor
ever having written a bad value. That is precisely why the consumer refusal of §3 exists as well. The
two surfaces are complementary, exactly as STRICT-editor and FORGIVING-reader already are, and neither
makes the other redundant.

## 7. Parent shape and creation gain a second level

Every existing parameter's parent rule is one level: *if `backlog` exists but is not an object, STOP;
if it is absent, create it as `{}`.* `backlog.statusOptions` needs the same rule **twice**:

> For `backlog.statusOptions`: if `backlog` exists but is not an object, **STOP**; if
> `backlog.statusOptions` exists but is not an object, **STOP**. Absent parents are created on write —
> `backlog` as `{}` and then `statusOptions` as `{}` — which is not clobbering.

This is the same rule applied at a second level, **not a second rule**: the error-handling table gains
one row and the parent-creation clause gains one clause, both phrased as *in the same manner as* the
existing parents, so the shared shape stays visible.

## 8. What is deliberately NOT changed

Naming these prevents scope creep during apply:

- **The five entry `status` values**, the schema's `status` field, and its required-on-read status.
- **How names are matched** — case-insensitive, whitespace-trimmed, no fuzzy matching, no near-match.
- **The status transition table**, its eight rows, its three guards, its refusal list, and the
  out-of-enum repair (including `0045_01`'s widening to *unset or out of enum*).
- **The problem vocabulary** — post-`0045_01` four codes, unchanged. The advisory is not a code.
- **The status-commit invariant**, the backstop refusal, the two re-read rules, the six journal
  outcomes, the six terminal verdicts, fail-stop, and *no compensating writes*.
- **The write sequence's stages** — `0045_01`'s W1/W2/W3 stand; this slice adds no stage and renames
  none.
- **The read protocol** apart from the step-0 gate's third ground; the preflight, its three verdicts,
  the record, `archiveReachable`, and the STOP message are all untouched.
- **The version marker and gate**, the item-body grammar and its malformed-body table, unknown-key
  preservation, the recovery and reconciliation machinery, and `ptp-change-selector`.
- **Every existing `backlog.*` key** and its validity rules.

## 9. Assumptions

Recorded because `/ptp:plan` ran autonomously; each was decided rather than asked.

1. **A configured row replaces its default row**, rather than extending it (§3).
2. **The merge is per status key**, so an absent or invalid row falls back to **its own** default rather
   than discarding the whole map (§2, §3).
3. **An empty row is invalid**, falling back to its default rather than locking the status out (§2d).
4. **Unrecognized keys inside the map are ignored silently** by the reader and never written by the
   editor (§2).
5. **A collision in the resolved table is a configuration-gate refusal** — the third ground, before the
   preflight — and never a fallback, a precedence rule, or a board problem code (§3).
6. **A collision is a property of the resolved table**, so configured-versus-default collisions count,
   and within-row duplicates do not (§3).
7. **The writer writes the first row name the board offers**, and **refuses before W1** when it offers
   none (§5).
8. **The view emits a non-problem advisory** for a status no board option can carry (§4).
9. **`/ptp:config` gains a `map` kind with a member menu**, setting **one row per invocation**, on the
   registry's first **three-level** path (§6).
10. **Row entry is comma-separated**, with a comma-containing option name an accepted, documented,
    hand-edit-only case (§6).
11. **A one-name row is written as a string and a multi-name row as an array**, with idempotency compared
    on the **normalized row** (§6).
12. **The editor rejects a collision against the target layer merged onto the defaults**, with the
    cross-layer residual accepted and covered by the consumer refusal (§6).
13. **No new status, no new problem code, no board mutation, no migration, no version bump** (§8).
14. **This slice is applied after `0045_01_node-id-entry-identity`**, whose end state it is written
    against and whose spec-delta headers it does not overlap (§0).
