# Design — 0036_03_backlog-edit-and-recovery

Authored autonomously (no clarifying questions). Every judgment call the epic brainstorm did not
already settle is recorded in *§9 Assumptions made here* below.

## 1. Where the methodology lives

| Artifact | Role in this slice |
|---|---|
| `commands/backlog-edit.md` | **added** — thin entry point: argument grammar, `model:` parse, branch guard, one `ptp-run-at-model` main run, the step order, and the report obligations. Restates no rule the skill owns. |
| `skills/ptp-backlog/SKILL.md` | **modified, additively** — gains two new top-level sections: *Status transitions and their guards* and *Recovery and reconciliation*. Owned here because the transition table is a property of the schema this skill already owns, and because `0036_04`'s runner performs three of its rows and must read the same table rather than restate it. |
| `openspec/changes/0036_03_.../specs/backlog/spec.md` | **added** — the delta: edit, transitions, guards, recovery. |
| `README.md` | **modified** — catalog entry, Quick-reference line, version-history entry (a `plugin-docs` obligation, already in force; that spec is satisfied, not amended). |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | **modified** — patch version bump only, in lockstep; neither lists commands. |

No other command, skill, or spec is touched. `ptp-change-selector`, `ptp-run-at-model`,
`ptp-branch-guard`, `ptp-codex-mode`, and `ptp-parallel-fanout` are referenced and unmodified.

## 2. Command surface

```
/ptp:backlog-edit <BK-NNNN> <what to change>   [model:<model>.<effort>]
```

- The **first positional argument is a backlog id** and is required. It is *not* routed through
  `ptp-change-selector` — §4.1 keeps backlog ids deliberately outside the `epic:` / `story:` selector
  grammar, and `/ptp:backlog-edit` must not be the command that quietly overloads it.
- The remainder is a **free-text edit instruction**, interpreted into a concrete mutation set. There
  is no per-field flag grammar and no new per-invocation token: `rounds:` belongs to `0036_04`, and a
  disposition is not an invocation modifier — it is the edit itself.
- **Exactly one entry per invocation.** Zero positional ids, an unknown positional id, or two
  positional ids → refuse. No bulk selector (§10 Q5, confirmed out of scope). The refusal counts
  **positional target ids only**: an edge edit necessarily names a second id inside the free-text
  instruction (`BK-0001 drop the dependency on BK-0002`), and those are mutation *operands*, not
  additional targets. A rule that counted every `BK-NNNN` in the invocation would make edge edits
  unreachable.
- **Outer session, in order:** parse and strip the optional `model:<model>.<effort>` override per
  `ptp-run-at-model` (an invalid or duplicated candidate STOPs before the guard and before any
  spawn) → require both a positional backlog id **and** a non-empty edit instruction in the text
  remaining after that token is stripped, STOPping in the outer session — before the guard, before
  any spawn — when either is missing, mirroring `/ptp:backlog-add`'s empty-request STOP, since
  `/ptp:backlog-edit BK-0001 model:opus.high` leaves nothing to interpret into a mutation and there
  is no reason to cut a branch and spend a main run to reach a refusal the outer session can already
  see → `ptp-branch-guard` preamble → start **one** `ptp-run-at-model` main run at the resolved
  target, default `opus.high`, whose prompt carries the standard "your own branch guard is a no-op,
  do not launch `ptp-branch-prep`" directive. The main run spawns nothing further; there is no
  nesting concern. Result relay is `ptp-run-at-model`'s — a refusal or STOP is never relayed as
  success.
- **Autonomous.** No AskUserQuestion, no clarifying-question loop — mirroring `/ptp:backlog-add`
  (§9 assumption 8) and `/ptp:brainstorm`. Where the instruction is ambiguous *in a way that could
  defeat a guard*, the command **refuses with the menu of what is actually available**, which is a
  refusal, not a question.

## 3. The fixed step order of one invocation

The order is normative, because the gates interact.

1. **Read + validate the whole file** through `0036_01`'s validator, and **STOP exactly where that
   validator obliges a writer to** — on any *fatal* problem, on `duplicate-id`, and on a
   `malformed-entry` on an entry's `id`, because canonical ordering and `BK-NNNN` allocation are
   undefined over those. The command **proceeds** over the five defects `0036_02` names the
   **writer-eligible structural defects** (`unknown-id`, `self-edge`, `cycle`,
   `depends-and-rejected`, `malformed-entry` on a non-`id` field), which `0036_01` explicitly
   declines to let a writer refuse over, on the ground that refusing there "would make a defective
   backlog unrepairable through ptp". That ground is sharpest here: `/ptp:backlog-edit` is *the*
   repair tool, so a STOP on a cycle would make the cycle permanent. This slice uses `0036_02`'s
   term for the set rather than calling it "graph-level", because one of its five members — a
   `malformed-entry` on a non-`id` field — is not a graph defect at all. The report names every
   outstanding structural problem. Their presence additionally **suppresses re-detection** for this
   invocation (§3 step 6).
2. **Resolve the target entry.** Unknown id → refuse, listing the valid ids.
3. **Classify the instruction** into a mutation set drawn from five kinds: field edits
   (`title` / `description` / `notes`), edge edits (add/remove `dependsOn`), a status transition, an
   id disposition, a warning disposition. An instruction that resolves to **no** recognizable
   mutation is a refusal — never a silent no-op success.
4. **Status legality, then the recovery gate** — both evaluated *before* any mutation is composed.
   **Legality comes first:** a requested status change is checked against the transition table, and a
   no-op write, a row absent from the table, and every runner-only row are refused *here*, naming the
   row and its performer. Only a transition the table permits reaches the gate. This precedence is
   load-bearing: an instruction asking to mark a stale entry `done` must be refused as a runner-only
   / never-`done` transition, not as a missing disposition — the latter would print an availability
   table inviting the user to choose a disposition when **no** disposition can produce `done`, which
   is a misleading answer to a request that was illegal on its face.
   **Then the recovery gate,** whenever the target's status is
   `in-progress` and the instruction would change **its status**. An edit that touches only fields or
   edges of an `in-progress` entry — guard 3's bypass 1 being the case that matters — is *not*
   recovery-gated. Reconcile first when the entry is **stale**
   (§5.1 — `runBaseline` non-null); when the baseline is null there is nothing to diff, so
   reconciliation is skipped and the gate is evaluated on the entry's existing holdings alone. Either
   way, evaluate the availability table on the resulting state and require an explicit offered
   disposition — except in the table's ungated first row, which needs none. The gate's trigger is
   `in-progress`, not *stale*, precisely so the hand-edited null-baseline entry of §5.1 cannot slip
   past it.
5. **Apply the user's own edits** — fields, then edges, then status. Edge removals and re-adds settle
   `dependencyRejected` and `dependencyEvidence` inside this same mutation set. The `title` /
   `description` / `notes` edits are this command's **primary write** under its own contract, which
   is exactly what `0036_02` reserves for the invoking command when it forbids detection from
   touching those three fields on any entry, the subject included.
6. **Re-run detection** per `0036_02`'s contract — **after** step 5, **only** when step 5 changed a
   field detection reads, and **only** when step 1 found none of the five writer-eligible structural
   defects, whose presence suppresses detection outright under that contract.
7. **One whole-file write** carrying every mutation of steps 4-6, including every `runBaseline`
   clear, through `0036_01`'s read-modify-write protocol. There is no second write, and no partial
   write: if any step refuses, nothing is written.
8. **Report.**

**The atomicity guarantee is scoped to the backlog file.** As in `0036_02`, the outer-session
`ptp-branch-guard` preamble runs *before* the main run and may already have cut a feature branch, so
an invocation that refuses at any step leaves `openspec/backlog.json` byte-unchanged but SHALL NOT be
described as having left the repository untouched. The outer-session STOPs above run before the
guard precisely to keep that window as small as the ordering allows.

**Why detection runs after the user's edits (step 6 after step 5).** If detection ran first, an edge
the user is removing in this very invocation would still be present in `dependsOn` when detection
looked, and — worse — an edge the user is *rejecting* would not yet be in `dependencyRejected`, so
detection could re-propose it and the invocation would end with the rejected edge back in the file.
The user's act is authoritative and must be visible to the detector that runs beside it.

**Why detection does not run on every edit.** Detection reads `title`, `description`, `dependsOn`,
and `dependencyRejected`. A pure status transition, a pure `notes` edit, or a pure recovery
disposition changes none of them, so re-running detection would re-litigate the graph on an act that
gave it no new information — and, since detection may write reverse edges onto *other* entries, it
would let an unrelated recovery edit silently modify third-party records. So: re-detection is
triggered by a change to one of those four fields, and by nothing else. The report says explicitly
whether detection ran, and when it did not, why — trigger not met, or suppressed.

**Why a writer-eligible structural defect suppresses re-detection.** `0036_02` makes suppression a
property of the *detection contract*, not of `/ptp:backlog-add`: when the loaded file carries any of
the five writer-eligible structural defects, detection does not run at all, no candidate is proposed
in either direction, and the invoking command's own primary write still proceeds. This slice inherits
that unchanged — an unusable graph and an unparseable `description` or `status` are equally unusable
as detection *input*, and `0036_02`'s atomic candidate-set cycle check explicitly relies on
suppression so that it never has to separate a pre-existing cycle from one the candidates introduce.
So a `/ptp:backlog-edit` invocation against a defective file still applies the user's edit — the
repair — in its single write, still reports the defect, and writes **no** detected edge in that
operation. Keying suppression on the file **as loaded** means the invocation that repairs the last
defect is still detection-free; the next invocation, loading a sound file, runs detection normally.
Suppression governs *detection's* candidates only: the user's own edge edits keep their unknown-id,
self-edge, and cycle checks (§6), which is what makes the repair itself safe.

**Already-present edges are settled before every refusal check.** `0036_02` orders its Phase-3 rows
so that a candidate already present in the write-target's `dependsOn` is classified as an ordinary
no-op **first**, ahead of every refusal check including the target-status check, and it names
`/ptp:backlog-edit` as the only place that case is reachable — because this is the only command that
re-runs detection over entries that already carry edges. This slice therefore implements that
precedence explicitly: an already-present edge on a `done` or `in-progress` write-target is a silent
no-op, its existing `dependencyEvidence` is left untouched, and it is **not** reported as a
`target-status` refusal, because detection is attempting no write there at all.

## 4. Status transitions

The complete table (§5), with the performer of each row:

| From → To | Trigger | Performer |
|---|---|---|
| `pending` → `in-progress` | the runner takes the epic (writes `runBaseline` in the same write) | `/ptp:backlog-run` |
| `in-progress` → `done` | every slice landed in `processed` | `/ptp:backlog-run` |
| `in-progress` → `blocked` | `/ptp:full` did not converge; the run halts | `/ptp:backlog-run` |
| `in-progress` → `blocked` \| `pending` | **recovery only**, via the §4.1 reconciliation gate (claim → `blocked`; disown / rerun-anyway → `pending`). **Never `done`.** | `/ptp:backlog-edit` |
| `blocked` → `pending` | explicit user reset, gated (guard 1) | `/ptp:backlog-edit` |
| any → `cancelled` | user abandons the epic; from `blocked` or a stale `in-progress` it carries guard 1's acknowledgement (guard 2) | `/ptp:backlog-edit` |
| `cancelled` → `pending` | explicit user revival, subject to the inversion refusal (guard 3) | `/ptp:backlog-edit` |

Consequences this slice enforces:

- **Runner-only rows are refused** when requested through `/ptp:backlog-edit`: `pending →
  in-progress`, `in-progress → done`, and `in-progress → blocked` other than as a recovery
  disposition. The refusal names the row and its performer.
- **Any transition absent from the table is refused** — notably `done → pending`, `done →
  in-progress`, `blocked → done`, `cancelled → done`, `cancelled → blocked`, and `pending → done`.
- **`done → cancelled` is permitted and unconditional.** The table says "any → cancelled", and the
  two gated sources are named exhaustively as `blocked` and stale `in-progress`. Cancelling a `done`
  epic documents abandonment of shipped work; it neither unblocks anything (`done` already satisfied
  dependents' edges) nor discards a link (`changeEpics` survives).
- **A status write that changes nothing is refused as a no-op**, not reported as success.

### Guard 1 — `blocked → pending`

A `blocked` entry is the residue of a halted `/ptp:full` whose slices sat in
`applied (review pending)` — applied but unreviewed code. A bare reset would let a *later* attempt
reach `done` while that unreviewed code is still on the branch, and `done` unblocks dependents. So
the reset:

1. **Retains** the prior attempt's `changeEpics` in full — never clears, never prunes, never
   relabels. `/ptp:backlog` continues to list them.
2. **Requires an acknowledgement** in the instruction that the prior attempt's unconverged slices
   have been resolved — their review finished via `/ptp:review-full`, or the folders abandoned. An
   instruction that does not carry it is **refused**, and the refusal lists the retained ids so the
   user knows exactly which folders to go check.
3. The acknowledgement is **report-time, not persisted**. v1 adds no "prior attempt resolved" field,
   **no attempt id, no attempt boundary, and no per-attempt grouping** — once `runBaseline` is
   cleared, nothing in the file says which attempt minted which id. What is durable is the retained
   ids themselves. A later `done` therefore attests only to the attempt that produced it, and the
   report names the carried-over ids so it is never mistaken for a clean slate.

`runBaseline` is already null on a `blocked` entry (the runner's WRITE 2 cleared it), so guard 1
performs no baseline step.

### Guard 2 — `any → cancelled`

`cancelled` **satisfies** dependents' edges while `blocked` does not, so cancelling a failed epic
unblocks every dependent in one step — guard 1's hazard reached by a shorter path. Therefore:

- From `pending` (no attempt, nothing applied): **unconditional**.
- From `done`: unconditional (above).
- From `blocked`: **guard 1's acknowledgement, identically**. Retained `changeEpics` and
  `attributionWarnings` survive the cancellation unchanged. No baseline step.
- From a **stale `in-progress`**: the full recovery machinery of §5 below — reconcile, disposition,
  and **clear `runBaseline` in the same write** — *plus* the acknowledgement. The clear is not
  optional here: `cancelled` is terminal and `/ptp:backlog-run` never takes a `cancelled` entry, so a
  baseline left set could never be cleared by any later writer, stranding the entry as a permanent
  phantom "un-reconciled crashed run" and breaking the §4.1 invariant outright.

  When reconciliation leaves the entry on the availability table's **ungated first row** — no
  `changeEpics` ids and no `attributionWarnings` — **no disposition is required, and none is
  offered**: there is nothing to claim, disown, re-run, promote, or dismiss. The cancellation
  proceeds on the acknowledgement alone and still clears `runBaseline` in the same write. Without
  this the requirement to "carry a disposition" would make an empty stale entry impossible to
  cancel, contradicting the goal that a stale entry can always be settled.

Two further rules the brainstorm leaves implicit and this design pins:

- **The disposition governs the ids; the cancellation governs the status.** A cancellation edit ends
  at `cancelled` whatever the disposition's own status outcome would have been.
- **`rerun anyway` is not offered in a cancellation edit.** It asserts an intent to redo the work,
  which is precisely what cancelling abandons; offering it would produce an edit whose two halves
  contradict each other. `claim`, `disown` (subject to the availability table), `promote`, and
  `dismiss` are all offered.

### Guard 3 — `cancelled → pending` (the inversion refusal)

Because `cancelled` satisfies dependents' edges, dependents may already have run while this epic was
cancelled. Reviving it would schedule a prerequisite *after* the work that depended on it.

**Revival is refused while any entry listing this id in `dependsOn` is `in-progress` or `done`**, and
the refusal names those dependents and their statuses. There are exactly **two** ways past it:

1. **Drop the stale edge.** The user removes this id from the dependent's `dependsOn` in a separate
   `/ptp:backlog-edit` against *that* dependent, which lands it in the dependent's
   `dependencyRejected` (so detection cannot resurrect it) and deletes its `dependencyEvidence`
   entry. The refusal then no longer applies because the dependency no longer exists.
2. **Accept the inversion explicitly.** A single `/ptp:backlog-edit` that revives the entry *and*
   carries the acknowledgement, recording in the **revived entry's `notes`** which already-
   `in-progress` / `done` dependents were built before their prerequisite. The written
   acknowledgement **is** the bypass: it is durable, so a later reader can see the ordering was
   violated deliberately.

**There is no third path** — no flag, no force switch, no silent route. Revival is unconditional only
when every dependent is `pending`, `blocked`, or `cancelled`.

Bypass 1 necessarily edits a `done` or `in-progress` entry, which is why this design states
explicitly (§4.2 leaves it inferable only): **§4.2's `pending`/`blocked`/`cancelled` target
restriction binds detection's *automatic* writes, not explicit user edits.** A user edit is a
status-aware human act and may target an entry in any status — on a `done` target it is documenting
history rather than scheduling work.

## 5. Recovery and reconciliation

### 5.1 What counts as stale

A **stale `in-progress` entry** is one whose `status` is `in-progress` and whose `runBaseline` is
non-null. Per §4.1's invariant, a lingering baseline means an **un-reconciled crashed run** and
nothing else: the runner clears it on `done` and on `blocked` alike, and every settling edit clears
it too.

**A live run presents the identical on-disk state, and this slice must not claim otherwise.**
`0036_01` pins the point explicitly: the runner writes `in-progress` and `runBaseline` in a *single*
write **before** its work begins, so a file read cannot distinguish a running epic from a crashed
one, and `/ptp:backlog` therefore words its stale flag conditionally rather than asserting a crash.
v1 has no multi-writer locking (a non-goal), so `/ptp:backlog-edit` cannot detect a live run either —
and unlike the view its writes are destructive, since settling clears the baseline the live run would
itself have consumed. The rule this slice adopts: **invoking `/ptp:backlog-edit` against a stale
entry is the user's attestation that no backlog run is live for it**, and the command's wording — in
its report and in every gate refusal — matches `0036_01`'s: un-reconciled from a crashed run *only if
no backlog run is currently live*, never an assertion that a crash occurred. §4.1's invariant is a
statement about what a lingering baseline means once no run is live; it is not a claim that the file
can tell.

**Edge case — `in-progress` with a null `runBaseline`.** Only a hand-edit can produce this. No
reconciliation is possible (there is nothing to diff against), but the gate still applies on the
entry's existing `changeEpics` / `attributionWarnings` holdings, and the refusal states which of the
two situations it is so the user is not told a diff was run that was not.

### 5.2 Reconciliation (runs first, always additive)

1. Compute the current 4-digit change-prefix set, using the **identical definition the
   `runBaseline` snapshot used**. That definition belongs to the `ptp-backlog` **skill** and there is
   exactly one of it — a diff between two differently-defined sets is meaningless. It is expected to
   arrive with `0036_01`; if `0036_01` did not land it (the snapshot is written by `0036_04`'s
   runner, so slice 1 may reasonably never have needed it), this slice adds it **to `ptp-backlog`**
   rather than restating a second, local one — the ownership is unchanged either way, and task 1.4
   decides which case applies. The definition this slice recommends and expects: 4-digit prefixes of the directories under `openspec/changes/` **and**
   under `openspec/changes/archive/`, mirroring `ptp-change-selector` §4, so a change archived during
   the window does not read as a disappearance.
2. `recovered = current \ runBaseline`.
3. For each prefix in `recovered`, in ascending order:
   - already in `attributionWarnings` → **skip**. That id was already judged *not* this epic's on
     authoritative evidence; sweeping it in here would be exactly the silent union the warnings field
     exists to prevent.
   - already in `changeEpics` → **leave its attribution unchanged**. Reconciliation **never
     downgrades provenance**: the diff finding a `terminal-report` id again is not evidence against
     the report that produced it.
   - otherwise → append as `{ id, attribution: "folder-diff-unconfirmed" }`.
4. Reconciliation **removes nothing** and **relabels nothing**.

### 5.3 The gate

An **ordinary reset is refused** while the entry holds **any** `changeEpics` id — whatever its
attribution — **or** any undispositioned `attributionWarnings` entry. Both halves matter:

- Keyed on *"ids exist"*, not *"unconfirmed ids exist"*, because the hazard is "change folders
  already exist for this epic", and a `terminal-report` id proves that as well as a provisional one.
  The runner writes `changeEpics` **before** the status write, so a crash in that window leaves an
  entry carrying only `terminal-report` ids — which an unconfirmed-only gate would wave straight
  through to `pending`, silently re-running work that already landed.
- Keyed on warnings too, because a stale entry carrying only warnings would otherwise slip through
  ungated, and an undispositioned warning is an unexamined "did this epic mint that folder?".

### 5.4 The availability table

Evaluated on the **post-reconciliation** state. An id is **confirmed** when its attribution is
`terminal-report` or `user-confirmed-reconciliation`, and **provisional** when it is
`folder-diff-unconfirmed`.

| Entry holds | Gate | Dispositions offered |
|---|---|---|
| no `changeEpics` ids and no `attributionWarnings` | none | ordinary reset — nothing to reconcile |
| `attributionWarnings` only (no `changeEpics` ids) | gated | **promote** each warned prefix → `changeEpics` as `user-confirmed-reconciliation`, status → `blocked`; or **dismiss** it as another session's work, status → `pending`. The id-level dispositions do not apply — there is no id to claim, disown, or re-run against |
| provisional ids only | gated | **claim**, **disown**, **rerun anyway** |
| any **confirmed** id (alone or alongside provisional ones) | gated | **claim**, **rerun anyway** — **`disown` is withheld** |

`disown` is withheld the moment a confirmed link exists because it is the one disposition that
returns the entry to `pending` while asserting *nothing was done here* — and a confirmed id is direct
evidence that something was. Dropping only the provisional ids and resetting would leave a confirmed
link proving prior work while the entry re-enters the ready set unacknowledged: a silent duplicate
run. The user who wants to re-run anyway does so through **rerun anyway**, which carries the
duplication acknowledgement explicitly.

`attributionWarnings`, when present, are dispositioned **in the same edit** in every gated row.

**The warnings-only row is not a dead case.** The runner's WRITE 1 persists `attributionWarnings`
while the status is still `in-progress`, and a `/ptp:full` report can be present yet name no change
ids while the folder diff still finds a prefix — that prefix lands in `attributionWarnings` with
`changeEpics` still empty. A crash in that window leaves exactly this shape.

### 5.5 Disposition outcomes

| Disposition | `changeEpics` outcome | Status |
|---|---|---|
| **claim** | **only** `folder-diff-unconfirmed` ids are relabelled, to `user-confirmed-reconciliation`. Every already-**confirmed** id — `terminal-report` *and* any pre-existing `user-confirmed-reconciliation` — keeps its existing attribution untouched (never downgraded, never relabelled: vouching for the recovered ids says nothing about the authoritative ones, and re-stamping an already-vouched id would be a write with no meaning) | `blocked` |
| **disown** | **only** `folder-diff-unconfirmed` ids are dropped; every **confirmed** id (`terminal-report` or `user-confirmed-reconciliation`) is **retained** with its attribution unchanged — disowning an inferred link cannot un-say a `/ptp:full` report, or a human, that named the id, and dropping those would destroy the one authoritative backlog↔change link the schema exists to hold. Offered only per §5.4 | `pending` |
| **rerun anyway** | every id retained, no id relabelled | `pending`, duplication acknowledged in the report |
| **promote** (per warned prefix) | prefix removed from `attributionWarnings` and appended to `changeEpics` as `user-confirmed-reconciliation`. If the prefix is *already* in `changeEpics` (reconciliation cannot create that state, but a runner write or a hand-edit can) the warning is still removed and the existing element keeps its attribution — never a second element, since ids are unique within the array, and never a downgrade | see §5.6 |
| **dismiss** (per warned prefix) | prefix removed from `attributionWarnings`, **not** added to `changeEpics` | see §5.6 |

`promote` and `dismiss` are **per-prefix**: an entry with three warnings may promote one and dismiss
two in a single edit.

**Every settling edit clears `runBaseline` in the same write** — every disposition, the ungated reset
of the first table row, and the cancellation of §4. The baseline's whole job is to make a crashed run
reconcilable, and the settling edit *is* the reconciliation. Left set it would keep the entry looking
crashed forever: `/ptp:backlog` would go on flagging an already-dispositioned entry, guard 2 would
re-gate a settled attempt, and — worst — a later `/ptp:backlog-run` taking the entry would write a
**fresh** baseline over the stale one, so the stale value is not noise but silently destroyed
evidence. Clearing it keeps the invariant exact.

### 5.6 Combining an id disposition with warning dispositions

§4.1 states the two families separately. This design pins their combination:

| Combination | Status |
|---|---|
| `claim` + any warning disposition | `blocked` |
| `rerun anyway` + any warning disposition | `pending` (duplication explicitly accepted) |
| `disown` + `dismiss` only | `pending` |
| `disown` + any `promote` | **refused as self-contradictory** — `disown` asserts nothing here was this epic's work; `promote` asserts a warned prefix was |
| warnings only, any `promote` present | `blocked` |
| warnings only, all `dismiss` | `pending` |

Any `promote` is evidence of prior work, which is why it pulls toward `blocked` — the same reasoning
that lands `claim` on `blocked` — except under `rerun anyway`, which explicitly accepts duplication.

### 5.7 Recovery never yields `done`

No recovery path, no disposition, and no combination of dispositions may set `done`. An instruction
asking for it is refused with the reason, not silently downgraded.

`done` means "every slice landed in `processed`", and `processed` means applied **and**
code-review-converged. A crashed run has no in-session terminal report, and there is **no durable
artifact that could substitute**: `ptp-review-loop` writes review-convergence markers under
`reviews/` for `kind ∈ {brainstorm, artifact, prd}` and **none at all for `kind = code`**. So
code-review convergence leaves no on-disk trace and no inspection of the recovered folders can prove
it after the fact. Rather than invent an evidence rule that cannot be satisfied, v1 forbids the
outcome. `claim` — the only disposition that *keeps* the recovered work — lands on `blocked`, and the
user re-runs explicitly (cheap, one command); the other two land on `pending` precisely because they
discard the claim that the work is finished. A wrongly-`done` epic would unblock its dependents and
let the next epic build on unreviewed code — the exact hazard the runner halts on.

A durable code-review-convergence marker is the named **v2 seam** that would make an evidence-based
`accept` disposition possible. It is not a v1 gap.

## 6. Edge edits and the rejection interplay (§4.2)

Within step 5 of §3, and landing in the same single write:

- **Removing** an id from `dependsOn` → the id is added to `dependencyRejected`, and that edge's
  `dependencyEvidence` entry is **deleted in the same write** (a rationale for an edge that no longer
  exists is stale by construction).
- **Adding** an id that sits in `dependencyRejected` → the edit **succeeds** and the id is **removed
  from `dependencyRejected`** in the same write. `dependencyRejected` suppresses *detection*, never
  the *user*. **No `dependencyEvidence` entry is written for the re-added edge** — the edge is
  user-entered *now*, whatever its history, and manufacturing a rationale would make the file claim
  the detector created an edge the user did. Where an earlier removal deleted the entry it simply
  stays absent. Where a hand edit left a *residual* entry behind for that edge, it is left **exactly
  as found** rather than cleared — the same treatment `0036_02` gives a residual entry, and repairing
  it is a separate explicit user edit. Evidence is written for this edge again only if a later
  detection pass independently re-adds it with fresh rationale.
- **Invariant:** an id is **never** in both `dependsOn` and `dependencyRejected` on the same entry.
  Enforced on the composed post-edit entry before the write. A file hand-edited into that state is
  *reported* by step 1's validator as `depends-and-rejected` but does not stop the writer — this
  command is how it gets repaired.
- User edge edits are subject to the same refusals detection is (unknown id, self-edge, and the
  whole-graph cycle check evaluated over the complete post-edit graph at once, with the whole
  mutation refused atomically rather than partially applied) — with one necessary refinement: the
  cycle check refuses a mutation that **introduces a cycle not present before the edit**. A
  pre-existing cycle the mutation does not extend does not block the edit, and an edge *removal* is
  never refused on cycle grounds. Without that refinement the only command able to break a cycle
  would be refused by the cycle itself, re-creating through the back door exactly the deadlock
  step 1's writer rule avoids.

  This refinement governs the **user's own edge mutation** and does **not** amend `0036_02`'s
  detection-side cycle check, which stays exactly as written: a single atomic evaluation over the
  existing edges plus the whole surviving candidate set, all-or-nothing. That check never needs an
  introduces-only qualifier because a pre-existing `cycle` is one of the five writer-eligible
  structural defects and therefore suppresses detection outright before any candidate is assembled —
  which is precisely why the user-edit path needs the qualifier and the detection path does not.
  These are the two grounds on which `0036_02` retains `unknown-id` and `self-edge` as **backstops**:
  unreachable from detection-proposed candidates, retained solely because `/ptp:backlog-edit` feeds
  user-originated candidate edges through the same checks. Under this slice they are ordinary
  outcomes of a user edge edit; either firing against a *detection-proposed* candidate remains, per
  `0036_02`, an upstream contract violation rather than a routine refusal, and is reported as such.

## 7. Report obligations

The terminal report names, for one invocation:

- the entry edited and every field changed, old → new;
- whether re-detection ran — and when it did not, whether the trigger was unmet or a writer-eligible
  structural defect suppressed it, naming that defect — and if it ran, **every other entry it
  modified** (silently editing a record the user did not ask about is the failure mode to avoid) and
  **every candidate edge it refused**, with the target, its status, and the ground (rejection list,
  unknown id, self-edge, cycle, or a `done` / `in-progress` target). An **already-present** edge is
  not a refusal and is not listed as one, whatever the write-target's status;
- the recovered prefixes, the disposition applied, and the resulting attribution of each id;
- for guards 1 and 2, the **retained `changeEpics` ids**, so a reset is never mistaken for a clean
  slate, and the acknowledgement that was recorded;
- for `rerun anyway`, the duplication acknowledgement;
- for guard 3 bypass 2, the dependents named in `notes`;
- and, on any refusal, the exact reason plus what *is* available — the offered dispositions for a
  gated entry, or the transition table row for an illegal status write. A refusal is never relayed as
  success.

## 8. What this slice does not do

- No runner, no `rounds:`, no ready set, no ordering, no backlog-level buckets (`0036_04`).
- No schema, file location, id allocation, IO protocol, validator, or view command (`0036_01`).
- No detection contract of its own (`0036_02`) — it invokes that contract and pins only *when* it
  runs relative to the user's edits.
- No bulk selector, no config key, no locking, no commit/push/merge/archive/deploy.
- No persisted acknowledgement, attempt id, attempt boundary, or per-attempt grouping.
- No change to any shared skill **other than `ptp-backlog`**, which this slice extends additively and
  which `0036_01` created for exactly this purpose. Beyond that: only the two manifests' patch
  version bump.

## 9. Assumptions made here (beyond the brainstorm's §9)

1. **The transition table and the recovery machinery live in `skills/ptp-backlog/SKILL.md`**, added
   as two new top-level sections, rather than in the command file — because `0036_04`'s runner
   performs three rows of the same table.
2. **`/ptp:backlog-edit` is wrapped in one `ptp-run-at-model` main run at `opus.high` by default and
   honours the `model:` override**, matching the shape of every other high-judgment ptp write
   command. If `0036_02` lands `/ptp:backlog-add` in a different shape, the two are aligned in favour
   of whatever `0036_02` shipped — the add and edit commands must not differ here.
3. **The first positional argument is the backlog id; the rest is free text.** No new token grammar.
4. **A gated entry whose instruction does not unambiguously name an offered disposition is refused
   with the availability table printed** — a refusal, not a clarifying question, so the autonomous
   contract holds.
5. **Re-detection is triggered by a change to `title`, `description`, `dependsOn`, or
   `dependencyRejected`, and by nothing else** — a pure status/notes/recovery edit does not re-run it.
   This trigger is *additional* to, not a replacement for, `0036_02`'s inherited suppression rule: a
   writer-eligible structural defect in the loaded file suppresses detection whatever the trigger says.
6. **Detection runs after the user's own edge edits**, within the same invocation.
7. **The ungated reset of a stale entry still clears `runBaseline`**, exactly as a disposition does.
8. **In a cancellation edit the disposition governs the ids and the cancellation governs the status,
   and `rerun anyway` is not offered.**
9. **`disown` + `promote` in one edit is refused as self-contradictory**; the other combinations
   resolve per §5.6.
10. **`done → cancelled` is permitted and unconditional**, per the table's literal "any →
    `cancelled`" with `blocked` and stale `in-progress` named as the only gated sources.
11. **`in-progress` with a null `runBaseline`** (hand-edit only) is gated on its holdings but not
    reconciled, and the refusal says so.
12. **Explicit user edits may target an entry in any status**; §4.2's `pending`/`blocked`/`cancelled`
    restriction binds detection's automatic writes only.
13. **The prefix-set definition used by reconciliation is the `ptp-backlog` skill's**, and there is
    exactly one of it. It is expected from `0036_01`; if absent, this slice lands it in
    `ptp-backlog` (never a second local definition) per task 1.4. The recommended definition
    (active + archived 4-digit prefixes) is recorded so `0036_01`/`0036_04` converge on it.
14. **A live run and a crashed run are indistinguishable on disk**, so invoking `/ptp:backlog-edit`
    against a stale entry is the user's attestation that no backlog run is live for it, and every
    report and refusal words the crash conditionally as `0036_01`'s view does. v1 adds no locking.
15. **`/ptp:backlog`'s stale-entry presentation is `0036_01`'s call** (§10 Q4's one open clause).
    This slice answers only its own half: `/ptp:backlog-edit` is the sole reconciliation writer, and
    no affordance from the view is required for recovery to be reachable.
