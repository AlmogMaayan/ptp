# Tasks — 0047_04_backlog-write-path-transport-fit

> Every artifact here is a **prose contract**, a **command file**, or a **spec**. There is no code and no
> test suite to run; each task's verification is a concrete, checkable inspection plus, where relevant,
> `npx -y openspec validate 0047_04_backlog-write-path-transport-fit --strict`.
>
> **Global constraints** (apply to every task):
> - Edit **repo source only** (`skills/`, `commands/`, `README.md`, `openspec/specs/` via the change's
>   delta files). **Never** edit `~/.claude/plugins/cache/ptp/...`.
> - **Never restate an inherited contract.** Cite the owning skill; do not copy the schema, the transition
>   table, the availability table, the problem codes, or the read protocol.
> - **Never** introduce a local-file fallback, a compensating write, or a workaround ptp performs.
> - **Never commit.**
> - Do not touch `openspec/changes/0047_01…`, `0047_02…`, or `0047_03…` — sibling slices own them.

---

## Task 1 — Publish the write-affordance table in `ptp-backlog-write`

**Files:** Modify `skills/ptp-backlog-write/SKILL.md` (new section after *The constraint*).

- [ ] **1.1** Replace *The constraint*'s three "verified backend facts" framing so it no longer rests on
      `gh project item-create`/`gh project item-edit`. Keep the conclusion — *there is no whole-document
      write on this store at any layer under any client* — and re-derive it from the live transport:
      `update_project_item` writes exactly one project field per call. State that the `gh`-CLI facts are
      **retired as the justification**, not merely reworded.
- [ ] **1.2** Add a section **"The write-affordance table"** with these five rows and no others:
      `Status` custom field → `status` → **affordance: yes** → `projects_write` `method:
      update_project_item` with `updated_field: { name: "Status", value: <selected option name> }`, plus
      `owner`, `project_number`, and the item's dispatch coordinate; the item **title** → `title` → **no
      affordance**; the item **body** → `description`, `changeEpics`, `attributionWarnings`,
      `runBaseline`, `notes` → **no affordance**; the two **board stamps** → `createdAt`, `updatedAt` →
      never written (unchanged); **no carrier** → `id` → nothing to write to (unchanged).
- [ ] **1.3** Under the table, state that **ptp calls exactly one of `projects_write`'s six methods**, and
      name why each of the other five is never called: `delete_project_item` (no delete operation;
      compensating writes forbidden on three independent grounds), `create_project`,
      `create_iteration_field` (the contract creates nothing), `create_project_status_update` (a
      project-level update is not a per-entry carrier).
- [ ] **1.4** State that the table is **the single authority on performability**, and that a `ready`
      capability-preflight verdict establishes that the consolidated carriers are **callable**, never that
      a backlog write is **performable**. Cite `ptp-github-projects-mcp`; do not redefine its verdicts.
- [ ] **1.5** Record the title row's basis explicitly: **fail closed** — a carrier whose write the tool
      schema does not establish is unwritable — and that flipping a row is the **only** change needed if a
      later slice establishes an affordance.

**Verify:** `skills/ptp-backlog-write/SKILL.md` contains exactly one affordance table with five carrier
rows; a `grep -n "item-create\|item-edit" skills/ptp-backlog-write/SKILL.md` returns only the retirement
sentence from 1.1; no other file in `skills/` or `commands/` duplicates the table.

---

## Task 2 — Add the affordance precheck at the pre-dispatch-snapshot slot

**Files:** Modify `skills/ptp-backlog-write/SKILL.md` (*The pre-dispatch snapshot* area).

- [ ] **2.1** State the precheck once, in a block quote: *after the journal is planned and before W1, an
      operation whose set of **carriers-to-dispatch** includes any carrier the affordance table marks as
      having no affordance is **refused**; nothing is dispatched and the verdict is `refused`.*
- [ ] **2.2** State that it is a **state-derived** check evaluated on the pre-dispatch snapshot, dropping
      into the slot that section already defines, and that it adds **no new stage, no new outcome, and no
      new verdict** — the same justification the status-option refusal already carries.
- [ ] **2.3** State that it is evaluated over **carriers**, not planned fields, and give the reason: a
      carrier all of whose planned rows are `skipped-identical` is **not dispatched at all**, so an
      operation whose payload is vacuous still proceeds. Name `/ptp:backlog-continue`'s resume write as the
      case this protects.
- [ ] **2.4** Record the race case as a **derivation, with the three-row table**: snapshot non-null →
      precheck refuses; snapshot null and re-read null → `skipped-identical`, carrier not dispatched;
      snapshot null and re-read non-null → the **existing pre-write-check difference rule** halts before
      that carrier's dispatch with verdict `refused`. State explicitly that **no new rule is added for the
      race**.
- [ ] **2.5** Specify the refusal's **six required parts**: the writer and operation; the entry by node id
      and title where entry-scoped; the carrier; the entry fields riding it; the missing affordance named
      concretely (which method was inspected and what it accepts instead); and the hand-edit alternative
      with **no workaround ptp performs**.

**Verify:** the precheck appears exactly once; the words "no new stage", "no new verdict" appear in its
justification; the three-row race table is present; the six refusal parts are enumerated.

---

## Task 3 — Re-derive W1/W2/W3 and record what becomes unreachable

**Files:** Modify `skills/ptp-backlog-write/SKILL.md` (*The ordered write sequence* and downstream).

- [ ] **3.1** In the stage table, mark **W1 — existence** as **unreachable on this transport**: no method
      creates an item, `add_project_item` links an existing issue or pull request, and the namespace
      exposes no issue-creating tool. Keep the stage name and its position — **rename nothing, renumber
      nothing**, exactly as `0045_01` did when it deleted the identity stage.
- [ ] **3.2** Mark **W2 — payload** as admitting only rows on carriers with an affordance, and record that
      every W2 row the four writers currently plan rides the body and is therefore refused at the precheck.
- [ ] **3.3** State that **W3 — commit is unchanged in every respect**, and add one new sentence: the
      by-name `updated_field` shape the schema requires for option-name resolution is **exactly** what the
      existing selection rule produces (*the first name in the resolved row that the board offers*). Do
      **not** alter the selection rule or its zero/ambiguous-match refusal.
- [ ] **3.4** Add an **"Unreachable by construction"** subsection listing W1, `unresolved-create`, the
      journal's `unidentified` entry value, the board scan, and the orphan repair — each with its
      one-line reason — and cite the existing `committed-partial` precedent for the idiom. State that the
      journal's **six outcomes and six terminal verdicts are not narrowed**, and that unreachability is a
      property of the **current transport**.
- [ ] **3.5** Record the two rules that become **vacuous rather than unreachable** and are therefore
      **retained**: *compose-from-a-fresh-read-of-the-carrier* (`Status` is a single-field carrier) and the
      *status-commit invariant* (a surviving operation reaches the commit with an empty dispatched
      payload). State that both would be needed the moment a multi-field carrier becomes writable.
- [ ] **3.6** Record that both **pre-write-check categories survive**, the merge-written collections'
      check persisting only as the `skipped-identical` determination and its difference-halt, never as a
      gate before a dispatch of theirs.
- [ ] **3.7** In *Rate limits, timeouts, and the ambiguity rule*, scope the opening premise: a surviving
      operation is **one call**, not O(fields). Leave every retry/ambiguity rule intact.

**Verify:** the stage table still has three named stages W1/W2/W3; `grep -c "unresolved-create"` still
finds it enumerated in the verdict table; the "Unreachable by construction" subsection lists exactly the
five items; the option-selection rule's text is unchanged apart from the added by-name sentence.

---

## Task 4 — Fix the handle: `item_id` is a dispatch coordinate, never an identity

**Files:** Modify `skills/ptp-backlog-write/SKILL.md`.

- [ ] **4.1** Add a section **"The dispatch coordinate is not the identity"** stating: the entry `id` is
      the board item's node id (`ptp-backlog`'s identity rule, cited); the handle `update_project_item`
      accepts is a **transport dispatch coordinate**; it never enters the entry model, is never accepted
      by `/ptp:backlog-edit`'s argument grammar, is never rendered as an entry's name, and is never
      written.
- [ ] **4.2** Name the handle **by role**, not by shape — *"the dispatch coordinate `update_project_item`
      accepts"* — and state explicitly that it is consumed from the read's handle table, whose contents
      `0047_03_backlog-read-path-transport-fit` settles. Record this as a **premise**, not an assumption
      about which way 03 went.
- [ ] **4.3** State the per-entry fallback: where the read publishes **no usable dispatch coordinate for
      an entry**, that entry is **not writer-eligible** and every writer refuses **that entry**, naming it
      and the missing handle — **per-entry, never globally**, so one bad entry never strands the backlog.
      Note it reuses the shape of the existing *content type offers no path to update a carrier* refusal
      rather than adding a second refusal concept.
- [ ] **4.4** Record the rejection of `update_project_item`'s alternate
      `(item_owner + item_repo + issue_number)` resolution: it resolves only issue-backed items and would
      reopen the second identity route `0045_01` closed.

**Verify:** no file under `skills/` or `commands/` describes a numeric item id as an entry identity;
`/ptp:backlog-edit`'s argument grammar in `commands/backlog-edit.md` still names the node id as the only
target token.

---

## Task 5 — `/ptp:backlog-add` refuses before the branch guard

**Files:** Modify `commands/backlog-add.md`.

- [ ] **5.1** Add the new ground **inside the existing single-refusal contract** (the *The refusal
      contract — exactly one* section): **item creation has no affordance on the resolved transport**, per
      `ptp-backlog-write`'s affordance table, cited and not restated. Add **no second refusal contract**.
- [ ] **5.2** Add an outer-session aborting precondition — resolve the backlog configuration and the
      capability preflight per `ptp-github-projects-mcp`, then evaluate the affordance table — running
      **after** the existing step-1/1a STOPs and **before** the branch guard, so **no branch is cut and no
      main run is spawned**. State that this mirrors `/ptp:backlog-run`'s precondition-3 placement.
- [ ] **5.3** State the refusal's content per Task 2.5, with the alternative named concretely: **add the
      entry by hand on the board in the GitHub UI**, then `/ptp:backlog` to view it — and that
      `ptp-backlog`'s *every board item is an entry* rule makes such a card an ordinary entry, whose unset
      `Status` is repaired through `/ptp:backlog-edit`'s unset-or-out-of-enum repair.
- [ ] **5.4** Scope the surviving prose: *Entry composition*, the dispatch-count paragraph, and the
      settled-creation report obligations are all **unreachable while the affordance is absent**. Mark
      them as such rather than deleting them, so the command is restored by a table flip.

**Verify:** `commands/backlog-add.md` has exactly one refusal contract section; the precondition appears
before the *Branch safety* section; no sentence claims the command creates an entry unconditionally.

---

## Task 6 — `/ptp:backlog-edit` narrows to a status-only writer

**Files:** Modify `commands/backlog-edit.md`.

- [ ] **6.1** Add the new ground inside the existing single-refusal contract: **a mutation set whose
      dispatched carriers include one with no affordance**, per `ptp-backlog-write`'s affordance table and
      precheck, cited and not restated.
- [ ] **6.2** Insert the precheck into *Steps* → step 4 as a new sub-step **immediately after 4.3
      (classify the instruction)** and **before 4.4 (status legality, then the recovery gate)**, so
      nothing is composed for an undispatchable mutation set. State the ordering as normative and say why:
      the mutation set is the earliest point at which the carriers are known.
- [ ] **6.3** Enumerate, in one table, which mutations **survive** — `backlog → ready`, `ready →
      backlog`, `blocked → ready` (guard 1 retains `changeEpics` and performs no `runBaseline` step),
      `cancelled → ready`, any → `cancelled` from `backlog`/`ready`/`done`/`blocked`/`in-review`, and the
      unset-or-out-of-enum `status` **repair with a null `runBaseline`** — and which **refuse**: every
      `title`/`description`/`notes` edit, every settling edit on a stale `in-progress` entry (every
      disposition, and cancellation from a stale `in-progress`), and the repair with a **non-null**
      `runBaseline`.
- [ ] **6.4** State the load-bearing consequence explicitly: the unset-or-out-of-enum repair **survives**,
      so a hand-added card with no `Status` — the defect that withholds the ready set for the whole
      backlog — is still repairable through ptp.
- [ ] **6.5** State that a settling edit is **never partially performed**: committing `status` without the
      mandatory `runBaseline` clear is the permanent-phantom outcome `ptp-backlog`'s *every settling edit
      clears `runBaseline`* rule exists to prevent, so the whole edit refuses.

**Verify:** the survives/refuses table's rows agree with `design.md` §7; the precheck sub-step sits
between 4.3 and 4.4; the transition table is still not restated in this file.

---

## Task 7 — `/ptp:backlog-run` refuses before the branch guard and before any `/ptp:full`

**Files:** Modify `commands/backlog-run.md`, `skills/ptp-backlog-run/SKILL.md`.

- [ ] **7.1** In `commands/backlog-run.md`, add the new ground inside the existing single-refusal
      contract: **WRITE 0 is unperformable** — `runBaseline` rides the body, which has no affordance — so
      no epic can be taken.
- [ ] **7.2** Make it a **fourth aborting precondition**, evaluated with (and immediately after) the
      existing precondition 3, and state in both files that it precedes **the branch guard** and
      **any `/ptp:full` invocation**, naming the outcome it prevents: applying a whole epic's code the
      backlog can never record.
- [ ] **7.3** In `skills/ptp-backlog-run/SKILL.md`, add the refusal ahead of the loop, and record that
      **all three write points** (WRITE 0 / WRITE 1 / WRITE 2) are unperformable — WRITE 1 being body-only
      and WRITE 2 needing the clear and the halt-path `notes` append — so the refusal is total rather than
      per-epic.
- [ ] **7.4** State that the refusal is **not** a loop-terminal state and **not** `store-write halt`: it
      is a pre-loop refusal, no epic is taken, no bucket is populated, and the terminal-state ladder is
      **unchanged**. Say so explicitly so it is not mistaken for rung 0.
- [ ] **7.5** Record the self-consistency consequence: because the runner never takes an epic, **no ptp
      writer can produce a live `runBaseline`**, so the unperformable recovery surface is reachable only
      from pre-existing or hand-edited state.

**Verify:** `commands/backlog-run.md` still has exactly one refusal contract; the terminal-state ladder in
`skills/ptp-backlog-run/SKILL.md` still lists its five states unchanged; the new refusal is described as
pre-loop.

---

## Task 8 — `/ptp:backlog-continue`'s resume write gets an early and a snapshot check

**Files:** Modify `commands/backlog-continue.md`, `skills/ptp-backlog-continue/SKILL.md`.

- [ ] **8.1** In `commands/backlog-continue.md`, add the new ground inside the existing single-refusal
      contract: **the resume write's `runBaseline` clear is a real body row when the baseline is
      non-null**, and the body has no affordance.
- [ ] **8.2** Add the check at **target selection** (precondition 3), as an early refusal on the resolved
      target's `runBaseline`, and state the cost it avoids: driving `/ptp:review-full` to convergence and
      `/ptp:archive` across every prefix for a settling write that cannot be dispatched.
- [ ] **8.3** State that the same check is re-evaluated on the pre-dispatch snapshot and that **both emit
      the same refusal text**, so a user never sees two differently-worded versions of one condition.
- [ ] **8.4** In `skills/ptp-backlog-continue/SKILL.md`, record that the resume write **survives in the
      common case** — its own two sources (`in-progress → blocked`, `in-progress → in-review`) both leave
      `runBaseline` null, so the clear is `skipped-identical` and `changeEpics` retention plans no row,
      leaving `Status` as the only dispatched carrier — and that the refusal fires **only** on the
      hand-edited non-null shape.
- [ ] **8.5** State that the **issue-text fix-pass flow is unaffected**: it writes no status and performs
      no board write at all.

**Verify:** the survives-in-the-common-case derivation is stated in the skill; both refusal points are
named in the command; the guard-3 write shape is cited, not restated.

---

## Task 9 — One scoped note in `ptp-backlog`, and nothing more

**Files:** Modify `skills/ptp-backlog/SKILL.md`.

- [ ] **9.1** Add **one** short subsection near *Writer eligibility* titled **"Writer eligibility is not
      performability"**: eligibility is a statement about the **document** (no fatal problem), while
      whether a particular write can be **dispatched** is `ptp-backlog-write`'s affordance table's answer.
      An eligible store may still refuse a specific write, and that is not a contradiction.
- [ ] **9.2** Do **not** change the carrier table, the entry model's ten fields, the status option table,
      the transition table, the recovery machinery, or the read protocol. State in the subsection that
      none of them changes — only which writes are dispatchable.

**Verify:** the diff to `skills/ptp-backlog/SKILL.md` is one added subsection and nothing else.

---

## Task 10 — README: state the surviving write surface

**Files:** Modify `README.md` (the `backlog.*` configuration section and the backlog command docs).

- [ ] **10.1** In the paragraph beginning *"What these keys do"* (which currently lists the four writers as
      writing the board), state the surviving surface plainly: **reads are available; writes are the
      `Status` field only** on the current GitHub Projects MCP transport.
- [ ] **10.2** State that **entries are added by hand on the board** and that `/ptp:backlog-add` refuses,
      and that `/ptp:backlog-run` refuses, each naming the missing affordance.
- [ ] **10.3** State that `/ptp:backlog-edit` performs status transitions only, and that
      `/ptp:backlog-continue` settles an epic to `done` in its common case.
- [ ] **10.4** Do not restate the affordance table; cite the `ptp-backlog-write` skill.

**Verify:** `grep -n "Status field only\|by hand" README.md` finds the statements; no other README claim
contradicts them.

---

## Task 11 — Final verification against `## Success criteria`

**Files:** none modified; inspection only.

- [ ] **11.1** SC1 — `skills/ptp-backlog-write/SKILL.md` carries the affordance table with five carrier
      rows and the exactly-one-of-six-methods statement.
- [ ] **11.2** SC2 — the precheck is stated once, over carriers-to-dispatch, at the snapshot slot,
      refusing before W1 with verdict `refused`, adding no stage/outcome/verdict.
- [ ] **11.3** SC3 — the journal still enumerates six outcomes and six verdicts; W1,
      `unresolved-create`, `unidentified`, the board scan, and the orphan repair are each stated as
      unreachable by construction, citing `committed-partial`.
- [ ] **11.4** SC4 — the status-option selection rule and its zero/ambiguous-match refusal are unchanged
      in substance; the by-name `updated_field` sentence is present.
- [ ] **11.5** SC5 — each of the four command files carries the new ground inside its existing single
      refusal contract, at the named placement, with no second refusal contract added.
- [ ] **11.6** SC6 — `commands/backlog-run.md` states the refusal precedes the branch guard and any
      `/ptp:full`; `commands/backlog-add.md` states it precedes the branch guard.
- [ ] **11.7** SC7 — no file calls the numeric handle an entry identity; the node id is the identity
      everywhere; the handle is named by role.
- [ ] **11.8** SC8 — `README.md` states the surviving write surface and hand-added entries.
- [ ] **11.9** SC9 — run `npx -y openspec validate 0047_04_backlog-write-path-transport-fit --strict` and
      confirm it passes.
- [ ] **11.10** SC10 — grep the whole diff for a local-file fallback, a compensating write, or a
      suggested workaround ptp performs; confirm none was introduced.
- [ ] **11.11** Confirm nothing under `openspec/changes/0047_01…`, `0047_02…`, `0047_03…` was modified,
      and nothing under `~/.claude/plugins/cache/ptp/` was touched.

---

## Migration concerns

- **No data migration and no board setup change.** The store, the carrier mapping, the ten fields, the
  metadata block, and the option table are all untouched; a board that worked before still works for the
  operations that survive. Nothing already on a board is invalidated and nothing is deleted.
- **User-visible workflow migration**, documented in Task 10: entries are created by hand in the GitHub
  UI. A hand-added card is an ordinary entry with an unset `Status`, which raises a structural
  `malformed-entry` and withholds the ready set until repaired — and that repair (`/ptp:backlog-edit`'s
  unset-or-out-of-enum path with a null `runBaseline`) **survives**, so the loop closes.
- **Pre-existing stale `in-progress` entries** are the one unmigrated state: they can no longer be settled
  through ptp and must be repaired by hand. The refusal must say so rather than offering a partial write.

## Rollback plan

Every change is confined to prose in `skills/`, four `commands/*.md` files, `README.md`, and this change's
spec deltas. Rollback is `git revert` of the change's commit(s), or `git checkout <base> -- skills/
commands/ README.md` plus deleting `openspec/changes/0047_04_backlog-write-path-transport-fit/`. **No
store state, no board item, and no user data is touched by this change**, so a rollback is complete and
lossless — it restores contracts that promise writes the transport cannot perform, which is the
pre-change status quo.

**Partial rollback is also available and is the expected path forward:** because performability is
expressed as a **table**, restoring an operation is flipping **one row** of the affordance table plus
lifting the corresponding refusal ground — no structural revert of W1/W2/W3, the journal, or the verdicts.
