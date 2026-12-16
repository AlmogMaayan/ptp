# Brainstorm — 0041_05_github-projects-write-path

**Mode:** autonomous. No clarifying questions were asked; every question that would have been
asked is recorded in *Assumptions* below with the interpretation chosen and why.

**Subject:** the **write** half of the backlog store interface over GitHub Projects, and the wiring
of `/ptp:backlog-add` and `/ptp:backlog-edit` onto it.

**Depends on:** `0041_04_github-projects-read-path` (field mapping + read implementation).

---

## 1. Project context explored

- `skills/ptp-backlog/SKILL.md` (1168 lines) is the single source of truth for the backlog: schema,
  serialization, IO protocol, id allocation, the nine-code validator, writer eligibility, the ready
  set, dependency detection's five phases, the eight-row status transition table with four guards,
  and the recovery/reconciliation machinery.
- `commands/backlog-add.md` (116 lines) — one entry per invocation, `ptp-run-at-model` main run at
  `opus.high`, **one whole-file write** carrying entry + every accepted edge + every evidence line.
- `commands/backlog-edit.md` (277 lines) — eight fixed steps ending in **one** whole-file
  read-modify-write carrying every mutation including every `runBaseline` clear; "if any step
  refuses, nothing is written".
- `openspec/specs/backlog/spec.md` (1468 lines) is the accumulated capability spec for all of the
  above (`0036_01`–`0036_04`, `0038_01` archived).
- No existing reference to GitHub Projects anywhere in `skills/`, `commands/`, or `openspec/specs/`.
  This epic is the first.

### The backend, verified rather than assumed

`gh` 2.89.0 is on PATH and `gh project` exists. The decisive fact, quoted from
`gh project item-edit --help`:

> For non-draft issues, the ID of the project is also required, and **only a single field value can
> be updated per invocation.**

And `gh project item-create` accepts only `--title` and `--body`. Underneath, the GraphQL API is the
same shape: `addProjectV2DraftIssue` creates an item; `updateProjectV2ItemFieldValue` sets **one
field of one item** per mutation. Multiple mutations may be aliased into one GraphQL document, but
root mutation fields execute **serially with no transaction and no rollback** — a mid-document
failure leaves the earlier mutations applied. Batching therefore buys round trips, **never**
atomicity.

**Consequence, stated plainly:** there is **no** whole-document write on this backend, at any layer,
under any client. `ptp-backlog`'s central IO invariant —

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in
> **ONE** write."

— is **unachievable** here. Not expensive: unachievable. This slice's whole job is to replace it with
something precisely as strong as the backend permits, and to be honest about the gap.

---

## 2. The problem, decomposed

Three separate problems hide inside "no atomic write", and conflating them is how a design like this
goes wrong:

1. **Ordering.** If one operation becomes N writes, in what order do they go out, and what does a
   prefix of that order mean to a reader?
2. **Partial failure.** When write *k* of N fails, what does the user get told, and what is the
   repair path?
3. **Lost update.** The JSON backend's whole-file read-modify-write, plus its never-a-blind-write
   re-read, protected against a concurrent edit clobbering a field. Per-field writes have no
   document to read-modify-write. What replaces it?

Each gets its own rule below. The additive-only prohibitions, the dependency-detection contract, the
report obligation, the transition table, and the four guards are **inherited unchanged** from
`ptp-backlog` (via `0041_02`'s abstraction) and are **never restated** — only the three rules above
are new, because only they are made false by the backend.

---

## 3. Approaches considered

### A. Ordered write sequence with `status` as the commit point *(recommended, chosen)*

Dispatch the operation's writes in a fixed order that puts every payload field **before** any
`status` field, and hold an in-memory journal of one row per planned write. Fail-stop on the first
failure. Guard lost updates with a pre-dispatch snapshot plus a pre-write field check on exactly the
fields that are written by read-modify-serialize.

**Why it wins:** it converts a backend with no atomicity into one with a **single commit point per
operation**, without adding any new persistent artifact. Every reader decision procedure in
`ptp-backlog` — the ready set, all four guards, writer eligibility's status checks, the runner's
take — keys on `status` and on nothing else. So if `status` is written last, **a partial write can
never advance the observable state machine.** The failure surface collapses from "any subset of
fields on any subset of entries, meaning who knows what" to "some payload fields landed; the entry is
still in its old status; re-run or repair."

**Cost, stated:** it is not crash-durable. If the agent's process dies mid-sequence, nothing on disk
records what was intended. Mitigated, not eliminated: the entry is still in its old status, so
nothing downstream acts on the half-write, and the read path will show the landed payload fields.

### B. Local staging/journal file mirroring intent before dispatch

Write the complete intended document to `openspec/.backlog-journal.json` first, dispatch from it,
delete it on success; a leftover journal on the next invocation triggers a resume.

**Real merits:** crash durability — exactly what A lacks — and a machine-readable record of intent
rather than a report a human must read.

**Why rejected:**
- It **reintroduces a local backlog file**, which is the one thing this entire epic exists to
  eliminate. Two places holding backlog intent is the mirror-then-sync failure in disguise.
- `ptp-backlog` already refuses to rely on version control for the backlog path (the host repo's
  `.gitignore` decides tracking, and ptp may not change it). A journal inherits that same
  unguaranteed durability, so it is not reliably there when the resume needs it.
- The resume is a **second writer against a board a human may have edited in between**, replaying an
  intent computed against a snapshot that no longer holds — and nothing in the journal can tell
  whether the replay is still correct. Approach A's pre-write field check would have to run on
  replay anyway, at which point the journal has bought a stale plan and an extra failure mode.
- It converts a **bounded, reported** partial failure into an **unbounded background repair
  obligation** on every future invocation, including invocations against unrelated entries.

Rejecting B is a real trade, not a walkover: A's crash-durability gap is accepted deliberately, and
the design says so rather than pretending the gap is not there.

### C. Mirror-then-sync — keep `openspec/backlog.json` authoritative, project it onto Projects

**Rejected outright.** Two authorities. `0041_02`'s store abstraction exists so there is exactly one,
and a one-way projection cannot express a human moving a card on the board — which is the entire
point of choosing Projects.

### D. One batched GraphQL document per operation

**Rejected as an atomicity solution** for the reason established in §1 (serial execution, no
rollback). Retained as a **permitted optimization** under `0041_03`'s dispatch layer, under three
constraints that fall out of A: the `status` write is never batched with payload; a
read-modify-serialize field is never batched (its check must immediately precede it); and each
aliased mutation still maps to exactly one journal row.

---

## 4. Design

### 4.1 Rule W — the ordered write sequence (stated once)

An operation's store writes are dispatched in exactly four stages:

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item; capture the item's node id | add only |
| **W2 — identity** | write the entry's `id` field | add only |
| **W3 — payload** | every mapped field **except `status`**: subject entry first in the schema's canonical field order, then every other affected entry in ascending numeric backlog id, each in canonical field order | add + edit |
| **W4 — commit** | the single `status` write | whichever operation writes `status` |

**Answering "primary write first or last", once:** the **primary write is FIRST** — item creation for
`/ptp:backlog-add`, and for `/ptp:backlog-edit` the user's own requested field edits, which are
subject-entry fields and therefore lead W3 ahead of every detection-produced reverse edge. The
**single** component that moves to the end is `status`, and it moves for one reason, stated here and
nowhere else: **`status` is the only field any reader's decision procedure keys on**, so it is
written last so that an entry never advertises a state its supporting fields do not yet back.

W1 before W2 before W3 is not policy, it is physics twice over: there is nothing to write a field
onto before the item exists, and an item carrying no `id` field is unaddressable by every ptp
command, so identity is the first thing written after existence. (Whichever fields `0041_04`'s
mapping places in the draft issue's title/body are written **by the creation call itself** and so
cannot fail separately from it.)

### 4.2 The status-commit invariant — what replaces atomicity

> **No `status` write is dispatched until every payload write of the operation has landed.**

Two invariants follow, and they are the substitute for "one write":

1. **A partial failure never advances an entry's status.** Any prefix failure leaves every touched
   entry in its **prior** status with some subset of its payload fields updated.
2. **A committed-partial state is impossible by construction** — nothing is dispatched after W4.

Invariant 2 depends on there being **at most one** `status` write per operation. That holds today:
detection never writes `status`; `/ptp:backlog-edit` targets exactly one entry's status; the runner
writes one entry's status per write. So the design pins it as a **backstop refusal**, in the same
spirit as detection's Phase-3 rows 2 and 3: *an operation that would write `status` on more than one
entry is refused as an upstream contract violation*, because such an operation would reintroduce a
multi-entry commit stage that could itself partially fail.

**What is honestly lost.** The JSON backend guaranteed no intermediate state existed at all. Here an
intermediate state is observable: payload fields updated on an entry whose status is unchanged. The
guarantee is downgraded from *invisible* to *inert and reported*.

### 4.3 Rule R — never a blind write, per field instead of per document

`ptp-backlog`'s "every writer re-reads the file immediately before modifying it" has no document to
re-read. Its substitute is two mandatory re-reads and no third:

- **R1 — pre-dispatch snapshot.** Immediately before W1/W3, re-read through `0041_04`'s read path
  every item the operation will write to; and when the operation allocates an id, every item's `id`
  (allocation is `max(numeric part)+1` over the board, a pure function of current contents). **Every**
  decision of the operation — writer eligibility, the transition table, the recovery gate, the
  availability table, id allocation, detection's Phase-3 filter, Phase-4's single cycle check — is
  evaluated against **this** snapshot and never an earlier one.
- **R2 — pre-write field check**, required for exactly two categories and no others:
  - every field written by **read-modify-serialize** — the collection-valued fields `dependsOn`,
    `dependencyEvidence`, `dependencyRejected`, `changeEpics`, `attributionWarnings`, `runBaseline`.
    These live in one serialized field value, so appending to one is a **field-scoped**
    read-modify-write and a blind overwrite would silently drop a concurrent hand edit — the exact
    lost update the JSON rule prevented.
  - **`status`**, immediately before W4, because it is the commit point and the only field a stale
    read of which can produce a wrong transition.

  On any difference from R1's value: **the write is not dispatched**, the operation halts, and the
  report names the field, R1's value, and the value found.

**No third re-read is added, and the reason is stated so nobody adds one "for safety":** the
outright-set scalars (`title`, `description`, `notes`, `createdAt`, `updatedAt`) are set, not merged,
by a writer already authorized to set them, so a concurrent edit to one can at worst be overwritten
by a write the user asked for — it cannot invert a decision.

**R2 is not a lock and this design does not pretend it is.** A one-round-trip TOCTOU window remains
between the check and the write. `ptp-backlog`'s no-locking stance and its "invoking the editor is
the user's attestation that no run is live" rule extend here to: **invoking a backlog writer is the
user's attestation that no human is concurrently editing the board**, and R2 is a best-effort
detector on top of that attestation.

### 4.4 The partial-failure contract — the write journal

The operation builds, in memory, a **write journal**: one row per planned write, in Rule W order,
before dispatching any of them.

| column | meaning |
|---|---|
| `#` | dispatch position |
| `entry` | backlog id (or the item node id when no `id` has been written yet) |
| `field` | the mapped field, or `«item create»` for W1 |
| `intended` | the value, elided past a stated length |
| `outcome` | exactly one of the five below |

Five outcomes, exhaustive and mutually exclusive:

- `landed` — the write was dispatched and acknowledged.
- `landed (verified by re-read)` — the response was **ambiguous** and a re-read found the intended
  value present. See §4.5.
- `skipped-identical` — the intended value already equalled the current value, so nothing was
  dispatched. **Reported as itself, never as `landed`**, so the report never claims a write that did
  not happen. (This is distinct from `ptp-backlog`'s no-op *operation* refusal, which is about a
  status write that changes nothing and is inherited unchanged.)
- `failed` — dispatched and rejected, or ambiguous with a re-read showing the value absent.
- `not-dispatched` — every row after the first `failed`.

**Fail-stop, never fail-forward.** On the first `failed` row the operation halts, marks every
remaining row `not-dispatched`, and reports the journal in full. It **never** attempts a compensating
or rollback write — the reasons are in §4.6.

**Four terminal verdicts:**

| verdict | meaning |
|---|---|
| `complete` | every row `landed` / `landed (verified)` / `skipped-identical`, W4 included |
| `refused` | nothing dispatched — an inherited refusal, or an R2/backstop halt before W1 |
| `uncommitted-partial` | some payload rows landed; **no** `status` write was dispatched; every touched entry keeps its prior status |
| `uncommitted-partial (orphan item)` | as above, and W1 landed, so an item exists on the board that is not yet a complete entry |

`committed-partial` is absent from the table because §4.2 makes it unreachable.

**Re-run safety is asymmetric, and the report must say which case it is in.** After
`uncommitted-partial`, re-running `/ptp:backlog-edit` **converges** — the landed values become
`skipped-identical` on the next pass. Re-running `/ptp:backlog-add` does **not**: it would allocate a
fresh id and create a **second** item. So an add's partial-failure report names the orphan (by
backlog id if W2 landed, otherwise by item node id) and directs repair to `/ptp:backlog-edit`, never
to a re-run.

### 4.5 Rate limits, timeouts, and the ambiguity rule

One operation is now O(entries × fields) calls instead of one write, so transport failures stop being
rare.

- **Retry only what is unambiguously pre-application** — a secondary-rate-limit or 429 response that
  performed no mutation, a connection refused, a DNS failure — bounded attempts with backoff.
- **Never retry an ambiguous outcome** (a timeout, a 5xx, a connection closed mid-request). Resolve
  it by **re-reading the single field** and comparing to the intended value: present →
  `landed (verified by re-read)`; absent → `failed`. This is exact **because** every write sets one
  field of one item — the constraint that makes the backend awkward is what makes verification
  precise. **Ambiguity is resolved by re-read, never by retry.**
- **Cost is reported, not capped.** The report states the number of calls dispatched, so a
  surprisingly expensive operation is visible. No ceiling refusal: the additive-only prohibitions
  keep the per-operation write set small, and a cap would make a legitimate large operation
  impossible with no safe alternative.

### 4.6 No compensating writes, ever

Three reasons, and any one is sufficient:

- The last write **just failed**; issuing a destructive write into that same failing channel is not a
  recovery strategy.
- A `failed` row may reflect a lost **response**, not a lost write, so a "rollback" can delete work
  that in fact succeeded — or, on a mis-resolved item, someone else's card.
- `ptp-backlog` v1 ships **no delete operation** for backlog entries at all. A compensating delete
  would smuggle one in through the error path, where it is least reviewable.

### 4.7 Two JSON-only invariants, resolved rather than dropped

- **Byte-stable canonical write has no document to be stable over.** The canonical-write ordering
  rules survive **per field value** — the numeric ordering of ids inside a serialized collection, the
  malformed-value tie-break, `dependencyEvidence` key order — because those are what make a field
  value a deterministic function of the logical state. The document-level guarantees (two-space
  indent, single trailing newline, LF, no BOM, `epics` sorted) are **inapplicable**, and saying so is
  better than silently inheriting a rule with no referent.
- **Unknown-key preservation is satisfied vacuously, and is thereby *stronger* here.** The failure it
  guarded — a whole-document rewrite dropping a key it believed it copied — **cannot occur** when the
  writer only ever sets fields it maps. A board field ptp does not map is never written, therefore
  never lost.
- **Empty values are written as a field-value clear, not as an empty string,** so an empty collection
  shows as an empty cell rather than a literal `""` that the read path would then have to
  disambiguate.

### 4.8 A new hazard the JSON backend did not have

Adding an item to a GitHub Project is **one click**, whereas hand-editing a JSON file is deliberate.
So a human will create items with no `id` field. Under the inherited rules that is a
`malformed-entry` on `id`, which writer eligibility treats as an **id-space** defect — so it
**refuses every backlog write** until repaired.

This design **does not weaken that rule** (it is `ptp-backlog`'s, inherited via `0041_02`, and the
refusal is correct: `max(id)+1` is undefined over an unparseable id). What it adds is a **usable
refusal**: the report names the offending item by its board node id and title, and states the two
repairs — set the item's `id` field, or remove the item from the board. A correct refusal the user
cannot act on is a lockout in practice.

---

## 5. Assumptions

Every question autonomous mode skipped, with the interpretation chosen.

1. **`0041_04` maps each entry field to a distinct Projects field, with `id` a stored text field.**
   Id allocation is `max(numeric part)+1` over stored ids, which requires the id to be readable data,
   not something derived from the item's node id. Rule W2 depends on this. If `0041_04` chose
   otherwise, W2 is dropped and the orphan is named by node id only — a task carries this check.
2. **Entries are created as draft issues** (`gh project item-create`), not as repository issues.
   Nothing in the backlog contract needs an issue, and drafts avoid polluting the issue tracker.
3. **`0041_03`'s dispatch layer exposes named single-item operations** — create item, set one field,
   clear one field, read one field — and owns transport, auth, retry mechanics, and the MCP-vs-`gh`
   choice. This slice specifies **order, verification, and reporting** over those operations and
   restates none of the transport.
4. **`0041_02`'s store interface has a write side this slice implements**, and its method names are
   `0041_02`'s. Where this brainstorm names an operation it is describing behaviour, not fixing a
   signature.
5. **The commands' outer shape is unchanged** — argument grammar, the `model:` parse, the branch
   guard, the single `ptp-run-at-model` main run at `opus.high`, autonomy, the report obligation. Only
   the persistence step changes, and only when `backlog.system` (from `0041_01`) selects Projects.
6. **The JSON backend keeps its one-write invariant unaltered.** Rules W/R and the journal are
   **Projects-backend rules**, not a relaxation of `ptp-backlog`'s invariant for everyone. A reader of
   `ptp-backlog` must not come away thinking the JSON path may now write twice.
7. **Concurrency is out of scope exactly as far as `ptp-backlog` puts it.** No locking is added. R2 is
   a detector, not a lock.
8. **`/ptp:backlog-continue`'s row-8 write and the runner's writes are 0041_06's wiring.** This slice
   provides the primitives — a write group with Rule W ordering, R2 checks, and a journal — and does
   not wire the runner.
9. **An absent `status` field is the same `malformed-entry` as an out-of-enum one, and the same
   repair.** `ptp-backlog` spells the repair out for an out-of-enum value; the orphan-item state
   produces an **absent** one. Both leave the entry with no *from* row, so the identical repair
   applies. This is stated, not extended: no new transition is created.
10. **Field-value length limits are not designed around.** If a serialized collection exceeds a
    Projects text-field limit the write fails and is reported as `failed` like any other. Chunking a
    field across two fields would fork the mapping `0041_04` owns.

---

## 6. Spec self-review

- **Placeholders:** none — no TBD/TODO; every rule has a stated value.
- **Internal consistency:** the "primary write first" answer and the status-last exception are stated
  once each (§4.1) and referenced elsewhere; `committed-partial`'s absence from §4.4 is derived from
  §4.2's single-status-write backstop, not asserted.
- **Scope:** one slice — ordering, partial failure, lost update, and the two command wirings. The
  runner is explicitly 0041_06.
- **Ambiguity:** the two readings that mattered were resolved explicitly — "primary write
  first/last" (first, with `status` last, §4.1) and whether R2 covers all fields (no: exactly the
  merge-written six plus `status`, with the exclusion justified, §4.3).

## 7. Terminal state

Design settled. Next: `superpowers:writing-plans` for the implementation plan feeding `tasks.md`.
