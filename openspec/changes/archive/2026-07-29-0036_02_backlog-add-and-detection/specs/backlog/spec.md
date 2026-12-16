## ADDED Requirements

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`commands/backlog-add.md` SHALL provide a thin `/ptp:backlog-add` entry point that takes a free-text
epic request and creates exactly one new entry in the backlog file, delegating all methodology to the
`ptp-backlog` skill. The command SHALL NOT restate the schema, the file IO protocol, the id
allocation algorithm, the validation rules, or the dependency-detection contract — all of which the
`ptp-backlog` skill owns.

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

Before allocating an id or writing anything, the command SHALL read and validate the backlog file
through the `ptp-backlog` skill. When the file is absent it SHALL be read as the in-memory empty
backlog and SHALL NOT be created at that point; it SHALL be created on demand by this operation's
single whole-file write, per the skill's creation rule.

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
describe the entry as composed, not as written. The new entry and every edge detection accepts SHALL
be persisted in **one** whole-file write, so no intermediate state exists in which the entry is
present without its detected edges.

After reporting, the command SHALL STOP. It SHALL NOT invoke or chain `/ptp:backlog-run`,
`/ptp:plan`, `/ptp:full`, or any implementation step, SHALL NOT commit, and SHALL NOT archive.

#### Scenario: A free-text request produces one pending entry

- **WHEN** a user runs `/ptp:backlog-add "<free-text epic request>"` against a valid backlog file
- **THEN** exactly one new entry is created with an allocated id, `status: "pending"`, and a
  `description` carrying the request text substantively verbatim, and no clarifying question is asked

#### Scenario: An absent backlog file is created on demand

- **WHEN** `/ptp:backlog-add` runs and the backlog file does not exist
- **THEN** the file is created per the `ptp-backlog` skill's creation rule, the new entry is its first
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

### Requirement: Dependency detection reads a fixed, bounded input set

The `ptp-backlog` skill SHALL define the dependency-detection contract, and every backlog writer that
runs detection SHALL assemble exactly this input set:

1. every backlog entry's `title` and `description`;
2. the capability-name list returned by `openspec list --specs`;
3. the ids of the active change folders under `openspec/changes/`.

Detection SHALL read **names only** from sources 2 and 3. It SHALL NOT read the body of any
capability spec, the body of any change artifact (`proposal.md`, `design.md`, `tasks.md`, spec
deltas), or any source file. The `openspec list --specs` name list SHALL be retained rather than
dropped as an optimization: capability overlap between two epics is the highest-signal edge available
and the list is a single call returning a small number of short strings.

This bound is fixed. A detection implementation SHALL NOT widen it to obtain more signal and SHALL
NOT narrow it below the three sources above.

#### Scenario: Detection grounds an edge in a shared capability name

- **WHEN** two backlog entries' descriptions both name work against the same capability that appears
  in the `openspec list --specs` name list
- **THEN** detection may propose an edge between them, grounded in that capability-name overlap,
  without having read either capability's spec body

#### Scenario: Detection does not read artifact bodies

- **WHEN** detection runs while active change folders exist under `openspec/changes/`
- **THEN** only those folders' ids are read, and no `proposal.md`, `design.md`, `tasks.md`, or spec
  delta body is consulted

### Requirement: Detection evaluates candidate edges in both directions on every add

Every operation that runs dependency detection SHALL evaluate candidate edges in **both** directions
for the subject entry `E` and every other entry `T`: the forward candidate "`E` depends on `T`" and
the reverse candidate "`T` depends on `E`". This analysis SHALL be mandatory on every add on which
detection runs at all, never conditional, never skipped, and never limited to the forward direction.
The one exception SHALL be the suppression case defined above: when the loaded file carries a
writer-eligible structural defect, detection does not run, no candidate is proposed in either
direction, and the add proceeds and reports the defect. Detection SHALL NOT be skipped or narrowed on
any other ground. Permission to write onto
another entry governs only whether such a write is allowed at all; it SHALL NOT be read as making the
analysis optional.

A candidate edge "`A` depends on `B`" SHALL be judged against a single criterion: the work `B`
describes must land before the work `A` describes can proceed — because `A` builds on, extends, or
modifies an artifact, capability, schema, skill, or command that `B` introduces. Detection SHALL
propose the edge when the bounded inputs plainly establish that ordering, and SHALL NOT propose one
merely because two entries are topically related or touch the same area with no ordering constraint
between them. An implementation that evaluates every pair but declines to propose an edge where a
bounded input plainly establishes the ordering SHALL NOT be conformant: judgment is reserved for
relationships the bounded inputs leave genuinely ambiguous, not for the plain cases.

Mandating both directions fixes the **candidate scope**, not the outcome. Detection is LLM judgment
and SHALL NOT be described as reproducible: the same add run twice may legitimately propose different
edges. The determinism this contract guarantees is downstream — given a saved backlog file, ready-set
computation and run ordering are pure functions of that file, because they read only materialized
fields.

#### Scenario: A plainly-established prerequisite produces an edge rather than a declination

- **WHEN** an existing entry's `description` introduces the schema, capability, or command that a
  newly-added entry's `description` says it extends or builds on
- **THEN** detection proposes the forward edge from the new entry to that existing entry, because the
  bounded inputs plainly establish the ordering and the case is not one of genuine ambiguity

#### Scenario: Topical overlap without an ordering constraint produces no edge

- **WHEN** two entries' descriptions concern the same general area but neither describes work that must
  land before the other's can proceed
- **THEN** detection proposes no edge between them in either direction

#### Scenario: An existing entry gains a reverse edge

- **WHEN** a new epic is added that an existing `pending` entry plainly depends on
- **THEN** detection writes that reverse edge onto the existing entry's `dependsOn`, rather than
  considering only edges out of the newly-added entry

#### Scenario: Both directions are considered even when only one produces an edge

- **WHEN** detection runs for a newly-added entry
- **THEN** both the forward and the reverse candidate are evaluated for every other entry, and an
  absent edge reflects a judgment that no dependency exists rather than a direction that was never
  examined

### Requirement: Detection writes are additive only

Dependency detection SHALL be additive with respect to the edge set. It MAY add an id `B` to entry
`A`'s `dependsOn` when `B` is absent from both `A.dependsOn` and `A.dependencyRejected`.

Detection SHALL NOT remove any id from any `dependsOn`. It SHALL NOT rewrite an edge it added in an
earlier operation. It SHALL NOT write to `dependencyRejected`. It SHALL NOT modify `status`,
`changeEpics`, `attributionWarnings`, `runBaseline`, `id`, or `createdAt` on any entry, and SHALL NOT
modify `title`, `description`, or `notes` on **any** entry, including the invocation's own subject —
detection's only writes are edges, evidence, and `updatedAt`. Composing or editing those content
fields on the subject SHALL be the invoking command's own primary write, governed by that command's
contract (`/ptp:backlog-add`'s composition rule above, `/ptp:backlog-edit`'s in `0036_03`), never an
act of detection.

Removal of an edge SHALL be **only** a user act, performed through `/ptp:backlog-edit`, which moves
the edge into `dependencyRejected`. The consequence SHALL be accepted explicitly rather than worked
around: an edge detected on flawed reasoning persists until a human removes it. This asymmetry is
deliberate — a stale extra edge only over-serializes the run, whereas a detector empowered to delete
edges could silently un-order genuinely dependent work on the same non-reproducible judgment that
created the edge.

A candidate edge already present in the write-target's `dependsOn` SHALL be treated as an ordinary
no-op rather than as a refusal. This already-present classification SHALL be evaluated **first**,
ahead of every refusal check including the target-status check, and SHALL settle the candidate
outright. An already-present edge on a `done` or `in-progress` write-target is therefore a silent
no-op and SHALL NOT be reported as a `target-status` refusal, because detection is attempting no write
at all and the refusal checks govern only attempted writes. Without this precedence the two rules
would both match such a candidate and the contract would be ambiguous where `/ptp:backlog-edit`
re-runs detection over entries that already carry edges.

#### Scenario: Re-running detection never removes an edge

- **WHEN** detection runs against a backlog whose entries already carry edges
- **THEN** no id is removed from any `dependsOn` and no existing edge is rewritten, whatever the
  detector's current judgment about those edges

#### Scenario: Detection never populates the rejection list

- **WHEN** detection declines to propose an edge, or refuses a candidate on any ground
- **THEN** no id is written to any entry's `dependencyRejected`, which only `/ptp:backlog-edit`
  populates

#### Scenario: An already-present edge is a no-op

- **WHEN** a candidate edge is proposed that already exists in the write-target's `dependsOn`
- **THEN** nothing is written for it, its existing `dependencyEvidence` entry is left untouched, and
  it is not reported as a refusal

### Requirement: Every edge detection writes carries evidence provenance

When detection adds an edge `B` to entry `A`'s `dependsOn`, it SHALL write a one-line rationale at
`A.dependencyEvidence[B]` in the same write, citing which of the bounded inputs grounded the edge.
Detection SHALL NOT write an evidence entry for an edge it did not add in that operation, and SHALL
NOT overwrite the `dependencyEvidence` entry of an edge already present in `A.dependsOn`.

One narrow replacement SHALL be permitted, to keep the rules satisfiable against a hand-edited file: a
**residual** evidence entry — one whose key names an edge absent from `A.dependsOn` — SHALL be replaced
by the current rationale when detection adds that very edge in this operation. Without the exception,
adding an edge whose stale evidence a hand edit left behind would have to both write a current
input-citing rationale and preserve the old value, which no behavior can satisfy. Detection SHALL NOT
otherwise touch a residual entry: one whose edge it is not adding SHALL be left exactly as found,
since repairing it is a user act through `/ptp:backlog-edit`.

Because detection writes evidence for exactly the edges it adds and for no others,
`dependencyEvidence` SHALL serve as a **provenance convention that detection upholds over its own
writes**: an edge detection added carries an evidence entry, and an edge detection did not add is left
without one.

This SHALL be stated as a convention rather than as a validated file invariant. The backlog file is
hand-editable and `0036_01`'s validator constrains `dependencyEvidence` keys only to ids that name an
existing entry — it does not require an evidence key to correspond to an edge in `dependsOn`. A
hand-written file MAY therefore carry an evidence entry for a user-entered edge, or a residual one for
an edge that is no longer present. Detection SHALL NOT repair such an entry, since the additive-only
prohibitions forbid it, and SHALL NOT treat the marker as authoritative for anything beyond audit. Run
ordering SHALL ignore the distinction entirely — `dependsOn` is the single authoritative edge set — so
the marker exists so that a reader can audit why an edge exists. It SHALL NOT be treated as proof of
authorship after the fact: a hand edit can leave an edge marked or unmarked either way, so the marker
is non-authoritative inspection metadata, not a record detection may rely on to establish that it,
rather than the user, added a given edge in some earlier operation.

#### Scenario: A detected edge is auditable

- **WHEN** detection adds an edge to an entry's `dependsOn`
- **THEN** the same write records a one-line rationale for that edge in that entry's
  `dependencyEvidence`, naming the input that grounded it

#### Scenario: A user-entered edge stays unmarked

- **WHEN** an entry's `dependsOn` holds an edge that detection did not add
- **THEN** detection writes no `dependencyEvidence` entry for it rather than manufacturing a
  rationale — so an edge the file carried unmarked stays unmarked, and one a hand edit already
  marked is left exactly as found rather than being cleared

### Requirement: `dependencyRejected` is consulted on the entry being written to

For a candidate edge "`A` depends on `B`", the **write-target** SHALL be `A` — the entry whose
`dependsOn` would gain `B`. Detection SHALL refuse the candidate when `B` appears in
`A.dependencyRejected`, and SHALL evaluate that check against `A` regardless of which entry the
invocation nominally targets.

This SHALL hold for reverse edges specifically: a rejection recorded while editing entry `Y` SHALL
survive a later, unrelated `/ptp:backlog-add` or `/ptp:backlog-edit` of entry `X` that proposes the
same `Y → X` edge from the other end. A refusal on this ground SHALL be reported, not silent.

#### Scenario: A rejection survives an add from the other end of the edge

- **WHEN** entry `Y`'s `dependencyRejected` contains `X`, and a later operation on `X` proposes the
  reverse candidate "`Y` depends on `X`"
- **THEN** the edge is refused because the write-target `Y` rejected it, nothing is written to `Y`,
  and the refusal is named in the report

#### Scenario: The invocation's own rejection list does not gate another entry's write

- **WHEN** a reverse candidate would write onto entry `Y` and the id appears in the invocation's
  subject entry's `dependencyRejected` but not in `Y`'s
- **THEN** the check is evaluated against `Y`'s `dependencyRejected`, which is the write-target's

### Requirement: Automatic edge writes are refused onto `done` and `in-progress` targets

Detection SHALL restrict its automatic edge writes, in **both** directions, to write-target entries
whose status is `pending`, `blocked`, or `cancelled`. A candidate whose write-target is `done` or
`in-progress` SHALL be refused and SHALL be reported, naming the target entry and its status, so that
a real dependency noticed too late is surfaced rather than silently dropped.

An edge onto a `done` entry asserts an ordering that has already been violated — the work shipped
without the prerequisite — and is unenforceable by construction, since only `pending` entries enter
the ready set. An edge onto an `in-progress` entry cannot be honoured either, because that epic is
executing and the runner is mid-write on it.

`cancelled` and `blocked` write-targets SHALL remain permitted even though a `cancelled` entry, like a
`done` one, is a status no work runs from. The distinction SHALL be reversibility: a `cancelled` entry
can be revived to `pending` through `/ptp:backlog-edit`, at which point an edge written onto it becomes
live and enforceable, whereas a `done` entry has no corresponding revival and an edge onto it could
only ever document an ordering already violated.

A user MAY still record such an edge deliberately through `/ptp:backlog-edit`, which is a
status-aware human act. This restriction SHALL apply to automatic detection writes only.

#### Scenario: A reverse edge onto a done entry is refused and reported

- **WHEN** detection proposes a reverse candidate whose write-target entry has status `done`
- **THEN** nothing is written to that entry, and the report names the entry, its status, and the
  refused edge

#### Scenario: A reverse edge onto a running epic is refused

- **WHEN** detection proposes a reverse candidate whose write-target entry has status `in-progress`
- **THEN** the edge is refused and reported rather than written, so no automatic edge lands on an
  entry the runner is currently writing

#### Scenario: Blocked and cancelled targets still accept automatic writes

- **WHEN** detection proposes a candidate whose write-target entry has status `blocked` or `cancelled`
- **THEN** the status rule does not refuse it, and it proceeds to the cycle check like any other
  candidate

### Requirement: The cycle check is evaluated atomically over the complete candidate edge set

Detection SHALL assemble every candidate edge that survived the unknown-id, self-edge,
`dependencyRejected`, and target-status checks, and SHALL test the graph formed by the existing
`dependsOn` edges **together with all surviving candidates** for cycles in a single evaluation.

When that graph is acyclic, every surviving candidate SHALL be accepted. When it is cyclic, **every**
surviving candidate SHALL be discarded together and the report SHALL name the candidate cycle.
Detection SHALL NOT validate candidates one at a time and SHALL NOT write the subset that happened to
validate first, because two candidates that are each individually acyclic — such as `X → Y` and
`Y → X` — form a cycle together, and per-edge validation would make the written file a function of
evaluation order rather than of the analysis.

When the pre-existing graph itself already carries a writer-eligible structural defect, detection
SHALL write no candidate edge at all, per the precondition rule above, rather than attempting to
distinguish a pre-existing cycle from one the candidates introduce.

The all-or-nothing unit SHALL be the candidate edge set, not the whole invocation. The invocation's
own primary write — entry creation for `/ptp:backlog-add` — SHALL still proceed, so a cycle among
candidates never discards the user's free-text request.

#### Scenario: Two individually-acyclic candidates that form a cycle are both discarded

- **WHEN** detection proposes both `X → Y` and `Y → X` in one operation, each of which is acyclic
  against the pre-existing graph
- **THEN** neither edge is written, the whole candidate set is discarded, and the report names the
  candidate cycle

#### Scenario: A cycle refusal still creates the added entry

- **WHEN** `/ptp:backlog-add`'s detection assembles a candidate set that would make the graph cyclic
- **THEN** the new entry is still created with an empty `dependsOn`, and the report names the
  discarded cycle so the user can repair the graph through `/ptp:backlog-edit`

### Requirement: Detection reports every entry it modified and every candidate it refused

An operation that runs dependency detection SHALL report, non-silently: the entry it created or
edited; **every** entry it modified, named individually — including reverse-edge targets the user did
not mention — with the edges written to each and their evidence lines; and **every** refused
candidate with its ground, one of `unknown-id`, `self-edge`, `rejected-by-target`, `target-status`
(naming the target's status), or `cycle` (naming the cycle).

Two of those grounds — `unknown-id` and `self-edge` — SHALL be **backstops rather than ordinary
outcomes**. Under the candidate scope defined above, every candidate endpoint is an existing entry and
the subject is never paired with itself, so detection-proposed candidates cannot produce either
ground; and a file already carrying a dangling or self edge is a writer-eligible structural defect
that
suppresses detection entirely while the add itself proceeds, so no candidate is evaluated against such
a file at all. They SHALL be retained because this contract is reused unchanged
by writers whose candidate edges can originate from user input rather than from detection
(`/ptp:backlog-edit`, slice `0036_03`). Either ground firing against a detection-proposed candidate
SHALL be reported as an upstream contract violation rather than as a routine refusal.

These refusal grounds SHALL be a detection-refusal vocabulary distinct from the `ptp-backlog` skill's
validation problem codes, three of which (`unknown-id`, `self-edge`, `cycle`) share a name with them. A
validation problem SHALL mean a defect already present in the file, which under the writer-eligibility
rule either stops the add outright or suppresses detection while the add proceeds; a refusal ground
SHALL mean a candidate edge detection declined to write to a file whose graph was sound enough for
detection to run. Detection SHALL NOT report a refusal as a validation problem.

When no other backlog entries existed to compare against, the report SHALL say so explicitly rather
than omitting the detection result. Silently editing a record the user did not ask about, and
silently dropping a refused candidate, SHALL both be treated as failures of this requirement.

#### Scenario: A reverse-edge write is named in the report

- **WHEN** detection writes an edge onto an entry other than the invocation's subject
- **THEN** the report names that entry, the edge written to it, and the evidence line recorded for it

#### Scenario: Refusals are enumerated rather than dropped

- **WHEN** detection refuses candidates on the rejected-by-target, target-status, and cycle grounds —
  the grounds reachable from detection-proposed candidates
- **THEN** each refusal appears in the report with its ground, rather than the operation reporting
  only what it wrote

### Requirement: README documents `/ptp:backlog-add`

The README SHALL document `/ptp:backlog-add` in both its command catalog and its Quick-reference
card, each in the format its own location already uses: the command catalog in the established
bold-command + em-dash prose format, and the Quick-reference card in that card's existing
arrow-and-comment column format. The entry
SHALL state that the command takes a free-text epic request, creates one backlog entry, runs
dependency detection in both directions, and is autonomous.

The plugin manifests SHALL remain command-free: `/ptp:backlog-add` SHALL be discovered from
`commands/backlog-add.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added to any
manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-add` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as
  the surrounding entries

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-add.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it
