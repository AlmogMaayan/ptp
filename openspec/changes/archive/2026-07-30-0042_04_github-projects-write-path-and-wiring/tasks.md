# Tasks — 0042_04_github-projects-write-path-and-wiring

> **For agentic workers:** use `superpowers:subagent-driven-development` or
> `superpowers:executing-plans` to work this plan task by task.

**Goal:** ship the GitHub-Projects backlog's **write contract** — the deterministic ordered write
sequence with `status` last, the status-commit invariant that replaces atomicity, the re-read rules,
the write journal with its exhaustive outcomes and terminal verdicts, fail-stop with no compensating
writes, the ambiguous-create scan and the orphan refusal — and wire every writer that consumes it:
`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue`. Settle the
`runBaseline`-clear dispatch order, name the residual it accepts, and give that residual a detection
rule and a report obligation. This slice is the last of epic 0042's four, and it closes the epic
**subject to task 1.4b's blocking gate** — which is expected to fire, and whose repair belongs to a
sibling-owning change rather than to this plan. No task report may claim the epic is closed while that
gate stands.

**Architecture:** one **new** prose skill, `ptp-backlog-write`, is the single source of truth for how
a backlog write is dispatched and what a partial failure means. `ptp-backlog` keeps owning *what the
store holds* and *which transitions are legal*; `ptp-backlog-run` and `ptp-backlog-continue` gain
their write-group wiring; four command files each change **one** persistence/precondition step. **Four**
spec deltas: `backlog`, `backlog-run`, `backlog-continue`, and `backlog-github-projects` (which retires
`0042_03`'s *while the write path is unshipped* refusal, that slice having bound its successor to **amend**
that requirement rather than duplicate it).

**Tech stack:** Markdown skill/command contracts in a Claude Code plugin. **No code and no test runner
exists in this repository** — every task's gate is an explicit **Verify:** check, plus tasks 11.1–11.5,
which are mandatory desk-simulations whose walk-throughs are written into the task report, and task
11.8, the final validation.

## Global constraints

- **The store is non-atomic, full stop.** There is **no** dual-backend model: no `local-files`, no
  store abstraction, no backend registry, no capability flags, no `atomic: true|false` declaration,
  and no `dependencyTracking` flag. Every rule this slice writes is **unconditional**. No requirement
  is "backend-scoped", carries a "reading rule", or is made conditional on a resolved system.
- **The ordered write sequence is *the* write contract**, never an exception to an atomic one. No
  sentence in this slice's output may describe it as a substitute, a fallback, a degraded mode, or an
  exception granted by a declaration.
- **No dependency concept is re-introduced, in any form.** `dependsOn`, `dependencyEvidence`,
  `dependencyRejected`, dependency detection, the graph problem codes, and the topological ready set
  were deleted by `0042_01`. This slice writes **no** edge, **no** evidence entry, **no** rejection,
  **no** detection invocation, **no** dependency-graph filter in the take step, and **no** starvation
  reasoning. Nothing here compensates for their absence.
- **Never restate an inherited contract.** The schema and its canonical field order, the id-allocation
  rule, the validator and its problem codes, writer eligibility, the ready set and its order, the
  status transition table and its guards, the stale-`in-progress` definition, the change-prefix set,
  change-folder reconciliation, the gate, the availability table, the dispositions, *recovery never
  yields `done`*, the field mapping, and the read path are **cited**, never copied.
- **The change-folder machinery is untouched.** `runBaseline`, the change-prefix set, and
  reconciliation describe **local change folders under `openspec/changes/`**, not the store. Moving
  the backlog to a board changes none of it, and no task here amends any of it.
- **No compensating write exists anywhere.** No rollback, no undo, no delete-on-failure, no
  best-effort repair write. The backlog ships no delete operation and this slice does not smuggle one
  in through the error path.
- **No new schema field, no new config key, no new command, and no new per-invocation token.**
- **Autonomous commands.** No clarifying questions, no `AskUserQuestion`, no approval pauses.
- Do **not** commit, push, or archive.

---

## 1. Preconditions (STOP-gated — three sibling contracts must line up)

- [x] 1.1 Read `skills/ptp-backlog/SKILL.md` **as `0042_01` and `0042_03` left it** and locate, by
      quoting them: § *Schema* with its canonical field order, § *IO protocol*, § *Id allocation*,
      § *Validation* with its problem codes and § *Writer eligibility*, § *Status transitions and
      their guards* with every surviving guard, and § *Recovery and reconciliation* with the stale
      definition, the change-prefix set, the gate, the availability table, and the disposition
      outcomes. **Verify:** all six resolve to real text. If any does not, **STOP** — every rule in
      this plan is either an amendment to one of them or a citation of one.
- [x] 1.2 In that same read, record the **canonical field order** verbatim and confirm it places
      `changeEpics` **before** `attributionWarnings` **before** `runBaseline`. **Verify:** it does. If
      it does not, **STOP and report** — § 3's information-losslessness ground and task 4.4's
      confirmed-not-excepted claim both rest on that order, and a different order changes the
      `runBaseline` decision's justification rather than merely its wording. **Also record where
      `notes` sits.** As `0042_01` left the schema the order is `id`, `title`, `description`, `status`,
      `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`, `updatedAt`, `notes` — so
      `notes` is **ordered after** the baseline clear **in row order**, and no artifact of this slice may
      describe the clear as *last among the payload writes*. Under the landed carrier mapping `notes`
      shares the **body** with the clear, so it **co-lands**, and no artifact may describe it as dispatched
      after the clear in time either. If the recorded order differs, adopt **it** and
      correct every dispatch-order listing in this slice's output to match.
- [x] 1.3 Confirm `0042_02` landed: the `backlog.*` config keys it owns, the tool namespace, and the
      **capability preflight** with its verdict record. Confirm the preflight verdict is obtainable in
      the outer session **without performing a store read**. **Verify:** both hold, and record the
      verdict vocabulary verbatim for tasks 7.1 and 7.2. If the preflight is coupled to the first
      store read, **STOP and report — unconditionally**: tasks 7.1, 7.2, 8.3, 8.4, 10.2, and 10.3 all
      author normative text placing the gate **before** the branch guard and before any read, and they
      must move together. Do not restate the preflight algorithm and do not apply any part of a
      resolution in this run.
- [x] 1.4 Confirm `0042_03` landed: the **field mapping**, the membership rule, id allocation, the
      problem codes, and the **read path**. Record, verbatim, (a) which entry fields have writable
      board carriers, (b) which are carried inside the created item's **title/body**, and (c) which are
      **board-owned stamps with no writable carrier**. **Verify:** every one of the surviving schema
      fields falls into exactly one of those three buckets and none is unaccounted for. If the mapping
      is absent, **STOP** — this slice consumes it and defines none of it.
      **Additionally record the full carrier partition — which fields share a writable carrier with which
      others — because the dispatch model depends on it and the plan assumes a specific answer.** As
      `0042_03` landed it the mapping is *ten entry fields on six carriers*, with `description`,
      `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` **all on the item body** (the last
      four inside its metadata block). **Verify:** the recorded partition matches. If it does, tasks 8.4
      and 8.5's two-dispatch WRITE-1 split is **unreachable through that carrier** and must be written as
      a **conditional** rather than a live residual; if the landed partition differs, adopt **it**, record
      the correction, and re-check every task that reasons about one field landing while another does not.
- [x] 1.4a Record `0042_03`'s **degraded-scope** contract verbatim — the state in which the transport can
      enumerate board items but **cannot return archived ones**. **Verify:** it raises no problem code, the
      read still proceeds, and it withholds exactly two things — **id allocation** and the **ready set**.
      Record both. If it withholds a different set, adopt **its** set and re-derive the writer dispositions
      of tasks 3.1a and 8.8a from it, since those are derived from what is withheld and from nothing else.
      **Also record how the state is established, because it is not what a naive reading assumes:**
      `0042_03` establishes archive reachability **only** from the capability preflight's **record**,
      **only** where that record publishes it as a capability fact, and **never** by inference from the
      result set. What cannot express the state is the preflight **verdict** vocabulary, so it cannot be
      folded into task 1.3's verdict handling — but the **record** is precisely where it is established,
      and no artifact of this slice may say the preflight cannot observe it or that a writer meets it only
      in the snapshot. **`0042_02`'s record now publishes this fact** (`archiveReachable`, added by
      amendment) — re-read its current shape rather than assuming the field set task 1.4b's stale note
      once described.
- [x] 1.4b **STOP-gate on whether degraded scope is the *standing* state.** Task 1.4a's dispositions make
      `/ptp:backlog-add` and `/ptp:backlog-run` refuse whenever the read degrades. Determine, from
      `0042_02`'s CURRENT landed **preflight record** (re-read it now — do not trust any prior note in
      this plan), whether that record publishes an **archive-reachability fact**. **Verify:** it does.
      **As of this slice's own review it did NOT, and this gate was expected to FIRE — that gap has
      since been closed by an amendment to `0042_02`**, which added a seventh record field
      `archiveReachable: true | false | "unknown"`, established once during preflight (fail-closed:
      `false` is the default; `true` only where an explicit include-archived affordance is present). So
      the expected result of this gate **at apply time is that it resolves**, not fires — but this task
      exists precisely so that expectation is checked against the real file rather than assumed. If,
      contrary to expectation, `0042_02`'s record still does not publish the fact when you actually check
      it: **STOP and report** — degraded scope would be the permanent condition rather than a conditional
      one, the two dispositions would fire on **every** invocation, and this slice would ship a write path
      for `/ptp:backlog-add` and `/ptp:backlog-run` that can never execute. That would be a cross-slice
      defect to surface, **not** to resolve here by weakening the withholding: the withholding is
      `0042_03`'s and exists to stop an id being minted over a partial id space. Do **not** gate on
      whether the transport can in fact return archived items — `0042_03` forbids inferring reachability
      from the result set, so that question cannot settle this one.
      **What a STOP would mean for the rest of this plan, stated here so the plan is not
      self-contradictory (only relevant if the gate actually fires, contrary to expectation):** the slice
      **cannot be completed as planned**, and no later task may be treated as discharging it. The repair
      would belong to a change that owns `0042_02`'s preflight record or one that owns `0042_03`
      (revising the withholding) — **neither is this change**. Report the blocker, then **either** halt
      the whole plan pending that change, **or**, only if the user explicitly directs it, proceed through
      the remaining tasks with the two dispositions recorded as **blocked-on-a-sibling** rather than as
      shipped behavior — in which case task 11.8's final verification SHALL report the slice as
      **incomplete**, and no report may claim epic 0042 is closed. `/ptp:backlog-edit` and
      `/ptp:backlog-continue` are unaffected by this gate either way, as is every task outside 3.1a and
      8.8a: the write contract, the journal, the verdicts, and the `runBaseline` decision are all
      independent of archive reachability.
- [x] 3.1a State the **degraded-scope dispositions** in `skills/ptp-backlog-write/SKILL.md`, derived from
      task 1.4a's record by the single rule **a writer refuses iff it consumes something withheld**:
      `/ptp:backlog-add` **refuses** (it allocates an id; minting one over a partial id space is the reuse
      the withholding exists to prevent); `/ptp:backlog-run` **refuses at the top of the iteration** (it
      consumes the ready set) and a withheld ready set is **NOT** an empty one; `/ptp:backlog-edit` and
      `/ptp:backlog-continue` **proceed**, consuming neither. Each refusal names archived unreachability as
      the cause. **Verify:** the table is derived from the withheld set rather than enumerated by taste, and
      no writer is given a degraded *write* path.
- [x] 1.5 From task 1.4's record, confirm **`status` has its own independently writable board field**
      and is **not** carried in the item's title or body. **Verify:** it does. If it does not, **STOP
      and report** — the commit stage cannot exist as a separate dispatch, and the whole write contract
      is undefined without it.
- [x] 1.6 Confirm that **creating an item does not populate the mapped `status` field** — no
      single-select default, no project automation that stamps `Status` on add. **Verify:** it does
      not. If it can, **STOP and report** — creation would itself publish a state, the commit stage
      would no longer be the commit point, and a default parsing as `pending` would place an
      incomplete entry in the ready set before its payload landed, which no later stage can undo.
- [x] 1.6a **STOP-gate the body carrier's writability, per content type.** The verified backend facts of
      task 2.2 establish a **one-custom-field-value** update, a **create** taking `--title`/`--body`, and a
      one-field-value GraphQL mutation — **none of which is a path to update an EXISTING item's title or
      body**. The body carries five of the ten fields, including all three merge-written collections, so
      `/ptp:backlog-edit`'s `description`/`notes` edits and **all three** runner write points depend on it.
      The membership rule admits **draft issues, issues, and pull requests** alike, and they are not one
      case: a draft issue's title/body belong to the project item, while an issue's or PR's belong to the
      **underlying issue or PR**, outside the board. **Verify:** a body-update path exists, and record it
      **per content type**. If it does **not** exist for a content type, **STOP and report**, then apply
      disposition 1 — an entry of that type is **not writer-eligible**: every writer refuses it naming the
      content type and the missing mutation, the runner does not take it, and **no fallback is invented**.
      If it exists but mutates the **underlying issue or PR**, apply disposition 2 — the consequence is
      added to task 8.15's blast-radius announcement, because "writes land on a shared board" understates
      editing a real pull request's body. Do not weaken any refusal to make a write path fit.
- [x] 1.7 Confirm the surviving **loop-terminal state set** in `skills/ptp-backlog-run/SKILL.md` and
      `openspec/specs/backlog-run/spec.md` after `0042_01`. **Verify:** neither
      `blocked-predecessor starvation` nor `structural starvation` survives (both are defined over
      unmet `dependsOn` edges), and record the exact surviving count and names. Tasks 6.3 and 10.2 are
      written against that count; if `0042_01` left a different set, adopt **its** set and record the
      correction rather than asserting this plan's assumed one.
- [x] 1.8 Confirm the surviving **backlog-level bucket** set and the surviving **guards** of the
      transition table. **Verify:** the buckets are `processed` / `halted` / `never-started`, and
      record which guards survive `0042_01` (in particular whether the `cancelled` → `pending`
      inversion refusal survives, being defined over dependents). Tasks 5.4 and 6.4 cite "the guards as
      they stand" and restate none, so they are correct either way — but the record is needed so the
      desk-simulations of task 9.2 walk the real set.

## 2. The new skill — scaffold and the ordered write sequence

- [x] 2.1 Create `skills/ptp-backlog-write/SKILL.md` with YAML frontmatter (`name`, `description`)
      following the established prose-contract pattern of `ptp-branch-guard`, `ptp-codex-mode`, and
      `ptp-agent-roles`. The `description` states that the skill owns the deterministic ordered write
      sequence, the status-commit invariant, the two re-read rules, the write journal with its
      outcomes and terminal verdicts, fail-stop with no compensating writes, the ambiguous-create scan,
      and the orphan refusal — and that it delegates the schema, the transition table, the guards, the
      validator, writer eligibility, and the recovery machinery to `ptp-backlog`, the field mapping and
      the read path to `0042_03`'s read contract, and transport to `0042_02`'s tool namespace. Write a
      § *Purpose* stating it is a **pure prose contract**: it states obligations, performs none of
      them, reads nothing on its own, writes nothing, and edits nothing. **Verify:** the frontmatter
      `description` names every rule the body owns and claims no rule the body does not.
- [x] 2.2 Add § **"The constraint"**: `gh project item-edit` updates **exactly one field value per
      invocation**; `item-create` takes only `--title` and `--body`; GraphQL sets one field of one item
      per mutation and root mutation fields execute **serially with no transaction and no rollback**.
      Conclude: **there is no whole-document write at any layer under any client**, so a write is
      necessarily many dispatches. **Verify:** the three facts are stated as verified backend facts,
      and the conclusion is drawn as a consequence rather than asserted.
- [x] 2.3 Add § **"The unit — one operation"**: an operation is **one write group** — one pre-dispatch
      snapshot, one journal, one ordered sequence, and **at most one** `status` write. State that one
      command invocation may execute one or more operations **sequentially**, each with its own
      snapshot, journal, and commit, and each reported in its own right — so a caller settling N
      entries executes N operations and does **not** assemble one operation carrying N commits.
      **Verify:** the distinction between "operations per invocation" and "commits per operation" is
      explicit, because task 2.6's backstop refusal constrains only the second.
- [x] 2.4 Add § **"The ordered write sequence"** as a four-stage table, stating that the order is
      **fixed, not a heuristic**, and that this table is the only place it is stated:
      **W1 existence** — create the item, capture and retain its board node id (creating operations
      only); **W2 identity** — write the entry's `id` (creating operations only); **W3 payload** —
      every remaining mapped field in the schema's **canonical field order**, excluding `status`, and
      on a creating operation also excluding the `id` written at W2 and any field the mapping carries
      inside the created item's title/body; **W4 commit** — the **single** `status` write.
      **Verify:** the stage set covers every mapped field **exactly once** and the two creation-scoped
      exclusions are stated as creation-scoped — on an edit, a title/body-carried field the edit
      changes **is** a W3 row, dispatched through the item's title/body write, and reading the
      exclusion as unconditional would silently drop the user's requested edit.
- [x] 2.5 Add § **"`status` last — the answer, stated once"** with the single justification: `status`
      is the only field that **publishes a transition** in the backlog state machine — the field the
      ready set, every guard's *from* row, writer eligibility's status checks, and the runner's take
      all key on to decide **what state an entry is in** — so it is written last, so that **an entry
      never advertises a state its supporting fields do not yet back**. State the precise version
      immediately: `status` is **not** the only decision-bearing field (`runBaseline` is read by the
      stale flag, the recovery gate, and reconciliation's diff), and that is the **reason** for the
      order rather than a counterexample — those fields are **inputs** a decision procedure consults
      once it knows the entry's state, whereas `status` **selects** the procedure. State that W1 → W2
      → W3 is physics twice over: nothing can be written onto an item that does not exist, and an item
      carrying no `id` is unaddressable by every ptp command. **Verify:** the justification appears in
      this skill and **nowhere else** in `skills/`, `commands/`, or `README.md`.
- [x] 2.6 Add § **"The status-commit invariant"**: *no `status` write is dispatched until every payload
      row of the operation has reached its intended value* — "reached its intended value" meaning its
      outcome is `landed`, `landed (verified by re-read)`, **or `skipped-identical`**, and what the
      invariant forbids is committing over a row that is `failed`, `not-dispatched`, or `unresolved`.
      State its two consequences: (1) **a partial failure never advances an entry's status** — scoped
      as *this operation committed no transition*, never as *the entry is certainly still where the
      snapshot saw it*, because the pre-write check is a detector and not a lock — **and scoped inline to
      exclude `unresolved-commit`**, the one verdict on which the `status` write may in fact have landed, so
      that this consequence read on its own never asserts an absolute task 4.6 then has to contradict; and (2) **a
      committed-partial state is unreachable by construction**, nothing being dispatched after W4.
      Then add the **backstop refusal** that keeps consequence 2 a derivation: an operation that would
      write `status` on **more than one** entry is **refused before W1**, as an **upstream contract
      violation**, reported as such rather than as an ordinary refusal. **Verify:** consequence 1's
      scoping sentence is present, and the backstop is stated as constraining the shape of an
      operation and not the number of entries an invocation may settle.
- [x] 2.7 Add § **"What is honestly lost"**: an intermediate state — payload fields updated on an entry
      whose status is unchanged — is now **observable** on the board. The guarantee is downgraded from
      **invisible** to **inert and reported**, and this contract claims exactly that and no more.
      **Verify:** the section claims no more than that, and does not describe the downgrade as
      equivalent to atomicity.
- [x] 2.8 Add § **"Every recognized field is emitted"**'s store counterpart: an **empty** value is
      written as a **field-value clear**, not as an empty string, so the board shows an empty cell
      rather than a literal `""` the read path would then have to disambiguate. State that the
      document-level canonical-write rules (indentation, trailing newline, line endings, BOM) are
      **inapplicable** — there is no document — while the **ordering** rules survive **per field
      value**, a serialized collection's contents still being a deterministic function of the logical
      state. State that unknown-key preservation is satisfied **vacuously and thereby more strongly**:
      a board field ptp does not map is never written and therefore never lost. **Verify:** each of
      the three is resolved explicitly as *survives* / *inapplicable* / *vacuous*, and none is silently
      inherited.

- [x] 2.9 Add § **"A field is the unit of planning; a carrier is the unit of dispatch"**, using task 1.4's
      recorded carrier partition. State the rule: several mapped fields may share one writable carrier, and
      where they do, **every planned row sharing a carrier is dispatched as ONE write of that carrier**, at
      the canonical position of its **earliest** constituent field, those rows sharing that write's
      outcome; each row additionally records **which carrier write dispatched it**, so rows sharing an
      outcome visibly share a cause. State the four consequences: fields sharing a carrier **land together
      or not at all**, so a split between them is unreachable through that carrier and no report may
      present one as a live outcome; task 6.1's ordering decision is **unaffected and strengthened**, the
      clear sharing the body with the appends so ground 1 holds a fortiori while the decision is really
      *body before `status`*, two genuinely distinct carriers; the pre-write check is run **per planned
      field row** while the halt it triggers stops the whole **carrier** write, a carrier being unwritable
      in part, and its rationale strengthens because a blind carrier write drops a concurrent edit to
      **every** field that carrier holds; and task 4.7's exactness is stated at **carrier** granularity —
      re-reading one field stays exact, but *a write sets one field of one item* holds only for
      single-field carriers. State the two skip rules: a row whose own value already matches is **still**
      `skipped-identical` even when its carrier write went out for a sibling row, and a carrier **all** of
      whose planned rows are `skipped-identical` is **not dispatched at all**. **Verify:** every W3 row is
      assigned to exactly one carrier, the carrier partition sums to task 1.4's record, and no sentence in
      this slice's output assumes one mapped field equals one dispatch.
- [x] 2.10 Add § **"A carrier write is composed from a fresh read of the carrier"** — the rule that closes
      the lost-update hole task 2.9 would otherwise open. A carrier write rewrites the **whole** carrier
      while an operation plans rows only for what it changes, so composing the body from the **snapshot**
      would write back `description`, `notes`, unrecognized keys, and the carrier's prose at their snapshot
      values, **silently clobbering a concurrent hand edit** — the pre-write check protects **planned** rows
      only and never looks at them. State the rule: **a carrier write is composed from a read of that
      carrier taken immediately before the write — the same read the pre-write check of its planned rows
      uses, so no extra round trip — and applies ONLY this operation's planned changes; every constituent
      with no planned row is carried through from that fresh read verbatim, never from the snapshot.** State
      that carried-through constituents do **not** become checked fields: the operation holds no intended
      value for them, so a concurrent edit is **preserved, not detected**, which is correct because no
      decision procedure reads them and the user asked for no change. State that this is what makes
      `0042_03`'s unknown-key preservation true **actively** inside the body, where task 2.8's vacuous
      argument does **not** reach. **Verify:** the residual is stated as unchanged — the compose-to-write
      window is still one round trip and the check is still a detector, not a lock — **and** the read's
      cost is stated honestly: it is the **same** read the pre-write check takes wherever the carrier has a
      checked planned row, and **one additional read** where it has none (a `description`- or `notes`-only
      body edit plans no checked row). State that this read is **not a third check** — nothing is **compared**
      against it and it grants no decision, so no *difference* can halt on it — and that task 3.5's *no
      third check* claim is therefore about which fields are **compared**, never about how many reads an
      operation performs. **Then state its failure path explicitly, because *not a check* must not be read
      as *no failure of it matters*:** a compose read that **cannot be completed** SHALL halt the operation,
      there being nothing to compose from and composing off the snapshot being the very lost update this
      rule prevents. It inherits task 3.4's transport rule verbatim — bounded read retries, then a halt
      **before** that carrier's dispatch, every non-`skipped-identical` row of the carrier
      `not-dispatched`, the report naming the carrier whose **compose read** could not be completed rather
      than a difference, and the verdict `refused` where nothing had been dispatched and
      `uncommitted-partial` otherwise. **Verify:** where the carrier has a checked planned row the compose
      read **is** the check's read, so that failure is described **once** and not counted twice.

## 3. The re-read rules — never a blind write

- [x] 3.1 Add § **"The pre-dispatch snapshot"** to `skills/ptp-backlog-write/SKILL.md`: immediately
      before the first dispatch — **after** every **static** refusal check and **before** any write —
      re-read through `0042_03`'s read path. Define *static* as decidable without reading the store
      (argument grammar, an empty request, an unrecognizable mutation) and state that every
      **state-derived** check is the opposite case: it is **evaluated on** the snapshot and may still
      refuse. The snapshot reads: **every pre-existing item the operation will write to, in full**;
      **every item's `id`** when the operation allocates one; and, when the operation **creates** an
      item, the **pre-existing match set** for its intended creation payload. State that every decision
      of the operation binds **to this snapshot and to no earlier one** — writer eligibility, the
      transition-table check, the recovery gate, reconciliation's diff, the availability table, and id
      allocation. **Verify:** the ordering paradox is resolved explicitly (static refusals precede the
      snapshot; state-dependent ones are computed from it), so no reader finds "after every refusal
      check" contradicting "every decision binds to the snapshot".
- [x] 3.2 State the **snapshot's two distinct failure modes**, kept apart because both are reachable and
      they route to different terminal states: a snapshot that **completes** and yields a document with a
      **fatal** problem is a **store defect** — nothing is dispatched, the defect is reported through the
      inherited problem vocabulary, and in the runner it is a `store-defect halt` (task 8.9's rung 3),
      **never** a write failure, since naming the transport for a defect in the data misdirects the repair;
      a snapshot that **cannot be completed** is the transport case. **Verify:** the ladder's rungs 0 and 3
      are disjoint **by trigger** rather than merely ordered, and a write group's own pre-dispatch snapshot
      is explicitly covered by the same rule as any other mid-run re-read. Then state the **incompletable**
      rule: a snapshot read may be **retried within a bounded
      budget**, ambiguous or not, because a read is idempotent and cannot half-apply. On exhausting
      that budget the operation **halts before any write** — nothing dispatched, every plannable row
      `not-dispatched`, verdict `refused` — and the report names **which read could not be completed**
      rather than a difference or a decision it never made. **Verify:** the rule is stated as general,
      so task 5.3's unestablishable creation match set is an instance of it rather than a separate
      provision.
- [x] 3.3 Add § **"The pre-write field check"**: required for exactly **two categories** and no others,
      and **only on items the snapshot could read**. Immediately before dispatching such a write,
      re-read **that one field of that one item** and require it to equal the snapshot's value.
      Category 1, **merge-written collections** — `changeEpics`, `attributionWarnings`, `runBaseline` —
      each living in **one serialized field value**, so appending to one is a field-scoped
      read-modify-write and a blind overwrite would silently drop a concurrent hand edit. Category 2,
      **the commit field** — `status` — the only field whose stale read can produce a **wrong
      transition**. Record `runBaseline`'s **second and decisive** reason separately, so the check is
      not removed later: nothing appends to it, so the lost-update argument alone would not put it
      here; it is checked because the stale flag, the recovery gate, and reconciliation's diff all read
      it, so a stale read can invert a **disposition** exactly as a stale `status` inverts a
      **transition**. **Verify:** both categories name their fields explicitly, and `runBaseline`'s
      second reason is written down as a reason not to remove the check.
- [x] 3.4 State the check's **two outcomes**: on any **difference**, the write is **not dispatched**,
      the operation halts at that row, and the report names the field, the snapshot's value, and the
      value found — verdict `refused` when nothing had been dispatched, otherwise
      `uncommitted-partial`. On a **verification read that cannot itself be completed**, the read may
      be retried within a bounded budget; on exhausting it the operation halts **before** the target
      write, that row is `not-dispatched`, and the report names the field and the fact that its
      **verification read** could not be completed — never a difference it did not observe — with the
      same two verdicts. **Verify:** fail-closed is stated as the only safe direction, because
      proceeding with an unverified write to a checked field is precisely the blind write this rule
      exists to prevent.
- [x] 3.5 Add § **"Why there is no third check"**, and account for **every** surviving schema field in
      exactly one bucket: **checked — merge-written collections**; **checked — the commit field**;
      **written, excluded from the check, with the reason recorded** (the outright-set scalars, set not
      merged by a writer the user already authorized, which cannot invert a decision because no
      decision procedure reads them; plus `id`, which has **no snapshot value** because it is written
      onto an item this same operation just created); and **never written** (the board-owned stamps
      from task 1.4's record, which have no writable carrier). State that the fourth bucket is **not an
      exclusion** — an excluded field is one this writer may write blind, whereas these are fields it
      may not write at all — and that the core obligation to bump the modification stamp **only on
      entries the operation actually changed** is discharged **by the board**, which stamps exactly the
      item a write touched, so the obligation holds with no write of ours. **Verify:** the four buckets
      sum to the full surviving field count from task 1.4, so a later reviewer can find no
      uncategorized field on which to hang a third check.
- [x] 3.6 State that an item **this operation created** is **outside the check entirely**, and give the
      **load-bearing** reason: the snapshot could not read it, so there is **no snapshot value to
      compare against**. State what is **not** claimed, because it would be false — a created item is a
      visible card and a human **can** edit it; the weaker true statement is that no other actor has
      had reason to touch it, and any that does falls under task 3.7's attestation like every other
      concurrent-edit hazard. State that this is the *never a blind write* obligation discharged
      **vacuously** — on an item created moments ago there is **no prior value** and therefore **no
      update to lose** — and **not** a second exemption. **Verify:** the section refuses to invent a
      substitute check (comparing the live field to its *intended* value would halt every creation at
      its first checked write; comparing it to a "just created" baseline would require restating the
      mapping this skill must not restate).
- [x] 3.7 Add § **"The check is not a lock"**: a **one-round-trip window** remains between the check
      and the write. The no-locking stance is inherited unchanged and its attestation rule extends by
      exactly one clause — **invoking a backlog writer is the user's attestation that no human is
      concurrently editing the board**, and the check is a best-effort **detector** layered on that
      attestation, never a substitute for it. **Verify:** no sentence anywhere in this slice's output
      describes the check as preventing, serializing, or excluding a concurrent edit.
- [x] 3.8 Add § **"The board does not enforce the transition table; ptp's writers do"**: a human
      dragging a card between columns performs a transition **no guard saw**, and ptp neither prevents
      it nor claims to. The table constrains **ptp's writes**. State the consequence that makes the
      check load-bearing: each guard's *from* row is evaluated against the **snapshot**, and the
      pre-write check on `status` is what stops ptp committing a transition whose *from* row the board
      has since invalidated. **Verify:** the transition table and its guards are **cited** — the table
      is not reproduced, no guard is restated, and no new guard is added.

## 4. The journal, the outcomes, the verdicts, and fail-stop

- [x] 4.1 Add § **"The write journal"**: before dispatching **anything**, the operation builds an
      in-memory journal of **one row per planned FIELD, in dispatch order**, with columns `#` (the
      ordinal — ordered by **dispatch**, and within one dispatch by canonical field order), `dispatch`
      (the **carrier write** that carries this row, shared by every row of that carrier per task 2.9),
      `entry` (backlog id — or the item's **board node id** when no `id` has been written
      yet), `field` (the mapped field, or a creation marker for W1), `intended` (the intended value,
      elided past a stated length), and `outcome`. **State why it is per field and not per write:**
      several fields can share one carrier and therefore one physical dispatch, so "one row per write"
      plus "`#` is the dispatch position" would contradict each other — the rows of one body write would
      all have to claim one position. Splitting the two columns resolves it and keeps what the journal is
      **for**, which is answering *which **fields** landed* rather than how many calls were made (the call
      count is reported separately per task 3.6/4.7). **Verify:** the shape is well defined because task
      2.4's stages are disjoint and cover every mapped field exactly once, and because task 2.9 assigns
      every planned row to exactly one carrier so the `dispatch` grouping is a partition — state both
      dependencies as the reason.
- [x] 4.2 Add the **six outcomes**, exhaustive and mutually exclusive: `landed`;
      `landed (verified by re-read)`; `skipped-identical`; `failed`; `not-dispatched`; `unresolved`.
      Define each precisely. **`failed` covers three things, and the third is easy to miss:** dispatched
      and rejected; an unambiguously **pre-application** failure whose bounded retries were **exhausted**
      (connection refused, DNS failure, a rate-limit response that performed no mutation) — the write
      provably never reached the store, so `failed` is honest and `unresolved` would over-report doubt the
      operation does not have; and ambiguous with a re-read showing the value absent. State the two awkward
      boundaries explicitly: a pre-write-check
      difference or an incompletable verification read halts **before** dispatching, so that row is
      `not-dispatched` and **never** `failed` — `failed` requires a write to have been sent — **and the
      halt propagates BACKWARDS across the halting row's carrier as well as forwards**, since a carrier is
      unwritable in part: every other non-`skipped-identical` row of that carrier is `not-dispatched` too,
      whatever its ordinal, or an earlier sibling whose own check passed would carry no outcome at all and
      the partition would not be exhaustive; and an
      ambiguous write whose verification could not settle is `unresolved` and **never** `failed`, which
      would assert it did not land. **Verify:** `unresolved` is described as what keeps the claim
      exhaustive rather than nearly exhaustive.
- [x] 4.3 Add § **"`skipped-identical` and the pre-write check are decided together"**: for a **checked**
      row the check runs before the **decision**, not merely before a dispatch — otherwise a row could
      be marked `skipped-identical` off the snapshot alone, a concurrent edit after the snapshot would
      go undetected on exactly the fields the check exists to protect, and the operation would still
      commit. Give the three-way table: re-read **differs** from the snapshot → **halt**, row
      `not-dispatched`; re-read equals the snapshot and **equals** the intended value →
      `skipped-identical`; re-read equals the snapshot and differs from intended → **dispatch**. For an
      **unchecked** row there is no re-read, so "current value" means the **snapshot's** value. For a
      row targeting the item this operation **created**, neither source exists, so the row is
      **dispatched unconditionally** and is **never** `skipped-identical`. State that
      `skipped-identical` is reported **as itself and never as `landed`**, and that it is **not** the
      inherited no-op *operation* refusal, which is unchanged and applies to the operation rather than
      to a field dispatch. **Verify:** the three sources of "current value" are named per row kind,
      which is the point — "current" is otherwise ambiguous exactly where it matters.
- [x] 4.4 Add § **"Fail-stop, never fail-forward"**: on the **first** row that is `failed` **or
      `unresolved`**, the operation **halts**, marks every remaining non-`skipped-identical` row **of a
      LATER dispatch** `not-dispatched`, and reports
      the journal in full. **State that fail-stop propagates at DISPATCH granularity, never at row
      granularity**, or the rule contradicts task 2.9 outright: the other changed rows of a **failing
      carrier write were physically sent with it**, so they take that write's outcome — `failed` or
      `unresolved`, together — and a later-ordinal sibling of the same dispatch must **not** be called
      `not-dispatched`, which would assert it was never sent when it was. Pair it with task 4.2's
      **backwards** rule for a **halt**, where the carrier write was never sent so **all** its non-skipped
      rows are `not-dispatched`: the two cover disjoint cases (nothing sent, versus sent and failed), so
      every planned row carries exactly one outcome and the rules never disagree. State that `unresolved` halts for a **stronger** reason than `failed` does:
      continuing past a row whose outcome is **unknown** would build later writes on an unverified
      premise. **Verify:** the rule is normative ("halts"), not advisory, and no wording permits
      continuing "in the hope that the rest will succeed".
- [x] 4.5 Add § **"No compensating writes, ever"** with the three independent grounds, each stated as
      sufficient on its own: the last write **just failed**, so issuing a destructive write into that
      same failing channel is not a recovery strategy; a `failed` row may reflect a lost **response**
      rather than a lost write, so a "rollback" can delete work that in fact succeeded — or, on a
      mis-resolved item, someone else's card; and the backlog ships **no delete operation at all**, so
      a compensating delete would smuggle one in through the **error path**, where it is least
      reviewable. **Verify:** all three appear and each is marked sufficient alone.
- [x] 4.6 Add the **six terminal verdicts**: `complete`; `refused` (nothing dispatched);
      `uncommitted-partial`; `uncommitted-partial (orphan item)`; `unresolved-create`;
      `unresolved-commit`. State the partition explicitly — the two `unresolved-*` verdicts are
      separated **first**, each recording that one specific row's own outcome is unknown, and they
      cannot collide because fail-stop halts at the *first* unresolved row; the remaining four then
      partition on three questions asked in this order: **did every planned row succeed; was anything
      dispatched; does an item this operation created still exist?** Record the four traps: an
      operation that plans **no** `status` write reaches `complete` with no commit row and must
      **never** be reported `uncommitted-partial` merely because none was dispatched; a **first-write**
      failure is `uncommitted-partial` with an empty landed set, **never** `refused`, because a refusal
      asserts the store was never touched; the correct claim is that no `status` write can have
      **landed**, not that none can have been **dispatched** (the commit can itself be the failing row,
      and on a status-only operation it is the *only* row); and an **unresolved commit** is the one
      reachable case in which a `status` write may in fact have landed, which is exactly why it has its
      own verdict — and state the **scoping rule every consumer of a failed group inherits**: *no `status`
      write can have landed* is true of **five** verdicts, `unresolved-commit` being the deliberate
      exception, so on that verdict the entry's status is **UNKNOWN**, the report names both possibilities
      and asserts neither, prescribes **no** residual shape, and directs inspection before any repair or
      retry; every downstream contract naming a resulting status on a failed group (tasks 8.3's WRITE-0/2
      shapes, 8.12's `take-failed` cell, 9.3's remains-`blocked` and its convergence promise) carries that
      exception explicitly rather than stating its status absolutely. Name the one crossing the partition
      does not label: **`unresolved-commit` on a
      creation** — W1 landed, so an item exists whose `status` may be absent and therefore may withhold
      the ready set for the whole backlog, yet the orphan label is withheld because asserting it would
      assert the commit failed; the **report** must state that the `status` may be absent, what an
      absent `status` costs, and that task 5.6's identity-landed repair applies **only if** `Status` is
      in fact unset, asserting neither outcome. State that `committed-partial` is **absent because task
      2.6's backstop makes it unreachable** — a derivation, not an omission. State the **one exclusion from the
      partition's domain**: a snapshot that **completes** and yields a document with a **fatal** problem
      terminates **outside the partition's domain** — no journal is planned, nothing is dispatched — so it
      carries **no verdict at all** and is reported through the inherited problem vocabulary exactly as the
      load-and-validate gate reports it, and it is **not** a seventh verdict and **not** `refused`.
      **State the ground as WHERE the failure and its repair lie, never as whether an operation had been
      "formed"** — a formation-based ground cannot support the split, an **incompletable** read yielding no
      usable document either while keeping the verdict `refused`. The criterion is: a completed read
      yielding a fatal document is a defect in the **data**, whose repair is a data repair and whose
      contract is the problem vocabulary (the journal reporting on **dispatches**, which this is not);
      a read that **cannot be completed** is a **transport** outcome — a failure of the channel the writes
      would have used — which is what the journal exists to name, so it keeps `refused` with every
      plannable row `not-dispatched`. **Verify:** the six are shown to be exhaustive and
      mutually exclusive, each trap is written as a trap rather than left to inference, and no sentence
      anywhere in this slice's output grounds the exclusion on an operation being "formed".
- [x] 4.7 Add § **"Rate limits, timeouts, and the ambiguity rule"**: one operation is now
      **O(fields)** calls instead of one write, so transport failure stops being rare. **Retry only
      what is unambiguously pre-application** — a rate-limit response that performed no mutation, a
      connection refused, a DNS failure — with **bounded** attempts and backoff. **Never retry an
      ambiguous outcome** — a timeout, a 5xx, a connection closed mid-request — and resolve it instead
      by **re-reading the single field** and comparing to the intended value: present →
      `landed (verified by re-read)`; absent → `failed`, and the operation halts. State that
      **ambiguity is resolved by re-read, never by retry**, and that for a **field** write this is
      exact **so long as the field can be read** — the constraint that makes the store awkward is what
      makes verification precise. When the verification read itself cannot be completed within its
      bounded budget, the row is `unresolved` — the honest floor — and the operation halts; for a
      payload row the verdict is `uncommitted-partial`, for the commit row it is `unresolved-commit`.
      **Cost is reported, not capped**: the report states the number of calls dispatched, and no
      ceiling refusal is added, because a cap would make a legitimate large operation impossible with
      no safe alternative. **Verify:** transport mechanics are cited as `0042_02`'s; what this section
      fixes is **which classes are retryable** and nothing else about transport.

## 5. Creation: the ambiguous-create scan and the orphan refusal

- [x] 5.1 Add § **"An ambiguous creation is the one exception"** to `skills/ptp-backlog-write/SKILL.md`:
      the exactness argument of task 4.7 covers **field writes only**. W1 is not a field write, and an
      ambiguous **create** is the one outcome a single-field re-read cannot resolve — if the response
      is lost there is **no field to re-read and no board node id to read it from**, so neither
      verified-landed nor failed can be asserted honestly, and a retry is **worse here than anywhere
      else**, because a create that in fact landed would yield a **second item**. **Verify:** the
      journal's board-node-id fallback is noted as unavailable here too, which is why the ordinary
      name-the-orphan path cannot be met.
- [x] 5.2 Specify the **board scan** — a **read**, never a write — through `0042_03`'s read path, for
      an item matching the creation payload, with the results read **against the snapshot's
      pre-existing match set, never in isolation**. Give the three-row resolution table, partitioned on
      the count of **new** matches crossed with whether the scan **completed**: **exactly one new
      match** (however many pre-existing matches the scan also finds) → W1 is
      `landed (verified by re-read)`, the node id is recovered from the scan, and the operation
      continues normally; **no new match** from a scan that **completed** → nothing new was created, W1
      is `failed`, and the operation halts; **more than one new match, or a scan that did not
      complete** → the W1 row is `unresolved` and the verdict is `unresolved-create`. State the match
      predicate: the **creation payload itself** — the composed title and body W1 was dispatched with,
      compared for equality through the read path — nothing narrower being available, since the entry's
      `id` is not written until W2. **Verify:** the rows partition on **new** matches with pre-existing
      ones subtracted first, so a scan finding one pre-existing and one new match is the **first** row
      rather than an unclassified case.
- [x] 5.3 State **why the comparison is not optional**: the board positively invites duplicates — a
      human adds a card in one click, and an earlier partial creation can leave an orphan whose payload
      matches a recomposed one. A scan read in isolation would treat a **pre-existing** card as proof
      W1 landed, and the operation would then write its freshly allocated `id` onto a card it never
      created, silently corrupting an unrelated entry. State that this is also exactly what task 3.5's
      exclusion of `id` from the check rests on, so the novelty test is what keeps that exclusion
      honest along the recovery path. State that a **match set that cannot be established is a snapshot
      failure, not one of these rows** — the operation halts before dispatching anything, the W1 row is
      `not-dispatched`, and the verdict is `refused`, because classifying it `unresolved-create` would
      report that an item **may** exist when no create was ever attempted. **Verify:** both residuals
      are **named** rather than closed: a human creating an identically composed card inside the same
      window, and a human **editing** the just-created card so a completed scan finds no new match and
      records `failed` while it in fact landed. Both fall under task 3.7's attestation, and neither is
      a reason to downgrade every no-match scan to `unresolved-create`.
- [x] 5.4 State **"bounded" bounds the effort, never the conclusion**: only a scan that **enumerated
      every item in the project** may yield the `failed` row, because `failed` asserts *nothing was
      created* and a scan that stopped early cannot support that assertion — a false `failed` reports
      "nothing on the board", which invites exactly the re-run this section forbids and the second item
      it would create. So the scan enumerates **completely**, bounded by the board's size, and a scan
      that **cannot** be completed for any reason is treated exactly like one that failed:
      `unresolved-create`, **never** `failed`. **Verify:** the completeness requirement is attached to
      the `failed` row specifically and is derived from what `failed` asserts.
- [x] 5.5 Add § **"The id-less card is unmanaged, not a lockout"**: adding a card to a Project is **one
      click**, so a human **will** create items with no `Backlog ID` — and so can a creation whose identity
      write did not land. **Apply `0042_03`'s landed membership rule and do not paraphrase it into
      something stronger.** An item with **no** `Backlog ID`, or one empty after trimming, is an
      **unmanaged item**: not an entry, excluded from `epics` and from id allocation, **reported by the
      view**, **not a validation problem**, and **blocking no backlog write whatever** — that slice ships a
      scenario named *A whitespace-only backlog id does not lock writers out* specifically to forbid the
      stronger reading. Keep the **`malformed-entry` on `id`** case distinct: a **non-empty** id that is not
      a well-formed `BK-NNNN` **is** an entry, **is** a defect, and **does** make writer eligibility refuse
      every backlog write, `max(id)+1` being undefined over it; that rule is **not weakened**. Because an
      id-less item blocks nothing, the obligation moves to the **report**: an operation that may have left
      one SHALL name it by **board node id and title**, state the **two** repairs (set the `Backlog ID`, or
      remove the item), and state that until then it is **unmanaged** — invisible to every reader but the
      view's unmanaged list, in no ready set, and forcing no later invocation to act. **Verify:** no
      sentence anywhere in this slice claims an id-less card refuses a later write or surfaces by doing so;
      the two objects are tabulated separately; and the board node id is stated to locate the card for a
      **human** and to be **not** an address any ptp command accepts.
- [x] 5.6 Specify the **orphan repair the report directs**, split by the W2 row's outcome, because
      conflating them would name a repair the user cannot perform: **W2 landed** → the entry has an
      `id` but an **absent** `status`, structural, so the ready set is withheld; repair **in the
      sequence's own order** — first restore every not-landed payload field via `/ptp:backlog-edit`
      against that backlog id, **then** set the item's `Status` on the board to the intended `pending`
      — and the report states the **order**, because `Status` first publishes an entry a runner may
      **take** before its `notes`, `changeEpics`, and `attributionWarnings` are there. **W2 failed** →
      the item has **no `Backlog ID`**, so it is an **unmanaged item** rather than a defect; the repair is
      task 5.5's manual one, `/ptp:backlog-edit` SHALL **not** be offered, being unable to either address or
      write it, and the report SHALL state that the item **blocks nothing** so nothing will force the
      repair later. **W2
      unresolved** → whether the item carries an `id` is **unknown**; the report names the board node
      id **and** the intended backlog id, states that the write **may or may not** have landed, directs
      the user to **inspect the item** and then apply whichever repair matches, and **asserts neither**.
      In the **W2-landed** row, apply task 1.4's carrier record: where every payload field rides the
      carrier the creation call itself wrote, the restore step is **vacuous** and the report directs
      **setting `Status` alone** rather than a `/ptp:backlog-edit` pass that would change nothing — the
      ordering rule unchanged, simply with one step to order.
      **Verify:** no row offers `/ptp:backlog-edit` against an item with no backlog id, and the absent
      `status` is **not** softened — no default is invented and no compensating delete is offered.
- [x] 5.7 Add the **`unresolved-create` repair**, keyed on the **observed new candidates** and on
      whether the enumeration **completed**, never on which branch produced the verdict. **Offer NO branch
      for "exactly one new candidate from a complete enumeration": that combination is unreachable from
      this verdict** — a complete enumeration finding exactly one new match resolves to a verified landing
      (task 5.2's first row) and the operation continues, so `unresolved-create` arises only from
      two-or-more new matches on a complete enumeration or from an enumeration that did not complete. An
      unreachable repair row invites an implementer to synthesize the state that reaches it. **In every
      case, then** — two or more observed, or an enumeration that did not complete — name **every observed**
      candidate by board node id and title, **state plainly WHEN — and only when — the enumeration did not
      complete** that further candidates may exist (a **complete** enumeration finding two or more new
      matches did complete, so its report SHALL NOT claim otherwise: it names the full observed candidate
      set as complete), and direct the user to enumerate by hand and reconcile so that **at
      most one** card receives the intended id and **every remaining id-less candidate is removed or
      repaired**. The report SHALL **never** direct setting the intended id on "the item" (which would
      either mislabel a human's card or create duplicate ids) and SHALL **never** direct re-running the
      creation, which would risk a second item on top of an unknown first. **Verify:** the repair is
      keyed on observation and completeness rather than on the branch, and the never-re-run instruction
      is explicit.

## 6. The `runBaseline` decision — the first-class deliverable

- [x] 6.1 Add § **"The `runBaseline` clear: which residual is safer to leave"** to
      `skills/ptp-backlog-write/SKILL.md`, stating the decision first and in one sentence: **the
      `runBaseline` clear is a payload write, dispatched in canonical field order — which places it
      after `changeEpics` and `attributionWarnings`, the two reconciliation appends — and
      the settling `status` write is the commit, dispatched last of all; the accepted residual is an
      entry left `in-progress` with a null `runBaseline`.** State explicitly that the clear is **not**
      "last among the payload writes": canonical key order puts `notes` after `runBaseline`, so the clear
      is not last **in row order** — and under the landed carrier mapping (task 2.9) `notes` shares the
      **body** carrier with the clear and the two reconciliation appends, so canonical order orders the
      **rows within one dispatch** rather than four dispatches in time. `notes` therefore **co-lands** with
      the clear and cannot fail after it. State that the only ordering the decision governs is **body
      before `status`** — genuinely two carriers and genuinely two dispatches — and that the guarantee the
      derivation needs is only *the clear no earlier than every reconciliation append of the same
      operation*, which co-landing satisfies a fortiori. Present the
      candidate orders and their residuals in a table before the justification, so the rejected ones
      are visible.
      **Verify:** the decision is stated as a decision with a named accepted residual, never as an
      incidental consequence of the ordering rule.
- [x] 6.2 Write the **four grounds**, in this order and with the first labelled a derivation:
      **(1) the residual is information-lossless** — canonical field order **plans the rows** `changeEpics`
      then `attributionWarnings` then `runBaseline`, and the sequence is fail-stop, so the clear can
      only land **no earlier than** every reconciliation append of the same operation; everything the
      baseline was evidence **for** is already durable when it is discarded, and the reverse order has
      no such guarantee. **State it as *no earlier than*, never as *after*** — under the landed carrier
      mapping all three ride the item body and therefore **co-land**, which satisfies the ground **a
      fortiori**, and *after* would assert a temporal separation the mapping does not produce; the
      canonical-order argument is what would carry the ground if the fields were ever split across
      carriers; **(2) the residual is a state the contract already specifies completely** —
      not reconciled, still gated (the gate's trigger is `in-progress` plus a status-changing
      instruction, never *staleness*), evaluated on existing holdings, with every refusal stating that
      no diff was possible; **(3) the reverse order's residual is strictly worse in three ways** — a
      `cancelled` entry becomes a **permanent phantom no writer could ever clear**, which is the exact
      state guard 2's mandatory clear exists to prevent; a `pending` entry's baseline is **silently
      destroyed by the next take**, while a `blocked` entry's is destroyed by
      `/ptp:backlog-continue`'s resume clear or by a reset-then-take — **never** by a take directly, the
      runner taking only `pending` entries, so the two routes must be stated separately and "the next take
      overwrites it" must not be written of a `blocked` entry; and, decisively, the reverse order leaves a **settled**
      entry that has left the gate, so the user is never asked again — **fail-stuck beats fail-open**;
      **(4) the reverse order would be a per-operation exception whose boundary leaks** — writing
      `status` first at the runner's take leaves an `in-progress` entry with a null baseline holding no
      `changeEpics`, genuinely stranded and needing a hand repair, whereas the chosen order leaves
      `pending` with a baseline that the next take simply overwrites. **Verify:** ground 1 is presented
      as **derived from the canonical field order** recorded in task 1.2 and cites it, rather than
      asserting information-losslessness.
- [x] 6.3 Write § **"What is honestly given up"**: the chosen order cannot recover a prefix minted by a
      crashed run that reconciliation did **not** already materialize, because after the clear no diff
      is possible. State that for **this** operation's own reconciliation that set is empty, and that it
      is **not** empty for a **later** crash on the same entry, whose folders could then be recovered
      only from the report. **Verify:** the cost is named rather than argued away, and the report
      obligation of task 6.5 is pointed at as the mitigation.
- [x] 6.4 Write § **"The detection rule"** as **two layers**. **Layer 1 — in-operation, by the journal,
      exact:** an operation whose `runBaseline` row's outcome is `landed` or
      `landed (verified by re-read)`, **and whose snapshot value for that field was non-null**, **while**
      its commit row's outcome is
      `failed` **or** `not-dispatched` **has produced the residual** and SHALL name it — the
      producing operation infers nothing, because it knows what it dispatched. **`unresolved` is excluded
      from the commit-row condition**, forced by task 4.6: an `unresolved` commit is the one case in which
      the `status` write **may have landed**, so obligation 1's *the transition was not committed, so the
      entry is still `in-progress`* would be **false** there. Such an operation reports the
      **unknown-status** shape instead — the baseline **was** cleared, the transition **may or may not**
      have committed, the cleared value verbatim (obligation 2 surviving, the value being gone either way),
      and inspection directed before any retry — and claims neither that the entry is `in-progress` nor
      that the residual exists. **`skipped-identical` is
      deliberately excluded**: it means the baseline was **already null**, so this operation cleared
      nothing, produced nothing, and has no cleared value to print verbatim — such an operation reports
      the state as **pre-existing**, states that no diff was possible, and never claims to have cleared a
      baseline. Including it would make a deliberately re-issued instruction — whose clear re-dispatches
      as `skipped-identical` by design, per task 6.5 part 3 — report itself as having destroyed a baseline
      it never saw. **Layer 2 — after the
      fact, by a predicate over store state:** `status` is `in-progress` **and** `runBaseline` is null.
      State the amended **provenance clause** for that state: reachable by a hand edit, **or** by a
      settling write group whose baseline clear landed and whose status commit did not. Require every
      consumer of the state — the gate refusal and report of `/ptp:backlog-edit`, and the runner's
      terminal listing of entries left `in-progress` — to **distinguish the two shapes** (baseline set
      versus baseline null) rather than collapsing them, because only the first has a diff available,
      and to keep the inherited conditional register: **no sentence asserts that a crash occurred**.
      **Verify:** both layers are stated, layer 1 is described as exact and always available to the
      producer, and the provenance clause replaces "reachable only by hand-edit" without weakening any
      rule attached to the state.
- [x] 6.5 Write § **"The report obligation"** with its four parts, each mandatory: (1) that the baseline
      **was cleared** and the transition was **not committed**, so the entry is still `in-progress` —
      never "the edit partially applied"; (2) **the cleared value verbatim**, since it is gone from the
      store and this report is now its only record; (3) that a **re-issued identical instruction
      converges** — the reconciliation appends and the clear both re-dispatch as `skipped-identical`,
      leaving only the commit — **and** that reconciliation will **not** re-run, there being nothing to
      diff, so the disposition must be restated and will be evaluated on existing holdings alone; and
      (4) that the entry **remains gated**, plus, where the settling edit was a cancellation, that the
      cancellation guard **re-applies in full** on the next attempt, its acknowledgement included.
      **Verify:** part 2 is stated as a strengthening beyond the ordinary journal obligation, and part
      3 states both halves — convergence **and** the fact that reconciliation will not re-run.
- [x] 6.6 Add § **"The inherited 'in the same write' clauses"** mapping each onto the sequence, stating
      that every such clause resolves to **one operation**: the take's `runBaseline` write is a payload
      row and `in-progress` is the commit; the cancellation guard's mandatory clear is a payload row and
      `cancelled` is the commit; *every settling edit clears `runBaseline`* is a payload row and the
      settling status write is the commit. State the load-bearing consequence: such a clause is
      **never** satisfied by deferring a write to a later invocation — which is the failure each clause
      exists to prevent, and which the status-commit invariant forecloses outright. **Verify:** the
      enumeration of settling edits is **cited** from `ptp-backlog`, never copied, and its completeness
      is stated as what the lingering-baseline invariant rests on.

## 7. `/ptp:backlog-add` and `/ptp:backlog-edit` — one changed step each

- [x] 7.1 Modify `commands/backlog-add.md` **step 4.5 only** (the persistence step): persistence runs
      the ordered write sequence with both re-reads and the journal, per
      `skills/ptp-backlog-write/SKILL.md`, cited and not restated. State that the subject entry's
      `status: pending` is the **commit**, not part of composition's write, and that *Entry
      composition* is otherwise unchanged. Using task 1.4's carrier record, state the **actual dispatch
      count**: the create call carries **title and body**, so it writes `title`, `description`,
      `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` at once; `id` is the identity write
      and `status` the commit; **the payload stage is therefore empty** and a creation is **three
      dispatches**, not one per field. **Verify:** no sentence implies a per-field creation sequence, and
      task 5.6's identity-landed repair is written to match — its "restore every not-landed payload field"
      step being **vacuous** under this mapping, so the report directs **setting `Status` alone**. **Verify:** `git diff commands/backlog-add.md` touches only
      that step and the delegated-methodology pointer — the argument grammar, the `model:` parse and
      its outer-session STOP, the non-empty-request check, the branch-safety preamble, the main-run
      wrapping, *Entry composition*, and the hard rules are byte-identical.
- [x] 7.2 Modify `commands/backlog-edit.md` **step 4.7 only** ("One whole-file write carrying every
      mutation of sub-steps 4–6, including every `runBaseline` clear"): the same substitution, plus the
      explicit statement that **every `runBaseline` clear is a payload write and therefore precedes the
      status commit**, per task 6.1. **Verify:** `git diff commands/backlog-edit.md` touches only that
      step and the delegated-methodology pointer — the argument grammar, the id-and-instruction check,
      the fixed sub-step order, status-legality-then-gate, and the hard rules are byte-identical.
- [x] 7.3 Update both commands' **atomicity paragraphs**: *if any step refuses, nothing is written*
      holds for **refusals** and is unchanged; a **failure** mid-sequence is governed by the journal
      and its verdicts, and neither command may claim a failure leaves the store byte-unchanged.
      **Verify:** the refusal guarantee is retained verbatim and the failure case is added beside it,
      not substituted for it.
- [x] 7.4 Confirm neither command file **restates** the sequence, either re-read, the journal, the
      outcomes, the verdicts, the backstop refusal, or the creation scan. **Verify:** every mention is
      a citation to `skills/ptp-backlog-write/SKILL.md`.

## 8. `/ptp:backlog-run` wiring

- [x] 8.1 In `skills/ptp-backlog-run/SKILL.md` § *The write protocol*, add a subsection **"Dispatch"**
      stating that each of the three writes is **one write group** dispatched through the ordered
      sequence, its field-level decisions unchanged, with the mapping table: **WRITE 0** → payload
      `runBaseline`; commit `status: in-progress`. **WRITE 1** → payload `changeEpics`,
      `attributionWarnings`; **no commit stage at all**. **WRITE 2** → payload the `runBaseline`
      **field-value clear** and, on the halt path, the appended `notes` line; commit `status: done` |
      `blocked`. State the **exactly-one-entry** property and its two consequences: the sequence's
      multi-entry ordering half is never exercised, and the backstop refusal is trivially satisfied.
      State that the creation stages are **never reached** by any runner write point, every one editing
      an entry that already exists. **Verify:** the table cites the sequence's stage names rather than
      redefining them, and WRITE 1's "no commit stage" is its own sentence.
- [x] 8.2 Under WRITE 1, add the **canonical-order confirmation**: the canonical field order already
      dispatches `changeEpics` before `attributionWarnings`, which is also the safer partial order —
      losing the warning keeps the durable backlog↔change link and keeps the entry **gated** (the gate
      keys on *any* `changeEpics` id), while the reverse would orphan real change folders from the
      entry that produced them. State explicitly that this **confirms** the inherited order and creates
      **no exception**. Under WRITE 2, state that the baseline clear is a **payload** write preceding
      the commit, that this keeps the *every settling edit clears `runBaseline`* enumeration
      **complete** — the clear is in the same write **group**, merely not the same **dispatch** — and
      that the halt path's `notes` append is an outright-set scalar carrying **no** pre-write check.
      **Verify:** no second field-order rule is introduced anywhere in this slice.
- [x] 8.3 Add § **"When a write group does not complete"** with the universal rule — on any verdict
      other than `complete` the runner **halts**, performs **no write-group-level re-dispatch**, and
      reports the journal in full — plus the two independent reasons re-dispatch is forbidden:
      ambiguity is resolved by re-read never by retry, and the halt path's `notes` append is **not
      idempotent**. Then the three per-write-point rules. **WRITE 0:** the epic is **not taken** and
      `ptp-full` is **not invoked**; the round is **consumed** (the counting rule counts epics
      *started*, and task 10.2's carry-forward extends it to an attempted-but-incomplete take); the run
      **halts rather than skipping** to the next ready epic, because the transport is a shared resource
      so the next epic almost certainly fails identically, and skipping would burn rounds silently and
      scatter stranded baselines; a stranded `runBaseline` on a `pending` entry is **inert** — WRITE 0
      precedes `ptp-full`, so no work was done — deliberately **not** a stale entry, **not** gated, and
      **not** flagged, and the next take overwrites it, all of which the report SHALL state. Add the
      **unreachable shape**: `in-progress` with a **null** baseline can never arise from WRITE 0,
      because `status` is dispatched last and only after `runBaseline` landed. **Verify:** the stale
      definition and the gate trigger are cited and neither is amended, and the unreachability is
      derived from the ordering rather than asserted.
- [x] 8.4 Write the **WRITE 1** rule — the core of the runner wiring. On a non-`complete` WRITE 1 the
      runner **HALTS and does NOT dispatch WRITE 2**, leaving the entry `in-progress` with
      `runBaseline` **still set**. State why: that state **is** the stale-entry definition, so the
      entire recovery contract applies with **no new machinery**; and state that WRITE 1 has **no
      commit stage**, so the status-commit invariant has nothing to defend there — which is what makes
      this the one genuinely new crash shape. **First state what task 1.4's carrier record makes of the
      split:** under the landed mapping `changeEpics` and `attributionWarnings` share the body carrier, so
      WRITE 1 is **one** dispatch carrying two journal rows and the split below is **unreachable through
      that carrier** — write it as the **conditional** rule that applies if the two are ever separately
      dispatchable, never as a live residual. **Then split the two dispatch positions:** a failed
      `changeEpics` dispatch (the first) leaves **no id and no warning from this attempt**, so the
      report SHALL say **no durable link landed** and SHALL NOT report a lost-warning residual; a
      failed `attributionWarnings` dispatch after `changeEpics` landed leaves the durable link without
      its warnings and carries task 8.5's residual. **Verify:** the rule is normative ("HALTS", "does
      NOT dispatch"), the stale definition is cited rather than restated, and neither shape's report
      claims what the other's dispatch produced.
- [x] 8.5 Write the **residual**, scoped to the failed-`attributionWarnings` case only **and conditional
      on the two fields being separately dispatchable at all** (task 1.4 records that under the landed
      mapping they are not, so this is written as a conditional and the halt report SHALL NOT present it as
      a live outcome while they share a carrier): reconciliation
      **skips** a recovered prefix already in `attributionWarnings`, so if the warning write was the one
      lost that skip does not happen and the prefix is instead appended to `changeEpics` as
      `folder-diff-unconfirmed` — a lost **warning** reappearing as a **provisional claim**, an
      inversion from *judged not ours* to *provisionally ours*. State the mitigation (`disown` drops
      exactly the provisional ids) and require the halt report to name the prefixes the failed warning
      write was carrying. **Verify:** it is stated as a residual, not as an acceptable equivalence, and
      the no-residual case of a failed `changeEpics` dispatch is stated beside it.
- [x] 8.6 Write the **WRITE 2** rule: on any non-`complete` verdict **other than `unresolved-commit`** the
      partial state is `in-progress` (`status` is the
      group's last dispatch), and — WRITE 2 being **two carrier dispatches**, the body then `status`
      (task 2.9) — **which** shape results depends on whether the **body write** landed:
      body landed → the **null-baseline residual** of § 6 **with the `notes` line appended**, the gate
      still applying on existing holdings and every refusal stating **no diff was possible**; body did not
      land → the baseline is **still set and no `notes` line was appended**, the ordinary stale shape,
      recovered with a diff available and no such refusal wording. **State that the `notes` line is NOT an
      independent variable:** it rides the same body carrier as the clear, so the two land together and no
      report may describe the baseline cleared with the halt line lost, or the reverse. State the
      `unresolved-commit` exception per task 4.6 — status **unknown**, neither shape asserted. State that
      the recovery machinery handles **both** shapes
      unchanged, and that because WRITE 1 landed the ids first, the gate fires on ids in both.
      **Verify:** no sentence claims the baseline-still-set shape has nothing to diff, no sentence treats
      the `notes` line as separately losable, and no
      disposition, gate row, or availability-table row is restated.
- [x] 8.7 Add the **never-yields-`done` check** — a check, not a restatement: a partial write can never
      reach `done`, because `status` is the single last dispatch of its group, so `done` is either
      fully committed or never written. **Verify:** the check cites *recovery never yields `done`* and
      adds no rule to it.
- [x] 8.8 Rewrite § *Preconditions* as a **five**-step list: 1 `codex.mode` (unchanged text), 2
      `rounds:` parse + residual refusal (unchanged text), 3 **resolve the backlog config and evaluate
      the capability preflight verdict** (new), 4 the `parallel` posture (unchanged text, renumbered),
      5 the branch guard (unchanged text, renumbered). Update the closing sentence to "**all three**
      aborting preconditions — steps 1, 2, and 3 — precede the branch guard", and **update every other
      place in the skill that counts them**, in particular the load-and-validate section's STOP-scoping
      paragraph. Record the placement rationale: pure-argument refusals cost nothing and must precede
      any act touching the outside world, and the preflight is the first such act; the `parallel`
      posture aborts nothing and stays adjacent to the guard. Add the **verdict disposition table**
      using task 1.3's recorded vocabulary, with the rule that a verdict permitting only reads **STOPs**
      a writer — the runner's first act on a taken epic is a write — converting a mysterious WRITE-0
      failure into a clear precondition STOP; and that the verdict is resolved **once per invocation,
      never per epic**, a backend degrading mid-run surfacing as a write failure or a store-defect halt
      rather than as a re-preflight. **Verify:** steps 1, 2, 4, and 5 are byte-identical to their
      pre-change text apart from the numbers, and the disposition table uses the landed verdict names
      rather than invented ones.
- [x] 8.8a Wire task 3.1a's runner disposition into § *Recomputation*: when the recomputed read **withholds**
      the ready set under degraded scope, the runner **refuses at the top of that iteration**, naming
      archived unreachability, and **does NOT** classify it as the empty-recomputed-ready-set terminal
      state. **Verify:** no sentence lets a withheld ready set be read as an exhausted backlog, and the
      empty-ready-set rung's trigger is left otherwise unchanged.
- [x] 8.9 Add **`store-write halt`** to § *Terminal states* — trigger: a store write group returned a
      non-`complete` verdict; defect: no (a transport or concurrency failure, reported). Insert it at
      **rung 0** of the ladder, **above `halted`**, and record the reason: on a non-converged epic whose
      WRITE 2 failed, `halted`'s bucket row asserts the entry is **`blocked`** and it is **not** — it is
      still `in-progress` — so reporting `halted` would be **false**. Require its report to **also**
      name the non-convergence WRITE 2 was recording, so the information is reported under the honest
      label rather than lost. **Scope the convergence-decision section's sentence** that a non-converged
      epic *is marked `blocked` and halts the whole run*: that marking is what a **completed** WRITE 2
      group records, and a group that does not complete leaves the entry `in-progress` and classifies as
      `store-write halt` — the halt itself, the convergence decision, and the all-or-nothing collapse
      unchanged. Update the state **count** everywhere it appears, using task 1.7's recorded surviving
      set, **including the YAML frontmatter `description`**, which is the skill's discovery text and
      would otherwise contradict the body. **Verify:** the existing rungs are unchanged in order and
      content, `store-write halt` sits above `halted`, and no surviving sentence asserts the old count.
- [x] 8.10 Add `store-write halt`'s **required report content** as a **three**-row per-write-group table
      (WRITE 0 / WRITE 1 / WRITE 2), additional to the journal obligation and never replacing it.
      **WRITE 0:** the epic was not taken and `ptp-full` was not invoked; whether a `runBaseline` was
      stranded on a `pending` entry; that the stranded value is **inert** and the next take overwrites
      it. **WRITE 1:** the entry is left `in-progress` with `runBaseline` set, **deliberately**, and
      WRITE 2 was **not dispatched**; **which dispatch failed** and therefore whether a durable link
      landed at all; on a failed `attributionWarnings` dispatch, the prefixes it was carrying and task
      8.5's residual; that a resuming `/ptp:backlog-run` cannot take the entry and will report it as
      un-reconciled, **naming which clause will do so**; and `/ptp:backlog-edit` as the repair.
      **WRITE 2:** the epic's convergence verdict; the entry's actual status; **which of task 8.6's two
      shapes resulted** (the `notes` line's presence following from that shape, never reported as an
      independent fact); and, for the null-baseline shape,
      § 6's full four-part report obligation. State the **remaining-ready count's basis** for this
      state: the last successfully validated read, adjusted only by status changes the journal confirms
      were **committed** — none from the failed group, but a **prior completed** group's does count —
      labelled **stale** and never `unavailable`. **Verify:** the table has exactly three rows, each
      names the entry's resulting status and a repair path, and no `/ptp:backlog-continue` report
      obligation appears in this skill.
- [x] 8.11 **Rename `file-defect halt` to `store-defect halt`** throughout the skill, the command file,
      and the spec delta. There is no file. Record the rename as a decision — with no dual-backend to
      keep byte-identical, the rename is free and the old name would be a lie — and state its trigger as
      a **mid-run** re-read that fails validation against the read path's fatal conditions. **Verify:**
      `grep -rn "file-defect" skills/ commands/ openspec/changes/0042_04_*` returns nothing, and the new
      name is the literal `store-defect halt` in every artifact — two implementations must not be free
      to print different words for one rung.
- [x] 8.12 Add **`take-failed`** to § *The terminal report*'s bucket table: meaning — the epic whose take
      write did not complete; entry status — **unchanged by this runner**, normally `pending` but printed
      as the entry's **actual** status wherever the take halted on a `status` pre-write-check difference,
      for exactly the reason the `halted` row's nominal `blocked` is corrected below — a nominal status
      cell must never assert what the detector-not-a-lock check cannot know; **at most one** per invocation;
      **mutually exclusive with `halted`** (a take failure halts before `ptp-full` runs, so no epic can
      both fail its take and fail to converge in one invocation). Record why it fits none of the three
      existing buckets: not `processed` (no `ptp-full` ran), not `halted` (that row asserts `blocked`),
      not `never-started` (a write **was** attempted and may have landed a baseline). Add it to
      § *Nesting the per-slice reports* as a further row shape with **no** three-bucket output to nest,
      alongside `never-started`, saying so under its own label rather than fabricating buckets. State
      that a WRITE-1 or WRITE-2 failure keeps the epic in the **`halted`** bucket with the entry's
      **actual** status printed instead of the bucket's nominal `blocked`, and **widen that bucket's
      meaning** to cover an epic whose post-`ptp-full` write group failed **whether or not its
      `/ptp:full` converged**, requiring such a row to print the convergence verdict so a converged epic
      is never hidden behind a halt label. Update the "exactly three buckets" sentence and the YAML
      frontmatter `description`. **Verify:** no fabricated empty report is produced for a `take-failed`
      row, and the frontmatter no longer contradicts the body.
- [x] 8.13 Add the **every-rung un-reconciled listing**: on **every** terminal state, the terminal
      report names any entry left `in-progress` that this invocation did not take, as un-reconciled,
      **distinguishing the baseline-set shape from § 6's null-baseline residual**, and pointing at
      `/ptp:backlog-edit`. Record why it is needed rather than optional: the pre-existing clauses fire
      only when the lingering entry **blocks** the remaining work or **is** the remaining work, and with
      dependencies gone the first cannot fire at all, so a resuming run with unrelated ready epics that
      exits on **rounds exhausted** reaches neither — and the bucket contract puts a pre-existing
      `in-progress` entry **outside** the buckets. **Verify:** exactly **one** report clause is added;
      **no** new terminal state, bucket, field, disposition, gate trigger, or ready-set rule accompanies
      it; and the halting invocation's own report is required to name which clause will surface the
      shape it is deliberately leaving.
- [x] 8.14 Amend § *Recomputation* by exactly two additions and no subtractions: **cost is reported, not
      capped** — the terminal report states the number of store reads performed, and **no caching is
      introduced**, because a mid-run hand edit is more likely on a board (one click) than in a file and
      re-reading is what catches it; and the **window widens** — "shrinks the window to a single
      iteration" becomes *a single iteration plus the duration of a write group*, a group being many
      round trips rather than one write, with the pre-write check narrowing it for the merge-written
      collections and `status` and **closing it for nothing**. **Verify:** nothing is removed from the
      section, and no sentence lets a reader conclude the ready set is static and cacheable.
- [x] 8.15 Add a **sixth item** to § *The pre-run blast-radius announcement*: backlog status writes land
      on a **shared board, immediately, outside git, visible to the whole team**, and are **not undone
      by discarding the feature branch**. State that today's item 4 is true of the **code** and now
      false of the **backlog**. Confirm it remains an **announcement, not a confirmation gate**, the
      existing judgment call being unaffected because scope is still bounded twice, by the round cap and
      by the ready set. **Verify:** items 1–5 are byte-identical and the count is now six.
- [x] 8.16 Add § **"Recovery is inherited whole"** as a citation block naming the stale-`in-progress`
      definition, the change-prefix set, additive **change-folder** reconciliation, the gate, the
      availability table, the dispositions, *every settling edit clears `runBaseline`*, and *recovery
      never yields `done`* as `ptp-backlog`'s — with the statement that the change-prefix set is
      **storage-independent because it describes the repository**, so a board-backed backlog still
      snapshots and diffs **local change folders** and `diff = after \ runBaseline` remains a diff
      between identically-defined sets. Name the only store-specific facts: `runBaseline` is one
      serialized collection field, it is merge-written and therefore pre-write-checked, and it is
      emptied as a **field-value clear**. **Verify:** the section is citations plus those three facts,
      with **zero** restated rules.
- [x] 8.17 Add to § *No fan-out* the **second, independent ground**: every concurrent epic would write
      **the same board**, with no locking and with the pre-write check explicitly not a lock. State the
      rule is unchanged and gains a ground, and re-state that "no fan-out" must not be misread as
      disabling per-epic `parallel.mode`. **Verify:** `ptp-parallel-fanout` is referenced and
      unmodified.

## 9. `/ptp:backlog-continue` wiring

- [x] 9.1 In `skills/ptp-backlog-continue/SKILL.md` § *Precondition order*, insert the config resolution
      + preflight gate as **step 2**, before the read and target selection, renumbering the read/select
      step to 3 and the branch guard to 4. Record why the gate precedes selection: a command that
      provably cannot write should not select a target and thereby imply it might act. Reuse task 8.8's
      disposition table **by citation**, not by copying it. **Verify:** the "both aborting preconditions
      precede the branch guard" sentence becomes "all three", and steps 1, 3, and 4 are otherwise
      byte-identical.
- [x] 9.2 In § *The transition, and only then*, add the **stage mapping** for the guarded `blocked` →
      `done` resume write: payload = the `runBaseline` clear (normally `skipped-identical`); commit =
      `status: done`. State that the guard **owns** the write shape and that this adds only the dispatch
      mapping. Add the **retain-by-planning-no-write** clarification: *retain `changeEpics` exactly
      as-is* means **plan no write for that field**, so it never appears in the journal, can never be a
      `failed` row, and needs no pre-write check — and state the payoff, that the candidate predicate
      (`blocked` with non-empty `changeEpics`) therefore **survives every partial failure** of this
      write. **Verify:** the guard is cited and its numbered write-shape steps are not restated, and the
      payoff sentence is present, because it is what makes task 9.3 valid.
- [x] 9.3 Add the **partial-write recovery** paragraph: a resume write whose verdict is neither `complete`
      **nor `unresolved-commit`** leaves the entry
      `blocked` with `changeEpics` intact, which is **exactly what the guard already prescribes** when a
      prefix fails to settle; recovery is the command's own § *Retry shape* — a later **bare**
      re-invocation re-selects the same candidate, finds every prefix absent (step 1 skips and notes
      them as already-archived), and reaches the write again, where the baseline clear re-dispatches as
      `skipped-identical`. **State `unresolved-commit` as the exception**, per task 4.6's scoping rule: the
      `done` commit may or may not have landed, so the report names **both** possible statuses, asserts
      neither, does **not** claim the entry remains `blocked`, does **not** promise convergence (that
      promise rests on the candidate predicate still holding, which a landed `done` would falsify), does
      **not** report the epic finished, and directs the user to **inspect the entry** before re-invoking.
      **Verify:** § *Retry shape* is cited, not rewritten, no new flow is added, and the convergence promise
      is scoped to the verdicts that establish the commit did not land.
- [x] 9.4 Map the mandated pre-write step — *"re-read and re-validate and re-confirm the target is still
      `blocked` with the same `changeEpics`"* — onto the two re-reads: the pre-dispatch snapshot **is**
      the re-read-and-re-confirm, and the pre-write field check covers `status` and `runBaseline`;
      `changeEpics` needs no check because no write is planned for it. **Verify:** the mapping cites
      both re-reads by their names in `skills/ptp-backlog-write/SKILL.md`.
- [x] 9.5 Add one **hard rule**: **never report the epic as finished on a non-`complete` resume write** —
      the guard permits `done` only as this invocation's own result, and an uncommitted-partial write
      has not produced it. Add to § *Report contract* shape 2 (bare flow, partial) that such a write is
      reported with its verdict, its journal, the entry's status — phrased as **what this invocation
      knows** (it committed no transition, so the entry is at the status the snapshot observed, normally
      `blocked`), printing the **actual** value where the group halted on a `status` pre-write-check
      difference, and never as a claim that the entry is certainly still `blocked` — and the statement that a
      later bare re-invocation converges. State that the **issue-text flow is untouched** by this slice
      except through the step-2 preflight gate, because it writes no backlog entry at all. **Verify:**
      the hard rule is appended without reordering or rewording any existing rule, and report shapes 1,
      3, and 4 are unchanged.
- [x] 9.6 Modify `commands/backlog-run.md`: the precondition list becomes five steps with the preflight
      gate as step 3; the terminal-state and bucket mentions gain `store-write halt`, the
      `store-defect halt` rename, and `take-failed`; the announcement mention gains the sixth item —
      each as a **citation** to `skills/ptp-backlog-run/SKILL.md`. Modify `commands/backlog-continue.md`:
      the precondition list gains the preflight gate as step 2. **Verify:** `git diff` on each touches
      only those lists and pointers; the argument grammars, the `rounds:` section, the
      unwrapped-outer-session contracts, the residual-argument refusals, target selection, both continue
      flows, and both hard-rule lists are byte-identical.

## 10. Spec deltas

- [x] 10.1 Write `specs/backlog/spec.md`. `## ADDED Requirements`, each unconditional: the **ordered
      write sequence** with `status` last and the status-commit invariant; the **backstop refusal**; the
      **two re-read rules** with their field categories and the not-a-lock clause; the **write journal**
      with its six outcomes, its six terminal verdicts, fail-stop, and **no compensating writes**; the
      **ambiguous-create scan** with its match-set comparison and completeness requirement; the
      **id-less item's report-and-manual-repair obligation** and its two usable repairs — stated as a
      **report** obligation and never as a refusal, an id-less item being an **unmanaged item** that blocks
      nothing; the **orphan repair** split by the identity
      row's outcome; and **the `runBaseline`-clear dispatch rule** with its accepted residual, its
      two-layer detection rule, and its four-part report obligation. `## MODIFIED Requirements`, each
      carrying every unchanged clause forward **verbatim** and altering only what this change makes
      false: */ptp:backlog-add creates one backlog entry from a free-text request* (its single
      whole-file write and its "no intermediate state exists" claim); */ptp:backlog-edit edits exactly
      one backlog entry in exactly one write* (step 7's one whole-file write, and the refusal-versus-
      failure distinction in its atomicity paragraph); *A stale in-progress entry is reconciled before it
      can be settled* (the "reachable only by hand-edit" provenance clause and the single-write
      rationale); *A stale in-progress entry is flagged without asserting a crash* — the **read-only
      view's** flag, which **no sibling slice touches**, on three counts: its "sets `in-progress` and
      `runBaseline` in a **single write**" clause is a member of the § 1.5 class and becomes a write
      **group**; its "a **file** read cannot distinguish" noun survives a store with no file; and its
      predicate (`in-progress` **and non-null** `runBaseline`) does **not** cover § 6's null-baseline
      residual, which is also outside the ready set and unreachable by the runner and would therefore be
      surfaced **nowhere** — so the requirement gains a clause surfacing that shape **distinctly**, with
      the conditional register and the `/ptp:backlog-edit` recommendation unchanged;
      *The reconciliation gate offers only the dispositions the availability table allows*
      (the every-settling-edit clause); and *Cancelling a blocked or stale in-progress entry carries the
      same guard* (both mandatory-clear clauses). **Verify:** every requirement carries at least one
      `#### Scenario:`, and every requirement's **first line** contains SHALL or SHALL NOT — the
      validator inspects only the opening line, so no SHALL may wrap onto line 2. **Verify also:** each
      MODIFIED requirement's carry-forward alters only the clauses named here, and the merged reading
      asserts no single durable write, no whole-file IO, and no hand-edit-only provenance.
- [x] 10.2 Write `specs/backlog-run/spec.md`. `## MODIFIED Requirements`: *Outer-session preconditions
      run in a fixed order with one branch guard* (five steps, all three aborting ones before the guard,
      the verdict dispositions); *The pre-run blast-radius announcement* (six items); *Loop-terminal
      states are classified and reported distinctly* (the closed count updated per task 1.7, the ladder
      gaining rung 0, `halted`'s unqualified "full stop" priority qualified, and the `file-defect halt`
      row renamed `store-defect halt`); *The terminal report uses backlog-level buckets with per-slice
      reports nested verbatim* (the closed count updated, the `take-failed` row added, the `halted`
      row's `blocked` entry-status cell and its meaning widened); *Per-epic execution uses a two-write
      status write-back protocol* (each write point read as a write **group**, WRITE 0's "in the same
      write" and WRITE 2's clear mapped onto payload-then-commit, and the one-write scenario corrected);
      *Non-convergence halts the whole run* (its unconditional "SHALL be marked `blocked`" made
      conditional on the settle group **completing**, the halt itself unchanged); *The ready set is
      recomputed after every epic* (the no-locking window sentence widened by a write group, cost
      reported, no caching); and *The `rounds:{count}` per-invocation token* (the counting rule extended
      to **any** take write group whose verdict is not `complete`, **`refused` included** — keyed on the
      **verdict**, never on whether anything was dispatched, since the take's first planned row is the
      pre-write-checked `runBaseline` and a difference there refuses with nothing dispatched while the run
      has already halted). `## ADDED Requirements`: the per-write-point stage mapping; the halt-before-WRITE-2
      rule with its two dispatch positions and the `attributionWarnings` residual; the WRITE-0 and
      WRITE-2 partial shapes; `store-write halt` at rung 0 with its three-row report content;
      `take-failed`; the every-rung un-reconciled listing; and the shared-board fan-out ground.
      **Verify:** same SHALL-on-the-first-line rule; every MODIFIED requirement carries its unchanged
      clauses verbatim; each carry-forward that touches the new state or the new bucket carries **only**
      its existence, position, status and one-line condition, the reason it outranks `halted` and its
      report content staying in the ADDED requirements; and no sentence in the merged reading asserts
      the old state count, the old bucket count, a `blocked`-only `halted` entry status, a single
      durable write per write point, two aborting preconditions, or an unconditional `blocked` marking
      on non-convergence.
- [x] 10.3 Write `specs/backlog-continue/spec.md`. `## MODIFIED Requirements`:
      */ptp:backlog-continue identifies the single halted epic without guessing* (the read goes through
      the store, and the preflight gate precedes selection — every other clause, including the candidate
      predicate and the zero/one/many outcomes, carried forward **verbatim**) and *A bare invocation
      finishes the halted epic end-to-end* (the resume transition's "in one write" read as **one write
      group**, with the prefix loop, its five steps, the only-once-every-prefix-archived condition, and
      the remains-`blocked` outcome carried forward verbatim — except that the remains-`blocked` clause for
      a **failed write group** is scoped to exclude `unresolved-commit`, where the `done` commit may have
      landed and the status is reported **unknown** instead; a prefix that fails steps 3–5 still leaves the
      entry `blocked` unconditionally, that being a failure before any write). `## ADDED Requirements`: the resume
      write's stage mapping; retain-by-planning-no-write and its predicate-survives payoff; the
      partial-write retry recovery; the pre-write mapping onto the two re-reads; and the
      never-report-finished hard rule. **Verify:** same SHALL-on-the-first-line rule, and the candidate
      predicate and the zero/one/many outcomes are unchanged.
- [x] 10.3a Write `specs/backlog-github-projects/spec.md`. `## MODIFIED Requirements`: *The read path
      installs every writer's refusal*. `0042_03` installed exactly one refusal per writer worded over
      **the write path being unshipped**, and bound its successor in terms — *"no second,
      divergently-worded refusal SHALL be added by any later change, **which SHALL amend this one
      instead**"*. This change ships that write path, so the refusal's antecedent lapses and the
      requirement is **amended here**; without this delta the archived spec would carry a published
      requirement stating all four writers refuse, contradicting this slice's own writer requirements
      outright. Amend rather than remove, because two clauses must **survive**: the **no-fallback**
      guarantee (extended to bind the **error path** — no failed, partial, or unresolved write is
      compensated, mirrored, or recorded anywhere but the board and the report) and the **one refusal per
      command** rule — carried forward **unweakened and unchanged in scope**, NOT re-scoped to *per ground*,
      which would license a second refusal contract per command; the surviving grounds (writer eligibility,
      the preflight's read-only and unusable verdicts, degraded scope, and an unwritable carrier — each
      cited, none restated) are **conditions within that one refusal contract**, each naming its own cause
      when it fires. Record that the **precedence clause lapses with the refusal it served**: it existed
      to govern over surviving file-shaped writer clauses that this change **rewrites** instead, so no
      artifact may retain a claim that a file-shaped writer description is merely unreachable.
      **Verify:** the requirement's first line contains SHALL; it carries at least one `#### Scenario:`;
      the no-fallback prohibition is unweakened; no surviving sentence anywhere in the merged reading says
      a writer refuses because the write path is unshipped; and `0042_03`'s amend-don't-duplicate
      instruction is honoured — this change adds **no** second refusal requirement.
- [x] 10.4 Update `README.md`: quick-reference lines for the four backlog writers noting that each
      refuses under an unusable backlog store; a **Skills-table row** for `ptp-backlog-write`; and a
      version-history entry. Bump the patch version in `.claude-plugin/plugin.json` and
      `.claude-plugin/marketplace.json`. **Verify:** both manifests carry the identical new version, gain
      **no** command-list entry (auto-discovery picks commands up), and no other README section changes.

## 11. Verification

- [x] 11.1 **Desk-simulate a partial failure mid-sequence — mandatory, and the central check of this
      slice.** For each of the three operation shapes — a **creation** (`/ptp:backlog-add`), a
      **field-only edit**, and a **settling edit** (a disposition that clears `runBaseline` and moves
      `status`) — inject a failure at **every carrier dispatch position** in turn, using task 1.4's
      carrier record so the walk matches the dispatches the store actually performs rather than an assumed
      one-per-field set (a creation is **three** dispatches; a settling edit's body write carries the
      reconciliation appends **and** the baseline clear together), and write out for each: the
      journal rows with their outcomes — **every row of a shared carrier carrying that carrier write's
      outcome** — the terminal verdict, the resulting entry status, whether
      `runBaseline` is set or cleared, and the repair path the report directs. **Verify, case by case:**
      no case yields `committed-partial`; no case yields a status the operation did not commit; a
      failure at the commit row is `uncommitted-partial` (or `unresolved-commit` when its verification
      read could not be completed) and **never** `refused`; a failure at the **first** dispatched write
      is `uncommitted-partial` with an empty landed set and **never** `refused`; the field-only edit
      succeeding reaches `complete` with **no** commit row and is never mislabelled
      `uncommitted-partial`; every non-`skipped-identical` row of a **later dispatch** than the first `failed`
      or `unresolved` one is `not-dispatched`, while the failing carrier write's own other changed rows
      share **its** outcome rather than being called never-sent; and
      **no case issues a compensating write of any kind**. Record every walk-through in the task report.
- [x] 11.2 **Desk-simulate the `runBaseline` residual — mandatory.** From task 11.1's settling-edit
      walk, take the case where the `runBaseline` clear **landed** and the commit did **not**.
      **Verify:** layer 1 of the detection rule fires from the journal alone; the report carries all
      four parts of the obligation, the **cleared value verbatim** among them; the entry is
      `in-progress` with a null baseline; a later `/ptp:backlog-edit` **still gates** it (the trigger
      being `in-progress` plus a status-changing instruction), does **not** reconcile it, and states
      **no diff was possible**; and a re-issued identical instruction converges, the reconciliation
      appends and the clear both reporting `skipped-identical`. Then walk the **cancellation** variant
      and verify the cancellation guard re-applies in full, its acknowledgement included. Record both
      walks.
- [x] 11.3 **Desk-simulate the runner's three write groups — mandatory.** Inject a failure at each
      **carrier dispatch** — not at each mapped field — of WRITE 0, WRITE 1, and WRITE 2 (both the
      converged and the non-converged variant), using task 1.4's recorded carrier partition, so the
      simulation walks the dispatches the store actually performs rather than an assumed one-per-field set.
      **Verify:** a WRITE-0 failure yields `take-failed` with a `pending` entry and an inert stranded
      baseline; a WRITE-1 failure yields `store-write halt` with the entry `in-progress`, the baseline
      **still set**, and WRITE 2 **not dispatched** — walked with the **body carrier** write failing (both
      rows share that outcome: no id, no warning, **no** residual reported), **and** walked a second time
      against the hypothetical in which the two are separately dispatchable, confirming that the
      lost-warning residual is reported **only** in that branch and is otherwise absent from the report; a WRITE-2 failure yields
      `store-write halt` with the entry `in-progress` and the baseline **cleared or still set according
      to the dispatch position** (walk both), its report also naming the convergence verdict; and no
      case yields `done` or `blocked` from a non-`complete` group **other than
      `unresolved-commit`**. **State that scope rather than the absolute**, per task 4.6's scoping rule: an
      `unresolved-commit` WRITE 2 is exactly the case in which a fully-applied `done` or `blocked` whose
      acknowledgement was lost is possible, so walk it as its own case and verify the report names **both**
      possible statuses, asserts neither, prescribes neither residual shape, and directs inspection before
      any repair — the terminal state still being `store-write halt`.
- [x] 11.4 **Desk-simulate the resuming invocation — mandatory.** Starting from task 11.3's WRITE-1
      partial state, run a fresh `/ptp:backlog-run` on desk in three variants: (i) no `pending` entry
      remains; (ii) unrelated `pending` epics exist and the run consumes its round cap; (iii) unrelated
      `pending` epics exist with no cap pressure. **Verify:** (i) classifies as **under-supply** with the
      entry named as **un-reconciled**, pointing at `/ptp:backlog-edit` rather than calling the backlog
      exhausted; (ii) classifies as **rounds exhausted** and the report **still** names the lingering
      entry, via task 8.13's clause; (iii) takes the next `pending` entry in the ready set's own order,
      never the lingering `in-progress` one. In **all three** the entry is never taken and never re-run,
      and the listing distinguishes the baseline-set shape from the null-baseline residual. **Then walk
      `/ptp:backlog-edit` over it in the TWO branches task 11.3 produced, which are mutually exclusive and
      SHALL NOT be merged into one walk:** (a) from the **actual** shared-body failure — no `changeEpics`
      id landed, so verify the gate does **not** fire on a landed id, that reconciliation recovers every
      diff prefix as it does for any stale entry, and that **no** lost-warning residual is reported; and
      (b) from the **hypothetical** separately-dispatchable-carrier branch — `changeEpics` landed and
      `attributionWarnings` did not — so verify the gate fires on the landed id and that the lost warning's
      prefix surfaces as a `folder-diff-unconfirmed` id which `disown` would drop. Record which branch each
      conclusion belongs to, and state that (b) is **unreachable under the landed mapping**.
- [x] 11.5 **Desk-simulate the resume write — mandatory.** Inject a failure at each dispatch of the
      guarded `blocked` → `done` write after every prefix has archived. **Verify:** the entry stays
      `blocked` with `changeEpics` intact; the candidate predicate still holds; a later bare
      re-invocation re-selects it, skips every absent prefix, and reaches the write with the baseline
      clear reporting `skipped-identical`; and **no** case reports the epic as finished.
- [x] 11.6 **Uniqueness sweep.** `grep -rn` over `skills/**` and `commands/**` for the ordered sequence's
      stage names, the six outcomes, the six verdicts, the backstop refusal, the two re-read rules, the
      creation-scan rows, the stale-`in-progress` definition, the change-prefix-set formula, the
      availability-table rows, and the disposition outcomes. **Verify:** every write-path rule resolves
      to `skills/ptp-backlog-write/SKILL.md` plus citations only, and every inherited rule resolves to
      `skills/ptp-backlog/SKILL.md` plus citations only — **no restated copy** in any second skill or
      command file. Confirm the runner-side halt rules live only in `ptp-backlog-run` and the resume-side
      rules only in `ptp-backlog-continue`, neither leaking into the other. (Spec deltas and `design.md`
      are the normative statement and the rationale of this slice's own new rules, so a rule appearing
      in a delta **and** its owning skill **and** `design.md` is the intended shape, not a violation.)
- [x] 11.7 **Dead-model sweep.** `grep -rni` this slice's own output — the new skill, both runner skills'
      new sections, all four command files' changed lines, and all **four** spec deltas — for
      `local-files`, `backend`, `atomic:`, `dependencyTracking`, `capability flag`, `store abstraction`,
      `registry`, `dependsOn`, `dependencyEvidence`, `dependencyRejected`, `detection`, `starvation`,
      `topolog`, and `substitute contract`. **Verify:** no hit describes a second backend, a capability
      declaration, a dependency field, a detection pass, or the ordered sequence as a substitute for an
      atomic contract. Any hit is a defect to fix in place, not to report.
- [x] 11.8 Run `npx -y openspec validate 0042_04_github-projects-write-path-and-wiring --strict`.
      **Verify:** it passes. Fix validation errors **without changing direction**; if a fix would change
      direction, report it instead of applying it. Then re-run tasks 11.6 and 11.7's greps once more and
      confirm both are still clean after any validation fixes.
