## ADDED Requirements

### Requirement: Every backlog command routes through a named store-operations interface

The `ptp-backlog` skill SHALL define a two-level store interface, and every `/ptp:backlog*` command
SHALL reach the backlog only through it.

A **backend** SHALL supply exactly two primitives — **`read-document`** and **`write-document`** — and
no rule of the backlog contract SHALL name a third. That rule SHALL bound **which** primitives a
backend may supply and SHALL NOT be read as requiring both to have shipped before a backend may be
registered: while an epic ships a backend incrementally, a backend registering **only its
`read-document` half** SHALL be a legitimate **intermediate** state, and such a **read-only registered
backend** SHALL NOT be refused registration on the strength of this sentence. While `write-document`
is absent, `commit` SHALL **refuse non-silently**, naming the resolved backend and the unshipped
primitive, and SHALL NOT fall back to another backend or to another store.

| Primitive | Contract |
|---|---|
| `read-document` | return the stored document in the core's in-memory shape, with unrecognized data captured for preservation — or the fact that no backlog exists yet. It MAY additionally return, **alongside** the document, an ordered list of **backend-discovered problems** drawn from the fixed nine-code vocabulary, which the core merges into its own problem list and orders by the core's sort key; and it SHALL be able to return a problem from that vocabulary with **no document** where a fatal finding precludes one. It SHALL create nothing. |
| `write-document` | persist a complete in-memory document as **one** durable operation, creating the store on demand when absent, never partially — **unless** the backend declares itself non-atomic, in which case the substitute contract of *A backend declaring itself non-atomic substitutes an ordered write sequence* applies in place of that guarantee. |

`read-document`'s result SHALL therefore be **additive rather than fatal-only**. This contract **defines**
three result shapes, and each SHALL stay representable:

1. **A document, optionally with an ordered problem list** (and, where that list carries a
   serialized-body `malformed-entry`, optionally an `unavailable` mask under the bound stated below). A
   backend MAY report problems it discovered
   itself — drawn from the nine codes and from no other vocabulary — **together with** the document, which
   is what a malformed-but-readable store produces. The core SHALL keep every naming, classification,
   ordering, and writer-eligibility rule; the backend SHALL only report.
2. **No backlog exists yet** — the pre-existing result, unchanged by this addition and neither absorbed
   into shape 1 nor conflated with shape 3 or with the reserved outcome below.
3. **A problem with no document.** A fatal finding that **precludes** a document — a store that was
   obtained but cannot be interpreted into the core's shape, or one leaving no entry able to carry a
   required field — SHALL remain returnable with **no** document beside it. Admitting problems only
   *alongside* a document SHALL NOT be read as absorbing this shape: doing so would leave those findings
   with no representable result at all.

A **fourth** shape — the reserved, document-less **unreachable-store** outcome — is **reserved rather than
defined** by this contract and is stated below.

A backend reporting a `malformed-entry` it discovered on an entry's own serialized body MAY additionally
carry, out of `read-document` and alongside the document, an **`unavailable` mask** — an enumeration
**naming the affected entries and the affected fields**. The mask SHALL be a statement about which
fields could not be read; it SHALL NOT be a substituted field **value** in the document, so the document
stays shape-identical over the slots the backend materializes to what any other backend produces and the
core validator runs unchanged. A masked field SHALL be **rendered** as unavailable — the view's entries
table and its attention section included — and SHALL NOT be defaulted to its schema empty value, since an
empty value asserts an absence the store did not report. This contract SHALL state no core-side
derivation-exclusion rule for a masked field: the mask governs **rendering**, and a backend whose masked
fields feed a core derivation SHALL be the one to state what that derivation does instead.

A mask SHALL be carried **only** as a consequence of a `malformed-entry` the backend reported for that
entry's own serialized body, and SHALL NOT be carried for a field a read merely did not obtain for any
other reason. A field state nothing reported would be a second, unreported field state outside the
nine-code vocabulary — the very thing the mask is bounded to avoid — so a backend needing to express one
SHALL report the problem that grounds it or express nothing.

This interface SHALL define exactly two backend **capabilities** and no third, and the core SHALL scope its
capability-dependent rules to a backend's declarations of them rather than restating those rules per
backend. A backend SHALL be free to **declare** either capability explicitly or to omit it; an omitted
declaration SHALL mean `true`, so an explicit declaration is required only of a backend that differs from
the default. The two capabilities are:

| Capability | Values | Governs |
|---|---|---|
| `dependencyTracking` | `true` / `false` | whether the backend stores the three dependency fields, whether dependency detection is ever invoked against it, and which `ready-set` definition applies |
| `atomic` | `true` / `false` | whether `write-document`'s one-durable-operation guarantee holds as written, or the non-atomic substitute contract applies |

Both SHALL be **capabilities of the backend and SHALL NOT be user configuration**: each backend SHALL
state whatever declarations it makes in its own skill, and this contract SHALL add no configuration
parameter, no override, and no per-invocation token for either. Per the omission rule above, a backend
that declares neither SHALL be held to `dependencyTracking: true` and `atomic: true`, so the guarantees
above hold as written for any backend that does not declare otherwise — silence SHALL never be read as
claiming an exemption. The `local-files` backend SHALL nonetheless declare **`dependencyTracking: true`**
and **`atomic: true`** explicitly rather than relying on the omission default, so its regime is readable
without inference; neither declaration changes anything about it. This requirement SHALL be where those two
values are **established**; wherever another requirement names them it SHALL be citing that established
fact in order to state its own rule's scope, and SHALL NOT be setting them independently.

**A backend MAY additionally declare a timestamp field store-maintained.** Where the carrier of
`updatedAt` — or of another timestamp field — is **maintained by the store itself** and that store accepts
no application-supplied value for it, the backend SHALL be permitted to declare that field
**store-maintained** in its own skill. This SHALL be a **capability note, not a third capability**: it
SHALL add no row to the table above, no configuration parameter, no override, and no rule scoped to its
absence, and the exactly-two-capabilities rule SHALL stand. Where a backend declares it:

- the core's obligation to bump `updatedAt` on the entries an operation actually changed SHALL be
  **discharged by the store's own timestamping** rather than by the write operation;
- the discharge SHALL cover **every point at which a writer would otherwise supply a value for that
  field**, the **initial** stamp on a newly composed entry included, not the later bump alone. Where another
  `backlog`-capability requirement obliges a writer to **set** that field — such as `/ptp:backlog-add`
  composing a new entry with `createdAt` and `updatedAt` set to the same current UTC instant — that
  obligation SHALL be read as satisfied by the store's own stamp on a backend that declares the field
  store-maintained, and the writer SHALL supply no value for it and SHALL NOT be non-conformant on that
  account. Stating the discharge for the bump alone would leave such a backend unable to satisfy an
  entry-composition rule it has no setter for, which is the core-rule-false-under-a-registered-backend
  failure this interface exists to prevent;
- a writer that sends no value for that field SHALL NOT be held to have written **partially** on that
  account, the field being persisted **by the store** rather than by the writer, and no validation problem
  SHALL be reported on the strength of the writer not having sent it;
- the discharge SHALL cover **setting** that field and nothing else: reading it, validating its shape, and
  every other core rule SHALL be owed in full.

`local-files` SHALL declare no field store-maintained — its write path sets `updatedAt` explicitly — and
SHALL be unaffected by this note.

The three `read-document` result shapes stated above SHALL be the outcomes this contract **defines**. A
backend for which **failure to
reach its store at all** is a routine mode SHALL report that failure as the **fourth, distinct**
**unreachable-store** outcome named above — distinct from "no backlog exists yet", distinct from every
validation problem (a validation problem being by definition a statement about a document that **was**
read), distinct from the document-less fatal problem of shape 3, and carrying **no document**. That reporting obligation SHALL attach **per primitive**: it SHALL bind each of
`read-document` and `write-document` that the backend actually supplies, and SHALL impose nothing through
a primitive the backend does not supply — so a **read-only registered backend** discharges it through
`read-document` alone, `commit`'s non-silent refusal standing in for the write direction until that
backend's `write-document` ships. This contract **reserves** the outcome and SHALL NOT define its conditions, its reporting,
or its recovery: those belong to the backend that has the failure mode.

What the absence of a document SHALL and SHALL NOT withhold is stated exactly, because an
unreachable-store outcome is a **mask over what a document would have supplied** and not a blanket
suppression:

- **Nothing SHALL be fabricated in the document's place.** No empty backlog, no empty entry list, no
  empty field, and no guessed version SHALL stand in for a document that was not obtained; an
  unreachable store SHALL NOT render as an empty backlog, which a user would act on.
- **Every computation defined over the document's content SHALL be withheld**, and withheld rather than
  answered: no entries rendered, no ready set computed, no id allocated, and no next id offered, because
  each of those is a statement about contents that were never read.
- **Nothing that does not depend on the document's content SHALL be suppressed on this account.** The
  resolved store's identity, the outcome's own diagnostic detail, any preflight verdict already
  established, and the recommendation to the user SHALL still be reported — withholding them would
  fabricate an absence of a different kind.

The `local-files` backend SHALL NOT be required to adopt the outcome: this contract leaves filesystem
**access** failures (permission denied, IO error, unavailable volume) exactly as unspecified as they are
today, because specifying them would change `local-files` behavior, which this contract SHALL NOT do.

The **core** SHALL define exactly these four operations, once, over those primitives:

| Operation | Kind | Contract |
|---|---|---|
| `load` | read | `read-document`, then validation → the document, its ordered problem list (the core's own problems merged with any the backend reported), and any `unavailable` mask the backend carried — **or**, where `read-document` returned **no document**, that document-less result **propagated** to the caller unchanged, per the propagation rule below. Every command's first store act. |
| `allocate-id` | read | the `BK-NNNN` allocation rule, as a pure function of the loaded document, with no persisted counter in any backend. |
| `ready-set` | read | under `dependencyTracking: true`, the ready-set predicate and its deterministic order, reading only materialized fields; under `dependencyTracking: false`, the redefinition stated in *A backend declaring no dependency tracking …* below. |
| `commit` | write | re-`load` immediately before modifying, apply the in-memory modification, bump `updatedAt` only on entries the operation actually changed — **or**, on a backend declaring that stamp **store-maintained** per the capability notes above, leave it to the store's own timestamping — then perform exactly one `write-document`. |

**`load` SHALL propagate every document-less `read-document` result** rather than substitute a document
for it. Every `/ptp:backlog*` command reaches the store only through `load`, so a result `load` cannot
carry is a result no consumer can be given. There are **two** such results — the document-less **fatal
problem** of shape 3 above, and the reserved **unreachable-store** outcome — and for **either** `load`
SHALL: perform **no** validation and **no** computation; pass the result to its caller **as it stands**,
inventing no placeholder document and no empty backlog; and expose it as a result **distinct** from both
"the document plus its problem list" (shape 1) and "no backlog exists yet" (shape 2). The two document-less results SHALL
also stay distinguishable **from each other**, a fatal problem carrying a problem code from the
vocabulary while the unreachable-store outcome carries the backend's own reachability detail. The
conditions raising either SHALL stay the resolved backend's; only the propagation SHALL be the core's.

Durable backlog writes SHALL be exactly these six named write points, each performing exactly one
`commit`:

| # | Write point | Performer | Records |
|---|---|---|---|
| 1 | `add-entry` | `/ptp:backlog-add` | the new entry and every accepted detection edge with its evidence |
| 2 | `edit-entry` | `/ptp:backlog-edit` | the user's field, edge, or status edit, any re-detected edges, and any settlement with its `runBaseline` clear |
| 3 | `take-epic` | `/ptp:backlog-run` | `status: in-progress` and `runBaseline` together, before the epic's work |
| 4 | `record-links` | `/ptp:backlog-run` | `changeEpics` and `attributionWarnings`, merged never replaced, while the status stays `in-progress` |
| 5 | `settle-run` | `/ptp:backlog-run` | the terminal `done` or `blocked` status, the `notes` line on a halt, and the runner's only `runBaseline` clear |
| 6 | `resume-done` | `/ptp:backlog-continue` | the guard-4 `blocked` → `done` transition, retaining `changeEpics` and clearing `runBaseline` |

The enumeration SHALL be closed: a seventh durable backlog write SHALL be a change to this contract
rather than an implementation of it. The interface SHALL NOT alter any field-level rule of the six
writes, which remain owned by `ptp-backlog-run` (write points 3–5), `ptp-backlog-continue` (write
point 6), and the two writer commands (write points 1–2).

#### Scenario: A command reads the backlog

- **WHEN** any `/ptp:backlog*` command needs the backlog's contents
- **THEN** it **reaches** the backlog through the `load` store operation rather than through a path, a
  file format, or a transport of its own, and receives the document together with its ordered problem
  list. A command MAY still **display** the resolved store's identity to the user — the `local-files`
  backend's `openspec/backlog.json` today — provided the displayed value is the resolved backend's fact
  and not a location the command owns or reads through.

#### Scenario: A writer performs exactly one durable write

- **WHEN** `/ptp:backlog-add` creates an entry and dependency detection accepts two reverse edges onto
  other entries, against a backend declaring `atomic: true`
- **THEN** the entry, both edges, and both evidence lines are persisted by a single `add-entry`
  `commit`, and no intermediate state exists in which the entry is stored without its edges — the
  one-`commit` count holding under either declaration while the no-intermediate-state guarantee is what
  a backend declaring `atomic: false` substitutes its ordered sequence and partial-failure report for

#### Scenario: A backend implements two primitives, not four operations

- **WHEN** a new backlog backend is introduced with both of its primitives shipped
- **THEN** it supplies `read-document` and `write-document` and no third primitive, either declares
  `dependencyTracking` and `atomic` explicitly or omits either under the defaulting rule, and inherits
  `load`, `allocate-id`, `ready-set`, and `commit` from the core unchanged

#### Scenario: A backend registering only its read half is a legitimate intermediate state

- **WHEN** an epic ships a backend incrementally and registers it while only its `read-document` half
  exists
- **THEN** the registration stands — the exactly-two-primitives rule bounding which primitives a backend
  may supply rather than requiring both to have shipped — reads run through that backend normally, the
  reserved unreachable-store obligation binds `read-document` alone and imposes nothing through the absent
  primitive, and `commit` refuses non-silently, naming the backend and the unshipped `write-document`
  rather than falling back to another store

#### Scenario: A backend reports a problem it discovered itself, alongside the document

- **WHEN** a backend reads its store successfully but finds one entry's serialized body unreadable, and
  returns the document together with a `malformed-entry` it discovered and an `unavailable` mask naming
  that entry and the fields it could not read
- **THEN** the core merges that problem into its own problem list and orders the merged list by the core's
  sort key, the document is shape-identical over the slots the backend materializes with no substituted
  field value in it, and each masked field is rendered as unavailable — in the entries table and in the
  attention section alike — rather than defaulted to its schema empty value

#### Scenario: A fatal finding that precludes a document is still representable

- **WHEN** a backend obtains its store but cannot interpret it into the core's in-memory shape
- **THEN** it returns the fatal problem with **no** document, `load` propagates that document-less result
  to the caller performing no validation and no computation, and the caller receives it as a result
  distinct from both "the document plus its problem list" and "no backlog exists yet"

#### Scenario: An unreachable store is masked, never fabricated and never over-suppressed

- **WHEN** a backend for which unreachability is a routine mode cannot reach its store at all, and returns
  the reserved unreachable-store outcome carrying no document
- **THEN** `load` propagates it unchanged with no placeholder document and no empty backlog invented; no
  entry is rendered, no ready set is computed and no id is allocated, those being statements about
  contents never read; and what does not depend on the document's content — the resolved store's identity,
  the outcome's own detail, and the recommendation — is still reported rather than suppressed

#### Scenario: A backend whose store stamps updatedAt itself discharges the bump

- **WHEN** a backend declares `updatedAt` store-maintained because its store owns that stamp and accepts
  no application-supplied value, and a write point commits against it
- **THEN** the core's bump-on-changed-entries obligation is discharged by the store's own timestamping,
  the same discharge covers the **initial** stamp a writer composing a new entry would otherwise set, the
  writer having sent no value for the field is not a partial write and raises no validation problem,
  and every other core rule — reading and validating that field included — is owed in full

#### Scenario: A backend that declares nothing is held to the full guarantees

- **WHEN** a backend skill states neither capability declaration and declares no field store-maintained
- **THEN** it is read as `dependencyTracking: true` and `atomic: true`, and owes the dependency-graph
  rules, the one-durable-operation write guarantee, and the `updatedAt` bump in full

### Requirement: A backend declaring no dependency tracking is exempt from the dependency graph and redefines the ready set

The core entry model SHALL be unchanged by this requirement: **thirteen** fields, one canonical key
order, one set of empty values. There SHALL be **no second field schema** and no schema variant — the
**backend** declares which of the thirteen fields it tracks, and a `dependencyTracking: false`
declaration SHALL NOT be read as forking the schema.

For a backend declaring **`dependencyTracking: false`**:

- `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL be neither read nor written on that
  backend's entries. They SHALL be **absent from, or ignored on**, those entries, and SHALL NOT be
  defaulted to their empty values and then enforced as empty — a rule about a field the backend does not
  have would give a validator something to report and would make the field part of that backend's
  contract. The core's empty-value rule SHALL be unchanged for `dependencyTracking: true` backends.
- Dependency detection SHALL **never be invoked**. The whole five-phase detection process the backlog
  contract owns — the bounded input set, both-direction candidate proposal, the write-target filter, the
  atomic whole-candidate-set cycle check, the additive-only prohibitions, evidence as provenance, and the
  non-silent report — SHALL be a **`dependencyTracking: true`-only** process, exposed by the store
  interface as a capability-gated core process. It SHALL NOT become a fifth core operation: the
  four-operation enumeration above stays closed and detection stays where it already lives.
- The **`ready-set`** operation SHALL be **redefined** rather than filtered: the ready set SHALL be
  **the `pending` entries in ascending numeric `BK-NNNN` order**, the next one in line being the next to
  take. No dependency predicate SHALL be evaluated and no topological pass SHALL be performed, there
  being no dependency graph to read. The order SHALL remain fully deterministic.
- `/ptp:backlog-add`'s dependency-detection step SHALL be a **no-op** — no candidate proposed, no edge
  written, no evidence recorded — and `/ptp:backlog-edit`'s edge, evidence, and rejection write points
  SHALL NOT exist, there being no field for them to write. Wiring the writer commands against this gate
  belongs to the slices that ship a non-tracking backend; this contract states only that the store
  interface exposes dependency detection as a `dependencyTracking: true`-only operation that SHALL NOT be
  invoked otherwise.
- The runner's dependency-edge reconciliation and additive-reconciliation machinery SHALL likewise be
  `dependencyTracking: true`-only. The runner's three write points — `take-epic` (`status` and
  `runBaseline`), `record-links` (`changeEpics` and `attributionWarnings`), and `settle-run` (the terminal
  status) — and the `resume-done` write point SHALL be **unaffected** by either capability declaration,
  because none of them is a dependency concept.
- The `blocked` status SHALL remain generically reachable — it is a terminal-halt status, not solely a
  dependency-rejection outcome — while **no dependency-rejection mechanism SHALL set it** on such a
  backend, there being no such mechanism there.

The nine-code problem vocabulary SHALL be unchanged. Under `dependencyTracking: false` the four
graph-describing codes — `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` — SHALL be
**unreachable rather than removed**, since they are statements about a dependency graph that does not
exist; no backend SHALL introduce a code outside the vocabulary on that account. The writer-eligibility
rule SHALL be unaffected, both structural problems a writer refuses past being id-space concerns.

**This requirement is a capability scope that qualifies every other `backlog`-capability requirement
describing the dependency graph** — every dependency-detection requirement (the bounded input set,
both-direction evaluation, additive-only writes, evidence provenance, the `dependencyRejected`
consultation, the refusal onto `done` and `in-progress` targets, the atomic cycle check, and the detection
report), and the edge-settlement rules of `/ptp:backlog-edit`. Each of those SHALL be read as defining
behavior for a backend declaring `dependencyTracking: true`, and this scope SHALL be the single place that
qualification is stated rather than a clause repeated into each of them.

**Exactly three** requirements are qualified **by their own text instead**, and the prohibition above is
scoped so as not to forbid them: *The ready set and its deterministic order are defined once*, *Reading is
tolerant and writing is canonical*, and *Validation reports a fixed problem vocabulary and never repairs*.
Each states a rule that is **not** itself a dependency-graph rule — a ready-set definition, an
empty-value materialization rule, and a problem vocabulary — so a reader of any of them in isolation would
otherwise apply it unconditionally, which is the failure the remote qualification above cannot prevent.
Each therefore carries a scoping clause that **names the one sub-rule it disapplies and no more**: the
three field names whose empty-value materialization does not apply, the four code names that become
unreachable, and the `pending`-in-`BK-NNNN`-order definition that replaces the predicate.

What SHALL be stated exactly once is the **complete enumeration** of `dependencyTracking: false`
consequences — what actually happens under the declaration — which is this requirement's bulleted list. No
requirement outside this one SHALL state such a consequence unless it is also stated here, and no
requirement carrying a scoping clause SHALL enumerate more consequences than the single sub-rule its own
body governs. A fourth requirement acquiring such a clause, or any of the three widening its clause beyond
its own sub-rule, SHALL be a change to this contract rather than an application of it.

The store-operations interface requirement's capability table is **not** an instance of that enumeration
and SHALL NOT be read as one: its `Governs` column names the **areas** each declaration governs — field
storage, detection invocation, which `ready-set` definition applies — so that a reader meeting the
declaration knows where to look, and states no consequence of either value. Naming a governed area SHALL
be permitted there; stating what happens in it SHALL NOT.

#### Scenario: The ready set on a non-dependency-tracking backend is the next pending entry in id order

- **WHEN** a backend declaring `dependencyTracking: false` holds `BK-0002` (`pending`), `BK-0004`
  (`pending`), and `BK-0003` (`in-progress`), and the ready set is computed
- **THEN** the ready set is `BK-0002` then `BK-0004`, derived from status and id order alone, with no
  dependency predicate evaluated and no topological pass performed

#### Scenario: An add against a non-dependency-tracking backend proposes no edges

- **WHEN** `/ptp:backlog-add` creates an entry on a backend declaring `dependencyTracking: false`
- **THEN** dependency detection is not invoked, no candidate edge is proposed in either direction, no
  evidence is recorded, and the entry is persisted with no `dependsOn`, `dependencyEvidence`, or
  `dependencyRejected` stored

#### Scenario: The dependency fields are not defaulted-and-enforced on a non-tracking backend

- **WHEN** an entry is read from a backend declaring `dependencyTracking: false`
- **THEN** the three dependency fields are absent or ignored rather than materialized as `[]` and `{}`
  and then required to stay empty, and their absence is reported as no validation problem

#### Scenario: The runner's own write points are unaffected by the declaration

- **WHEN** `/ptp:backlog-run` takes, links, and settles an epic on a backend declaring
  `dependencyTracking: false`
- **THEN** `take-epic`, `record-links`, and `settle-run` record exactly the fields they record on any
  other backend, and only the dependency-edge reconciliation is skipped

#### Scenario: The four graph codes are unreachable rather than removed

- **WHEN** validation runs over a backlog held by a backend declaring `dependencyTracking: false`
- **THEN** the vocabulary is still the same nine codes, none of `unknown-id`, `self-edge`, `cycle`, or
  `depends-and-rejected` is ever emitted, no tenth code is introduced and none is renamed or dropped, and
  writer eligibility still turns on `duplicate-id` and a `malformed-entry` on an entry's `id` exactly as it
  does on any other backend

#### Scenario: An edit request naming a dependency edge has no write point to reach

- **WHEN** `/ptp:backlog-edit` runs against a backend declaring `dependencyTracking: false`
- **THEN** no edge, evidence, or rejection write point exists for it to reach, no re-detection is
  triggered, and every non-dependency field, status, and settlement edit the transition table allows
  behaves exactly as it does on any other backend

#### Scenario: blocked is reached and resumed with no dependency machinery involved

- **WHEN** an epic on a backend declaring `dependencyTracking: false` halts and is settled `blocked`, and
  `/ptp:backlog-continue` later resumes it to `done`
- **THEN** `blocked` was reached generically — by the halt, no dependency-rejection mechanism having set it,
  there being none on that backend — and the `resume-done` write records the guard-4 transition, retains
  `changeEpics`, and clears `runBaseline` exactly as it does on any other backend

#### Scenario: A local-files repository is unaffected

- **WHEN** any `/ptp:backlog*` command runs against the `local-files` backend
- **THEN** the backend's `dependencyTracking: true` declaration selects the two-condition ready predicate,
  its topological order, and the full five-phase detection process exactly as before this contract existed

### Requirement: A backend declaring itself non-atomic substitutes an ordered write sequence

A backend for which no atomic whole-document write exists at any layer SHALL be permitted to declare
**`atomic: false`**. Such a backend SHALL be **exempt from `write-document`'s one-durable-operation,
never-partially guarantee** and SHALL instead satisfy all four of the following:

1. **An explicit ordered write sequence** — the create or identity write first, then every remaining
   payload field, with the **`status` field write dispatched last**. No `status` write SHALL be dispatched
   until every other payload write has landed, `status` being what makes an entry observable to the ready
   set.
2. **An explicit partial-failure report** — on any failure, exactly which fields and items landed and
   which did not. A silent partial success SHALL NOT occur, and no report SHALL imply an atomicity that
   did not happen or describe the outcome as atomic, effectively atomic, or all-or-nothing. This SHALL be a
   **non-omission** rule and SHALL NOT be read as a promise of omniscience: where a field's or item's fate
   is **genuinely indeterminate** — an ambiguous dispatch whose verifying read did not resolve — the report
   SHALL name that fate as **unknown** rather than classify it as landed or not-landed, since asserting
   either would be asserting an outcome the writer does not have, which the second sentence above already
   forbids. Every fate the writer *can* settle SHALL still be named exactly, and an unknown fate SHALL be
   reported rather than omitted.
3. **A re-read-before-write rule** — a pre-dispatch snapshot plus a pre-write check on merge-written
   fields — substituting for the whole-file read-modify-write the `local-files` backend uses. This SHALL
   substitute for the **mechanism** only: the core never-a-blind-write obligation is unchanged and is
   still owed.
4. **Fail-stop only** — no compensating write, no rollback, and no cleanup write after a failure, an
   ambiguous failure being as often a lost response as a lost write.

The exemption SHALL extend to `write-document`'s **atomicity** and to nothing else: every other core
rule — the never-a-blind-write obligation, the no-locking posture, the entry model, the problem
vocabulary, id allocation, the status transition table, and the closed six-write-point enumeration — SHALL
be owed by a non-atomic backend in full. The declared exception SHALL NOT be read as weakening the
guarantee for any backend that does not declare it.

This contract SHALL define the **shape** of the substitute and SHALL NOT author it: the ordered
sequence's stages, the snapshot's and check's mechanics, the report's fields, and every transport concern
belong to the backend that declares the exception. Any backend satisfying all four obligations above SHALL
be a legitimate realization of this requirement, and the number of declaring backends SHALL NOT be
constrained by it. (`0041_05_github-projects-write-path` is this exception's first consumer, and its
ordered sequence, partial-failure report, pre-dispatch snapshot with pre-write check, and fail-stop
posture satisfy the four obligations — recorded as the worked example this shape was checked against, not
as a limit on who may declare it.)

#### Scenario: A non-atomic backend writes status last

- **WHEN** a backend declaring `atomic: false` persists an entry whose payload spans several fields
- **THEN** the create or identity write is dispatched first, every other payload field next, and the
  `status` write only after every one of them has landed

#### Scenario: A partial failure is reported field by field

- **WHEN** a write in a non-atomic backend's ordered sequence fails partway through
- **THEN** the operation fail-stops, reports exactly which fields and items landed and which did not —
  naming as **unknown** any whose fate it genuinely could not determine, rather than classifying it either
  way or omitting it — attempts no compensating write, no rollback, and no cleanup write, and describes the
  outcome as neither atomic nor all-or-nothing

#### Scenario: The never-a-blind-write obligation is still owed, by a different mechanism

- **WHEN** a backend declaring `atomic: false` performs any of the six write points
- **THEN** it re-reads before writing — taking a pre-dispatch snapshot and performing a pre-write check on
  its merge-written fields — so the core never-a-blind-write obligation is satisfied by that mechanism in
  place of a whole-file read-modify-write, and the exemption is read as covering atomicity only rather than
  as excusing a blind write

#### Scenario: local-files keeps the full atomic guarantee

- **WHEN** any of the six write points commits under the `local-files` backend
- **THEN** the complete document is persisted in one durable whole-file operation exactly as before,
  the backend's `atomic: true` declaration making the exception inapplicable to it

### Requirement: The backlog backend is resolved once per invocation from a single registry

Every `/ptp:backlog*` command SHALL resolve `backlog.system` **once per invocation, before its first
store operation**, using the resolution the `backlog.system` configuration contract defines — which
this contract SHALL cite and SHALL NOT restate.

The resolved value SHALL be mapped to a backend through a single backend registry table held by
`ptp-backlog`:

| Resolved `backlog.system` | Backend skill |
|---|---|
| `local-files` | `ptp-backlog-store-local-files` |

That table SHALL be the only place in the repository that maps a `backlog.system` value to an
implementation. No command file SHALL name a backend, and no skill SHALL name a backend except
`ptp-backlog` in that registry table and a backend skill identifying **itself** — a backend skill SHALL
be permitted to state which `backlog.system` value it implements, since a contract that could not name
itself would be unusable. Naming a backend anywhere else, including one skill naming another, SHALL NOT
occur.

Every store operation of an invocation SHALL be bound to the single backend resolved at its start.
Re-resolution mid-invocation SHALL NOT occur, so a command SHALL NOT read through one backend and
write through another.

A resolved value with **no registered backend** SHALL cause a **non-silent refusal** naming the
resolved value and every registered backend, and SHALL perform **no read and no write**. Falling back
to a registered backend SHALL NOT occur.

Backend resolution SHALL be read-only: it SHALL touch no store, create no file, and run no git
command.

**This requirement is a precondition that qualifies every other `backlog`-capability requirement
describing a `/ptp:backlog*` command's behavior** — the `/ptp:backlog` view, `/ptp:backlog-add`,
`/ptp:backlog-edit`, the runner, and the resume path. Each of those SHALL be read as defining behavior for
an invocation whose resolved `backlog.system` names a **registered** backend; when it does not, the
non-silent refusal above pre-empts them and the command renders **no backlog content** — the refusal
message itself, naming the resolved value and every registered backend, being what it does render — and
reads nothing and writes nothing. Those requirements SHALL NOT be read as asserting that a command proceeds regardless of the
resolved value, and this precondition SHALL be the single place that qualification is stated rather than a
clause repeated into each of them.

#### Scenario: An unconfigured repository resolves to the local-files backend

- **WHEN** a repository sets no `backlog.system` value in any config layer, the configuration contract
  therefore resolves the value to `local-files`, and any `/ptp:backlog*` command runs
- **THEN** the registry selects the backend it lists for `local-files` and the command behaves exactly as it
  did before this contract existed — this contract asserting only that the registry is what maps the value,
  never re-establishing the pairing here and never asserting which value the configuration contract
  defaults to

#### Scenario: A value with no registered backend is refused, never silently defaulted

- **WHEN** `backlog.system` resolves to a value the registry does not list
- **THEN** the command refuses, naming the resolved value and every registered backend, and reads
  nothing and writes nothing

#### Scenario: One invocation uses one backend throughout

- **WHEN** a writer command loads the backlog, allocates an id, and commits
- **THEN** all three operations use the backend resolved before the load, with no re-resolution
  between them

## MODIFIED Requirements

### Requirement: A single canonical skill owns the backlog file contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's
**storage-independent semantics** — the entry model, the validation vocabulary, `BK-NNNN` id
allocation, the ready-set definition, dependency detection, the status transition table and its
guards, and the recovery and reconciliation machinery — together with the **store-operations
interface** every `/ptp:backlog*` command routes through, the **two backend capability declarations**
(`dependencyTracking`, `atomic`) its capability-dependent rules are scoped to, and the **single
backend-resolution seam** that selects a backend. It SHALL remain the only skill backlog commands invoke, following the same
single-source-of-truth pattern as `ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer
gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout` (fan-out safety). Commands SHALL
reference this skill rather than restating any part of the contract.

Storage-specific rules — where the backlog is stored, how it is serialized, and how it is read and
written — SHALL be owned by the **resolved backend** rather than by the core, and SHALL be stated in
exactly one backend skill each. The system SHALL provide `ptp-backlog-store-local-files` — **the backend
the registry selects for `local-files`**, that registry being the only place the mapping is established —
owning a **project-scoped plain data file** at `openspec/backlog.json` — one
backlog per repository — the document envelope and its
version gate, the tolerant-read and canonical-write serialization with unrecognized-key preservation,
the whole-file read-modify-write IO protocol with on-demand creation, and the conditions that raise
the vocabulary's three fatal problem codes, and **carrying its own two capability declarations** — whose
values are stated once, by the store-operations interface requirement, and SHALL NOT be restated here.
That backend SHALL own no semantics.

Three obligations SHALL remain in the core although they concern writing, because every backend owes
them: `updatedAt` being bumped only on entries an operation actually changed — **discharged by the
store's own timestamping** on a backend that declares that stamp store-maintained, as the
store-operations interface requirement states once; the never-a-blind-write
rule requiring a writer to re-read immediately before modifying; and the no-locking posture under
which concurrent writers stay out of scope.

The backlog SHALL NOT be an OpenSpec artifact under any backend: the OpenSpec CLI SHALL NOT read,
validate, list, or archive it, and no ptp command SHALL treat it as a change artifact.

Whether the backlog is tracked by version control SHALL remain the host repository's decision. ptp
SHALL NOT add, modify, or remove any `.gitignore` or `.gitattributes` rule covering the resolved
backend's store, in either direction. Consequently no part of the backlog contract SHALL rely on
version control as a recovery mechanism for a lost or overwritten backlog write, under any backend.

The skill SHALL NOT modify `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`,
`ptp-codex-mode`, `ptp-parallel-fanout`, or `ptp-config`, and SHALL add no configuration parameter and
no per-invocation token.

#### Scenario: A command needs the schema or the validation rules

- **WHEN** a ptp command needs the backlog's field set, id-allocation rule, validation problem codes,
  ready-set definition, transition table, or store operations
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: A command needs the storage location or the serialization rules

- **WHEN** a ptp command needs where the backlog lives, how it serializes, or how it is read and
  written
- **THEN** it reaches them through `ptp-backlog`'s store operations and the backend its registry
  resolves, and neither the command nor the core states them itself

#### Scenario: Ignore rules are left to the host repository

- **WHEN** a repository's `.gitignore` causes the `local-files` backend's `openspec/backlog.json` to
  be untracked
- **THEN** ptp neither edits that rule nor warns the backlog is unsafe, and no backlog operation
  depends on version control to recover a lost write

#### Scenario: The backlog is not an OpenSpec artifact

- **WHEN** `openspec list`, `openspec list --specs`, `openspec validate`, or `openspec archive` runs in
  a repository holding a backlog under any backend
- **THEN** the backlog is neither read, reported, validated, nor archived by the OpenSpec CLI, and no
  ptp command treats it as a change artifact

### Requirement: Reading is tolerant and writing is canonical

Reading the backlog SHALL be tolerant so a hand-edited store stays readable. Exactly three entry
fields — `id`, `title`, and `status` — SHALL be required; every other recognized field MAY be absent
and SHALL be supplied **in memory only** with its empty value (`""` for strings, `[]` for arrays, `{}`
for objects, `null` for `runBaseline`, `createdAt`, and `updatedAt`). An absent required field SHALL be
reported as a validation problem and SHALL NOT be defaulted.

A present field of the wrong type, an out-of-enum `status`, or a malformed `id`, `attribution`, or
change-epic prefix SHALL be reported as a validation problem and SHALL NOT be coerced to a valid value.

Those tolerant-read obligations SHALL belong to the **core** entry model and SHALL hold under every
backend, with one capability scope: on a backend declaring **`dependencyTracking: false`** the three
dependency fields (`dependsOn`, `dependencyEvidence`, `dependencyRejected`) are neither read nor written
at all, so the empty-value materialization above SHALL NOT apply to them and their absence SHALL NOT be
reported — as the *A backend declaring no dependency tracking …* requirement states once. The thirteen-field
entry model itself SHALL be unchanged, there being no second schema. `updatedAt` SHALL be bumped only on
entries the operation actually changed, never on untouched entries — a core obligation of the `commit`
operation under every backend, satisfied by the **store's own timestamping** on a backend declaring that
stamp store-maintained, as the store-operations interface requirement states once.

The **serialization** rules below SHALL be owned by the resolved backend rather than by the core, and
the `local-files` backend SHALL state them as follows. That enumeration SHALL NOT be read as exhaustive
of the backend's serialization contract: the backend SHALL additionally carry, unchanged, every
finer-grained serialization rule the backlog skill already states — including the unrecognized-key scope
**within a `changeEpics` element** and the rule that a malformed identifier-bearing **container** is
emitted verbatim and unsorted — none of which this relocation alters.

Every rule from here to the end of this requirement SHALL be a rule of the **`local-files` backend**, not a
core rule binding every backend: they describe how that backend serializes its JSON document, so a backend
that stores no such document — including a `dependencyTracking: false` backend, which has no dependency
fields to emit or sort — is bound by none of them and owes its own serialization contract instead. The core
entry-model obligations above are the cross-backend half of this requirement; these are not.

Writing SHALL be canonical, so that the same logical state always serializes to the same bytes: every
recognized field emitted in the canonical key order including empty ones; `epics` sorted by ascending
**numeric** id; `dependsOn`, `dependencyRejected`, `attributionWarnings`, and a non-null `runBaseline`
sorted ascending numerically; `changeEpics` sorted by ascending numeric change-epic `id`;
`dependencyEvidence` keys emitted in `dependsOn` order, with any remaining key (one naming a known
entry that is not a `dependsOn` target) following them in ascending numeric id order.

Because a writer may proceed past a `malformed-entry` on a non-`id` field, an identifier with no
numeric part MAY reach serialization in any identifier-bearing collection — the id arrays
(`dependsOn`, `dependencyRejected`, `attributionWarnings`, `runBaseline`), the `dependencyEvidence`
**keys**, and the `changeEpics` elements' `id`. In every one of them numeric ordering SHALL apply to
the well-formed values only; every malformed value SHALL be preserved as-is and emitted **after** them,
ordered ascending by Unicode code point, so the ordering is total and the offending value is neither
dropped nor coerced.

Serialization SHALL further use two-space indentation; a single trailing newline; LF line endings;
UTF-8 without a BOM.

Keys the schema does not recognize — at the top level or within an entry — SHALL be **preserved**
through a read-modify-write, with their key names and their complete values (nested structure included)
intact. They SHALL be emitted after the recognized keys, ordered ascending lexicographically by key
name so the output stays byte-stable. They SHALL NOT be dropped and SHALL NOT be reported as a
validation problem. Within an unknown value the structure SHALL be emitted as read — nested object keys
SHALL retain their original order and SHALL NOT be re-sorted, since reordering data whose semantics
this version does not know is itself a mutation. The byte-identity guarantee above SHALL therefore be
understood to range over the recognized schema and the unknown keys' **placement** — not over an
unknown value's internal ordering, which is inherited from the file rather than imposed. Preservation
SHALL be of the data, not of the file's lexical form: because the document is reserialized canonically,
original whitespace, indentation, and key placement are not retained.

The relocation of these serialization rules from the core to the `local-files` backend SHALL change no
rule's content, so a repository resolving `backlog.system` to `local-files` SHALL produce
byte-identical output to the output produced before the relocation.

#### Scenario: An entry omitting optional fields is read without complaint

- **WHEN** an entry on a backend declaring `dependencyTracking: true` supplies only `id`, `title`, and
  `status`
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and creates or modifies nothing — and on a backend declaring
  `dependencyTracking: false` the same holds for every recognized field **except** the three dependency
  fields, which are not materialized at all

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry omits `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default
  status is assumed for it

#### Scenario: An unrecognized key survives a read-modify-write

- **WHEN** a writer reads a `local-files` backlog containing a key the schema does not recognize,
  modifies an unrelated entry, and writes it back
- **THEN** the unrecognized key is present in the written file with its original value

#### Scenario: The local-files backend's output is unchanged by the split

- **WHEN** the same logical backlog state — including an unrecognized key at the top level, inside an
  entry, and inside a `changeEpics` element, plus one malformed identifier — is serialized under the
  `local-files` backend
- **THEN** the bytes are identical to those the pre-split canonical-write rules produced, including
  field order, sort order, the malformed identifier's placement, indentation, and the single trailing
  newline

### Requirement: The schema version gate refuses in both directions

The `local-files` backend SHALL gate on its document's top-level `version`. A `version` of `1` SHALL be
read and written normally. A `version` that is an integer greater than the supported version SHALL
cause both reads and writes to **refuse**, reporting the found version and the supported one. A
`version` that is absent, non-integer, or less than 1 SHALL be reported as a malformed file, and writes
SHALL refuse.

Refusing to **write** a greater-versioned file SHALL be required rather than optional: a tolerant read
followed by a canonical write would discard every field the newer version introduced, and
unrecognized-key preservation cannot be relied upon to survive a restructured or renamed field.

The gate SHALL be owned by the backend rather than by the core, because it is keyed on a field of the
backend's own document envelope. A backend whose store carries no such envelope SHALL define its own
compatibility gate and SHALL report its failures through the same fixed problem vocabulary.

#### Scenario: A file from a newer ptp is refused rather than downgraded

- **WHEN** the `local-files` backend's `openspec/backlog.json` carries `version: 2` and any backlog
  command runs
- **THEN** the command refuses, naming the found version and the supported version, and the file is
  neither rewritten nor partially read into a downgraded form

### Requirement: Whole-file read-modify-write IO with on-demand creation and no repair-by-rewrite

The `local-files` backend SHALL implement `read-document` and `write-document` as whole-file
read-modify-write with no partial writes: the complete serialized document is assembled in memory and
written in **one** operation.

An **absent** file SHALL be read as the in-memory empty backlog `{ "version": 1, "epics": [] }`
**without being created on disk**, and `read-document` SHALL report that no backlog exists yet. The
file SHALL be created **on demand** by the first `write-document`, in the same write that records that
write's content; an empty backlog file SHALL NOT be created as a separate step, and no read SHALL ever
create it.

A file that is present but does not parse as JSON SHALL cause the operation to STOP, reporting the
parse failure. It SHALL NOT be overwritten, truncated, repaired, or rewritten in any way.

The never-a-blind-write obligation — a writer re-reading immediately before modifying — SHALL remain a
**core** obligation of the `commit` operation that every backend owes; the `local-files` backend SHALL
satisfy it by re-reading the whole file, and a backend declaring `atomic: false` SHALL satisfy it by the
pre-dispatch snapshot and pre-write check its substitute contract requires. The no-locking posture, under
which concurrent writers stay out of scope and the mitigation is never-a-blind-write rather than a lockfile
or version control, SHALL likewise remain a core rule owed under every capability declaration.

#### Scenario: A reader finds no backlog file

- **WHEN** a backlog read runs under the `local-files` backend in a repository with no
  `openspec/backlog.json`
- **THEN** the empty backlog is used in memory, no file is created, and the caller reports that no
  backlog exists yet

#### Scenario: An unparseable backlog file is never overwritten

- **WHEN** `openspec/backlog.json` exists but is not valid JSON
- **THEN** the operation STOPs reporting the parse failure, and the file's bytes are left unchanged

#### Scenario: A writer never carries a stale document across an operation

- **WHEN** any of the six write points commits
- **THEN** it re-loads the backlog immediately before modifying it, per the core's
  never-a-blind-write rule, rather than reusing a document read earlier in the invocation

### Requirement: Backlog ids are backlog-native, file-derived, and outside the selector grammar

Backlog ids SHALL be backlog-native identifiers of the form `BK-` followed by a zero-padded decimal
integer of **minimum** width four (`BK-0001`, `BK-0042`, `BK-10000`). The prefix SHALL be fixed and
uppercase, and ids SHALL be case-sensitive.

The next id SHALL be allocated as the maximum numeric part of every id present in the backlog plus one,
formatted to at least four digits, counting **every** entry regardless of status — including `done` and
`cancelled` entries. An absent or empty backlog SHALL allocate `BK-0001`. Allocation SHALL be a pure
function of the **store's** current contents and SHALL NOT rely on any persisted counter, manifest, or
other state, under any backend.

All ordering over backlog ids SHALL be **numeric**, never lexicographic.

Backlog ids SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar, and
`ptp-change-selector` SHALL NOT be modified to read the backlog. Backlog ids SHALL NOT reserve ptp
change-epic numbers.

#### Scenario: The next id is derived from the store including terminal entries

- **WHEN** the backlog holds `BK-0001` (status `done`), `BK-0002` (status `cancelled`), and `BK-0003`
  (status `pending`), and a new id is allocated
- **THEN** the allocated id is `BK-0004`

#### Scenario: Ids sort numerically, not lexicographically

- **WHEN** a backlog holds `BK-0002` and `BK-10000` and entries are placed in canonical order
- **THEN** `BK-0002` precedes `BK-10000`

#### Scenario: The change selector is untouched by backlog ids

- **WHEN** a user supplies `epic:BK-0001` to any ptp command that resolves a change selector
- **THEN** the selector grammar does not recognize it as a backlog reference, and
  `ptp-change-selector`'s filesystem-derived epic allocation is unaffected by the backlog's contents

### Requirement: Validation reports a fixed problem vocabulary and never repairs

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

The problem **names**, their **class**, their **emission order**, and the writer-eligibility rule below
SHALL be owned by the core and SHALL be identical under every backend. The **conditions** that raise
the three **fatal** codes SHALL be supplied by the resolved backend, which maps its own **format and
compatibility** failures onto those names; no backend SHALL introduce a **validation problem code**
outside this vocabulary.

A backend MAY additionally **report problems it discovered itself** — through `read-document`, drawn from
these nine codes and from no other vocabulary, and **not restricted to the three fatal ones**: a
serialization fact with no core analog, such as an entry body that will not parse, is discoverable only by
the backend and cannot be derived by the core validator from the produced document. The core SHALL
**merge** any such problem into its own problem list and order the merged list by the core's sort key, and
SHALL keep every naming, classification, emission-order, and writer-eligibility rule. A backend SHALL
report only; it SHALL NOT reclassify a code, reorder the list, or alter writer eligibility.

The vocabulary SHALL stay nine codes under every capability declaration. On a backend declaring
**`dependencyTracking: false`** the four graph-describing codes — `unknown-id`, `self-edge`, `cycle`, and
`depends-and-rejected` — SHALL be **unreachable rather than removed**, there being no dependency graph for
them to describe, and no code SHALL be added or renamed on that account. The writer-eligibility rule below
SHALL be unaffected by either declaration, both structural problems a writer refuses past being id-space
concerns.

The three fatal codes SHALL describe a stored document that was **obtained and then found unusable**. A
backend's failure to obtain the document at all SHALL NOT be reported as one of them, because a
validation problem is by definition a statement about a document that was read; such a failure SHALL
instead be the reserved, document-less **unreachable-store** outcome the store-operations interface above
reserves for it, reported through each primitive the backend actually supplies. This contract SHALL define no conditions for that outcome; a backend for
which unreachability is a routine mode SHALL define them rather than misreport the failure under a fatal
code. Under `local-files` an absent file is "no backlog yet" and a file that is present but does not parse
is `unparseable-file`; a file that cannot be **accessed** at all is unspecified here, exactly as it is
today, and SHALL NOT be reported under a fatal code on the strength of this contract.

It SHALL report each of these problems under exactly these codes:

| Code | Class | Condition |
|---|---|---|
| `unparseable-file` | fatal | the resolved backend's stored document cannot be parsed into the core's in-memory shape — for `local-files`, the file is not valid JSON |
| `unsupported-version` | fatal | the resolved backend's compatibility gate rejects the stored document as newer than the supported version — for `local-files`, `version` is an integer greater than the supported version |
| `malformed-file` | fatal | the resolved backend's stored document parses but does not carry a usable envelope — for `local-files`, the document is not an object, or `version` is absent / non-integer / less than 1, or `epics` is absent or not an array |
| `duplicate-id` | structural | the same `id` appears on more than one entry |
| `malformed-entry` | structural | a required field is absent, a field has the wrong type, `title` is present but empty, `status` is out of enum, an `id` / `attribution` / change-epic prefix is malformed, a `dependencyEvidence` value contains a line break, a non-null `createdAt` / `updatedAt` is not an ISO-8601 UTC instant, or a `changeEpics` `id` is duplicated within the entry — **plus any condition the resolved backend reports** under this code |
| `unknown-id` | structural | an id in `dependsOn`, `dependencyRejected`, or a `dependencyEvidence` key names no entry in the backlog |
| `self-edge` | structural | an entry's `dependsOn` contains its own id |
| `cycle` | structural | the `dependsOn` graph contains a cycle |
| `depends-and-rejected` | structural | an id appears in **both** `dependsOn` and `dependencyRejected` on the same entry |

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered, no ready set is
computed, and no id is allocated. A **structural** problem SHALL leave individual entries renderable
while making the dependency graph or the id space untrustworthy.

A writer SHALL refuse to write past any **fatal** problem, and past exactly two structural problems — a
`malformed-entry` on an entry's **`id`**, and `duplicate-id` — because canonical numeric ordering and
`BK-NNNN` allocation are both undefined over an id that will not parse or that names two entries. A
writer SHALL NOT refuse over the remaining structural problems (`unknown-id`, `self-edge`, `cycle`,
`depends-and-rejected`, and a `malformed-entry` on any non-`id` field): those describe the dependency
graph, which a write neither reorders nor resolves, and refusing there would make a defective backlog
unrepairable through ptp.

Cycles SHALL be detected over the whole backlog's `dependsOn` edge set, reported as an ordered id path
that begins and ends at the same id, with edges pointing at unknown ids excluded from the search so that
one dangling edge cannot mask a cycle elsewhere.

`depends-and-rejected` SHALL enforce the invariant that an id may never appear in both `dependsOn` and
`dependencyRejected` on the same entry. This validator SHALL be the single place that invariant is
enforced.

#### Scenario: A dependency cycle is named rather than guessed past

- **WHEN** a backend declaring `dependencyTracking: true` holds a backlog containing `BK-0002` depending on
  `BK-0004` and `BK-0004` depending on `BK-0002`
- **THEN** a `cycle` problem is reported naming the ordered path through both ids, and no ordering is
  invented for them

#### Scenario: An id in both dependsOn and dependencyRejected is a validation error

- **WHEN** an entry on a backend declaring `dependencyTracking: true` lists `BK-0005` in both its
  `dependsOn` and its `dependencyRejected`
- **THEN** a `depends-and-rejected` problem is reported naming the entry and the id, and neither field
  is treated as winning

#### Scenario: Validation never modifies the backlog

- **WHEN** validation runs over a backlog containing any combination of problems
- **THEN** the resolved backend's store is unchanged — for `local-files`, byte for byte — and no problem
  is auto-corrected

#### Scenario: A backend maps its own format failure onto an existing fatal code

- **WHEN** the `local-files` backend finds `openspec/backlog.json` present but not valid JSON
- **THEN** it reports `unparseable-file` from the fixed vocabulary, with the parser's message and,
  when available, the line — and no tenth code is introduced

### Requirement: The ready set and its deterministic order are defined once

The `ptp-backlog` skill SHALL define the ready set and its order, and any later backlog runner SHALL
reference that definition rather than restating it. "Once" SHALL mean **once in the core** rather than
once unconditionally: the core SHALL define the ready set for each of the two `dependencyTracking`
declarations, and no backend and no runner SHALL supply a definition of its own.

The definition below SHALL be the one that applies on a backend declaring **`dependencyTracking: true`**.
On a backend declaring **`dependencyTracking: false`** the `ready-set` operation SHALL instead be the
redefinition the *A backend declaring no dependency tracking is exempt from the dependency graph and
redefines the ready set* requirement states once — the `pending` entries in ascending numeric `BK-NNNN`
order — and nothing below SHALL be read as applying there. This scoping SHALL change nothing for
`local-files`, which declares `dependencyTracking: true`.

An entry SHALL be **ready** when its `status` is `pending` and every id in its `dependsOn` names an
entry whose status is `done` **or** `cancelled`. A `cancelled` target SHALL satisfy an edge — a
cancelled epic is a decision that the work will not happen, not an obstacle. A `blocked` or
`in-progress` target SHALL NOT satisfy an edge.

The ready set SHALL be ordered topologically over `dependsOn`, tie-broken by **ascending numeric**
backlog id. No priority field SHALL exist, and ordering SHALL read only materialized fields, so that
for any given saved state of the resolved store the ready set and its order are fully deterministic.

#### Scenario: A cancelled prerequisite unblocks its dependents

- **WHEN** `BK-0002` has status `cancelled` and `BK-0003` is `pending` with `dependsOn: ["BK-0002"]`
- **THEN** `BK-0003` is in the ready set

#### Scenario: A blocked prerequisite does not unblock its dependents

- **WHEN** `BK-0002` has status `blocked` and `BK-0003` is `pending` with `dependsOn: ["BK-0002"]`
- **THEN** `BK-0003` is not in the ready set, and `BK-0002` is reported as its unmet dependency

#### Scenario: Ordering is a pure function of the saved store

- **WHEN** the ready set and its order are computed twice over an unchanged store
- **THEN** both computations produce the same entries in the same order

#### Scenario: The two definitions are both the core's

- **WHEN** the `ready-set` operation runs against any registered backend
- **THEN** the definition it applies is selected by that backend's `dependencyTracking` declaration and
  is stated in the core, with the backend supplying no ready-set rule of its own

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`commands/backlog-add.md` SHALL provide a thin `/ptp:backlog-add` entry point that takes a free-text
epic request and creates exactly one new entry in the backlog file, delegating all methodology to the
`ptp-backlog` skill. The command SHALL NOT restate the schema, the store operations or the resolved
backend's IO protocol, the id allocation algorithm, the validation rules, or the dependency-detection
contract — the semantics and the store-operations interface being owned by the `ptp-backlog` skill, and the
IO protocol by the backend its registry resolves.

The command SHALL be **autonomous**: it SHALL NOT ask the user clarifying questions, SHALL NOT use
AskUserQuestion, and SHALL NOT pause for approval. Where the request is ambiguous the command SHALL
pick the most reasonable interpretation and proceed.

In the outer session, and in this order, the command SHALL: (1) parse and strip an optional
per-invocation `model:<model>.<effort>` override token per `ptp-run-at-model`, refusing and stopping
on an invalid or duplicated candidate **before** the branch guard is evaluated and before any main
run is started; (1a) require the request text remaining after that token is stripped to be non-empty,
and otherwise STOP in the outer session — before the branch guard and before any main run — reporting
that a free-text epic request is required, since an invocation such as `/ptp:backlog-add
model:opus.high` leaves nothing to compose an entry from and the schema requires a non-empty `title`.
The command SHALL NOT invent an epic to fill an empty request; and (2) run the `ptp-branch-guard`
preamble, deriving the feature-branch name from a
≤5-kebab-word summary of the request when HEAD is the base branch, since no change id exists for a
backlog add. The remaining work SHALL run as one `ptp-run-at-model` main run at the `opus.high`
target, or at the valid `model:` override when one was supplied.

Before allocating an id or writing anything, the command SHALL read and validate the backlog **store**
through the `ptp-backlog` skill's `load` operation. When no backlog exists yet it SHALL be read as the
in-memory empty backlog and SHALL NOT be created at that point; it SHALL be created **on demand** by this
operation's write, per the resolved backend's creation rule — which on a backend declaring
**`atomic: true`**, `local-files` included, is the **single whole-file write** below, and on a backend
declaring **`atomic: false`** is the first write of the ordered sequence its substitute contract requires.

Whether a validation problem stops the add SHALL follow `0036_01`'s **writer-eligibility rule**, not a
stricter rule of this slice's own. The command SHALL STOP — naming the defect, allocating no id, and
writing nothing to the backlog file — on any **fatal** problem and on the two id-space structural
problems (`duplicate-id`, and a `malformed-entry` on an entry's `id`), because id allocation and
canonical ordering are undefined over an id that will not parse or that names two entries. It SHALL
NOT stop on the remaining structural problems — `unknown-id`, `self-edge`, `cycle`,
`depends-and-rejected`, and a `malformed-entry` on a non-`id` field — because refusing there would
make a defective backlog unrepairable through ptp. Those five SHALL be referred to collectively as
the **writer-eligible structural defects**, and that set SHALL be exactly this list wherever this change
refers to it.

When the add proceeds over a writer-eligible structural defect, it SHALL create the entry, SHALL
report the defect, and SHALL write **no** detected edge in that operation, and the report SHALL name
`/ptp:backlog-edit` as the repair path. Detection SHALL be suppressed over the whole set rather than
only over the graph-shaped members of it: an entry whose `description` or `status` will not parse is
as unusable an input to a judgment about dependencies as a dangling edge is to the graph, so no
candidate can be soundly evaluated in either case.

The STOP guarantee SHALL be scoped to the backlog file: the outer-session `ptp-branch-guard`
preamble runs before the
main run and MAY already have cut a feature branch, which is repository preparation rather than a
backlog mutation, and the command SHALL NOT be described as having left the repository untouched.

The entry SHALL be composed, **in memory and before dependency detection runs**, carrying: an id
allocated by the `ptp-backlog` skill's id allocation; a `title` that is a short derived label of
**one to eight words** — non-empty, since `0036_01` treats a present-but-empty `title` as a
`malformed-entry` and the composed entry SHALL satisfy the schema it is written under; a `description` carrying the user's request text substantively verbatim, because that text is what `/ptp:full` later receives as its free-text request; `status`
`pending`; empty `dependsOn`, `dependencyEvidence`, `dependencyRejected`, `changeEpics`, and
`attributionWarnings`; a null `runBaseline`; an empty `notes`; and `createdAt` and `updatedAt` set to
the same current UTC ISO-8601 instant. The command SHALL NOT paraphrase the request into its own
words in `description`.

Detection then runs against that composed entry, so the entry's **persisted** `dependsOn` and
`dependencyEvidence` SHALL carry whatever forward edges detection accepted — the empty values above
describe the entry as composed, not as written.

On a backend declaring **`atomic: true`** — which `local-files` declares, so this holds for it word for
word — the new entry and every edge detection accepts SHALL be persisted in **one** whole-file write, so
no intermediate state exists in which the entry is present without its detected edges.

On a backend declaring **`atomic: false`** the single-write obligation SHALL instead be satisfied by that
backend's declared **substitute contract** — the ordered write sequence with the `status` write dispatched
last, the explicit partial-failure report, re-read-before-write, and fail-stop with no compensating
writes, as *A backend declaring itself non-atomic substitutes an ordered write sequence* states once. The
add SHALL still be **exactly one** `add-entry` `commit`, the closed write-point enumeration being owed by
every backend; what the declaration changes is only whether that `commit`'s `write-document` is one
durable operation or the substitute sequence. This scoping SHALL NOT be read as permitting a silent
partial add: a sequence that fails partway SHALL report exactly which fields and items landed — naming as
**unknown** any whose fate it genuinely could not determine, as the substitute contract requires — and SHALL
NOT be described as atomic or all-or-nothing.

After reporting, the command SHALL STOP. It SHALL NOT invoke or chain `/ptp:backlog-run`,
`/ptp:plan`, `/ptp:full`, or any implementation step, SHALL NOT commit, and SHALL NOT archive.

#### Scenario: A free-text request produces one pending entry

- **WHEN** a user runs `/ptp:backlog-add "<free-text epic request>"` against a valid backlog file
- **THEN** exactly one new entry is created with an allocated id, `status: "pending"`, and a
  `description` carrying the request text substantively verbatim, and no clarifying question is asked

#### Scenario: An absent backlog file is created on demand

- **WHEN** `/ptp:backlog-add` runs and the backlog file does not exist
- **THEN** the store is created per the **resolved backend's** creation rule — under `local-files`, the
  file, exactly as before — the new entry is its first
  entry, no edges are written, and the report states that there were no other entries to compare
  against

#### Scenario: A file whose id space is undefined stops the add

- **WHEN** the backlog file is unparseable, carries an unsupported `version`, is malformed at the top
  level, holds a duplicate id, or holds an entry whose `id` itself is malformed
- **THEN** the command STOPs naming the defect, allocates no id, and writes nothing

#### Scenario: A writer-eligible structural defect does not stop the add

- **WHEN** the backlog file's id space is sound but it carries a `cycle`, a dangling `unknown-id`, a
  `self-edge`, or an id present in both `dependsOn` and `dependencyRejected`
- **THEN** the add proceeds per `0036_01`'s writer-eligibility rule — the entry is created, the defect
  is reported, no detected edge is written in that operation, and the report names `/ptp:backlog-edit`
  as the repair path

#### Scenario: A malformed non-`id` field also suppresses detection without stopping the add

- **WHEN** the backlog file's graph and id space are both sound but an existing entry carries a
  `malformed-entry` on a non-`id` field — a present-but-empty `title`, a `description` that is not a
  string, or an out-of-enum `status`
- **THEN** the add is not stopped, the entry is created, the `malformed-entry` is reported, no
  detected edge is written in that operation, and the report names `/ptp:backlog-edit` as the repair
  path — the suppression covering unusable detection **input** as well as an unusable graph

#### Scenario: An empty request refuses before the branch guard

- **WHEN** `/ptp:backlog-add` is invoked with no argument, or with an argument that is empty once a
  valid `model:` token is stripped
- **THEN** the command STOPs in the outer session before the branch guard and before any main run,
  reporting that a free-text epic request is required, and no entry is invented

#### Scenario: An invalid model token refuses before the branch guard

- **WHEN** the argument text carries a `model:`-prefixed candidate with an invalid model or effort, or
  carries more than one candidate
- **THEN** the command refuses and stops in the outer session before the branch guard is evaluated and
  before any main run is started, reporting the offending candidates

#### Scenario: The add is one whole-file write on an atomic backend

- **WHEN** `/ptp:backlog-add` creates an entry and detection accepts two reverse edges, against a backend
  declaring `atomic: true` — `local-files` among them
- **THEN** the entry, both edges, and both evidence lines are persisted in one whole-file write, exactly as
  before this scoping existed, and no intermediate state exists in which the entry is present without its
  detected edges

#### Scenario: The add on a non-atomic backend is satisfied by the substitute contract

- **WHEN** `/ptp:backlog-add` creates an entry against a backend declaring `atomic: false`
- **THEN** the add is still exactly one `add-entry` `commit`, its persistence runs that backend's ordered
  write sequence with the `status` write dispatched last, re-read-before-write is performed, a failure
  partway through fail-stops and reports exactly which fields and items landed — any genuinely
  indeterminate fate named as unknown rather than classified either way — with no compensating write,
  and the outcome is described as neither atomic nor all-or-nothing

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL accept a required first positional backlog id followed by a free-text edit
instruction, and SHALL **directly target** exactly one entry per invocation. A missing positional id,
a positional id absent from the backlog file, or more than one positional id SHALL be refused. The
refusal SHALL count **positional target ids only**: ids named inside the free-text instruction are
mutation operands — an edge edit necessarily names one — and SHALL NOT be counted as additional
targets. The only other entries an
invocation may modify are the reverse-edge write-targets of the inherited detection contract, which
land in the **same one `edit-entry` `commit`** — one whole-file write on a backend declaring
**`atomic: true`**, the ordered substitute sequence on one declaring **`atomic: false`** — and SHALL each be
named in the report. Backlog ids SHALL NOT be routed through
`ptp-change-selector`, whose `epic:` / `story:` grammar addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model` (an invalid or duplicated candidate STOPs
before the guard and before any spawn); require both a positional backlog id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer
session — before the branch guard and before any main run — reporting what is missing, mirroring
`/ptp:backlog-add`'s empty-request STOP, since an invocation such as `/ptp:backlog-edit BK-0001
model:opus.high` leaves nothing to interpret into a mutation; run the `ptp-branch-guard` preamble;
then start exactly one
`ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt states
that the main run's own branch-guard check is a no-op and that it must not launch `ptp-branch-prep`.
The main run SHALL start no further main run.

The command SHALL run the following steps in this fixed order: (1) read and validate the whole backlog
through the `ptp-backlog` skill's `load` operation and its validator, and STOP exactly where that
validator obliges a writer to STOP —
on any **fatal** problem, on `duplicate-id`, and on a `malformed-entry` on an entry's `id` — while
**proceeding** over the five **writer-eligible structural defects** (`unknown-id`, `self-edge`,
`cycle`, `depends-and-rejected`, and a `malformed-entry` on a non-`id` field), which the validator
explicitly declines to refuse over so that a defective backlog stays repairable through ptp.
`/ptp:backlog-edit` is the command that performs those repairs, so a STOP there would make them
unreachable. That set SHALL be named as `0036_02` names it rather than described as "graph-level",
since a `malformed-entry` on a non-`id` field is not a graph defect. Every
outstanding structural problem SHALL be named in the report; (2) resolve the target entry; (3) classify the instruction into a mutation set;
(4) check any requested status change against the transition table **first** — refusing a no-op
write, a row absent from the table, and every runner-only row there, naming the row and its
performer, so that an illegal request is never instead answered with an availability table it cannot
satisfy — and then apply the recovery gate whenever the target's status is `in-progress` and the
instruction would change **its status** — reconciling first when the entry is stale, and evaluating the gate on the
entry's existing holdings alone when `runBaseline` is null; an edit touching only fields or edges of
an `in-progress` entry is not recovery-gated; (5) apply the user's own
field, edge, and status edits; (6) re-run detection when applicable; (7) perform **one** `edit-entry`
`commit` carrying every mutation of the invocation, including every `runBaseline` clear;
(8) report.

Step 7's **exactly-one-write** shape SHALL be scoped to the resolved backend's `atomic` declaration. On a
backend declaring **`atomic: true`** — `local-files` included, for which this requirement therefore holds
word for word — step 7 SHALL be **one whole-file read-modify-write** carrying every mutation of the
invocation. On a backend declaring **`atomic: false`** step 7 SHALL instead be satisfied by that backend's
declared **substitute contract** — the ordered write sequence with the `status` write dispatched last,
every `runBaseline` clear and every other payload field therefore preceding the `status` commit, the
explicit partial-failure report, re-read-before-write, and fail-stop with no compensating writes, as
*A backend declaring itself non-atomic substitutes an ordered write sequence* states once. The edit SHALL
still be **exactly one** `edit-entry` `commit` and SHALL still target exactly one entry; what the
declaration changes is only whether that `commit`'s `write-document` is one durable operation or the
substitute sequence, and it SHALL NOT be read as permitting a silent partial edit.

An instruction that resolves to no recognizable mutation SHALL be refused. If any step refuses,
nothing SHALL be written to the backlog store — a refusal preceding dispatch under either declaration, so
that on an `atomic: false` backend too a refusal leaves the store unwritten; a **dispatched** sequence that
then fails partway is not a refusal and SHALL be reported by the partial-failure report rather than
described as having written nothing. That guarantee SHALL be scoped to the resolved store — under
`local-files`, `openspec/backlog.json`, where it stays literally byte-unchanged: the outer-session
`ptp-branch-guard` preamble runs before the main run and
MAY already have cut a feature branch, and the command SHALL NOT be described as having left the
repository untouched. The command SHALL be autonomous — it SHALL NOT ask clarifying questions;
where an instruction is ambiguous in a way that could defeat a guard it SHALL refuse and print what
is available instead.

#### Scenario: An empty edit instruction refuses before the branch guard

- **WHEN** `/ptp:backlog-edit` is invoked with a backlog id but no edit instruction, or with an
  instruction that is empty once a valid `model:` token is stripped
- **THEN** the command STOPs in the outer session before the branch guard and before any main run,
  reporting that an edit instruction is required, and no mutation is invented

#### Scenario: An unknown backlog id is refused

- **WHEN** `/ptp:backlog-edit` is invoked with an id that no entry in the backlog file carries
- **THEN** it refuses, lists the valid ids, and writes nothing

#### Scenario: Every mutation of one invocation lands in a single write

- **WHEN** one invocation changes a field, settles `dependencyRejected`, applies a disposition, and
  clears `runBaseline`, against a backend declaring `atomic: true` — `local-files` included
- **THEN** all of those changes are persisted by exactly one whole-file write, and a refusal at any
  step leaves the resolved store unwritten — under `local-files`, the file byte-unchanged

#### Scenario: A writer-fatal defect stops the edit

- **WHEN** the backlog file is unparseable, carries an unsupported `version`, holds a duplicate id,
  or holds a `malformed-entry` on an entry's `id`
- **THEN** the command STOPs naming the defect and writes nothing

#### Scenario: A writer-eligible structural defect does not stop the edit that would repair it

- **WHEN** the backlog file contains a cycle, a dangling edge, a self-edge, an id in both
  `dependsOn` and `dependencyRejected`, or a `malformed-entry` on a non-`id` field
- **THEN** the command proceeds, because the validator declines to refuse a writer over those
  problems so the store stays repairable, the user's edit is applied in the single `edit-entry` `commit`
  — one whole-file write under `atomic: true`, the substitute sequence under `atomic: false` — no detected
  edge is written in that operation, and the report names every outstanding structural problem

#### Scenario: One invocation against a non-atomic backend runs the substitute sequence

- **WHEN** one invocation's mutations are persisted against a backend declaring `atomic: false`
- **THEN** it is still exactly one `edit-entry` `commit` targeting exactly one entry, its every
  `runBaseline` clear and every other payload field are dispatched before the `status` write, a refusal at
  any step before dispatch leaves the store unwritten, and a dispatched sequence failing partway
  fail-stops and reports exactly which fields and items landed — any genuinely indeterminate fate named as
  unknown rather than classified either way — rather than being described as having written nothing
