# Design — `0046_01_status-enum-and-default-columns`

Authoritative for this slice. Where `tasks.md` and this file disagree, this file wins; where this file
and the spec deltas under `specs/` disagree, the deltas win.

---

## §0 — The baseline this slice is written against

The repository as of `1f3bdbe` (`0045_01` node-id identity and `0045_02` configurable status options both
archived). Concretely: the entry `id` is the board item's node id, the status-option table is already
**configurable with a built-in default**, the resolved table and the collision rule already live in
`skills/ptp-backlog/SKILL.md`, and the key's per-status-key resolution already lives in
`skills/ptp-github-projects-mcp/SKILL.md`. This slice changes **what is in the default table** and **what
the enum contains**; it changes **no** mechanism those two slices built.

---

## §1 — The enum, and why `pending` splits rather than renames

**Decision.** The enum is exactly, in canonical order:

```
backlog, ready, in-progress, in-review, done, blocked, cancelled
```

Five **pipeline** values in board order, then two **auxiliary** values that are not columns.

**`pending` splits, it does not simply rename.** `pending` carried two meanings — *accepted* and
*takeable* — and the epic's whole point is to separate them. The split is asymmetric on purpose:

- **`ready` inherits every behavior `pending` had.** `pending` *was* the readiness predicate, so every
  rule whose subject was the runnable state — the ready-set predicate, row 1's source, rows 4/5/7's
  destination, the disposition outcomes, the "cancelling a `pending` entry is unconditional" clause —
  keeps its behavior verbatim under the new name. This is the rename rule: **wherever `pending` denoted
  the runnable state, write `ready`.**
- **`backlog` is genuinely new.** Nothing that exists today lands there. It is reached by exactly two
  **transition-table** routes: the new row 10 (`ready` → `backlog`), and `/ptp:backlog-add`'s creation —
  whose wiring is `0046_02`'s, and which this slice records only as a forward reference in the schema
  table's *Written by* column. Two routes outside the table also reach it and are not omissions: the
  unset/out-of-enum **repair** may set it (§5), and a **hand edit on the board** can, as it can set any
  option the board carries.

**Rejected: keep `pending` and add `ready`.** It would leave three names for two states, and the board
column would have to be called `Pending` while the docs called the concept *backlog* — the exact drift
the epic exists to remove.

**Rejected: make `backlog` the runnable state and `ready` the triage state.** Inverted from the user's
stated intent (*items in Backlog are explicitly not yet ready*) and from every board convention.

**`in-review` is added now and left inert.** Adding the value with the schema is what lets `0046_03` add
*behavior* without re-opening the schema, the default table, and the config surface a second time. Its
inertness is stated in place rather than left to inference — see §5.

---

## §2 — The default status-option table

**Decision.** The built-in default table becomes, in full:

| Entry `status` | Default accepted option names |
|---|---|
| `backlog` | `backlog`, `Backlog` |
| `ready` | `ready`, `Ready` |
| `in-progress` | `in-progress`, `In Progress` |
| `in-review` | `in-review`, `In Review` |
| `done` | `done`, `Done` |
| `blocked` | `blocked`, `Blocked` |
| `cancelled` | `cancelled`, `Cancelled`, `Canceled` |

Every row accepts its **lowercase-kebab canonical spelling** and its **Title-Case board name**; matching
is unchanged (case-insensitive, whitespace-trimmed, no fuzzy match, no near-match).

**The recommended board layout** is the **first five rows' Title-Case names, in the order declared**:

```
Backlog | Ready | In Progress | In Review | Done
```

That order is **documentation, not a rule**: nothing in the read path, the ready set, the transition
table, or the write path reads a board option's position, and this slice introduces no such dependence.
The read already forbids inferring anything from option order, position, or color, and that prohibition
is untouched.

**`Blocked` and `Cancelled` are deliberately not columns.** They are exceptional terminal-ish states, not
pipeline stages; putting them on the board would put every abandoned epic permanently on screen. A board
that carries no `Blocked` column has **no writable option** for `blocked`, and that case is already fully
governed: the write path refuses on the pre-dispatch snapshot when the resolved row identifies no board
option, and the read view already emits its advisory naming every status the board can carry no option
for. **This slice adds no rule for it** — it only states that the omission is expected rather than a
defect, so the advisory on `Blocked`/`Cancelled` is not read as a misconfiguration.

**`Todo` is dropped from every row — a deliberate breaking change.** Consequence, stated plainly: on the
**built-in default table**, and on any resolved table no `backlog.statusOptions` override re-admits
`Todo` into, a board still running a `Todo` column has every card in it fall **outside the resolved
table**, which is
`malformed-entry` on `status` per the existing four-situation table, which is **structural**, which
withholds the ready set. Two recovery paths already exist and neither is new machinery:

1. **Configuration** — `backlog.statusOptions` sets `{"backlog": ["backlog", "Backlog", "Todo"]}` (or
   `{"ready": …}`, depending on what the column meant), and the board keeps its column names.
2. **Repair** — the existing unset/out-of-enum repair moves individual cards through
   `/ptp:backlog-edit`.

`Todo` is not retained as a courtesy alias on the `backlog` row. Retaining it would make it **impossible
to stop** `Todo` meaning `backlog` on a board that uses it for something else — the same argument
`0045_02` used to reject *extend* in favor of *replace* — and the epic's premise is that the default
table names the columns ptp recommends, which no longer include `Todo`.

---

## §3 — The ready set

**Decision.** *An entry is **ready** when its `status` is **`ready`**. The ready set is the `ready`
entries in the canonical order. **No topological pass is performed.*** The order is untouched:
`createdAt` ascending; an entry whose `createdAt` is unusable orders after every entry with a usable one;
node id ascending by Unicode code point of its canonical JSON serialization as the final tie-break.

**One consequence must be stated, not inferred: an empty ready set no longer implies an empty backlog.**
Before this slice, `pending` was the only non-terminal, non-running state, so *no ready entry* meant *no
un-run work*. Now a board can hold ten `backlog` entries and an empty ready set. That is **not** a
starvation condition:

- **Blocked-predecessor starvation and structural starvation remain unreportable and undefined.** They
  were unsatisfiable because no dependency graph exists, and no dependency graph exists now either.
- **An empty ready set with `backlog` entries present is a deliberate triage state**, entered by a human
  through row 10 or by never having promoted the entry, and exited by a human through row 9. It is
  neither a defect nor a starvation cause and SHALL NOT be classified as one.

**What this slice does not do:** it does not specify how `/ptp:backlog`'s rendering describes that state,
nor what it prints to help a user promote an entry. That is view wording and belongs to `0046_02`. This
slice states only the definitional fact — that the implication *empty ready set ⇒ no un-run work* no
longer holds and must not be relied on.

---

## §4 — The transition table

**Decision — rows are appended, never renumbered.**

| # | From → To | Trigger | Performer |
|---|---|---|---|
| 1 | `ready` → `in-progress` | the runner takes the epic (writes `runBaseline` in the same write) | `/ptp:backlog-run` |
| 2 | `in-progress` → `done` | every slice landed in `processed` | `/ptp:backlog-run` |
| 3 | `in-progress` → `blocked` | `/ptp:full` did not converge; the run halts | `/ptp:backlog-run` |
| 4 | `in-progress` → `blocked` \| `ready` | **recovery only**, via the reconciliation gate (`claim` → `blocked`; `disown` / `rerun anyway` → `ready`). **Never `done`.** | `/ptp:backlog-edit` |
| 5 | `blocked` → `ready` | explicit user reset, gated (**guard 1**) | `/ptp:backlog-edit` |
| 6 | any → `cancelled` | the user abandons the epic; from `blocked` or a stale `in-progress` it carries guard 1's acknowledgement (**guard 2**) | `/ptp:backlog-edit` |
| 7 | `cancelled` → `ready` | explicit user revival | `/ptp:backlog-edit` |
| 8 | `blocked` → `done` | **only** as the direct, same-invocation result of `/ptp:backlog-continue`'s own bare-flow review-full → archive sequence settling **every** prefix recorded in `changeEpics` (**guard 3**) | `/ptp:backlog-continue` |
| 9 | `backlog` → `ready` | the user promotes an accepted epic into the run queue | `/ptp:backlog-edit` |
| 10 | `ready` → `backlog` | the user defers a queued epic without abandoning it | `/ptp:backlog-edit` |

**Why append instead of renumber into pipeline order.** Rows 1–8 are cited **by number** across artifacts
this slice is forbidden to touch — `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`,
`skills/ptp-backlog-write/SKILL.md`, the `backlog` capability's own requirements, and this skill's own
guard sections ("guard 3", "row 8", "row 1's runner-owned outcome"). Renumbering would silently
invalidate every one of them and would make `0046_02`'s diff unreviewable. `0045_02`'s precedent is
explicit on this point — *deleting the revival refusal removes a guard, not a row, so no row is
renumbered and every citation of "row 8" stays correct* — and the same doctrine applies to an addition.

**Rows 9 and 10 are unconditional and carry no guard.** Neither endpoint implies an attempt: **no writer
of this contract produces a `backlog` or `ready` entry holding a non-null `runBaseline`** — the runner
writes the baseline only in the same write as `in-progress`, and every settling edit clears it *before*
the settling status commit — so there is nothing to reconcile and no prior attempt to acknowledge.

**That is a statement about writers, not an impossibility claim.** A hand edit on the board can leave a
`ready` entry holding a baseline, exactly as it can produce the `in-progress`-with-null-baseline shape the
recovery contract already names. This slice adds **no** guard for it and leaves the gate's trigger set at
the two the recovery contract already enumerates; rows 9 and 10 pass such an entry's `runBaseline`
through untouched. That is precisely what the pre-split rows into the runnable state (5, 7, and 4's
`disown`/`rerun anyway`) already did with the same hand-edited shape, so the split adds no exposure —
and inventing a guard here would key new machinery on a shape no writer produces, in a slice whose whole
premise is that it changes no mechanism.

**Row 7 (`cancelled` → `ready`) keeps `ready`, not `backlog`.** Considered and rejected: routing revival
to `backlog` so the user must re-triage. Rejected because revival is already an explicit, deliberate act,
and because row 10 exists precisely to defer it in one further edit — while making revival land in
`backlog` would silently change today's behavior (a revived entry used to re-enter the run queue) for no
safety gain.

**Refusals — re-derived over the seven values.** The list keeps its existing shape and gains the new
absences. Every transition absent from the table is refused, in particular:

- **`backlog` → `in-progress`** — the runner takes only `ready` entries. **This is the epic's headline
  refusal** and is named first.
- `backlog` → `done`, `ready` → `done`, `done` → `ready`, `done` → `backlog`, `done` → `in-progress`,
  `cancelled` → `done`, `cancelled` → `blocked`, and `cancelled` → `backlog` (revival lands on `ready`
  via row 7; deferring it is then row 10).
- `blocked` → `backlog` (reset via row 5, then defer via row 10).
- **Every transition into `in-review`, and every transition out of it other than `any` → `cancelled`
  (row 6)** — see §5. Row 6 does leave `in-review` and stays permitted; the refusal is everything else.

The runner-only refusal list is restated over the renamed rows: row 1 (`ready` → `in-progress`), row 2
(`in-progress` → `done`), and row 3 (`in-progress` → `blocked`) other than as row 4's recovery
disposition. `done` → `cancelled` remains permitted and unconditional. A status write that changes
nothing remains refused as a no-op.

---

## §5 — `in-review` is inert, and the note that says so

**Decision.** This slice adds **no** transition row that writes `in-review` and **no** row other than
row 6 (`any` → `cancelled`) that leaves it, and it names **no** performer for it. The transition table carries an in-place note, immediately below it:

> **`in-review` has no performer in this version.** No row of this table writes it and no row other than
> row 6 (`any` → `cancelled`) leaves it. It is reachable only by a **hand edit on the board** or by the
> unset/out-of-enum **repair** below, and a repair that lands there is reported as landing in a state
> with no outbound row but row 6. Its transitions land in `0046_03_in-review-stage-transitions`.

**Why the repair may nonetheless set it.** The repair rule's principle is *a corrupted `status` is never a
back door into a status the table denies*. The table denies `in-progress` (row 1's runner-owned outcome)
and `done` (never written by `/ptp:backlog-edit` at any time). It denies **nothing** about `in-review` —
there is no row to contradict. Excluding it would therefore be a rule with no stated ground, and it would
make a board that already carries an `In Review` column un-repairable through ptp for cards sitting in it.
The honest cost — an entry repaired to `in-review` has only row 6 out until `0046_03` — is disclosed in
the report rather than prevented by a rule.

**The repair's permitted destinations, exactly:** `backlog`, `ready`, `in-review`, `blocked`, `cancelled`.
**Not** `in-progress`, **not** `done`; requesting either is refused naming this rule. Every existing bound
survives verbatim and is re-cut only where it names the runnable state: the null/non-null `runBaseline`
routing, the disposition-outcome-is-binding rule (now *where the repair's destination is `ready` or
`blocked`*, with `cancelled` the single exception), the same-write `runBaseline` clear, and the
named-in-the-report rule.

---

## §6 — Guards and dispositions: rename only

No guard changes shape. The edits are exactly the rename rule of §1:

- **Guard 1** — *`blocked` → `ready` reset*: retains `changeEpics` in full, requires the acknowledgement,
  performs no `runBaseline` step. Unchanged but for the name.
- **Guard 2** — *cancellation*: cancelling a **`backlog`**, **`ready`**, or **`done`** entry is
  unconditional (the old clause named `pending` and `done`; the split makes it two names, and `backlog`
  is unconditional for the same reason `ready` is — no attempt, nothing applied). Cancelling `blocked` or
  a stale `in-progress` keeps its acknowledgement, its recovery machinery, and its baseline-clear-first
  ordering verbatim.
- **Dispositions**: `claim` → `blocked`; `disown` → **`ready`**; `rerun anyway` → **`ready`**. The
  *Combining* table's `pending` results all become **`ready`**. The **availability table keeps every row,
  every gate, and every offered disposition** — its only edits are the rename in the warnings-only row's
  cell, where `dismiss`'s outcome *status → `pending`* becomes *status → `ready`*, and the same rename in
  the `disown`-withheld paragraph that describes `disown` as returning the entry to that status. Which
  dispositions are offered to which entry is unchanged.
- **Recovery never yields `done`** — untouched.

**Deliberately not done:** no disposition is re-pointed at `backlog`. `disown` asserts *nothing was done
here*, which returns the entry to exactly where it was when the runner took it — and the runner takes only
`ready` entries — so `ready` is the state-preserving answer. Landing recovery in `backlog` would silently
demote work a human had already promoted.

---

## §7 — The configuration surface

Three mechanical widenings, no mechanism change:

1. **`skills/ptp-github-projects-mcp/SKILL.md`** — the resolver pseudocode's canonical status list
   becomes `[ "backlog", "ready", "in-progress", "in-review", "done", "blocked", "cancelled" ]`; every
   "five status keys" becomes **seven**; the ready-set citation in the archived-items rationale becomes
   *the `ready` entries*. The skill still holds **no** default table — the `0045_02` ownership split is
   preserved exactly.
2. **`skills/ptp-backlog/SKILL.md`** — *"it never adds a sixth status — the five entry `status` values
   are the schema's"* becomes *"it never adds an eighth status — the seven entry `status` values are the
   schema's"*. The replace-not-extend worked examples are re-cut: reason 1 over a board using `Backlog`
   for a non-epic triage column, reason 2 over a user whose ready column is literally named `Done`
   configuring `ready: "Done"`. The collision rule's realistic case becomes `ready: "Done"` against the
   untouched `done` row. The four-situation table's row 4 becomes *"lacks an option for one of the seven
   values"*.
3. **`skills/ptp-config/SKILL.md`** — the registry entry's `members` array becomes the seven members with
   the §2 default rows; step 2b's menu lists seven; step 3's worked display example and step 4's
   collision example are re-cut off `Todo`.

4. **`commands/config.md`** — one sentence counts the members: *"one of the five entry status values, and
   only that one row is written per invocation"* becomes **seven**. That is its only edit.

**The parameter count does not change.** `backlog.statusOptions` is still one registry entry of sixteen;
only its `members` widen, so no artifact's **sixteen** changes. `commands/config.md` does, however, count
the **members** — verified at `commands/config.md`'s `backlog.statusOptions` paragraph rather than assumed
— so it is in scope for that one word. It is the configuration surface, not a backlog consumer, and is
therefore not part of this slice's deliberate residue.

---

## §8 — Blast radius this slice accepts

Between this slice applying and `0046_02` applying, `/ptp:backlog-add` still writes `status: pending`,
which is now **out of enum**. That is a real, temporary breakage of the add path, and it is accepted
rather than papered over: fixing it means editing `skills/ptp-backlog-write/SKILL.md` and
`commands/backlog-add.md`, which is exactly `0046_02`'s scope, and splitting that edit across two slices
would leave two owners for one write. `proposal.md > Deliberate residue for later slices` enumerates every
such site so the gap is reviewable. The chain is planned and applied in order; no slice of it ships alone.
