# Brainstorm — 0041_06_github-projects-runner-wiring

Autonomous-mode `superpowers:brainstorming`. No clarifying questions were asked; every open choice was
decided here and every unverifiable premise is recorded in § 9 *Assumptions*.

Output location overridden from the skill's default `docs/plans/` to the change folder, per
`/ptp:plan`.

---

## 1. What is actually left

Five slices have landed the store. `0041_01` owns the `backlog.system` key (`local-files` default,
`global-github-projects`, `custom-github-projects`). `0041_02` turned `ptp-backlog` into a
backend-agnostic core with two primitives, four operations, and a **closed six-row write-point table**.
`0041_03` owns transport and a preflight verdict record. `0041_04` owns the field mapping and the read
path. `0041_05` owns the write path: **Rule W** (ordered stages, `status` last), **Rule R** (pre-dispatch
snapshot + pre-write field check), and the **write journal** (five outcomes, four verdicts, fail-stop, no
compensating writes).

What none of them wired is the **execution-state** consumers. Exactly four durable writes remain
unrouted, and `0041_02`'s table already names them:

| `0041_02` | Skill contract | What it writes |
|---|---|---|
| **W3 `take-epic`** | `ptp-backlog-run` WRITE 0 | `status: in-progress` **and** `runBaseline`, before the epic's work |
| **W4 `record-links`** | `ptp-backlog-run` WRITE 1 | `changeEpics` + `attributionWarnings`, merged, status still `in-progress` |
| **W5 `settle-run`** | `ptp-backlog-run` WRITE 2 | terminal `done`/`blocked`, the `notes` line on halt, the runner's only baseline clear |
| **W6 `resume-done`** | `ptp-backlog-continue` | row 8 under guard 4: `blocked` → `done`, `changeEpics` retained, baseline cleared |

So this slice is a **routing** slice, not a new-mechanism slice — with exactly one genuinely new
problem, which § 4 is about.

## 2. The first thing that fell out: these four writes are unusually easy

Rule W's W3 stage has two halves — the subject entry's non-`status` fields, *then* every other affected
entry ascending by numeric backlog id. Checking the four write points against it:

- **Every one of them touches exactly one entry.** The runner takes one entry per iteration and never a
  batch; WRITE 1 and WRITE 2 target that same entry; `/ptp:backlog-continue` writes **at most one** entry
  and never more than once. Nothing here is `/ptp:backlog-add`'s reverse-edge fan-out.

Three consequences worth writing down rather than rediscovering:

1. **Rule W's multi-entry ordering half is never exercised** by these write points. The ordering that
   matters is only *within* one entry: canonical field order, then the single `status` write.
2. **`0041_05`'s backstop refusal** (an operation writing `status` on more than one entry is refused as an
   upstream contract violation) is **trivially satisfied** by all four, so the status-commit invariant's
   derivation holds here without any new argument.
3. **Dependency detection never runs** on any of the four. Detection's trigger is a change to `title`,
   `description`, `dependsOn`, or `dependencyRejected`; none of these writes touches one.
   `ptp-backlog-continue` already states this for W6 — the same reasoning extends to WRITE 0/1/2, and
   stating it stops an implementer wiring a detection pass into the runner.

## 3. Mapping each write onto Rule W

`status` is stage W4 and is dispatched only after every payload write has landed. Applying that
mechanically:

| Write point | W3 payload (in canonical field order) | W4 commit |
|---|---|---|
| **WRITE 0** | `runBaseline` (set), `updatedAt` | `status: in-progress` |
| **WRITE 1** | `changeEpics`, `attributionWarnings`, `updatedAt` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** | `runBaseline` (field-value clear), `updatedAt`, `notes` (halt only) | `status: done` \| `blocked` |
| **W6 (continue)** | `runBaseline` (clear — usually `skipped-identical`), `updatedAt` | `status: done` |

Three observations, each load-bearing.

**Canonical field order already gives the safe order inside WRITE 1.** The schema's canonical key order
puts `changeEpics` (field 8) before `attributionWarnings` (field 9), and that is the order a partial
failure should prefer: losing the warning leaves the durable backlog↔change link intact and the entry
still gated (the gate keys on *any* `changeEpics` id), whereas losing `changeEpics` would orphan real
change folders — the exact failure WRITE 1 exists to prevent. So **no exception to Rule W is needed**;
the design confirms the inherited order rather than carving out a special case. That is worth stating
explicitly, because "confirmed, not excepted" is the difference between a citation and a fork.

**WRITE 2's baseline clear is a W3 payload write.** `0041_05` § 1.2 row 2 already derived that this is
the safe order. It also means the runner's clear preserves the completeness of `ptp-backlog`'s *every
settling edit clears `runBaseline`* enumeration: the clear still happens in the same write **group**,
just not in the same **dispatch**.

**`changeEpics` is "retained" in W6 by writing nothing at all.** Guard 4's write shape says retain
`changeEpics` as-is. On a store with per-field writes, *retain* means **plan no write for that field** —
so it never appears in the journal and can never be a `failed` row. That is a small clarification with a
real payoff: the candidate predicate (`blocked` + non-empty `changeEpics`) survives every partial
failure of W6, which is what makes the retry in § 6 work.

## 4. The new crash shape — a partially-landed WRITE 1

This is the problem the slice exists to solve, and it is genuinely new: on the local backend WRITE 1 is
one whole-file write, so `changeEpics` and `attributionWarnings` land together or not at all. On the
Projects backend they are **two dispatches**, and WRITE 1 has **no commit stage** to protect them —
`status` stays `in-progress` by definition, so the status-commit invariant, which is what makes every
other partial failure inert, has **nothing to defend here**.

Concretely: `changeEpics` lands, `attributionWarnings` does not. The entry is `in-progress`, baseline
set, holding a real link and a missing warning.

### 4.1 The question that actually matters: what does the runner do next?

WRITE 2 is the very next act. Three candidate answers:

**(a) Dispatch WRITE 2 anyway (fail-forward).** The run then halts cleanly with the entry `done` or
`blocked` and the baseline cleared. **Rejected.** Clearing the baseline destroys the only input
reconciliation has (`recovered = current \ runBaseline`), so the lost warning becomes *permanently*
unrecoverable, and on the converged path the entry reaches **`done`** — satisfying its dependents' edges
— while its link record is known-incomplete. A silent, terminal, unrepairable state. This is the same
trade `0041_05` § 1.2 makes five times over, reached from the other side.

**(b) Retry WRITE 1.** **Rejected.** `changeEpics` would re-dispatch as `skipped-identical`, so a retry
*looks* convergent — but the retry is a second writer replaying an intent across a TOCTOU window that
R2 explicitly does not close, and `0041_05` already rejected retrying ambiguous outcomes for exactly
this reason (ambiguity is resolved by re-read, never by retry). Adding a write-group-level retry on top
would relitigate a settled rule.

**(c) Halt the run *before* dispatching WRITE 2, leaving the entry exactly as it is — `in-progress` with
`runBaseline` still set. Chosen.**

### 4.2 Why (c) is the right answer, and why it needs no new machinery

`in-progress` + non-null `runBaseline` is **the definition of a stale entry** in `ptp-backlog`'s
*Recovery and reconciliation*. So the crash shape a partial WRITE 1 produces is **the crash shape the
existing machinery was built for**. Nothing new is invented:

- **A resuming `/ptp:backlog-run` cannot take it.** The ready set contains `pending` entries only, so the
  entry is structurally unreachable — the runner can never silently re-run it.
- **A resuming run reports it.** Either the entry blocks a dependent, in which case
  **blocked-predecessor starvation** fires and its required report names the blocking entries **and their
  statuses** (the clause that exists precisely because the state fires on an `in-progress` predecessor as
  readily as a `blocked` one), or no `pending` work remains, in which case **under-supply**'s existing
  clause refuses to call the backlog exhausted while an `in-progress` entry lingers and **names it as
  un-reconciled**, pointing at `/ptp:backlog-edit`.
- **The user's repair path already exists.** `/ptp:backlog-edit` reconciles, the gate fires on the landed
  `changeEpics` id, the availability table offers `claim` / `rerun anyway` (`disown` withheld if a
  confirmed id is present), and the settling edit clears the baseline.

So the answer to *"how should a WRITE-1-partial-landing crash shape be surfaced to a resuming
`/ptp:backlog-run`?"* is: **as an ordinary stale `in-progress` entry, through two report clauses that
already exist and are already required.** The slice's job is to say so, not to build something.

### 4.3 The residual, stated honestly

Reconciliation skips a recovered prefix that is **already in `attributionWarnings`** — the rule that
stops the silent union. If the warning write was the one that was lost, that skip does not happen, so the
prefix is appended to `changeEpics` as `folder-diff-unconfirmed`. **A lost warning therefore reappears as
a provisional claim rather than as a warning** — an effective provenance inversion, from "judged not
ours" to "provisionally ours".

It is not silent and it is not unrecoverable: the id is *provisional*, `disown` drops exactly the
provisional ids, and the halt report names the prefix the warning write was carrying. But it must be
written down, because an implementer who does not know it will read the resulting `changeEpics` as
evidence.

### 4.4 The other three partial shapes, for completeness

| Write group | Partial-failure state | Verdict |
|---|---|---|
| **WRITE 0** | `pending` with a `runBaseline` set — **and no work done**, because WRITE 0 precedes `ptp-full` | harmless; the next take overwrites the baseline. **Not** a stale entry (not `in-progress`), **not** gated, and deliberately not made a new stale shape |
| **WRITE 2** | `in-progress` with the baseline **cleared** (and, on the halt path, the `notes` line possibly appended) | this is the *hand-edited entry* shape — see § 5 |
| **W6** | still `blocked` with `changeEpics` intact | **exactly what guard 4 already prescribes** when a prefix fails to settle; recoverable by re-invocation (§ 6) |

And the shape that is **unreachable**: `in-progress` with a **null** baseline can never arise from
WRITE 0, because `status` is written last and only after `runBaseline` landed. That is the concrete payoff
of `0041_05`'s ordering, in the runner's own terms.

## 5. The sentence in `ptp-backlog` that stops being true

> "Only a hand edit can produce this state." — `ptp-backlog`, on `in-progress` with a null `runBaseline`.

A WRITE 2 whose baseline clear landed and whose `status` write did not produces it. On a non-atomic
backend that sentence is **false**.

The machinery downstream is fine and needs no change: such an entry is **not reconciled** (nothing to
diff), **the gate still applies** on the entry's existing holdings, and every refusal must state that no
diff was possible. Because WRITE 1 already landed the ids, the gate fires and the dispositions are the
ordinary ones.

So the fix is a **provenance clause, not a rule change**: the sentence becomes backend-scoped — on a
store with no atomic whole-document write, an interrupted settle write produces it too. One clause in the
skill; the normative statement belongs to the **producer**, which is `/ptp:backlog-run`, so it lands in
the `backlog-run` spec delta rather than as a third sibling slice editing the `backlog` capability
(see § 8).

## 6. `/ptp:backlog-continue`'s single write

The row-8 write is the easiest of the four and the one with the nicest property.

Its mandated pre-write step — *"immediately before the write, re-read and re-validate and re-confirm the
target is still `blocked` with the same `changeEpics`"* — maps onto Rule R exactly: **R1** is the
re-read-and-re-confirm, **R2** covers `status` and `runBaseline` at dispatch time. `changeEpics` needs no
R2 check because, per § 3, no write is planned for it at all.

**A partial W6 is already handled by the existing retry shape.** The write is the very last act, after
every prefix has archived. If it fails partway, the entry stays `blocked` with `changeEpics` intact, so a
later **bare** re-invocation re-selects the same candidate (the predicate still holds), finds **every**
prefix absent from `openspec/changes/` (step 1 skips them and notes them as already-archived), and
reaches the write again. `ptp-backlog-continue`'s *Retry shape* section already calls this "safe and
idempotent by construction" — the design here is to point at it, and to note that the runBaseline clear
re-dispatches as `skipped-identical`.

The one thing to state as a **hard rule** rather than leave implied: a failed W6 is **never** a licence to
report the epic as finished. Guard 4 permits `done` only as this invocation's own result, and a
`uncommitted-partial` W6 has not produced it.

## 7. The rest of the surface — mostly confirmations, three real changes

### 7.1 Preflight becomes an aborting precondition (real change)

`0041_03`'s verdict record is `{ system, serverName, namespace, verdict, present, missing, cause }` with
verdicts `not-applicable` / `ready` / `read-only` / `unavailable` / `misconfigured`. Both commands write,
so both must gate on it — and the gate must fire **before the branch guard**, joining the existing rule
that "both aborting preconditions precede the branch guard, so no invalid invocation causes a branch to
be cut."

Chosen runner order: **1** `codex.mode`, **2** `rounds:` parse + residual refusal, **3** backend
resolution + preflight gate, **4** `parallel` posture, **5** branch guard. Pure-argument refusals cost
nothing and must precede any network act; the preflight is the first act that touches the outside world;
the `parallel` posture aborts nothing and stays adjacent to the guard.

Dispositions, and they differ from `/ptp:backlog`'s deliberately, because a read-only view can proceed
where a writer cannot:

| verdict | `/ptp:backlog-run` and `/ptp:backlog-continue` |
|---|---|
| `not-applicable` (`local-files`) | proceed — behavior byte-identical to today |
| `ready` | proceed |
| `read-only` | **STOP** — the runner's first act on a taken epic is a write, and continue's whole purpose is one write. Naming this out is the difference between a clear STOP and a mysterious failure at WRITE 0 |
| `unavailable` / `misconfigured` | **STOP**, naming the `cause` and the `missing` set, writing nothing |

**Resolved once per invocation, never per epic** — the same discipline as the branch guard and the
`parallel` posture. A backend that degrades mid-run surfaces as a write failure (§ 4) or a read failure
(§ 7.3), not as a re-preflight.

For `/ptp:backlog-continue` the gate slots in as step 2, before the read and target selection: a command
that provably cannot write should not select a target and imply it might act.

### 7.2 The terminal-state ladder gains one rung (real change)

A store write that does not reach verdict `complete` is a new way for the run to end. One new terminal
state, **`store-write halt`**, parameterized by which write group failed — one state rather than three,
so the six-state table becomes seven rather than nine, with the differences carried by the report.

**It takes priority over `halted`, at the top of the ladder.** Consider a non-converged epic whose
WRITE 2 then fails: both conditions hold, but `halted`'s row asserts the entry is **`blocked`**, and it
is not — it is still `in-progress`. Reporting `halted` would be false. So `store-write halt` is rung 0,
and its report **also** names the non-convergence that WRITE 2 was trying to record.

Its required report content, per write group: the verdict and the journal in full (inherited from
`0041_05`), the entry's status **as it now stands**, whether a baseline is set or cleared, the repair
path, and — for WRITE 1 — the prefixes the warning write was carrying and the § 4.3 residual.

Backlog-level buckets gain a fourth: **`take-failed`** for a WRITE-0 failure. It cannot be `halted` (the
entry is `pending`, not `blocked`) and it cannot be `never-started` (a write was attempted and may have
landed a baseline). At most one per invocation, mutually exclusive with `halted`. A WRITE-1 or WRITE-2
failure keeps the epic in the **`halted`** bucket, with the entry's actual status printed instead of the
bucket's nominal `blocked`.

**A WRITE-0 failure halts rather than skipping to the next ready epic.** The transport is a shared
resource, so the next epic almost certainly fails identically; skipping would burn rounds silently and
scatter stranded baselines across several `pending` entries.

### 7.3 `file-defect halt` is a misnomer on a board (real change, minimal churn)

The rung is unchanged — a **mid-run** re-read that fails validation — but on a Projects backend the
trigger is `0041_04`'s board-shaped conditions for the three fatal codes (including a failed preflight
surfacing as `unparseable-file`), and there is no file. Rather than rename a state that appears in six
places, the state keeps its rung and its trigger and is **reported** as **`store-defect halt`** whenever
the resolved system is not `local-files`. Both labels named once, one rung, no renaming churn.

### 7.4 Recompute-before-every-iteration (confirmation, with one honest scoping)

Unchanged and still load-bearing: it is what lets `BK-0001` reaching `done` promote `BK-0002` inside one
invocation. On a board each recomputation is a full read through `0041_04`'s read path, so cost is
**reported, not capped** — mirroring `0041_05` § 4 — and no caching is introduced, because a mid-run hand
edit is *more* likely on a board (one click) than on a file.

One scoping correction the runner already half-states: the undetected-edit window is no longer "a single
iteration" but **a single iteration plus the duration of a write group**, since a group is many round
trips rather than one write. R2 narrows it for the six merge-written fields and `status`, and closes it
for nothing. The runner's existing sentence — re-reading "shrinks the window to a single iteration; it
does not close it" — needs that one amendment and no more.

### 7.5 The change-prefix set, the gate, dispositions, never-yields-`done` (confirmations)

All of it is `0041_02`'s **core**, storage-independent by construction — § 6.3 of that design keeps the
`openspec/changes/` scan in the core precisely because it describes the **repository**, not the store. So
a Projects-backed backlog still snapshots and diffs **local change folders**, and the runner's
corroborating after-snapshot still uses the identical definition. Nothing here is restated; the only
Projects-specific fact is *how `runBaseline` is stored* — one serialized collection field, merge-written,
R2-checked, emptied as a field-value clear.

`never-yields-done` needs one check rather than a restatement: could a partial write reach `done` outside
the machinery? No — `status` is the single last dispatch, so `done` is either fully committed or never
written.

### 7.6 No fan-out, no commit, no archive (confirmations — and one blast-radius change)

**No fan-out gets stronger.** `ptp-parallel-fanout`'s disjoint-write-set condition already failed
structurally (shared source, dependency edges); on a board it now fails on a **second, independent**
ground — every concurrent epic writes the same board, with no locking and R2 explicitly not a lock. The
rule is unchanged; it gains a ground. And "no fan-out" still must **not** be misread as disabling
`parallel.mode` inside one epic.

**No commit / no archive is unchanged — but its meaning is not.** This is the one genuinely
user-visible consequence of the whole epic, and it belongs in the pre-run announcement: on a
Projects-backed backlog, **status writes land on a shared board immediately, outside git, visible to the
whole team, and are not undone by discarding the feature branch.** Today's announcement says everything
lands "on this one branch, uncommitted and unarchived" — true of the *code*, and now false of the
*backlog*. So the announcement gains a sixth item naming the resolved system and, when it is not
`local-files`, that consequence.

## 8. Spec placement — decided, since this is the last slice

Two deltas: **`specs/backlog-run/spec.md`** and **`specs/backlog-continue/spec.md`**. Both capabilities
exist and both already own precisely what changes — precondition order, terminal states, the write
protocol, the report, the blast-radius announcement, target selection, the bare flow.

- **No delta on `backlog`.** `0041_02` and `0041_05` both emit into it; a third concurrent delta is how
  requirements silently overwrite each other at archive time (the reason `0041_04` split out its own
  capability). The § 5 provenance clause is stated normatively in `backlog-run`, where its **producer**
  lives, and recorded as a one-clause documentation edit to the skill.
- **No new capability.** `0041_04` and `0041_03` each opened one because their requirements were entirely
  new and entirely backend-conditional. These are not: most are modifications to command behavior that
  the two existing capabilities already own.
- **MODIFIED where the existing text would otherwise be false unconditionally** — the runner's
  precondition order (a four-step list that becomes five), the blast-radius announcement (five items that
  become six), and continue's target-selection requirement (which names `openspec/backlog.json` and the
  IO protocol directly). **ADDED, backend-scoped, everywhere else**, following the pattern `0041_05`
  established for the same reason.

## 9. Assumptions

1. **Sibling surface names.** The siblings disagree with each other on names — `0041_02`'s registry row
   says `local-files` while `0041_03`/`0041_04` assume `file`/`github-projects`; `0041_04` assumes one
   skill `ptp-backlog-projects` while `0041_05` names `ptp-backlog-projects-write`. `0041_01` is the
   owner of the config enum and says **`local-files` | `global-github-projects` |
   `custom-github-projects`**, so this slice uses those values and refers to the write-path and read-path
   **skills abstractly** ("the resolved backend's write path"). A naming difference is then a mechanical
   find/replace at apply time, not a direction change. A STOP-gated precondition task checks it.
2. **The preflight verdict record is reachable from the runner.** `0041_03` resolves it once per
   invocation in memory; this slice assumes the outer session can obtain it before the branch guard
   without performing a store read. If `0041_03` in fact couples the preflight to the first read, the
   gate moves to immediately-after the load-and-validate step and the branch-guard ordering claim is
   weakened to "before WRITE 0" — recorded as the fallback rather than discovered.
3. **The board's own `updatedAt` stamping** (`0041_04` seam 4) makes "bump only what changed"
   unhonorable. Moot for all four write points here, since each touches exactly one entry — but assumed
   rather than verified, since the mapping is `0041_04`'s.
4. **A WRITE-1-partial halt leaves a baseline set on purpose**, which is byte-indistinguishable from a
   live run. `ptp-backlog`'s conditional wording ("un-reconciled from a crashed run **only if** no
   backlog run is currently live") is inherited verbatim; the halt **report** is what disambiguates, and
   no sentence of this slice asserts the store can tell.
5. **No schema change.** No per-attempt field, no persisted journal, no `version: 2`. A persisted
   journal was considered and rejected in § 4.1 by the same reasoning `0041_05` used.
6. **`rounds` accounting.** A WRITE-0 failure **consumes** its round, since the contract counts epics
   **started** rather than epics that succeeded. It halts anyway, so this only affects the reported
   consumed count.
7. **No new terminal states beyond `store-write halt`,** and no fourth flow in
   `/ptp:backlog-continue`: the issue-text flow writes no backlog entry at all, so it is untouched by
   this slice except through the § 7.1 preflight gate.

## 10. What this slice does not do

- No new store primitive, no second interface, no transport change, no field-mapping change.
- No retry, rollback, or compensating write at the write-group level — `0041_05` owns the transport-level
  retry classes and forbids the rest.
- No change to the ready-set rule, the eight-row transition table, any of the four guards, the
  availability table, the dispositions, the change-prefix set, or `never-yields-done`.
- No relaxation of anything on the `local-files` path: with `backlog.system` unresolved or `local-files`,
  every behavior is byte-identical to today.
- No fan-out across epics, no commit, no push, no merge, no archive, no deploy.
