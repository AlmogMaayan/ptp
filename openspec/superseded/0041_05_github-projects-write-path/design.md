# Design — 0041_05_github-projects-write-path

This document settles three things and nothing else, because only three things are made false by the
backend: **the write order**, **the partial-failure report**, and **what replaces whole-file
read-modify-write**. Everything else — the additive-only prohibitions, the
report obligation, the validator, writer eligibility, the transition table, the four guards, the
recovery machinery — is inherited from `ptp-backlog` via `0041_02` and is **referenced, never
restated**. The **dependency-detection contract** is not in either list: this backend declares
`dependencyTracking: false` (§0.1), so detection never runs against it and there is nothing to inherit.

---

## 0. The constraint, and why a translation would not do

Verified against installed tooling, not assumed:

- `gh project item-edit --help`: "For non-draft issues, the ID of the project is also required, and
  **only a single field value can be updated per invocation.**"
- `gh project item-create --help`: `--title` and `--body` only.
- GraphQL: `addProjectV2DraftIssue` creates one item; `updateProjectV2ItemFieldValue` sets **one field
  of one item** per mutation. Aliased mutations may share a document, but root mutation fields execute
  **serially, with no transaction and no rollback** — a mid-document failure leaves earlier mutations
  applied.

**There is no whole-document write on this backend at any layer, under any client.** `ptp-backlog`'s

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in ONE
> write."

is therefore unachievable here, and `/ptp:backlog-edit`'s "if any step refuses, nothing is written"
holds only for *refusals*, not for *failures*.

A naive field-for-field translation of the JSON writer would produce silent, undefined states:
`in-progress` with a null `runBaseline` (which the contract says only a hand edit can produce, and
which is unreconcilable because there is nothing to diff), `cancelled` with a lingering baseline
(terminal, never taken by the runner, so the baseline could never be cleared by any later writer — the
permanent phantom guard 2's mandatory clear exists to prevent), or a `pending` entry sitting in the ready
set whose `changeEpics` never recorded the attempt that produced it. Each is silent. Hence the three rules
below.

### 0.1 The declared capability profile — `atomic: false`, `dependencyTracking: false`

`0041_02` defines two backend-capability flags. This backend declares both, and everything below is scoped
by those declarations rather than by an argument this slice makes on its own authority.

| Flag | Declared value | What follows |
|---|---|---|
| **`atomic`** | **`false`** | `write-document`'s "one durable operation, **never partially**" cannot be met at any layer under any client (§0). `0041_02` requires an `atomic: false` backend to supply, **in place of** atomicity, a substitute contract: an **ordered write sequence with `status` last**, an **explicit partial-failure report**, **re-read-before-write**, and **no compensating writes**. **Rule W (§1), the write journal (§3), and Rule R (§2) *are* that substitute** — they are not a second, parallel contract, and this slice states no interface of its own. |
| **`dependencyTracking`** | **`false`** | The backend stores **no** `dependsOn`, **no** `dependencyEvidence`, and **no** `dependencyRejected`, and **dependency detection is never invoked** against it — not partially, not degraded: it does not run. This slice therefore defines **no** write primitive, journal row, R2 category, or report clause for dependency data. |

**Neither flag is defined here.** Both are `0041_02`'s, and the read-side consequence is `0041_04`'s. Tasks
1.2 and 1.2c STOP-gate both declarations, so if the flags did not land this slice is not implemented against a
contract that has nowhere to record them.

**But the *command-facing* outcome of an edge-editing request IS this slice's, and an earlier draft had that
backwards.** `0041_02` states the interface half — the three write points "SHALL NOT exist, there being no
field for them to write" — and then delegates the rest in as many words: *"Wiring the writer commands against
this gate belongs to the slices that ship a non-tracking backend; this contract states only that the store
interface exposes dependency detection as a `dependencyTracking: true`-only operation."* This slice is the one
that ships the non-tracking backend's write path and the one that touches `commands/backlog-edit.md`, so the
request-level outcome is **ours to state**. Attributing it to `0041_02` left it owned by nobody: `0041_02`
would not author it (it says so), and this slice declined it, so a user asking for an edge edit would have met
undefined behavior. §7 states the outcome.

**Where the `atomic: false` declaration has to be *recorded*, which is not the same question as who states
it.** `0041_02` requires that a backend "state whatever declarations it makes in its own skill" and rules
that **an omitted declaration means `true`** — so a declaration a reader of the *registered* backend skill
cannot find is, to the contract, no declaration at all. The registry resolves this backend's
`backlog.system` values to `0041_04`'s backend store skill, which declares `dependencyTracking: false` and
deliberately leaves `atomic` to this slice. It follows that this slice must record `atomic: false` **where
the omission rule will read it** — on the registered backend skill and/or its registry row, per whichever
site `0041_02`/`0041_04` actually landed — with `ptp-backlog-projects-write` carrying the substitute
contract the declaration obliges. Stating it *only* in this slice's new skill would leave the registered
backend silent on `atomic`, and the omission rule would then hold this backend to the never-partially
guarantee §0 proves impossible: exactly the contradiction the flag exists to remove. Task 1.4a gates the
placement and task 2.5b records it; the substitute contract itself stays here either way.

**How the substitute's *partial-failure report* obligation is discharged when a row's fate is genuinely
unknown.** `0041_02` states that obligation as reporting "exactly which fields and items landed and which
did not". This backend meets it for every row it can settle, and for the rows it cannot — an ambiguous
write whose verification read fails, an ambiguous create whose scan is indeterminate — it reports the fate
as **unknown** (`unresolved`, and the verdicts `unresolved-create` / `unresolved-commit`, §3.2, §3.5)
rather than picking a side. That is a **strengthening within** the obligation, not an exemption from it:
the obligation's purpose is that a report never asserts an outcome it does not have and never implies an
atomicity that did not happen, and `landed`-or-`failed` on an unknowable row would assert exactly such an
outcome. Every landed and not-landed row is still named exactly; only the genuinely unknown ones are named
as unknown.

**That is a citation of `0041_02`, not a liberty taken with it, and it is worth spelling out because the
opposite reading is available to a quick reader.** Two clauses of `0041_02` settle it. First, it delegates
this exact thing: it "SHALL define the **shape** of the substitute and SHALL NOT author it — the ordered
sequence's stages, the snapshot's and check's mechanics, **the report's fields**, and every transport concern
belong to the backend that declares the exception." The set of outcomes a row may carry **is** the report's
fields. Second, it names this slice's report as already conforming: "`0041_05_github-projects-write-path` is
this exception's first consumer, and its ordered sequence, **partial-failure report**, pre-dispatch snapshot
with pre-write check, and fail-stop posture **satisfy the four obligations**." The report `0041_02` checked
its shape against is this one, `unresolved` family included. Read obligation 2 as a **totality** claim — every
row must be *classified* landed or not-landed — and it would compel a writer to assert a landing it cannot
observe, which the same obligation's second sentence forbids and which `0041_02`'s own reserved-fourth-outcome
pattern (a backend may carry an outcome the core did not enumerate) shows it does not intend. Obligation 2 is a
**non-omission** rule — never hide a partial success — not a promise of omniscience. Task 1.2c re-checks this
against `0041_02`'s landed text and **STOPs** if that text is instead written so as to exclude an unknown
outcome, rather than resolving the tension by deleting the `unresolved` family, which would make the report
lie.

**This closes a previously-open cross-slice conflict rather than restating it.** An earlier review pass of
this slice found `0041_02`'s universal never-partially obligation irreconcilable with §0's proof. The
`atomic` flag is the hook that reconciles them, and §0's proof is now the **justification of a declaration**
instead of an objection to an interface.

### 0.2 What the `dependencyTracking: false` declaration makes moot

Recorded explicitly, because each of these was designed for and must not be left as stale text:

| Previously designed for | Status now |
|---|---|
| W3 rows for `dependsOn`, `dependencyEvidence`, `dependencyRejected` | **removed** — the fields are not stored |
| the invocation of detection by either command, its Phase-3 write-target filter, and its Phase-4 whole-candidate-set cycle check as R1-bound decisions | **moot** — detection never runs, so none of the three is ever evaluated here |
| R1's *whole-board, in-full* read set, and the circularity argument that motivated it (detection decides which entries get written, so naming only the write targets is circular) | **moot** — with no detection there is no reverse-edge target, so the write-target read set is not circular. What is **not** moot is board-**wideness** itself: R1 still enumerates the board twice over on a creating operation, for `id` allocation and for the creation-payload match set (§R1). What the declaration removed is the *whole-item, in-full* read of **every** entry and the circularity, not the enumeration |
| W3's cross-entry ordering — "then every other affected entry ascending by numeric backlog id" | **vacuous, retained** — no operation here writes to a second entry, but the clause still costs nothing and is what keeps the dispatch order **total** if one ever does |
| "the primary write leads W3 **ahead of every detection-produced reverse-edge write**" | **reduces** to *the subject's own fields open W3* |
| §1.6's inherited-clause rows for detection's edge/evidence co-location and for `/ptp:backlog-edit`'s edge-edit settlement clauses | **moot** — no such write exists on this backend, so there is no dispatch mapping to record |
| the R2 *merge-written collections* category as **six** fields | **recomputed to three** — `changeEpics`, `attributionWarnings`, `runBaseline` (§R2). The four-bucket count was recomputed with it, and while recomputing it a second, unrelated miscount surfaced and is fixed here rather than carried: `createdAt`/`updatedAt` were listed among the *excluded* scalars, i.e. as fields this writer sets blind, when `0041_04`'s mapping gives them **board-owned carriers this backend never writes** (§2.1) |
| the orphan repair's ordering justification — "`Status` first would publish the entry into the ready set **without the edges meant to hold it back**" | **that justification is moot; the ordering survives on a weaker, still-real ground** (§3.8): a `pending` entry a runner may take before its `notes` / `changeEpics` / `attributionWarnings` landed |
| `/ptp:backlog-edit`'s edge/evidence/rejection write point | **has no Projects counterpart** (§7); the request-level outcome is **this slice's** to state, `0041_02` having delegated writer-command wiring to the slice that ships the non-tracking backend (§0.1, §7) |
| §5's *canonical ordering survives per field value* row citing **`dependencyEvidence` key order** as one of the surviving rules | **inapplicable, not surviving** — the field is not stored here, so the rule has no referent (§5) |

**What is *not* moot, and is not simplified away:** Rule W itself. Even with the dependency fields gone the
operation still dispatches an item creation, an `id` write, up to four payload writes, and a commit — with
**no transaction across any two of them**. The ordered sequence, the single commit point, the journal, and
the six-outcome / six-verdict machinery are needed exactly as before; only the **field set they range over**
is smaller.

---

## 1. Rule W — the deterministic ordered write sequence

**The unit — one operation — defined once, because everything below is quantified over it.** An
**operation** is **one write group**: one R1 snapshot, one journal, one Rule W sequence, and **at most
one** `status` write. §8's *write group* is the same unit under the name `0041_06` consumes it by; the two
words denote one thing.

**One command invocation may execute one or more operations, sequentially.** `/ptp:backlog-add` and
`/ptp:backlog-edit` each execute **exactly one** — that is what makes their persistence step a single
substitution (§7). A caller that must settle the status of **N** entries — a runner pass over a ready set,
say — executes **N sequential operations**, each with its **own** snapshot, journal, and commit write, and
each reported in its own right. What it must **not** do is assemble **one** operation carrying N commit
writes: that is precisely what §1.3's backstop refusal rejects. So the backstop constrains the **shape of
an operation**, never the number of entries an invocation may ultimately settle — a distinction `0041_06`
depends on, since a runner pass over a multi-entry ready set is otherwise indistinguishable from the
refused shape.

**Rule W *is* this backend's `write-document` primitive, and saying so keeps the primitive count at two.**
`0041_02` gives a backend exactly two primitives and forbids a third; its core `commit` operation re-loads,
applies the modification, and then performs **exactly one `write-document`**. On this backend that one
`write-document` **is one operation** — one R1 snapshot, one journal, one Rule W sequence, one commit write.
So the four stages below are not four primitives and not four `write-document` calls: they are the internal
dispatch of a single one, which is exactly what the `atomic: false` declaration buys — the primitive is still
invoked once per `commit`, it simply is no longer **durable** once. Every core operation above it (`load`,
`allocate-id`, `ready-set`, `commit`) is inherited unchanged, and this slice introduces no operation and no
primitive of its own.

An operation's store writes are dispatched in exactly four stages. The order is **fixed**, not a
heuristic, and this table is the only place it is stated.

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item; capture and retain the item's board node id | add only |
| **W2 — identity** | write the entry's `id` field | add only |
| **W3 — payload** | every **remaining** mapped field — that is, every mapped field except `status` and, **on a creation operation only**, except the `id` already written at W2 and any field the mapping carries **inside the created item's title/body**, which W1 therefore already wrote — the **subject** entry first, in the schema's canonical field order, then **every other affected entry in ascending numeric backlog id**, each in canonical field order. **On this backend the mapped set contains no dependency field** (§0.1) **and no timestamp** (§2.1), so W3 ranges over: title/body where the operation changes such a field, `notes`, `changeEpics`, `attributionWarnings`, and `runBaseline` | add + edit |
| **W4 — commit** | the **single** `status` write | whichever operation writes `status` |

**The two title/body-and-`id` exclusions are creation-scoped, and saying so is not pedantry.** On an
**edit** no W1 and no W2 run, so nothing was already written and **nothing is excluded on those grounds**: a
title/body-carried field the edit changes **is** a W3 row, dispatched through the item's title/body write
rather than a field-value write (task 1.3 gates that primitive's existence). Read the exclusion as
unconditional and an edit to such a field would have **no planned row at all** — the user's requested edit
silently dropped, which is exactly the class of silent failure this slice exists to remove.

**W3's cross-entry clause is vacuous on this backend, and it is kept anyway — deliberately.** The only
writer that ever produced a second affected entry was detection's reverse edge, and detection never runs
here (§0.1), so every operation's W3 rows belong to the subject entry or to the item W1 created. The clause
stays because it is what makes the dispatch order **total** — the property §1.1's partition argument and
§3.1's one-row-per-position journal both rest on — and because a future multi-entry operation would
otherwise have no defined order. It is **vacuous, not dead**: nothing here may be read as *permitting* a
dependency write on the strength of it.

### 1.1 Primary write first, `status` last — the answer, stated once

**The primary write is FIRST.** For `/ptp:backlog-add` that is item creation (W1). For
`/ptp:backlog-edit` it is the user's own requested field edits, which are subject-entry fields and
therefore **lead W3**. On this backend there is no detection-produced reverse-edge write for them to lead
*ahead of* (§0.1, §0.2), so the rule reduces to *the subject's own fields open W3* — stated in the general
form, since that is the form the ordering rule takes, and noted as reduced rather than left implying a
reverse-edge write this backend never issues.

**The single component that moves to the end is `status`.** One justification, which the shipped plugin
surface (`skills/`, `commands/`, `README.md`) states in exactly one place — the new skill — and nowhere
else:

> **`status` is the only field that *publishes a transition* in the backlog state machine** — it is the
> field the ready set, every guard's *from* row, writer eligibility's status checks, and the runner's take
> all key on to decide **what state an entry is in**. It is
> written last so that **an entry never advertises a state its supporting fields do not yet back.**

(Detection's Phase-3 target-status row reads `status` too, and on a `dependencyTracking: true` backend it
belongs in that list. It is left out **here** because detection never runs on this one — §0.1 — and citing a
reader that cannot exist would be the kind of stale text §0.2 exists to prevent.)

**Stated precisely, because the overbroad version is false.** `status` is **not** the only
decision-bearing field: `runBaseline` is read by the stale-`in-progress` flag, the recovery gate, and
reconciliation's diff (§R2). That is not a counterexample — it is the **reason** the order is what it is.
Those fields are **inputs** a decision procedure consults *once it knows the entry's state*, whereas
`status` is what *selects* the procedure. So every decision-bearing payload field must land **before** the
commit, and the ones whose stale read could invert a decision are R2-protected. `status`-last is what makes
the inputs already correct at the moment the state becomes observable.

**W1 → W2 → W3 is physics twice over,** not policy: nothing can be written onto an item that does not
exist, and an item carrying no `id` field is **unaddressable by every ptp command**, so identity is the
first thing written after existence. Whichever fields `0041_04`'s mapping places in the draft issue's
**title/body** are written **by the creation call itself** and therefore cannot fail separately from
W1 — so they are **not** planned as W3 rows, which is why the W3 row above is scoped to the *remaining*
mapped fields. **No field is ever planned twice**: W1's title/body fields, W2's `id`, W3's remainder, and
W4's `status` are **disjoint**, and together they cover every mapped field exactly once. **The partition is
per operation kind, not global.** On a create it is exactly as listed. On an **edit** W1 and W2 are empty, so
every mapped field the edit changes falls to W3 — **including** any the mapping carries in title/body — and
only `status` is held back for W4. Both partitions are total and disjoint; what differs is which stages are
non-empty. That disjointness
is what makes the journal's one-row-per-planned-write shape (§3.1) well defined, and it is the second half
of the totality claim — the order is total *and* the plan is a partition, so no two rows can tie on
position and no field can be written twice. A corollary the mapping must satisfy: **`status` must be an
independently writable field**, not carried in title/body, or W4 could not exist as a separate stage —
task 1.4 checks it.

### 1.2 Why `status`-last, checked against every operation that writes it

Not asserted — checked. In each row, "reverse" is the failure state if `status` were written first.

| Operation | `status`-last partial-failure state | Reverse order's state |
|---|---|---|
| runner take, `pending` → `in-progress` + `runBaseline` | `pending` with a baseline set; in the ready set; a later take **overwrites** the baseline; **no work was done**, so nothing is lost | `in-progress` with a **null** baseline — the unreconcilable hand-edit state, stranded |
| runner converge, `in-progress` → `done`, baseline cleared | still `in-progress` with baseline cleared — gated, reported, repairable via `/ptp:backlog-edit` | `done` with a **lingering** baseline: not `in-progress` so never flagged stale, and a later writer **silently destroys** it |
| cancellation from stale `in-progress` (guard 2) | still `in-progress` — guard 2 re-applies cleanly on the next attempt | `cancelled` with a non-null baseline — **terminal**, never taken by the runner, so the baseline can **never** be cleared: the permanent phantom guard 2's mandatory clear exists to prevent |
| `blocked` → `pending` reset (guard 1) | the status write is the only write; nothing precedes it | identical |
| row 8 `blocked` → `done` (guard 4) | still `blocked` with `changeEpics` intact — exactly what guard 4 already prescribes when any prefix fails to settle | `done` reached without the write shape completing |

`status`-last is better or equal in **every** row, and strictly better in three. The rule is derived,
not chosen by taste.

### 1.3 The status-commit invariant — what replaces atomicity

> **No `status` write is dispatched until every payload row of the operation has reached its intended
> value.**

**"Reached its intended value" — stated precisely, because "has landed" is too strong and would make the
invariant unsatisfiable.** A payload row reaches its intended value when its outcome is `landed`,
`landed (verified by re-read)`, **or `skipped-identical`**. A skipped row's value is *already* correct on
the board — which is exactly what the commit needs — and requiring every payload row to have *landed*
would forbid the commit on any operation that happened to leave one field unchanged (§3.2.1), which is the
common case rather than an exotic one. What the invariant forbids is committing over a payload row that is
`failed`, `not-dispatched`, or `unresolved`.

Two consequences, and together they are the substitute for "one write":

1. **A partial failure never advances an entry's status.** The guarantee is about **this operation's own
   writes**: no `status` write of this operation landed, so **this operation committed no transition**, and
   every **pre-existing** touched entry is left at the status R1 observed, with some subset of its payload
   fields updated. **Stated that way deliberately, because the stronger phrasing would over-claim.** R2 is a
   detector and not a lock (§2.2), so a concurrent hand edit inside the residual window — or a human deleting
   the item outright, which §*Risks* already contemplates — can change or remove the entry's status without
   this operation having done so. The invariant covers what the writer did; it does not, and cannot, promise
   what a human did alongside it. §3.6 point 3 reports the status accordingly.
   **The add-created item is the one exception, and it is not a counterexample:** an item created at W1 has
   **no prior status** — it has an **absent** one until W4 — so the claim about it is not "it kept its prior
   status" but the stronger and more precise **no status transition was committed**.
   **That absence is a premise about the board, not a deduction from the create call, so it is gated rather
   than assumed.** `gh project item-create` accepting only `--title`/`--body` shows the *client* sets no
   status; it does not show the *project* leaves one unset — a single-select field default, or the built-in
   "item added to project" automation, could populate `Status` at creation. If either can, W1 itself publishes
   a state, W4 stops being the commit point, and a default parsing as `pending` would put an incomplete entry
   in the **ready set** before its payload lands — a failure no later stage can undo. Task 1.4 is therefore a
   **STOP-gate** on it: creation must not populate the mapped `status`. This design claims the invariant
   **given** that gate, and says so rather than deriving the absence from the create call's flags. §3.8 already describes
   that absent status as the orphan's defining property; the report states it as such (§3.6 point 7) rather
   than calling it a prior status it never had.
2. **A committed-partial state is unreachable by construction** — nothing is dispatched after W4.

Consequence 2 is a **derivation**, and it holds only while there is **at most one** `status` write per
operation. That is true today (`/ptp:backlog-edit` targets exactly
one entry's status, and for a field-only edit writes none; the runner moves exactly one
entry's status per operation; and the one writer that used to touch other entries at all — detection —
never runs here, §0.1, and never wrote `status` even where it did), so the design **pins it** rather than
assuming a later slice will preserve it:

> **Backstop refusal.** An operation that would write `status` on **more than one** entry is
> **refused**, before W1, as an **upstream contract violation** — reported as such rather than as an
> ordinary refusal, in the same spirit as detection's Phase-3 rows 2 and 3.

Such an operation would reintroduce a multi-write commit stage that could itself partially fail,
destroying consequence 2.

### 1.4 What is honestly lost

The JSON backend guaranteed **no intermediate state existed at all**. Here an intermediate state is
**observable**: payload fields updated on an entry whose status is unchanged. The guarantee is
downgraded from **invisible** to **inert and reported**. This slice claims exactly that and no more.

### 1.5 The JSON backend is untouched

Rules W, R, and the journal are **Projects-backend rules**. `ptp-backlog`'s one-write invariant remains
**verbatim as written** and continues to bind the JSON backend. A reader of `ptp-backlog` must not come
away believing the JSON path may now write twice.

### 1.6 The inherited "in the same write" clauses — the write path's side, and whose the scoping is

A **class** of inherited clauses, not merely the two exactly-one-write requirements of the spec delta's *one-write requirements are backend-scoped* requirement and task 1.2a,
requires some write to happen **"in the same write"** as another. Rule W dispatches each as **two or
more** writes on this backend, so the mapping is recorded here — and, exactly as with those two
requirements, **the spec-side backend scoping is not this slice's to author.**

**The class is larger than a handful of phrases, and it is normative.** These clauses appear both in
`skills/ptp-backlog/SKILL.md` and, as **SHALL** text and as `#### Scenario:` outcomes, in
`openspec/specs/backlog/spec.md`. Known members, by owning contract:

| Inherited clause | Owning contract | Dispatch mapping under Rule W |
|---|---|---|
| transition row 1 — "the runner takes the epic (writes `runBaseline` in the same write)" | the eight-row transition table | `runBaseline` is **W3**, `in-progress` is the **W4** commit |
| guard 2's **mandatory** `runBaseline` clear "in the same write" as the `cancelled` transition | guard 2 | the clear is **W3**, `cancelled` is **W4** |
| *Every settling edit clears `runBaseline` in the same write* — any disposition, the ungated reset, a cancellation, **and** the out-of-enum `status` repair | the recovery machinery | the clear is **W3**, the settling `status` write is **W4** |

**Two members of the class are moot here rather than mapped, and that is recorded rather than left as a
silent omission.** Detection's evidence co-location (an accepted edge and its `dependencyEvidence` entry in
the same write, the detection contract's Phase 5) and `/ptp:backlog-edit`'s edge-edit settlement clauses
(removing an edge settling `dependencyRejected` and deleting the evidence entry; re-adding removing the id
from `dependencyRejected`) both quantify over writes this backend **never issues** — it declares
`dependencyTracking: false` (§0.1). A clause with no write to order needs **no dispatch mapping**, so none
is given, and none may be inferred. This is a **narrowing of what this slice maps, not a narrowing of the
inherited clauses themselves**, which stay verbatim and keep binding every `dependencyTracking: true`
backend; the spec-side consequence of a non-tracking backend is `0041_02`'s to state (task 1.2c), by the
same ownership argument as the rest of this section.

**The mapping, stated once.** Every such clause resolves to **one operation** (§1, the unit): the
co-located writes are all planned in the same journal, all dispatched in Rule W order, and any that must
accompany a `status` transition are **W3 payload writes that must have landed before the W4 commit is
dispatched**. The clause is therefore **never** satisfied by deferring a write to a later invocation —
which is the failure each clause exists to prevent, and which the status-commit invariant forecloses
outright. §1.2 already checks that this is the safe order in each `status`-bearing case — row 1 for the
take, row 2 for the settling edit that clears the baseline on converge, row 3 for the guard-2
cancellation clear.

**Whose the scoping is — the same answer as the *one-write requirements are backend-scoped* requirement gives, for the same reason.** `0041_02` owns *the per-backend
statement of the write-atomicity contract* (§8), so the delta that turns these unconditional inherited
requirements into JSON-scoped ones with a Projects counterpart is **its** to author. Authoring it here
would rewrite inherited text, which the additive-only constraint forbids — the identical argument
that requirement and task 1.2a already make about the two exactly-one-write requirements, and it must not
be applied inconsistently just because this class is larger. **This slice records only the write path's
side: the dispatch mapping above.** It does **not** make an unconditional inherited requirement
conditional, and it does **not** rewrite, reword, or hedge any inherited clause. Task 1.2b is the
STOP-gated precondition that checks the scoping landed; if it did not, the merged specification is
contradictory and this slice is not implemented against it.

**The inherited stale-`in-progress` requirements need no scoping at all, and that is worth separating
out.** Both merely cite "a live backlog run sets `in-progress` and `runBaseline` in a single write" as
*rationale*. Their **conclusion survives unchanged** because `status` is last: the only intermediate
state a partial take can expose is `pending` with a non-null `runBaseline` — **not** the stale shape
(`in-progress` with a non-null baseline), and not a problem under any of the nine validator codes — so
the stale flag's definition and its deliberately conditional wording are untouched. Wiring the runner is
`0041_06`'s (§8).

---

## 2. Rule R — never a blind write, per field instead of per document

`ptp-backlog` requires that "every writer re-reads the file immediately before modifying it." There is
no file. The substitute is **two** re-reads, and deliberately no third.

### R1 — the pre-dispatch snapshot

Immediately before W1/W3 — after every **static** refusal check, before any write — re-read through
`0041_04`'s read path. *Static* means decidable without reading the board: the argument grammar, the
`model:` parse, an empty request, an unrecognizable mutation. Every **board-state-derived** check is the
opposite case: it is **evaluated on R1**, so it necessarily comes *after* it, and it may still refuse —
writer eligibility, the transition-table check, and the recovery gate all refuse on what R1 shows. There
is therefore no ordering conflict between "after every refusal check" and "every decision binds to R1":
static refusals precede R1, state-dependent ones are computed from it.

R1 re-reads:

- **every *pre-existing* item the operation will write to**, in full — an add's own subject item does not
  exist yet and cannot be read; it is represented by its **composed intended values** until W1 creates it;
  and
- when the operation **allocates an id**, every item's `id`, because allocation is
  `max(numeric part) + 1` over the board and is a **pure function of current contents**; and
- when the operation **creates an item**, the **pre-existing match set** for its intended creation payload —
  which board items, if any, *already* match the payload W1 will be dispatched with. This third read exists
  solely to make §4.1's recovery sound: without it, a scan that finds one matching item cannot tell **a new
  item appeared** from **an item already looked like that**, and the operation would write its freshly
  allocated `id` onto a card it did not create. It is a census taken during the snapshot, not a fourth
  re-read. **It is board-wide, and it needs more than ids:** the match predicate is the composed title and
  body (§4.1), so this census reads each item's **payload carriers**, not merely its `id`. Whether it costs an
  extra round trip therefore depends on what `0041_04`'s enumeration returns per item — free when that
  enumeration already yields title and body, one extra pass when it yields only `id`. Which it is belongs to
  `0041_04`'s read path and is **not** decided here; what is fixed here is that the census must be **complete**
  over the project, because §4.1's `failed` row asserts *nothing was created* and cannot rest on a partial
  census — the same completeness the recovery scan itself owes, for the same reason.

**Every decision of the operation binds to this snapshot and to no earlier one**: writer eligibility,
the transition table check, the recovery gate, reconciliation's diff, the availability table, and id
allocation. **Detection's Phase-3 write-target filter and Phase-4's whole-candidate-set cycle check are
absent from that list on purpose:** detection never runs on this backend (§0.1), so neither is ever
evaluated here, and listing an R1-bound decision that cannot occur would be exactly the stale text §0.2
exists to remove.

**The first bullet is a floor rather than a ceiling, but on this backend nothing raises it.** The one reader
that used to raise it was detection — *which* entries get written was decided **by** detection, which had to
run against R1 itself, and Phase-4's cycle check was a whole-candidate-set decision that could not be
evaluated against a partial board. With `dependencyTracking: false` both arguments **fall away** (§0.2): the
write-target set is known from the request alone — the subject entry, plus the item an add creates — so it is
not circular, and there is no whole-candidate-set decision to make. **What fell away is the *in-full* read of
every item and the circularity — not board-wideness**, and conflating the two would misdescribe R1: on a
creating operation R1 enumerates the board **twice over**, for `id` allocation (which needs every item's `id`)
and for the creation-payload match set (which needs every item's payload carriers, §R1 third bullet). Neither
needs every item **in full**, and that — not a smaller number of board-wide reads — is the reduction. On an
**edit**, which creates nothing and allocates no id, R1 reads only the target item and is not board-wide at
all. Should a future
whole-board decision arrive, the rule to apply is the general one: it is evaluated **on** R1, so R1 must
cover what it reads, and reaching for an **earlier** read instead stays forbidden outright by "binds to this
snapshot and to no earlier one".

**If R1 itself cannot be completed, the operation refuses before dispatching anything.** R1 is a read, so —
exactly as for R2's verification read (§R2) and §4.1's scan — it **may be retried within a bounded budget**,
ambiguous or not, because a read is idempotent and cannot half-apply. On exhausting that budget the operation
**halts before any write**: nothing is dispatched, every row it was able to plan is `not-dispatched`, the
verdict is **`refused`** (§3.5), and the report names **which read could not be completed** rather than a
difference or a decision it never made. Where the failure prevented the journal from being planned at all —
an edit whose target item could not be read has no plannable rows — the report says so and the journal is
empty; the verdict is `refused` either way, since nothing was dispatched. This is a **general** rule, and
§4.1's "a match set that cannot be established is an R1 failure" is that rule applied to one particular R1
read rather than a separate provision. Fail-closed for the same reason as R2: every decision below binds to
this snapshot, so acting on a snapshot known to be incomplete is the blind write Rule R exists to prevent.

### R2 — the pre-write field check

Required for exactly **two categories** and no others, and **only on items R1 could read** — that is, on
**pre-existing** items. Immediately before dispatching such a write,
re-read **that one field of that one item** and require it to equal R1's value.

**An item this operation created at W1 is outside R2 entirely, and that is a consequence of §2.1's `id`
argument rather than a new exemption.** R1 could not read it — it did not exist — so there is no R1 value to
compare against, and any rule invented to fill the gap would be worse than the exclusion: comparing the
live field to its *intended* value would halt every add at its first protected write, and comparing it to a
"just created" baseline would require this slice to know which fields `0041_04`'s mapping already populated
via the creation call, which is precisely the mapping it must not restate. **The load-bearing reason is the
absence of an R1 value, and it is the only one stated as decisive** — the same reason recorded for `id`. What
is *not* claimed, because it would be false, is that **no other actor knows the item exists**: W1 puts a
visible card on the board, so a human *can* see it and *can* edit it. The weaker and true statement is that no
other actor has had reason to touch an item this operation created moments ago, and any that does falls under
§2.2's attestation like every other concurrent-edit hazard. This covers the created item's protected W3 fields
**and** its W4 `status`, which is
`absent` until the commit (§1.3) rather than a transition from anything. **Residual, identical in kind to
`id`'s:** a human who happens to edit the brand-new card between W1 and its later writes is not detected —
the same attestation-bounded exposure §2.2 already accepts, not a new one. **No third check is added to close
it** (§2.1): a W4 check against an `absent` status would be a check with no R1 value to compare against, which
is the very gap that makes the exclusion necessary.

**And this exclusion is NOT a second exemption from *never a blind write*, which `0041_02` says is owed in
full — it is that obligation discharged vacuously, which is worth stating rather than leaving to be
inferred.** The obligation is a **lost-update** rule: do not overwrite a value that changed after you read it.
On an item **this operation created moments ago** there is no prior value any actor could have written — every
mapped field starts empty — so there is **no update to lose**, and a write onto it cannot be the thing the rule
forbids. The obligation is therefore satisfied on the create path *because the hazard is absent*, not waived
because the mechanism is inconvenient; the check is skipped only where it would have nothing to compare, and
`0041_02`'s exemption still covers `write-document`'s atomicity and nothing else. Read the other way — as a
quiet second exemption — it would be exactly the invisible release of a core obligation that `0041_02`'s
own reasoning about filing *never a blind write* in the core exists to prevent.

| Category | Fields | Why checked |
|---|---|---|
| **merge-written collections** | `changeEpics`, `attributionWarnings`, `runBaseline` | each lives in **one serialized field value**, so appending to one is a **field-scoped read-modify-write**; a blind overwrite would silently drop a concurrent hand edit — the exact lost update the JSON whole-file rule prevented |
| **the commit field** | `status` | it is the commit point and the only field whose stale read can produce a **wrong transition** |

**The first category is three fields, not six, and the reason is a capability declaration rather than a
judgement call.** `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are merge-written on a
`dependencyTracking: true` backend and would belong here. On **this** backend they are **not stored, not
mapped, and never written** (§0.1), so no write of theirs can ever be planned and there is nothing for a
pre-write check to guard. They are recorded in §2.1 as **unmapped**, which is a different bucket from
*excluded from the check*: an excluded field is one this writer may write blind, whereas these are fields it
may not write at all.

**`runBaseline` sits in the first row for a second and decisive reason — recorded so the check is not
removed later.** Nothing *appends* to `runBaseline`: the runner sets the whole snapshot on its take and
every settling edit clears it. The lost-update argument alone would therefore not put it in that row. It
is checked because the **stale-`in-progress` flag, the recovery gate, and reconciliation's diff all read
it**, so a stale read can invert a **disposition** exactly the way a stale `status` can invert a
**transition** — a `status`-class reason, not a merge-class one.

**On any difference:** the write is **not dispatched**; the operation halts at that row; the report
names the field, R1's value, and the value found. Verdict `refused` when nothing had been dispatched,
otherwise `uncommitted-partial`.

**If the check's own re-read fails, the row still has exactly one outcome.** A transport failure on the
verification read is reachable — R2 adds one read per protected row, and §4 says transport failure stops
being rare — and it is neither a *difference* nor a dispatched write, so neither `failed` (which requires
a write to have been sent) nor the difference branch above classifies it. Two rules close it:

1. **The re-read may be retried, because it is a read.** Unlike a write, a read is idempotent and cannot
   half-apply, so the ambiguity rule of §4 does not bind it: bounded retries with backoff are permitted
   on **any** read failure, ambiguous or not.
2. **On exhausting those retries the operation halts before the target write**, that row is
   `not-dispatched` — the check never let the write be sent — and the report names the field and the
   fact that its **verification read** could not be completed, rather than reporting a difference it did
   not observe. The verdict is `refused` when nothing had been dispatched, otherwise
   `uncommitted-partial`, exactly as for a difference.

**Fail-closed is the only safe direction here:** proceeding with an unverified write to an R2-protected
field is precisely the blind write Rule R exists to prevent.

### 2.1 Why there is no third check — recorded so nobody adds one

The **outright-set scalars** — `title`, `description`, `notes` — are **set,
not merged**, by a writer the user has already authorized to set them. A concurrent edit to one can at
worst be overwritten by a write the user asked for; it **cannot invert a decision**, because no
decision procedure reads those fields. Adding a check there would cost a round trip per field and buy
nothing.

**`createdAt` and `updatedAt` are not in that list, because this backend does not write them at all.**
`0041_04`'s mapping carries both from the **board item's own stamps**, which GitHub maintains: there is no
writable carrier for either, and a block key of either name is an unrecognized key its read path retains
and ignores. So they are neither W3 rows nor checked nor unchecked-but-written — they are **never written
here**, and putting them among the excluded scalars would have claimed a write this backend cannot perform.
One consequence is worth recording rather than leaving implicit: the core `commit` obligation to bump
`updatedAt` **only on entries the operation actually changed** is discharged **by the board**, which stamps
exactly the item a write touched — so the obligation holds with no write of ours, and this slice adds none.
Task 1.4 gates the premise with the rest of the mapping.

**`id` is unchecked too, and for a different reason.** `id` is written only at **W2**, onto an item this
same operation created at **W1** — an item **R1 could not read**, so there is no prior value a
check could disagree with. That, and not any claim that no other actor can see the brand-new card, is the
reason: W1 makes the card visible, and a human editing it in the gap before W2 is an
attestation-bounded residual (§2.2, §R2), not something the exclusion pretends away.
**That reasoning is load-bearing, so the one path that could break it is closed
explicitly:** when W1's node id is *recovered* rather than returned — §4.1's ambiguous-create scan — the
recovery must prove the matched item is **new** relative to R1's pre-existing match set, or the premise
"this operation created it" would be assumed rather than established, and W2 could land on a card the
operation never created.

**With that, all thirteen recognized entry fields are accounted for, in four buckets rather than three.**
The recomputation matters: on a `dependencyTracking: true` backend the count is six checked collections
plus `status` against five scalars plus `id`, and reproducing that here would claim a check on three fields
this backend cannot write.

| Bucket | Fields | Count |
|---|---|---|
| **checked** — merge-written collections | `changeEpics`, `attributionWarnings`, `runBaseline` | 3 |
| **checked** — the commit field | `status` | 1 |
| **written, excluded from the check, with the reason recorded** | `title`, `description`, `notes` (outright-set), `id` (no R1 value) | 4 |
| **never written on this backend**, so no check can apply — two reasons, neither an exclusion | `dependsOn`, `dependencyEvidence`, `dependencyRejected` (unmapped by the `dependencyTracking: false` declaration) and `createdAt`, `updatedAt` (board-owned stamps with no writable carrier) | 5 |

3 + 1 + 4 + 5 = **13**. The two checked categories are therefore **exhaustive over what this backend
writes** rather than merely a list, and a later reviewer can find no uncategorized field to hang a third
check on — nor read the fourth bucket as an *exclusion*, which would license writing those fields blind
rather than not writing them at all. **The fourth bucket's two reasons are kept distinct even though its
consequence is one:** a dependency field has no carrier *because the backend declared it away*, while a
timestamp has none *because the board owns the carrier* — so a future tracking-capable variant of this
backend would move the first three and never the last two.

### 2.2 R2 is not a lock, and this design does not pretend otherwise

A **one-round-trip TOCTOU window** remains between the check and the write. `ptp-backlog`'s no-locking
stance is inherited unchanged, and its attestation rule extends by exactly one clause:

> **Invoking a backlog writer is the user's attestation that no human is concurrently editing the
> board**, and R2 is a best-effort detector layered on that attestation — never a substitute for it.

---

## 3. The partial-failure contract — the write journal

### 3.1 Shape

Before dispatching **anything**, the operation builds an in-memory **write journal**: one row per
planned write, in Rule W order.

| column | meaning |
|---|---|
| `#` | dispatch position |
| `entry` | backlog id — or the item's **board node id** when no `id` has been written yet |
| `field` | the mapped field, or `«item create»` for W1 |
| `intended` | the intended value, elided past a stated length |
| `outcome` | exactly one of the six below |

### 3.2 The six outcomes — exhaustive and mutually exclusive

| outcome | meaning |
|---|---|
| `landed` | dispatched and acknowledged |
| `landed (verified by re-read)` | the response was **ambiguous** and a re-read (or, for W1, the §4.1 scan) found the intended value present |
| `skipped-identical` | the intended value already equalled the confirmed current value, so **nothing was dispatched** (see §3.2.1 for how "current" is established) |
| `failed` | dispatched and rejected, or ambiguous with a re-read showing the value **absent** |
| `not-dispatched` | never sent: the row at which the operation **halted** on an R2 pre-write-check difference **or on an R2 verification read that could not be completed** (§2), plus **every** row after the first `failed` **or `unresolved`** row, or after that halt |
| `unresolved` | dispatched, the response was **ambiguous**, and verification could **not** settle whether it landed — either the W1 row after an indeterminate §4.1 scan, or **a field row whose post-dispatch verification read could not be completed within its retry budget** (§4). A field write is resolvable by re-reading its one field *so long as that read succeeds*; when it does not, this outcome is what keeps the six exhaustive instead of nearly so |

**Exhaustive means exhaustive, including the two awkward rows.** An R2 difference — or an R2 verification
read that could not be completed — halts *before*
dispatching, so that row is `not-dispatched` and **never** `failed` — `failed` requires a write to have
been sent. An indeterminate ambiguous create — or an ambiguous **field** write whose verification read
could not be completed — was sent but cannot be judged, so it is `unresolved` and
**never** `failed`, which would assert it did not land. Every planned row therefore carries exactly one of
the six, and `unresolved` is what keeps that claim true rather than nearly true. Note the asymmetry the two
`unresolved` cases keep: the **verdict** `unresolved-create` remains W1-only, because only a create can
leave *an item's existence* in doubt; an unresolved field row leaves a **known** entry's **one field** in
doubt, which the ordinary `uncommitted-partial` report can name exactly.

#### 3.2.1 `skipped-identical` and the R2 check are decided together

For an **R2-protected** row (the three merge-written collections and `status`, §2) the check runs before the
**decision**, not merely before a dispatch — otherwise a row could be marked `skipped-identical` off the R1
snapshot alone, a concurrent hand edit after R1 would go undetected on exactly the fields R2 exists to
protect, and the operation would still proceed to commit. So for each such row, re-read that one field and
then:

| re-read vs R1 | re-read vs intended | outcome |
|---|---|---|
| **differs** | — | **halt** — the write is not dispatched, that row is `not-dispatched` (§R2) |
| equals R1 | **equals** intended | `skipped-identical` |
| equals R1 | differs from intended | **dispatch** the write |

For a row that is **not** R2-protected (the outright-set scalars) there is no re-read, so "current value"
means **R1's** value, and `skipped-identical` is decided from the snapshot. Naming which source applies to
which row is the point: "current" is otherwise ambiguous exactly where it matters.

**A row targeting the item this operation created at W1 has no "current value" at all, so it is always
dispatched.** R1 could not read that item and R2 does not apply to it (§R2), so neither source above exists
for its W2 `id` row or for any of its W3 rows — and inventing one would be the same mistake §R2 already
refuses. Such a row is therefore **never** `skipped-identical`: it is dispatched unconditionally, and its
outcome is one of the remaining five. That closes the last gap in the claim that every planned row carries
exactly one of the six, and it costs nothing — the only value it could redundantly write is a clear of an
already-empty field on a brand-new item.

**`skipped-identical` is reported as itself and never as `landed`**, so the report never claims a write
that did not happen. It is **not** the same thing as `ptp-backlog`'s no-op *operation* refusal (a
`status` write that changes nothing, refused rather than reported as success) — that rule is inherited
unchanged and applies to the operation, whereas this outcome is a per-field dispatch optimization.

### 3.3 Fail-stop, never fail-forward

On the **first** row that is `failed` **or `unresolved`** the operation **halts**, marks every remaining
row `not-dispatched`, and reports the journal in full. It **never** continues in the hope that the rest
will succeed. `unresolved` halts for a stronger reason than `failed` does: continuing past a row whose
outcome is **unknown** would build later writes on an unverified premise.

### 3.4 No compensating writes, ever

Three reasons, any one sufficient:

1. The last write **just failed**; issuing a destructive write into that same failing channel is not a
   recovery strategy.
2. A `failed` row may reflect a lost **response**, not a lost write, so a "rollback" can delete work
   that in fact succeeded — or, on a mis-resolved item, someone else's card.
3. `ptp-backlog` v1 ships **no delete operation** for backlog entries at all. A compensating delete
   would smuggle one in through the **error path**, where it is least reviewable.

### 3.5 The six terminal verdicts

| verdict | condition |
|---|---|
| `complete` | **every planned row** is `landed` / `landed (verified by re-read)` / `skipped-identical` — the W4 row included **when the operation plans one** |
| `refused` | **nothing was dispatched** — an inherited refusal, the backstop refusal, an **R1 that could not be completed** (§2 R1, of which §4.1's unestablishable match set is one instance), or an R2 halt at the first planned row |
| `uncommitted-partial` | dispatch began, **at least one planned row did not succeed**, and **no orphan remains** — W1 did not land, the operation planned no W1, **or the item W1 created has since been removed from the board** (a later write failing `not-found`, § *Risks*). Because W4 is last and the operation is fail-stop, **no `status` write can have *landed***, so every touched entry keeps its **prior** status. The landed set may be a proper subset **or empty** — the very first dispatched write failing is this verdict, not `refused` |
| `uncommitted-partial (orphan item)` | the same failure condition **and** W1 landed **and the item is still there**, so an item exists on the board that is not yet a complete entry (its status is **absent**, not prior — §1.3) |
| `unresolved-create` | W1's response was **ambiguous** and the board scan could not settle whether an item was created (§4.1). Reachable **only** at W1, so only for `/ptp:backlog-add` |
| `unresolved-commit` | the **W4** row is `unresolved` — the commit write's response was ambiguous and its verification read could not be completed (§4) — so the transition **may or may not** have committed. Reachable **only** at W4, and only for an operation that plans one |

**The six are exhaustive and mutually exclusive.** The two `unresolved-*` verdicts are the ones that are not
a function of the journal's success/failure shape alone — each records that **one specific row's own outcome
is unknown**, `unresolved-create` at W1 and `unresolved-commit` at W4 — so they are **separated out first**,
and they cannot collide because fail-stop (§3.3) halts at the *first* `unresolved` row: an operation that
reaches W4 at all had no unresolved W1. **Each exists because every alternative is a lie** — the same
argument, applied to the two rows where it bites. For W4: reporting `uncommitted-partial` would assert no
transition committed, and reporting `complete` would assert one did, while the truth is that nobody knows.
The remaining four then partition on **three** questions asked in this order: **did every planned row
succeed; was anything dispatched; does an item this operation created still exist on the board?**
Every-row-succeeded is `complete`; otherwise
nothing-dispatched is `refused`; otherwise **an orphan remaining is `uncommitted-partial (orphan item)` and
only its absence is the bare `uncommitted-partial`**. The order is what makes the two
`uncommitted-partial` forms **disjoint rather than nested**: the orphan form is selected first, so a
condition can never satisfy both, and the bare form's row carries the no-orphan-remains clause explicitly
rather than leaving it to the word "variant". **"Landed" is not sufficient for the orphan form, and the third
question is asked about the item rather than about the row for that reason:** a human may delete the item
mid-sequence (§ *Risks*), in which case W1 landed yet there is no orphan to name or repair, so that case takes
the bare form and the report says the item **disappeared** (§3.6 point 3) instead of naming an orphan that is
gone. Three
consequences worth stating because each is a trap:

- **An operation that plans no `status` write reaches `complete` with no W4 row.** A field-only
  `/ptp:backlog-edit` — on this backend, one that writes `notes` and nothing else, an
  edge-only edit having no counterpart here (§0.1) — plans no `status` write, so W4 is
  empty for it — Rule W's table already scopes W4 to *whichever operation writes `status`*. Such an
  operation succeeding is `complete`; the status-commit invariant is **vacuous** there, not violated, and
  it must **never** be reported `uncommitted-partial` merely because no `status` write was dispatched.
  `/ptp:backlog-add` by contrast always plans a W4 (`pending`).
- **A first-write failure is `uncommitted-partial` with an empty landed set, never `refused`** — a refusal
  asserts the store was never touched, and a dispatched-then-failed write cannot promise that.
- **"No `status` write can have landed" is the correct claim; "none can have been dispatched" would be
  false.** W4 *can* be the failing row — a rejected commit write, or an ambiguous one whose re-read shows
  the value absent — and on a status-only operation (guard 1's `blocked` → `pending`, §1.2 row 4) W4 is the
  *only* row and therefore the first one dispatched. Being last stops anything from being dispatched
  **after** the commit; it does not stop the commit itself from being attempted and failing. The
  guarantee is unaffected, because a failed write took no effect: the entry keeps its prior status either
  way. The journal reports that row `failed` rather than pretending it was never sent.
- **And the claim stays true only because `unresolved-commit` was separated out.** A W4 row whose outcome is
  **unknown** is the one case in which a `status` write may in fact have landed, so it is **not**
  `uncommitted-partial`: it has its own verdict, which asserts nothing about the entry's status. Without
  that separation `uncommitted-partial`'s guarantee — and §3.6 point 3's "no status transition was
  committed" — would be false in exactly one reachable case, which is precisely the kind of
  confidently-wrong contract this design exists to avoid.
- **An unresolvable ambiguous create is `unresolved-create`, never `failed` and never `(orphan item)`** —
  the first would assert nothing was created, the second would name a node id the operation does not have.
  §4.1 states the scan that tries to avoid this verdict and the report obligation when it cannot.

**`committed-partial` is absent because §1.3 makes it unreachable.** Its absence is a derivation from
the single-status-write backstop, not an omission.

### 3.6 The report — what a partial failure must say

Additional to the inherited report obligation, never replacing it. A non-`complete` verdict SHALL
report:

1. the **verdict**, by name;
2. the **journal in full** — every row with its outcome, so *which items and which fields landed and
   which did not* is answered exactly, never summarized as "partially applied";
3. the **status of every touched entry**, phrased as what this operation knows: for a **pre-existing**
   entry, the status **R1 observed**, with the statement that **this operation committed no transition** —
   not a claim that no one else changed it, since R2 is a detector and not a lock (§2.2); for an item
   created by this operation, that its `status` is **absent** rather than prior (point 7), since it never
   had one; and for an entry whose write failed **not-found**, that the **item disappeared from the board**
   rather than any status at all (§*Risks*). The invariant reported here is always *this operation
   committed no transition*, never the stronger *the entry is certainly still where R1 saw it*;
4. for an R2 halt: the field, R1's value, and the value found;
5. the **number of calls dispatched** (§4);
6. the **repair path**, honouring the re-run asymmetry of §3.7;
7a. for `unresolved-create`: the **creation payload**, the explicit statement that an item matching it
    **may or may not** exist on the board, and the direction to **inspect the board**. Any such item is the
    **no-`id` item of §6**, because fail-stop halted before W2 so nothing wrote its `id`, so
    `/ptp:backlog-edit` SHALL NOT be offered against it — it has no backlog id to target and its id-space
    defect refuses every backlog write, which is also why leaving it in place is not an option. The repair
    follows §4.1's split on the **observed candidates** and whether the enumeration **completed**: with
    **exactly one** new candidate from a **complete** enumeration, **remove** it or **set its `id` field by
    hand** to the intended backlog id, after which §3.7's W2-landed orphan repair applies; **otherwise** — two
    or more observed, or an enumeration that did not complete — **every observed** candidate is named by board
    node id and title, the incompleteness is stated so the user knows more may exist, and the direction is to
    enumerate by hand and reconcile so **at most one** receives the intended id and **every
    remaining id-less candidate is removed or repaired** — never to set the intended id on "the item", which
    would either mislabel a human's card or create duplicate ids. Plus the explicit instruction **not** to
    re-run the add (§4.1);
7b. for `unresolved-commit`: the entry, the **intended** status, and the explicit statement that the
    transition **may or may not** have committed — point 3 is **suspended** for that entry, since its status
    is genuinely unknown and asserting the prior one would be a fabrication. The report directs the user to
    **inspect the entry's status on the board** and then, if it did not move, to re-issue the settling edit
    via `/ptp:backlog-edit`. Every payload row of the operation had already reached its intended value
    (§1.3), so the entry is **not** partially written — only its transition is in doubt;
7. for `uncommitted-partial (orphan item)`: the orphan's **backlog id** if W2 landed, otherwise its
   **board node id** — which locates the card for a **human** and is not an address any ptp command
   accepts — plus the consequence and the matching repair of §3.7:
   - **W2 landed** → its `status` is absent, a `malformed-entry` on `status`, so the **ready set is withheld
     for the whole backlog** until repaired; repair in **Rule W's order** — restore the not-landed payload
     fields via `/ptp:backlog-edit` first, **then** set the item's `Status` on the board to the
     intended `pending`. The report states the **order**, since `Status` first would publish an entry the
     payload does not yet back (§3.8).
   - **W2 `failed`** → the item has no `id`, a `malformed-entry` on **`id`**, so beyond withholding the
     ready set it makes the **id space untrustworthy and every backlog write refused**; repair is §6's manual
     one — set the item's `id`, or remove the item — and the report SHALL NOT offer `/ptp:backlog-edit`, which
     could neither target nor write it.
   - **W2 `unresolved`** → whether the item carries an `id` is **unknown**; the report states that, names the
     board node id **and** the intended backlog id, and directs the user to **inspect the item** and then apply
     whichever of the two repairs above matches what they find. It SHALL NOT assert either state, and SHALL
     NOT present either command as unconditionally correct.

### 3.7 Re-run safety is asymmetric, and the report must say which case applies

| operation | re-run after `uncommitted-partial`? | why |
|---|---|---|
| `/ptp:backlog-edit` | **converges** | the landed values become `skipped-identical` on the next pass, so the second run completes the same intent |
| `/ptp:backlog-add` | **does NOT converge** | it allocates a **fresh id** and creates a **second item** |

So an add's partial-failure report **never** directs a re-run of the add. Which repair it *does* direct
depends on **whether W2 landed**, and the two cases are genuinely different — conflating them would name a
repair the user cannot perform:

| orphan | its defect | repair the report directs |
|---|---|---|
| W2 **landed**, a later payload write did not | the entry has an `id`; its `status` is **absent** — a `malformed-entry` on `status`. Structural, so the ready set is withheld, but **not** one of the two problems that make the id space untrustworthy, so a writer may still proceed | **in Rule W's order** (§3.8): first restore every not-landed payload field via `/ptp:backlog-edit` against that backlog id, **then** set the item's `Status` on the board to the intended `pending`. `/ptp:backlog-edit` is **not** offered for the absent `status` itself, which its status-legality step does not accept, and the order is part of the instruction — `Status` first would publish into the ready set an entry whose payload is not yet there (§3.8; on this backend the ground is the incomplete payload, the edges the earlier design cited not existing) |
| W2 **`failed`** | the item has **no `id`** — a `malformed-entry` on **`id`**, an **id-space** defect | **the manual board repair of §6**: set the item's `id` field, or remove the item from the board. **`/ptp:backlog-edit` is NOT offered** — it resolves its target by backlog id, which this item has none of, and writer eligibility refuses **every** backlog write while an id-space defect stands, so naming it would send the user to a command that can neither address nor write the orphan |
| W2 **`unresolved`** | **unknown** whether the item carries an `id` — the write was sent and its verification read could not be completed (§4) | **inspect first, then branch.** The report names the board node id and the intended backlog id, states that the `id` **may or may not** have been written, and directs the user to look at the item: if it carries the `id`, the first row's repair applies; if it does not, the second row's does. It **asserts neither**, and offers **no** command as unconditionally correct |

**The last two rows are the ones that had to be stated, and they had to be stated separately.** The board node
id §3.6 point 7 reports is enough for a **human** to find the card, and nothing more — it is not an address any
ptp command accepts. The design already says exactly this about a hand-added card with no `id` (§6); an add
whose W2 **failed** produces **the same object**, so it gets the same repair. An **`unresolved`** W2 is a
different thing entirely: `unresolved` means *nobody knows*, so claiming the item has no `id` would be the
same over-claim as calling it `failed` in the first place — and would send the user to a manual repair that is
wrong if the write in fact landed. One inspection settles it, and the report asks for that instead of guessing.

### 3.8 The orphan item is not softened

An absent `status` reads as a `malformed-entry`, which is structural, which withholds the ready set for
the whole backlog. That is loud and fail-safe, and it stays: `ptp-backlog` forbids defaulting an absent
required field outright — "inventing a `status` would silently place an entry in the ready set, which
is exactly the failure a tolerant reader must not commit." **No compensating delete** either (§3.4).
The mitigations are W2 (the orphan is addressable by backlog id once it landed), the named orphan in the
report, and a repair — **but the repair is setting the item's `Status` on the board, not
`/ptp:backlog-edit`,** and the difference is not cosmetic.

**Why the inherited command repair does not reach this, stated rather than assumed.** `ptp-backlog`'s
*Repairing an out-of-enum `status`* rule, and `/ptp:backlog-edit`'s status-legality step that honours it, are
both scoped to an entry **whose stored `status` is out of enum**. An **absent** `status` is a *different*
`malformed-entry` condition, so that step's ordinary rule applies to it — a row absent from the table is
**refused**. Claiming the inherited repair covers the absent case would therefore promise a path the shipped
contract does not offer; and making it true would mean editing `commands/backlog-edit.md`'s status-legality
step or the inherited repair rule itself — a **second** changed step and a rewrite of inherited text, which
this slice's additive-only constraint and its exactly-one-changed-step guarantee both forbid.

**On this backend the repair is simpler than a command anyway, which is why nothing needs extending.** The
store is a board: a human sets the item's `Status` cell directly, to the `pending` the interrupted add
intended. The entry is then complete, the `malformed-entry` clears, the ready set is restored, and every ptp
command — `/ptp:backlog-edit` included — works on it normally. So the orphan is **repairable without any
inherited change**, which is the outcome writer eligibility's anti-lockout principle demands, reached by the
board rather than by widening a command contract this slice does not own.

**The repair is ordered, and the order is Rule W's — but the reason is now weaker than the one first
written, and that is stated rather than quietly kept.** The original ground was that a W3 failure could
leave **detected `dependsOn` edges and their `dependencyEvidence`** missing, so a `Status`-first repair would
put an entry in the **ready set with the very edges meant to hold it back absent**. That ground is **moot**
here: with `dependencyTracking: false` there are no edges, and nothing in the ready-set computation can be
left unsatisfied by a missing payload field (§0.2).

**The ordering survives on the remaining ground, which is weaker but real.** `status` is still the field that
publishes the entry's state, and the payload a W3 failure can leave missing is still decision-bearing to a
consumer: setting `Status` to `pending` first publishes an entry a runner may **take** before its `notes`,
`changeEpics`, and `attributionWarnings` are there — a run started against an entry whose own record of prior
attempts and attribution is absent. That is a milder failure than a wrongly-ready entry, and the repair is
still ordered because there is **no cost** to ordering it correctly and a real cost to the alternative. The
repair therefore mirrors the sequence it is completing:

1. **restore every payload value the journal shows as not-landed**, via
   `/ptp:backlog-edit` against the orphan's backlog id, which is available because an absent `status` is a
   writer-eligible defect and a field edit never reaches the status-legality step; then
2. **set `Status` last**, by hand, once that payload is in place.

The report states that order, not merely the two steps, because a repair performed in the other order
reintroduces by hand precisely the state the write path refuses to create. Extending the inherited repair to
absent `status` may still be worth doing; it would be a **separate, deliberately non-additive change**, and it
is out of scope here. This creates **no new transition** and touches none of the four guards.

---

## 4. Rate limits, timeouts, and the ambiguity rule

One operation is now **O(entries × fields)** calls instead of one write, so transport failure stops
being rare.

- **Retry only what is unambiguously pre-application** — a secondary-rate-limit or 429 response that
  performed no mutation, a connection refused, a DNS failure — **bounded** attempts with backoff. The
  mechanics belong to `0041_03`; what this slice fixes is **which classes are retryable**.
- **Never retry an ambiguous outcome** — a timeout, a 5xx, a connection closed mid-request. Resolve it
  by **re-reading the single field** and comparing to the intended value: present →
  `landed (verified by re-read)`; absent → `failed`, and the operation halts.
  **Ambiguity is resolved by re-read, never by retry.** For a **field** write this is **exact so long as
  the field can be read**, because every field write sets one field of one item — the constraint that makes
  the backend awkward is what makes verification precise.
- **When the verification read itself cannot be completed, the row is `unresolved` — the honest floor.**
  The read may be **retried freely within a bounded budget**, since a read is idempotent and cannot
  half-apply (the never-retry rule binds writes, not reads — same rule as R2's read, §2). If that budget is
  exhausted the write's fate is genuinely unknown: it is **not** `landed` and **not** `failed`, either of
  which would assert more than is known. That row is `unresolved` (§3.2) and the operation halts. Two
  consequences worth stating:
  - **For a W3 payload row the verdict is `uncommitted-partial`** (or its `(orphan item)` form) — an
    `unresolved` row is not a success, so "did every planned row succeed" answers *no* — and the operation
    halts, so no commit follows and the entry keeps its prior status. `unresolved-create` stays **W1-only**:
    it reports that *an item* may or may not exist, a claim only a create can produce.
  - **An unresolved *W4* gets its own verdict, `unresolved-commit` (§3.5).** It cannot be
    `uncommitted-partial`, whose guarantee is that no `status` write **landed** — here one may have. Nothing
    is dispatched after W4, so the entry either committed cleanly or did not move at all: a
    committed-**partial** state is still unreachable, and every payload row had already reached its intended
    value. Only the **transition** is in doubt, and the report says exactly that (§3.6 point 7b) rather than
    naming a status it does not know.
- **Cost is reported, not capped.** The report states the number of calls dispatched. No ceiling
  refusal is added: the additive-only prohibitions keep the per-operation write set small, and a cap
  would make a legitimate large operation impossible with no safe alternative.

### 4.1 W1 is the one exception, and it is stated rather than glossed

The exactness argument above covers **field writes only**. **W1 is not a field write**, and an ambiguous
**create** is the one outcome a single-field re-read cannot resolve: if the create's response is lost there
is **no field to re-read and no board node id to read it from**, so neither `landed (verified by re-read)`
nor `failed` can be asserted honestly — and a retry is **worse here than anywhere else**, because a create
that in fact landed would yield a **second item**. The `entry` column's board-node-id fallback (§3.1) is
unavailable too, so §3.6's obligation to *name the orphan* cannot be met by the ordinary path.

An ambiguous create is therefore resolved by a **board scan** — a read, never a write — through
`0041_04`'s read path, for an item matching the creation payload:

The scan's results are read **against R1's pre-existing match set**, never in isolation:

| scan result, compared to R1's match set | resolution |
|---|---|
| exactly **one new** match — one match not in R1's set — **however many pre-existing matches the scan also finds** | W1 is `landed (verified by re-read)`; the node id is **recovered from the scan** and the operation continues normally |
| **no new** match — every match is **already in R1's set**, the no-match case included — from a scan that **completed** | **nothing new was created** → W1 is `failed` and the operation halts |
| **more than one new** match, or a scan that **did not complete** | **unresolvable** → the W1 row's outcome is `unresolved` (§3.2) and the verdict is `unresolved-create` (§3.5) |

**The rows partition on the count of *new* matches — 0, exactly 1, more than 1 — crossed with whether the
scan completed, which is what makes them exhaustive.** Pre-existing matches are subtracted first and then
ignored, deliberately: a scan that finds one pre-existing match **and** one new one is the **first** row, not
an unclassified case. That combination is reachable and the design names it two paragraphs below — an earlier
partial add can leave an orphan whose payload matches a recomposed one — so counting *total* matches rather
than *new* ones would strand exactly the case the match set was introduced to handle.

**A match set that cannot be established is not one of these rows** — it is an **R1 failure**, and R1
precedes W1. Such an operation **halts before dispatching anything**: nothing is created, the W1 row is
`not-dispatched`, and the verdict is `refused` (§3.5). Classifying it as `unresolved-create` would report that
an item **may** exist when no create was ever attempted, which is the same over-claim in the opposite
direction that this whole section exists to avoid.

**Why the comparison is not optional.** A payload is only as unique as its title and body, and this backend
positively invites duplicates: a human adds cards in one click, and an earlier partial add can leave an
orphan whose payload matches a recomposed one. A scan read in isolation would treat such a **pre-existing**
card as proof that W1 landed, and the operation would then dispatch **W2** — writing its freshly allocated
`id` onto a card it never created, silently corrupting an unrelated entry. That is also exactly what §2.1's
exclusion of `id` from R2 rests on ("onto an item **this same operation** created"), so the novelty test is
what keeps that exclusion honest along the recovery path, not only along the happy one. **Residual, stated:**
a human creating an identically composed card inside the same window is indistinguishable from the
operation's own create, and falls under the attestation rule of §2.2 like every other concurrent-edit
hazard — it is not closed here, it is named.

**And the residual runs in the other direction too, which is worth naming rather than leaving implied.** A
human who **edits** the just-created card's title or body inside the same window makes it stop matching the
creation payload, so a **completed** scan finds no new match and W1 is recorded `failed` — while in fact it
landed, leaving an id-less card on the board that the report will not name. (A human who **deletes** it
instead is harmless: `failed` is then also the true state.) So `failed` asserts *nothing was created* **given
§2.2's attestation**, which is what licenses the inference from present board state to what the lost response
did; the scan cannot itself distinguish the two, and the design says so rather than implying it can. The
backstop is §6: an id-less card blocks **every** backlog write with a report that names it, so the stranded
item surfaces loudly at the next invocation instead of staying silent. That is the same attestation-bounded
class as the paragraph above, not a new hazard, and it is **not** a reason to downgrade every no-match scan to
`unresolved-create` — doing so would forfeit the exact answer the scan usually gives, in order to hedge
against an event the attestation already excludes.

**"Bounded" bounds the effort, never the conclusion — and the distinction is load-bearing.** Only a scan
that **enumerated every item in the project** may yield the `failed` row, because `failed` asserts
*nothing was created*, and a scan that stopped early cannot support that assertion: a false `failed`
reports "nothing on the board", which invites exactly the re-run this section forbids and the second item
it would create. So:

- the scan enumerates the project's items **completely** — it is bounded by the board's size, which is
  also the read path's own bound, not by a page or attempt ceiling chosen here;
- a scan that **cannot** be completed — a page limit, a retry budget exhausted on a read failure, or any
  other early stop — is treated exactly like a scan that failed: `unresolved-create`, **never** `failed`;
- the **match predicate is the creation payload itself** — the composed title and body W1 was dispatched
  with, compared for equality through `0041_04`'s read path. Nothing narrower is available: the entry's
  `id` is not written until W2, so it cannot be part of the predicate, which is also why two entries
  composed with an identical payload are the "more than one match" row rather than a resolvable case.

**`unresolved-create` exists because every alternative is a lie.** Reporting `failed` would assert nothing
was created when an item may exist; reporting `uncommitted-partial (orphan item)` would assert one was
created and name a node id it does not have. The verdict instead reports the **creation payload**, states
that an item matching it **may or may not** exist on the board, and directs the user to inspect the board —
**never** to re-run the
add, which would risk a second item on top of an unknown first.

**And the repair it directs is the manual one, because any surviving item necessarily has no `id`.** Fail-stop
halts at the `unresolved` W1 row, so **W2 was never dispatched**: an item that does exist carries only W1's
title/body and **no `id` field**, which makes it exactly the §6 object — a `malformed-entry` on `id`, an
id-space defect that refuses **every** backlog write and that `/ptp:backlog-edit` can neither target nor
write. Offering that command here would name the same unreachable repair §3.7's second row already forbids.
Leaving any such item untouched is not an option: while one stands, every backlog write is refused.

**The repair keys on the *observed new candidates* and on whether the enumeration was *complete* — never on
which branch produced the verdict.** Branch is the wrong discriminator: a scan that **did not complete** is
`unresolved-create` regardless of how many new matches it had already seen, so it may have observed none, one,
or several, with **more possibly unobserved**. The two repair cases are therefore:

- **Exactly one new candidate, established by a *complete* enumeration** — the only case in which a single
  card can be pointed at. The report directs the user to **remove it, or set its `id` field by hand** to the
  intended backlog id, after which the item is the W2-landed orphan of §3.7 and that ordered repair applies.
- **Any other case** — two or more observed new candidates, **or** an enumeration that could not be completed
  (however many it observed, zero included). **Which card this operation created, if any, is unknown, and the
  candidate list may be incomplete.** The report SHALL name **every observed** new candidate by board node id
  and title, SHALL say plainly when the enumeration did not complete so further candidates may exist, and
  SHALL NOT direct setting the intended `id` on "the item": writing it on the wrong candidate would hand this
  operation's id to a human-created card, and writing it on several would create **duplicate ids** — a worse
  id-space defect than the one being repaired. The instruction is instead to **enumerate the board by hand and
  reconcile**, so that **at most one** card receives the intended backlog id and **every remaining id-less
  candidate is removed or independently repaired**, since any one left in place continues to refuse every
  backlog write. Only then do backlog writes resume. This is the honest floor the backend
permits, and it is the **one** place this design cannot offer an exact answer. It is confined to W1: it
cannot arise for an edit, which has no create.

---

## 5. Three JSON-only invariants, resolved rather than silently inherited

| JSON invariant | Resolution here |
|---|---|
| **byte-stable canonical write** | The **ordering** rules survive **per field value** — numeric ordering of ids inside a serialized collection, and the malformed-value code-point tie-break — because those make a field value a deterministic function of the logical state. The `dependencyEvidence` **key-order** rule is **not** in that list: it has **no referent here**, the field not being stored on this backend (§0.1), so it is inapplicable rather than surviving. The **document-level** rules (two-space indent, single trailing newline, LF, no BOM, `epics` sorted ascending) are **inapplicable**: there is no document. Saying so beats inheriting a rule with no referent. |
| **unknown-key preservation** | **Satisfied vacuously, and thereby *stronger*.** The failure it guarded — a whole-document rewrite dropping a key it believed it copied — **cannot occur** when the writer only ever sets fields it maps. A board field ptp does not map is never written and therefore never lost. |
| **every recognized field emitted, including empty ones** | An empty value is written as a **field-value clear** (`gh project item-edit --clear`), **not** as an empty string, so the board shows an empty cell rather than a literal `""` the read path would then have to disambiguate. |

---

## 6. The board's new hazard — a usable refusal

Adding a card to a GitHub Project is **one click**; hand-editing a JSON file is deliberate. So a human
**will** create items with no `id` field.

That is a `malformed-entry` on `id` — an **id-space** defect — so writer eligibility **refuses every
backlog write** until it is repaired. The rule is **correct** (`max(id)+1` is undefined over an
unparseable id) and is **not weakened here**.

What this slice adds is that the refusal must be **usable**: it SHALL name the offending item by its
**board node id and title** and state the **two** repairs — set the item's `id` field, or remove the
item from the board. A correct refusal the user cannot act on is a lockout in practice.

---

## 7. Command wiring

Unchanged in both commands: the argument grammar, the `model:` parse and its outer-session STOP, the
`ptp-branch-guard` preamble, the single `ptp-run-at-model` main run at `opus.high`, autonomy (no
clarifying questions), and the inherited report obligation.

**Changed in exactly one place each** — the persistence step:

- **`/ptp:backlog-add` step 4.5** ("persist one whole-file write"): when `backlog.system` selects
  Projects, persistence runs the Rule W sequence with R1/R2 and the journal. The subject entry's
  `status: pending` is **W4**, not part of composition's write — composition itself is unchanged.
  The command's detection step is a **no-op** on this backend — `0041_02`'s own word for it, kept rather
  than paraphrased as "skipped" or "never reached", since the step order is untouched and the step still
  runs: it simply proposes nothing (§0.1). So there is no detection-produced write for persistence to carry.
- **`/ptp:backlog-edit` step 4.7** ("One whole-file write carrying every mutation of sub-steps 4–6,
  **including every `runBaseline` clear**"): the same substitution. Every `runBaseline` clear is a **W3**
  payload write and therefore precedes the `status` commit — which is exactly what §1.2 shows to be
  the safe order for the settling edits.

**The dispatch shapes these two commands' persistence step has, stated so the smaller set is not left to
inference.** The two commands perform `0041_02`'s write points **`add-entry`** and **`edit-entry`**, and on
this backend those two resolve into exactly three dispatch shapes:

| `0041_02` write point | Dispatch shape here | Rule W stages |
|---|---|---|
| `add-entry` | `/ptp:backlog-add` — a new entry | W1, W2, W3 (`notes`, `changeEpics`, `attributionWarnings`, `runBaseline`, title/body-carried fields), W4 (`pending`) |
| `edit-entry` | `/ptp:backlog-edit` — `notes` (and any other outright-set scalar the command permits) | W3 only; no W4 |
| `edit-entry` | `/ptp:backlog-edit` — a guarded `status` transition, with any mandated `runBaseline` clear | W3 (the clear), W4 (the new status) |

**This table is scoped to those two write points and says nothing about the other four.**
`0041_02`'s six-write-point enumeration is **closed and owed by this backend in full** — its exemption
covers `write-document`'s atomicity and nothing else — so `take-epic`, `record-links`, `settle-run`, and
`resume-done` exist here too and are dispatched through Rule W exactly as these three are; wiring them is
`0041_06`'s (§8), which is why they have no row here. Read this table as *three shapes across two write
points*, never as *this backend has three write points*.

**There is no fourth shape.** `/ptp:backlog-edit`'s **edge-add, edge-remove, and rejection** write point —
which on the JSON backend also settles `dependencyRejected` and the `dependencyEvidence` entry — has **no
Projects counterpart at all**, because the backend declares `dependencyTracking: false` (§0.1). This slice
adds **no** dispatch path for it and **no** degraded variant of one.

**What a user's edge-editing *request* meets is stated here, because `0041_02` delegated it (§0.1).** The
request reaches the backend-selected persistence step — that is where an unmapped mutation lands — and
persistence **refuses it**, non-silently, naming that the resolved backend does not track dependencies and
that no edge, evidence, or rejection field exists on it to write. Three properties make this the cheap
placement rather than a new mechanism:

- **It needs no second changed step.** The refusal lives in the new skill and fires at the one step this slice
  already changes, so the *exactly one changed step per command* guarantee is untouched. Putting it in the
  command's own mutation-parse step would have been a second changed step and a rewrite of inherited text.
- **It reuses a verdict that already exists.** Nothing is dispatched, so the journal's verdict is
  **`refused`** (§3.5) with the non-tracking declaration as its ground — no seventh verdict, no new outcome.
- **It composes with the inherited contract rather than bending it.** `/ptp:backlog-edit`'s *if any step
  refuses, nothing is written* holds exactly: a refusal at persistence writes nothing. And because the refusal
  is **per request, not per field**, a request mixing an edge edit with a legal field edit is refused whole —
  which is what the inherited all-or-nothing refusal already requires, and what stops a half-honoured edit.

The refusal is a **request-level** outcome and changes no inherited rule: the edge-edit rules in
`commands/backlog-edit.md` stay byte-identical and keep governing a tracking backend (task 7.2).

Both commands' "one write" language becomes backend-conditional, and **neither** command restates Rule
W, Rule R, or the journal: they cite the new skill, in the same single-source-of-truth pattern by which
they already cite `ptp-backlog`.

---

## 8. Cross-slice boundaries

| Slice | Owns | This slice's relationship |
|---|---|---|
| `0041_01` | the `backlog.system` config key | reads the resolved value; adds no key |
| `0041_02` | the store interface; the per-backend statement of the write-atomicity contract; the **`atomic`** and **`dependencyTracking`** backend-capability flags, and the *interface* half of the non-tracking gate (the three write points do not exist) — it **delegates** writer-command wiring to the slice shipping the non-tracking backend | supplies its **`write-document`** primitive for this backend — Rule W *is* that primitive (§1) — and supplies Rule W + the journal + Rule R as the substitute contract an `atomic: false` backend owes; **declares `atomic: false` and `dependencyTracking: false`** against its flags (§0.1); defines neither flag, adds no primitive and no operation, states no second interface; and, taking up that delegation, states the **request-level refusal** an edge edit meets here (§7) |

**One `0041_02` gap is verified rather than assumed, and it is blocking.** `0041_02` has converged **without**
backend-scoping the two inherited one-write command requirements or the wider "in the same write" class: its
seven MODIFIED requirements are the file-contract, tolerant-read, version-gate, IO, id-allocation, validation,
and ready-set ones, and its delta never mentions *`/ptp:backlog-edit` edits exactly one backlog entry in
exactly one write* or the add's *single whole-file write* clause. Tasks 1.2a and 1.2b therefore gate a
**known-missing prerequisite amendment** and are expected to STOP until `0041_02` lands it; §1.6's ownership
argument is why the amendment is **its** and not this slice's, and `proposal.md` § *Risks* records the
blocking posture. The `write-document` framing above narrows the conflict but does not remove it: "whole-file
write" is file-specific and unconditional as written.
| `0041_03` | transport — auth, MCP-vs-`gh`, retry mechanics | dispatches through it; fixes **which classes are retryable** and nothing else about transport |
| `0041_04` | the **field mapping** and the read implementation | **consumes** the mapping; R1/R2 read through its read path; restates no mapping |
| `0041_06` | runner + `/ptp:backlog-continue` wiring | **provides** the primitives it needs — a write group (one **operation**, per §1) with Rule W ordering, R2 checks, a journal, and the status-commit invariant — and wires no runner itself; the runner's own "single write" premise is read per §1.6, and any spec-side scoping of it belongs to that slice |
