# Tasks — 0041_05_github-projects-write-path

> **For agentic workers:** use `superpowers:subagent-driven-development` or
> `superpowers:executing-plans` to work this plan task by task.

**Goal:** implement the write half of the backlog store over GitHub Projects — a backend that declares
**`atomic: false`** and **`dependencyTracking: false`** against `0041_02`'s capability flags — by supplying,
as the substitute contract an `atomic: false` backend owes, a deterministic ordered write sequence whose
commit point is `status`, an explicit partial-failure contract, and a field-scoped never-a-blind-write rule.
No dependency data is written and detection never runs.

**Architecture:** one new prose skill (`ptp-backlog-projects-write`) owning Rule W, Rule R, and the
write journal; two command files gaining a backend-selected persistence step; nothing else.

**Tech stack:** Markdown skill/command contracts in a Claude Code plugin. No code and no test runner —
every task's gate is an explicit **Verify:** check plus, for task 6, a desk-simulation of failure at
each stage.

## Global constraints

- **Additive only.** No text authored by `0036_01`–`0036_04`, `0038_01`, or a `0041_*` sibling is
  rewritten. **One addition into sibling-authored text is in scope and is the only one:** task 2.5b records
  this backend's **`atomic: false`** declaration at the site task 1.4a identifies — `0041_04`'s backend store
  skill and/or its registry row — which `0041_04` explicitly left to this slice. It **adds** a declaration and
  rewrites nothing: not the mapping, not the read path, not `0041_04`'s own `dependencyTracking: false`. Every
  other sibling-authored line stays byte-identical, and no further edit into a sibling's file is authorized by
  this carve-out.
- **This backend declares `atomic: false` and `dependencyTracking: false`** against `0041_02`'s
  backend-capability flags (`design.md` §0.1). Two consequences bind every task below. **(a)** Rule W, the
  journal, and Rule R **are** the substitute contract `0041_02` requires of an `atomic: false` backend —
  they are tied to that hook, never presented as an exception to it or as an open cross-slice conflict.
  **(b)** **No task may add a write, a journal row, an R2 category, a report clause, or a detection
  invocation for `dependsOn`, `dependencyEvidence`, or `dependencyRejected`.** Those fields are not stored
  here and detection never runs. `design.md` §0.2 lists what that makes moot; any task text that would
  reintroduce one is a defect, not a convenience.
- **Never restate an inherited contract.** The
  additive-only prohibitions, the report obligation, the nine-code validator, writer eligibility, the
  eight-row transition table, guards 1–4, and the recovery/reconciliation machinery are **cited**, never
  copied. The **detection contract is neither cited as applying nor restated**: it does not apply to this
  backend at all.
  **Where the line falls, stated once so the sweep of task 9.2 is decidable rather than unsatisfiable.**
  *Citation* — permitted, and unavoidable for this slice's work — is naming an inherited element by its
  **identity** (a transition by its `from` → `to`, a guard by its number, a phase by its number, a problem
  code by its spelling, an inherited clause by a short quotation of the clause being mapped) and then
  stating **new write-path material about it**: its Rule W stage, its journal row, its partial-failure state.
  *Restatement* — forbidden — is reproducing an inherited element's **own substance** as if this slice
  defined it: a row's trigger or performer, a guard's acknowledgement requirement or refusal grounds, a
  phase's rules, a problem code's condition or class, the ready-set rule, the validator's fatal/structural
  split. So §1.2's derivation table and §1.6's mapping table are citations — every row names an inherited
  element and adds only this slice's ordering analysis — while copying the eight-row table's trigger and
  performer columns into the new skill would be a restatement.
- **`skills/ptp-backlog/SKILL.md`'s one-write sentence stays verbatim.** The JSON backend's invariant is
  not relaxed, reworded, or hedged.
- **Rule W's stage order, the primary-write-first / `status`-last answer, and its one justification
  appear exactly once** across the shipped plugin surface (`skills/`, `commands/`, `README.md`); the change
  artifacts and the spec delta under gitignored `openspec/` state them in specification form and are out of
  scope (tasks 3.2 and 9.2).
- **No locking, no rollback, no compensating write, no delete.**
- **Autonomous commands.** No clarifying questions, no `AskUserQuestion`, no approval pauses.
- Do **not** commit, push, or archive.

---

## 1. Preconditions (STOP-gated — five slices are being planned concurrently)

- [ ] 1.1 Read `skills/ptp-backlog/SKILL.md` and locate, by quoting them: the IO protocol's one-write
      sentence in *Phase 5 — apply and persist*, the *No locking, no blind writes* section's
      never-a-blind-write rule, the *Canonical write* numbered rules, the *Unrecognized keys are
      preserved* section, the tolerant read's never-default-a-required-field rule, and the *Repairing an
      out-of-enum `status`* section. **Verify:** all six resolve to real text. If any does not, **STOP** —
      this slice's every substitution is defined against them.
- [ ] 1.2 Confirm `0041_02`'s store abstraction exists and read its **write** side: the operation names,
      and wherever it states the write-atomicity contract per backend. **Verify:** this slice can
      implement that write side without declaring a second interface. If `0041_02` has not landed,
      **STOP** — do not invent an interface.
- [ ] 1.2a Confirm `0041_02` has **backend-scoped the inherited one-write requirements**. **This gate was
      UNMET as of `0041_02`'s second convergence but is now MET as of its third amendment**: `0041_02`'s
      delta now MODIFIES **nine** requirements (file contract, tolerant read, version gate, IO, id
      allocation, validation, ready set, `/ptp:backlog-edit`'s exactly-one-write requirement, and
      `/ptp:backlog-add`'s single-whole-file-write requirement) — the two writer requirements this task
      names are now scoped to `atomic: true` backends, with `local-files` provably unaffected (word for
      word) and this backend's declared substitute contract satisfying the `atomic: false` branch. Still
      **re-verify at apply time** (do not trust this note blindly) — read `0041_02`'s current
      `specs/backlog/spec.md` for the two MODIFIED requirements' headers and confirm the scoping language
      is still present. It owns "the per
      backend statement of the write-atomicity contract" (`design.md` §8), so the `## MODIFIED Requirements`
      that turns `openspec/specs/backlog/spec.md`'s unconditional *exactly one write* requirements into
      JSON-backend-scoped ones is **its** delta to author, not this slice's: authoring it here would rewrite
      inherited text, which the *Additive only* global constraint and success criterion 7 both forbid.
      **Verify:** after `0041_02` archives, a reader of the merged spec finds the one-write requirements
      scoped to the JSON backend, so this slice's backend-scoping requirement reads as a **consistency
      counterpart** rather than as an ADDED requirement silently reinterpreting an unconditional one. If
      `0041_02` did **not** scope them, **STOP and report** — the merged spec would otherwise assert both
      "exactly one write" unconditionally and a multi-write Projects sequence, and task 8.2's
      no-contradiction gate would be unsatisfiable. Do not resolve it by editing the inherited requirements
      here.
- [ ] 1.2b Confirm `0041_02` has **also** backend-scoped the inherited **"in the same write"** class — not
      just the two exactly-one-write requirements of task 1.2a. **Still UNMET, and this time deliberately
      so**: `0041_02`'s third amendment explicitly recorded this wider class as out of scope for that
      amendment (its `design.md` §10, `proposal.md`, and `TLDR.md` all now state plainly that the
      substitute contract preserves *ordering* but not *single-write co-location*, and that this class's
      wording is still unconditional). Do not treat 1.2a's now-met status as discharging this one — the
      class is larger and a partial amendment covering only 1.2a's two requirements leaves this class
      unconditional, exactly as `0041_02` itself now says. The class is larger and is normative both as
      SHALL text and as scenario outcomes in `openspec/specs/backlog/spec.md`: the transition table's
      `runBaseline`-on-take clause, guard 2's mandatory clear, the *every settling edit clears `runBaseline`
      in the same write* rule (including the out-of-enum `status` repair) — and, **for a tracking backend
      only**, detection's edge/evidence
      co-location and the edge-edit settlement clauses, which are moot for **this** backend
      (`dependencyTracking: false`) and which this slice therefore neither maps nor needs scoped, though
      `0041_02` may scope them for other backends. By the **same** ownership argument as task 1.2a —
      `0041_02` owns the per-backend statement of the write-atomicity contract — the scoping delta is
      **its**, and authoring it here would rewrite inherited text. **Verify:** after `0041_02` archives, a
      reader of the merged spec finds each such clause scoped, so this slice's dispatch mapping (`design.md`
      §1.6) reads as a **counterpart** rather than as a reinterpretation of an unconditional requirement. If
      the class was **not** scoped, **STOP and report** — the merged spec would assert both "in the same
      write" unconditionally and a multi-write Rule W sequence. Do **not** resolve it by editing the
      inherited clauses here, and do **not** narrow the check to the two requirements of 1.2a.
- [ ] 1.2c Confirm `0041_02` exposes **both backend-capability flags this backend declares** —
      **`atomic: true|false`** and **`dependencyTracking: true|false`** — and read what it requires of a
      backend declaring each `false`. **Verify:** (i) an `atomic: false` backend is permitted to supply a
      **substitute contract** in place of `write-document`'s never-partially obligation, and the substitute's
      required elements — an ordered write sequence with `status` last, an explicit partial-failure report,
      re-read-before-write, no compensating writes — are satisfied **as written** by Rule W (task 3), the
      journal (task 5), and Rule R (task 4), with **no** element of `0041_02`'s substitute left unimplemented
      and **no** second interface declared here. **Read the partial-failure element with the honest-unknown
      case in view and record the reading**: `0041_02` phrases it as reporting which fields and items landed
      and which did not, while this slice's `unresolved` / `unresolved-create` / `unresolved-commit` report a
      row's fate as **unknown** where it genuinely is. Confirm that this satisfies the element rather than
      departing from it — the element forbids asserting an outcome the writer does not have, and
      `landed`-or-`failed` on an unknowable row would be exactly such an assertion (`design.md` §0.1) — and if
      `0041_02`'s landed text is instead written so as to **exclude** an unknown outcome, **STOP and report**
      rather than dropping the `unresolved` family, which would make the report lie.
      Also record **where the `atomic: false` declaration must live** so task 1.4a can gate it. (ii)
      `dependencyTracking: false` is defined **and** that `0041_02` states only the *interface* half of the
      non-tracking gate — that the edge / evidence / rejection write points do not exist — while **delegating**
      the wiring of the writer commands to the slice shipping a non-tracking backend. **That delegation makes
      the request-level outcome THIS slice's** (task 5.9), and an earlier draft had it backwards: `0041_02`
      declines to author it in as many words, so attributing it there left it owned by nobody. **Verify** the
      delegation sentence is present and record it; if `0041_02` instead **does** author the request-level
      refusal, drop task 5.9 and cite `0041_02` rather than stating a competing one. If either flag is absent,
      **STOP and report**: without `atomic` the merged specification asserts an unconditional never-partially
      obligation this backend cannot meet, and without `dependencyTracking` an edge-editing request would
      reach a persistence step with nothing to do about it. Do **not** author either flag, and do **not**
      author either flag here. Record the exact flag spellings used, so tasks 2.5 and 8.1
      declare against the real names.
- [ ] 1.3 Confirm `0041_03`'s dispatch layer exposes single-item operations covering: create item, set
      one field, clear one field, read one field, read one item, **and — when `0041_04`'s mapping carries any
      entry field inside the item's title/body — set that item's title/body on an existing item.** That last
      one is not redundant with create: an **edit** of a title/body-carried field runs no W1, so it needs its
      own write primitive (task 3.1), and without one such an edit would have no dispatchable row.
      **Verify:** each resolves to a named
      operation. If `0041_03` exposes only a batched operation, **STOP and report** — Rule W and R2
      require per-field dispatch, and batching is permitted only under design.md §"Alternatives"
      constraint 4. If the mapping carries a field in title/body but no title/body write on an existing item
      is exposed, **STOP and report** rather than silently dropping edits to that field.
- [ ] 1.4 Confirm `0041_04`'s **field mapping**, and specifically that the entry's `id` is a **stored
      field**, that **`status` is an independently writable field** rather than one carried inside the created
      item's title/body (otherwise W4 cannot exist as a separate commit stage — **STOP and report** if so),
      and which fields, if any, the mapping *does* carry in title/body, since those are written by W1 and are
      excluded from W3 (task 3.1). **Also confirm the mapping carries no `dependsOn`,
      `dependencyEvidence`, or `dependencyRejected` field**, consistent with this backend's
      `dependencyTracking: false` declaration (task 1.2c). If `0041_04` still maps any of the three,
      **STOP and report** it as cross-slice drift: this slice defines no write for them, so a mapped-but-never-written
      field would be a read/write asymmetry neither slice owns. Do **not** resolve it by adding a write here.
      **Also confirm `createdAt` and `updatedAt` have no writable carrier** — `0041_04`'s mapping carries both
      from the **board item's own stamps** — so neither is a W3 row, neither is an excluded-from-the-check
      scalar, and both sit in the never-written bucket (`design.md` §2.1, tasks 3.1 / 4.3 / 9.8). Record with
      it that the core `commit` obligation to bump `updatedAt` only on changed entries is therefore discharged
      by the board. If the mapping instead gives either a **writable** carrier, **STOP and report**: the four
      buckets, W3's field set, and that obligation all have to be recomputed together rather than patched at
      one site.
      **Also confirm that item creation does not itself populate the mapped `status`** — neither by a
      single-select field default nor by a board automation that sets `Status` when an item is added to the
      project (GitHub Projects ships exactly such a built-in workflow). The whole design rests on a
      W1-created item having an **absent** `status` until W4: it is what makes W4 the point at which the
      entry's state becomes observable, what makes the orphan report's "`status` is absent, not prior" true
      (`design.md` §1.3, §3.6 point 7), and what stops a half-written entry entering the **ready set** before
      its payload lands. If creation can publish a status, **STOP and report** — a default that parses as
      `pending` would place an incomplete entry in the ready set at W1, which no ordering of the later stages
      can undo. Record how it was confirmed (the project's `Status` field default and its enabled workflows),
      since this is a property of the **board**, not only of the mapping. **Verify:** if it is, proceed — task 3 keeps stage **W2**. If `id` is **derived** from the
      item's node id instead, **STOP and report**: this is a plan-level divergence, not an in-flight
      deviation. W2 is a **SHALL** in this slice's spec delta ("write the entry's `id` field"), and the
      orphan-naming rule, the journal's `entry` fallback, the re-run asymmetry, and the `id`-exclusion
      rationale of Rule R all rest on `id` being stored — so a derived `id` would make the shipped delta
      unimplementable, and recording a deviation would not reconcile that. Revise proposal / design / tasks /
      delta / TLDR together before implementing. Either way, **do not restate the mapping** — cite it.
- [ ] 1.4a **Determine where the `atomic: false` declaration must be recorded, and confirm it can be.**
      `0041_02` requires a backend to state its declarations **in its own skill** and rules that an **omitted**
      declaration means **`true`** — so a declaration a reader of the *registered* backend cannot find is no
      declaration at all. Locate the backend the registry resolves this backend's `backlog.system` values to
      (`0041_04`'s backend store skill, `skills/ptp-backlog-store-github-projects/SKILL.md` at time of
      planning) and read what it declares. **Verify:** it declares `dependencyTracking: false` and leaves
      `atomic` unstated — `0041_04` explicitly defers `atomic` to this slice — and record the exact site
      `0041_02`/`0041_04` landed for a per-backend declaration (the backend skill's own declaration section,
      its registry row, or both). Then record which file this slice will edit to add **`atomic: false`** there,
      and add that file to the change's Impact. **STOP and report** if `0041_02`'s registry/skill layout offers
      no site this slice may write, or if the registered backend already declares `atomic: true`: either way
      the merged contract would hold this backend to the never-partially guarantee `design.md` §0 proves
      impossible. Recording the declaration **only** in `ptp-backlog-projects-write` is **not** sufficient and
      SHALL NOT be treated as satisfying this gate — the substitute contract lives there, the declaration must
      live where the omission rule reads it.
- [ ] 1.5 Determine which capability file the spec delta belongs in. **Verify:** if `0041_02`/`0041_04`
      created a backend-specific capability — `0041_04` currently carries
      `specs/backlog-github-projects/spec.md`, the likeliest target — move
      `openspec/changes/0041_05_github-projects-write-path/specs/backlog/spec.md` to
      that capability's folder **unchanged** and re-run validation; otherwise keep `backlog`, whose
      spec already owns the `/ptp:backlog-add` and `/ptp:backlog-edit` contracts this slice modifies.
      Record which was used.
- [ ] 1.6 Re-verify the backend constraint first-hand: run `gh project item-edit --help` and
      `gh project item-create --help`. **Verify:** the item-edit help still says only a single field value
      can be updated per invocation, and item-create still offers only `--title`/`--body`. If either has
      changed, **STOP and report** — the whole design rests on this constraint.

## 2. The new skill's frame

- [ ] 2.1 Create `skills/ptp-backlog-projects-write/SKILL.md` with YAML frontmatter (`name`,
      `description`) in the house style of `skills/ptp-backlog/SKILL.md`. The description SHALL say the
      skill owns write **ordering, verification, and reporting** for a non-atomic backlog backend, and
      SHALL name `0041_02` (interface), `0041_03` (transport), and `0041_04` (mapping) as the owners it
      defers to. **Verify:** the frontmatter parses and the description claims no ownership of transport,
      mapping, detection, or the transition table.
- [ ] 2.2 Write the *Purpose* section: this skill is a **pure prose contract** that reads nothing, writes
      nothing, and edits nothing; it exists because the backend has no whole-document write; it owns
      **exactly three** rules and defers everything else. **Verify:** the section names the three rules
      and states the pure-prose disclaimer, matching `ptp-backlog`'s pattern.
- [ ] 2.3 Write the *The constraint* section, quoting `gh project item-edit --help` verbatim and stating
      the GraphQL serial-no-rollback fact. **Verify:** the quote matches task 1.6's output byte for byte.
- [ ] 2.4 Write the *The JSON backend is untouched* note: Rules W/R and the journal are
      **Projects-backend rules**, and `ptp-backlog`'s one-write invariant continues to bind the JSON
      backend verbatim. **Verify:** `git diff` on `skills/ptp-backlog/SKILL.md` shows no change to that
      sentence.
- [ ] 2.5 Write the *Declared capability profile* section (`design.md` §0.1), **before** Rule W, since
      everything after it is scoped by it: the skill SHALL state that this backend declares
      **`atomic: false`** and **`dependencyTracking: false`** against `0041_02`'s flags (exact spellings per
      task 1.2c), that `0041_02` requires an `atomic: false` backend to supply a **substitute contract** in
      place of atomicity, and that **Rule W + the write journal + Rule R *are* that substitute** — not a
      second interface and not an exception argued locally. It SHALL state that `dependencyTracking: false`
      means no `dependsOn`, no `dependencyEvidence`, no `dependencyRejected`, and **no invocation of
      detection** — not partial, not degraded — so the skill defines no write, journal row, R2 category, or
      report clause for any of them. It SHALL state that **neither flag is defined here** and that the
      *interface* half of the non-tracking gate is `0041_02`'s while the **request-level outcome is this
      skill's**, per `0041_02`'s delegation of writer-command wiring (task 5.9).
      **Verify:** both declarations appear; the substitute-contract mapping names each of `0041_02`'s
      required elements against the rule that supplies it; nothing describes the atomicity gap as an
      unresolved conflict, an exception, or a deviation; and no flag is defined or defaulted here.
- [ ] 2.5a Write the *What the non-tracking declaration makes moot* note (`design.md` §0.2) — a short table,
      not prose — so that the removed material is recorded as **deliberately moot** rather than silently
      absent: dependency W3 rows, detection's invocation and its Phase-3 filter / Phase-4 cycle check as
      snapshot-bound decisions, R1's whole-board **in-full** read set and the circularity argument for it —
      recorded as *the in-full read and the circularity are moot, board-wideness is not*, since R1 still
      enumerates the board for id allocation and the creation-payload match set (task 4.1) — W3's
      cross-entry ordering (**vacuous, retained** for totality), the primary-write rule's *ahead of every
      reverse-edge write* clause, §1.6's two dependency members, the R2 collection category's size, and the
      orphan repair's ready-set-without-edges justification. **Verify:** each row says what it was and what
      it is now; and the note states plainly what is **not** moot — Rule W itself, which still orders
      several writes with no transaction across any two of them.
- [ ] 2.5b **Record `atomic: false` on the registered backend**, at the site task 1.4a identified — the
      backend store skill's own declaration section and/or its registry row — so the store contract's
      omitted-means-`true` rule reads it there rather than defaulting the flag. Keep the edit to the
      declaration itself: state the value, cite `0041_02` as the flag's owner, and point at
      `ptp-backlog-projects-write` for the substitute contract the declaration obliges. Do **not** copy Rule W,
      Rule R, or the journal into that file, and do **not** touch `0041_04`'s mapping, its read path, or its
      `dependencyTracking: false` declaration. **Verify:** a reader who resolves `backlog.system` to this
      backend and reads only the registered backend finds **both** declarations, `atomic: false` included; the
      substitute contract still lives in exactly one place (task 2.5); and `git diff` on the touched file shows
      the declaration addition and nothing else.
- [ ] 2.4a Write the *inherited "in the same write" clauses* note (`design.md` §1.6) as **the write path's
      side only — the dispatch mapping**. Table the members of the class that are **live on this backend**
      with their owning contract:
      transition row 1's "writes `runBaseline` in the same write", guard 2's **mandatory** clear, and the *every
      settling edit clears `runBaseline` in the same write* rule (including the out-of-enum `status` repair).
      Then record, in the same note, that **two further members are moot here rather than mapped** —
      detection's edge/evidence co-location and the edge-edit settlement clauses — because they quantify over
      writes this backend never issues (`dependencyTracking: false`), so they get **no** dispatch mapping and
      none may be inferred; and that this narrows **what this slice maps**, never the inherited clauses, which
      stay verbatim and keep binding a tracking backend. State that each live member resolves
      to **one operation**, that a write accompanying a transition is a **W3** payload write that must have
      **landed** before the **W4** commit, and that the clause is **never** satisfied by deferring a write to
      a later invocation. Then state the ownership split **in the same words as task 1.2a's**: the spec-side
      backend scoping is `0041_02`'s, authoring it here would rewrite inherited text, this note makes no
      unconditional inherited requirement conditional, and task 1.2b is the STOP-gate. Separately record that
      the inherited stale-`in-progress` requirements need **no** scoping — their "single write" is
      *rationale* only and their **conclusion survives**, because `status`-last exposes only `pending` with a
      non-null `runBaseline`, which is neither the stale shape nor a problem under any of the nine codes.
      **Verify:** the class is presented as a class rather than as a closed list, every **live** clause
      is mapped to a stage, the two moot clauses are recorded as moot with **no** stage mapping invented for
      them, the ownership deferral matches task 1.2a's reasoning rather than contradicting
      it, no inherited sentence is edited, and nothing claims the accompanying write may land in a later
      invocation.

## 3. Rule W — the ordered write sequence

- [ ] 3.1 Write the four-stage table (W1 existence, W2 identity, W3 payload, W4 the
      single `status` write), including W3's intra-stage order: subject entry first in canonical field
      order, then every other affected entry **ascending by numeric backlog id**, each in canonical field
      order. Scope W3 to the **remaining** mapped fields — excluding `status` and, **on a creation operation
      only**, the `id` already written at W2 and any field the mapping carries inside the created item's
      **title/body**, which W1 already wrote. State that those two exclusions are **creation-scoped**: on an
      **edit** no W1 or W2 runs, so nothing is excluded on those grounds and a title/body-carried field the
      edit changes **is** a W3 row, dispatched through the item's title/body write (task 1.3) — read
      unconditionally, the exclusion would leave such an edit with **no planned row** and silently drop it.
      **Name the field set W3 actually ranges over on this backend** — title/body where changed, `notes`,
      `changeEpics`, `attributionWarnings`, and `runBaseline` — and state that it
      contains **no dependency field**, the backend declaring `dependencyTracking: false` (task 2.5), **and no
      timestamp**, `createdAt`/`updatedAt` having board-owned carriers this backend never writes (task 4.3).
      **State
      that W3's cross-entry clause is *vacuous but retained*:** detection was the only producer of a second
      affected entry and never runs here, so every W3 row belongs to the subject entry or the created item;
      the clause stays because it is what keeps the dispatch order **total** if a multi-entry operation ever
      exists, and it may **not** be read as permitting a dependency write.
      Then state that the stages are **disjoint** and together cover every mapped field the operation writes
      **exactly once**, so no field is ever planned as two writes, and that this partition is read **per
      operation kind** — both forms total and disjoint, differing only in which stages are non-empty. Scope W4 explicitly to **whichever
      operation writes `status`**, and state that an operation
      writing none — a field-only edit (an edge-only edit having no counterpart here) — has **no** W4 row, so the status-commit invariant is
      **vacuous** for it rather than violated. **Verify:** the order is total — no two planned writes can tie
      on position — the plan is a **partition** (no field appears in two stages, every mapped field the
      operation writes appears in one) **for an edit as well as for an add**, so an edit to a
      title/body-carried field has a planned W3 row rather than none, and the no-W4 case is stated rather than
      left to inference.
- [ ] 3.2 State the primary-write position **once**: primary write **first** (creation for add; the
      user's own field edits leading W3 for edit), with `status` the single component moved to the end. State
      that on this backend the rule **reduces** to *the subject's own fields open W3*, there being no
      detection-produced reverse-edge write for them to lead **ahead of** — say so rather than leaving text
      implying a reverse-edge write this backend never issues.
      Give the one justification in its **precise** form — `status` is the only field that **publishes a
      transition** in the backlog state machine, the field every reader keys on to decide *what state an
      entry is in*. Enumerate those readers **without** detection's Phase-3 target-status row, which reads
      `status` on a tracking backend but cannot be a reader here. Do **NOT** write the overbroad version ("the only field any decision procedure reads"):
      it is **false**, because `runBaseline` is read by the stale-`in-progress` flag, the recovery gate, and
      reconciliation's diff. State that distinction — such fields are decision **inputs**, `status`
      **selects** the procedure — since it is what makes the ordering follow. Also state that W1→W2→W3 is
      physics (nothing to write onto; an item with no `id` is unaddressable).
      **Verify:** `grep -rn` for the justification phrase, **scoped to the shipped plugin surface**
      (`skills/`, `commands/`, `README.md`), finds it in exactly one file. The scope is load-bearing: this
      slice's own `proposal.md`, `design.md`, `TLDR.md`, and spec delta all state the justification because
      they *specify* it, and `openspec/` is gitignored, so an unscoped working-tree sweep fails by
      construction and must not be "fixed" by deleting the requirement text.
- [ ] 3.3 Add the five-row derivation table (`design.md` §1.2) showing `status`-last is better-or-equal
      in every operation that writes `status`. **Verify:** every row names the reverse order's concrete
      bad state, and each of those states is one `ptp-backlog` already recognizes (unreconcilable hand-edit
      state, permanent phantom baseline, silently destroyed evidence).
- [ ] 3.3a Define the **operation** unit **once**, before Rule W's stages, since the invariant, the
      journal, and the backstop are all quantified over it: one **write group** — one R1 snapshot, one
      journal, one Rule W sequence, and **at most one** `status` write — **not** one command invocation. State
      that one invocation may execute **one or more** operations sequentially, that `/ptp:backlog-add` and
      `/ptp:backlog-edit` each execute **exactly one** (which is what makes their persistence step a single
      substitution), and that a caller settling **N** entries' statuses issues **N sequential operations**
      rather than one operation with N commit writes; state
      that `design.md` §8's *write group* is the same unit under the name `0041_06` consumes it by.
      **Verify:** the term is defined exactly once, is defined as a write group rather than bound 1:1 to an
      invocation, and every later use of "operation"
      and "write group" resolves to it, so `0041_06` cannot read the backstop as refusing a runner pass.
- [ ] 3.4 State the **status-commit invariant** — no `status` write is dispatched until every payload
      row has **reached its intended value** — and define that phrase as `landed`,
      `landed (verified by re-read)`, **or `skipped-identical`**, recording why "has landed" would be too
      strong: a skipped row's value is already correct on the board, and demanding a landing would forbid the
      commit on any operation that left a field unchanged. Name what the invariant forbids committing over:
      a `failed`, `not-dispatched`, or `unresolved` payload row. Then derive the two consequences: a partial
      failure never advances an entry's status, and a committed-partial state is unreachable. **Verify:**
      consequence 2 is written as a derivation from task 3.5's backstop, never as a bare assertion; the
      invariant is satisfiable for an operation containing a `skipped-identical` payload row; and no sentence
      claims a `status` write cannot have been **dispatched** (only that none can have **landed**) — the
      commit write can itself be the failing row, and on a status-only operation it is the first row
      dispatched.
- [ ] 3.5 Add the **backstop refusal**: an operation writing `status` on more than one entry is refused
      before W1 as an **upstream contract violation**. State that no operation in the contract does so,
      and that the backstop exists to keep consequence 2 true. **Verify:** the refusal is classified as an
      upstream contract violation (the Phase-3 rows 2/3 precedent), not as an ordinary refusal.
- [ ] 3.6 Add *What is honestly lost*: an intermediate state is now **observable**; the guarantee is
      downgraded from **invisible** to **inert and reported**. **Verify:** the skill nowhere claims
      atomicity, "effectively atomic", or "all-or-nothing".

## 4. Rule R — never a blind write, per field

- [ ] 4.1 Write **R1**, the pre-dispatch snapshot: re-read every item the operation will write to, plus
      every item's `id` when the operation allocates one, **plus — when the operation creates an item — the
      pre-existing match set for its intended creation payload**, recording why: without it task 6.2a's scan
      cannot tell a **new** item from one that already matched, and W2 could write a freshly allocated `id`
      onto a card the operation never created, voiding task 4.3's stated reason for leaving `id` unchecked.
      **State that the write-target read set is a floor, not a ceiling — and that on this backend nothing
      raises it.** The reader that used to raise it was detection: naming only the write targets is
      **circular** for a detection-produced reverse edge (detection decides which entries are written, and must
      itself run on R1), and the whole-candidate-set cycle check must not be evaluated against a partial board.
      Both arguments **fall away** under `dependencyTracking: false` — the write-target set is determined by
      the request alone (the subject entry, plus the item a create creates), and there is no whole-board
      decision to make. **State the reduction accurately: what fell away is the *in-full* read of every item
      and the circularity, NOT board-wideness.** On a creating operation R1 enumerates the board **twice** —
      for `id` allocation (every item's `id`) and for the creation-payload match set (every item's **payload
      carriers**, the predicate being the composed payload) — and neither needs every item in full; on an edit,
      which creates nothing and allocates no id, R1 is not board-wide at all. Do **not** write "R1's only
      board-wide read is id allocation", which the match-set census contradicts. Record that the census must be
      **complete** over the project, since task 6.2a's `failed` row asserts nothing was created, and that
      whether it costs an extra pass depends on what `0041_04`'s enumeration returns per item — a read-path
      question, not decided here. Record the general rule for any future whole-board decision: it is
      evaluated **on** R1, so R1 must cover what it reads, and an **earlier** read is never substituted.
      Bind **every** decision to the snapshot — writer
      eligibility, the transition table check, the recovery gate, reconciliation's diff, the availability
      table, and id allocation — and **omit detection's Phase-3 filter and Phase-4 cycle check from that
      list**, since neither is ever evaluated on this backend and specifying a snapshot-bound decision that
      cannot occur is exactly the stale text task 2.5a exists to prevent. **Also write R1's own
      read-failure rule**, the general case of which §4.1's unestablishable match set is one instance: R1 is a
      read, so it **may be retried within a bounded budget** (idempotent, exactly as for R2's re-read and the
      §4.1 scan), and on exhausting it the operation **halts before any write** — nothing dispatched, every
      plannable row `not-dispatched`, verdict **`refused`**, and the report naming **which read** could not be
      completed; where the failure left no plannable rows the journal is empty and the verdict is still
      `refused`. **Verify:** the
      decision list is present and each item is cited to its owning contract, not re-explained; and the R1
      read-failure path resolves to exactly one verdict, so `refused`'s enumerated grounds (task 5.5) include
      it rather than omitting the ground §4.1 already relies on.
- [ ] 4.2 Write **R2**, the pre-write field check, applying **only to pre-existing items** — the ones R1
      could read — as a two-row table: the **three** merge-written collections this backend stores
      (`changeEpics`, `attributionWarnings`,
      `runBaseline`) because each lives in one serialized value so appending is a field-scoped
      read-modify-write; and `status` because it is the commit point. **State why the first row is three and
      not six:** `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are merge-written wherever they
      are stored, but this backend stores none of them (`dependencyTracking: false`), so no write of theirs can
      be planned and there is nothing to guard; they are recorded as **unmapped on this backend**, a different
      bucket from *excluded from the check* — an excluded field may be written blind, these may not be written
      at all. Add the note that `runBaseline` is in
      the first row for a **second and decisive** reason — nothing appends to it, so the lost-update ground
      alone would not put it there; the stale-`in-progress` flag, the recovery gate, and reconciliation's
      diff all read it, so a stale read inverts a **disposition** as a stale `status` inverts a
      **transition**. State the halt behaviour: the write is **not dispatched**, the operation halts, the
      report names the field, R1's value, and the value found. **Also state what happens when the check's own
      re-read fails** — a reachable case §4 makes likely and neither a difference nor a dispatched write: the
      re-read **may be retried** (it is a read, so it is idempotent and the never-retry-an-ambiguous-outcome
      rule does not bind it), and on exhausting bounded retries the operation halts **before** the target
      write, that row is **`not-dispatched`** (never `failed`), and the report says the **verification read**
      could not be completed rather than reporting a difference never observed. **Verify:** `runBaseline`'s
      second reason is
      recorded so the check cannot later be dropped on the grounds that nothing appends to it; the
      read-failure branch is classified, so no reachable R2 outcome falls outside the six outcomes; **exactly
      three
      collection fields are listed and no dependency field appears in either row** — the six-collection count
      of a tracking backend is the pre-recomputation figure (`design.md` §0.2) and SHALL NOT appear; and **the
      check is
      well defined for every row it claims** — no row on an item **this operation created** is subject to it
      (task 4.3), since R1 could read no such item and there is therefore no snapshot value to compare.
- [ ] 4.3 Write *Why there is no third check*: the outright-set scalars (`title`, `description`, `notes`)
      are set, not merged, and no decision procedure reads them, so a concurrent
      edit cannot invert a decision; **`createdAt` and `updatedAt` are NOT in that list**, because this
      backend writes neither — `0041_04`'s mapping carries both from **board-owned item stamps** with no
      writable carrier — so they belong in the **never-written** bucket beside the dependency collections and
      SHALL NOT be presented as excluded-from-the-check scalars, which would claim a write this backend cannot
      perform; record with them that the core `commit` obligation to bump `updatedAt` only on entries actually
      changed is discharged **by the board**, which stamps the item a write touched, so no write of the field
      is owed and none is added; **every field of an item this operation created at W1** — its protected
      collections and its `status` alike — excluded because R1 could not read that item, so there is **no
      snapshot value to compare**, which is the **whole** reason and is to be stated as such; state explicitly that neither
      substitute works (comparing to the *intended* value would halt every add at its first protected write,
      and comparing to a post-creation baseline would require restating which fields `0041_04`'s mapping
      already populates via the creation call), and name the residual as identical in kind to `id`'s;
      **and** `id`, excluded for the same reason: it is written only at
      W2, onto an item this same operation created at W1 — an item R1 could not read — so no
      prior value can disagree. **Do NOT write the overbroad version** ("no other actor knows the item
      exists"): W1 puts a **visible** card on the board, so a human can see and edit it, and the residual is
      named and bounded by the §2.2 attestation rather than denied. **And close the one path that could break the premise**: when W1's node id
      is *recovered* rather than returned (task 6.2a), the recovery must prove the matched item is **new**, or
      "this operation created it" would be assumed rather than established. **Verify:** the reason is recorded
      as a reason, so a later reviewer cannot
      add a third check without contradicting written text; no text claims the created item is unknown to
      other actors; the recovered-node-id path is covered rather than
      left as an unexamined premise; and the field categorization is **recomputed for this backend into four
      buckets, not three**, so that **all thirteen** recognized entry fields are accounted for and none is
      uncategorized: **3** checked collections (`changeEpics`, `attributionWarnings`, `runBaseline`) + **1**
      checked commit field (`status`) + **4** written-but-excluded-with-reason (`title`, `description`,
      `notes`, `id`) + **5** **never written on this backend** (`dependsOn`, `dependencyEvidence`,
      `dependencyRejected`, unmapped by the capability declaration, plus `createdAt`, `updatedAt`, whose
      carriers are board-owned stamps) = 13. **Verify additionally** that the fourth bucket is
      written as *never written here*, not as *excluded from the check* — the latter would license writing
      those fields blind — that its **two reasons stay distinct** (declared away versus board-owned) even
      though its consequence is one, and that the six-checked-collections count of a tracking backend appears
      nowhere.
- [ ] 4.4 Write *R2 is not a lock*: the one-round-trip TOCTOU window remains; no locking is added; the
      attestation rule extends by one clause — invoking a backlog writer is the user's attestation that no
      human is concurrently editing the board. **Verify:** the window is stated, not implied, and no
      sentence claims R2 prevents a lost update.

## 5. The write journal — the partial-failure contract

- [ ] 5.1 Write the journal's shape: built **before anything is dispatched**, one row per planned write in
      Rule W order, columns `#` / `entry` / `field` / `intended` / `outcome`, with `entry` falling back to
      the board node id when no `id` has been written yet. **Verify:** the fallback is present — without it
      an orphan is unnameable.
- [ ] 5.2 Write the six outcomes (`landed`, `landed (verified by re-read)`, `skipped-identical`,
      `failed`, `not-dispatched`, `unresolved`) as exhaustive and mutually exclusive. Scope `unresolved` to
      exactly **two** cases — the **W1 row after an indeterminate §4.1 scan**, and a **field row whose
      post-dispatch verification read could not be completed within its retry budget** (task 6.2) — and
      state it is never reported as `failed` (which
      would assert the write did not land). State the asymmetry the two cases keep: the **verdict**
      `unresolved-create` stays W1-only, because only a create leaves an *item's existence* in doubt, whereas
      an unresolved field row leaves a known entry's one field in doubt and is reported under
      `uncommitted-partial`. Add §3.2.1: for an R2-protected row the check runs before the
      **decision** — differs from R1 → halt; equals R1 and equals intended → `skipped-identical`; else
      dispatch — so such a row can never be skipped off the snapshot alone while a concurrent edit goes
      undetected; for an unprotected row "current" means R1's value; and for a row targeting the item **this
      operation created** there is **no** current value under either source — R1 could not read it and R2 does
      not apply — so that row is **dispatched unconditionally** and is **never** `skipped-identical`, with no
      substitute current value invented for it. State that
      `skipped-identical` is **never** reported as `landed`. Distinguish it from `ptp-backlog`'s no-op
      *operation* refusal, which is inherited unchanged. Define `not-dispatched` to cover **both** the row at
      which an R2 difference **halted** the operation and every row after the first `failed` row or that
      halt — an R2-halt row is `not-dispatched`, never `failed`, because `failed` requires a write to have
      been sent. **Verify:** every planned row maps to exactly one outcome, including the R2-halt row, the
      indeterminate-create row, and every row on the created item; no R2-protected row can be marked
      `skipped-identical` without its re-read; no created-item row is marked `skipped-identical` at all;
      and the two no-op notions are not conflated.
- [ ] 5.3 Write *fail-stop, never fail-forward*: on the first row that is `failed` **or `unresolved`**, halt,
      mark the remainder `not-dispatched`, report the journal in full — an `unresolved` row halting for the
      stronger reason that continuing past an **unknown** outcome would build later writes on an unverified
      premise. **Verify:** no sentence permits continuing past a
      failure **or past an unresolved row**, and `not-dispatched`'s definition covers the rows after both.
- [ ] 5.4 Write *No compensating writes, ever* with all three reasons (writing into a failing channel; a
      `failed` row may be a lost response so a rollback can delete real work or someone else's card; v1
      ships no delete, and the error path is the worst place to add one). **Verify:** all three appear and
      each is stated as independently sufficient.
- [ ] 5.5 Write the six terminal verdicts (`complete`, `refused`, `uncommitted-partial`,
      `uncommitted-partial (orphan item)`, `unresolved-create`, `unresolved-commit`) as **exhaustive**.
      Separate the two `unresolved-*` verdicts out first — each records that **one specific row's own outcome
      is unknown** rather than a property of the journal's success shape: `unresolved-create` at W1 (task
      6.2a), reachable only for an add, and `unresolved-commit` at W4 (task 6.2), reachable only for an
      operation that plans a commit. State that they cannot collide, because fail-stop halts at the **first**
      `unresolved` row, and that each exists because **every alternative is a lie** — for W4,
      `uncommitted-partial` would assert no transition committed and `complete` would assert one did. State
      that `unresolved-commit` is **never** reported as `uncommitted-partial`, whose guarantee is that no
      `status` write **landed**. Then partition the remaining four on two
      questions asked in order: did **every planned row succeed**, and failing that, was **anything
      dispatched**? `complete`
      covers every-planned-row-succeeded — **including an operation that plans no `status` write at all**
      (a field-only edit has no W4 row, so the invariant is **vacuous** for it and it must
      **never** be called `uncommitted-partial` merely because nothing committed); `refused` covers
      **nothing dispatched at all** only — an inherited refusal, the backstop refusal, an **R1 that could not
      be completed** (task 4.1), or an R2 halt at the first planned row; `uncommitted-partial` covers dispatch-began-and-some-row-failed,
      **including the first-dispatched-write failure where nothing landed** (which must not be called
      `refused`, since a refusal asserts the store was never touched), and no `status` write can have
      **landed** there because W4 is last and the operation is fail-stop — write **landed**, never
      "been dispatched", since W4 can itself be the failing row and on a status-only operation is the first
      row dispatched (task 3.4). Make the **two
      `uncommitted-partial` forms disjoint rather than nested**: ask the questions in the order *every row
      succeeded → anything dispatched → **does an item this operation created still exist on the board***, so
      `(orphan item)` is selected **first** whenever such an item remains and the bare form's condition
      explicitly carries **no such item remains** — because the operation created none, or because the one it
      created has since been **removed** (a later write failing `not-found`), in which case the report says the
      item **disappeared** rather than naming an orphan that is gone. Ask the third question about the **item**
      rather than about the W1 **row**, since W1 landing is not sufficient for the orphan form.
      Do not leave the distinction to the word "variant". State that `committed-partial` is **absent because
      task 3.4/3.5 make it unreachable**. **Verify:** every terminal condition maps to exactly one verdict —
      in particular the zero-landed dispatch failure, the successful no-status-write edit, and the
      W1-landed-then-failed add **whose item is still on the board**, which must satisfy the orphan form and
      **not** the bare one — and
      `committed-partial`'s absence is justified in the text, not left as a gap.
- [ ] 5.6 Write the nine-point partial-failure report obligation (`design.md` §3.6, points 1–7 plus the
      `unresolved-create` point 7a and the `unresolved-commit` point 7b), explicitly **additional to** the
      inherited report obligation and never
      replacing it. For 7b, state that point 3's current-status obligation is **suspended** for that entry —
      its status is genuinely unknown, so asserting the prior one would be a fabrication — and replaced by the
      entry, the **intended** status, the may-or-may-not statement, the direction to inspect and re-issue the
      settling edit if it did not move, and the note that every payload row had already reached its intended
      value so only the transition is in doubt. **Verify:** point 2 requires the journal **in full**, so
      "partially applied" alone can
      never satisfy it; and every non-`complete` verdict, both `unresolved-*` verdicts included, has a point
      that names what it must report.
- [ ] 5.7 Write the **re-run asymmetry**: `/ptp:backlog-edit` converges on re-run (landed values become
      `skipped-identical`); `/ptp:backlog-add` does **not** (a fresh id, a second item), so an add's report
      never directs a re-run. Then **split the add's repair path by W2's outcome, in three cases**, because the
      orphans are different objects: **W2 `landed`** → the entry has an `id` and an absent `status`, a
      `malformed-entry` on `status`, which withholds the ready set but is **not** one of the two id-space
      problems, so a writer may proceed → repair is **ordered as Rule W is**: restore the not-landed payload
      fields via `/ptp:backlog-edit` first, **then** set the item's `Status` on the board to the
      intended value (task 5.8) — `/ptp:backlog-edit` is **not** offered for the absent `status` itself, and the
      **order is part of the instruction**, since `Status` first would publish into the ready set an entry
      whose payload is not yet there (task 5.8 records the rescoped ground). **W2 `failed`** → the
      item has **no `id`**, an **id-space** defect, so writer eligibility refuses **every** backlog write and
      no ptp command can even address it → repair is task 6.5's manual one (set the item's `id`, or remove the
      item), and `/ptp:backlog-edit` SHALL NOT be offered. **W2 `unresolved`** → whether the item has an `id`
      is **unknown**, so it is **not** the failed case: the report says the `id` may or may not have been
      written, names the board node id **and** the intended backlog id, and directs the user to **inspect the
      item** and then apply whichever of the other two repairs matches. **Verify:** the
      report obligation requires naming which case applies; **no** report directs the user to
      `/ptp:backlog-edit` for an orphan that has no `id`, since targets resolve by backlog id and the write
      would be refused outright — the board node id is a locator for a human, not a command target; and the
      `unresolved` case asserts **neither** state and recommends **neither** repair unconditionally, since
      `unresolved` means nobody knows.
- [ ] 5.8 Write *The orphan item is not softened*: an absent `status` is a `malformed-entry`, structural,
      so the ready set is withheld for the whole backlog; defaulting it is forbidden outright by
      `ptp-backlog`; no compensating delete. State the repair as an **ordered** pair mirroring Rule W —
      restore every not-landed payload field first (via `/ptp:backlog-edit`, which a field
      edit reaches because an absent `status` is writer-eligible and legality is never consulted), **then** set
      the item's `Status` on the board — and record why the order still holds **on its rescoped ground**: the
      original justification, that `Status` first would publish an entry into the **ready set without the
      dependency edges meant to hold it back**, is **moot** on a `dependencyTracking: false` backend and SHALL
      NOT be written; what remains is that `pending` published first lets a runner **take** an entry whose
      `notes`, `changeEpics`, and `attributionWarnings` are not yet there. State that this ground is weaker but
      sufficient, ordering the repair correctly costing nothing.
      Then record **why the status step is not `/ptp:backlog-edit`**:
      the inherited
      *out-of-enum `status` repair* — and `commands/backlog-edit.md`'s status-legality step that honours it —
      are scoped to a **stored status that is out of enum**, whereas an **absent** status is a different
      `malformed-entry` condition that step refuses as a row absent from the table. Promising that path would
      name a repair the shipped contract does not offer, and making it real would need a **second** changed
      step plus a rewrite of inherited text, which the additive-only constraint and the
      exactly-one-changed-step guarantee both forbid. Note that on a board backend the direct field edit is
      the simpler repair anyway, so writer eligibility's anti-lockout principle is satisfied **without** any
      inherited change, and that extending the inherited repair would be a separate, non-additive change.
      **Verify:** the text creates **no new transition**, modifies none of guards 1–4, does not claim the
      inherited out-of-enum repair covers an absent `status`, leaves the orphan **repairable** rather than
      locked out, and states the repair's **order** rather than only its steps — a `Status`-first repair would
      violate the very invariant this skill exists to establish.

- [ ] 5.9 **Write the edge-editing request's refusal** (`design.md` §7) — the request-level outcome
      `0041_02` delegates to the slice shipping a non-tracking backend (task 1.2c). In the **new skill**, state
      that a request to add, remove, or reject a dependency edge reaches the backend-selected persistence step
      and is **refused there, non-silently**, naming that the resolved backend does not track dependencies and
      that no edge / evidence / rejection field exists on it to write. State the three properties that keep it
      cheap: it dispatches nothing, so the verdict is the existing **`refused`** (task 5.5) with the
      non-tracking declaration as its ground — **no seventh verdict and no new journal outcome**; it lives in
      this skill and fires at the **one** step this slice already changes, so **no second step** of either
      command changes; and it is **per request, not per field**, so a request mixing an edge edit with a legal
      field edit is refused **whole**, which is what the inherited *if any step refuses, nothing is written*
      rule already requires. **Verify:** the refusal is a **request-level** outcome that adds no verdict, no
      outcome, and no changed step; it is **not** written as a dependency **write** path, a degraded variant, or
      a silent no-op that drops the edit; `commands/backlog-edit.md`'s edge-edit rules are untouched (task 7.2);
      and nothing attributes this outcome to `0041_02`, which declines to author it.

## 6. Rate limits, timeouts, and the resolved JSON-only invariants

- [ ] 6.1 Write the retry classes: retry **only** unambiguously pre-application responses (secondary
      rate limit / 429 with no mutation performed, connection refused, DNS failure), bounded, with
      backoff, and state that the **mechanics** are `0041_03`'s while only the **classification** is
      this slice's. **Verify:** no retry mechanics are restated.
- [ ] 6.2 Write the **ambiguity rule**: never retry an ambiguous outcome (timeout, 5xx, connection closed
      mid-request); re-read the single field and compare — present → `landed (verified by re-read)`,
      absent → `failed` and halt. State why it is exact **for a field write**: every field write sets one
      field of one item — **so long as that field can be read**. Then close that proviso: the verification
      read is **retryable within a bounded budget** (a read is idempotent, so the never-retry rule binds
      writes, not reads), and on exhausting it the row is **`unresolved`** rather than `landed` or `failed`,
      and the operation halts. For an unresolved **payload** row the verdict is `uncommitted-partial` (never
      `unresolved-create`). Where the
      unresolved row is **W4**, the verdict is **`unresolved-commit`** (task 5.5) — never
      `uncommitted-partial` — and the report says the transition **may or may not** have committed
      and directs inspection of the entry's status; state that `committed-partial` is still unreachable because
      nothing is dispatched after W4 and every payload row had already reached its intended value. **Verify:** the phrase "ambiguity is resolved by re-read, never by
      retry" is present; the exactness claim is scoped to field writes **and** conditioned on the read
      succeeding; and no reachable ambiguous field outcome falls outside the six.
- [ ] 6.2a Write the **W1 create-ambiguity rule** (`design.md` §4.1), the stated exception to task 6.2: W1
      is not a field write, so an ambiguous create has **no field to re-read and no node id to read it
      from**, and a retry could create a **second item**. Resolve it by a **read-only board scan**
      for an item matching the creation payload, **compared against R1's pre-existing match set (task 4.1) and
      never read in isolation** — exactly **one new** match, one not in that set, **however many pre-existing
      matches the scan also finds** → `landed (verified by
      re-read)` with
      the node id **recovered from the scan**; **no new** match — every match **already in** that set,
      no-match included — from a
      scan that completed → `failed`; more than
      one **new** match, or a scan that **did not complete**, → the
      verdict `unresolved-create`. State that the rows partition on the count of **new** matches (none,
      exactly one, more than one) crossed with whether the scan completed, so pre-existing matches are
      subtracted before counting and one-pre-existing-plus-one-new is the **first** row rather than an
      unclassified case — otherwise the table would strand the very case the match set exists to handle. State that a match set R1 **cannot establish** is **not** one of these
      rows: R1 precedes W1, so the operation halts before dispatching anything, the W1 row is
      `not-dispatched`, and the verdict is `refused` — calling it `unresolved-create` would assert an item
      may exist when no create was attempted. Record why the comparison is mandatory: a pre-existing card matching the
      payload would otherwise be taken as proof the create landed, and W2 would then write the new `id` onto a
      card this operation never created. Name the residual **in both directions**: a human creating an
      identically composed card inside the window is indistinguishable from the operation's own create, **and**
      a human editing the just-created card's payload inside the window makes a completed scan find no new
      match so W1 is recorded `failed` although it landed — so `failed` asserts *nothing was created* **given**
      the §2.2 attestation, the stranded id-less card surfaces at the next invocation via §6's refusal, and
      neither residual is closed here nor a reason to downgrade every no-match scan to `unresolved-create`. State that the
      bound bounds the scan's **effort, never its conclusion**: only a scan that enumerated **every item in
      the project** may yield `failed`, since `failed` asserts nothing was created and a scan stopped early
      cannot support that — a false `failed` reports an untouched board and invites the forbidden re-run. Any
      scan that could not be completed, for any reason, is treated as a failed scan. Name the **match
      predicate** — the composed creation payload, compared through `0041_04`'s read path, with `id`
      excluded because it is not written until W2, which is also why two identically composed payloads are
      the more-than-one-match row. Write `unresolved-create`'s report obligation: the creation payload,
      that an item **may or may not** exist, inspect-the-board, and **never** re-run the add. State that the
      repair is the **manual** one, and why: fail-stop halted at the unresolved W1 row, so **W2 was never
      dispatched** and a surviving item carries **no `id`** — the §6 id-space defect — so the report SHALL NOT
      offer `/ptp:backlog-edit` against it and SHALL state that leaving any such item in place is not an option
      because every backlog write is refused while one stands. **Split the repair on the observed candidates
      and on whether the enumeration completed — never on which branch produced the verdict**, since a scan
      that did not complete yields this verdict however many new matches it had already seen: with **exactly
      one** new candidate from a **complete** enumeration,
      **remove the item, or set its `id` field by hand** to the intended backlog id, after which task 5.7's
      W2-`landed` orphan repair applies; in **every other case** (two or more observed, or an enumeration that
      did not complete, zero observed included), **which** candidate this
      operation created is **unknown** and the list may be incomplete, so name **every observed** candidate by
      board node id and title, **state that the enumeration did not complete** where it did not, and direct a
      manual enumeration and
      reconciliation in which **at most one** receives the intended id and **every remaining id-less candidate
      is removed or repaired** before writes resume — never "set the intended `id` on the item", which would
      either label a human's card or create **duplicate ids**. **Verify:** the exception is stated rather than
      glossed; no branch claims a candidate bound the scan did not establish; the repair does **not** offer
      `/ptp:backlog-edit` for an item whose `id` was never written, consistent with task 5.7's W2-`failed`
      row; the multi-candidate branch never directs a single-item `id` write; no text claims the
      single-field re-read resolves an ambiguous create; and `unresolved-create` is never reported as
      `failed` or as `uncommitted-partial (orphan item)`.
- [ ] 6.3 Write *cost is reported, not capped*: the report states the dispatched-call count; no ceiling
      refusal, because a cap would make a legitimate large operation impossible with no safe alternative.
      **Verify:** the report obligation of task 5.6 already carries the call count.
- [ ] 6.4 Write the three resolved JSON-only invariants as a table (`design.md` §5): canonical write
      survives **per field value** but not per document; unknown-key preservation is **vacuous and thereby
      stronger**; an empty value is a **field-value clear**, not an empty string. In the first row list the
      surviving per-field-value rules as the **collection id ordering** and the **malformed-value code-point
      tie-break** only, and record the `dependencyEvidence` **key-order** rule as **inapplicable — no referent
      here**, the field not being stored on this backend (task 2.5). **Verify:** each row says
      what survives, what does not, and why — none is silently inherited — and no surviving-rule list names a
      dependency field, which task 9.2a's sweep would flag as a live dependency reference.
- [ ] 6.5 Write *The board's new hazard*: a hand-added item with no `id` is an id-space defect that
      correctly refuses every write; the rule is **not weakened**; the refusal SHALL name the item by board
      node id and title and state the two repairs (set the `id` field, or remove the item). **Verify:**
      writer eligibility is cited, not restated, and no weakening language appears.

## 7. Command wiring

- [ ] 7.1 Modify `commands/backlog-add.md` step 4.5 only: when `backlog.system` selects Projects,
      persistence runs the Rule W sequence with R1/R2 and the journal; the new entry's `status: pending`
      is the **W4** write. Cite the new skill; restate none of it. **Verify:** `git diff` touches step 4.5
      and the *Hard rules* pointer only — the argument grammar, the `model:` parse, the branch-guard
      preamble, *Entry composition*, and the autonomy rules are byte-identical.
- [ ] 7.2 Modify `commands/backlog-edit.md` **step 4.7** only — step 4's seventh sub-step, "One whole-file
      write carrying every mutation of sub-steps 4–6, including every `runBaseline` clear"; note that the
      file's top-level steps run 1–5, so there is no top-level step 7. The same substitution, and state that
      every `runBaseline` clear is a **W3** payload write and therefore precedes the `status` commit.
      **Also state the dispatch shapes these two commands' persistence step has, as exactly three across the
      two write points `add-entry` and `edit-entry`** (`design.md` §7):
      the add's new entry; an outright-set field edit such as `notes` (payload only, no commit); and a guarded
      `status` transition with any mandated `runBaseline` clear. **Write it as *three shapes across two write
      points*, never as *this backend has three write points*:** `0041_02`'s six-write-point enumeration is
      closed and is owed by this backend **in full** (its exemption covers `write-document`'s atomicity and
      nothing else), so `take-epic`, `record-links`, `settle-run`, and `resume-done` exist here too and are
      `0041_06`'s to wire — say so, so the shipped command text cannot be read as contradicting the six.
      State that the **edge-add / edge-remove /
      rejection** write point has **no** Projects counterpart, the backend declaring
      `dependencyTracking: false`, so this slice adds no dispatch path and no degraded variant for it, and
      **cite the new skill's request-level refusal (task 5.9) for what such a *request* meets** — this slice's
      to state, per `0041_02`'s delegation (task 1.2c) — without restating the refusal in the command file.
      **Verify:** `git diff` touches sub-step 4.7 and the *Delegated methodology* pointer only; the eight
      sub-step order of step 4, the
      re-detection rules, the edge-edit rules, and all guard references are byte-identical — the edge-edit
      rules in particular are **not** edited, reworded, or deleted, since they continue to govern a tracking
      backend and this slice's non-tracking declaration is not a licence to rewrite them.
- [ ] 7.3 In both commands, make the "one write" language **backend-conditional** rather than deleted, so
      the JSON path still reads as a single write. **Verify:** each file states the JSON behaviour and the
      Projects behaviour, and neither claims the Projects path writes once.
- [ ] 7.4 Add one pointer sentence to `skills/ptp-backlog/SKILL.md` — in the *No locking, no blind writes*
      section — noting that a backend without a whole-document write substitutes the ordering and
      verification rules of `ptp-backlog-projects-write`. **Verify:** exactly one sentence is added and no
      existing sentence is modified.
- [ ] 7.5 Update `README.md` (skill catalog entry, Quick-reference line) and bump the patch version in
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`. **Verify:** both manifests carry
      the identical new version and the README lists the new skill.

## 8. Spec delta

- [ ] 8.1 Write `specs/<capability>/spec.md` (capability per task 1.5) as **thirteen requirements under a
      single `## ADDED Requirements` heading and no `## MODIFIED Requirements` section** — one
      `### Requirement:` per rule: **the backend's capability declaration (`atomic: false`,
      `dependencyTracking: false`, and the substitute-contract tie-in) first, since every requirement after it
      is scoped by it**, then the ordered write sequence, primary-write-first / `status`-last, the
      status-commit invariant + backstop + the operation unit, the pre-dispatch snapshot, the pre-write
      field check, the journal + outcomes + verdicts + report obligation, the retry/ambiguity rule, the
      no-compensating-write rule, the resolved JSON-only invariants, the id-space refusal, the
      backend-scoping of the existing one-write requirements, and the two commands' backend-selected
      persistence step. The last two carry the command-facing change **as ADDED requirements**, so no
      inherited requirement is reproduced and edited — which the *Additive only* global constraint
      forbids. **Verify:** every requirement carries at least one `#### Scenario:` and uses SHALL/SHALL NOT;
      the file contains no `## MODIFIED Requirements` heading; the declaration requirement states both flags
      with the spellings task 1.2c recorded and names Rule W / the journal / Rule R as the substitute contract;
      **no requirement or scenario specifies a write, journal row, check, or detection invocation for
      `dependsOn`, `dependencyEvidence`, or `dependencyRejected`**; and the delta file already in the change
      folder matches this shape.
- [ ] 8.2 Cross-check the delta against `openspec/specs/backlog/spec.md`: confirm the two inherited
      one-write requirements it backend-scopes really exist and are quoted-by-reference, not rewritten —
      `### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write` and
      `### Requirement: /ptp:backlog-add creates one backlog entry from a free-text request` (whose
      "single whole-file write" clause is the add's). **Verify:** neither is reproduced or edited in this
      slice's delta; no ADDED requirement contradicts them; and a reader of the merged spec sees one write
      for JSON and Rule W for Projects, with no contradiction.

## 9. Verification

- [ ] 9.1 Run `npx -y openspec validate 0041_05_github-projects-write-path --strict`. **Verify:** passes.
      Fix validation errors without changing direction.
- [ ] 9.2 **Uniqueness sweep, scoped to the shipped plugin surface** — `skills/`, `commands/`, and
      `README.md`, **excluding `openspec/`** (which is gitignored and where the change artifacts and the
      synced spec necessarily state the same rules in specification form). `grep -rn` that surface for Rule
      W's stage names, the primary-write answer, and the `status`-last justification. **Verify:** within that
      scope each appears in exactly one file, and the inherited contracts (guard names, the nine problem
      codes, the transition-table rows) appear **only** in
      `skills/ptp-backlog/SKILL.md` plus citations — no restated copy anywhere in this slice's output.
      **Evaluate every hit against the citation-versus-restatement criterion in *Global constraints*, not by
      the bare presence of an inherited name:** a hit that names an inherited element and adds only Rule W
      stage / journal / partial-failure material is a **citation** and passes — task 3.3's derivation table
      and task 2.4a's mapping table are the expected such hits — while a hit reproducing a row's trigger or
      performer, a guard's acknowledgement or refusal grounds, a phase's rules, or a code's condition is a
      **restatement** and fails. Without that criterion this sweep would fail by construction against the
      very tables tasks 3.3 and 2.4a mandate. A hit
      inside `openspec/` is **not** a violation and SHALL NOT be resolved by deleting spec text.
- [ ] 9.2a **No-dependency-write sweep.** `grep -rn` the new skill, the two changed command steps, and the
      spec delta for `dependsOn`, `dependencyEvidence`, `dependencyRejected`, and detection. **Verify:** every
      hit is an explicit *not-stored / never-run on this backend* statement, a moot-clause record (tasks 2.5,
      2.5a, 2.4a, 4.2, 4.3), or task 5.9's **request-level refusal**, which names the three fields only to say
      no such field exists here — there is **no** write primitive, planned journal row, R2 category, report clause,
      or detection invocation for any of the three, and **no** degraded or partial substitute for one. A hit
      that reads as a live write path is a defect and SHALL be removed rather than qualified.
- [ ] 9.3 **Non-regression check.** `git diff skills/ptp-backlog/SKILL.md`. **Verify:** the only additions
      are task 7.4's one pointer sentence and — **if and only if** task 1.4a identified the registry row as the
      declaration site — task 2.5b's `atomic: false` value on this backend's row; the one-write sentence, the
      canonical-write rules, the guards, and the transition table are untouched, and no existing sentence is
      modified. Where task 1.4a instead placed the declaration on `0041_04`'s backend store skill, run the same
      check on that file and verify the diff carries the declaration and nothing else.
- [ ] 9.4 **Partial-failure simulation — mandatory.** Desk-simulate an add and an edit. W1 and W2 are
      **add-only**, so the injectable points differ by operation and the enumeration is not symmetric:
      the **add** takes a failure at (a) W1, (b) W2, (c) mid-W3 — with the subject entry the **only** entry
      W3 touches on this backend, so "mid-W3" means *after one of its payload fields landed and before
      another*, not after a subject's edges and before a reverse-edge target's, which is a shape detection
      alone produced and which cannot arise here — (d) W4, plus (e) an **ambiguous** W1 whose scan is
      indeterminate; the
      **edit** takes one at (c) and (d); and **both** take (f) an **ambiguous W4 whose verification read
      cannot be completed**. That is **nine** so far — (a)–(f) for the add, (c), (d) and (f) for the edit — **plus (b′) below, for
      TEN in all**: (b′) is the add's W2 row `unresolved` rather than `failed`, and it is a case in its own
      right rather than a variant note, being the **only** one that exercises the inspect-before-repair
      branch of §3.7's third row, which asserts neither id state. For
      each of the ten cases
      write out the journal rows with their outcomes, the terminal verdict, every touched entry's resulting
      status, and the repair path. **Verify, case by case:** **no case reports a committed transition** — the
      resolved failures (a)–(d) each report *this operation committed no transition*, naming for a
      **pre-existing** entry the status R1 observed and for the **add's own created** entry an **absent**
      status rather than a prior one it never had (`design.md` §1.3, §3.6 point 7), while case (f) alone reports the status as **unknown** and states the
      transition may in fact have committed, which is why it is a separate verdict rather than a variant of
      (d); add case (a) yields `uncommitted-partial` with an **empty** landed set and nothing on
      the board — **not** `refused`, which is reserved for nothing-dispatched-at-all; add cases (b) and (c)
      yield `uncommitted-partial (orphan item)` with the orphan named — by **board node id** in (b), by
      backlog id in (c) — and neither directs a re-run, with (c) directing repair to **setting the item's
      `Status` on the board** (never to `/ptp:backlog-edit` for the absent `status` itself)
      while **(b), taken as a dispatched-and-rejected W2, directs the manual
      `id`-or-remove repair and does NOT offer `/ptp:backlog-edit`**, whose target it lacks and whose writes are
      refused outright while its id-space defect stands (task 5.7); walk **(b′)**, the same case with W2
      `unresolved` instead of `failed`, and confirm it asserts **neither** id state and directs an inspection
      before either repair; edit case (c) yields
      `uncommitted-partial` and a **converging** re-run; **edit** case (d) yields `uncommitted-partial` with
      every payload landed and the entry in its **prior** status, while **add** case (d) — W1 having landed and
      the created item still on the board — yields `uncommitted-partial (orphan item)` with that entry's
      `status` **absent** rather than prior, since a failed W4 on an add satisfies the orphan form and not the
      bare one (task 5.5); case (e) yields `unresolved-create` naming the
      creation payload, stating the item may or may not exist, forbidding a re-run, and directing the
      **manual** `id`-or-remove repair rather than `/ptp:backlog-edit` — W2 never having been dispatched, a
      surviving item has no `id` — never `failed` and
      never `(orphan item)`; case (f) yields **`unresolved-commit`** naming the entry and the intended status,
      states the transition may or may not have committed, does **not** assert a prior status, and is never
      reported as `uncommitted-partial` or `complete`; and **no** case yields `committed-partial`. Record the
      ten walk-throughs in the task report.
- [ ] 9.8 **Exhaustiveness cross-check on the outcome and verdict sets.** Enumerate the terminal conditions
      and confirm each maps to exactly one journal outcome and one verdict. **Verify:** an R2-halt row is
      `not-dispatched` and never `failed`; a first-dispatched-write failure is `uncommitted-partial` and
      never `refused`; an indeterminate ambiguous create is `unresolved-create` and never `failed` or
      `(orphan item)`, and is unreachable for an edit; a fully successful operation that planned **no**
      `status` write is `complete` and
      never `uncommitted-partial`; `refused` is reachable only when nothing was dispatched; a W1-landed
      failure **whose created item is still on the board** is the **orphan** form and **not** the bare
      `uncommitted-partial`, the two being disjoint rather than nested, while a W1-landed failure whose item
      was **removed** mid-sequence (a later write failing `not-found`) takes the **bare** form and reports that
      the item **disappeared** rather than naming an orphan that is gone; an R2 **verification read** that could not be completed is `not-dispatched` and never
      `failed`; a **non-completed** ambiguous-create scan is `unresolved-create` and never `failed`; an
      ambiguous **field** write whose verification read cannot be completed is `unresolved` with the verdict
      `uncommitted-partial` for a payload row and **`unresolved-commit`** for the W4 row, never
      `unresolved-create`; a **failed W4** is `uncommitted-partial` — its **orphan** form when the operation
      created an item that is still on the board, the bare form otherwise — with the
      commit row `failed` rather than never-sent; every row after the first `failed` **or `unresolved`** row is
      `not-dispatched`; and the
      thirteen recognized
      entry fields partition exactly into the **three** checked collections, `status`, the **three** excluded
      outright-set scalars, `id`, and the **five never-written-on-this-backend** fields (the three dependency
      collections plus `createdAt` and `updatedAt`) — with no
      field left uncategorized and none of the last five treated as merely unchecked.
- [ ] 9.5 **Concurrency simulation.** Desk-simulate a human changing (i) a `changeEpics` cell and (ii) the
      `Status` cell between R1 and the corresponding write, plus (iii) an R2 **verification read** that fails
      past its retry budget. **Verify:** (i) halts at the R2 collection check
      naming `changeEpics` with both values, (ii) halts at the R2 `status` check with **no** status write
      dispatched, and (iii) halts before the target write with that row `not-dispatched` and the report
      naming the incomplete verification read rather than a difference; none silently overwrites; and the
      TOCTOU window is acknowledged in the report rather
      than claimed closed.
- [ ] 9.6 **Guard-integrity check.** Walk each of guards 1–4 and the recovery availability table against
      Rule W. **Verify:** each guard's prescribed write set maps onto W3 + one W4 write; guard 2's
      **mandatory** `runBaseline` clear lands in W3 **before** the `cancelled` commit; guard 4's "if any
      prefix fails to settle, no transition occurs" is unchanged; every inherited **"in the same write"**
      phrase **that is live on this backend** resolves to the §1.6 / task 2.4a *same-operation* reading rather
      than to a contradiction or a
      silent reinterpretation, while the two dependency phrases are recorded as **moot** with no mapping
      invented; and **no** guard is restated in this slice's output.
- [ ] 9.7 **Read-back check with `0041_04`.** Confirm every value Rule W writes is one `0041_04`'s read
      path parses back to the same logical value — in particular a cleared field reading as the schema's
      empty value, and a serialized collection round-tripping under the per-field-value canonical ordering.
      **Verify:** round-trip holds for the **three** collection fields this backend writes plus `status` —
      the three dependency collections being unmapped here, there is nothing of theirs to round-trip, and if
      `0041_04` still reads them the mismatch is task 1.4's cross-slice finding; report any mismatch as a
      cross-slice finding rather than adjusting `0041_04`'s mapping here.
