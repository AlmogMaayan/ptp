# Brainstorm — `0042_01_drop-dependency-graph`

**Mode: AUTONOMOUS.** No clarifying questions were asked. Every judgment call that a dialogue would
have settled is recorded below under *Assumptions*, with the evidence that grounded it.

## The idea in one line

Delete the epic-dependency feature from ptp's backlog outright — the three `dependsOn` /
`dependencyEvidence` / `dependencyRejected` fields, the five-phase detection contract, the four graph
problem codes, and every rule downstream of them — **while the backlog is still a local JSON file**,
so the later GitHub-Projects migration has a strictly smaller contract to carry.

## Project context explored

| What | Where | State |
|---|---|---|
| The owning contract | `skills/ptp-backlog/SKILL.md` | 1168 lines. Owns the 13-field schema, the nine problem codes, the fatal/structural split, writer eligibility, the ready set, the whole five-phase detection contract, the eight-row transition table and its four guards, and the recovery/reconciliation machinery. |
| Published requirements | `openspec/specs/backlog/spec.md` | 1468 lines, 31 requirements. Ten of them are wholly or substantially dependency-shaped. |
| | `openspec/specs/backlog-run/spec.md` | 940 lines, 15 requirements. Four touch the graph. |
| | `openspec/specs/backlog-continue/spec.md` | 122 lines, 4 requirements. **No** `dependsOn` mention — clean. |
| Commands | `commands/backlog.md`, `backlog-add.md`, `backlog-edit.md`, `backlog-run.md` | Only `backlog-run.md` is free of dependency prose. |
| Consumer skills | `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md` | Both reference the graph (starvation classification; the "detection trigger unmet" note). |
| The data file | `openspec/backlog.json` | **Does not exist in this repo** (`/openspec/` is gitignored here). Published-plugin users may hold one. |
| Prior art | `openspec/superseded/0041_04_github-projects-read-path/design.md` §1.7, §5 | Superseded dual-backend attempt. Its analysis of *which* codes survive and *how* the ready set is redefined is directly reusable; everything about backends, registries, and capability flags is dead. |

## The core question

Once `dependsOn` is gone, **what is left standing, and what falls with it?** Almost every hard call in
this slice is a "does this rule have a non-dependency reason to exist?" question. There are five.

---

## Question 1 — Does `blocked` survive as a status?

**Answer: yes, unchanged, and this is not close.**

Read the transition table's eight rows and ask which of them the graph feeds:

| Row | From → To | Performer | Graph-fed? |
|---|---|---|---|
| 1 | `pending` → `in-progress` | `/ptp:backlog-run` | no |
| 2 | `in-progress` → `done` | `/ptp:backlog-run` | no |
| 3 | `in-progress` → `blocked` | `/ptp:backlog-run` | **no** — `/ptp:full` did not converge |
| 4 | `in-progress` → `blocked` \| `pending` | `/ptp:backlog-edit` (recovery) | no — `claim` → `blocked` |
| 5 | `blocked` → `pending` | `/ptp:backlog-edit` (guard 1) | no |
| 6 | any → `cancelled` | `/ptp:backlog-edit` (guard 2) | no |
| 7 | `cancelled` → `pending` | `/ptp:backlog-edit` (guard 3) | **yes, entirely** |
| 8 | `blocked` → `done` | `/ptp:backlog-continue` (guard 4) | no |

`blocked` is **produced** by row 3 (a non-converged `/ptp:full`) and by row 4's `claim`, is **consumed**
by rows 5, 6, and 8, and none of those five rows reads an edge. Its whole meaning is *"an attempt ran
and did not converge; a human must resolve it"*. That meaning is untouched.

The **only** place the graph and `blocked` met was the ready-set satisfaction table's row *"`blocked` —
does not satisfy an edge — a real failure a human must resolve"*. That row disappears because the table
disappears, not because `blocked` does. Under the new rule `blocked` is simply *not `pending`*, hence
not ready — the same outcome by a shorter route.

`/ptp:backlog-continue` exists **solely** to serve `blocked` entries. Deleting the status would delete
that command, which is emphatically out of scope.

**Verdict: `blocked` stays, with every rule about it intact. Only its ready-set row is deleted.**

---

## Question 2 — What is the reduced problem-code vocabulary, and what happens to the fatal/structural split?

Four codes go (`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`) because their **only** inputs
are the three deleted fields. `unknown-id` reads `dependsOn`, `dependencyRejected`, *and*
`dependencyEvidence` **keys** — all three deleted, so no residue.

**The surviving five:**

| Code | Class |
|---|---|
| `unparseable-file` | fatal |
| `unsupported-version` | fatal |
| `malformed-file` | fatal |
| `duplicate-id` | structural |
| `malformed-entry` | structural |

### Does the fatal/structural split still earn its keep?

Three approaches were weighed.

**(A) Keep fatal/structural, restate the structural class's meaning.** *Recommended.*
Structural currently means *"entries still render individually, but the dependency graph **or** the id
space is untrustworthy, so the ready set is withheld"*. Drop the graph half:

> **Structural** — the document parses and its entries still render individually, but the **id space**
> or an **individual entry's own data** is untrustworthy, so the **ready set is withheld**.

That is still a real, load-bearing distinction, because both surviving structural codes genuinely
withhold the ready set for a reason that survives: `duplicate-id` makes *which* entry is at the head of
the ascending-id order undefined, and a `malformed-entry` on an out-of-enum `status` makes an entry's
`pending`-ness — now the **whole** readiness predicate — unreadable. Withholding is not vestigial; it
is *more* load-bearing than before, because `status` now carries the entire ready set.

**(B) Collapse to a two-class fatal/non-fatal split with no structural class.** Rejected. It would
force each of the two remaining codes to carry its own bespoke "what still renders / is the ready set
shown / may a writer proceed" prose — three enumerations where one table stood. That is the
enumeration drift this repo forbids, traded for one deleted word.

**(C) Collapse everything to fatal.** Rejected outright. It would make an out-of-enum `status` on one
entry blank the whole view — and, worse, make it unrepairable, because `/ptp:backlog-edit` is the
repair tool and a fatal problem stops every writer. That is the exact lockout *Writer eligibility*
exists to prevent.

### The writer-eligibility rule after the cut

The rule keeps its shape — *"a writer refuses past any fatal problem, and past exactly two structural
ones: a `malformed-entry` on an entry's **`id`**, and `duplicate-id`"* — because both grounds are
id-space grounds and neither is graph-shaped.

What collapses is the **set on the other side of it**. The "five writer-eligible structural defects"
(`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, `malformed-entry` on a non-`id` field)
becomes **exactly one member**: a `malformed-entry` on a non-`id` field. That phrase — *"the five
writer-eligible structural defects"* — appears in `ptp-backlog`, in `backlog-add.md`,
`backlog-edit.md`, `ptp-backlog-continue/SKILL.md`, and in three published requirements. Every one of
them must be renamed, not merely renumbered, because "five" is wrong and "the writer-eligible
structural defect" (singular) is now the honest phrasing.

**Design call: keep the *named concept*, drop the count.** The concept still does work — it is what
lets `/ptp:backlog-edit` repair an out-of-enum `status`, and what the runner deliberately declines. A
one-member set with a name beats an unnamed special case, because three commands cite it.

---

## Question 3 — What does the ready set become?

> An entry is **ready** when its `status` is `pending`. The ready set is the `pending` entries in
> **ascending numeric `BK-NNNN` order**.

No satisfaction table, no predicate over targets' statuses, **no topological pass**. The superseded
`0041_04` design reached the identical formulation and warns against two wrong readings, both worth
inheriting verbatim:

- It is **not** "the filter was relaxed". The clause is *deleted*, not weakened.
- It is **not** "a dependency conjunct still evaluated and vacuously true over an empty `dependsOn`".
  The field is not materialized at all. There is no graph to read.

**Order.** Previously *"topological over `dependsOn`, tie-broken by ascending numeric id"*. The
topological pass goes; the tie-break was already the *only* thing distinguishing members of a ready
set (the runner's own antichain reading note in `backlog-run` says exactly this: every ready member has
all predecessors satisfied, so nothing in the topological rule constrained order *within* the set). So
the observable order is **unchanged** — ascending numeric id — and only the machinery above it is
deleted. That reading note in `backlog-run` becomes vacuous and goes with it.

**Ownership stays put.** The ready-set definition remains `ptp-backlog`'s; `ptp-backlog-run` keeps
citing it rather than restating it. Simplifying a rule is not a reason to move it.

### Consequence: the loop-terminal states collapse from six to four

`/ptp:backlog-run`'s six terminal states include two that are *defined over the graph*:

- **blocked-predecessor starvation** — "the ready set is empty, `pending` entries remain, and every one
  transitively reaches a `blocked`/`in-progress` entry through unmet `dependsOn` edges";
- **structural starvation** — its exact complement, kept as defence-in-depth.

Under the new rule, **ready set empty ⟺ no `pending` entries remain**. Both conditions become
*unsatisfiable*: their shared premise ("the ready set is empty **and** `pending` entries remain") is a
contradiction. So both are deleted, leaving **four**: `rounds exhausted`, `under-supply`, `halted`,
`file-defect halt`.

This is an entailment of deleting `dependsOn`, not a scope expansion. Deleting only
blocked-predecessor starvation and keeping structural starvation would leave a state defined as *the
complement of something that no longer exists*.

The same collapse hits the read-only view: `/ptp:backlog`'s *"The view withholds the ready set exactly
when a runner would refuse to act"* requirement names blocked-predecessor starvation as one of two
non-defect conditions. Only **empty backlog** survives there.

### Consequence: the remaining-ready count simplifies

The runner's terminal report derives a remaining-ready count. Today it needs **two** derivations,
because `done` satisfies dependents' edges and `blocked` does not — a rounds-exhausted exit must
recompute the ready set over the last validated read *plus its own WRITE 2*, lest `BK-0002` become
ready at the very moment the report says zero remain. With no edges, **processing an epic can never
promote another**, so both cases reduce to *"the last validated read's ready set, less the epic just
processed"*. One derivation, no recomputation. The stale-labelling obligation is unaffected.

---

## Question 4 — Which rules fall as *entailments* rather than as named scope?

The scope lists the deletions explicitly. Three further rules are wholly predicated on `dependsOn` and
must fall with it; they are recorded here so they are not mistaken for scope creep.

**(a) Guard 3 — the `cancelled` → `pending` inversion refusal.** Its entire premise is *"because
`cancelled` satisfies dependents' edges, dependents may already have run while this epic was
cancelled"*, and its predicate is literally *"any entry listing this id in `dependsOn`"*. Both bypasses
are dependency operations (bypass 1 removes an edge; bypass 2 records which dependents were built
first). With no edges there is no inversion to refuse. **Row 7 becomes unconditional**, joining rows 5
and 6 as an ordinary user transition. Guard 3 is deleted entirely, and the guard count goes 4 → 3.

**(b) The user edge-edit machinery in `/ptp:backlog-edit`.** Edge add/remove, the
`dependencyRejected` settle, the `dependencyEvidence` delete, the re-add clear, the
`depends-and-rejected` pre-write invariant check, and the introduces-only cycle check over the
post-edit graph — all operate on deleted fields. The mutation vocabulary reduces to **field edits**
(`title` / `description` / `notes`), **status transitions**, and **recovery dispositions**.

**(c) The re-detection trigger and its suppression rule.** With no detection there is no trigger,
no suppression, and no "did detection run?" report line. The command's fixed **eight**-step order
becomes **seven** (validate → resolve → classify → status legality + recovery gate → apply edits →
one write → report).

**What explicitly does *not* fall.** Guards 1, 2, and 4; the whole recovery/reconciliation machinery
(`runBaseline`, the change-prefix-set definition, reconciliation, the gate, the availability table,
dispositions, the every-settling-edit-clears-baseline rule, never-yields-`done`); `changeEpics` and
`attributionWarnings`; the canonical-write, tolerant-read, version-gate, IO-protocol, and
id-allocation contracts. None of them reads an edge.

Guards 1 and 2 need a **rationale edit, not a deletion**. Guard 1's stated hazard is *"a bare reset
would let a later attempt reach `done` while unreviewed code is still on the branch, **and `done`
unblocks dependents**"*; guard 2's is *"`cancelled` satisfies dependents' edges while `blocked` does
not, so cancelling a failed epic unblocks every dependent in one step"*. The dependents clause dies;
the **unreviewed-code-on-the-branch** hazard is the load-bearing half and survives intact — the
retained `changeEpics` ids are precisely the folders a human must go check. Guard 2's stale
`in-progress` source was always recovery-driven and is wholly unaffected.

---

## Question 5 — What happens to an existing `backlog.json` carrying the removed fields?

No `openspec/backlog.json` exists in this repository. But `/ptp:backlog-add` has shipped since v0.2.14,
so a published-plugin user may hold a file whose entries carry `dependsOn`, `dependencyEvidence`, and
`dependencyRejected` — quite possibly populated.

Three options:

**(A) Tolerate and ignore, via the existing unknown-key preservation rule.** *Recommended.* The three
fields simply stop being **recognized**. `ptp-backlog` already has a total, well-tested rule for a key
it does not recognize: it is **preserved** through a read-modify-write with its name and complete value
intact, emitted after the recognized keys in ascending lexicographic key order, and is **not** a
validation problem. A file carrying the old fields therefore keeps them byte-for-byte through any
write, raises nothing, and influences nothing. Zero new machinery, zero new code path, and the user's
data is not destroyed.

**(B) Report them as a `malformed-entry` (or a new deprecation code).** Rejected. It inverts the
unknown-key rule for three names and only three, adds a sixth code the slice is explicitly meant to
avoid, and — worst — makes an unmodified pre-existing file *report a defect it cannot cause*, which
under the runner's stricter posture would **STOP the run** on a file that is functionally fine.

**(C) Strip them on the next write.** Rejected. The unknown-key rule exists precisely because silently
dropping a key is unrecoverable, and this file is not assumed to be under version control. A migration
that deletes the user's data to tidy the schema is the wrong trade.

**One thing option A must be explicit about**, because silence would be a trap: the fields are ignored
**including for readiness**. A user upgrading mid-plan whose backlog carries a real edge chain will
find every `pending` entry ready at once, in id order. That is a **behavior change the release notes
must state**, not a bug to paper over. The README version-history entry carries it.

**Bump `version` to 2?** No. The version gate's contract is that a **greater** version refuses in both
directions on a **lesser** ptp — it exists to stop an old ptp mangling a new file. Bumping here would
brick every older ptp against a file it could still read perfectly well, to signal a **narrowing** that
the tolerant read and the unknown-key rule already handle gracefully. `version` stays `1`.

---

## Assumptions

Recorded because autonomous mode asked no questions. Each is the reading the evidence best supports.

1. **`blocked` survives in full.** Grounded in the transition table: rows 3, 4, 5, 6, and 8 are all
   graph-free, and `/ptp:backlog-continue` exists only to serve `blocked` entries.
2. **Structural starvation is deleted alongside blocked-predecessor starvation.** It is defined as that
   state's exact complement over the same premise; keeping it would leave a state defined against
   something deleted. Six terminal states → four.
3. **Guard 3 is deleted and `cancelled` → `pending` becomes unconditional.** Wholly predicated on
   `dependsOn`; not separately named in scope because "remove the `dependsOn` field" entails it.
4. **Guards 1, 2, and 4 survive with edited rationales.** Their unreviewed-code hazard is independent
   of dependents.
5. **Legacy `dependsOn` / `dependencyEvidence` / `dependencyRejected` data is tolerated and ignored**
   via the existing unknown-key preservation rule — never reported, never stripped, never migrated.
   The consequent readiness change is stated in the README rather than mitigated.
6. **`version` stays `1`.** The gate's semantics are wrong for signalling a narrowing.
7. **The ready-set definition stays in `ptp-backlog`.** Simplification is not a reason to relocate an
   owner; `ptp-backlog-run` keeps citing.
8. **The observable ready-set order is unchanged** (ascending numeric id). Only the topological pass
   above it is deleted, and it never constrained order *within* a ready set.
9. **The named concept "writer-eligible structural defect" is kept, singular, count dropped.** Three
   commands cite it; an unnamed special case would be worse.
10. **Nothing GitHub is touched.** No config key, no MCP, no board, no change to where or how the
    backlog is stored. The store is still `openspec/backlog.json`.
11. **`backlog-continue` needs no spec delta.** Its published requirements contain no `dependsOn`
    mention; only its skill file carries two incidental references, which are implementation edits
    under this slice's `backlog` delta, not requirement changes.
12. **No new capability, no new command, no new config key, no new problem code.** Deletion only.

## Success criteria

1. `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected"` over `skills/`, `commands/`,
   `README.md`, and `openspec/specs/` returns **zero** hits outside the archive, the superseded
   folder, and this change's own deltas.
2. Likewise for `unknown-id`, `self-edge`, `depends-and-rejected`, and the graph sense of `cycle`.
3. `ptp-backlog` lists exactly **five** problem codes, **ten** entry fields, **eight** transition-table
   rows, and **three** guards.
4. The ready set reads `status` alone and is ordered by ascending numeric id, with no topological pass.
5. `/ptp:backlog-run` enumerates exactly **four** loop-terminal states.
6. `/ptp:backlog-add` runs no detection; `/ptp:backlog-edit` runs seven steps and offers three
   mutation classes.
7. `blocked` is still produced by row 3 and row 4's `claim`, and still consumed by rows 5, 6, and 8.
8. `npx -y openspec validate 0042_01_drop-dependency-graph --strict` passes.

## Out of scope

Anything GitHub — `backlog.system`, MCP dispatch, board reads or writes, store abstraction, backend
registries, capability flags. Slices `0042_02` … `0042_04` own all of it. This slice ends with the
backlog still a local JSON file, only simpler.
