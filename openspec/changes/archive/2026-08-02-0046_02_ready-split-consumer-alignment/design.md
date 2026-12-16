# Design — `0046_02_ready-split-consumer-alignment`

This slice makes no new rule. What it needs a design document for is the set of **choices that are not
mechanical**: which of two new values each old `pending` becomes, which occurrences are not statuses at
all, and how the spec deltas are shaped so that they do not restate the owner's contract. Where this file
and `tasks.md` disagree, this file wins; where this file and the deltas under `specs/` disagree, the
deltas win.

## §0 — The contract this slice is written against

`0046_01_status-enum-and-default-columns` is the owner. Its end state, as this slice assumes it:

| Concern | Value |
|---|---|
| enum | `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled` |
| default option table | `backlog → Backlog`, `ready → Ready`, `in-progress → In Progress`, `in-review → In Review`, `done → Done`, `blocked → Blocked`, `cancelled → Cancelled`/`Canceled` |
| ready set | the entries whose `status` is `ready`, in unchanged canonical order (createdAt ascending, node-id tie-break, no topological pass) |
| the take | `ready → in-progress` |
| new user rows | `backlog → ready` and `ready → backlog`, performed by `/ptp:backlog-edit` |
| `in-review` | in the enum and in the default table, with **no performer** — a documented gap `0046_03` fills |
| `backlog.statusOptions` | member set widens to all seven keys |

**Nothing in this slice re-derives any of that.** Every task cites it. If the applied `0046_01` differs,
the correct response is to stop, not to adapt — an adapted consumer would silently become a second, quieter
owner of the contract.

## §1 — The substitution table: which `pending` becomes what

The old `pending` carried two meanings that the split separates. Every occurrence in this slice's files
resolves through exactly one row below, and **no occurrence is left to an implementer's judgment**.

| Occurrence | Becomes | Ground |
|---|---|---|
| the ready set's membership | `ready` | the ready-set definition, `0046_01` |
| the runner's take (`pending → in-progress`) | `ready → in-progress` | transition table row 1, `0046_01` |
| a `never-started` entry's status | `ready` | it was in the ready set and was never reached |
| a `take-failed` entry's status | `ready` | the take did not commit, so the entry is where the snapshot saw it |
| a stranded WRITE-0 `runBaseline`'s host entry | `ready` | same |
| the `blocked` reset destination (guard 1) | `ready` | assumption 1 — an explicit user act of resuming work |
| the `cancelled` revival destination (row 7) | `ready` | assumption 1 |
| `disown` / `rerun anyway` disposition destinations (row 4) | `ready` | assumption 1 |
| a settling edit's residual host entry, `runBaseline` grounds 3–4 | `ready` | the take consumes `ready` only |
| **`/ptp:backlog-add`'s committed status** | **`backlog`** | §2 |
| **the orphan repair's target** | **`backlog`** | §3 |
| `applied (review pending)` | **unchanged** | a per-slice bucket name, not a status |
| `/ptp:backlog`'s "a pending run baseline" | **unchanged** | English *outstanding*, not a status |
| "the five enum values" / "an enum of five values" | **count removed** | §4 |

## §2 — Why `/ptp:backlog-add` commits `backlog`

This is the slice's only behavior change and it is the user's stated requirement: *items in "Backlog" are
explicitly not yet ready*. If `/ptp:backlog-add` committed `ready`, the `backlog` column would be
reachable only by demoting an entry, which nothing in the workflow motivates, and the Backlog column would
stand permanently empty on every board ptp writes.

Three consequences are carried through rather than left to surface later:

1. **`/ptp:backlog-run` over a board of fresh adds finds an empty ready set.** That is correct behavior and
   it is the change's visible face, so `/ptp:backlog`'s empty-ready-set sentence must say *no entry carries
   the `ready` status* and point at `/ptp:backlog-edit`, not report an exhausted backlog.
2. **`/ptp:backlog-add`'s report must say the entry is not yet runnable**, naming `backlog → ready` through
   `/ptp:backlog-edit` as the promotion. A report that merely prints `status: backlog` leaves a user
   who has always seen adds run to conclude ptp is broken.
3. **The `unresolved-commit` clause is re-pointed, not deleted.** It reads *SHALL NOT assert `pending`*;
   it becomes *SHALL NOT assert `backlog`*. The clause's content is *do not assert a status the write did
   not establish*, which the rename does not touch.

## §3 — Why the orphan repair diverges to `backlog`

`ptp-backlog-write`'s orphan repair reads *set the item's `Status` on the board to the intended `pending`*.
The operative word is **intended** — by the operation that produced the orphan. An orphan can only arise
from a **creating** operation (W1 landed, the commit did not), and the only creating writer in the plugin
is `/ptp:backlog-add`. So the intended status is whatever §2 makes it: `backlog`.

Repairing to `ready` would produce the inversion the slice exists to remove — a *failed* add lands runnable
while a *successful* add does not. The divergence from assumption 1 is therefore not an exception to it:
assumption 1 is about **settling an epic a human has asked to resume**, and an orphan is about **completing
an interrupted creation**. Different acts, different destinations.

The same reasoning re-points the *why before W1 rather than at the commit* justification in the
option-selection refusal, which cites the orphan repair by its destination.

## §4 — Count neutrality

Three surfaces in scope state the enum's **size**: `ptp-backlog-write`'s "an enum of five values"
(§*Which `Status` option the commit writes*), `commands/backlog.md`'s withheld-advisory paragraph — *an
advisory computed anyway would name **all five** statuses* — and the `backlog-run` spec scenario "not one
of the five enum values". `skills/ptp-backlog-run/SKILL.md` states no such count and needs no edit for
this rule. A consumer that
hardcodes the count is a second owner of it, and it goes stale on the next enum change — which
`0046_03`'s work makes a live prospect rather than a hypothetical.

**Rule:** a consumer refers to *the schema's `status` enum* and never to how many values it holds. The
count survives in exactly one place, `0046_01`'s owner text. Nothing in this slice writes the number
**seven**.

The same rule does **not** extend to counts this slice's files genuinely own — the six journal outcomes,
the six terminal verdicts, the three write groups, the four backlog buckets, the five loop-terminal states,
the five verdicts on which no `status` write can have landed. Those are not enum sizes and are untouched.

## §5 — The write path's worked example

`ptp-backlog-write` §*Which `Status` option the commit writes* justifies *first name in the resolved row
that the board offers* with a worked example, and the example is load-bearing: it is what rejects the
simpler rule *always write the row's first name*. Today it uses `pending`/`Todo`. Under the new default
table the `pending` row is gone and `Todo` is not a default name at all, so the example must be rebuilt,
not renamed.

**The replacement uses the two rows this slice's own surfaces write:**

- the **`ready`** row resolves to `ready`, `Ready`; a board set up per the documented setup offers `Ready`
  and not `ready`, so the rule selects `Ready` — and *always write the row's first name* would select
  `ready`, which the board does not offer. The rejection survives intact.
- the **`backlog`** row resolves the same way for `/ptp:backlog-add`'s commit, which is now the most
  common commit on a fresh board, so it is named beside the first rather than left implicit.

The rule's three properties — deterministic, user-controlled, correct on a documented board — are
unchanged, and the example is the third property's evidence.

## §6 — Delta shape

**Seven MODIFIED requirements in `backlog-run`, one in `backlog-continue`, five in `backlog`, no ADDED,
no REMOVED.** The `backlog` delta was added at code review to close the four requirements `0046_01`'s own
delta explicitly deferred here, plus the `runBaseline`-clear requirement it did not enumerate; see
`proposal.md > Design > backlog capability delta`. Every rule below applies to it identically — verbatim
bodies, §1's substitutions only, and no scenario removed.

- The seven are exactly the requirements whose body names `pending` as a status. Each is reproduced
  **verbatim** except for §1's substitutions — including the pre-`0042` `openspec/backlog.json` references,
  which are recorded as a known residual in the delta preamble rather than repaired here.
- *Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined* is **not** modified.
  It names no status; its content is the citation that makes the redefinition `0046_01`'s.
- A single ADDED "terminology alignment" requirement was rejected: the un-modified bodies survive into the
  main spec at archive, so the capability would carry both values as normative.
- `backlog-continue`'s one MODIFY is not a rename at all — its scenario asserts that finishing an epic makes
  **other** epics ready, which has been false since `0042_01` deleted the dependency graph and is doubly
  false now that readiness is a status. The no-chaining rule itself is unchanged. The MODIFY carries a
  second scenario, *The report does not claim to have made other entries ready*, because the prohibition is
  the only part of the requirement a reader could otherwise satisfy by deleting the pointer entirely.
- **That MODIFY has a shipped counterpart and it is not a `pending` occurrence**, so the substitution table
  does not reach it: `skills/ptp-backlog-continue/SKILL.md` report shape 1 closes *by naming the epics the
  transition made ready*, and the *ready set is mentioned in exactly one place* aside calls that same
  pointer the **newly-ready** pointer. Both are re-worded to the ready set **the store already holds**, and
  the structural-problem withholding around them is unchanged — it is `ptp-backlog`'s rule, cited here and
  not restated. This is the one edit in the slice driven by a delta rather than by a renamed value, which is
  why `tasks.md` gives it its own bullet rather than folding it into the two `pending` re-points.

## §7 — A row number is a copy of the table's ordering

*Cite, never copy* has a blind spot this split walks straight into: several consumers cite the transition
table **positionally** — `skills/ptp-backlog-continue/SKILL.md` recaps *row 8 under guard 3* in four
places including its frontmatter, `commands/backlog-continue.md` twice, and `commands/backlog-edit.md`
names *guards 1–2* and *guard 3*. A row **number** is not a citation of the row; it is a copy of the
table's **ordering**, and `0046_01` rewrites that table by adding `backlog → ready` and `ready → backlog`.
If those rows land anywhere but the end, every `row 8` in the plugin silently names a different
transition — a wrong citation that no `pending` sweep would ever surface.

**Rule.** A consumer cites a row by the **transition it performs** (`blocked → done`), which no insertion
can invalidate. A row number MAY accompany it, never replace it, and only when it matches the table as
`0046_01` actually applied it.

**Guard numbers are treated differently and deliberately so.** This slice adds no guard and `0046_01` adds
none — the two new user rows are **ungated** (§0) — so guards 1–3 keep both their numbering and their
meaning, and the guard citations stand as they are. Only the **row** numbers are at risk, because only
rows are being inserted.

**Task 0 reads the applied table's ordering, but the edit does not depend on what it finds.** The
transition-named form is correct under either ordering, so it is adopted unconditionally and the reading
only decides whether a number may be kept beside it. `commands/backlog-continue.md` is otherwise outside
this slice; its two citations are the single exception, and they are re-pointed for the same reason —
a conditional edit there would leave the slice's own verification unsatisfiable in exactly the case where
nothing moved.

## §8 — What the implementer must not do

- **Never run a global `pending` → `ready` replace.** It renames `applied (review pending)`, rewrites
  `/ptp:backlog`'s English "pending run baseline", and gets `/ptp:backlog-add` and the orphan repair
  backwards — three of the slice's four judgment calls, wrong, in one command.
- **Never edit `skills/ptp-backlog/SKILL.md`.** Its transition table, disposition table, ready-set
  definition, option table, and schema are `0046_01`'s. If they still read `pending` when this slice
  applies, **stop and report** — the fix belongs upstream.
- **Never give `in-review` a performer, a transition, or a report line.** `0046_03`'s.
- **Never touch `README.md`.** `0046_04`'s.
- **Never introduce a status count**, a new refusal, a new guard, or a new bucket.
