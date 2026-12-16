# Design — 0041_02_backlog-store-abstraction

## 1. The shape

Two prose layers, one front door.

```
   /ptp:backlog   /ptp:backlog-add   /ptp:backlog-edit   /ptp:backlog-run   /ptp:backlog-continue
         |               |                  |                   |                     |
         +---------------+------------------+-------------------+---------------------+
                                            |
                          skills/ptp-backlog/SKILL.md        (front door — name unchanged)
                          ------------------------------------------------------------
                          CORE — storage-independent semantics
                            · entry model (13 fields, required set, empty values)
                            · problem vocabulary (9 codes, fatal/structural, writer eligibility)
                            · BK-NNNN format + allocation + numeric ordering
                            · ready set + deterministic order
                            · dependency detection, phases 1-5
                            · status transition table + guards 1-4
                            · recovery / reconciliation + the change-prefix set
                            · Store operations            <-- NEW: the named interface
                            · Backend resolution          <-- NEW: the only seam
                                            |
                       resolve backlog.system once per invocation (0041_01)
                                            |
                    +-----------------------+------------------------------+
                    |                                                      |
   skills/ptp-backlog-store-local-files/SKILL.md          (0041_03-05: github-projects)
   ---------------------------------------------          -----------------------------
     · path openspec/backlog.json                            NOT SHIPPED HERE
     · document envelope + version gate
     · tolerant read (JSON mechanics) / canonical write
     · unknown-key preservation
     · whole-file read-modify-write + on-demand creation
     · fatal-condition mapping for the 3 fatal codes
```

Commands invoke `ptp-backlog` and nothing else, exactly as today. They never name a backend — naming
one is the seam's exclusive job, and that is the property that makes the design hold: **there is
precisely one table in the repository mapping a `backlog.system` value to an implementation.**

## 2. Why `ptp-backlog` keeps its name and its front-door role

Five command files and two sibling skills invoke `ptp-backlog` by name and cite it as the owner of
twelve concerns. Renaming it, or demoting it to a peer of two backends, would churn seven files and
risk a citation resolving to an owner that no longer exists. Keeping it as the core **and** the front
door means:

- no command's Skill-tool invocation changes;
- every citation of a **semantic** rule (schema fields, problem codes, ready set, transition table,
  change-prefix set, the `updatedAt` obligation) stays valid **unedited**;
- only citations of the four **storage** concerns need re-pointing, and they re-point to sections of the
  same skill, not to a different file the command must know about. Specifically they re-point to
  **`## Store operations`** — a command reaches the backlog through `load`, `allocate-id`, `ready-set`,
  and its named write point, never through a path or a format — while **`## Backend resolution`** is what
  *selects* the backend those operations run against. Commands cite the operations; they do not cite a
  backend, and only the read-only resolution step consults `backlog.system`. (Tasks 5.1–5.5 apply exactly
  this: "the IO protocol" becomes "`ptp-backlog`'s store operations", and WRITE 0/1/2 and the row-8 write
  acquire their write-point names.)

## 3. The interface: two primitives, two capability declarations, four operations, six write points

The interface is deliberately **two-level**. A backend implements the low level; the core defines the
high level once, over it.

### 3.1 Backend primitives — what a backend must supply

| Primitive | Contract |
|---|---|
| `read-document` | Return the stored document in the core's in-memory shape, with unknown data captured for preservation — or the fact that no backlog exists yet. It **may** return, alongside the document, an ordered list of **backend-discovered problems** drawn from the nine codes, plus an **`unavailable` mask**; and it **may** return a problem with **no document** where a fatal finding precludes one. **Creates nothing.** |
| `write-document` | Persist a complete in-memory document as **one** durable operation, creating the store on demand if absent, never partially — **unless** the backend declares `atomic: false`, in which case the substitute contract of § 3.5 applies in place of the one-durable-operation guarantee. |

Exactly two, and **no core rule may name a third**. They are coarse on purpose (see § 7).

**"Exactly two" bounds *which*, not *how many have shipped*.** The sentence exists to stop a third
primitive being invented, not to forbid an epic from landing a backend's read half before its write half.
So a backend registering **only `read-document`** is a legitimate **intermediate** state, and while
`write-document` is absent `commit` **refuses non-silently**, naming the backend and the unshipped
primitive rather than falling back to another store. Without that scoping, a slice shipping a read path
would be registering through an interface its own registration contradicts.

### 3.1a The read path is additive, and one outcome carries no document

`read-document`'s results are the outcomes **the contract defines** — not a claim that no lower-level
failure is physically possible. Three properties are stated rather than left to inference, because the
obvious wording of each closes one hole by opening a worse one.

**It is additive, not fatal-only.** A store can be read successfully and still be wrong about itself —
which is today's `local-files` behavior for a malformed-but-readable document — so a backend may report
problems it discovered **alongside** the document. The core merges them into its own list and orders the
merged list by the core's sort key; the backend reports and classifies nothing. This is what lets a
serialization fact with no core analog (an entry body that will not parse) reach the vocabulary at all: by
the time the document exists, the body has already failed to parse, so the core validator cannot derive it.

**The document-less problem shape survives.** It is tempting to conclude that once problems can ride
alongside a document, the standalone problem result is absorbed. It is not: a fatal finding that
*precludes* a document — a store obtained but uninterpretable, or one leaving no entry able to carry a
required field — has **no document to ride alongside**. Absorbing that shape would leave those findings
unrepresentable, which is strictly worse than the hole the additive change closes.

**The `unavailable` mask is a mask, not a value.** Where a backend reports a `malformed-entry` it
discovered on an entry's **own serialized body**, it may carry an enumeration **naming the affected entries
and fields** out of `read-document` beside the document. The mask is bound to that reported problem rather
than available for any field a read happens not to obtain — `0041_04` § 5.1 draws the same bound (*an entry
field is marked unavailable **only** as a consequence of a `malformed-entry` the backend reported*), and an
unbound mask would be a second field state nothing reported. It is deliberately **not** a substituted field value: substituting one would break the
document's shape-identity over its mapped slots and "the core validator runs unchanged" would stop being
true. Its one behavioral consequence is **rendering** — a masked field shows as unavailable, in the
entries table and the attention section alike, and is never defaulted to its schema empty value, because
an empty value asserts an absence the store never reported. No core-side derivation-exclusion rule is
stated here: the mask governs rendering, and a backend whose masked fields feed a core derivation is the
one that owes what the derivation does instead.

**A further outcome is reserved, not defined**, for a backend whose failure to reach its store at all is a
**routine, expected** mode: distinct from "no backlog yet" and from every validation problem, carrying
**no document**, with its conditions, reporting, and recovery left to the backend that has the failure
mode (§ 6.1, § 10). Two scopings keep it honest. Its reporting obligation attaches **per primitive the
backend supplies** — so a read-only registered backend discharges it through `read-document` alone, with
`commit`'s refusal standing in for the write direction — and the absence of a document is stated as a
**mask with an exact rule** rather than as blanket suppression: nothing is fabricated in the document's
place (no empty backlog, no guessed version), every computation defined over document *content* is
withheld (no entries, no ready set, no allocated id), and nothing that does **not** depend on content is
suppressed on that account (the store's identity, the outcome's own detail, the recommendation). The
distinction matters because "nothing computed reads an unavailable field" is easy to *assert* and false as
a general claim; what is true, and what the delta says, is that an absence may not be allowed to fabricate.

**`local-files` and filesystem access failures — a pre-existing gap, deliberately not closed here.** A
local file can of course fail to be read for reasons that are neither absence nor unparseability:
`EACCES`, `EIO`, a read-only filesystem, an unavailable volume. The **pre-change** contract is silent on
all of them — its READ path branches only on *exists / parses / version / validates* — so silence is the
current behavior, not something this split introduces. Closing the gap would mean giving `local-files` an
outcome the pre-change contract does not have, which is a **behavior change** and would forfeit both the
zero-behavior-change claim and success criterion 3's set-equality of resolved rules. So this slice
deliberately does not close it, and does not pretend it is closed: `local-files` **may** adopt the
reserved outcome later, as its own small change with its own before/after. What the reservation buys today
is that the *next* backend — for which unreachability is routine rather than exceptional — has somewhere
to put it without breaking the nine-code vocabulary.

### 3.2 Core operations — what commands invoke

| Operation | Kind | Contract |
|---|---|---|
| `load` | read | `read-document`, then the core validator → `{ document, problems, mask? }` — the core's problems merged with any the backend reported — **or**, where `read-document` returned no document, that document-less result **propagated** unchanged. Every command's first store act. |
| `allocate-id` | read | `max(numeric part over every id, every status counted) + 1`, ≥ 4 digits — a pure function of the loaded document. No persisted counter, in **any** backend. |
| `ready-set` | read | **Under `dependencyTracking: true`:** the two-condition ready predicate, topologically ordered over `dependsOn`, tie-broken by ascending numeric id, reading only materialized fields. **Under `dependencyTracking: false`:** the `pending` entries in ascending numeric `BK-NNNN` order — no dependency predicate, no topological pass (§ 3.4). |
| `commit` | write | Re-`load` immediately before modifying (*Never a blind write*), apply the in-memory modification, bump `updatedAt` **only** on entries actually changed — or, on a backend declaring that stamp **store-maintained** (§ 3.4.2), leave it to the store — then exactly one `write-document`. |

**`load` is where a document-less result becomes reachable.** Every command touches the store only through
`load`, so an outcome `load` has no branch for is an outcome that is *defined and undeliverable*. `load`
therefore propagates **both** document-less results — the document-less fatal problem and the reserved
unreachable-store outcome — performing no validation and no computation, inventing no placeholder document,
and exposing each as a result distinct from "document + problems", from "no backlog yet", **and from each
other** (one carries a problem code, the other the backend's reachability detail; they render differently).
Naming the general rule rather than one outcome is deliberate: an amendment covering one would leave the
other exactly as undeliverable as before.

### 3.3 The six write points — the closed enumeration

| # | Write point | Performer | Records |
|---|---|---|---|
| W1 | `add-entry` | `/ptp:backlog-add` | the new entry **and** every accepted detection edge with its evidence |
| W2 | `edit-entry` | `/ptp:backlog-edit` | the user's field/edge/status edit, any re-detected edges, any settlement + its `runBaseline` clear |
| W3 | `take-epic` | `/ptp:backlog-run` (WRITE 0) | `status: in-progress` **and** `runBaseline`, together, before the epic's work |
| W4 | `record-links` | `/ptp:backlog-run` (WRITE 1) | `changeEpics` + `attributionWarnings`, merged never replaced, status still `in-progress` |
| W5 | `settle-run` | `/ptp:backlog-run` (WRITE 2) | terminal `done`/`blocked`, the `notes` line on halt, the runner's only `runBaseline` clear |
| W6 | `resume-done` | `/ptp:backlog-continue` | guard 4's `blocked` → `done`, `changeEpics` retained, `runBaseline` cleared |

Each is **exactly one `commit`**. The enumeration is **closed**: a seventh durable backlog write is a
change to this contract, not an implementation of it.

**This table records; it does not legislate.** Every field-level rule stays where it already lives —
`ptp-backlog-run`'s *write protocol* for W3–W5, `ptp-backlog-continue`'s guard-4 write shape for W6,
the two writer commands for W1–W2. Naming them buys three things: the runner's "two writes after the
take" and the continue command's single write become one vocabulary; a future backend learns the
complete set of writes it must support from one table; and the never-coalesce rule (W4 and W5 are
never merged, because the crash window between them is exactly what reconciliation reads) has a place
to be stated once in interface terms.

### 3.4 Backend capability declarations

A backend does not only *implement* the two primitives — it also **declares** two capabilities. The
declarations are part of the interface, so a core rule can be scoped to a capability once instead of being
restated per backend or, worse, silently made false by a backend that cannot satisfy it.

| Capability | Values | `local-files` declares | What the declaration governs |
|---|---|---|---|
| `dependencyTracking` | `true` / `false` | **`true`** | whether the backend stores the three dependency fields at all, whether dependency detection is ever invoked against it, and which of the two `ready-set` definitions applies |
| `atomic` | `true` / `false` | **`true`** | whether `write-document`'s *one durable operation, never partially* guarantee holds as written, or the § 3.5 substitute contract applies instead |

**These are capabilities of the backend, not settings of the user.** A backend declares them in its own
skill; there is no config key, no override, and no per-invocation token for either. `0041_01`'s
`backlog.*` keys are **unaffected by both** and need no change: `backlog.system` still selects a backend
and the registry still maps the value to it — the capabilities are then read off the backend that was
selected, never off the configuration. Every declaration is fixed prose in a backend skill, so it is
resolvable by reading and cannot vary between two invocations against the same backend.

**`local-files` declares `true` for both, so nothing about it changes.** Both declarations exist for the
same reason the reserved fourth `read-document` outcome does (§ 3.1): to give a *later* backend a
place to differ that does not require rewriting a core rule, and to make the difference **declared and
readable** rather than inferred from a backend's silence.

#### 3.4.1 What `dependencyTracking: false` means

The core entry model is **unchanged**: thirteen fields, the same canonical key order, the same empty
values. There is **no second schema variant** — the *backend* declares which of the thirteen fields it
tracks, and the schema itself does not fork. For a backend declaring `dependencyTracking: false`:

- **The three dependency fields are neither read nor written.** `dependsOn`, `dependencyEvidence`, and
  `dependencyRejected` are simply **absent from, or ignored on, that backend's entries** — *not* defaulted
  to their empty values and then enforced as empty. The distinction matters: "defaulted and enforced"
  would make the fields part of that backend's contract and would give a validator something to complain
  about; "absent or ignored" makes them a concern the backend does not have. Nothing about the core's
  empty-value rule for `dependencyTracking: true` backends changes.
- **Dependency detection is never invoked.** The whole five-phase detection process `ptp-backlog` owns
  — the bounded names-only input set, both-direction candidate proposal, the write-target filter, the
  atomic whole-candidate-set cycle check, the additive-only prohibitions, evidence as provenance, and the
  non-silent report — is a **`dependencyTracking: true`-only** process. The store interface exposes it as a
  capability-gated core process, **never invoked** against a `dependencyTracking: false` backend. It is
  deliberately **not** a fifth core operation: the four-operation enumeration of § 3.2 stays closed and
  detection stays exactly where it already lives, in the core. What the interface adds is only the gate on
  its invocation.
- **`ready-set` is redefined, not filtered.** Under `dependencyTracking: false` the ready set is **the
  `pending` entries in ascending `BK-NNNN` order** — take the next one in line. This is not "the same
  predicate with an always-true second clause": there is no dependency graph to read, so the topological
  pass has no input and the tie-break becomes the whole order. Determinism is preserved and is in fact
  stronger, since the order reads one field.
- **The dependency-edge write points shrink to nothing.** `/ptp:backlog-add`'s detection step is a
  **no-op** — no candidate proposed, no edge written, no evidence recorded — and `/ptp:backlog-edit`'s
  edge / evidence / rejection write points **do not exist**, because there is no field for them to write.
  Wiring that into the two writer commands is `0041_04` / `0041_05`'s concern; what *this* slice owns is
  the statement that the operation is capability-gated at the interface, so those slices are wiring an
  already-stated gate rather than inventing a branch.
- **`/ptp:backlog-run`'s dependency-edge reconciliation is likewise `dependencyTracking: true`-only** —
  including the additive-reconciliation machinery this design owns. **The three runner write points are
  unaffected**: `take-epic` (WRITE 0, `status` + `runBaseline`), `record-links` (WRITE 1, `changeEpics` +
  `attributionWarnings`), and `settle-run` (WRITE 2, the terminal status) are **not** dependency concepts
  and stay exactly as specified for **every** backend, capability irrespective. Only the parts that read
  or write the dependency graph are gated.
- **`blocked` is still reachable, but nothing sets it by dependency rejection.** `blocked` is a generic
  terminal-halt status, not solely a dependency outcome, so it occurs on a `dependencyTracking: false`
  backend exactly as it does anywhere else — a halted run, a settled failure. What does *not* exist there
  is any **dependency-rejection mechanism** that sets it. Whichever slice wires the runner and the resume
  path (`0041_06`) owns that nuance; it is recorded here so it is not discovered as an apparent
  contradiction between "`blocked` still occurs" and "no dependency machinery runs".

**The problem vocabulary does not change.** The nine codes stay nine. Four of them — `unknown-id`,
`self-edge`, `cycle`, and `depends-and-rejected` — are statements *about the dependency graph*, so on a
`dependencyTracking: false` backend they are simply **unreachable**, there being no graph to be defective.
That is not a tenth-code question and not a vocabulary change: an unreachable code is still part of one
vocabulary every backend reports through, which is the property § 6.1 protects. The writer-eligibility
rule is unaffected — the two structural problems a writer refuses past (`duplicate-id` and a
`malformed-entry` on an entry's `id`) are both id-space concerns, neither of them dependency concerns.

**Why a capability flag rather than two backends' worth of prose.** The alternative is for each
non-tracking backend to restate, in its own skill, that it does not do dependencies — which is the
enumeration drift this slice exists to remove, one level down: the second such backend would forget one of
the six consequences above. Scoping the core's dependency rules to a declared capability states each
consequence **once**, in the core, and lets a backend opt out with one declaration.

#### 3.4.2 A third capability *note*, not a third capability: a store-maintained timestamp

One obligation the core keeps for every backend (§ 6.2, canonical-write rule 7) is that `updatedAt` is
bumped on the entries an operation changed. On `local-files` the write path sets it explicitly. A store
whose own item carrier **owns** that stamp — maintained by the store, with no application-level setter —
cannot be written that way at all, and the two obvious repairs are both worse: dropping the obligation
releases every backend from it, and inventing a second, ptp-owned timestamp field gives one entry two
disagreeing stamps and puts the read in the business of choosing between them.

So the interface admits **one clause**: a backend may declare, in its own skill, that `updatedAt` (or
another timestamp field) is **store-maintained**, in which case the core's bump obligation is **discharged
by the store's own timestamping**, and a writer that sends no value for that field has **not** written
partially — the field is persisted by the store rather than by the writer. The discharge covers **setting**
that field and nothing else; reading it, validating its shape, and every other core rule stay owed.

**The discharge reaches the *initial* stamp, not only the bump — and that scope is deliberate.** A writer
composing a new entry is obliged elsewhere to set `createdAt` and `updatedAt` to the same current instant
(`/ptp:backlog-add`'s composition rule). A store that accepts no application value for the field cannot
satisfy that either, so a discharge worded for the bump alone would leave a declaring backend unable to
create an entry at all while appearing to have been given a way out — the core-rule-false-under-a-registered-backend
failure § 6.1 rejects, reintroduced one clause down. The clause therefore covers **every** point at which a
writer would otherwise supply a value for the field; `local-files` declares nothing here and sets both
stamps explicitly, exactly as today.

**Why a note and not a third boolean.** The two capabilities exist because each *scopes a family of core
rules* — a whole dependency regime, a whole write-atomicity regime — and a reader meeting the declaration
needs to know where to look. This one scopes a single clause of a single obligation, and the delta's own
*exactly two capabilities and no third* sentence is a property worth keeping. Adding a third boolean would
also invite a rule scoped to its **absence**, which nothing needs. `local-files` declares no field
store-maintained and is unaffected.

### 3.5 The declared non-atomic exception

`write-document`'s *one durable operation, never partially* guarantee is the strongest thing this
interface asks of a backend, and § 7 states plainly that it is a real obligation rather than a free lunch.
A store that cannot supply it at any layer therefore has exactly two honest options: satisfy it by
construction, or **declare `atomic: false`** and carry a substitute contract in its place. This design
accepts the second as a **legitimate backend option**.

A backend declaring `atomic: false` is **exempt from the atomic guarantee** and MUST instead supply all
four of the following. They are named here as the shape of an acceptable substitute; their content is
**`0041_05_github-projects-write-path`'s design**, already written, which this slice formally accepts
rather than authors:

1. **An explicit ordered write sequence.** The create / identity write first, then every remaining payload
   field, with the **`status` field write dispatched LAST** — no `status` write dispatched until every
   other payload write has landed. `status` is what makes an entry observable to the ready set, so writing
   it last is what keeps a half-written entry from being picked up.
2. **An explicit partial-failure report.** On any failure, exactly which fields and items landed and which
   did not. Never a silent partial success, and never a report implying an atomicity that did not happen.
   It is a **non-omission** rule rather than a promise of omniscience: a fate the writer genuinely cannot
   determine — an ambiguous dispatch whose verifying read did not resolve — is reported as **unknown**, not
   classified either way and not omitted, because asserting `landed` or `not-landed` over an unobservable
   row would be exactly the false claim the second half of this obligation forbids. `0041_05`'s
   `unresolved` family is that reading, and is accepted here as satisfying this obligation rather than
   departing from it.
3. **A re-read-before-write rule** — a pre-dispatch snapshot plus a pre-write check on merge-written
   fields — substituting for the whole-file read-modify-write `local-files` uses to satisfy *Never a blind
   write*. The core obligation (§ 6.2) is unchanged; only the mechanism differs, exactly as the
   interface/mechanism pairing already anticipates.
4. **No compensating writes and no rollback attempts — fail-stop only.** A failed write is reported and
   the operation stops; it is never "undone", because an ambiguous failure is as often a lost response as
   a lost write, and a compensating write would then delete work that succeeded.

**What the exception does and does not buy.** It does **not** weaken the guarantee for anybody else: the
exception is *declared*, so a backend that says nothing is held to the full atomic contract, and a reader
of a core rule can tell which regime applies by reading one declaration. `local-files` declares
`atomic: true` and is **completely unaffected** — its whole-file read-modify-write is unchanged, and every
byte-identity claim in § 8 stands. `0041_05_github-projects-write-path` is this exception's **first and
currently only** consumer.

#### 3.5.1 The two published one-write requirements the exception obliges this slice to scope

Declaring the exception at the interface is necessary but not sufficient: two **already-published**
requirements state the one-write rule as an absolute in the writer commands' own words, one level above
`write-document`, and neither mentions a backend at all.

- *`/ptp:backlog-edit` edits exactly one backlog entry in exactly one write* — step 7's **one whole-file
  read-modify-write** carrying every mutation, and the reverse-edge write-targets landing "in the same
  single write".
- *`/ptp:backlog-add` creates one backlog entry from a free-text request* — the store created on demand by
  "this operation's **single whole-file write**", and the new entry plus every accepted edge persisted "in
  **one** whole-file write".

Left as they are, the merged spec would assert both an unconditional whole-file write and a registered
backend that provably performs a sequence — the failure mode § 6.1 rejects, in the requirements a user's
own commands are specified by. So both are **MODIFIED here**, and the scoping is deliberately narrow:

1. **Only the write's *shape* is scoped, and `local-files` is unweakened — in two different ways, stated
   separately because only one of them is byte-level.** Under `atomic: true` — which `local-files` declares
   — one whole published sentence stands **word for word**, prefixed by the scope and
   otherwise untouched: `/ptp:backlog-add`'s *persisted in one whole-file write, so no intermediate state
   exists in which the entry is present without its detected edges*. The remaining one-write clauses —
   add's on-demand-creation clause (its *single whole-file write* phrase surviving verbatim as the
   `atomic: true` branch), edit's reverse-edge *same single write* clause, and edit's **step 7**, whose
   published sentence is **split** across the inline step (which keeps *carrying every mutation of the
   invocation, including every `runBaseline` clear* verbatim while naming the `edit-entry` `commit`) and the
   scoping paragraph (which keeps *one whole-file read-modify-write carrying every mutation of the
   invocation* verbatim) — are **restructured rather than preserved as single sentences**, dropping no
   published clause, and each still obliges exactly one whole-file
   write under `local-files` with no weaker alternative offered it. Claiming byte-identity for that second
   group would be a false regression claim, so it is not claimed; task 7.12 (c) checks the first group as a
   verbatim diff and the second as a substance-preserving one. No published `SHALL` and no published scenario
   is dropped in either group. The store-vs-file reframing inside these two bodies is likewise **bounded to
   the clauses the scoping touches** and deliberately not swept through the rest: their remaining
   "backlog file" phrasings stay as published, literally true while `local-files` is the only registered
   backend, and re-pointing them belongs with the slices that wire the writer commands against a non-file
   backend (task 7.12 (c3)). Under `atomic: false` the same obligation is satisfied by the substitute
   contract of § 3.5, whose four parts this slice already accepts.
2. **What is *not* scoped:** the requirement is still **exactly one `commit`** and still targets **exactly
   one entry**; the closed six-write-point enumeration is owed in full; a refusal still writes nothing,
   under either declaration, because a refusal precedes dispatch. What the scoping does add is the honest
   distinction a non-atomic path forces: a **dispatched** sequence failing partway is *not* a refusal and is
   reported by the partial-failure report rather than described as having written nothing.
3. **Why here and not in `0041_05`.** This slice owns the per-backend statement of the write-atomicity
   contract, so the scoping is its delta to author; authoring it in the slice that ships the non-atomic
   backend would mean that slice rewriting inherited text it does not own, and would leave the merged spec
   self-contradictory in the window between the two.

Each requirement ends up carrying a scenario for **both** cases rather than only the non-atomic one, so
that the `local-files` behavior is asserted positively instead of being inferred from what the scoping did
not say. The two requirements reach that state differently, and the difference is recorded rather than
smoothed over: `/ptp:backlog-add` has no published one-write scenario to amend, so it gains **two new**
scenarios (*The add is one whole-file write on an atomic backend* and *The add on a non-atomic backend is
satisfied by the substitute contract*); `/ptp:backlog-edit` already publishes *Every mutation of one
invocation lands in a single write*, so that published scenario is **amended in place** to name
`atomic: true` — `local-files` included — and only the non-atomic counterpart is **new**. Adding a third,
duplicate atomic-case scenario to `/ptp:backlog-edit` would restate an assertion the published scenario
already carries.

**Why declare it here rather than let `0041_05` override the rule.** An unqualified "never partially" in
the core plus a later slice that visibly cannot honor it leaves a core rule that is **false under a
registered backend** — precisely the failure mode § 6.1 rejects for the fatal problem codes. Naming the
exception as a declared capability keeps the core rule true as written for every backend that does not
declare otherwise, and makes the substitute contract a thing a reviewer can check rather than a gap a
reviewer must notice.

## 4. The resolution seam

One section, one table, one resolution per invocation.

1. **When.** Once per invocation, **before the first store operation**. Never re-resolved
   mid-invocation, so a command can never read through one backend and write through another.
2. **How.** `backlog.system` per `0041_01` — **cited, never restated**. This slice writes no layering
   algorithm, no default value, and no reader posture of its own; duplicating them here would be the
   same drift the slice exists to remove, one level up.
3. **The registry.**

   | Resolved `backlog.system` | Backend skill |
   |---|---|
   | `local-files` | `ptp-backlog-store-local-files` |

   One row **here**, because one backend is registered. The table keys on the **resolved value**, so it
   gains one row per registered value: `0041_01`'s enum carries two GitHub variants
   (`global-github-projects`, `custom-github-projects`), so `0041_03`–`0041_05` add **two** rows — which
   may point at the same sibling backend skill, since the two differ only in which MCP server reaches the
   board — and touch no semantic section. Until they do, both values are unregistered and hit rule 4.
4. **Unregistered value → non-silent refusal.** Name the resolved value and every registered backend,
   perform **no read and no write**. Modelled on `ptp-codex-mode`'s non-silent-skip rule: the failure
   this prevents is a backlog command that silently falls back to the local file when the user asked
   for something else, which would write the *right* data to the *wrong* store.
5. **Read-only.** Resolution touches no store, creates no file, runs no git.
6. **This slice is `backlog.system`'s first consumer**, which retires three of `0041_01`'s statements: the
   not-yet-consumed note it installs in `ptp-backlog`'s resolver section and in README's Configuration
   subsection; the `config`-capability *resolve-only* requirement asserting the backlog stays the
   local file for **every** configured value; and — most easily missed — the layered-resolution
   requirement's clause that `local-files` *"SHALL mean the epic backlog is the local
   `openspec/backlog.json` file as defined by `skills/ptp-backlog/SKILL.md`"*, which after this slice is a
   **second** value-to-implementation mapping competing with the registry above and a false attribution of
   the path to the core. All three are handled explicitly rather than left to collide —
   see `proposal.md` § *Impact* → *First consumer* and tasks 4.10 / 6.3 / 7.8.

The seam lives in `ptp-backlog` rather than in a third skill because a separate resolver would be a
file whose entire content is one table — and because every consumer already invokes `ptp-backlog`
first, so the resolution has a natural home at the point of first contact. `ptp-agent-roles` is the
precedent: a resolver that is *also* the thing consumers cite.

## 5. The split, heading by heading

This table is normative for the implementation; `rule-inventory.md` (task 1.1) is checked against it.

**Granularity rule.** The table carries one row per `##` section, expanded to `###` rows only where a
section splits. A `###` heading with no row of its own **inherits its parent row's destination** — so
every heading under `## Validation`, `## Ready set`, `## Dependency detection`, `## Status transitions
and their guards`, and `## Recovery and reconciliation` is `core, unchanged`. `rule-inventory.md`
enumerates every heading individually; an inherited destination is agreement with this table, not a
disagreement under task 1.2.

| Current heading | Destination | Note |
|---|---|---|
| frontmatter `description` | core, rewritten | drops location/serialization/IO clauses; gains store-ops + seam |
| `## Purpose` | core, rewritten | states the two layers in its first three sentences |
| `## The file` | **split** | path + `.gitattributes` note + the `/openspec/` worked example + the path-specific half of the plain-data-file paragraph → **backend**; **three** obligations → core: the **ignore-rule non-mutation** premise, the never-rely-on-version-control **consequence** it entails, and the **not-an-OpenSpec-artifact** obligation in its general form (the delta states it *"under any backend"*). Filing any of the three under `local-files` would release the next backend from it — § 6.2's reasoning applied to non-writing rules — and splitting the premise from its consequence is what produced the dangling *"As stated under The file"* reference the old layout had (tasks 1.3 (e)–(f), 3.3, 4.4 (b), 4.6) |
| `## Schema (v1)` | core (heading retained) | the container heading itself stays with its remaining children (`### Entry object`, `### Why every field is defined now`, the core half of `### Tolerant read`); the backend states its own envelope under its own heading rather than inheriting this one |
| `### Top level` | **backend** | the `version` / `epics` envelope is a document-format concern. The **published** requirement stating that envelope (*"The backlog file has a versioned v1 schema"*) is deliberately **not** modified by this delta — see `proposal.md` § *Impact* → *Three published `backlog` requirements are deliberately left unmodified* |
| `### Entry object` | core | 13 fields, canonical key order, status enum, `changeEpics` element shape, `runBaseline` meaning |
| `### Why every field is defined now` | core | an argument about the model, not the file |
| `### Tolerant read` | **split** | required/empty/never-default/never-coerce rules → **core** (entry model); JSON type checking + unknown-key capture → **backend** |
| `### Canonical write` | **split** | rules 1–6 → **backend**; rule 7 (`updatedAt` only on changed entries) → **core**, as a `commit` obligation |
| `### Unrecognized keys are preserved` | **backend** | serialization placement and ordering |
| `### Version gate` | **backend** | keyed on a document field this backend owns |
| `## IO protocol` | **split** | READ/WRITE pseudocode, on-demand creation, the two absolutes → **backend**; `### No locking, no blind writes` → **core** |
| `## Id allocation` | core | one word changes: "the file's current contents" → "the store's current contents" |
| `## Validation` | core | nine names, order, fatal/structural, writer eligibility, cycle detection, the `depends-and-rejected` invariant — the three fatal rows' `Condition` cells point at the backend (§ 6), and one added sentence records that the four graph codes are unreachable (not removed) under `dependencyTracking: false` (§ 3.4.1) |
| `## Ready set` | core | rules unchanged, **plus** the capability split: the two-condition predicate and its topological order under `dependencyTracking: true`, and the `pending`-in-ascending-`BK-NNNN`-order definition under `dependencyTracking: false` (§ 3.4.1) |
| `## Dependency detection` | core | unchanged, all five phases — reads entry prose, `--specs` names, and change-folder ids; nothing storage-specific — **plus** one added sentence scoping the whole process to `dependencyTracking: true` backends (§ 3.4.1). Not a fifth core operation |
| `## Status transitions and their guards` | core | unchanged, all eight rows and four guards |
| `## Recovery and reconciliation` | core | unchanged, including the change-prefix set (§ 6.3) |
| `## What 0036_01 did not ship` | core | gains a one-paragraph note on where the storage text went |
| the `backlog.*` resolver section `0041_01` adds | core | not present in the pre-`0041_01` file, so it appears in the inventory only once `0041_01` is applied — which the tasks' apply-order gate requires. Stays in the core (it is the seam's input) and its not-yet-consumed note is rewritten by task 4.10 |
| — | **core, new** | `## Store operations` — including the additive `read-document` result shapes, the `unavailable` mask, the document-less reserved outcome and `load`'s propagation of it (§ 3.1a, § 3.2), the read-only-registration scoping (§ 3.1), the two **capability declarations** (§ 3.4) with the store-maintained-timestamp note (§ 3.4.2), and the declared non-atomic exception (§ 3.5) |
| — | **core, new** | `## Backend resolution` |

## 6. The three boundary calls, made explicitly

A split like this has exactly three places where the obvious line is wrong. Each is decided here
rather than left to the implementer.

### 6.1 The three fatal problem codes

`unparseable-file`, `unsupported-version`, and `malformed-file` are *named* in the core vocabulary but
their *conditions* are serialization facts. A pure reading puts them on both sides of the line.

**Decision.** The **nine names, their fatal/structural class, their emission order, the total sort key,
and the writer-eligibility rule are the core's** — one vocabulary, every backend reports through it.
The **conditions** that raise the three fatal codes are **backend-supplied**, in the backend's
*Fatal-condition mapping* section. Under `local-files` those conditions are exactly today's, word for
word. The consequences (fatal → nothing further computed, no render, no ready set, no allocation; a
writer refuses) are unchanged in either direction.

**One extension of that split, and its exact bound.** Backend-supplied conditions are **not** confined to
the three fatal rows: a backend may also report a **structural `malformed-entry`** it discovered, and the
code's `Condition` cell admits "plus any condition the resolved backend reports". The reason is the same
one that put the fatal conditions on the backend — a serialization fact has no core analog — sharpened by
timing: an entry body that will not parse is discoverable **only at parse time**, so by the time the
document exists the core validator has nothing left to derive it from. The bound is unchanged in every
other respect: the backend reports, the core merges and orders, and no backend may name a tenth code,
reclassify a code, reorder the list, or alter writer eligibility (§ 3.1a).

Why not the alternative — keep the conditions in the core: because "the file is not valid JSON" is
false for a backend with no file and no JSON, and a core rule that is false under a registered backend
is worse than a duplicated one.

**Scope of the mapping: format and compatibility failures only.** The three codes describe a document
that *was obtained* and then found unusable. A failure to obtain it at all — unreachable store, refused
auth, timeout — is **not** in this vocabulary, and no honest mapping onto these three names exists. This
slice therefore does not promise one; see § 10 for what `0041_03`–`0041_05` must add instead.

### 6.2 Never a blind write, and no locking

Both read like IO rules and both stay in the **core**.

*Never a blind write* is a **lost-update obligation**, not a file mechanic: any backend owes it, and
each satisfies it its own way (`local-files` by re-reading the whole file; a backend declaring
`atomic: false` by the pre-dispatch snapshot plus pre-write check of § 3.5 item 3). Filing it under the
backend would silently release the next backend from it — the single most expensive kind of mistake this
split can make, because the release would be invisible. Note that the `atomic: false` declaration exempts
a backend from `write-document`'s **atomicity** guarantee and from **nothing else**: this obligation, the
no-locking posture, and every core semantic rule are owed by every backend regardless of either
capability declaration.

The **no-locking** posture (concurrent writers out of scope; the runner forbidden from fanning out,
per `ptp-parallel-fanout`; the mitigation is never-a-blind-write, not a lockfile and not git) is
likewise a contract-wide scope decision, so it stays in the core.

### 6.3 The change-prefix set

The `openspec/changes/` scan behind `runBaseline` and reconciliation stays in the **core**: it
describes the **repository**, not the backlog store. A GitHub-Projects-backed backlog still runs
against local change folders, so this definition is inherited unchanged. Filing it under `local-files`
because it touches the filesystem would force `0041_03`–`0041_05` to restate it — the exact drift.

## 7. Why the primitives are coarse

`read-document` / `write-document` are *whole-document* operations. That is a deliberate choice against
a finer interface (`get-entry`, `put-entry`, `list-entries`), for two reasons.

**It is what today's semantics require.** Every one of the six write points is specified as **one**
durable write covering multiple entries — W1 writes the new entry *and* reverse edges onto other
entries; W2 writes the user's edit *and* re-detected edges *and* a settlement. A per-entry interface
would make each of those several writes and would reintroduce exactly the partial-state windows the
current contract forbids.

**It is the smaller bet.** A fine primitive assumes the store *has* per-item semantics with the right
atomicity, which is an assumption about `0041_05` this slice has no standing to make. A coarse primitive
makes no such assumption: it states the obligation and leaves the mechanism open. The risk in the other
direction — that whole-document reads are inefficient against a remote store — is a performance concern
for a store holding tens of entries, and performance is not what this contract is protecting.

**What coarseness does *not* do — the honest boundary.** It would overstate the case to say a coarse
primitive is therefore free for any store, "because a per-item backend just composes several writes into
one `write-document`". It does not: `write-document` requires **one durable operation, never partially**,
and a sequence of N per-item mutations is not that — a crash midway leaves precisely the partial state
W1's and W2's multi-entry writes exist to prevent. So the coarse primitive is not a free lunch for a
per-item store; it is a **real obligation** placed on it, and the obligation is deliberate: the
alternative is not "a cheaper interface" but "a contract that permits partial backlog states", which is
strictly worse than an expensive one.

Concretely, what `write-document` demands of a composing backend is that the composed write be
**all-or-nothing as observed through that backend's own `read-document`**. A backend whose store cannot
guarantee that has exactly two honest paths: **supply the guarantee itself** — by holding the document as a
single serialized value the store writes atomically, by using a store-native transaction, or by whatever
means its API offers — **or declare `atomic: false`** and carry the substitute contract of § 3.5 in its
place. Choosing between them is `0041_03`–`0041_05`'s work and is one of the substantive costs those slices
carry; naming a mechanism here would be second-backend prose this slice forbids itself, and pre-choosing
one would be exactly the premature abstraction alternative C warns about. What this slice owes them is
the requirement stated plainly rather than a reassurance that it is cheap — which is why § 10 lists the
two primitives as *"the two primitives to implement"*, not as two primitives that come for free. The
declared exception is **not** a softening of that: it replaces one hard obligation with four others
(ordered sequence, full partial-failure report, re-read-before-write, fail-stop), which is a different
cost rather than a smaller one, and it is *declared* so that no reader has to guess which regime a backend
is under.

The write points being named by **intent** (`take-epic`) rather than by **mechanism** (`set-status-and-baseline`)
is the same bet: a backend may satisfy `take-epic` however its store allows, so long as the write point is
**exactly one `commit`** — whose `write-document` is one durable write under `atomic: true` and the declared
substitute sequence of § 3.5 under `atomic: false`. The one-`commit` count is what holds unconditionally;
the *one durable write* is the `atomic: true` shape of it.

## 8. How byte-identity is preserved

Five mechanisms, in decreasing order of how much they carry:

1. **`local-files` is the default.** `0041_01` defaults `backlog.system` to `local-files`, so an
   unconfigured repository resolves to the same rules it resolves to today. Every ptp repository is
   unconfigured today, by construction — `backlog.system` did not exist before `0041_01`.
2. **The relocated text moves verbatim.** Only sentences that name their own location or owner are
   reworded. This matters most for the rules a paraphrase would silently change: the
   malformed-identifier ordering (ordered by Unicode code point of the *canonical JSON serialization*,
   with the element-level fallback and the malformed-container verbatim rule), the unknown-key
   placement and lexicographic ordering, and the two-space / single-trailing-newline / LF /
   UTF-8-without-BOM output shape.
3. **The rule inventory** (task 1.1, checked in task 7.1) maps every normative sentence of the
   pre-change 1167 lines to exactly one home. Unmapped = dropped rule. Mapped twice = the drift.
4. **The fixture round-trip** (task 7.2) serializes one adversarial document under the pre-change rules
   and under the post-change backend and compares bytes. The fixture deliberately carries an unknown key
   at three scopes, a malformed identifier, a non-null `runBaseline`, a non-`dependsOn`
   `dependencyEvidence` key, and all three `attribution` values — the cases where a paraphrase would
   show up as different bytes.
5. **The resolved-contract comparison** (task 7.3) lists, per command, the rules an agent reaches by
   following citations, before and after; the two lists must be set-equal.

There is no automated regression suite to lean on: this repository has no test framework, and
`openspec/backlog.json` does not exist here, so there is no live file whose bytes could be a baseline.
Mechanisms 3–5 are the substitute, and they are tasks rather than aspirations.

## 9. What this slice deliberately does not do

- **No second backend**, no MCP tool, no network call, no auth, no field mapping.
- **No schema change and no `version: 2`.** A backend abstraction that also changed the schema would
  make the byte-identity claim unverifiable in principle. In particular, `dependencyTracking: false`
  introduces **no second field schema**: the thirteen fields and their canonical order are untouched, and
  the declaration says only which of them the *backend* tracks (§ 3.4.1).
- **No ordered-write-sequence, partial-failure-report, or snapshot design.** § 3.5 states the **shape** an
  `atomic: false` substitute must have and accepts `0041_05`'s as satisfying it; it authors none of it, and
  it names no transport, no mutation, and no retry policy.
- **No config key.** `backlog.system` and its `/ptp:config` registry entry are `0041_01`'s.
- **No executable store module.** Porting the tolerant reader and validator to JS is a real option for
  the mechanical parts, and a bad option for the detection phases, which are LLM judgment by
  construction. Named as a possible future direction, not taken.
- **No command change** — no new command, no argument change, no output-section change, no branch-guard
  or `ptp-run-at-model` posture change. Command edits are citation re-points only. Backend-scoping the two
  published one-write requirements (§ 3.5.1) is a **spec-side scoping of a shape**, not a behavior change:
  under `local-files` both requirements still oblige exactly one whole-file write — one published sentence
  preserved verbatim under an `atomic: true` scope, the remaining one-write clauses restructured without
  weakening, and no published `SHALL` or scenario dropped (§ 3.5.1, task 7.12 (c)) — and the non-atomic path
  they now admit
  has no registered backend to travel until `0041_05` ships one.
- **No definition of any store-unreachable condition, and no rendering design for it.** § 3.1a states that
  the outcome carries no document, what its absence may and may not withhold, and that `load` propagates
  it; the conditions that raise it, its message, and its recovery stay with the backend that has the
  failure mode.
- **No core-side derivation-exclusion rule for a masked field**, and no second field state in the entry
  model: the `unavailable` mask governs rendering and travels beside the document (§ 3.1a).
- **No version bump and no README version-history entry** (see `proposal.md` § *Impact*).

## 10. What `0041_03`–`0041_06` inherit

- The **two primitives** to implement plus the **two capability declarations** to make, and nothing else —
  `0041_03`–`0041_05` write a sibling backend skill, declare `dependencyTracking` and `atomic` in it, and
  add one registry row per registered value (two, for `global-github-projects` and
  `custom-github-projects`; both may point at the same backend skill). "Nothing else" bounds the
  **surface**, not the **effort**: `write-document`'s never-partially obligation is the substantive cost
  those slices carry, and § 7 states it rather than softening it. A slice may register the backend with
  **only its `read-document` half** and let `commit` refuse non-silently until the write half lands (§ 3.1),
  so the read path and the write path need not ship together.
- The **additive read path** (§ 3.1a): a place to report a backend-discovered problem — including a
  structural `malformed-entry` for a serialization fact with no core analog (§ 6.1) — alongside the
  document; the **`unavailable` mask** for fields a read could not obtain; the surviving **document-less**
  problem shape for a fatal finding that precludes a document; and `load`'s **propagation** of every
  document-less result, without which such an outcome would be defined and unreachable (§ 3.2).
- The **store-maintained timestamp note** (§ 3.4.2), for a store that owns `updatedAt` itself and exposes
  no setter: the core's bump obligation is discharged by the store's timestamping, and a writer that sends
  no value for it has not written partially.
- The **two capability declarations** and what each buys (§ 3.4):
  - Declaring **`dependencyTracking: false`** — which both GitHub Projects backends do — takes the
    backend out of the dependency graph entirely: the three dependency fields are neither read nor
    written, dependency detection is never invoked against it, `ready-set` becomes *the `pending` entries
    in ascending `BK-NNNN` order*, `/ptp:backlog-add`'s detection step is a no-op, `/ptp:backlog-edit` has
    no edge/evidence/rejection write points, and the runner's dependency-edge reconciliation does not run.
    What is **not** taken away: the runner's three write points (`take-epic`, `record-links`,
    `settle-run`), the `resume-done` write, the status transition table, the nine-code vocabulary, and the
    generic reachability of `blocked` — all of which hold for every backend. Wiring the writer commands
    against the gate is `0041_04` / `0041_05`'s work; wiring the runner and resume path is `0041_06`'s,
    including the nuance that `blocked` remains reachable while no dependency-rejection mechanism sets it.
  - Declaring **`atomic: false`** exempts the backend from `write-document`'s atomicity guarantee in
    exchange for the four-part substitute contract of § 3.5.
    `0041_05_github-projects-write-path` is its **first and currently only** consumer, and this slice
    accepts that slice's already-written ordered-sequence / partial-failure-report /
    re-read-before-write / fail-stop design as a legitimate realization rather than designing one here.
    `local-files` declares `atomic: true` and `dependencyTracking: true` and is unaffected by either.
- The **four core operations** and the **six write points**, already specified, so the GitHub backend is
  judged against a written interface rather than against a reading of the local implementation.
- The **fatal-condition mapping** slot, so a **format or compatibility** failure has a place to land in
  the existing vocabulary instead of needing a tenth code.

  **What the slot does *not* solve, stated so `0041_03`–`0041_05` are not misled.** The three fatal codes
  are `unparseable-file` (cannot be parsed into the core's shape), `unsupported-version` (the
  compatibility gate rejects the document), and `malformed-file` (no usable envelope). None of them means
  *the store could not be reached* — an auth failure, a 5xx, or a network timeout is not a parse error,
  and reporting it as one would be a confidently wrong answer, the failure mode this whole contract is
  built against. So this slice **does not** claim a transport failure maps cleanly onto the existing
  vocabulary. It claims only that a **format/compatibility** failure does. A store-unreachable result is
  a **genuinely new outcome** that `0041_03`–`0041_05` must introduce — as a `read-document` /
  `write-document` result distinct from both "no backlog yet" and a validation problem, since a
  validation problem is by definition a statement *about a document that was read*. Introducing it is a
  change to the interface those slices own, not a gap in this one; naming it here would be second-backend
  prose this slice forbids itself. What this slice does owe them is the honest boundary, stated above and
  in § 6.1 — **plus the reserved slot itself, and a way out of it**. The store-operations contract
  *reserves* a further `read-document` / `write-document` outcome for "could not reach the store",
  distinct from "no backlog
  yet" and from every validation problem, and leaves its conditions, its reporting, and its recovery to
  the backend that has the failure mode. Reserving is not defining: it names no transport, no error shape,
  and no retry policy, so it is not second-backend prose — and it is what keeps the *"no validation code
  outside this vocabulary"* rule honest instead of forcing a downstream slice to break it. What the slot
  needed beyond reservation, and now has (§ 3.1a, § 3.2): the outcome is **document-less**, its reporting
  obligation attaches **per primitive supplied** so a read-only registration can discharge it, the absence
  of a document is bounded by an exact masking rule, and **`load` propagates it** — an outcome a consumer
  could never be handed would have been reserved and unreachable. `local-files`
  does **not** adopt the reserved outcome here: its silence on filesystem access failures is the
  pre-change behavior this slice preserves rather than a gap it closes (§ 3.1).
- **Two published one-write requirements already scoped to `atomic: true`** (§ 3.5.1), so a non-atomic
  backend's write path is a **counterpart** to them rather than a reinterpretation of an unconditional
  rule, and the merged spec never asserts both an unconditional whole-file write and a dispatched sequence.

  **One boundary recorded rather than left to be discovered.** This amendment scopes the **two**
  requirements whose subject *is* the one-write rule. It does **not** scope the wider *"in the same write"*
  clause class that lives inside other requirements — the transition table's `runBaseline`-on-take clause,
  guard 2's mandatory clear, and the *every settling edit clears `runBaseline` in the same write* rule.
  Those clauses are about **co-location of two mutations in one write**, and the honest statement of what
  the substitute contract does with them is narrower than it is tempting to write: § 3.5 obligation 1
  preserves their **ordering** — every payload write, a `runBaseline` clear included, is dispatched before
  the `status` write — but it does **not** preserve their **co-location in a single write**, because an
  ordered sequence is by construction more than one write. `0041_05`'s own § 1.6 maps exactly these clauses
  onto **two** dispatched writes and states that the spec-side scoping is still owed. So the gap is real,
  not merely notational: these clauses' wording is still unconditional, this slice has **not** amended it,
  and nothing here discharges them. Whether they need their own scoping is a decision this design leaves
  open and does not pre-empt — recorded here so a reader does not read the two scoped requirements as
  having covered the class, and so that `0041_05`'s task 1.2b STOP is understood to stand until the class
  is addressed by a later amendment rather than to have been quietly satisfied by this one.
- The **non-silent refusal** for an unregistered value, which is what makes the intermediate state
  between `0041_01` and `0041_05` safe: a user who sets `backlog.system` to a backend that has not
  shipped yet gets a refusal naming what is registered, never a silent write to the wrong store.
