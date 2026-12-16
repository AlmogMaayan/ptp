# Tasks — 0041_06_github-projects-runner-wiring

> **For agentic workers:** use `superpowers:subagent-driven-development` or
> `superpowers:executing-plans` to work this plan task by task.

**Goal:** wire `/ptp:backlog-run`'s three write points and `/ptp:backlog-continue`'s single row-8 write
to the resolved backlog backend, settle the partially-landed-WRITE-1 crash shape the local backend cannot
produce, and carry the terminal-state, bucket, precondition, and announcement consequences — without
adding a single new store primitive or recovery rule.

**Architecture:** two existing prose skills (`ptp-backlog-run`, `ptp-backlog-continue`) grown
additively; two command files' precondition lists and citation pointers; one clause in
`skills/ptp-backlog/SKILL.md`; two spec deltas. No new skill, no new capability, no code.

**Tech stack:** Markdown skill/command contracts in a Claude Code plugin. **No code and no test runner
exists in this repository** — every task's gate is an explicit **Verify:** check, plus tasks 8.3–8.6
which are mandatory desk-simulations whose walk-throughs are written into the task report.

## Global constraints

- **Additive only, with six named scoping exceptions.** No text authored by `0036_01`–`0036_04`,
  `0038_01`, or a `0041_*` sibling is rewritten, **except** where an existing sentence must be **scoped**
  to a backend without a rule changing:
  1. task 7.1's one clause in `skills/ptp-backlog/SKILL.md`;
  2. the closed-count sentences of the runner skill's terminal-state and bucket sections, and the YAML
     frontmatter `description` that repeats both (tasks 4.3 and 4.6);
  3. the runner skill's **count of aborting preconditions** wherever it appears — including the
     load-and-validate section's STOP-scoping paragraph — and that paragraph's pre-guard
     "no write to `openspec/backlog.json`" guarantee, read as the resolved store (task 4.1);
  4. the convergence-decision section's sentence that a non-converged epic *is marked `blocked`*, scoped to
     a **completed** WRITE 2 group (task 4.3);
  5. the **file→store** and **write→write-group** reading rules in the skill sections whose pre-change text
     this slice carries forward (task 4.5a); and
  6. the **twelve** MODIFIED spec requirements of task 8.1 plus the **two** of task 8.2, whose carry-forwards
     are how OpenSpec expresses exactly that scoping.

  Every one of the six is a **scoping** edit: a noun generalized or a condition attached, with no rule,
  ordering, refusal, terminal state, or bucket changed, and every one inert on the `local-files` path. A MODIFIED spec requirement is **not** a licence to change
  substance: it carries every unchanged clause forward verbatim and alters only what the change makes
  conditional.
- **Never restate an inherited contract.** The ready-set rule and its order, the eight-row transition
  table, guards 1–4, the stale-`in-progress` definition, the change-prefix set, additive reconciliation,
  the gate, the availability table, the dispositions,
  *every settling edit clears `runBaseline`*, *recovery never yields `done`*, the detection contract, the
  nine-code validator, writer eligibility, Rule W, Rule R, and the write journal are **cited**, never
  copied.
- **And every citation is labelled generic or dependency-scoped.** The GitHub-Projects backends declare
  `0041_02`'s two capabilities as **`atomic: false`** and **`dependencyTracking: false`**, so the
  dependency half of the inherited machinery has **no referent** there and must never be cited as
  "inherited unchanged":
  - **Generic — cite for every backend:** the stale-`in-progress` definition, the change-prefix set,
    additive **change-folder** reconciliation, the gate and both halves of its key, the availability table,
    the dispositions, *every settling edit clears `runBaseline`*, *recovery never yields `done`*, the
    transition table, guards 1–4, the validator, writer eligibility, Rule W, Rule R, the journal.
  - **Dependency-scoped — cite only as `dependencyTracking: true` (`local-files`), and state that it does
    NOT apply otherwise:** the two-condition/topological ready predicate, the detection contract, edge
    reconciliation and `dependencyEvidence`/`dependencyRejected` settlement, the `blocked`-predecessor
    satisfaction rule, **both starvation states**, "a `done` epic satisfies its dependents' edges", and the
    dependency-edge half of the no-fan-out ground.
  - **Unaffected either way:** WRITE 0, WRITE 1, WRITE 2, and the row-8 resume write — a baseline
    snapshot, a link record, and a terminal status are not dependency concepts.
  - **Nothing in this plan re-adds dependency tracking**, in any form, to compensate: no edge, no
    evidence, no rejection, and no dependency-graph filter in the take step.
- **No new store primitive, operation, or write point.** `0041_02`'s six-row table stays closed.
- **No schema change, no new config key, no new command, no new token.**
- **Sibling surfaces are referenced abstractly** — "the resolved backend's write path", "the resolved
  backend's read path" — because the siblings disagree on skill names. Config **values** are
  `0041_01`'s: `local-files` (default) | `global-github-projects` | `custom-github-projects`.
- **The `local-files` path stays byte-identical in behavior**, with exactly **one** stated output
  exception: the announcement's sixth item names the resolved system on the local path too (task 4.7).
  Every new **rule** is explicitly backend-scoped and inert there.
- **Autonomous commands.** No clarifying questions, no `AskUserQuestion`, no approval pauses.
- Do **not** commit, push, or archive.

---

## 1. Preconditions (STOP-gated — six sibling contracts must line up)

- [ ] 1.1 Read `skills/ptp-backlog-run/SKILL.md` in full and locate, by quoting them: § *The write
      protocol* (WRITE 0 / WRITE 1 / WRITE 2), § *Terminal states* with its six-row table and the
      `halted`-takes-priority ladder, § *Required report content per state*, § *The pre-run blast-radius
      announcement* with its five items, § *Preconditions — a fixed order, one branch guard* with its four
      steps, § *Recomputation — before every iteration*, § *The crash shapes this runner hands to
      `/ptp:backlog-edit`*, and § *The terminal report* with its three-bucket table. **Verify:** all eight
      resolve to real text. If any does not, **STOP** — every edit in this plan is an amendment to one of
      them.
- [ ] 1.2 Read `skills/ptp-backlog-continue/SKILL.md` in full and locate: § *Precondition order*, § *The
      bare flow* steps 1–5, § *The transition, and only then* (the row-8 write shape recap), § *Retry
      shape*, and § *Report contract*'s four shapes. **Verify:** all five resolve. If any does not,
      **STOP**.
- [ ] 1.3 Confirm that `0041_02` licenses this backend's write shape **by exception rather than by
      absolute requirement** — i.e. that `write-document`'s one-durable-operation guarantee is qualified by
      an **`atomic: false`** backend capability declaration whose consequence is the **ordered-write
      substitute contract**, and that the GitHub-Projects backends declare it. Then confirm that the
      resolved backend's **write path** exposes, as named rules: the ordered stage
      sequence with `status` last, the pre-dispatch snapshot, the pre-write field check over the
      **merge-written collection fields** (cited by name — `changeEpics`, `attributionWarnings`,
      `runBaseline` — never by a count, since the three dependency collections are not tracked here) plus
      `status`, the write journal with its five outcomes and four
      verdicts, fail-stop, and the field-value-clear rule for an empty value. **Verify:** each resolves to
      a named rule this slice can cite, and **no** wording in this slice's output claims the backend
      satisfies an unqualified "one durable write, never partially" requirement — every such reference goes
      through the `atomic: false` exception and its substitute contract. If the write path is absent or
      exposes no journal verdict, **STOP** — this slice's every halt rule is defined against those verdicts.
      If the exception mechanism is absent and only the absolute requirement exists, **STOP and report**:
      the substitute contract is the premise of §§ 1–4 of `design.md`.
- [ ] 1.4 Confirm `0041_03`'s **preflight verdict record** and its five verdicts
      (`not-applicable`/`ready`/`read-only`/`unavailable`/`misconfigured`), and confirm the record is
      obtainable in the outer session **without performing a store read**. **Verify:** it is. If the
      preflight is instead coupled to the first read, the deviation is **not** local to two tasks and
      **STOP-and-report is the default** — because tasks 8.1 and 8.2 would otherwise author normative spec
      text ("**All three** aborting preconditions — steps 1, 2, and 3 — SHALL precede the branch guard";
      "The gate SHALL precede target selection"; "having read nothing and written nothing") that this very
      check has just falsified, which is the direction change task 8.8 forbids fixing silently. **STOP and
      report — unconditionally.** These commands are autonomous and this plan permits no approval pause, so
      there is no in-plan branch that proceeds: the coupling is a direction change and the human decides it
      outside this run. The report SHALL enumerate the **six** tasks a resolution would have to move
      together, so the decision can be made without rediscovering them — 4.1 and 4.2 (runner precondition
      order and dispositions), **5.1** (continue's precondition order and its "all three aborting
      preconditions precede the branch guard" sentence), 6.1 and 6.2 (both command files' precondition
      lists), and **8.1 and 8.2** (both spec deltas' ordering sentences and the continue delta's
      read-nothing claim) — together with the shape of the resolution (each gate moves to immediately
      **after** the load-and-validate / read step, and every "before the branch guard" claim weakens to
      "before WRITE 0" for the runner and "before the resume write" for continue). Do **not** restate the
      preflight algorithm, and do **not** apply any part of that resolution in this run.
- [ ] 1.5 Confirm `0041_01`'s `backlog.system` enum values and default. **Verify:** they are `local-files`
      (default), `global-github-projects`, `custom-github-projects`. If a sibling used different values,
      adopt **`0041_01`'s** and record the find/replace.
- [ ] 1.6 Confirm from `0041_02`'s design that the **change-prefix set** stayed in the storage-independent
      core and that the six-row write-point table names `take-epic`, `record-links`, `settle-run`, and
      `resume-done`. **Verify:** both hold. If the change-prefix set was filed under a backend, **STOP** —
      the runner's `runBaseline`↔reconciliation diff would no longer be a diff between identically-defined
      sets. Confirm also, in the same read, the parts of `0041_02`'s landed amendment this plan gates on:
      the **two capability declarations**, the **`dependencyTracking`-conditional `ready-set`**, the
      **backend registry and its unregistered-value refusal**, and the **read-outcome set** (including the
      reserved unreachable-store outcome). **Verify:** each resolves. Any that does not is a
      **STOP-and-report**, not a local workaround — this slice defines none of them. **Note, so no spurious
      STOP fires:** `0041_02` registers **only** `local-files` and explicitly leaves the two GitHub
      registry rows to `0041_03`–`0041_05`, so confirm those two rows against **`0041_04`/`0041_05`**, not
      against `0041_02`; a missing row there is the STOP.
- [ ] 1.6a Confirm that the GitHub-Projects backends declare **`dependencyTracking: false`** and that
      `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are consequently **not tracked in any
      form** (`0041_02`'s capability declaration; `0041_04`'s dropped field mapping; `0041_05`'s dropped
      edge/evidence/rejection writes). Confirm that `ready-set` under `dependencyTracking: false` is the
      **`pending` entries in ascending numeric `BK-NNNN` order**, with no dependency predicate and no
      topological pass. **Verify:** both hold, and derive the two consequences this plan depends on: (a) the
      runner's take step on such a backend is "the next `pending` entry in ascending order", and (b) **both
      starvation** terminal states — each conditioned on *unmet `dependsOn` edges* — are **unreachable**
      there, so the empty-ready-set rung always resolves to **under-supply**. If a sibling still tracks
      dependencies on these backends, **STOP and report** — tasks 3.5, 4.3, 4.8, 4.9, 4.10, 5.2, and 8.4
      are all written against the no-tracking answer and must move together.
- [ ] 1.7 Re-read `skills/ptp-backlog/SKILL.md` § *Schema (v1)* and confirm the canonical key order puts
      `changeEpics` (field 8) **before** `attributionWarnings` (field 9). **Verify:** it does. If it does
      not, **STOP and report** — design.md § 1.1's *confirmed, not excepted* claim would become false and a
      scoped exception would be needed instead.

## 2. The stage mapping — the four write points

- [ ] 2.1 In `skills/ptp-backlog-run/SKILL.md` § *The write protocol*, add a subsection **"Dispatch on a
      backend with no whole-document write"** stating that when the resolved system is not `local-files`,
      each of the three writes is **one write group** dispatched through the resolved backend's ordered
      sequence, and that its field-level decisions are unchanged. Add the mapping table: WRITE 0 → payload
      `runBaseline`, `updatedAt`; commit `status: in-progress`. WRITE 1 → payload `changeEpics`,
      `attributionWarnings`, `updatedAt`; **no commit stage at all**. WRITE 2 → payload the `runBaseline`
      **field-value clear**, `updatedAt`, and on the halt path the appended `notes` line; commit
      `status: done` | `blocked`. **Verify:** the table cites the write path's stage names rather than
      redefining them, and WRITE 1's "no commit stage" is stated as its own sentence.
- [ ] 2.2 In the same subsection, state the **exactly-one-entry** property and its three consequences: the
      ordered sequence's multi-entry ordering half is never exercised by these three writes; the backstop
      refusal against a multi-entry `status` write is trivially satisfied; and **dependency detection never
      runs** — on any backend because none of the three touches `title`, `description`, `dependsOn`, or
      `dependencyRejected`, **and** on a `dependencyTracking: false` backend because the detection contract
      has **no referent at all** there (no edge, no evidence, no rejection). **Verify:** the detection claim
      cites the detection contract's trigger and does not restate the phases, **and** both reasons appear —
      the trigger reason is what keeps the `local-files` path byte-identical, the no-referent reason is what
      stops a reader inferring that a board-backed backlog has edges the runner merely avoided touching.
- [ ] 2.3 State that **stages for item creation and the `id` write are never reached** by any runner write
      point, because every one edits an entry that already exists. **Verify:** the sentence is present, so
      no implementer plans a creation stage inside the runner.
- [ ] 2.4 Under § *WRITE 1*, add the **canonical-order confirmation**: the schema's canonical key order
      already dispatches `changeEpics` before `attributionWarnings`, which is also the safer partial order
      — losing the warning keeps the durable backlog↔change link and keeps the entry gated (the gate keys
      on *any* `changeEpics` id), while the reverse would orphan real change folders. State explicitly that
      this **confirms** the inherited order and creates **no exception**. **Verify:** no second field-order
      rule is introduced anywhere in this slice.
- [ ] 2.5 Under § *WRITE 2*, state that the baseline clear is a **payload** write preceding the commit, and
      that this keeps `ptp-backlog`'s *every settling edit clears `runBaseline`* enumeration **complete** —
      the clear is in the same write **group**, merely not the same **dispatch**. State that the halt
      path's `notes` append is an outright-set scalar and therefore carries **no** pre-write check.
      **Verify:** the enumeration is cited, not copied, and the completeness claim is stated as the reason.

## 3. The three halt rules and the new crash shape

- [ ] 3.1 Add § **"When a write group does not complete"** to `skills/ptp-backlog-run/SKILL.md` with the
      universal rule: on any verdict other than `complete`, the runner **halts**, performs **no
      write-group-level re-dispatch**, and reports the journal in full per the write path's obligation.
      State the two independent reasons re-dispatch is forbidden: ambiguity is resolved by re-read never by
      retry (the write path's rule), and the halt path's `notes` append is **not idempotent**. **Verify:**
      transport-level retry classes are cited as the write path's and are not restated.
- [ ] 3.2 Write the **WRITE 0** rule: the epic is **not taken** and `/ptp:full` is **not invoked**; the
      round is **consumed** — task 8.1's `rounds:` carry-forward states the counting rule for an
      attempted-but-incomplete take, since "counting epics **started**" alone would leave this case outside
      the rule; the run halts rather than skipping
      to the next ready epic, because the transport is a shared resource so the next epic almost certainly
      fails identically and skipping would burn rounds silently and scatter stranded baselines. State that
      a stranded `runBaseline` on a `pending` entry is **inert** — WRITE 0 precedes `/ptp:full`, so no work
      was done — that it is deliberately **not** a stale entry, **not** gated, and **not** flagged, and
      that the next take overwrites it. **Verify:** the stale definition and the gate trigger are cited,
      and neither is amended.
- [ ] 3.3 State the **unreachable shape**: `in-progress` with a **null** `runBaseline` can never arise from
      WRITE 0, because `status` is dispatched last and only after `runBaseline` landed. **Verify:** the
      claim is derived from the write path's ordering, not asserted.
- [ ] 3.4 Write the **WRITE 1** rule — the core of the slice. On a non-`complete` WRITE 1 the runner
      **HALTS and does NOT dispatch WRITE 2**, leaving the entry `in-progress` with `runBaseline` **still
      set**. State why: that state **is** the stale-entry definition, so the entire recovery contract
      applies with **no new machinery**. State that WRITE 1 has **no commit stage**, so the
      status-commit invariant has nothing to defend there, and that this is a crash shape the
      `local-files` backend **cannot** produce. **Also split the two dispatch positions**: a failed `changeEpics` dispatch (the first) leaves **no id and
      no warning from this attempt**, so the report SHALL say no durable link landed and SHALL NOT report a
      lost-warning residual; a failed `attributionWarnings` dispatch after `changeEpics` landed leaves the
      durable link without its warnings and carries task 3.6's residual. The halt rule, the resulting stale
      shape, and the recovery path are identical for both. **Verify:** the rule is normative ("HALTS", "does NOT
      dispatch"), not advisory, the stale definition is cited rather than restated, and neither shape's
      report claims what the other's dispatch produced.
- [ ] 3.5 Write **how the shape reaches a resuming invocation**, naming the existing mechanisms and
      citing each — each labelled generic or dependency-scoped: the ready set holds `pending` entries only,
      so the entry is structurally un-takeable (**generic**);
      **blocked-predecessor starvation**'s required report content already prints the blocking entries
      **and their statuses** (***`dependencyTracking: true` only*** — its condition is unmet `dependsOn`
      edges, so it is **unreachable** on a GitHub-Projects backlog and SHALL be marked as such, never cited
      as an inherited surfacing there);
      **under-supply**'s existing clause refuses to call the backlog exhausted
      while an `in-progress` entry lingers and names it un-reconciled (**generic**, and therefore the
      **only** pre-existing report clause that fires on such a backend); `/ptp:backlog`'s stale-`in-progress`
      Attention flag (**generic**, cited not amended); `/ptp:backlog-edit` is the repair.
      Then state, rather than gloss, that those two reporting clauses are **not exhaustive over terminal
      states** — a resuming run with unrelated ready epics that exits on **rounds exhausted** (or on a
      store-write / store-defect halt) reaches neither, and the bucket contract puts a pre-existing
      `in-progress` entry *outside* the buckets — and add the **one backend-scoped report clause** that
      closes it: on **every** terminal state, the terminal report names any entry left `in-progress` that
      this invocation did not take, as un-reconciled, pointing at `/ptp:backlog-edit`. **Verify:** exactly
      **one** report clause is added and it is explicitly backend-scoped; **no** new terminal state,
      bucket, field, disposition, gate trigger, or ready-set rule is added; and the `local-files` report is
      unchanged. Everything else in the section is citations plus the requirement that the halting report
      says which clause will surface it. **Verify also:** the section states that on a
      `dependencyTracking: false` backend the added clause carries the whole surfacing burden alongside
      under-supply, because starvation cannot fire — and the halting report names **under-supply or the
      added listing**, never starvation, on such a backend.
- [ ] 3.6 Write the **residual**, explicitly scoped to the failed-`attributionWarnings` case only (task
      3.4's second dispatch position; on a failed `changeEpics` dispatch there is **no** residual, because
      no warning was ever recorded and nothing is skipped): reconciliation skips a recovered prefix already in
      `attributionWarnings`, so if the warning write was the one lost, the prefix is instead appended to
      `changeEpics` as `folder-diff-unconfirmed` — a lost **warning** reappearing as a **provisional
      claim**. State the mitigation (`disown` drops exactly the provisional ids) and require the halt
      report to name the prefixes the failed warning write was carrying. **Verify:** the residual is stated
      as a residual and not as an acceptable equivalence.
- [ ] 3.7 Write the **WRITE 2** rule: the partial state is always `in-progress` (`status` is the group's
      last dispatch), and **which** shape results depends on **which dispatch failed** — baseline clear
      landed → **null** baseline; baseline clear did not land → baseline **still set**, the ordinary stale
      shape recovered with no new machinery — with the `notes` line possibly appended in either case. State
      that the recovery machinery handles **both** shapes **unchanged**, and state each shape's handling
      separately rather than conflating them: the **null-baseline** shape is **not reconciled** (nothing to
      diff), the gate still applies on the entry's existing holdings, and every refusal states **no diff was
      possible**; the **baseline-still-set** shape *is* an ordinary stale entry, so reconciliation runs
      normally with a diff available and no such refusal wording arises. In both, because WRITE 1 landed
      the ids first, the gate fires on ids. **Verify:** the machinery is cited; no disposition, gate row,
      or availability-table row is restated; and no sentence claims the baseline-still-set shape has
      nothing to diff.
- [ ] 3.8 Add the **`never-yields-done` check** (a check, not a restatement): a partial write can never
      reach `done`, because `status` is the single last dispatch of its group, so `done` is either fully
      committed or never written. **Verify:** the check cites *recovery never yields `done`* and adds no
      rule to it.

## 4. Runner preconditions, terminal states, buckets, announcement

- [ ] 4.1 Rewrite `skills/ptp-backlog-run/SKILL.md` § *Preconditions* as a **five**-step list: 1
      `codex.mode` (unchanged text), 2 `rounds:` parse + residual refusal (unchanged text), 3 **resolve
      `backlog.system` and evaluate the preflight verdict** (new), 4 the `parallel` posture (unchanged
      text, renumbered), 5 the branch guard (unchanged text, renumbered). Update the closing sentence to
      "**all three** aborting preconditions — steps 1, 2, and 3 — precede the branch guard". **Also update
      every other place in the skill that counts them** — in particular the load-and-validate section's
      STOP-scoping paragraph, which today says "the two aborting preconditions run before the guard" — so no
      surviving sentence contradicts the five-step order; and state that a pre-guard refusal's
      "before any write to `openspec/backlog.json`" guarantee is read as **before any write to the resolved
      backlog store**, so it is not vacuous off the local path. Record the
      placement rationale: pure-argument refusals cost nothing and must precede any act touching the
      outside world; the `parallel` posture aborts nothing and stays adjacent to the guard. **Verify:**
      steps 1, 2, 4, and 5 are byte-identical to their pre-change text apart from the numbers.
- [ ] 4.2 Add the **verdict disposition table** to step 3: `not-applicable` → proceed, byte-identical to
      today; `ready` → proceed; `read-only` → **STOP**, because the runner's first act on a taken epic is a
      write; `unavailable` → **STOP** naming the `cause`; `misconfigured` → **STOP** naming the `cause` and
      the `missing` set. State that the verdict is resolved **once per invocation, never per epic** — the
      same discipline as the branch guard and the `parallel` posture — and that a backend degrading mid-run
      surfaces as a write failure or a store-defect halt, never as a re-preflight. **Verify:** the
      dispositions differ from `/ptp:backlog`'s read-only-may-proceed posture and the difference is stated
      as deliberate.
- [ ] 4.3 Add **`store-write halt`** to § *Terminal states*' table — trigger: a store write group returned
      a non-`complete` verdict; defect: no (a transport/concurrency failure, reported). Insert it at
      **rung 0** of the ladder, above `halted`, and record the reason: on a non-converged epic whose
      WRITE 2 failed, `halted`'s bucket row asserts the entry is **`blocked`** and it is **not** — it is
      still `in-progress` — so reporting `halted` would be false. Require its report to **also** name the
      non-convergence WRITE 2 was recording. **Also scope the convergence-decision section's sentence** that
      a non-converged epic *is marked `blocked` and halts the whole run*: off the local-files path that
      marking is what a **completed** WRITE 2 group records, and a group that does not complete leaves the
      entry `in-progress` and classifies as `store-write halt` — the halt itself, the convergence decision,
      and the all-or-nothing collapse being unchanged. Scope the section's own count sentences the way task 8.1
      scopes the spec's — six states on a store with an atomic whole-document write, seven without — so no
      unqualified "six" survives beside a seventh row. Add one **reachability** note to rung 4 — not a rule
      change: where the resolved backend declares `dependencyTracking: false`, both starvation conditions
      (each over *unmet `dependsOn` edges*) are **unreachable**, "the ready set is empty" and "no `pending`
      entries remain" are the same condition, and the rung therefore always resolves to **under-supply**.
      **Verify:** rungs 1–4 are unchanged in order and
      content, the reachability note removes no state from the set and rewords no condition, the table now
      has seven rows with the new one marked backend-scoped, and no surviving
      sentence claims an unqualified six-state set. **Also amend the skill's YAML frontmatter
      `description`**, which today reads "the six loop-terminal states" — it is the skill's discovery text
      and would otherwise contradict the body. Scope it the same way, adding no other frontmatter change.
- [ ] 4.4 Add `store-write halt`'s **required report content** to § *Required report content per state*, as
      a **three**-row per-write-group table (WRITE 0 / WRITE 1 / WRITE 2) carrying exactly the contents
      `design.md` § 4.2's table lists. State it is **additional to** the write path's journal obligation and
      never replaces it. Do **not** add a row for `/ptp:backlog-continue`'s `resume-done` write:
      `store-write halt` is a **loop**-terminal state and that command classifies none, so its failure
      report is task 5.7's and belongs to `ptp-backlog-continue` § *Report contract*. WRITE 1's row SHALL carry **which dispatch failed** (and so whether any durable link landed), and
      WRITE 2's row **which of task 3.7's two shapes resulted**; and the table SHALL state the
      **remaining-ready count's basis** for this state — the last successfully validated read, adjusted only
      by status changes the journal confirms were committed: **none from the failed group** (`status` is its
      last dispatch), but a **prior completed** group's does count, so on a WRITE-1 or WRITE-2 failure the
      epic taken this iteration is already excluded by its own completed WRITE 0 — labelled
      **stale** and never `unavailable`. **Verify:** the table
      has exactly three rows, each names the entry's resulting status and a repair path, WRITE 1's row names
      the residual of task 3.6 **as conditional on the failed dispatch**, and no continue-command report obligation appears in this skill.
- [ ] 4.5 Add the **`store-defect halt` relabel**: the `file-defect halt` rung, trigger, and name are
      unchanged, and the state is **reported** as `store-defect halt` whenever the resolved system is not
      `local-files`, its trigger then being the backend's own fatal-condition mapping. State that a rename
      was declined to avoid churning the state table, the report list, the command file, and the spec.
      **Verify:** both labels are **paired** in exactly one place per artifact — one section of the runner
      skill, and one requirement of the spec delta, every other mention naming only the applicable
      label — and are described as one rung; and the label off
      the local path is the literal `store-defect halt` rather than a described-but-unnamed "store-generic
      label" — two implementations must not be free to print different words for one rung.
- [ ] 4.5a Add the **file→store reading rule** wherever this slice carries pre-change text forward: in
      **each of the six MODIFIED spec requirements of task 8.1 whose pre-change text says *file*, names
      `openspec/backlog.json`, or names the whole-file IO protocol** (the terminal-state requirement, the
      terminal-report requirement, the load-and-validate gate, the recomputation rule, the two-write
      write-back protocol, and — in task 8.2 — both continue-side requirements), and in the corresponding
      runner-skill and continue-skill sections, one sentence
      stating that where the pre-change text says *file* it is read as *the resolved backlog store* off the
      local-files path — and, in the write-protocol and bare-flow requirements, that a durable *write* is
      read as a durable *write group*. The two **shape**-change requirements (the precondition order, the
      announcement) need no reading rule, since neither names the file. **Verify:** it generalizes a
      **noun** only — no condition, ordering, derivation, or
      report obligation is altered; the local-files reading is unchanged; and the remaining-ready-count
      derivation ("a last successfully validated read always exists, so the count is never unavailable")
      still holds when *file* is read as *store*.
- [ ] 4.6 Add **`take-failed`** to § *The terminal report*'s bucket table: meaning — the epic whose take
      write did not complete; entry status — unchanged `pending`; at most one per invocation; **mutually
      exclusive with `halted`**. Record why it fits none of the three existing buckets (not `processed` —
      no `/ptp:full` ran; not `halted` — that row asserts `blocked`; not `never-started` — a write **was**
      attempted). Add it to § *Nesting the per-slice reports* as a **fifth** row shape with no
      three-bucket output to nest, alongside `never-started`. State that a WRITE-1 or WRITE-2 failure keeps
      the epic in the **`halted`** bucket with the entry's **actual** status printed instead of the
      bucket's nominal `blocked`, **and widen that bucket's *meaning*** — backend-conditionally — to cover
      an epic whose post-`ptp-full` write group failed **whether or not its `/ptp:full` converged**, since
      the pre-change meaning "the epic whose `/ptp:full` did not converge" is simply false for a WRITE-1 or
      WRITE-2 failure on a converged epic; require such a row to print the convergence verdict so a
      converged epic is never hidden behind a halt label. Scope the section's own "exactly three buckets"
      sentence the way task
      8.1 scopes the spec's, so no unqualified three survives beside a fourth row. **Also amend the skill's
      YAML frontmatter `description`**, which today reads "the three-bucket terminal report" — scope it the
      same way, adding no other frontmatter change, and leave its `ptp-full-apply` per-slice three-bucket
      references alone (a different vocabulary, unaffected). **Verify:** no fabricated empty report is
      produced for a `take-failed` row, no surviving sentence claims an unqualified three-bucket set, and
      the frontmatter no longer contradicts the body.
- [ ] 4.7 Add a **sixth item** to § *The pre-run blast-radius announcement*: the resolved backlog system,
      and — when it is not `local-files` — that backlog status writes land on a **shared board,
      immediately, outside git, visible to the whole team**, and are **not undone by discarding the feature
      branch**. State that today's item 4 is true of the **code** and newly false of the **backlog**.
      Confirm it remains an **announcement, not a confirmation gate**, the existing judgment call being
      unaffected because scope is still bounded by the round cap and the ready set. **Verify:** items 1–5
      are byte-identical and the count is now six.
- [ ] 4.8 Amend § *Recomputation* by exactly two additions: **cost is reported, not capped** — the terminal
      report states the number of store reads performed, and **no caching is introduced**, because a
      mid-run hand edit is more likely on a board than on a file and re-reading is what catches it; and the
      **window widens** — "shrinks the window to a single iteration" becomes *a single iteration plus the
      duration of a write group*, since a group is many round trips, with the pre-write check narrowing it
      for the **merge-written collection fields** (named, not counted — `changeEpics`,
      `attributionWarnings`, `runBaseline` on a `dependencyTracking: false` backend) and `status`, and
      closing it for nothing. Add one **scoping sentence** to the rule's rationale, since the worked example
      is a dependency example: on a `dependencyTracking: true` backend recomputation is what **promotes**
      `BK-0002` when `BK-0001` reaches `done`; on a `dependencyTracking: false` one nothing is ever promoted
      (every `pending` entry is already in the ready set), and recomputation stays mandatory for two
      backend-agnostic reasons — the settled entry must leave the set, and a mid-run hand edit on a shared
      board must be picked up. **Verify:** nothing is
      removed from the section, the load-bearing `BK-0001`→`BK-0002` worked example is untouched and is
      marked as the `dependencyTracking: true` case, and no sentence lets a reader conclude the ready set is
      static and cacheable where dependencies are not tracked.
- [ ] 4.9 Add § **"Recovery: what is inherited whole, and what does not apply here"** to
      `skills/ptp-backlog-run/SKILL.md`, written as **two explicitly separated halves** rather than one
      inherited block:
      **(a) Generic, inherited whole, every backend** — a one-paragraph citation block naming the
      stale-`in-progress` definition, the change-prefix set,
      additive **change-folder** reconciliation, the gate, the availability table, the dispositions, *every
      settling edit clears `runBaseline`*, and *recovery never yields `done`* as `ptp-backlog`'s via
      `0041_02`, plus the
      statement that the change-prefix set is storage-independent because it describes the **repository**,
      so a board-backed backlog still snapshots and diffs **local change folders** and
      `diff = after \ runBaseline` remains a diff between identically-defined sets. State why these are
      generic: each keys on `status`, `runBaseline`, `changeEpics`, `attributionWarnings`, and local change
      folders — never on an edge.
      **(b) Dependency-scoped, and it does NOT apply where the backend declares `dependencyTracking: false`**
      — name the machinery that has no referent there: re-detecting or reconciling **dependency edges** on a
      resume or settling edit, settling `dependencyRejected`, writing or deleting a `dependencyEvidence`
      entry, the edge-edit settlement clauses, and the *satisfaction* consequence of an entry reaching
      `done`. The wording SHALL be **"does not apply"**, never "inherited unchanged". State the practical
      consequence: recovery on such a backend reconciles **change folders only**, and no implementer may add
      an edge-shaped reconciliation to "finish" a resume. Name the only
      Projects-specific facts: `runBaseline` is one serialized collection field, merge-written and
      therefore pre-write-checked, emptied as a field-value clear. **Verify:** the section is citations plus
      those three storage facts, with **zero** restated rules; the two halves are separately labelled; and
      no sentence cites edge reconciliation as inherited by a GitHub-Projects backlog.
- [ ] 4.10 Add to § *No fan-out* the **second, independent ground**: every concurrent epic would write the
      same board, with no locking and with the pre-write check explicitly not a lock. State the rule is
      unchanged and gains a ground, and re-state (as the existing text does) that "no fan-out" must not be
      misread as disabling per-epic `parallel.mode`. State the existing structural ground precisely: it
      failed on **two** counts — shared source, and dependency edges between epics — of which the **edge
      count has no referent** on a `dependencyTracking: false` backend, while the shared-source count is
      generic; so the prohibition is never weakened, because exactly the backend that loses the edge ground
      gains the shared-store one. State that the pre-change requirement's two-count ground is
      **scoped** in task 8.1's fan-out carry-forward (edge count `dependencyTracking: true`-only, shared-source
      count generic) rather than re-argued here. **Verify:** `ptp-parallel-fanout` is referenced and
      unmodified, and no sentence implies fan-out becomes safer where dependencies are not tracked.

## 5. `/ptp:backlog-continue` wiring

- [ ] 5.1 In `skills/ptp-backlog-continue/SKILL.md` § *Precondition order*, insert the backend resolution
      + preflight gate as **step 2**, before the read and target selection, renumbering the read/select
      step to 3 and the branch guard to 4. Record why the gate precedes selection: a command that provably
      cannot write should not select a target and thereby imply it might act. Reuse task 4.2's disposition
      table **by citation**, not by copying it. **Verify:** the "both aborting preconditions precede the
      branch guard" sentence becomes "all three", and steps 1, 3, and 4 are otherwise byte-identical.
- [ ] 5.2 In § *The transition, and only then*, add the **stage mapping** for the row-8 write: payload =
      the `runBaseline` clear (normally `skipped-identical`) and `updatedAt`; commit = `status: done`.
      State that guard 4 **owns** the write shape and that this adds only the dispatch mapping. **Verify:**
      guard 4 is cited and its four numbered steps are not restated.
- [ ] 5.2a Add one **provenance sentence** about how the candidate reached `blocked`, so no reader imports a
      dependency path: on a backend declaring `dependencyTracking: false`, **nothing sets an entry to
      `blocked` through a dependency-rejection mechanism, because there are no rejections** —
      `dependencyRejected` is not tracked and no edge is ever proposed, accepted, or refused. `blocked` is
      reached only through the **backend-agnostic** means the transition table defines, of which the runner's
      own WRITE 2 non-convergence settle is the one this epic exercises. **Verify:** the sentence is
      provenance only — the candidate predicate, guard 4's write shape, and the retry shape are unchanged and
      cited — and no artifact of this slice describes dependency-based blocking as the usual route to
      `blocked` on such a backend.
- [ ] 5.3 Add the **retain-by-planning-no-write** clarification: guard 4's *retain `changeEpics` exactly
      as-is* means **plan no write for that field**, so it never appears in the journal, can never be a
      `failed` row, and needs no pre-write check. State the payoff: the candidate predicate (`blocked` +
      non-empty `changeEpics`) therefore **survives every partial failure** of this write. **Verify:** the
      payoff sentence is present, because it is what makes task 5.4 valid.
- [ ] 5.4 Add the **partial-write recovery** paragraph: a non-`complete` row-8 write leaves the entry
      `blocked` with `changeEpics` intact, which is **exactly what guard 4 already prescribes** when a
      prefix fails to settle; recovery is the command's own § *Retry shape* — a later **bare**
      re-invocation re-selects the same candidate, finds every prefix absent (step 1 skips and notes them),
      and reaches the write again, where the baseline clear re-dispatches as `skipped-identical`.
      **Verify:** § *Retry shape* is cited, not rewritten, and no new flow is added.
- [ ] 5.5 Map the mandated pre-write step — *"re-read and re-validate and re-confirm the target is still
      `blocked` with the same `changeEpics`"* — onto the write path's two re-reads: the pre-dispatch
      snapshot is the re-read-and-re-confirm, and the pre-write field check covers `status` and
      `runBaseline`; `changeEpics` needs no check because no write is planned for it. **Verify:** the
      mapping cites both re-reads by the write path's names.
- [ ] 5.6 Add one **hard rule** to § *Hard rules*: **never report the epic as finished on a
      non-`complete` row-8 write** — guard 4 permits `done` only as this invocation's own result, and an
      uncommitted-partial write has not produced it. **Verify:** the rule is added to the existing list
      without reordering or rewording any existing rule.
- [ ] 5.7 Add to § *Report contract* shape 2 (bare flow, partial) that a non-`complete` row-8 write is
      reported with its verdict, its journal, the entry's status (`blocked`), and the statement that a
      later bare re-invocation converges. State that the **issue-text flow is untouched** by this slice
      except through the step-2 preflight gate, because it writes no backlog entry at all. **Verify:**
      shapes 1, 3, and 4 are unchanged.

## 6. Command files

- [ ] 6.1 Modify `commands/backlog-run.md`: the precondition list becomes five steps with the preflight
      gate as step 3, and the terminal-state and bucket lists gain `store-write halt`, the
      `store-defect halt` relabel, and `take-failed` — each as a **citation** to
      `skills/ptp-backlog-run/SKILL.md`. **Verify:** `git diff` touches only the precondition list, the
      terminal-state/bucket mentions, and the announcement mention; the argument grammar, the `rounds:`
      section, the unwrapped-outer-session contract, the residual-argument refusal, and the autonomy rules
      are byte-identical.
- [ ] 6.2 Modify `commands/backlog-continue.md`: the precondition list gains the preflight gate as step 2.
      **Verify:** `git diff` touches only that list and its pointer; the invocation-shape split, target
      selection, both flows, and the hard rules are byte-identical.
- [ ] 6.3 Confirm neither command file **restates** the stage mapping, the pre-write check, the journal,
      the recovery machinery, or the transition table. **Verify:** each mention is a citation to its owning
      skill.

## 7. The one clause in `ptp-backlog`, README, version

- [ ] 7.1 In `skills/ptp-backlog/SKILL.md` § *The hand-edited entry — `in-progress` with a null
      `runBaseline`*, scope the sentence "Only a hand edit can produce this state" to backends **with** an
      atomic whole-document write, adding that on a backend without one an **interrupted settle write**
      produces it too, and pointing at `skills/ptp-backlog-run/SKILL.md` for the producer. **Verify:**
      `git diff skills/ptp-backlog/SKILL.md` is exactly this one clause; the gate's trigger enumeration,
      the reconciliation steps, the availability table, the disposition outcomes, the combining table,
      guards 1–4, and the transition table are byte-identical.
- [ ] 7.2 Update `README.md`'s quick-reference lines for `/ptp:backlog-run` and `/ptp:backlog-continue` to
      mention that both refuse under an unusable backlog backend, **and correct the command-catalog entry's
      "in dependency order" to the resolved backend's ready-set order** (dependency order named as the
      dependency-tracking case only — task 8.1's README carry-forward is the normative statement), and bump the patch version in
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`. **Verify:** both manifests carry
      the identical new version and no other README section changes.

## 8. Spec deltas and verification

- [ ] 8.1 Write `specs/backlog-run/spec.md`: `## MODIFIED Requirements` for **twelve** requirements,
      carrying every unchanged clause of each forward verbatim — *Outer-session preconditions run in a
      fixed order with one branch guard* (five steps, all three aborting ones before the guard, the verdict
      dispositions); *The pre-run blast-radius announcement* (six items); and the two **closed-count
      enumerations** an ADDED-only delta would leave self-contradictory: *Loop-terminal states are
      classified and reported distinctly* (its "exactly one of the **six** states", its "every artifact
      that enumerates them SHALL enumerate all six" instruction, and `halted`'s unqualified "full stop"
      ladder priority all become backend-conditional, and the table gains a `store-write halt` row marked
      backend-scoped) and *The terminal report uses backlog-level buckets with per-slice reports nested
      verbatim* (its "exactly three buckets" becomes backend-conditional, the table gains a `take-failed`
      row marked backend-scoped, and the `halted` row's `blocked` entry-status cell is qualified); **plus
      the eight store-genericity / consequence carry-forwards**, each of whose pre-change text is
      **unconditionally** false after this change and therefore cannot be repaired by an ADDED requirement:
      *The backlog is loaded and validated before any epic runs* (file→store reading rule; the stricter
      posture's `dependsOn`-graph justification marked `dependencyTracking: true`-only with the posture
      itself unchanged; and its literal "**two** aborting preconditions" corrected to three), *The ready
      set is recomputed after every epic* (file→store reading rule; the `BK-0001`→`BK-0002` promotion
      example marked the `dependencyTracking: true` case; and the whole-file no-locking window sentence made
      backend-conditional, pointing at the ADDED recomputation requirement that owns the widening), *Per-epic
      execution uses a two-write status write-back protocol* (file→store **and** write→write-**group**
      reading rules; WRITE 0's "in the **same** write", WRITE 2's terminal-status clause, and the
      one-write scenario each made backend-conditional, with the dispatch mapping left to the ADDED
      requirement), *Non-convergence halts the whole run* (its unconditional "a non-converged epic
      SHALL be marked `blocked`" made conditional on the settle write **group completing**, with the halt
      itself unchanged and `store-write halt` left to the ADDED requirement), *The `rounds:{count}`
      per-invocation token* (delta 4's "counting epics **started**" extended, backend-scoped, to an
      attempted-but-incomplete take — otherwise a dispatched take write reports zero rounds consumed — and
      its pre-guard guarantee read as the resolved store), and *Fan-out across backlog epics is forbidden*
      (its structural ground split into a **generic** shared-source count and a `dependencyTracking: true`-only
      dependency-edge count, with the shared-store ground left to the ADDED requirement), and *Ready-set
      computation and ordering are consumed from `ptp-backlog`, never redefined* (its antichain reading note
      marked `dependencyTracking: true`-only and vacuous-not-wrong elsewhere, with the never-redefine
      obligation and the no-extra-sort rule unchanged on both paths), and *The runner is documented in the
      README* (obligation 1's "in dependency order" read as the resolved backend's ready-set order, every
      other obligation and the manifest rule unchanged).
      Within the two closed-count carry-forwards, also scope every retained "marks the epic `blocked`"
      clause — the absent/empty-report paragraphs and the plan-convergence-STOP paragraph — to a
      **completed** WRITE 2 group, and likewise the write-protocol carry-forward's `notes`-append sentence
      and its non-converged-epic scenario. **The
      carry-forward SHALL add nothing else** — every substantive rule about the new state and the new
      bucket stays in the ADDED requirements, so neither is defined twice. Then `## ADDED Requirements`,
      backend-scoped, for: the **store-noun reading rule** — every pre-change mention of
      `openspec/backlog.json`, *the backlog file*, or *backlog file IO* in a requirement this delta does not
      carry forward is read as the **resolved backlog store**, covering **obligations as well as
      guarantees**: both the "before any write" / "nothing was written" guarantees and the
      unwrapped-outer-session requirement's obligation that **all** backlog IO happen in the outer session,
      so neither goes vacuous off the local path (a scope-preserving generalization that changes no
      condition, refusal, ordering, or IO level); the
      per-write-point stage mapping; the halt-before-WRITE-2 rule and its resuming-invocation surfacing;
      the WRITE-0 and WRITE-2 partial shapes including the backend-scoped hand-edit provenance clause;
      `store-write halt` at rung 0 with its report content; `take-failed`; the `store-defect halt` relabel;
      the recomputation cost and window amendments; the recovery split (generic half inherited whole,
      dependency-scoped half declared inapplicable) + the no-fan-out
      confirmation; **and the dependency-scoping requirement** — where the resolved backend declares
      `dependencyTracking: false`, the take step is the next `pending` entry in ascending `BK-NNNN` order,
      detection has no referent, both starvation states are unreachable so the empty-ready-set rung resolves
      to under-supply, edge reconciliation does not apply, and WRITE 0/1/2 are unaffected. **Verify:** every requirement carries at least one `#### Scenario:` and every
      requirement's **first line** contains SHALL or SHALL NOT — the validator inspects only the opening
      line, so no SHALL may be wrapped onto line 2. **Verify also:** the MODIFIED section holds exactly
      **twelve** `### Requirement:` headings, and each carry-forward that touches the new state or the new bucket carries **only** its existence,
      position/status and one-line condition — the reason it outranks `halted`, its report content, and its
      bucket-fit argument staying in the ADDED requirements — and no sentence in the merged reading asserts a closed count
      (six states, three buckets), a `blocked`-only `halted` entry status, a write to
      `openspec/backlog.json` or through the whole-file IO protocol, a single durable **write** per write
      point, a consumed `dependsOn` graph, **two** aborting preconditions, or an unconditional `blocked`
      marking on non-convergence — each without its backend condition or reading rule.
- [ ] 8.2 Write `specs/backlog-continue/spec.md`: `## MODIFIED Requirements` for **two** requirements:
      *`/ptp:backlog-continue` identifies the single halted epic without guessing* (store-generic read
      through the resolved backend plus the preflight gate before selection, every other clause carried
      forward verbatim) and *A bare invocation finishes the halted epic end-to-end* (the row-8 transition's
      "in one write" read as **one write group** off the local-files path, with the prefix loop, its five
      steps, the only-once-every-prefix-archived condition, and the remains-`blocked` outcome carried
      forward verbatim); then `## ADDED Requirements` for the row-8 stage mapping, retain-by-planning-no-
      write, the partial-write retry recovery, the pre-write mapping, the never-report-finished hard
      rule, **and the `blocked`-provenance clause** — where the backend declares
      `dependencyTracking: false`, nothing sets an entry to `blocked` through a dependency rejection, so the
      candidate arrives there only through the backend-agnostic transitions (the runner's WRITE 2
      non-convergence settle being the one this epic exercises), with the candidate predicate and guard 4
      unchanged. **Verify:** same SHALL-on-the-first-line rule; the candidate predicate and the zero/one/many
      outcomes are carried forward unchanged.
- [ ] 8.3 **Desk-simulate the runner's three write groups — mandatory.** For each of WRITE 0, WRITE 1, and
      WRITE 2 (both the converged and the non-converged variant), inject a failure at **each** dispatch
      position and write out: the journal rows with outcomes, the terminal verdict, the resulting `status`,
      whether `runBaseline` is set or cleared, the loop-terminal state, the backlog-level bucket, and the
      repair path. **Verify, case by case:** no case yields `done` or `blocked` from a non-`complete`
      group; **no** case yields `committed-partial`; a WRITE-0 failure yields `take-failed` with a
      `pending` entry; a WRITE-1 failure yields `store-write halt` with the entry `in-progress` **and the
      baseline still set** and WRITE 2 **not dispatched** — walked **twice**, once with the `changeEpics`
      dispatch failing (no id, no warning, **no** residual reported) and once with `attributionWarnings`
      failing after the link landed (residual reported); a WRITE-2 failure yields `store-write halt` with
      the entry `in-progress` and the baseline **cleared or still set according to the dispatch
      position** (a failure at the clear itself leaves it set — walk both), and its report also names the convergence
      verdict. Record every walk-through in the task report.
- [ ] 8.4 **Desk-simulate the resuming invocation — mandatory.** Starting from task 8.3's WRITE-1 partial
      state, run a fresh `/ptp:backlog-run` on desk in these variants: (i) **on a `local-files`
      (`dependencyTracking: true`) backlog**, a dependent `pending` entry exists,
      (ii) no `pending` entry remains. Variant (i) is **`dependencyTracking: true`-only and SHALL be walked
      as such**: on a GitHub-Projects backlog it is **not reproducible**, because there are no edges, every
      `pending` entry is ready, and starvation cannot fire — record that non-reproducibility explicitly
      rather than silently walking a case the backend cannot reach. **Verify:** (i) classifies as
      **blocked-predecessor starvation** and
      the report names the entry **and its `in-progress` status**; (ii) classifies as **under-supply** and
      the report names the entry as **un-reconciled** and points at `/ptp:backlog-edit` rather than calling
      the backlog exhausted; and in **neither** variant is the entry taken or re-run. Then walk
      `/ptp:backlog-edit` over it and confirm the gate fires on the landed `changeEpics` id and that the
      lost warning's prefix surfaces as a `folder-diff-unconfirmed` id which `disown` would drop. Add a
      **third** variant (iii): unrelated `pending` epics exist and the resuming run consumes its round cap.
      **Verify:** (iii) classifies as **rounds exhausted** — neither starvation clause fires — and the
      report *still* names the lingering entry as un-reconciled, via task 3.5's added clause; and that on
      `backlog.system` unset the same walk produces today's report with no such listing. Add a **fourth**
      variant (iv): the **same board-backed** backlog with one unrelated `pending` entry and **no** round cap
      pressure. **Verify:** the runner takes that `pending` entry — selected as the next id in **ascending
      order**, with no dependency filtering — the lingering `in-progress` entry is never taken, no starvation
      state is reachable, and the added un-reconciled listing is the clause that names it. Record in the task
      report that on this backend the lingering entry blocks **nothing**, which is precisely why the listing
      prints on every rung.
- [ ] 8.5 **Desk-simulate the continue write — mandatory.** Inject a failure at each dispatch of the row-8
      write after every prefix has archived. **Verify:** the entry stays `blocked` with `changeEpics`
      intact; the candidate predicate still holds; a later bare re-invocation re-selects it, skips every
      absent prefix, and reaches the write with the baseline clear reporting `skipped-identical`; and no
      case reports the epic as finished.
- [ ] 8.6 **Local-files non-regression walk.** Walk both commands end to end with `backlog.system` unset.
      **Verify:** the preflight resolves `not-applicable` and proceeds; every new rule is inert; the
      terminal-state ladder behaves as its pre-change six-row form; the announcement's sixth item states
      the system and adds no board consequence; and **no behavior** differs from the pre-change contract —
      the sixth announcement item being the single permitted **output** difference, per the global
      constraint, and every other line of both commands' output being unchanged.
- [ ] 8.7 **Uniqueness sweep.** `grep -rn` the repository for the stale-`in-progress` definition, the
      change-prefix-set formula, the availability-table rows, the disposition outcomes, guard names, and
      the ready-set predicate. **Scope of the sweep, stated so it cannot be over-read:** the
      "exactly one" test runs over `skills/**` and `commands/**` only. The **spec deltas** are the
      normative statement of this slice's own new rules and `design.md` is their rationale, so a rule
      appearing in a spec delta **and** in its owning skill **and** in `design.md` is the intended shape,
      not a violation — the sweep is looking for a rule copied into a *second skill or command file*, and
      for an *inherited* contract restated instead of cited. **Verify:** each inherited item resolves to
      `skills/ptp-backlog/SKILL.md` (or the backend skill `0041_02` split it into) plus citations only —
      no restated copy in any skill or command file this slice touches. Also confirm the stage-mapping
      table, the halt rules, `store-write halt`, and `take-failed` each appear in exactly **one** skill
      (plus citations elsewhere), with the continue-side resume-write rules in `ptp-backlog-continue` and
      the runner-side rules in `ptp-backlog-run`, neither leaking into the other.
- [ ] 8.7a **Dependency-claim sweep.** `grep -rn` this slice's own output — both skills' new sections, both
      command files' changed lines, and both spec deltas — for `dependsOn`, `dependencyEvidence`,
      `dependencyRejected`, `starvation`, `predecessor`, `topolog`, `promote`, and `satisfies`. **Verify:**
      every hit is either (a) explicitly marked `dependencyTracking: true`-only / `local-files`-only, or
      (b) an explicit statement that the concept does **not** apply where the backend declares
      `dependencyTracking: false`. **No** hit asserts that a GitHub-Projects-backed backlog has edges, that
      the runner filters its take by a dependency graph there, that a starvation state can fire there, or
      that dependency-based blocking is how an entry reaches `blocked` there. Any unmarked hit is a defect to
      fix in place, not to report. **One exclusion, stated so the sweep cannot be turned against the
      carry-forwards:** text carried forward **verbatim** inside a MODIFIED requirement (the starvation
      conditions and their `dependsOn` reachability argument, the promotion worked example) is **not** an
      unmarked hit and SHALL NOT be rewritten — its scope is supplied by the requirement's own reading
      rule or backend condition plus the ADDED no-dependency requirement, which is where the reachability
      statement lives. The sweep targets **new** sentences this slice authors.
- [ ] 8.8 Run `npx -y openspec validate 0041_06_github-projects-runner-wiring --strict`. **Verify:**
      passes. Fix validation errors without changing direction; if a fix would change direction, report it
      instead.
