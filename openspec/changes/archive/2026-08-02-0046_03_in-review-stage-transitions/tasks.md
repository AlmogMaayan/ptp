# Tasks — `0046_03_in-review-stage-transitions`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so
the test cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the
end.

**Global constraints, binding on every task:**

- **Apply `0046_01_status-enum-and-default-columns` and `0046_02_ready-split-consumer-alignment`
  first.** This slice is written against their end state (`design.md` §0). If either has not been
  applied, **STOP and report** — do not adapt this slice to the pre-`0046_01` text, and do not
  re-implement any part of either sibling.
- The authoritative decisions are `design.md` §§0–8. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **Cite rows by their from → to pair, never by number.** `0046_01` renumbers the transition table.
  Where an inherited sentence cites a row **number**, **replace the number with the pair** — the
  insertion moves the rows after it, so a kept number would be a false citation (`design.md` §0). The
  table's own `#` column stays sequential; **renumber and reorder no row by hand**.
- **Never restate a contract in a consumer.** The transition table, its guards, and the
  recovery machinery live in `skills/ptp-backlog/SKILL.md` **only**. `skills/ptp-backlog-run/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`, and every `commands/*.md` file **cite** them.
- **Do not touch** the `status` enum, the default option names, the column order, the resolved
  option-table machinery, the `backlog`/`ready` split, the ready-set predicate, `in-progress` →
  `blocked`, guard 1, guard 2, the stale-`in-progress` definition, the change-prefix set,
  reconciliation, the gate, the availability table, the disposition outcomes, `runBaseline`'s
  lifecycle, `skills/ptp-backlog-write/SKILL.md`, `README.md`, or any telemetry surface.
- **Do not commit.** No task ends in `git commit`.

---

## 1. `skills/ptp-backlog/SKILL.md` — the two transition rows

- [x] In §*Status transitions and their guards*, **delete** the `in-progress` → `done` row and insert
      in its place the **two** rows from `design.md` §1, in that order, keeping the table's existing
      `| # | From → To | Trigger | Performer |` column shape and letting the `#` column stay
      sequential across the insertion (which shifts the rows after them by one — expected, per
      `design.md` §0). Triggers and performers verbatim from `design.md` §1.
- [x] Immediately under the table, add the justification paragraph from `design.md` §1 verbatim (the
      `in-review` is the honest resting state / never writes `done` for work it did not archive /
      `done` collapses to **archived** paragraph).
- [x] In the same section's intro sentence that counts which command performs which rows, update the
      runner's row count and list so it reads `ready` → `in-progress`, `in-progress` → `in-review`,
      `in-progress` → `blocked`, and add that `/ptp:backlog-run` writes `done` **nowhere**. In the same
      sentence, `/ptp:backlog-continue`'s *"single **resume** row"* becomes **two** resume rows
      (`blocked` → `done` and `in-review` → `done`), replacing its row number with those pairs.
- [x] In the **Refusals** list, replace `in-progress` → `done` in the runner-only enumeration with
      `in-progress` → `in-review`, and add `in-review` → `done` to the guarded-row limb beside
      `blocked` → `done`, naming `/ptp:backlog-continue` as performer.
- [x] **Verify:** `rg -n "in-progress. → .done" skills/ptp-backlog/SKILL.md` returns nothing;
      `rg -n "in-progress.*in-review|in-review.*done" skills/ptp-backlog/SKILL.md` shows both rows and
      the refusal entries.

## 2. `skills/ptp-backlog/SKILL.md` — guard 3, widened

- [x] In §*Guard 3*, replace the two-bullet predicate with `design.md` §2's version (`status` is
      `blocked` **or** `in-review`, `changeEpics` non-empty; same-invocation review-full → archive for
      every prefix).
- [x] Add `design.md` §2's *the two sources differ only in what the entry's history proves* paragraph
      (from `blocked`: the convergence the run never had; from `in-review`: the archive the runner is
      forbidden to perform).
- [x] Extend the *never available as a standalone disposition* clause to name `in-review` beside
      `blocked`, with the same reason (`/ptp:backlog-edit` has no review-full/archive machinery).
- [x] Leave the four numbered **write shape** steps byte-identical. Change only the parenthetical in
      step 2 so the already-`null` case covers an entry reached through **either** `in-progress` →
      `blocked` or `in-progress` → `in-review`.
- [x] Amend the **write-shape heading sentence** (*"mirroring row 2's (the runner's own convergence
      write)"*) per `design.md` §2 so it mirrors the runner's convergence-write **shape**, not its
      value — that write now commits `in-review`. Replace its row number with the pair.
- [x] Change the closing *"the entry stays `blocked`"* sentence to *"the entry stays in its existing
      status (`blocked` or `in-review`)"*.
- [x] Retitle the section so it names both rows, keeping the word *guard 3* intact so every existing
      citation of that name still resolves.
- [x] **Verify:** `rg -n -A2 "Guard 3" skills/ptp-backlog/SKILL.md` shows both source statuses and a
      single write shape; `rg -c "write shape" skills/ptp-backlog/SKILL.md` is unchanged from before
      the edit.

## 3. `skills/ptp-backlog/SKILL.md` — `in-review`'s outgoing edges

- [x] Add a short subsection after guard 3 carrying `design.md` §3 in full: the two outgoing edges;
      the ungated cancellation with its exhaustive-gated-sources reasoning; `in-review` → `blocked`
      absent and refused **with its stated reason**; `in-review` → `ready` / `backlog` / `in-progress`
      absent and refused; and the two named remedies (issue-text flow; cancel-then-revive).
- [x] In the *Repairing a `status` that is unset or out of enum* rule, add `in-review` to the refused
      destinations beside `in-progress` and `done`, with the same *runner-owned outcome* reason.
- [x] Apply `design.md` §3.1's two wording repairs elsewhere in the same file: §*Recovery and
      reconciliation*'s *"clears it on `done` and on `blocked` alike"* becomes `in-review` and
      `blocked`; and §*Recovery never yields `done`*'s opening definition is re-worded so that *every
      slice landed in `processed`* defines **`in-review`**, with `done` additionally requiring the
      archive. Add `in-review` to that section's *no path to `done` at all* sentence, and name both
      guard-3 rows in its *"Row 8 does not weaken this rule"* paragraph. **Change no rule** — the
      section still forbids recovery from reaching either value.
- [x] **Verify:** `rg -n "in-review" skills/ptp-backlog/SKILL.md` shows the edges subsection, the
      refusal reason, both remedies, the repair exclusion, and both §3.1 repairs; and no surviving
      sentence in the file says the runner writes or clears on `done`.

## 4. `skills/ptp-backlog-run/SKILL.md` — WRITE 2, scope, and the never-yields-`done` check

- [x] §*WRITE 2 — persist the terminal status*: change the **converged** bullet to
      `status: in-review`, clear `runBaseline`, write. Leave the non-converged bullet and every
      following paragraph of the section untouched.
- [x] §*The runner's transition scope*: replace `in-progress` → `done` with `in-progress` →
      `in-review`, keep the other two bullets as `0046_02` left them, and add the sentence that the
      runner writes `done` nowhere at all (`design.md` §4.2).
- [x] §*Dispatch*'s write-point stage-mapping table: change **only** the **WRITE 2** row's *Commit
      stage* cell from `status: done` \| `blocked` to `status: in-review` \| `blocked`
      (`design.md` §4.1b). Leave the WRITE 0 and WRITE 1 rows and the whole Payload-stage column alone.
- [x] §*The never-yields-`done` check*: replace with `design.md` §4.3's stronger form, keeping it
      labelled a **check** and keeping its citation of `ptp-backlog`'s *recovery never yields `done`*.
- [x] **Verify:** `rg -n "status: done|→ .done" skills/ptp-backlog-run/SKILL.md` returns no line in
      which this runner writes `done` — the §*Dispatch* WRITE 2 cell included; `rg -n "in-review"
      skills/ptp-backlog-run/SKILL.md` shows the WRITE 2 branch, the dispatch cell, the scope bullet,
      and the check.

## 5. `skills/ptp-backlog-run/SKILL.md` — the terminal report

- [x] In §*The terminal report*'s four-bucket table, change **only** the `processed` row's *Entry
      status* cell from `done` to `in-review`. Leave `halted`, `take-failed`, and `never-started`
      untouched.
- [x] Directly under the table, add `design.md` §4.4's *`processed` means the runner finished with the
      epic, not that the epic is finished* paragraph.
- [x] Add `in-review` to the out-of-bucket sentence listing entries already `done`, `cancelled`, or
      `blocked` before the invocation began (`design.md` §4.5).
- [x] §*Required report fields*: extend field 7's restatement and field 8's pointer list per
      `design.md` §4.6. **Add no field and remove none** — the list stays at nine.
- [x] In the same section's **remaining-ready-count derivation** paragraph, change the named value in
      *"already `done` in the last validated read and therefore already absent from its ready set"* to
      **`in-review`** (`design.md` §4.1c). The derivation, the subtrahend table, and the under-supply
      paragraph are otherwise **untouched**.
- [x] **Verify:** `rg -n -B1 -A1 "processed" skills/ptp-backlog-run/SKILL.md` shows the `in-review`
      cell and the new paragraph; the numbered field list still ends at **9**; and no surviving
      sentence in the file says this runner leaves an entry `done`.

## 6. `skills/ptp-backlog-continue/SKILL.md` — target selection

- [x] Front-matter `description`: apply `design.md` §5.0 — widen the three claims that name `blocked`
      alone (the epic *left `blocked`*, the candidate predicate, and the *single `blocked → done`
      write*) to name `blocked` **and** `in-review`. Replace the `row 8 and guard 3` delegation
      clause's number with its from → to pairs.
- [x] §*Target selection*: replace the candidate filter with `design.md` §5.1's two-step form (widened
      predicate; `blocked` precedence with the existing table applied over `blocked` alone and the
      unselected `in-review` candidates named; otherwise the canonical-order head with no multiplicity
      refusal), and widen the zero-candidate refusal message.
- [x] Add the *why `blocked` first* sentence (`design.md` §5.1).
- [x] Scope the *no tie-break exists and none may be invented* paragraph to `blocked` and add
      `design.md` §5.2's companion paragraph **verbatim** — it is the load-bearing justification and
      must not be paraphrased.
- [x] Leave the two pre-predicate exclusions (`malformed-entry` on `status` or `changeEpics`)
      untouched.
- [x] **Verify:** `rg -n -A12 "candidates = " skills/ptp-backlog-continue/SKILL.md` shows both status
      values, the precedence branch, and the canonical-order head; `rg -n "no tie-break"
      skills/ptp-backlog-continue/SKILL.md` shows the paragraph scoped to `blocked`.

## 7. `skills/ptp-backlog-continue/SKILL.md` — the flows and the write

- [x] §*The bare flow*: add `design.md` §5.4's note at step 2 (expected no-op on an `in-review` target;
      a residual `- [ ]` is named prominently, not refused).
- [x] §*The transition, and only then*: apply `design.md` §5.5 — the opening sentence names the row by
      the target's own source status; every *stays/remains `blocked`* becomes *stays in its existing
      status (`blocked` or `in-review`)*; the pre-write re-read re-confirms **the status it was
      selected in**. Leave the stage-mapping table and the `unresolved-commit` paragraph untouched
      except for that same wording generalization. In the same section's **write-shape recap**, change
      only the parenthetical *"already `null` on an entry reached through row 3"* to cover **either**
      `in-progress` → `blocked` or `in-progress` → `in-review`, mirroring task 2's edit in the owning
      skill.
- [x] §*When the resume write does not complete* and §*Retry shape*: same wording generalization; the
      candidate-predicate-survives-partial-failure argument is unchanged and now holds from either
      source.
- [x] §*The issue-text flow*: apply `design.md` §5.6's two wording edits only. The flow stays
      status-agnostic and still writes no entry.
- [x] §*Report contract* shape 1: name the target's source status, and, when `in-review` candidates
      remain unselected, name them with the re-invoke pointer (`design.md` §5.7). Shapes 2 and 3 take
      the wording generalization only.
- [x] §*Report contract*: scope **both** *multiple candidates* claims to multiple **`blocked`**
      candidates per `design.md` §5.7 — the opening sentence's list of shapes in which no candidate is
      resolved, and shape 4's refusal enumeration. Several `in-review` candidates resolve, so they
      produce a shape-1/shape-2 report, never a refusal.
- [x] Apply `design.md` §5.0b's **file-wide** wording generalization to every remaining sentence that
      asserts one of this command's flow outcomes — including §*Driving `/ptp:archive`*'s
      withheld-or-declined bullet, the issue-text flow's every-prefix-already-archived refusal, and its
      failed-fix-pass sentence. Leave every sentence that mentions `blocked` for a different reason
      (the halt, guard 1, recovery, a `blocked` candidate) exactly as found.
- [x] **Verify:** `rg -n "stays .blocked.|remains .blocked.|still .blocked."
      skills/ptp-backlog-continue/SKILL.md` returns nothing that refers to this command's own flow
      outcomes;
      `rg -n "in-review" skills/ptp-backlog-continue/SKILL.md` shows the bare-flow note, the write
      section, the retry sections, the issue-text edits, and the report shape.

## 8. The four command files

- [x] `commands/backlog-run.md`: apply `design.md` §4.7's two edits (the *What this command does*
      converged-outcome sentence; the hard rule's new consequence clause). Restate no table.
- [x] `commands/backlog-continue.md`: apply `design.md` §5.8's six edits (front-matter `description`
      including its issue-text half, the opening paragraph and *Contrast with its siblings* block,
      precondition 3's predicate **and its zero/more-than-one refusal sentence**, the *What this command
      does* bare-invocation bullet, and the **four** hard rules — including *Never wave through a
      re-verification failure* and *Never guess the target*, the latter scoped so that only zero
      candidates or **more than one `blocked`** candidate refuses). Restate no table, and keep the
      row-8 citations replaced by their from → to pairs.
- [x] `commands/backlog-edit.md`: apply `design.md` §7.1 — name `in-review` → `done` beside
      `blocked` → `done` as guard 3's other row owned by `/ptp:backlog-continue`, and extend the
      **"Never set `done`"** hard rule with **"and never set `in-review`"**, reaching the repair rule's
      permitted destinations. Copy no table.
- [x] `commands/backlog.md`: apply `design.md` §7.2 — the explicit no-Attention-flag statement in the
      Attention row's description, and the Recommendation row's `/ptp:backlog-continue` pointer with
      `blocked` named first. Leave the ready-set sentence untouched.
- [x] **Verify:** `rg -n "in-review" commands/backlog-run.md commands/backlog-continue.md
      commands/backlog-edit.md commands/backlog.md` shows every edit above and **no** transition table;
      and `rg -n "stays .blocked.|leaves the entry .blocked.|left .blocked." commands/backlog-continue.md`
      returns nothing that describes the resume path's outcome.

## 9. Reconcile the sibling-modified transition-table requirement (`design.md` §6)

- [x] Read `openspec/specs/backlog/spec.md`'s requirement **"The backlog status transition table is
      enforced on every edit"** in its **post-`0046_01`/`0046_02`** state.
- [x] If its text still enumerates **`in-progress` → `done`** among the runner-only rows
      `/ptp:backlog-edit` refuses, append a `## MODIFIED Requirements` block to
      `openspec/changes/0046_03_in-review-stage-transitions/specs/backlog/spec.md` reproducing that
      **then-current** text with **only** these substitutions: `in-progress` → `done` becomes
      `in-progress` → `in-review`; `in-review` → `done` joins the guarded-row limb beside
      `blocked` → `done`; and the row-count sentence is updated to whatever the post-`0046_01` table
      actually holds. Carry every scenario of the requirement across unchanged, and add none.
- [x] If it does **not** still enumerate that row (a sibling already handled it), **add no `MODIFIED`
      block** and record that in the task notes. This is the **only** `MODIFIED` block permitted in
      this change.
- [x] **Verify:** `rg -n "^## (ADDED|MODIFIED) Requirements"
      openspec/changes/0046_03_in-review-stage-transitions/specs/backlog/spec.md` shows at most one
      `MODIFIED` block, and `rg -n "in-progress. → .done" openspec/specs/backlog/spec.md` plus that
      block together leave no surviving claim that a writer performs `in-progress` → `done`.

## 10. Verification — maps to `proposal.md > Success criteria`

- [x] `npx -y openspec validate 0046_03_in-review-stage-transitions --strict` passes.
- [x] `rg -n "in-progress. → .done" skills/ commands/` returns **nothing**.
- [x] `skills/ptp-backlog/SKILL.md`'s table carries `in-progress` → `in-review` (performer
      `/ptp:backlog-run`) and `in-review` → `done` (performer `/ptp:backlog-continue`).
- [x] `skills/ptp-backlog-run/SKILL.md` contains no branch, bucket cell, or report line in which the
      runner **writes** `done`; the `processed` bucket's entry status reads `in-review`.
- [x] `skills/ptp-backlog/SKILL.md` §*Guard 3* states its predicate over `blocked` **or** `in-review`
      with a single write shape, and its standalone-disposition clause covers both.
- [x] `skills/ptp-backlog/SKILL.md` states `in-review` → `blocked` as absent and refused, with its
      reason and both remedies.
- [x] `skills/ptp-backlog-continue/SKILL.md`'s predicate spans both statuses, states `blocked`
      precedence, resolves `in-review` multiplicity by the canonical-order head, and still writes at
      most one entry per invocation.
- [x] `commands/backlog-edit.md` names `in-review` → `done` with its performer and forbids setting
      `in-review`; `in-review` is absent from the repair rule's permitted destinations.
- [x] `commands/backlog.md`'s Recommendation names `/ptp:backlog-continue` for `in-review` entries with
      a non-empty `changeEpics`, and its
      Attention section gains **no** `in-review` flag.
- [x] `rg -n "README" openspec/changes/0046_03_in-review-stage-transitions/tasks.md` confirms no task
      touched `README.md` — that is `0046_04`'s.
- [x] `git status --short` shows edits **only** to the seven shipped surfaces and this change folder.
