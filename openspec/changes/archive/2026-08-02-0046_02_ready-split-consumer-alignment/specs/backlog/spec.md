# backlog — delta for `0046_02_ready-split-consumer-alignment`

The consumer half. `0046_01_status-enum-and-default-columns`'s `backlog` delta explicitly deferred four
requirements to this slice: `/ptp:backlog-add`'s creation, the pre-dispatch snapshot's ready-set remark,
the creation-orphan repair, and the status commit's option selection. This delta closes that gap —
re-pointing each from the retired `pending` value onto the `backlog` / `ready` split, so that after archive
`openspec/specs/backlog/spec.md` agrees with the shipped `skills/ptp-backlog-write/SKILL.md` and
`commands/backlog-add.md` rather than continuing to require a value the enum no longer has.

A **fifth** requirement is modified for the same reason though `0046_01` did not enumerate it: *A settling
edit's `runBaseline` clear is a payload write dispatched before the status commit* names `pending` twice as
the status a settled entry's baseline is destroyed from, matching the two `runBaseline`-clear grounds this
slice re-points in `skills/ptp-backlog-write/SKILL.md`. Leaving it would strand the same stale value the
four deferred requirements carry.

**Scope note.** Only the five requirements named above are touched, and each body is reproduced
**verbatim** except for the substitutions `design.md` §1 fixes, plus the scenarios noted below that record
behavior this slice adds. **No scenario is removed and no obligation is narrowed** — this slice re-points
existing rules and creates none. The enum, the default option table, the ready-set predicate, and the
transition table remain `0046_01`'s, unmodified here.

## MODIFIED Requirements

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`/ptp:backlog-add` SHALL accept a free-text epic request, create **exactly one** new entry, and persist it
through the ordered write sequence, reporting every entry it touched.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require a **non-empty request** in the text remaining after that
token is stripped, and otherwise STOP in the outer session — before the branch guard and before any main
run — never inventing an epic to fill an empty request; run the `ptp-branch-guard` preamble; then start
exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt
states that the main run's own branch-guard check is a no-op and that it must not launch
`ptp-branch-prep`. The main run SHALL start no further main run.

Inside the main run the command SHALL read and validate through the store contract's writer-eligibility
rule, compose the entry in memory, and then **persist it as one operation of the ordered write sequence**
— item creation carrying the composed title and body, then **`status: backlog`** as the single commit
write, with the pre-dispatch snapshot, the pre-write field check, and the write journal all applying.
**No identifier SHALL be allocated and none SHALL be written**: the created entry's `id` is the node id the
creation returned, so a creation SHALL be **two dispatches**. The entry's `status: backlog` SHALL be the
operation's **commit**, not part of composition's write; composition itself is unchanged. `backlog` — not
`ready` — is the committed status: a freshly added epic SHALL be recorded as **not yet ready to run**,
never as immediately runnable.

The command SHALL NOT claim that persistence is a single durable write, and SHALL NOT claim that no
intermediate state exists. An intermediate state — an item created and carrying its full payload, with its
`status` absent — is **observable**, and the guarantee the command offers is that such a state is **inert
and reported**: no transition was committed, the journal names every row's outcome, and the orphan repair
is directed in the sequence's own order.

*If any step refuses, nothing is written* SHALL be retained **for refusals** and SHALL NOT be extended to
failures: a **failure** mid-sequence is governed by the journal and its verdicts, and the command SHALL NOT
describe such a failure as leaving the store unchanged. The refusal guarantee SHALL remain scoped to the
backlog store, the outer-session `ptp-branch-guard` preamble having possibly already cut a feature branch,
and the command SHALL NOT be described as having left the repository untouched.

On a **settled** creation the report SHALL, in addition to naming the created entry's `id`, `title`, and
`status`, **state that the entry is not yet ready to run** and name **`/ptp:backlog-edit` performing
`backlog` → `ready`** — the transition table's row, cited and never copied — as the promotion that makes
`/ptp:backlog-run` able to take it. That statement is scoped exactly as the identity-naming obligation is:
it presupposes the entry carries `backlog`, so under an unresolved-create or unresolved-commit verdict it
is **withheld with the status**, never printed beside a status the report does not yet know.

The command SHALL be autonomous — it SHALL ask no clarifying questions and SHALL NOT pause for approval —
and SHALL NOT chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and SHALL NOT
commit or archive.

#### Scenario: A new entry is created and committed last, not yet ready to run

- **WHEN** `/ptp:backlog-add` persists a composed entry
- **THEN** the item is created with its title and body, `status: backlog` is written last as the single
  commit, no identifier write is dispatched at any point, and the report states that the entry is not yet
  ready to run and names `/ptp:backlog-edit` performing `backlog` → `ready` as the promotion

#### Scenario: A partial creation is reported, not claimed away

- **WHEN** the item landed and the `status` commit then failed — the reachable partial shape under a
  mapping whose creation call already carries every body-borne payload field
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the orphan by **node id**
  and title, states that its `status` is absent, and directs the repair — which under that mapping is
  **setting `Status` alone**, every payload field having landed with the item — and the command does not
  claim the store is unchanged, nor does it state a readiness the entry does not yet have

#### Scenario: A refusal still writes nothing

- **WHEN** the writer-eligibility rule obliges a STOP
- **THEN** nothing is dispatched and the guarantee is scoped to the backlog store

### Requirement: A creation whose commit did not land leaves one repairable orphan shape

Where a creating operation's existence stage landed and its commit did not, the item SHALL exist on the
board carrying its full composed payload and — **on a board satisfying the write contract's premise that
creating an item does not populate the mapped `status` field** — **no `Status`**. That state SHALL be an
ordinary entry carrying a `malformed-entry` on `status` — structural, so entries still render and the
**ready set is withheld** — and SHALL NOT be described as an unmanaged item, as blocking nothing, or as a
defect of the identifier.

That premise SHALL be stated as **load-bearing** rather than assumed silently, the bound that formerly made
it safe — an item not being an entry until its identifier was written — having evaporated with the identity
stage. Where a board's **own automation stamps `Status` on add**, the premise does not hold and the item
will carry a `Status` this operation did not commit.

That case SHALL be **reported and SHALL NOT be worked around**. The report SHALL be grounded on what the
operation actually knows — the commit row's own outcome, and the `Status` **observed** by the verification
read the journal already performs — and SHALL NOT require distinguishing a board-stamped `Status` from a
committed one, which is not decidable from a value alone. Concretely: where the commit row did not land and
the item nevertheless carries a `Status`, the report SHALL name the observed value, SHALL NOT claim the
commit landed, SHALL NOT assert the value is the intended **`backlog`**, and SHALL direct the user to
inspect the item before any repair. **No new detection step, no automation probe, and no compensating write
SHALL be introduced** — the obligation is on the report's honesty, not on a new branch of behavior.

The terminal report SHALL name the item by **board node id and title**, SHALL state that its `Status` is
unset and what an unset `Status` costs, and SHALL direct exactly one repair: **set the item's `Status` on
the board to the intended `backlog`**, or repair it through `/ptp:backlog-edit` against that node id. The
payload-restore step SHALL be stated as **vacuous** wherever the creation call itself carried every
payload field, rather than directing an edit that would change nothing. `backlog` — never `ready` — is the
intended value: the only creating writer is `/ptp:backlog-add`, and its own commit is `backlog`, so the
orphan is a half-finished **creation**, not a half-finished promotion.

The absent `status` SHALL NOT be softened, no default SHALL be invented, and **no compensating delete
SHALL be offered**.

Where the item enumeration did not complete, the report SHALL name every **observed** candidate by board
node id and title and SHALL state that further candidates may exist; where it did complete, the report
SHALL NOT claim otherwise.

#### Scenario: A board that stamps Status on add is reported, not worked around

- **WHEN** a creation's commit row did not land and the item is nevertheless observed carrying a `Status`
- **THEN** the report names the observed value, does not claim the commit landed, does not assert the value
  is the intended `backlog`, directs the user to inspect the item before any repair, and introduces no
  detection step, no automation probe, and no compensating write

#### Scenario: A failed commit leaves one named, repairable orphan

- **WHEN** a creation's existence stage lands on a board that does not stamp `Status` on add, and its
  `status` commit fails
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the item by node id and
  title, states that its `Status` is unset and that the ready set is therefore withheld, directs setting
  `Status` to `backlog`, and offers no delete

#### Scenario: A hand-added card is an entry, not an unmanaged item

- **WHEN** a human adds a card to the board and sets no `Status`
- **THEN** it is an entry, a `malformed-entry` on `status` is reported naming it by node id, every entry
  still renders, the ready set is withheld, and `/ptp:backlog-edit` against that node id can repair it

### Requirement: The status commit selects a board option from the resolved table and refuses when none exists

When an operation commits a `status` value, it SHALL write the board `Status` option whose **normalized
name** — trimmed and compared case-insensitively, the same normalization the read applies — is the
**first** name in the **resolved status-option table**'s row for that status **that the board's `Status`
field actually offers**. The selection SHALL be deterministic: it SHALL NOT depend on board option order,
option position, option color, or any preference of ptp's own beyond the order of names in the resolved
row, which is the user's own ordering.

Under the default table this SHALL select the option a board set up per the documented board setup
actually carries: the `ready` row being `ready` then `Ready`, a board offering `Ready` and not `ready`
SHALL be written `Ready`. A rule that always wrote a row's first name regardless of what the board offers
SHALL NOT be adopted — it would select `ready`, which a board created per the documented setup does not
offer, and fail on the most common board there is. The **`backlog`** row SHALL behave identically, and it
is the row `/ptp:backlog-add`'s commit resolves against, which makes it the most common commit on a fresh
board.

**Where the resolved row does not identify exactly one board `Status` option — because the field offers
NONE of the row's names, or because it offers MORE THAN ONE option whose normalized name matches the
selected name — the operation SHALL be REFUSED on the pre-dispatch snapshot, BEFORE the existence
stage.** Nothing SHALL be dispatched and the operation's verdict SHALL be `refused`. The refusal SHALL
name: the entry, the target status, the resolved row's accepted names, the board's actual `Status`
option names, and both repairs — configuring `backlog.statusOptions`, or fixing the options on the board.
It SHALL restate that ptp creates no `Status` option.

The ambiguous branch SHALL NOT be resolved by picking one of the matching options, whether by board
option order, position, color, or declaration order — that is the very board-order dependence the
selection rule above forbids, and it mirrors the `never resolved by picking one` doctrine already applied
to a normalized-name collision on a required carrier. The ambiguity SHALL be a **write** concern only:
an item carries exactly one option and every matching option normalizes into the same row, so the read's
`status` SHALL remain unambiguous and SHALL NOT raise a problem on this ground.

The refusal SHALL be a **state-derived** check evaluated on the snapshot, which the writer contract
already permits to refuse; it SHALL NOT introduce a new stage, a new verdict, or a new ordering concept.

**The pre-existence placement SHALL be justified rather than left as a detail.** On a creating operation
a refusal taken at the commit stage would leave an item already created with no `Status`, which is an
entry carrying a `malformed-entry` on `status` that withholds the ready set for the whole backlog — and
the orphan repair for it is *set the item's `Status` to `backlog`*, which is the very write that has no
option to select. A commit-time refusal would therefore manufacture an **unrepairable** orphan out of a
configuration typo. Refusing first SHALL leave **no item** on the board.

This rule SHALL NOT be reported as the existing **no-op** refusal, which covers the different case of a
`status` write that changes nothing on a board that does carry the option. It SHALL NOT alter the
status-commit invariant, which governs what must have landed before a commit is dispatched rather than
whether a commit is dispatchable at all.

#### Scenario: The default table resolves to the documented board's spelling

- **WHEN** an operation commits `status = ready` against a board created per the documented setup (which
  offers `Ready` and not `ready`)
- **THEN** the write selects `Ready`, deterministically and without regard to board option order,
  position, or color

#### Scenario: A fresh board's most common commit resolves against the backlog row

- **WHEN** `/ptp:backlog-add` commits `status = backlog` against a board created per the documented setup
- **THEN** the write selects `Backlog` by the same rule the `ready` row uses

#### Scenario: The row's ordering is the user's

- **WHEN** the resolved `in-progress` row is `Doing`, `WIP` and the board offers both options
- **THEN** the commit writes `Doing`, the first name in the row

#### Scenario: A creation whose status has no board option creates nothing

- **WHEN** `/ptp:backlog-add` would commit `backlog`, and the board's `Status` field offers no option
  matching any name in the resolved `backlog` row
- **THEN** the operation is refused on the snapshot before the existence stage, no item is created, no
  write is dispatched, the verdict is `refused`, and the refusal names the target status, the row's
  accepted names, the board's actual options, and both repairs

#### Scenario: No matching option refuses before anything is dispatched

- **WHEN** the board's `Status` field offers none of the resolved row's names for the status an operation
  must commit
- **THEN** the operation is refused on the pre-dispatch snapshot before the existence stage, no item is
  created, nothing is dispatched, the verdict is `refused`, and the refusal names the entry, the target
  status, the resolved row's accepted names, the board's actual option names, and both repairs

#### Scenario: An edit whose status has no board option refuses without writing payload

- **WHEN** an edit would commit `cancelled`, and the board offers no option matching any name in the
  resolved `cancelled` row
- **THEN** the operation is refused before any dispatch, no payload row is written, and the entry is
  left exactly as the snapshot found it

#### Scenario: More than one matching option refuses rather than picking one

- **WHEN** the board's `Status` field offers more than one option whose normalized name matches the
  resolved row's selected name
- **THEN** the operation is refused on the same grounds as the no-match case, and no option is chosen by
  board order, position, or color — while a read of an item carrying either option still yields an
  unambiguous `status` with no problem raised

#### Scenario: The refusal is not reported as a no-op

- **WHEN** the refusal fires because the board carries no matching option
- **THEN** it is reported as a refusal naming the missing option, and not as the no-op refusal reserved
  for a status write that would change nothing

### Requirement: Every writer takes a pre-dispatch snapshot and binds every decision to it

A writer SHALL re-read through the read path immediately before its first dispatch — after every **static** refusal check and before any write — and SHALL bind every decision of the operation to that snapshot.

*Static* SHALL mean decidable without reading the store: the
argument grammar, the `model:` parse, an empty request, an unrecognizable mutation. Every
**state-derived** check SHALL be evaluated **on** the snapshot and MAY still refuse.

The snapshot SHALL read:

- **every pre-existing item the operation will write to, in full** — a creation's own subject item does not
  exist yet and is represented by its composed intended values until W1 creates it; and
- when the operation **creates** an item, the **pre-existing match set** for its intended creation
  payload — which board items already match the payload W1 will be dispatched with. This census SHALL be
  **complete over the project** and SHALL read each item's payload carriers.

No snapshot SHALL read the store in order to allocate an identifier, no identifier being allocated.

Every decision of the operation SHALL bind to **this snapshot and to no earlier one**: writer eligibility,
the transition-table check, the recovery gate, reconciliation's diff, and the availability table.

**A writer that consumes something the read path withholds under degraded scope SHALL refuse.** Where the
transport can enumerate board items but cannot return archived ones, the read path raises no problem code
and still proceeds, but it withholds exactly one thing — the **ready set** — because an incomplete set of
`ready` entries can put the wrong entry at the **head** of the canonical order. A writer SHALL refuse
**exactly when it consumes it**, naming archived unreachability as the cause: `/ptp:backlog-run`, which
consumes the ready set, SHALL refuse at the top of the iteration. A withheld ready set SHALL **NOT** be
classified as an empty one, which would report the backlog exhausted when it is merely unreadable in part.
`/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` SHALL proceed, consuming it not.

This state SHALL NOT be conflated with the preflight **verdict**, whose vocabulary cannot express it — but
it SHALL NOT be described as unobservable to the preflight, nor as one a writer meets only in its snapshot.
Archive reachability SHALL be established **only** from the capability preflight's **record**, **only**
where that record publishes it as a capability fact, and SHALL **never** be inferred from the result set;
where the record publishes no such fact, the read degrades. No artifact SHALL describe the degraded state
as a rare or conditional contingency while the record publishes no such fact, that being the condition
under which it is the **standing** state.

A snapshot read MAY be retried within a bounded budget, ambiguous or not, a read being idempotent and
unable to half-apply. On exhausting that budget the operation SHALL **halt before any write**: nothing
dispatched, every plannable row `not-dispatched`, verdict `refused`, and the report naming **which read
could not be completed** rather than a difference or a decision it never made.

#### Scenario: A state-derived refusal is computed from the snapshot

- **WHEN** an edit's requested transition is illegal
- **THEN** the refusal is computed from the snapshot the operation just took, not from an earlier read,
  and nothing is dispatched

#### Scenario: Degraded scope refuses only the ready-set consumer

- **WHEN** the transport cannot return archived items
- **THEN** `/ptp:backlog-run` refuses at the top of its iteration naming archived unreachability, while
  `/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` all proceed

#### Scenario: A withheld ready set is not an exhausted backlog

- **WHEN** `/ptp:backlog-run` recomputes and the read path withholds the ready set under degraded scope
- **THEN** the run refuses at that iteration naming the cause, and does not report the empty-ready-set
  terminal state

#### Scenario: An unreadable target halts before any write

- **WHEN** the target item cannot be read within the snapshot's retry budget
- **THEN** the operation halts before dispatching anything, the verdict is `refused`, and the report names
  the read that could not be completed

### Requirement: A settling edit's `runBaseline` clear is a payload write dispatched before the status commit

Every edit that settles a stale `in-progress` entry SHALL dispatch its `runBaseline` clear as a **payload
write**, in the schema's canonical field order — which places it **after `changeEpics` and
`attributionWarnings`**, the two reconciliation appends — and SHALL dispatch the settling
`status` write as the **commit**, last of all. The reverse order SHALL NOT be used.

The clear SHALL NOT be described as **last among the payload writes**: canonical key order places
`notes` after `runBaseline`, so the clear is not last in **row** order. Where the mapping places `notes`
on the **same carrier** as the clear and the reconciliation appends — as it does today, all four riding the
item body — canonical order SHALL be understood as ordering the **rows within one dispatch**, not four
dispatches in time; `notes` **co-lands** with the clear and SHALL NOT be described as dispatching after it.
The only ordering this rule governs is **the body write before the `status` write**, those being genuinely
distinct carriers. What the ordering guarantee asserts, and all it needs to assert, is that the clear lands
**no earlier than every reconciliation append of the same operation**, which co-landing satisfies a
fortiori.

Four grounds SHALL be recorded, the first as a derivation rather than a preference:

1. **The residual is information-lossless.** Payload rows are **planned** in canonical field order and the
   sequence is fail-stop, so the clear can only land **no earlier than** every reconciliation append of the
   same operation: everything the baseline was evidence for is already durable when it is discarded. This
   SHALL be phrased as *no earlier than* and SHALL NOT be phrased as *after*, which would assert a temporal
   separation the landed mapping does not produce — the appends and the clear sharing the body carrier and
   therefore **co-landing**, which satisfies the ground **a fortiori**. The canonical-order argument SHALL
   be retained as what carries the ground if the fields are ever placed on separate carriers. The reverse
   order carries no such guarantee, a failure being able to settle the entry before the recovered prefixes
   are written.
2. **The residual is a state the contract already specifies completely** — not reconciled, still gated (the
   gate's trigger being `in-progress` plus a status-changing instruction, never staleness), evaluated on
   existing holdings, with every refusal stating that no diff was possible.
3. **The reverse order's residual is strictly worse in three ways** — a `cancelled` entry becomes a
   permanent phantom no writer could ever clear, which is the state the cancellation guard's mandatory
   clear exists to prevent; a **`ready`** entry's baseline is silently destroyed by the next take, and a
   `blocked` entry's by `/ptp:backlog-continue`'s resume clear or by a reset-then-take — never by a take
   directly, the runner taking only **`ready`** entries, so the two routes SHALL NOT be stated as one; and,
   decisively, the reverse order leaves a **settled** entry that has left the gate, so the user
   is never asked again, whereas this order leaves an unsettled entry the gate still holds.
4. **The reverse order would be a per-operation exception whose boundary leaks** — `status`-last is derived
   across every status-writing operation, and an exception here would license writing `status` first at the
   runner's take, where the resulting entry holds no `changeEpics` and is genuinely stranded.

The **accepted residual** SHALL be an entry left `in-progress` with a **null** `runBaseline`. Its cost
SHALL be named rather than argued away: a prefix minted by a **later** crash on that same entry can then be
recovered only from the report, no diff being possible.

The residual SHALL be **detected by two layers**. In-operation: an operation whose `runBaseline` row's
outcome is `landed` or `landed (verified by re-read)`, **and whose snapshot value for that field was
non-null**, **while** its commit row's outcome is `failed` **or** `not-dispatched`, **has
produced the residual** and SHALL name it. An `unresolved` commit row SHALL **NOT** satisfy that test: it is
the one case in which the `status` write may have landed, so an operation SHALL NOT assert that the
transition was not committed or that the entry is still `in-progress`. Such an operation SHALL instead
report that the baseline **was** cleared, that the transition **may or may not** have committed, the cleared
value **verbatim** — that obligation surviving, the value being gone either way — and SHALL direct
inspection before any retry. A `skipped-identical` baseline row SHALL **NOT** satisfy that
test: it means the field was already null, so the operation cleared nothing, produced nothing, and has no
cleared value to print. Such an operation SHALL report the state as **pre-existing**, SHALL state that no
diff was possible, and SHALL NOT claim to have cleared a baseline or print a cleared value it does not
have — otherwise a deliberately re-issued instruction, whose clear re-dispatches as `skipped-identical` by
design, would report itself as having destroyed a baseline it never saw.
After the fact: the predicate is `status` is `in-progress` **and** `runBaseline` is null. Every consumer of
that state SHALL **distinguish the baseline-set shape from the null-baseline shape** rather than collapsing
them, only the first having a diff available, and SHALL keep the inherited conditional register — no
sentence SHALL assert that a crash occurred.

An operation that produces the residual SHALL report, for that entry: (1) that the baseline **was cleared**
and the transition was **not committed**, so the entry is still `in-progress` — never "the edit partially
applied"; (2) **the cleared value verbatim**, this report being its only remaining record; (3) that a
re-issued identical instruction **converges** — the reconciliation appends and the clear both re-dispatching
as `skipped-identical`, leaving only the commit — **and** that reconciliation will **not** re-run, there
being nothing to diff, so the disposition must be restated and will be evaluated on existing holdings
alone; and (4) that the entry **remains gated**, plus, where the settling edit was a cancellation, that the
cancellation guard re-applies in full on the next attempt, its acknowledgement included.

#### Scenario: A settling edit clears the baseline before it commits

- **WHEN** a disposition settles a stale `in-progress` entry
- **THEN** `runBaseline` is cleared as a payload write and the settling `status` write is dispatched last

#### Scenario: The residual is named by the operation that produced it

- **WHEN** the baseline clear lands and the commit does not
- **THEN** the report states that the baseline was cleared and no transition was committed, prints the
  cleared value verbatim, states that a re-issued instruction converges and that reconciliation will not
  re-run, and states that the entry remains gated

#### Scenario: A re-issued settling instruction converges

- **WHEN** the identical instruction is re-issued against an entry left in the residual state
- **THEN** the reconciliation appends and the baseline clear both report `skipped-identical`, only the
  commit is dispatched, and no diff is attempted

#### Scenario: A settled ready entry's baseline is destroyed by the next take, not by settling

- **WHEN** a stale `in-progress` entry settles to `ready`
- **THEN** its cleared `runBaseline` stays null until `/ptp:backlog-run` next takes it, and no writer other
  than a take is described as destroying a `ready` entry's baseline
