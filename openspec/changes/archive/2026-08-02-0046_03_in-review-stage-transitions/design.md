# Design — `0046_03_in-review-stage-transitions`

Authoritative for this slice. Where `tasks.md` and this file disagree, **this file wins**; where this
file and the spec deltas under `specs/` disagree, **the deltas win**.

---

## §0. The inherited contract this slice is written against

This slice lands **after** `0046_01_status-enum-and-default-columns` and
`0046_02_ready-split-consumer-alignment`. Those were planned concurrently with it, so this file states
the end state it assumes rather than citing their artifacts. **If the assumption below does not hold
when this slice is applied, STOP and report — do not adapt the slice to a different inherited state.**

**From `0046_01`:**

- `status` is one of **seven** values: `backlog`, `ready`, `in-progress`, `in-review`, `done`,
  `blocked`, `cancelled`.
- The default board-option table maps `backlog`→`Backlog`, `ready`→`Ready`, `in-progress`→`In Progress`,
  `in-review`→`In Review`, `done`→`Done`, `blocked`→`Blocked`, `cancelled`→`Cancelled`/`Canceled`.
- **Ready set** = entries whose `status` is `ready`. `in-review` is **not** ready and this slice does
  not widen readiness.
- The transition table has `backlog` ↔ `ready` (user, `/ptp:backlog-edit`) and `ready` → `in-progress`
  (runner), and carries **`in-review` with no performer on any row** — the documented gap this slice
  fills. It still carries a single **`in-progress` → `done`** row.

**From `0046_02`:** `ptp-backlog-write`, `ptp-backlog-run`, `ptp-backlog-continue`,
`commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog.md`, and
`commands/backlog-run.md` are aligned with the `backlog`/`ready` split. `in-review` is untouched there.

**Row citation discipline.** `0046_01` renumbers the transition table, and this slice replaces one row
with two — so the table's own `#` column necessarily shifts every row after the replacement. That shift
is **arithmetic, not an edit**: the `#` column stays sequential, and no row is deliberately reordered.

The consequence is that **a row number in prose is unreliable after this change**, so:

- Every reference this slice makes to a row is **by its from→to pair**, never by number.
- Every **inherited** prose citation of a row **by number** — `commands/backlog-continue.md`'s
  *"(row 8, guard 3)"* and its bare-flow *"row 8"*, `skills/ptp-backlog-continue/SKILL.md`'s
  front-matter, write-shape recap and delegation table, `commands/backlog-edit.md`'s guard-3 line, and
  `skills/ptp-backlog/SKILL.md`'s own *"row 8"* / *"row 2"* / *"row 3"* references — is **replaced by
  the from→to pair**, the number **dropped**. Keeping a number that the insertion has moved would ship
  a false citation; that is why the pair, not the number, is the citation form.
- **No row is renumbered by hand, and no row is reordered.** Only the `#` values the sequential column
  itself produces change, and only as a consequence of the insertion.

---

## §1. The two rows, exactly as they go into the table

Replace the single `in-progress` → `done` row with **two** rows, in this order and in the table's own
column shape (`| # | From → To | Trigger | Performer |`, the `#` taking whatever numbers the
post-`0046_01` sequence gives them):

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `in-review` | `/ptp:full` converged — **every** slice in `ptp-full-apply`'s `processed` bucket — written at WRITE 2 **before** any archive or deploy, of which the runner performs **neither** | `/ptp:backlog-run` |
| `in-review` → `done` | **every** prefix recorded in `changeEpics` settled by this same `/ptp:backlog-continue` invocation's own review-full → archive sequence (**guard 3**) | `/ptp:backlog-continue` |

**The justification sentence to carry with them**, stated once in `skills/ptp-backlog/SKILL.md`:

> `in-review` is the honest resting state of a **converged but not yet archived** epic.
> `/ptp:backlog-run` performs no archive and no deploy, so the epic's change folders are still under
> `openspec/changes/` and its code is still uncommitted on the run's feature branch when the runner
> finishes with it. Splitting the old `in-progress` → `done` row in two is what preserves the
> invariant that **`/ptp:backlog-run` never writes `done` for work it did not archive** — after this
> change it writes `done` **nowhere at all** — and it collapses `done` back to a single meaning:
> **archived**.

---

## §2. Guard 3, widened over two source statuses

Guard 3 keeps its title's leading row and gains the second. Its **predicate** becomes:

> - the entry's `status` is **`blocked`** or **`in-review`**, and its `changeEpics` is **non-empty** —
>   the same predicate that made it `/ptp:backlog-continue`'s target; **and**
> - the write happens **in the same `/ptp:backlog-continue` invocation** whose bare flow has just
>   settled **every** prefix in `changeEpics` — each one run through `/ptp:review-full` to convergence
>   (`BOTH PHASES DONE`, or `ptp-codex-mode`'s mode-skip terminal state) and then `/ptp:archive`
>   successfully, or found already absent from `openspec/changes/`.

The **write-shape heading sentence** — *"**Write shape**, mirroring row 2's (the runner's own
convergence write)"* — is amended to say the shape is mirrored, **not the value**: the runner's own
convergence write now commits `in-review`, so the sentence reads that guard 3 mirrors the *shape* of the
runner's convergence write (`in-progress` → `in-review`) while committing `done`. Its row number is
**replaced by that pair**, per §0.

**One write shape serves both sources**, unchanged from the existing four numbered steps: set
`status: done`; clear `runBaseline` (already `null` on an entry reached through either
`in-progress` → `blocked` or `in-progress` → `in-review`, so a no-op in the common case); retain
`changeEpics` exactly as-is; send no `updatedAt`. One write group, the clear a payload row and `done`
the commit. **No second write shape enters the contract.**

**The two sources differ only in what the entry's history proves, and the guard says so:**

- From **`blocked`**, the epic's `/ptp:full` did **not** converge, and the guard's proof supplies the
  convergence the run never had.
- From **`in-review`**, the epic's `/ptp:full` **did** converge, and the guard's proof supplies the
  **archive** the runner is forbidden to perform.

In both cases the proof is **this invocation's own** successful review-full report plus a completed
`/ptp:archive` — never an assertion about the past.

**The *never available as a standalone disposition* clause extends verbatim**, with `in-review` named
beside `blocked`: `/ptp:backlog-edit` has no review-full/archive machinery of its own, can therefore
never satisfy the guard from **either** source, and refuses `in-review` → `done` exactly as it refuses
`blocked` → `done`.

**If any prefix fails to settle, no transition occurs** and the entry stays in its **existing** status
(`blocked` or `in-review`) with `changeEpics` unchanged — the existing sentence, re-worded from
"stays `blocked`" to "stays in its existing status".

---

## §3. `in-review`'s outgoing edges — exactly two, and the decision on `blocked`

`in-review` has **exactly two** outgoing edges:

1. **`in-review` → `done`** — §1's row, under guard 3.
2. **`in-review` → `cancelled`** — the existing unconditional **any → `cancelled`** row, and it is
   **ungated**. That row's gated sources are named exhaustively as `blocked` and a **stale**
   `in-progress`; an `in-review` entry is neither, and its `runBaseline` is null, so there is nothing to
   reconcile and no acknowledgement to collect. `changeEpics` survives the cancellation, as it does from
   every source.

**`in-review` → `blocked` is absent from the table and refused.** The reason, stated in the contract:

> `blocked` means one specific thing — **a `/ptp:full` did not converge and the run halted**. It is
> written by `/ptp:backlog-run` at WRITE 2 and by `/ptp:backlog-edit`'s recovery dispositions on a
> **stale** `in-progress` entry, and it is the input the recovery machinery keys on. An `in-review`
> entry has a **converged** `/ptp:full` and a **null** `runBaseline`: there is no run to reconcile and
> no halt to record. Admitting this edge would give `blocked` a second meaning, which is precisely the
> defect splitting `done` exists to remove.

**Every other outgoing edge is absent and refused too** — `in-review` → `ready`, `in-review` →
`backlog`, `in-review` → `in-progress`. **The refusal names the two real remedies**, so it is never a
lockout:

- **A problem was found in the converged work** → `/ptp:backlog-continue "<what is wrong>"`, the
  **issue-text flow**. It runs one scoped fix pass and writes **no** status; the entry stays
  `in-review`, and the bare flow's `/ptp:review-full` re-reviews the fix before any archive.
- **The epic should be re-run from scratch** → `in-review` → `cancelled` (edge 2 above), then the
  existing unconditional `cancelled` → `ready` revival. Two explicit user acts, both rows that already
  exist, with the cancellation itself serving as the acknowledgement.

**§3.1 Two sentences elsewhere in `ptp-backlog` that this change falsifies.** Both are **wording**
repairs to sentences that name `done` as something the *runner* produces; neither is a rule change, and
both are required for the file to stay internally true.

- §*Recovery and reconciliation*'s opening invariant says the runner *"clears it on `done` and on
  `blocked` alike"*. That becomes **`in-review` and `blocked`**. The invariant itself — a lingering
  `runBaseline` means an un-reconciled crashed run once no run is live — is untouched, as is the
  *every settling edit clears `runBaseline`* enumeration.
- §*Recovery never yields `done`* opens with *"`done` means *every slice landed in `processed`*, and
  `processed` means applied **and** code-review converged."* After this change that sentence defines
  **`in-review`**, not `done`. It is re-worded to say so and to add that `done` requires, on top of
  that convergence, the **archive** only `/ptp:backlog-continue` performs. **The rule is not weakened —
  it is strengthened**: recovery could already not prove convergence, and it can prove an archive no
  better, so a recovered entry now has a path to neither `done` **nor** `in-review`. The section's
  closing *"a stale `in-progress` entry still has no path to `done` at all"* gains `in-review` beside
  it, matching the repair rule's excluded destinations, and its *"Row 8 does not weaken this rule"*
  paragraph names **both** guard-3 rows (`blocked` → `done`, `in-review` → `done`), its row number
  **replaced by those pairs** per §0.

---

## §4. `/ptp:backlog-run` — every edit, precisely

**4.1 §*WRITE 2 — persist the terminal status*.** The converged bullet becomes:

> - **converged** → `status: in-review`, **clear `runBaseline`**, write.

The non-converged bullet is **unchanged** (`blocked`, `notes` append, clear, write, HALT). Everything
else in the section — the payload-before-commit ordering, the only-point-it-clears-`runBaseline`
sentence, the conditional wording of the lingering-baseline invariant, the `notes` append-never-replace
rule — is **untouched**.

**4.1b §*Dispatch*, the write-point stage-mapping table.** The same section's table
(`| Write point | Payload stage | Commit stage |`) carries the runner's commit values literally, and
its **WRITE 2** row's *Commit stage* cell reads `status: done | blocked`. That cell becomes
**`status: in-review` | `blocked`**. It is the **only** other place in this file where the runner's own
converged commit value is written out, and leaving it would falsify §4.3's *writes `done` nowhere*
check and fail this change's grep-checkable success criterion. WRITE 0's and WRITE 1's rows, and the
Payload-stage column, are **untouched**.

**4.1c The remaining-ready-count justification.** §*Required report fields*' derivation paragraph
argues that a multi-round run's earlier epics are *"already `done` in the last validated read and
therefore already absent from its ready set"*. The **derivation is unchanged** — the value simply
becomes `in-review`, which is equally not in the ready set — but the sentence's named value must be
updated to `in-review` so no surviving sentence claims this runner produced a `done` entry. This is the
one **non-write** `done` mention in the file that this change falsifies; every other `done` mention
(the never-yields-`done` check, the recovery citations) is about a value this runner does **not** write
and stays as-is.

**4.2 §*The runner's transition scope*.** The three-row list becomes:

> - `ready` → `in-progress` (WRITE 0),
> - `in-progress` → `in-review` (WRITE 2, converged),
> - `in-progress` → `blocked` (WRITE 2, not converged).

and gains one sentence: **the runner writes `done` nowhere at all** — that value is reachable only
through guard 3, whose performer is `/ptp:backlog-continue`.

*(The first bullet's `ready` is `0046_02`'s; reproduce whatever it says at apply time and change only
the second bullet.)*

**4.3 §*The never-yields-`done` check*.** Strengthened, and it stays a **check**, not a new rule:

> A **check**, not a restatement: this runner writes `done` **nowhere**, so no write of its — partial
> or complete — can reach it. The narrower pre-`0046_03` form of this check (a partial write can never
> reach `done` because `status` is the single last dispatch of its group) is **subsumed**, and the
> mechanism it named still governs `in-review`: `in-review` is WRITE 2's **commit**, so it is either
> fully committed or never written. This cites `ptp-backlog`'s *recovery never yields `done`* and
> **adds no rule to it**.

**4.4 §*The terminal report*, the four-bucket table.** Only the `processed` row's **Entry status** cell
changes, from `done` to `in-review`. The `halted`, `take-failed`, and `never-started` rows are
untouched. Add, immediately under the table:

> **`processed` means the runner finished with the epic, not that the epic is finished.** Its entry is
> `in-review`: converged, **unarchived**, and **uncommitted**. `/ptp:backlog-continue` is what settles
> it to `done`.

**4.5 The out-of-bucket sentence.** *"Entries already `done`, `cancelled`, or `blocked` before the
invocation began are outside the four buckets"* gains **`in-review`**: an entry already `in-review` when
the invocation began was neither processed nor reachable by it.

**4.6 §*Required report fields*.** Field 7's restatement becomes:

> 7. a restatement that **nothing was committed and nothing was archived** — and therefore that every
>    epic in `processed` is `in-review` rather than `done`, awaiting `/ptp:backlog-continue`.

Field 8's pointers gain one entry: **`/ptp:backlog-continue` to settle an `in-review` epic**, alongside
the existing `/ptp:backlog`, `/ptp:backlog-edit <id>`, and re-run pointers. **No new field is added**,
and fields 1–6 and 9 are untouched.

**4.7 `commands/backlog-run.md`.** Two edits, both citations rather than restatements:

- The *What this command does* paragraph names the write-back and the halt but **names no converged
  outcome at all today**, so this is an **addition**, not an amendment: the sentence *"writing the
  outcome back through `ptp-backlog-write`'s ordered write sequence"* gains **"— a converged epic
  landing on `in-review`, never `done`"**. Nothing else in that paragraph changes.
- The hard rule *"Never commit, push, merge, archive, or deploy — the work piles up on one branch,
  uncommitted and unarchived, and the pre-run announcement says so"* gains its consequence, appended
  after that existing trailing clause: **"— which is why a converged epic lands on `in-review`, never
  `done`; `/ptp:backlog-continue` is what reaches `done`."**

The front-matter `description` also says the runner *never archives*; it needs **no** change, and the
transition table is **not** restated in this file.

---

## §5. `/ptp:backlog-continue` — every edit, precisely

**5.0 The skill's own front-matter `description`.** It states the contract in miniature and therefore
carries three claims this slice falsifies: the epic is *"left `blocked`"*, the candidate predicate is
*"`status === "blocked"` with a non-empty `changeEpics`"*, and the bare flow ends in *"the single
`blocked → done` write"*. All three widen to name `blocked` **and** `in-review`, in the same words the
body uses. The `row 8 and guard 3` delegation clause becomes `blocked` → `done` / `in-review` → `done`
and guard 3 — the number **replaced by the pairs**, per §0.
Nothing else in the front matter changes.

**5.0b The `blocked`-wording generalization is FILE-WIDE, not section-scoped.** §§5.4–5.7 name the
sections whose *content* changes; the wording rule below governs **every** sentence in the file. Wherever
a sentence asserts the outcome of this command's own flows — *"the entry stays `blocked`"*, *"remains
`blocked`"*, *"stays exactly `blocked`"*, *"normally `blocked`"* — it becomes *"stays in its existing
status (`blocked` or `in-review`)"* in the same voice, hedged exactly as it already is. The known
occurrences beyond §§5.5–5.7 are §*Driving `/ptp:archive`*'s withheld-or-declined bullet, and the
issue-text flow's every-prefix-already-archived refusal and its failed-fix-pass sentence. Sentences that
mention `blocked` for a **different** reason — the halt that produced a `blocked` entry, guard 1, the
recovery machinery, a `blocked` candidate in target selection — are **not** touched, and no sentence
about a *pre-existing* `blocked` entry is rewritten into a claim about `in-review`.

**5.1 §*Target selection*, the candidate set.** Replace the single-line filter with:

```
candidates = epics.filter(e => (e.status === "blocked" || e.status === "in-review")
                            && e.changeEpics.length > 0)
blocked    = candidates.filter(e => e.status === "blocked")
```

and resolve in **two steps**:

> **`blocked` takes precedence.** If `blocked` is non-empty, selection proceeds over **`blocked` alone**
> under the existing table — exactly one proceeds; **zero** cannot occur on this branch; **more than
> one** refuses, naming every `blocked` candidate's `id`, `title`, and `changeEpics`. The report
> **additionally names every `in-review` candidate it did not select**, so they are never silently
> ignored. Selection is therefore **byte-identical to its pre-`0046_03` behavior whenever a `blocked`
> candidate exists**, and the `in-review` path is purely additive.
>
> **Otherwise, among the `in-review` candidates, take the head of `ptp-backlog`'s canonical order.** No
> refusal for multiplicity. The report names the entry chosen, the count remaining, and
> `/ptp:backlog-continue` as the way to take the next one.
>
> **Zero candidates of either status** refuses, as today, with the message widened: *"no epic is
> waiting to be settled: no `blocked` entry carries a recorded change, and no `in-review` entry carries
> one either."* **Both limbs are worded over the recorded change**, not over the status alone — an
> `in-review` entry with an empty `changeEpics` is not a candidate, so a message saying *no entry is
> `in-review`* would be false in exactly the case §7.2's Recommendation qualifier exists for.

**Why `blocked` first:** a `blocked` entry is the one that **halted the run**, so settling it is what
unblocks further progress — and the command's own purpose is to continue that halt. An `in-review`
entry blocks nothing.

**5.2 The *no tie-break exists* paragraph is SCOPED to `blocked`, never deleted.** Its argument is
preserved verbatim for `blocked` and gains this companion paragraph, which is the load-bearing part of
this slice's reasoning and must be stated in full:

> **That argument is about `blocked`, and it does not reach `in-review`.** Among `blocked` candidates
> the open question is **which halt the user means** — a question of *intent* that no stored field can
> answer, the store persisting no attempt id, no attempt boundary, and no per-attempt grouping of
> `changeEpics`. Among `in-review` candidates there is **no question of intent**: every one of them
> needs the identical treatment — review-full, archive, settle — and the only open question is *which
> one first*. That is a **schedule**, and `ptp-backlog` already owns a total order for it: the
> **canonical order** — `createdAt` ascending, an entry whose `createdAt` is unusable ordering after
> every entry with a usable one, and the node id as the final tie-break in every case — the same order
> the ready set and the entries table use. Taking its head is therefore **not** an invented heuristic;
> it is the order this contract already publishes. **The order is cited, never redefined**: this
> paragraph names it, and `ptp-backlog`'s own *Order* section remains the sole definition of its
> components — the unusable-stamp clause and the exact node-id comparison included. Nothing new is
> defined here.

**5.3 The exclusions before the predicate are unchanged.** An entry carrying a `malformed-entry` on its
own `status` or `changeEpics` is still never a candidate, from either source status.

**5.4 §*The bare flow*, steps 1–5 unchanged**, plus one note at step 2:

> **On an `in-review` target step 2 is expected to be a no-op.** Convergence required **every** slice in
> `ptp-full-apply`'s `processed` bucket, so every box should already be `- [x]`. A residual `- [ ]` is a
> **contradiction with the convergence that produced `in-review`**: the bare invocation is still the
> sign-off and the box is still flipped, and the report **names it prominently** — the entry, the change
> folder, and the task line — rather than passing over it. It is **not** a refusal: refusing would
> strand the entry with no writer able to move it, and the sign-off is genuine either way.

**5.5 §*The transition, and only then*.** Every occurrence of "stays `blocked`" / "remains `blocked`"
becomes **"stays in its existing status (`blocked` or `in-review`)"**, and the opening sentence's
`blocked → done` becomes **"the `blocked` → `done` or `in-review` → `done` write, per the target's own
status"**. The pre-write re-read re-confirms the target is still **in the status it was selected in**
with the same `changeEpics`. The stage-mapping table is **unchanged** (payload: the `runBaseline`
clear, normally `skipped-identical`; commit: `status: done`). The section's **write-shape recap** keeps
its deference to `ptp-backlog` and changes one parenthetical only: *"already `null` on an entry reached
through row 3"* becomes *reached through either `in-progress` → `blocked` or `in-progress` → `in-review`*
— the same amendment §2 makes to guard 3's step 2, so the recap and its owner stay in step.
§*When the resume write does not
complete* and §*Retry shape* likewise generalize from "blocked" to "its existing status" — the
candidate predicate still holds after a partial failure from **either** source, which is what makes the
retry work with no new machinery.

**5.6 §*The issue-text flow*** is **status-agnostic and stays so** — it writes no backlog entry at all.
Two wording edits only: step 5's *"The entry stays exactly `blocked`"* becomes *"stays exactly as it
was, `blocked` or `in-review`"*, and its closing reminder names the bare `/ptp:backlog-continue` as the
next step from **either** status.

**5.7 §*Report contract*** — shape 1 names the target's **source status** (`blocked` or `in-review`) so
a reader can tell which proof the guard supplied, and, when `in-review` candidates remain unselected,
names them with the re-invoke pointer.

**The section's two *multiple candidates* claims are SCOPED to `blocked`, not left standing.** The
opening sentence lists the shapes in which no candidate is resolved, including *"**multiple candidates**
(none is selected — the report names them **all** instead)"*, and shape 4 enumerates *"No candidate /
multiple candidates / …"* among the refusals. Both are true only of **multiple `blocked` candidates**
after §5.1: several `in-review` candidates resolve to the canonical-order head and produce a **shape-1
or shape-2** report, not a refusal. Both sentences therefore say **multiple `blocked` candidates**.
Leaving them would put a refusal the command no longer performs into its own report contract — the same
class of defect as the stale `blocked` wording §5.0b removes.

**5.8 `commands/backlog-continue.md`.** Six edits, all citations. Precondition 3's own sentence
*"**Zero** candidates and **more than one** candidate each **refuse here**"* takes the same scoping as
the hard rule below — more than one **`blocked`** candidate:

- Front-matter `description`: the epic being settled is *"left `blocked` or `in-review`"*, and the bare
  flow *"lands the entry on `done`"* is unchanged. The issue-text half's *"leave the epic blocked for
  another manual check"* generalizes the same way — the fix pass writes no status, so the epic keeps
  whatever status it had.
- The opening paragraph and the *Contrast with its siblings* block: this command is the **only** one
  that can reach `done`, from **either** `blocked` or `in-review`, and only by performing the review and
  archive that prove it in the same invocation.
- Precondition 3: the candidate predicate widens, with the precedence rule named and delegated to the
  skill.
- *What this command does*, the bare-invocation bullet: *"perform the single `blocked → done` write per
  `ptp-backlog`'s row 8 under guard 3. Any stall leaves the entry `blocked`"* becomes the
  `blocked` → `done` **or** `in-review` → `done` write per the target's own source status, and *"any
  stall leaves the entry in its existing status"*. The **row-8 citation is replaced by its from→to
  pairs**, per §0's row-citation discipline — this file renumbers nothing by hand.
- Hard rules — **four**, not two: *"Never act on an entry that is not `blocked` with a non-empty
  `changeEpics`"* becomes *"…that is not `blocked` or `in-review` with a non-empty `changeEpics`"*;
  *"Never reach `done` any other way"* gains `in-review` beside `blocked`; *"Never wave through a
  re-verification failure — … the entry stays `blocked`"* becomes *"…the entry stays in its existing
  status"*, matching §5.5's generalization in the owning skill; and *"Never guess the target — zero or
  multiple candidates is a refusal that names them"* is **scoped to `blocked`**: zero candidates of
  either status, or **more than one `blocked`** candidate, is the refusal; several `in-review`
  candidates are **not** a refusal but the canonical-order head, which is not a guess because the order
  is `ptp-backlog`'s published one (§5.2). Leaving this rule unscoped would leave the command's own
  hard rules forbidding the selection §5.1 requires.

---

## §6. Spec deltas — ADDED only, and why

`0046_01` and `0046_02` were planned **concurrently** with this slice and will archive **before** it.
An OpenSpec `## MODIFIED Requirements` block replaces a requirement's whole body at archive time, so a
`MODIFIED` block of ours targeting a requirement a sibling also modified would **silently drop the
sibling's edit** — this change archives last, so ours would win.

Therefore **every delta in this change is `## ADDED Requirements`.** Each added requirement is
self-contained, states explicitly which inherited clause it supersedes, and is scoped to `in-review`
so it cannot be mistaken for a re-declaration of anything `0046_01`/`0046_02` own.

**The residue is handled at apply time, not hidden.** The inherited requirement *"The backlog status
transition table is enforced on every edit"* (in `openspec/specs/backlog/spec.md`) will, post-`0046_01`,
still enumerate `in-progress` → `done` among the runner-only rows `/ptp:backlog-edit` refuses.
`tasks.md` task 9 obliges the apply agent to read that requirement's **then-current** text and, if the
`in-progress` → `done` row survives in it, append a `## MODIFIED Requirements` block reproducing that
then-current text with **only** the `in-review` substitutions applied — a merge performed against real
text rather than a guess made now. That is the one place a `MODIFIED` block is permitted in this change,
and it is permitted precisely because it is written against the post-sibling text.

**The eight added requirements:**

| Capability | Requirement |
|---|---|
| `backlog` | The transition table brackets convergence with an `in-review` stage |
| `backlog` | `in-review` has exactly two outgoing transitions and no `blocked` edge |
| `backlog` | `/ptp:backlog-edit` refuses every `in-review` row and never repairs to `in-review` |
| `backlog` | `/ptp:backlog` renders `in-review` as a healthy stage and recommends the settling command |
| `backlog-run` | A converged epic lands on `in-review` and the runner writes `done` nowhere |
| `backlog-run` | The terminal report names `in-review` as the resting state of every processed epic |
| `backlog-continue` | The candidate set spans `blocked` and `in-review` with `blocked` taking precedence |
| `backlog-continue` | The resume write reaches `done` from `in-review` under the same same-invocation proof |

---

## §7. `commands/backlog-edit.md` and `commands/backlog.md`

**7.1 `commands/backlog-edit.md`.** Its *Delegated methodology* block already names guard 3 as
`/ptp:backlog-continue`'s and states that this command refuses that transition. Two edits:

- Where it names guard 3's transition (`blocked` → `done`), add **`in-review` → `done`** beside it,
  same wording, same performer.
- Its hard rule **"Never set `done`"** is unchanged in force and gains its new companion: **"and never
  set `in-review`"** — a runner-owned outcome, exactly as `in-progress` is. This reaches the
  unset-or-out-of-enum **repair** rule too: the repair's permitted destinations exclude `in-review`
  alongside `in-progress` and `done`, so a corrupt `status` is never a back door into a runner-owned
  stage.

**No transition table, availability table, or disposition outcome is copied into this file** — the
existing "no copy" rule is absolute and this slice does not weaken it.

**7.2 `commands/backlog.md`.** Two edits:

- **Row 4 (Attention) gains nothing.** State the decision explicitly in the file so it reads as chosen
  rather than forgotten: *"`in-review` is a **healthy** resting state, not a defect and not
  un-reconciled residue, so it raises **no** Attention flag. It renders in the entries table's status
  column like any other status, through the resolved option table."*
- **Row 6 (Recommendation)** gains: recommend **`/ptp:backlog-continue`** when any entry is `blocked`
  with a non-empty `changeEpics` **or** any entry is `in-review` with a non-empty `changeEpics` —
  naming the `blocked` case **first**, mirroring `/ptp:backlog-continue`'s own precedence. **The
  `changeEpics` qualifier is on both limbs deliberately.** Nothing guarantees an `in-review` entry has
  one — a hand edit, or a WRITE 1 that failed before WRITE 2 succeeded on a later attempt, can leave it
  empty — and recommending the settling command for an entry its own candidate predicate excludes would
  send the user into a refusal.

The ready-set sentence *"an empty ready set means no `ready` entry remains"* (post-`0046_01`/`02`) is
**untouched**: `in-review` was never in the ready set and nothing here changes that.

---

## §8. What is deliberately NOT touched

- The enum, the default option names, the column order, the resolved-option-table machinery, and the
  missing-status-option advisory — `0046_01`/`0046_02`'s.
- The `backlog`/`ready` split and the ready-set predicate — `0046_01`/`0046_02`'s.
- `README.md`, the board-setup table, and any migration note — `0046_04`'s.
- `in-progress` → `blocked`, guard 1, guard 2, the stale-`in-progress` definition, the change-prefix
  set, reconciliation, the gate, the availability table, the disposition outcomes, *every settling edit
  clears `runBaseline`*, and *recovery never yields `done`* — all unchanged, and all still cited rather
  than restated by their consumers.
- `skills/ptp-backlog-write/SKILL.md` — the write sequence, the status-commit invariant, the pre-write
  check, and the journal are all status-value-agnostic. **Nothing in this slice edits that file.**
- Telemetry, in every surface.
