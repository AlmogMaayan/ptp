# Design — 0036_04_backlog-run-and-rounds

`proposal.md > Design` is the summary. This is the drill-down: the exact control flow, the token
grammar deltas, the ordering algorithm, the write protocol and its crash windows, the terminal-state
classification, the report shape, and every judgment call made in autonomous mode.

**Cross-reference convention.** Bare `§N` references point at **this document's** sections §1–§12.
References to the **epic brainstorm** (`openspec/brainstorms/0035_01_epic-backlog-management-brainstorm.md`)
are always named as such, or carry a `Q`-number (`§10 Q3`) or an assumption number (`§9 assumption 12`)
that exists only there. This matters because both documents have a §4, §6, §9, and §10.

## 1. Control flow

```
OUTER SESSION (the real one — nothing here is wrapped, nothing here is spawned)

  1. resolve codex.mode once            [ptp-codex-mode]   required + no codex → STOP (no writes)
       fail-fast gate only — NOT handed to ptp-full, which resolves it itself (§12.1)
  2. parse + strip rounds:{count}       invalid → REFUSE   residual argument text → REFUSE
  3. resolve parallel posture ONCE      [parallel.mode, layered config]  no token, aborts nothing
  4. ptp-branch-guard                   ONCE, for the whole run
  5. read + validate openspec/backlog.json            [ptp-backlog, 0036_01]
       absent / zero epics → STOP (no-op w.r.t. the backlog file → /ptp:backlog-add)
       any validator problem → STOP naming its ptp-backlog code
       (both are POST-guard: a branch may already be cut — see §6 scoping note)
  6. compute ready set + order          zero-ready → classify + STOP (see §6)
  7. blast-radius announcement          effective N, branch, projected epics, "one branch, uncommitted"
  8. loop, at most N iterations:
       ┌ RE-READ + RE-VALIDATE the file          (never a stale in-memory model)
       │ RECOMPUTE ready set + order             (§5 — NOT the step-6 snapshot)
       │ ready set empty → exit loop, classified (§6)
       │ take first ready epic E
       │ WRITE 0 : E.status = in-progress, E.runBaseline = <prefix snapshot>   ← one durable write
       │ ───────── invoke the ptp-full SKILL INLINE with E.description ─────────
       │           (ptp-full spawns its own per-slice subagents + the
       │            ptp-full-apply Workflow — the ONE permitted nesting level)
       │ snapshot after; diff = after \ before
       │ WRITE 1 : E.changeEpics, E.attributionWarnings   (status STAYS in-progress,
       │                                                   runBaseline STAYS set)
       │ converged? = every slice in ptp-full-apply's `processed` bucket
       │ WRITE 2 : converged → done    + clear runBaseline
       │           otherwise  → blocked + append terminal state to notes + clear runBaseline + HALT
       └ ── v2 seam sits HERE: after WRITE 2, before the next recomputation ──
  9. terminal report: processed / halted / never-started
       + each processed/halted epic's ptp-full-apply three-bucket per-slice report nested VERBATIM
         underneath (never-started, absent-report, empty-report and plan-convergence
          rows have no ptp-full-apply buckets to nest — see §10)
```

Nesting budget, stated as an equation because this is the single easiest thing to get wrong:

```
outer session (level 0)  →  ptp-full skill, INLINE, still level 0
                         →  ptp-full's per-slice ptp-run-at-model subagents      = level 1  ✅
                         →  ptp-full-apply Workflow + its agents                 = level 1  ✅

if the runner were wrapped:
wrapper subagent (level 1) → ptp-full inline, level 1
                           → its subagents / Workflow                            = level 2  ❌ throws
```

## 2. Why the runner is unwrapped — and what it costs

`ptp-run-at-model`'s *Nesting caveat* states that a command "whose work itself spawns a subagent or a
Workflow cannot be naively wrapped — the inner spawn would be a second nesting level, which throws".
`/ptp:full` does **both**: per-slice `ptp-run-at-model` subagents *and* the `ptp-full-apply` Workflow,
which per the same skill "neither a subagent nor a shelled-out Codex can launch".

So `/ptp:backlog-run` is an **UNWRAPPED** command. It is the escape hatch `ptp-run-at-model` itself
names — "the command must be wrapped at a boundary that keeps the nested spawn in the outer session"
— realized as *no wrapping at all*.

Three consequences, all deliberate:

1. **No runner-level `model:` or `fast:` token — refused on two *different* grounds.** A `model:`
   token means "run this work at a named target", which means spawning a main run, which means
   wrapping; that one is structural. Model and effort selection stays where it already lives: inside
   each `ptp-full` run, whose apply agents read each slice's `effort.md`. `fast:` is **not** refused
   on the wrapping ground — `ptp-full` declares `fast` as an ordinary inline input, so a runner-level
   token could be threaded through without wrapping anything (§4). It is refused as a **v1 scope
   decision**, plus the honesty reason: the runner spawns no opus agent of its own, so a preflight
   here would announce nothing meaningful. Nothing in this slice may say a `fast:` token would force
   a wrapper. The runner therefore
   hands each `ptp-full` invocation `fast = false` — that skill's declared `fast` input at its
   default — rather than leaving the posture to be inferred (the inline invocation between WRITE 0
   and WRITE 1, §8).
2. **The runner runs at the session model.** There is no deterministic-model guarantee for the loop
   itself. This is acceptable because the loop's own work is mechanical — file IO, set computation,
   report assembly — and every judgment-bearing step happens inside `ptp-full`, which *does* run at
   deterministic targets.
3. **The residual-argument refusal matters more than usual.** Because `fast:on` is a token the user
   will reasonably expect to work (every other write command in the `full` family takes it), silently
   ignoring it would be a lie. The command refuses on any residual argument text and names why.

## 3. The `rounds:{count}` token

**Ownership.** The `ptp-backlog-run` skill owns the token, exactly as `ptp-parallel-fanout` owns
`parallel:` and `ptp-run-at-model` owns `model:` and `fast:` — *the skill that owns the concept owns
its token*.

**Definition by reference, not restatement.** The grammar's two-stage **detect-then-validate**
recognition, the **lowercase-prefix-only** candidate rule, the **at-most-one-candidate** rule with
all-candidates reporting on refusal, the **recognized-but-invalid refuses** behavior, and the
**outer-session strip-before-use** ordering are defined by reference to
`skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch*. Read `rounds:` for
`fast:` throughout that section. Restating them would be the multi-enumeration drift ptp's config
contract already forbids.

**Only the deltas are stated:**

| # | Delta from `fast:` |
|---|---|
| 1 | The body is a **positive integer ≥ 1**, not a boolean. Valid iff the body matches `^[0-9]+$` **and** its integer value is ≥ 1. |
| 2 | **Absent → the default 5**, not "no request". (For `fast:`, absent and `off` coincide; here absent has a positive meaning.) |
| 3 | The token **persists nothing** — no ptp config file is read for it or written by it. §10 Q3 defers a `backlog.rounds` key to v2. |
| 4 | **One round is one backlog epic** run through `/ptp:full`, counting epics **started**, not epics that succeeded — so a halt consumes its round and the invocation. (`fast:` has no unit to count; a round cap needs one, and counting completions would let a halting epic be retried inside the same invocation, which §8.5 forbids.) |

Exactly these four, and no fifth: the spec's `rounds:` requirement and `tasks.md` § 2.5 both enumerate
the same four, so a delta added here without adding it there would be the enumeration drift § 5
already warns about. The related property that `/ptp:backlog-run` recognizes **no other token** — no
`model:`, no `fast:`, no `parallel:` — is not a `rounds:` delta at all; it belongs to the
residual-argument refusal of § 4, which is where it is stated.

**Worked recognition table** (the exact cases the spec's scenarios assert). These rows are **worked
examples of `ptp-run-at-model`'s rules applied to `rounds:`, not a second statement of those rules** —
that distinction is what keeps the table from becoming the restatement § 3 forbids. Label it as such
wherever it is reproduced.

**The precedence rule has to be scoped, or it points the wrong way.** If a row disagrees with
`ptp-run-at-model` **on a mechanic that skill owns** — candidacy, the lowercase-prefix rule,
at-most-one-candidate, strip ordering, recognized-but-invalid-refuses — then that skill wins and the
row is the bug. But the **body-validity verdict** in every row is this slice's delta 1 (`^[0-9]+$`
with value ≥ 1), which `ptp-run-at-model` says nothing about: it supplies the *consequence* of an
invalid body, not the predicate for one. An unqualified "that skill wins" would invite an implementer
to defer the `rounds:0` verdict to a skill that has no opinion on integers. So the `rounds:0` /
`rounds:-1` / `rounds:5.5` / `rounds:abc` / `rounds:` rows, and the `rounds:05` / `rounds:100` /
default-5 rows, all express this slice's own deltas; the remaining rows merely illustrate the
referenced mechanics.

| Input | Candidate? | Outcome |
|---|---|---|
| *(absent)* | — | default **5** |
| `rounds:1` | yes | 1 |
| `rounds:5` | yes | 5 |
| `rounds:05` | yes | **5** — leading zeros are accepted; `^[0-9]+$` with value ≥ 1 |
| `rounds:100` | yes | 100 — **no upper bound in v1** (assumption 8) |
| `rounds:0` | yes | recognized-but-invalid → **REFUSE** |
| `rounds:-1` | yes | recognized-but-invalid → **REFUSE** (`-` fails `^[0-9]+$`) |
| `rounds:5.5` | yes | recognized-but-invalid → **REFUSE** |
| `rounds:abc` | yes | recognized-but-invalid → **REFUSE** |
| `rounds:` | yes | recognized-but-invalid → **REFUSE** |
| `rounds:3 rounds:4` | two | **REFUSE**, reporting **both** — never "last one wins" |
| `Rounds:3` | **no** | not a candidate → falls through as **absent** → default 5, **and then the residue refuses per §4** — the fall-through settles candidate detection, not whether the run proceeds |
| `backgrounds:3` | **no** | `rounds:` inside a larger word is not a candidate → absent → 5, and the residue refuses per §4 |

**Ordering.** Parse and strip in the outer session, **before** the branch guard and before the
command's own argument handling. Two reasons, both inherited: a leftover token could contaminate a
derived branch name, and an invalid token must abort before a branch is cut.

## 4. The residual-argument refusal

`/ptp:backlog-run` takes **no selector and no free text**. Backlog ids are deliberately outside the
`epic:`/`story:` selector grammar (the epic brainstorm's §4.1), and *which* epics run is the ready set's job, not the
caller's.

So after `rounds:` is stripped, any remaining non-whitespace text is a **refusal** naming the
residue. The refusal message states the two reasons a token might be there and why neither is
accepted — keeping the two reasons apart, because collapsing them would be simply untrue:
`model:` is structurally impossible (it means spawning a main run, i.e. wrapping — §2), while `fast:`
and `parallel:` are a **v1 scope decision**. `ptp-full` declares both as ordinary inline inputs, so
either could be threaded through without wrapping anything; v1 declines to offer them, and the two are
declined on different grounds. `fast` is an invocation flag with **no** config key, so with no
runner token offered it is simply **fixed to `false`** — and the runner spawns no opus agent of its
own, so a preflight here would announce nothing. `parallel` **is** config-derived: resolved once from
`parallel.mode` and passed through unchanged. In
particular a `parallel:` token would *not* imply fan-out across epics — it would govern each epic's own
permitted per-slice fan-out (§7), which `parallel.mode` continues to govern regardless.

**Judgment call recorded:** the alternative — ignore the residue — was rejected because a silently
ignored `fast:on` leaves the user believing fast mode is on. Refusing costs one retyped command;
ignoring costs a wrong mental model of what just ran.

## 5. Ordering: ready set, topological order, recomputation

**Ownership first: this slice does not define the ready set.** `0036_01` § 10.1 records a deliberate
divergence from the epic brainstorm's § 5, which had assigned "the ready-set + topological ordering
rule" to this skill: because the read-only `/ptp:backlog` view needs the *identical* rule and lands
three slices earlier, **`ptp-backlog` owns the ready-set definition and the deterministic order**, and
`0036_01`'s `backlog` spec states normatively that "any later backlog runner SHALL reference that
definition rather than restating it".

So `ptp-backlog-run` **consumes** it. The skill and the command carry no satisfaction table, no
ordering rule, and no determinism claim of their own — they cite `ptp-backlog`, the same by-reference
discipline § 3 applies to the `rounds:` grammar. Restating the rule here would be two owners of one
enumeration, and would let the view and the runner drift into disagreeing about which epics are ready.

What is genuinely this slice's own, and is defined here: the `rounds:` token (§ 3), the
recompute-after-every-epic loop (below), the per-epic inline `ptp-full` invocation, the halt gate, the
status write-back (§ 8), the terminal-state classification (§ 6), and the terminal report (§ 10).

**The one reading note the skill may carry** — a *consequence*, naming no part of `ptp-backlog`'s
mechanism: every member of the ready set already has all predecessors satisfied, so the ready set is
an antichain with respect to unmet edges. Therefore nothing in the ordering rule constrains the order
*within* the ready set beyond whatever `ptp-backlog`'s own tie-break yields, and the runner adds no
sort of its own on top of it.

Worth writing down because an implementer who misses it invents an intra-ready-set topological sort;
deliberately written **without** naming the tie-break's mechanism, so that if `ptp-backlog` ever
changes how ties break, this note cannot go stale — it points there for the mechanism and states only
the consequence.

**Recomputation.** After every epic, the runner **re-reads and re-validates the file** and recomputes
the ready set and order. This is load-bearing, not an optimization:

> On a fresh backlog holding the chain `BK-0001 ← BK-0002 ← BK-0003`, nothing is `done`, so a
> one-shot ready set contains only `BK-0001`. A `rounds:5` invocation would process exactly **one**
> epic and stop — defeating "run epic after epic". Recomputing lets `BK-0001` reaching `done` promote
> `BK-0002` within the same invocation.

Determinism survives because each recomputation is a pure function of the on-disk file, and the epic
that just finished wrote its own status before the recomputation.

**Re-reading rather than mutating an in-memory model** is also what makes a mid-run hand-edit
*visible*: an edit present at the mandated re-read is caught by that re-validation instead of being
silently overwritten by a stale model. The claim stops there, deliberately. `0036_01` specifies
whole-file read-modify-write **with no locking**, so an edit landing *after* a re-read and before the
runner's next write is not guaranteed to be detected and may still be overwritten. Re-reading shrinks
that window to a single iteration; it does not close it, and v1 does not pretend otherwise.

## 6. Terminal states

**Six** loop-terminal states plus three pre-loop STOPs and two refusals. Each is reported distinctly;
none is ever a silent no-op.

T6 exists because **S3 is not purely a pre-loop STOP**: the file is re-read and re-validated at the top
of every iteration (§5), so the same defect can end a run that has already processed epics. An earlier
draft listed S3 only among the pre-loop STOPs while §5 separately required a mid-run halt — leaving
that exit unclassified. T6 is that exit named: it reports the defect exactly as S3 would, **plus**
every epic processed so far. Because the re-read sits at the *top* of an iteration, after the previous
epic's WRITE 2, nothing is ever in flight when T6 fires, so it leaves no `in-progress` entry of the
runner's making.

| # | Terminal state | Trigger | Defect? |
|---|---|---|---|
| R1 | **refuse — invalid `rounds:`** | recognized-but-invalid body, or two candidates | user input |
| R2 | **refuse — residual arguments** | non-whitespace text remains after the strip | user input |
| S1 | **STOP — codex required, absent** | `codex.mode=required` and `codex --version` fails | environment |
| S2 | **STOP — empty backlog** | file absent, or zero epics | no — clean no-op *w.r.t. the backlog file* (the guard has already run — see the scoping note below) |
| S3 | **STOP — file defect** | **any** problem the `ptp-backlog` validator reports, named by its `ptp-backlog` code — the code vocabulary is that skill's and is not reproduced here | yes — file defect |
| T1 | **rounds exhausted** | N epics processed, ready epics may remain | no |
| T2 | **under-supply** | K < N processed, ready set empty, **no `pending` entries remain** — clean exhaustion of the backlog | no |
| T3 | **blocked-predecessor starvation** | ready set empty, `pending` entries remain, and every remaining `pending` entry **transitively reaches** a `blocked` or `in-progress` entry along unmet edges | **no** — the designed consequence of `ptp-backlog`'s satisfaction rule for a `blocked` predecessor; a previous invocation's halt still standing |
| T4 | **structural starvation** | ready set empty, `pending` entries remain, and some remaining `pending` entry reaches **no** `blocked`/`in-progress` entry | **yes** — but unreachable on a validated file; see below |
| T5 | **halted** | an epic's `/ptp:full` did not converge | run halted; at most one per invocation |
| T6 | **file-defect halt** | a **mid-run** re-read failed `ptp-backlog` validation | yes — file defect, but mid-loop rather than pre-loop |

**Two things about S2/S3 that the table alone understates.**

*The stricter-than-eligible posture.* S3 STOPs on **any** validator problem, including the five
`0036_02` enumerates as the **writer-eligible structural defects** — the ones `0036_01` says a writer
`SHALL NOT` refuse over. That enumeration stays where `0036_02` states it and is not copied here. The runner is a writer, so this is a deliberate decision to decline an
eligibility it is granted, and it is written down rather than left looking like a contradiction. The
eligibility exists so the **repair** path stays reachable: `/ptp:backlog-edit` is the repair tool and
a STOP there would make a cycle permanent. The runner repairs nothing; it **consumes** the `dependsOn`
graph to compute the ready set, so a defective graph corrupts its input. `0036_01` already assumes
this posture — its view withholds the ready set on the same problems "so that the view can never
present a ready set that a backlog runner would refuse to consume". The runner is what that sentence
is calibrated against.

*Scoping, because S2 and S3 fire **after** the branch guard.* The guard may already have stashed the
working tree and cut a feature branch. So every "nothing was written" claim from S2 onward is scoped
to `openspec/backlog.json`, and none of them is described as leaving the repository untouched — the
same scoping `0036_02` and `0036_03` apply to their own refusals. R1/R2/S1 sit **before** the guard
precisely to keep that window as small as the ordering allows, which is why only they can claim more.

**T5 has control-flow priority, which is what makes "exactly one" well defined.** These are not
independent predicates ORed together; they are read off the single way the loop exited. Non-convergence
exits the loop at WRITE 2 immediately, so T5 wins without the cap or the ready set being consulted —
a `rounds:1` run whose one epic failed is **T5, not T1**, and a halt that happens to leave no `pending`
entries is **T5, not T2**. A loop that exited *without* halting is then classified in order: **T1**
(cap consumed), failing that **T6** (a mid-run re-read failed validation), failing both **T2/T3/T4**
(empty ready set). T6 sits in the ladder because it is a genuine loop-terminal state, not only a
pre-loop STOP — omitting it would leave the ladder disagreeing with the spec's four-level version.

T2/T3/T4 are evaluated at **every** recomputation, not only at step 6 — a mid-run empty ready set
gets the same classification as a run-start one.

**Classification is mechanical**, not a judgment call: *following unmet edges from each remaining
`pending` entry, does every one of them reach a `blocked` or `in-progress` entry?*

**Reachability is transitive, not direct-edge** — the one thing an implementer will get wrong. On
`BK-0003 → BK-0002 → BK-0001` with `BK-0001` `blocked` and the other two `pending`, `BK-0003`'s only
unmet edge points at a *`pending`* entry. A direct-edge test says `BK-0003` is not
blocked-predecessor-starved, T4 does not describe it either, and the chain matches **no terminal state
at all** — a silent classification hole. Transitive reachability closes it.

**Cycles never reach here.** Defects in the `dependsOn` graph — a cycle among them — are `ptp-backlog`
validation problems, so S3 fires first — at run start and at every re-read. Defining T4 in terms of cycles, as an
earlier draft did, made T4 unreachable *and* misdescribed it. T4 is instead the exact complement of T3.

**T4 is unreachable on a validated file, and that is worth proving rather than asserting.** The
residual graph is finite, acyclic, and every edge resolves. Follow unmet edges from any non-ready
`pending` entry: the walk must terminate, and it can only terminate at an entry with no unmet edges —
which would be *ready*, contradicting an empty ready set — or at a `blocked`/`in-progress` entry. So
every remaining `pending` entry reaches one, i.e. T3. T4 survives as **defence in depth** for the case
where the premise fails: a validator that missed a defect, or a hand-edit racing the re-read. It is
reported as an internal validator/runner inconsistency, not as ordinary user error.

**No precedence rule is needed.** T3 and T4 are complementary by construction ("every remaining entry
reaches one" vs "some entry reaches none"), so they cannot both hold. The earlier draft's
cyclic-and-blocked precedence rule existed only because T4 was defined on a condition that overlapped
T3 *and* had already been caught by S3.

**Report content per state:** T3 names the blocking entries **and their statuses** and points at
`/ptp:backlog-edit` (`0036_03`'s reset/disposition path). T4 names the offending entries and their
unmet edges, states that it should be unreachable on a validated file, and points at
`/ptp:backlog-edit`. T2 states K and N and that the backlog holds no further `pending` epics.

**T2 is not always "clean", and the table's condition is why.** It tests `pending` entries only, so a
backlog whose only remaining work is an `in-progress` entry left by an earlier crashed run satisfies
it — and that entry is un-reconciled work, not exhaustion. Rather than add a seventh state for a case
that is otherwise exactly T2, the classification stands and the *report* carries the distinction: when
`pending` is empty but `in-progress` is not, T2 names those entries as un-reconciled and points at
`/ptp:backlog-edit` instead of calling the backlog exhausted. Note also that T3's label understates
its own condition — it fires on an `in-progress` predecessor as readily as a `blocked` one — which is
why T3 is required to print the blocking entries' **statuses** and not just their ids.

## 7. What "no fan-out" does and does not mean

Two levels of parallelism exist here and conflating them would silently regress `/ptp:full`:

- **Across backlog epics — FORBIDDEN.** `ptp-parallel-fanout`'s first safety condition is provably
  disjoint write sets. Backlog epics write shared source *and* carry dependency edges on each other,
  so the condition fails structurally. The runner processes one epic at a time, never concurrently,
  and accepts no `parallel:` token.
- **Inside one epic — UNCHANGED.** `/ptp:full`'s own Phase-A per-slice planning fan-out is governed by
  `parallel.mode` exactly as today. The runner resolves `parallel.mode` from layered config (with no
  token to override it) and passes the resulting posture into each `ptp-full` invocation as that
  skill's declared `parallel` input, so per-epic behavior is byte-for-byte what a hand-typed
  `/ptp:full` would do.

## 8. The write protocol

### 8.1 The prefix snapshot

`runBaseline` holds the 4-digit change-prefix set **as `ptp-backlog` defines it**. This slice
**writes** the snapshot; it defines neither its storage shape (`0036_01`'s schema) nor its membership
rule.

**Why the membership rule cannot live here.** `0036_03` §5.2 computes
`recovered = current \ runBaseline` and requires `current` to use *"the identical definition the
`runBaseline` snapshot used"*, adding that the definition "belongs to the `ptp-backlog` **skill** and
there is exactly one of it — a diff between two differently-defined sets is meaningless." A second,
local definition here would be precisely the drift this slice polices for the `rounds:` grammar (§3)
and the ready set (§5).

The mismatch is not symmetric, which is why this is worth stating rather than leaving to good
intentions. If the baseline were **narrower** than the set later diffed against — for example a
baseline covering only active folders while reconciliation covers active **and** archived ones — then
`recovered` would contain **every archived change in the repository**, and each would be appended to
the crashed entry as `{ id, attribution: "folder-diff-unconfirmed" }`. A crash on a repo with thirty
archived changes would mint thirty bogus links, permanently gate the entry, and force a disposition
over folders that have nothing to do with the epic. One definition, held by `ptp-backlog`, is what
makes that unrepresentable.

For the membership rule itself, use the canonical change-prefix-set definition in `ptp-backlog`;
`0036_03` §5.2 discusses which directories it should span, and that discussion belongs there, not
here. Restating its conclusion in this document — even labelled "orientation only" — would put a
second concrete statement of the rule in front of whoever writes `skills/ptp-backlog-run/SKILL.md`,
which is precisely the drift the single-owner discipline exists to prevent. The runner's own
corroborating after-snapshot uses that same `ptp-backlog` definition, so `new = after \ before` is a
diff between two identically-defined sets.

### 8.2 WRITE 0 — take the epic

`status: in-progress` **and** `runBaseline: <snapshot>` in the **same** durable write, **before**
`/ptp:full` is invoked. A crash after this point is reconcilable; a crash before it changed nothing.

### 8.3 WRITE 1 — record the link, still `in-progress`

Inputs: `/ptp:full`'s in-session terminal report (source (a), authoritative) and
`diff = after \ runBaseline` (source (b), corroborating only).

**Read every cell below as *this attempt's contribution*, never as the final array.** WRITE 1 merges,
so an entry re-taken after a reset arrives already holding the prior attempt's ids and warnings. A row
whose cell reads *(empty)* therefore means "this attempt adds nothing here", not "the field ends up
empty" — the retained holdings survive untouched. Reading the cells as final arrays would put the
table in direct contradiction with the merge rule and with `0036_03`'s retention guarantee.

| Report | Diff | `changeEpics` | `attributionWarnings` |
|---|---|---|---|
| present, names ids | every diff prefix named by the report | reported ids, `terminal-report` | *(empty)* |
| present, names ids | a diff prefix the report did **not** name | reported ids, `terminal-report` | the unexplained prefix(es) |
| present, names **no** ids | non-empty | *(empty)* | every diff prefix |
| **absent entirely** | non-empty | every diff prefix, `folder-diff-unconfirmed` | *(empty)* — the diff is the only evidence there is; routing it to warnings would orphan the link |
| present, names ids | empty | reported ids, `terminal-report` | *(empty)* |
| present, names **no** ids | empty | *(empty)* | *(empty)* |
| **absent entirely** | empty | *(empty)* — no prefix to record | *(empty)* — but the entry is **still flagged attribution-unconfirmed** |

The table is **total** over the six report×diff combinations, and the last two rows are the ones an
implementer would otherwise have to guess at. The second of them settles the only genuinely ambiguous
case: an absent report over an empty diff still flags the entry attribution-unconfirmed, because what
the flag records is *that no report was produced*. It is keyed on the missing evidence, never on the
diff's content — so the flag does not quietly disappear in the one case where there is nothing at all
to corroborate.

**"Empty" and "absent" are different rows, and conflating them is the trap.** *Absent entirely* means
no report exists to read — the diff is the only evidence there is, so its prefixes become
`folder-diff-unconfirmed` `changeEpics`. *Empty* means a report exists and names no slices — that is
evidence *that nothing was produced*, so it takes the "present, names no ids" row: `changeEpics` stays
empty and the diff prefixes go to `attributionWarnings`. §8.4 treats both as non-convergence, which is
why the distinction has to be stated here rather than inferred: collapsing them would let a report
that positively named nothing mint links it explicitly declined to claim.

Two asymmetries worth stating because they are easy to get backwards:

- A **report-named id that does not appear in the diff** is **not** a warning. Warnings describe
  *unexplained diff prefixes*, never unexplained report ids — the report is the authority.
- An unexplained diff prefix is **never unioned** into `changeEpics`. A union can absorb another
  session's change id and permanently mislink it.

**WRITE 1 merges; it never replaces.** An epic re-taken after a `blocked` → `pending` reset still
carries the prior attempt's `changeEpics` — `0036_03` retains them "in full — never clearing,
pruning, or relabelling them" and persists no attempt id, boundary, or grouping, so those ids are the
*only* durable record that the epic is not a clean slate. A write that replaced the array would
destroy that record irrecoverably, and the runner would have silently undone the retention its
sibling deliberately performs. So WRITE 1 merges this attempt's ids into what is already there and
never drops or prunes an id it did not itself add.

Attribution on a merge collision needs one explicit rule, because "keep what is stored" and "ids the
report names are `terminal-report`" would otherwise contradict each other on a re-take. The rule: a
stored attribution stands, **except** that a `folder-diff-unconfirmed` id that *this attempt's* report
names is raised to `terminal-report` — a report naming it is strictly better evidence than the diff
that first inferred it, so refusing the raise would pin an id at the weakest attribution it ever had.
`user-confirmed-reconciliation` is never overwritten: the runner does not write that value (§8.3) and
must not displace a human's judgment with its own. So the runner only ever **raises** provenance and
never lowers it — which is the precise form of "never downgrades provenance", since declining to
*upgrade* is not a downgrade and the looser phrasing did not settle this case.

Ids are unique within `changeEpics` (`0036_01`'s schema). `attributionWarnings` is **persisted, not printed** — a
print-only warning would be lost the moment the run ends, and with `runBaseline` cleared nothing
could reconstruct it.

The runner **never writes** `user-confirmed-reconciliation`; that value is only ever produced by
`0036_03`'s disposition edit.

### 8.4 The convergence decision

Mechanical. From `/ptp:full`'s slice report:

- **every** slice in `ptp-full-apply`'s `processed` bucket → **converged**
- anything else → **not converged**: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, an empty report, an
  absent report, a mixed report

The all-or-nothing collapse is deliberate. A slice in `applied (review pending)` means code was
applied but its review did not converge; calling that epic-level success would let the runner start
the *next* epic on top of unreviewed code — the exact hazard `ptp-full-apply` halts on.

### 8.5 WRITE 2 — persist the terminal status

- converged → `status: done`, clear `runBaseline`, write.
- not converged → `status: blocked`, **append** a single line recording the terminal state to
  `notes`, clear `runBaseline`, write, **HALT the run**.

This is the **only** point at which the *runner* clears `runBaseline`, and it is reached only after
WRITE 1 has captured the evidence. The other clears are `0036_03`'s, and its enumeration is wider
than "the disposition edit": **every** edit that settles a stale `in-progress` entry clears the
baseline in the same write — any disposition, the **ungated reset** of the availability table's first
row, and a **cancellation**. Two of those three carry no disposition at all, so describing
`/ptp:backlog-edit`'s disposition edit as the sole other clear would understate the set — and the
invariant below depends on the set being enumerated *completely*, since it is the claim that between
the two writers nothing else clears the field. So a lingering `runBaseline` means **an un-reconciled
crashed run and nothing else — once no backlog run is live**.

**That qualifier is not pedantry, and this slice of all slices must carry it.** WRITE 0 sets
`in-progress` and `runBaseline` in one write *before* the epic's work begins, so between WRITE 0 and
WRITE 2 a perfectly healthy in-flight run presents byte-identical on-disk state to a crashed one, and
v1 has no multi-writer locking to distinguish them. `0036_01` words its stale flag conditionally and
`0036_03` words its gate refusals the same way ("un-reconciled from a crashed run only if no backlog
run is currently live"); the runner is the component that *creates* that ambiguity, so it would be
incoherent for it to be the one artifact asserting the state proves a crash. The invariant is a
statement about what a lingering baseline *means* once no run is live — never a claim the file can
tell.

**`notes` handling.** The runner appends one line and never replaces existing content, and writes
`notes` nowhere else. `notes` is user-facing free text; clobbering it would destroy the user's own
record. A dedicated per-attempt terminal-state field is a v2 seam that belongs to `0036_01`'s schema,
not something this slice invents.

One reconciliation worth recording so the two documents are not read as disagreeing: `0036_01`'s field
table lists `notes` under *written by: user edit*. That is a description of the field's origin, not a
per-field writer restriction — its spec imposes none, and `0036_03` also writes `notes` (recording
which already-`in-progress`/`done` dependents were built before their prerequisite, on guard 3's
second bypass). This slice adds the runner as a further **append-only** writer, which is why the
append-never-replace rule is stated as a hard rule rather than left to taste.

### 8.6 Why two writes, not one

Coalescing WRITE 1 into WRITE 2 would mean a crash between `/ptp:full` returning and the status write
loses `changeEpics` entirely, orphaning real change folders from the entry that produced them. The
split guarantees the backlog↔change link becomes durable **as early as possible**.

### 8.7 The crash shapes this slice hands to `0036_03`

The runner must leave exactly these shapes **in the fields it writes**, because `0036_03`'s
reconciliation gate reads them:

| Killed at | `status` | `runBaseline` | `changeEpics` | `attributionWarnings` |
|---|---|---|---|---|
| during `/ptp:full` (after WRITE 0) | `in-progress` | set | **unchanged from before the take** — empty on a first attempt, the retained prior-attempt ids on a re-taken entry | unchanged from before the take |
| between WRITE 1 and WRITE 2, report named ids | `in-progress` | set | possibly **only `terminal-report` ids** | possibly non-empty |
| between WRITE 1 and WRITE 2, report present but naming **no** ids | `in-progress` | set | **no id added by this attempt** (empty on a first attempt) | **non-empty** |

The first row is why WRITE 0 must not be read as a reset: `0036_03`'s `blocked` → `pending` reset
retains `changeEpics` in full and persists no attempt boundary, so a re-taken entry arrives carrying
the prior attempt's ids and WRITE 1 must **merge** rather than replace (§8.3).

The second row is precisely why `0036_03`'s gate keys on *"any `changeEpics` id, whatever its
attribution, **or any undispositioned `attributionWarnings` entry**"* rather than on *"unconfirmed ids
exist"*: an unconfirmed-only gate would wave that entry straight through to `pending` and silently
re-run work that already landed.

The third row is the other half of that gate, and it is this runner that produces it: WRITE 1
persists `attributionWarnings` while the status is still `in-progress`, so a `/ptp:full` report that
is present yet names no ids, over a diff that found a prefix, leaves warnings set with `changeEpics`
still empty. That is exactly `0036_03`'s warnings-only availability row, which would slip through
ungated if the gate had only the `changeEpics` limb. This slice's obligation is to keep both windows
real and correctly shaped — never to coalesce them away.

## 9. The pre-run blast-radius announcement

`/ptp:full` never archives and never commits, so N of them back-to-back leave N epics of
uncommitted, unarchived work on **one** branch. v1's verdict is *(i) stay dumb, stated loudly*.

The announcement, emitted after the ready set is computed and before the first epic runs, states:

1. the effective `rounds` N **and its source** (default, or the token),
2. the branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to N — explicitly labelled a
   **projection**, because recomputation may promote epics that are not ready yet,
4. the blast radius in plain words: *all of this lands on this one branch, uncommitted and
   unarchived; this command never commits, pushes, merges, archives, or deploys*,
5. what the user must do afterwards: review the branch, `/ptp:archive <id>` per fully-processed slice,
   ship manually.

**Judgment call recorded:** this is an **announcement, not a confirmation gate**. The counter-
precedent is real — `/ptp:full-apply` performs a one-time scope confirmation on a no-arg invocation —
but that stop exists because a no-arg `/ptp:full-apply` has *unbounded* scope. Here the scope is
bounded twice over, by `rounds` (default 5) and by the file's own ready set, and the rest of the
`full` family is autonomous once invoked. Recorded rather than hidden; a reviewer who disagrees is
disagreeing with a stated choice, not discovering an omission.

## 10. The terminal report

**Two vocabularies, one stated mapping.** `ptp-full-apply`'s three buckets describe **slices inside
one `/ptp:full` run**; the runner needs buckets describing **backlog epics across the invocation**.

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end | `done` |
| `halted` | the epic whose `/ptp:full` did not converge and stopped the run (at most one per invocation) | `blocked` |
| `never-started` | ready or pending epics the invocation never reached (rounds exhausted, halt, or an unmet dependency) | unchanged `pending` |

`applied (review pending)` is **deliberately not reused** at backlog level: it is a per-slice state
with no epic-level meaning — a backlog epic is either finished, the one that halted, or untouched.

Each **`processed` or `halted`** epic's own `/ptp:full` output keeps `ptp-full-apply`'s three per-slice
buckets **verbatim and nested underneath** its backlog row — **when such output exists**. Four rows have
nothing to nest, and each says so — with its own label — rather than fabricating buckets:

- a `never-started` epic ran no `/ptp:full` at all — its row carries the id, the title, and the reason
  it was never reached;
- a `halted` epic whose halt cause *was* an **absent** report (§8.4 treats that as non-convergence) —
  labelled "no `/ptp:full` terminal report was produced", carrying the `changeEpics` ids WRITE 1
  recorded plus the attribution-unconfirmed flag, which is precisely the state the user has to inspect;
- a `halted` epic whose report was **empty** — labelled "`/ptp:full` reported no slices", carrying the
  recorded `attributionWarnings` and no `changeEpics` id *from this attempt* (a re-taken entry still
  shows its retained ids, per the §8.3 merge rule), with no unconfirmed flag (see §8.3: an empty
  report is evidence, not missing evidence);
- a `halted` epic that stopped at **plan convergence** — that run never entered the apply phase, so
  `ptp-full-apply` produced no buckets. This row is *not* an absent-report row: `/ptp:full`'s
  plan-convergence STOP report is fully informative, naming every covered slice and its plan-review
  terminal state, so the row is labelled "stopped at plan convergence — the apply phase was never
  entered" and nests **that** report verbatim with its resume pointers.

The runner **adds a layer; it does not redefine the
existing vocabulary**, so nothing is renamed or reinterpreted and the per-slice resume hints
(`/ptp:review-full <id>` for an `applied (review pending)` slice, `/ptp:full-apply <ids…>` for the
`never-started` tail) survive intact.

**The remaining-ready count is always as-of the last validated read, and says so.** Recomputing it at
report time is impossible or stale in three of the six states: the cap exhausts at WRITE 2 with no
further recomputation (T1), a halt does the same (T5), and a file-defect halt has no valid file to
recompute from (T6). So the count comes from the last read that validated, labelled stale, with the
defect named for T6 — but T1 and T5 need **different** corrections, and collapsing them is the trap:

- **T5** — last validated read **less the epic just halted**. Nothing more: that epic became
  `blocked`, and a `blocked` entry never satisfies an edge, so it can have promoted no dependent.
- **T1** — subtracting is **wrong**, because the epic reached `done` and `done` *does* satisfy its
  dependents' edges. Take the last validated read, apply the runner's own WRITE 2 status change, and
  recompute the ready set over that snapshot with `ptp-backlog`'s rule. Otherwise the chain
  `BK-0001 ← BK-0002` under `rounds:1` reports **0** remaining ready in the exact moment `BK-0002`
  became ready — the report suppressing the one fact it exists to convey. This is a report-time
  derivation over a validated snapshot plus a write the runner itself made, not the in-memory model
  §5 forbids; it is still labelled as of that read, and so stale against any concurrent edit.

T2/T3/T4 need no correction at all: they exit at the top of an iteration on a fresh read. Such a read always exists: the loop is entered only
after the pre-loop load-and-validate gate passed, and T6 is by definition a **mid-run** re-read
failure, while a pre-loop failure is S3, which emits no bucket report at all. So there is no
`unavailable` case to report — an earlier draft carried one, but it was unreachable. Inventing a
fresh number would be the one place this report could quietly lie.

Alongside the buckets the report carries: the terminal state (one of T1–T6, the file-defect halt
included), the effective and
consumed round counts, the branch, the remaining-ready count, every `attributionWarnings` prefix
recorded this run, every entry flagged attribution-unconfirmed, a restatement that nothing was
committed or archived, and the next-step pointers (`/ptp:backlog` to view;
`/ptp:backlog-edit <id>` to disposition a halted entry; re-run `/ptp:backlog-run` after resolving).

A partial run is **never** presented as success.

## 11. Q7 — the v2 inter-epic seam (the one genuinely open question)

The **epic brainstorm's** §4.4 and §6 already decide the substance: v1 ships **no** inter-epic hook,
and `/ptp:archive-and-deploy` is the intended v2 filler. What was open is purely documentary — name
the seam in the spec, or leave it implicit in the loop's ordering?

**Decision: name it explicitly**, as a documentation-only note.

Reasoning: the brainstorm's §4.4 verdict is that the v1 contract should be "written to accommodate an inter-epic
hook rather than preclude one" — a property that is only checkable if it is written down. Left
implicit, a later reader has to *rediscover* both the placement (after WRITE 2, before the next
recomputation — the only point at which one epic is fully settled and the next has not begun) and the
reason branch-per-epic is not the answer (the `ptp-branch-prep` stash hazard). Naming costs a
paragraph and precludes nothing.

**What "documentation-only" means, stated so no implementer builds a hook:** v1 ships no hook
mechanism, no extension point in code or prose that anything can register against, no config key, and
no behavior at that boundary whatsoever. The seam is a **note about where a future change would
attach**, and the sole v1 obligation it creates is that the loop's per-epic boundary stays a real
boundary — WRITE 2 completes and `runBaseline` is cleared before the next recomputation begins.

Recorded alongside it: **(iii) branch-per-epic is explicitly rejected**, because `ptp-branch-prep`
stashes the working tree and switches to the base branch, which would strand the previous epic's
uncommitted work in a stash.

## 12. Assumptions made in autonomous mode

Each is a real choice made without asking. The **epic brainstorm §9** assumptions that bear on the
runner (4–7, 9, 13–16, 18–19) are carried unchanged and not restated; the thirteen numbered below are
**this slice's own** additions.

1. **`codex.mode` is resolved once by the runner, up front, as a fail-fast gate — not as a hand-off.**
   `ptp-full` declares only `big-change-id-or-request`, `fast`, and `parallel` as inputs and resolves
   `codex.mode` itself, and this slice may not modify it — so there is no pre-resolved mode to pass,
   and the runner must not be written as though there were. Each epic re-resolves the same value from
   the same layered config (idempotent: nothing in a run mutates ptp config). The gate is still worth
   having, and is the reason it is step 1: a `required` mode with no `codex` on PATH aborts before the
   branch guard and before WRITE 0, so an environment problem never marks a real backlog entry
   `blocked` — whereas the first epic's own `ptp-full` STOP would land after that entry was already
   taken.
2. **Any residual argument text after the `rounds:` strip refuses.** The command takes no selector
   and no other token; silently ignoring a stray `fast:on` would leave the user with a wrong mental
   model.
3. **`rounds:05` is valid and means 5.** The body rule is `^[0-9]+$` with value ≥ 1; leading zeros
   are accepted rather than made a special case.
4. **The pre-run announcement is an announcement, not a confirmation gate** (§9, with the
   `/ptp:full-apply` counter-precedent named).
5. **The file is re-read and re-validated at every recomputation**, not carried as an in-memory
   model; a mid-run validation defect halts the run and reports everything processed so far.
6. **The `runBaseline` snapshot's membership rule is `ptp-backlog`'s, not this slice's** — the runner
   writes the snapshot and takes no position on what the prefix set covers, because `0036_03` diffs
   against it and there must be exactly one definition (§8.1).
7. **A halt's terminal state is recorded by appending one line to `notes`**, never replacing it, and
   the runner writes `notes` nowhere else. A dedicated field is a v2 seam owned by `0036_01`.
8. **`rounds:` has no upper bound in v1.** The ready set, the announcement, and exhaustion are the
   mitigation; an arbitrary cap would be a number with no justification behind it.
9. **Starvation reachability is transitive, and structural starvation is a defence-in-depth state**
   that is provably unreachable on a validated file — cycles are caught by the validation STOP, and
   T3/T4 are complementary, so no precedence rule between them exists (§6).
10. **The `plugin-docs` obligation is discharged inside the `backlog-run` spec** rather than as a
    separate `plugin-docs` delta, so four concurrently-planned sibling slices do not contend for one
    spec file.
11. **`backlog-run` is its own capability**, separate from `backlog` — different blast radius,
    different reviewers' concerns, and a conflict-free spec surface while siblings edit `backlog`.
12. **The runner passes the resolved `parallel.mode` posture into each `ptp-full`** so per-epic
    behavior matches a hand-typed `/ptp:full`; it accepts no `parallel:` token of its own (§7).
13. **Q1 is confirmed with an amendment**: the epic's three-slice proposal shipped as four, the middle
    slice having been split. This slice is the brainstorm's slice 3, scope unchanged.
