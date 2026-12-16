# 0041_05_github-projects-write-path

## Why

`ptp-backlog`'s IO protocol rests on one sentence:

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in
> **ONE** write."

**Two of that sentence's three clauses are vacuous here, and the third still cannot be honoured.** This
backend declares **`dependencyTracking: false`** per `0041_02`'s backend-capability flags: it stores no
`dependsOn`, no `dependencyEvidence`, and no `dependencyRejected`, and **dependency detection is never
invoked against it** — so there is no accepted edge and no evidence line for the first two clauses to
quantify over. What remains is still a **multi-field** write: the item itself, `id`, the title/body-carried
fields, `notes`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `status`. And on this backend a
multi-field write is **not expensive — it is unachievable.** Verified against the
installed tooling rather than assumed: `gh project item-edit --help` states that for a project item
"**only a single field value can be updated per invocation**", `gh project item-create` accepts only
`--title` and `--body`, and underneath, GraphQL's `updateProjectV2ItemFieldValue` sets one field of
one item per mutation. Aliased mutations may share one document, but root mutation fields execute
**serially with no transaction and no rollback**, so a mid-document failure leaves the earlier
mutations applied. There is **no whole-document write on this backend at any layer, under any
client.**

So the read path landing in `0041_04` is only half of a store. The write half cannot be written by
translating the JSON writer field-for-field: doing so would produce a writer that silently leaves
entries in states the contract never defined — an entry `in-progress` with no `runBaseline`, a
`cancelled` entry carrying a permanent phantom baseline, a `pending` entry in the ready set whose
`changeEpics` never recorded the attempt that produced it — with **nothing** telling the user which of its
writes landed. Every one of those states is silent, and each one is worse than a loud failure.

This slice replaces the unachievable invariant with the strongest one the backend actually permits,
and wires `/ptp:backlog-add` and `/ptp:backlog-edit` to it with all four status guards intact.

## What Changes

- **The backend declares its capability profile explicitly, against `0041_02`'s backend-capability
  flags:** **`atomic: false`** — no whole-document write exists at any layer, so the interface's
  never-partially obligation cannot be met — and **`dependencyTracking: false`** — no `dependsOn`,
  `dependencyEvidence`, or `dependencyRejected` is stored, and detection never runs. `0041_02` requires a
  backend declaring `atomic: false` to supply a substitute contract in place of atomicity; **Rule W, the
  write journal, and Rule R below *are* that substitute**, and this slice ties them to that hook rather
  than inventing a second one.
- **A new skill, `ptp-backlog-projects-write`**, owning exactly the three rules the backend makes
  false, and nothing else:
  - **Rule W** — the deterministic ordered write sequence: four stages, **primary write first**, with
    the **`status` write last**, stated once with one justification.
  - **Rule R** — the never-a-blind-write substitute: a pre-dispatch snapshot every decision binds to,
    plus a pre-write field check on exactly the merge-written collection fields and `status`.
  - **The write journal** — the explicit partial-failure contract: one row per planned write, six
    exhaustive outcomes, six terminal verdicts, fail-stop, and no compensating writes.
- **The status-commit invariant** replaces atomicity: *no `status` write is dispatched until every
  payload row of the operation has reached its intended value* — `landed`, `landed (verified by re-read)`,
  or `skipped-identical`, a skipped row's value being already correct on the board — so **a partial failure
  never advances an entry's status**, and a committed-partial state is unreachable by construction.
- **A backstop refusal**: an operation that would write `status` on more than one entry is refused —
  it is what keeps the commit stage single and therefore incapable of partial failure.
- **`/ptp:backlog-add` and `/ptp:backlog-edit` gain a backend-selected persistence step.** Their
  argument grammar, `model:` parse, branch guard, single `ptp-run-at-model` main run, autonomy, and
  report obligation are **unchanged**. Only the persistence step differs, and only when
  `backlog.system` selects Projects.
- **Three JSON-only invariants are explicitly resolved** rather than silently inherited: canonical
  write survives per field value but not per document; unknown-key preservation becomes *vacuous and
  thereby stronger*; an empty value is written as a **field-value clear**, not an empty string.
- **A usable refusal for the board's new hazard**: a hand-added item with no `id` field is an
  id-space defect that correctly refuses every write, so the refusal must **name the item** and state
  the two repairs.

- **No write primitive for dependency data at all.** Because the backend declares
  `dependencyTracking: false`, this slice defines **no** write point for `dependsOn`,
  `dependencyEvidence`, or `dependencyRejected`, and **no** invocation of dependency detection —
  not a degraded one, not a partial one: detection simply never runs on this backend.
  `/ptp:backlog-edit`'s edge-add / edge-remove / rejection write point therefore has **no Projects
  counterpart**. The **request-level** outcome of such an edit — a non-silent refusal at the persistence step,
  reusing the existing `refused` verdict and adding no changed step — is **this slice's** to state, `0041_02`
  stating only the interface half and expressly delegating writer-command wiring to the slice that ships a
  non-tracking backend (tasks 1.2c, 5.9).

Reused **unchanged and never restated**: the additive-only prohibitions, the report obligation, the
nine-code validator and writer eligibility, the eight-row transition table and all four guards, and the
recovery/reconciliation machinery. The dependency-detection contract is **not reused at all here** — it is
out of scope for this backend by capability declaration rather than deferred.

## Context

The `0036_01`–`0036_04` + `0038_01` family built the backlog against a single local JSON file. This
epic makes the store pluggable so a team can keep its epic backlog on a GitHub Project board, where a
human can move a card and a runner can read the result.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_04_github-projects-read-path.

**Where the boundary sits.** `0041_01` owns the `backlog.system` config key. `0041_02` owns the store
interface and is the one place the "one write" invariant is stated per backend. `0041_03` owns
transport — auth, the MCP-versus-`gh` choice, retry mechanics. `0041_04` owns the field mapping and
the read implementation. **This slice owns write ordering, write verification, and write reporting**,
and restates none of the four. `0041_06` consumes this slice's write primitives to wire the runner.

**The previously-flagged cross-slice conflict is resolved, and this slice now records the resolution
rather than the conflict.** An earlier review pass found that `0041_02`'s `write-document` primitive
demanded "one durable operation, never partially" **universally**, while this slice's own §0 proves the
backend cannot supply that at any layer. `0041_02` now carries an **`atomic: true|false`**
backend-capability flag: a backend may declare **`atomic: false`** and, in place of atomicity, implement
the substitute contract — an **ordered write sequence with `status` last**, an **explicit partial-failure
report**, and **re-read-before-write**, with **no compensating writes**. This backend declares
`atomic: false`, and Rule W + the write journal + Rule R **are** that substitute, built here in full.
`0041_02` likewise carries **`dependencyTracking: true|false`**; this backend declares
`dependencyTracking: false`, which is why no part of the write path touches dependency data. Neither flag
is defined here — both are `0041_02`'s, cited and STOP-gated by tasks 1.2 and 1.2c.

**Capability target, checked against the siblings rather than assumed.** This slice writes its spec delta
against the existing **`backlog`** capability (`openspec/specs/backlog/spec.md`), which already owns the
`/ptp:backlog-add` and `/ptp:backlog-edit` contracts this slice modifies, and which `0041_04` has confirmed
this slice's delta touches ADDED-only, uncontested against its own MODIFIED requirement. `0041_04` carries a
`specs/backlog-github-projects/spec.md` for backend-scoped material and is the likelier home, so this delta
moves there wholesale at apply time without any change to its requirements — task 1.5 carries that decision
and records which was used. Nothing in the requirements depends on which file holds them.

## Goals

1. Define **one** deterministic write order for every backlog operation on this backend, stated in
   exactly one place, with the primary-write position settled and justified rather than left open.
2. Guarantee that **a partial write never advances the observable state machine** — every reader
   decision procedure keys on `status`, so `status` is the commit point.
3. Make **every** partial failure report exactly which items and which fields landed and which did
   not, with a named repair path and an honest statement of whether a re-run converges.
4. Replace the whole-file read-modify-write's lost-update protection with a **field-scoped** rule that
   covers the fields that actually need it and says why the others do not.
5. Wire `/ptp:backlog-add` and `/ptp:backlog-edit` with **all four status guards unchanged** and the
   inherited contracts untouched.
6. Leave the JSON backend's one-write invariant **exactly as strong as it was**.

## Non-goals

- **No locking, no transactions, no leases.** `ptp-backlog` puts multi-writer concurrency out of
  scope; this slice does not quietly re-scope it. Rule R is a detector, not a lock.
- **No crash durability.** If the agent's process dies mid-sequence, nothing on disk records the
  intent. Accepted deliberately (see *Alternatives considered*), and bounded by the status-commit
  invariant.
- **No compensating writes, no rollback, no delete.** v1 ships no backlog delete; the error path is
  not where one gets introduced.
- **No runner wiring** — `0041_06`.
- **No dependency tracking on this backend, and no partial or degraded substitute for it.** The backend
  declares `dependencyTracking: false`, so this slice adds **no** edge, evidence, or rejection write
  primitive and **never** invokes detection. It does **not** author the flag itself (`0041_02`'s) or any
  read-side consequence (`0041_04`'s). It **does** state the request-level refusal an edge edit meets here,
  which `0041_02` delegates to the slice shipping a non-tracking backend rather than authoring.
- **No change to the transition table, the guards, the validator, or the
  additive-only prohibitions.** This slice changes *how* writes are dispatched, never *which* writes
  are permitted. For the inherited **"in the same write"** class **as it still applies here** — transition
  row 1's `runBaseline` parenthetical, guard 2's mandatory clear, and the *every settling edit clears
  `runBaseline` in the same write* rule; detection's edge/evidence co-location and the edge-edit settlement
  clauses are **moot on this backend**, there being no such writes — this
  slice records **only the write path's side**: each resolves to one **operation**, with any write
  accompanying a transition a W3 payload write that must have **landed** before the W4 commit. **Their
  spec-side backend scoping is `0041_02`'s**, by the same ownership argument as the two exactly-one-write
  requirements; nothing here is rewritten, reworded, or hedged (see *design.md* §1.6, tasks 1.2a/1.2b).
- **No relaxation of the JSON backend's single-write invariant.**
- **No field-length engineering.** A serialized collection exceeding a Projects field limit fails and
  is reported like any other failure; chunking would fork the mapping `0041_04` owns.

## Alternatives considered

### 1. Ordered write sequence with `status` as the commit point — **chosen**

Fixed four-stage order, all payload before any `status`, in-memory journal, fail-stop, field-scoped
pre-write checks. Chosen because it converts a backend with no atomicity into one with a **single
commit point per operation** while adding no new persistent artifact. The failure surface collapses
from "some subset of fields on some subset of entries, meaning who knows what" to "some payload
fields landed, the entry is still in its old status, here is the repair."

### 2. A local staging/journal file mirroring intent before dispatch

Write the complete intended document to a local journal, dispatch from it, delete on success; a
leftover journal triggers a resume on the next invocation.

**Its real merit — the one thing option 1 lacks — is crash durability.** Rejected on four grounds:
it **reintroduces a local backlog file**, which is the one thing this epic exists to remove; the
journal's durability is no better guaranteed than the backlog file's, since `ptp-backlog` already
refuses to rely on version control for that path; the resume is a **second writer replaying a stale
intent** against a board a human may have edited, so it needs option 1's field checks anyway and has
merely bought an extra failure mode; and it turns a **bounded, reported** failure into an unbounded
background repair obligation on every later invocation, including ones against unrelated entries.

### 3. Mirror-then-sync — keep `openspec/backlog.json` authoritative, project onto Projects

Rejected: two authorities, which is what `0041_02`'s abstraction exists to prevent, and a one-way
projection cannot express a human moving a card — the entire reason for choosing Projects.

### 4. One batched GraphQL document per operation

Rejected **as an atomicity solution**: serial execution, no rollback. Retained as a **permitted
optimization** under three constraints that fall out of the chosen design — `status` is never batched
with payload, a merge-written field is never batched (its check must immediately precede it), and each
aliased mutation maps to exactly one journal row.

## Design

Full detail in `design.md`. The shape:

**The unit, defined once.** An **operation** is one **write group** — one snapshot, one journal, one Rule W
sequence, at most one `status` write — not one command invocation. One invocation may execute one or more
operations sequentially: `/ptp:backlog-add` and `/ptp:backlog-edit` each execute exactly one, while a caller
settling N entries' statuses issues N sequential operations, not one operation with N commit writes.

**Rule W — four stages.** W1 create the item (add only); W2 write `id` (add only); W3 every **remaining**
mapped field except `status` — on this backend that is title/body if changed, `notes`, `changeEpics`,
`attributionWarnings`, and `runBaseline`, **and no dependency field, there being none** — the subject entry
first in canonical field order, then any other affected entry ascending by numeric backlog id; W4 the
single `status` write. **The cross-entry clause is vacuous today and retained only to keep the order
total:** with detection never running, no operation on this backend writes to more than the subject entry
and the item it created.

**Primary write first, `status` last, stated once.** The primary write leads — item creation for an
add, the user's own field edits for an edit; with detection never running there is no
reverse-edge write for it to lead *ahead of*, so on this backend the rule reduces to *the subject's own
fields open W3*. The one component that moves to the end is `status`,
because **`status` is the only field that publishes a transition in the state machine** — the field
the ready set, every guard's *from* row, writer eligibility's status checks, and the runner's take key
on to decide what state an entry is in — so it is written last so that an entry never advertises a
state its supporting fields do not yet back. The claim is deliberately **not** "the only field any
decision procedure reads": `runBaseline` is read too, which is precisely why every decision-bearing
payload field must land before the commit. W1→W2→W3 is physics twice over:
nothing can be written onto a non-existent item, and an item with no `id` field is unaddressable by
every ptp command.

**The status-commit invariant.** No `status` write is dispatched until every payload row has **reached its
intended value** (`landed`, `landed (verified by re-read)`, or `skipped-identical`).
Therefore a partial failure leaves every touched entry in its **prior** status, and a
committed-partial state is unreachable — which holds only because **at most one** `status` write
exists per operation, pinned by an explicit backstop refusal.

**Rule R — two re-reads, no third.** R1 a pre-dispatch snapshot that every decision binds to — including,
for an operation that creates an item, the **pre-existing match set** for its creation payload, without which
the ambiguous-create recovery could mistake a card that already matched for one it just made and write the new
`id` onto it. R2 a
pre-write field check on the **three** merge-written collection fields this backend actually stores —
`changeEpics`, `attributionWarnings`, `runBaseline` (each lives in one serialized value,
so appending is a field-scoped read-modify-write and a blind overwrite would drop a concurrent hand
edit) — and on `status`. The **three** outright-set scalars are excluded, and the exclusion is justified so
nobody adds a third check; **five** fields are never written here at all, so there is nothing for a check to
guard — the three dependency collections, unmapped by the capability declaration, and `createdAt`/`updatedAt`,
whose carriers are board-owned stamps.

**The journal.** One row per planned write; outcomes `landed`, `landed (verified by re-read)`,
`skipped-identical`, `failed`, `not-dispatched`, `unresolved` (the last reachable on an
indeterminate ambiguous create, or on a field row whose verification read cannot be completed); verdicts
`complete`, `refused`,
`uncommitted-partial`, `uncommitted-partial (orphan item)`, `unresolved-create`, and `unresolved-commit`.
An ambiguous transport
outcome on a **field** write is resolved **by re-reading the single field, never by retry** — exact
precisely because every field write sets one field of one item, **so long as that field can be read**; when
it cannot, the row is `unresolved`, and at W4 that is its own verdict `unresolved-commit`, because a
transition that may or may not have committed must not be reported as one that did not. **W1 is the stated exception:** a create
has no field and no node id to re-read, and a retry could make a second item, so an ambiguous create is
resolved by a bounded read-only board scan, and an indeterminate scan yields `unresolved-create` rather
than a verdict that would assert more than is known.

## Risks & edge cases

- **Partial failure mid-sequence.** The primary risk, and the one the whole design is shaped around.
  Mitigated by the status-commit invariant (the state machine cannot advance), the fail-stop rule (no
  writes after the first failure), and the journal (every row's outcome named). **Residual, stated:**
  an intermediate state is now *observable* — payload fields updated on an entry whose status is
  unchanged. The guarantee is downgraded from *invisible* to *inert and reported*, and the proposal
  says so rather than implying atomicity survived.
- **Partial failure of an add, leaving an orphan item.** W1 landed, W3 did not, so an item exists with
  no `status`. Under `0041_04`'s read this is a `malformed-entry` — structural — so the **ready set is
  withheld for the whole backlog** until repaired. Loud and fail-safe rather than silent, and
  deliberately not softened: defaulting an absent `status` is forbidden outright by `ptp-backlog`
  ("an absent required field is never defaulted"), because inventing one would place an entry in the
  ready set. Mitigated by the report naming the orphan and directing the **right** repair — **never** a
  re-run, which would allocate a second id and create a second item. Which repair depends on W2's outcome, in
  three cases that are not interchangeable: W2 **landed** → the entry is addressable and writable (an absent
  `status` is not an id-space defect), so repair is **ordered as Rule W is** — restore the not-landed payload
  fields first, **then** set the item's `Status` on the board, since `Status` first would publish an entry into
  the ready set before its payload backs it. **The ordering's *original* justification is moot here** — with
  `dependencyTracking: false` there are no edges to hold the entry back — and the ground that remains is
  weaker but real: a `pending` entry a runner may take before its `notes`, `changeEpics`, and
  `attributionWarnings` landed. That status step is **not**
  `/ptp:backlog-edit`, whose status-legality step accepts only an *out-of-enum* stored
  status, an absent one being a different `malformed-entry` that it refuses; W2 **failed** → the
  item is a `malformed-entry` on `id`, so every backlog write is refused and no ptp command can address it —
  repair is the manual board one of the id-space refusal below, and `/ptp:backlog-edit` is **not** offered;
  W2 **unresolved** → whether the `id` landed is *unknown*, so the report says so, names both ids, and asks
  the user to **inspect** before choosing, asserting neither state.
- **Concurrent board edits by a human.** The hazard the JSON whole-file read-modify-write covered.
  R2 catches a concurrent change to a merge-written field or to `status` and halts before dispatching
  over it. **Residual, stated:** a one-round-trip TOCTOU window remains between check and write, and
  R2 is explicitly *not* a lock. `ptp-backlog`'s attestation stance extends here — invoking a backlog
  writer is the user's attestation that no human is concurrently editing the board.
- **A human deletes or moves the item mid-sequence.** The write fails not-found; that row is `failed`,
  the operation halts, and the report says the item disappeared rather than reporting a generic error.
- **A human adds a card with no `id` field.** One click on this backend versus a deliberate edit on
  the old one, so this *will* happen. It is a `malformed-entry` on `id` — an id-space defect — so
  every backlog write is correctly refused (`max(id)+1` is undefined over an unparseable id). The rule
  is **not weakened**; the refusal is made **usable** by naming the item's board node id and title and
  stating the two repairs. A correct refusal the user cannot act on is a lockout in practice.
- **API rate limits and timeouts.** One operation is now O(entries × fields) calls, so transport
  failure stops being rare. Retry **only** unambiguously pre-application responses (secondary rate
  limit / 429 with no mutation performed, connection refused, DNS failure), bounded, with backoff.
  **Never retry an ambiguous outcome** (timeout, 5xx, connection closed mid-request): re-read the
  single field and compare — present → `landed (verified by re-read)`, absent → `failed`. Cost is
  **reported, not capped**: the report states the call count, and no ceiling refusal is added because
  a cap would make a legitimate large operation impossible with no safe alternative.
- **An ambiguous *create*, where the exact-verification argument does not reach.** Every other write sets
  one field of one item, so a lost response is settled by re-reading that field. W1 is not a field write:
  with the response lost there is no field and no board node id to read, and a retry could produce a
  **second item**. Mitigated by a bounded read-only board scan for the creation payload — one match
  recovers the node id and the operation continues, no match is a clean `failed`. **Residual, stated:** an
  indeterminate scan (several matches, or the scan itself failing) is genuinely unresolvable, so it gets
  its own verdict `unresolved-create`, which reports the payload, says an item **may or may not** exist,
  and forbids a re-run. This is the one place the design cannot give an exact answer, and it says so
  instead of reporting `failed` or naming an orphan it cannot identify.
- **The board itself applying a `status` at creation.** The absent-status premise — a W1-created item has
  **no** status until W4 — is a property of the **project**, not of the create call: `gh project item-create`
  taking only `--title`/`--body` shows the client sets none, while a single-select field default or the
  built-in *item added to project* automation could set `Status` anyway. If either can, W1 publishes a state,
  W4 stops being the commit point, and a default parsing as `pending` puts an incomplete entry in the ready
  set before its payload lands. Not softened and not assumed away: task 1.4 **STOP-gates** it, and the design
  claims the invariant only given that gate.
- **A partial failure inside the commit stage.** Structurally impossible only while at most one
  `status` write exists per operation. Guarded by the explicit backstop refusal rather than left as an
  assumption that a later slice could quietly break.
- **Serialized field exceeds a Projects field-value limit.** Reported as `failed`; not designed
  around (see *Non-goals*).
- **Task 1.2a is now MET; task 1.2b remains a known-missing prerequisite on `0041_02`.** `0041_02` has
  since undergone a third amendment: its delta now MODIFIES **nine** requirements, including the two
  inherited **one-write** command requirements — `openspec/specs/backlog/spec.md`'s *`/ptp:backlog-edit`
  edits exactly one backlog entry in exactly one write* and the add requirement's *single whole-file
  write* clause — scoped to `atomic: true` backends, with `local-files` provably unaffected and this
  backend's substitute contract satisfying the `atomic: false` branch. The wider **"in the same write"**
  class, however, was deliberately left out of that amendment (`0041_02`'s own artifacts say so
  explicitly) — task **1.2b** therefore still gates a **known-missing** prerequisite, not merely a
  check whose outcome is unknown. This slice **cannot be applied** until `0041_02` (or a successor
  amendment) also scopes that class — the same posture, for the same ownership reason, that `0041_04`
  takes toward its own `0041_02` gaps. The remedy is **not** to author the scoping here: doing so would
  rewrite inherited text, which *Non-goals* and success criterion 7 forbid. Note what does **not**
  dissolve the conflict: framing Rule W as this backend's realization of the single `write-document`
  inside one core `commit` (which *design.md* §1 states, and which is the right framing) still leaves
  the "in the same write" class's wording unconditional — the substitute contract preserves *ordering*,
  not *single-write co-location*.
- **Cross-slice drift.** Five slices are being planned concurrently. Tasks 1.1–1.5 — including **1.2c**,
  which gates both capability flags and the non-tracking backend's edge-edit refusal — are STOP-gated
  precondition checks against `0041_02`'s interface, `0041_03`'s dispatch operations, and `0041_04`'s
  field mapping and capability file, so a mismatch halts rather than producing a second, divergent
  copy of a sibling's contract. In particular, if `0041_02` did **not** land the `atomic` /
  `dependencyTracking` flags, this slice's declaration has nothing to declare against and apply **stops**.

## Impact

- **Affected spec capability:** `backlog` (`openspec/specs/backlog/spec.md`) — **thirteen ADDED
  requirements, no MODIFIED section**; relocated unchanged to `0041_04`'s `backlog-github-projects`
  capability at apply time if that is where the backend capability landed (task 1.5).
- **Added:** `skills/ptp-backlog-projects-write/SKILL.md` — the substitute contract `0041_02` requires of an
  `atomic: false` backend: Rule W, Rule R, the journal, the
  status-commit invariant, the backstop refusal, the three resolved JSON-only invariants — plus a statement
  of the declared capability profile it implements.
- **Modified (declaration only):** the **registered** backend for this `backlog.system` value —
  `0041_04`'s backend store skill and/or its registry row in `skills/ptp-backlog/SKILL.md` — gains
  **`atomic: false`**. This placement is load-bearing rather than tidy: `0041_02` rules that an **omitted**
  capability declaration means **`true`**, so a declaration recorded only in the new write skill would leave
  the registered backend silent on `atomic` and the merged contract would hold this backend to the
  never-partially guarantee §0 proves impossible. `0041_04` declares `dependencyTracking: false` there and
  explicitly leaves `atomic` to this slice. Tasks 1.4a and 2.5b gate and perform it; nothing else in
  `0041_04`'s file is touched.
- **Modified (additively):** `commands/backlog-add.md` and `commands/backlog-edit.md` — the
  persistence step becomes backend-selected; every other section untouched.
- **Modified:** `README.md` (catalog + quick reference), `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` (version bump).
- **Not modified:** `skills/ptp-backlog/SKILL.md` beyond a single pointer noting that a non-atomic
  backend's write ordering lives in the new skill, plus the `atomic: false` declaration above if the registry
  row is the site task 1.4a identifies — the JSON invariant's wording is untouched either way.
  `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
  `ptp-parallel-fanout`, `ptp-backlog-run`, and `ptp-backlog-continue` are referenced, never modified.
- **No schema change.** No new entry field and no `version: 2`.
- **No new config key** — `backlog.system` is `0041_01`'s.

## Success criteria

1. Rule W's stage order and the primary-write-first / `status`-last answer each appear **exactly
   once** across the shipped plugin surface (`skills/`, `commands/`, `README.md`), with one stated
   justification. The change artifacts and the spec delta under gitignored `openspec/` state the same
   rules in specification form and are outside that scope.
2. The status-commit invariant is stated as an invariant, and `committed-partial` is shown to be
   unreachable **by derivation from the single-status-write backstop**, not asserted.
3. Every one of the six journal outcomes and **six** terminal verdicts is defined, exhaustive, and
   mutually exclusive; `skipped-identical` is never reported as `landed`; an R2-halt row is
   `not-dispatched` rather than `failed`, **including a halt on an R2 verification read that could not be
   completed**, and so is every row after the first `failed` **or `unresolved`** row; a
   first-dispatched-write failure is
   `uncommitted-partial` rather than `refused`, which is reserved for nothing-dispatched-at-all; **the two
   `uncommitted-partial` forms are disjoint rather than nested, the orphan form being selected first
   whenever W1 landed**; **only a completed ambiguous-create scan may yield `failed`**, an incomplete
   one yielding `unresolved-create`; and an **unresolved commit row** yields `unresolved-commit` rather than
   `uncommitted-partial`, whose guarantee is that no `status` write **landed** — a guarantee that holds only
   because that case is carved out.
4. A simulated failure at each injectable stage — W1, W2, W3-mid, and W4 for an add; W3-mid and W4 for
   an edit, W1/W2 being add-only — **plus an *ambiguous* W1 whose scan is indeterminate (add-only) and an
   *ambiguous* W4 whose verification read cannot be completed (both), **plus (b′), the W2 row `unresolved`
   rather than `failed`, which is the only case exercising the inspect-before-repair branch — for TEN cases in
   all** — yields a
   report naming exactly the landed and not-landed items
   and fields, the correct verdict (`unresolved-create` for the indeterminate ambiguous create,
   `unresolved-commit` for the unverifiable commit), and the
   correct repair path, including the add-versus-edit re-run asymmetry.
5. Rule R names the **three** merge-written fields this backend stores plus `status` as checked, records
   why `runBaseline` is
   checked despite nothing appending to it, excludes the **three** outright-set scalars **and `id`** **with the
   reason recorded**, and records **five fields as never written on this backend** rather than as excluded
   from a check — the three dependency collections (unmapped by the capability declaration) and
   `createdAt`/`updatedAt` (board-owned stamps with no writable carrier, the core's `updatedAt`-bump
   obligation being discharged by the board) — so all thirteen recognized fields are categorized in exactly
   one of the four buckets — and states the residual TOCTOU window.
6. All four guards, the transition table, the additive-only prohibitions, and
   the report obligation are **referenced** and appear nowhere in restated form — *referenced* meaning named
   by identity (a transition by `from` → `to`, a guard by number, a phase by number, an inherited clause by a
   short quote of what is being mapped) with only this slice's write-path material added; *restated* meaning
   an inherited element's own substance reproduced as if defined here (a row's trigger or performer, a
   guard's acknowledgement or refusal grounds, a phase's rules, a code's condition). The distinction is
   stated once, in `tasks.md` § *Global constraints*, and is the criterion the uniqueness sweep applies —
   without it the sweep would fail against the derivation and mapping tables the plan itself mandates.
7. `ptp-backlog`'s JSON one-write invariant is verbatim unchanged.
8. The backend's **declaration** is explicit, referenced, and **recorded where the contract reads it**: the
   new skill and the spec delta both
   state `atomic: false` and `dependencyTracking: false` against `0041_02`'s flags and both state that Rule
   W + the journal + Rule R **is** the substitute contract an `atomic: false` backend owes; and `atomic: false`
   additionally appears on the **registered** backend (task 2.5b), so `0041_02`'s omitted-means-`true` rule
   never defaults it. No artifact
   describes the atomicity gap as an unresolved cross-slice conflict, and the substitute's partial-failure
   element is recorded as satisfied **including** by the `unresolved` family, which reports an unknowable
   row's fate as unknown rather than asserting a landing it does not have.
9. **No dependency write survives anywhere in this slice's output**: `grep` of the new skill, the two
   changed command steps, and the spec delta finds no write point, no journal row, no R2 category, and no
   detection invocation for `dependsOn`, `dependencyEvidence`, or `dependencyRejected` — each appears only
   as an explicitly *not-stored-on-this-backend* citation, or inside the **request-level refusal**, which
   names them solely to state that no such field exists here.
9a. **The edge-editing request has exactly one owner and one stated outcome**: the refusal is authored here
   (`0041_02` delegating writer-command wiring), fires at the persistence step, reuses the `refused` verdict,
   adds **no** seventh verdict, **no** new journal outcome, and **no** second changed step in either command,
   and refuses a mixed request **whole**. No artifact attributes the outcome to `0041_02`.
10. `npx -y openspec validate 0041_05_github-projects-write-path --strict` passes.

## Source

Autonomous-mode `superpowers:brainstorming` output at
`openspec/changes/0041_05_github-projects-write-path/brainstorm.md`, then
`superpowers:writing-plans` feeding `tasks.md`. Planned inline as beat-3 member of
`/ptp:plan-multiple` on branch `ptp/backlog-github-projects`.

Backend constraints were **verified, not assumed**: `gh` 2.89.0, `gh project item-edit --help`
("only a single field value can be updated per invocation"), `gh project item-create --help`
(`--title` / `--body` only).

Contract source: `skills/ptp-backlog/SKILL.md` — the IO protocol and its one-write sentence, the
never-a-blind-write rule, the additive-only prohibitions, the report obligation, the eight-row
transition table and guards 1–4, and the recovery/reconciliation machinery.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_04_github-projects-read-path.
