# Tasks — `0041_04_github-projects-read-path`

Derived from `design.md` and `brainstorm.md`. This repository's commands and skills are **prose
contracts** exercised by an agent, not executable code, so there is no test harness to converge
against — verification is `openspec validate --strict`, targeted greps, and a documented manual trace
(the same shape `0036_01`–`0036_04` and `0038_01` used).

**Global constraints** (apply to every task below):

- **Restate nothing.** `ptp-backlog` keeps owning the entry model, the nine codes, the fatal/structural
  split, writer eligibility, the transition table, and the ready set. New text **references** them.
- **No tenth problem code.** Every board-shaped **defect** lands in one of the existing nine. A failure to
  *reach* the board is not a defect of a document and is **not** given a code: `0041_02` reserves its three
  fatal codes for a document obtained and then found unusable, so that case is the named
  **`unreachable-store` `read-document` outcome** (task 4.2a) — an outcome, not a tenth code.
- **No writer.** Nothing in this slice creates or modifies a board, a project, a custom field, an item,
  or `openspec/backlog.json`.
- **Bind to the siblings' actual surfaces**, per `design.md` §7: `backlog.system` resolves `local-files`
  (default) / `global-github-projects` / `custom-github-projects` — there is no `file` or bare
  `github-projects` value; `0041_02` owns the primitives `read-document` / `write-document`, the core
  operations `load` / `allocate-id` / `ready-set` / `commit`, and the backend registry; `0041_03`'s
  `ptp-github-projects-mcp` is transport-only. "A GitHub Projects system" below means either GitHub value.
- **The new store skill names no other backend.** `0041_02`'s confinement rule is not only about where the
  registry lives: *"no skill SHALL name a backend except `ptp-backlog` in that registry table and a backend
  skill identifying **itself**… Naming a backend anywhere else, **including one skill naming another**, SHALL
  NOT occur."* A `backlog.system` value counts as naming the backend the registry maps it to, so **no task
  below may put the string `local-files` (or any other backend's value or skill name) into
  `skills/ptp-backlog-store-github-projects/SKILL.md`** — the skill states the value(s) **it** implements and
  nothing about a sibling. Where a contrast is genuinely load-bearing, phrase it against the **capability**
  rather than the backend: "a backend declaring `dependencyTracking: true`", "the core's other `ready-set`
  definition". This restricts the **skill text**; `design.md`, `proposal.md`, the spec deltas, and these tasks
  are change artifacts, not skills, and may name `local-files` freely. Task 11.2b greps for it.
- **Register, never branch.** No `commands/backlog*.md` file gains an `if system == …` test; the registry
  row is the wiring.
- **No dependency tracking on this backend.** `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are
  **mapped to no carrier** (`dependencyTracking: false`, `design.md` §1.7): never read from a board, never
  written to one, and **not materialized at all** in the produced document — not defaulted to their empty
  values either, that being `0041_02`'s explicit rule for a non-tracking backend (`design.md` §1.3a). Their
  *slots* stay in the **schema** (the schema is `0041_02`'s and is unamended), but no task below may give one of them a board
  carrier, a board-shaped defect condition, or a role in any computation. The ready set on this backend is
  **the `pending` entries in ascending `BK-NNNN` order** — the core `ready-set` operation with its order and
  suppression rule inherited unchanged, its filtering condition carrying **no dependency clause**. Wherever a
  task says the ready set is "unchanged", that means its **shape**; its filtering condition here has no
  dependency clause, and no text may describe this backend's ready set as dependency-filtered.

## 1. Create the backend store skill and register it

- [ ] 1.0 **Record the scope baseline, before any file is written.** Task 11.5 compares the working tree
      before and after this implementation, and that "before" snapshot cannot be taken retroactively from
      task 11.5 — by then every write has happened. So capture it here, as the first action of the slice and
      **before** task 1.2's first write: run `git status --porcelain --untracked-files=all` and record its
      output verbatim at the top of this file (or in the run's notes) as the **scope baseline**. It must
      include untracked paths, because the slice's principal new file
      (`skills/ptp-backlog-store-github-projects/SKILL.md`) will be untracked and `git diff` would not list
      it. Task 11.5 consumes this recorded snapshot; if it was not recorded, task 11.5 cannot be discharged
      and must be reported as unverifiable rather than passed.
- [ ] 1.1 Confirm `0041_02`'s surfaces are as `design.md` §7 records them — the two primitives, the four
      core operations, and the one-row backend registry in `skills/ptp-backlog/SKILL.md`'s
      `## Backend resolution`. If a name moved, use the landed name everywhere below and note the
      substitution at the top of this file. Confirm in the same pass the **backend capability declarations**
      `0041_02` defines — `dependencyTracking` and `atomic` — and, specifically, that they are declared **by a
      backend in its own skill** rather than as a cell on a registry row, that the registry table is a
      two-column value→skill map, and that an **omitted** declaration means `true`. Record the landed names and
      value spelling, since tasks 1.3, 1.4a, and 2.6 declare against them. If the names differ, use the landed
      names; if the mechanism is **absent** from the landed `0041_02`, that is **non-blocking** (nothing here
      depends on the mechanism existing, only on the declaration being discoverable in the backend's own file):
      state the declaration in prose in the store skill anyway and record a non-blocking note against
      `0041_02`. If the landed mechanism instead turns out to be **per-registry-row**, use that — but do not
      assume it: the converged `0041_02` puts the declaration in the backend skill.
- [ ] 1.1a **BLOCKING GATE — before any file outside this change's own planning folder is written.** The
      scoping is deliberate and names the two writes that legitimately precede this gate: task 1.0's recorded
      scope baseline and task 1.1's substitution note, both of which land in
      `openspec/changes/0041_04_github-projects-read-path/**` — run bookkeeping, not implementation. **No file
      under `skills/`, `commands/`, or `README.md`, and no spec delta, may be written before this gate passes.**
      Confirm `0041_02` has landed the four-part
      amendment `design.md` §5.4 specifies: (1) `read-document` may return **backend-discovered problems**
      drawn from the nine codes, not fatal-only, with the `malformed-entry` condition cell admitting
      backend-reported conditions — and **additively**, the standalone **document-less fatal result surviving**,
      since `unparseable-file` over an obtained-but-uninterpretable board (and a `malformed-file` leaving no
      entry able to carry a required field) has no document to ride alongside; a part 1 that admits problems
      only *with* a document leaves those unrepresentable and does **not** satisfy this gate; (2) the
      **`unavailable`** state is named outside the entry model **as a mask naming the affected entries and
      fields**, carried out of `read-document` alongside the document and **not** a substituted field value —
      the document must stay shape-identical, over the slots this backend materializes, to what `local-files`
      produces, or that mapped-slot identity guarantee and "the core validator runs unchanged" both fail — with a masked
      field **rendered** as unavailable rather than as its schema empty value, the view's attention section
      included, and **never defaulted** to that empty value. **No core-side derivation-exclusion clause is
      required**, a deliberate narrowing of an earlier draft rather than an omission: with
      `dependencyTracking: false` the maskable fields are `changeEpics`, `attributionWarnings`, `runBaseline`,
      and `notes`, `dependsOn` is not a carrier here and so can never be masked, and the core derives nothing
      from any maskable field. An amendment that *does* specify core-side exclusion satisfies this gate too;
      one that omits it is sufficient. What does **not** satisfy the gate is a part 2 that omits the mask
      entirely, or that carries the state as a substituted field value;
      (3) **`load` propagates *every* document-less result directly** — no validation, no
      computation — alongside "document + problem list" and "no backlog yet", with the **two** such results
      distinguishable from each other: §5.0's `unreachable-store` outcome **and** the document-less **fatal
      problem** part 1 retains. An amendment covering only the reachability outcome does **not** satisfy this
      gate, since `unparseable-file` over an obtained-but-uninterpretable board would then be defined and
      undeliverable — every command reaches the store through `load`;
      (4) a registered backend may supply **`read-document` alone**,
      with `commit` refusing non-silently — naming the backend and the unshipped primitive — when
      `write-document` is absent. Part 4 must reach **two** `0041_02` sentences, not one: the "a **backend**
      SHALL supply exactly two primitives" rule **and** the reserved-outcome clause's requirement that a
      backend with a routine unreachability mode report it "as a fourth, distinct outcome of `read-document`
      **and `write-document`**" — which this backend cannot discharge for a primitive it does not supply. The
      landed amendment must make that reporting obligation attach **per primitive**, binding only the
      primitives the backend supplies. A part 4 that amends only the "exactly two primitives" sentence does
      **not** satisfy this gate: the registration would still contradict the interface in the second place.
      If any part is missing, **STOP and record a blocking dependency defect against `0041_02`** — do not
      begin this slice, and do not patch around it here (see task 8.2's escalate-don't-patch rule and
      `proposal.md > Risks`, first bullet).
      Also confirm, in the same gate, that **`0041_03`'s preflight record carries archive reachability** as a
      capability fact (`design.md` §6.1.1) — the degraded-scope rule depends on it and it cannot be inferred
      from the result set. Unlike the `0041_02` amendment above, this one is **NOT blocking**: a safe fallback
      exists, so if the fact is absent, record a **non-blocking** dependency note against `0041_03` and
      **continue**, applying the interim rule §6.1.1 states — enter degraded scope and say so, never assume
      full scope. The distinction is deliberate: the `0041_02` gap has no safe fallback (its only workarounds
      are a tenth code or a silent default, both forbidden), whereas an unknown archive reachability has one
      that costs a ready set rather than correctness. Note also, **scoped and not as an absolute**, that
      **defining** the `unreachable-store` outcome (task 4.2a) needs no amendment from either sibling —
      `0041_02` already delegates the definition. **Carrying** it to a consumer does need one: part 3 of this
      very gate. Do not write the unqualified "needs no amendment", which would contradict part 3 above.
      Confirm, in the same gate, the **second** of three non-blocking `0041_03` notes (`design.md` §6.1.0,
      enumerated in §7's sibling row): its STOP-message
      exemption for the reader is conditioned on "`/ptp:backlog` performs no store read **under a system whose
      backend is not registered**", and **this slice registers one** — so under a `misconfigured` /
      `unavailable` verdict the reader now satisfies the store-access condition and owes the **full STOP
      message** **in addition to** — never in place of — the header verdict line its separate,
      still-unconditional surfacing requirement demands, and `0041_03`'s failing-preflight reader scenario needs
      re-scoping to the not-registered case. Record it **non-blocking** (emitting the fuller message is never
      the unsafe direction) and **continue**, implementing task 7.5a's rendering.
      Confirm, in the same gate, the **third** non-blocking `0041_03` note (`design.md` §6.2): its
      writer-refusal requirement is guarded *"while the GitHub **read and write** paths are absent"* and its
      refusal reports *"the GitHub **read/write** paths are not yet implemented"*. **This slice ships the read
      path**, so that guard's antecedent lapses and that message becomes self-contradicting. Record a
      **non-blocking** dependency note asking `0041_03` to narrow the guard, the refusal content, and its
      passing-preflight scenario to the **write** path alone, and **continue** — this slice's own
      writer-refusal requirement (task 10.1e) carries the obligation, so nothing is lost while the note is
      open. Do **not** edit the four writer command files to fix the wording (task 8.1).
- [ ] 1.2 Create `skills/ptp-backlog-store-github-projects/SKILL.md` — the sibling of
      `ptp-backlog-store-local-files` — with frontmatter (`name`, `description`) and a `## Transport`
      section stating in one sentence that `0041_03`'s `ptp-github-projects-mcp` owns tool-namespace
      derivation and the capability preflight, and that this file supplies the `read-document` primitive
      and this backend's *Fatal-condition mapping*. Do **not** invent transport rules and do **not** add
      any section to `ptp-github-projects-mcp`.
- [ ] 1.3 Add **two rows** to `0041_02`'s backend registry table — `global-github-projects` and
      `custom-github-projects`, both → `ptp-backlog-store-github-projects`, matching the table's existing
      two-column value→skill shape and adding **no capability cell**: the `dependencyTracking: false`
      declaration belongs in the backend's own skill (task 1.4a), a capability being a property of the backend
      rather than of the configuration that selected it (`design.md` §1.7). Do **not** widen the table with a
      flag column. Change no other row, and restate no resolution rule.
- [ ] 1.4 State explicitly in the new skill that it supplies **`read-document` only**: no
      `write-document`, so a `commit` **refuses non-silently** — naming this backend and the unshipped
      primitive — and cannot reach a board until `0041_05` adds it. Cite `0041_02`'s read-only-backend
      clause (task 1.1a part **4**) for that refusal rather than restating it; if the landed wording differs,
      use the landed wording.
- [ ] 1.4a State the backend's **capability declaration** in the new skill — the one place it lives, per
      `0041_02`'s mechanism: **`dependencyTracking: false`**, covering **both** GitHub `backlog.system` values
      (both resolve to this one skill, so one declaration covers both), with one sentence saying what it means —
      `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are carried nowhere on a board, so this
      backend stores no dependency graph, no evidence, and no rejection state, whereas a backend declaring
      `dependencyTracking: true` keeps all three. Name **no** other backend here — not by skill name and not by
      `backlog.system` value — per the confinement invariant above. State that **`atomic` is not declared here** because it describes writing, that `0041_02`'s omission
      rule therefore holds this backend to `atomic: true` **vacuously** (no `write-document` ships here for that
      guarantee to bind) and that the silence is **not** an exemption claimed in advance, and name the explicit
      `atomic: false` declaration plus its substitute contract as `0041_05`'s (seam 6). Do **not** restate the
      capability's definition or the registry's resolution rule — both are `0041_02`'s.

## 2. The field-mapping contract

- [ ] 2.1 Add a `## Field mapping` section opening with the **membership rule**: an item is an entry iff
      its `Backlog ID` custom field is non-empty **after trimming surrounding whitespace**; anything else —
      an absent value **or a whitespace-only one** — is an **unmanaged item** (excluded from `epics` and from
      allocation, reported, **not** a defect); membership is decided **before** any field is read; a
      `Backlog ID` that is **non-empty after trimming but malformed** **is** an entry with a
      `malformed-entry` on `id`. Include `design.md` §1.1's justification for the trim being part of the
      membership test: the alternative reading makes a stray space a writer lockout. State that draft
      issues, issues, and PRs are treated uniformly, and that field **names** match case-insensitively with
      whitespace trimmed — adding `design.md` §1.1's **collision rule**: where two board fields normalize to the
      same carrier name the carrier is ambiguous, so the read reports `malformed-file` (fatal) naming both, and
      **never** picks one, since any selection rule silently chooses a value.
- [ ] 2.2 Add the **body layout** subsection: prose = `description` (everything before
      `<!-- ptp-backlog:begin -->`, trailing blank lines trimmed); the fenced JSON block between the
      sentinels; a body with **no** sentinel is entirely `description` with every block-carried field at
      its empty value; only the **first** sentinel pair is the block; text after the `end` sentinel is
      preserved verbatim and is not part of `description`. Include the worked example from `design.md`
      §1.2.
- [ ] 2.2a Add the **region grammar** from `design.md` §1.2 — exactly one fenced block in the region, a `json`
      or empty language tag, and surrounding prose inside the region permitted, excluded from `description`, and
      preserved verbatim — then the **malformed-boundary decision table** verbatim — all nine rows
      (no `begin`; a well-formed pair; `begin` with no `end`; a stray `end`; no fence in the region or a
      wrong language tag; two or more fences; a
      non-JSON fence; valid JSON that is not an object; a JSON object carrying a **duplicate member name**, at
      its top level or inside a `changeEpics` element) with their `description`, block-field,
      problem, and preserved-text columns — plus the two notes: the problem lands on `description` so one
      broken body yields **one** problem, and a stray `end` is deliberately benign. This table is what
      makes "never silently coerce" checkable at the boundaries; do not compress it to prose.
- [ ] 2.3 Add the **thirteen-slot table** verbatim from `design.md` §1.3 (field, required-on-read,
      carrier, empty value), plus the two top-level rows (`version`, `epics`) and the sentence that only
      `Backlog ID` and `Status` must pre-exist — a missing **required** carrier is `malformed-file`
      (fatal), a missing **optional** carrier is **no defect** and yields the empty value **in memory
      only**, coercing nothing and writing nothing back. Rows **5–7** (`dependsOn`, `dependencyEvidence`,
      `dependencyRejected`) SHALL read **none — not mapped**, with the value column reading **not
      materialized**, and the table SHALL be followed by `design.md` §1.3's carrier recount (six carriers in
      three groups — two required custom fields; the item's title and its body, whose block carries the **four**
      remaining keys `changeEpics`, `attributionWarnings`, `runBaseline`, `notes`; the two board stamps) and by
      §1.3a's **not-materialized** paragraph, which states that rows 5–7 have no carrier on any board so nothing
      is ever absent and the never-coerce rule is not engaged, **and** that they are not supplied with their
      empty values either — `0041_02` disapplies the empty-value materialization rule to exactly these three
      fields on a `dependencyTracking: false` backend and its scenario states them as "not materialized at all",
      because defaulting-then-enforcing would make them part of this backend's contract. Do **not** write rows
      5–7 as optional carriers that happen to be missing — that reading would let a later maintainer "restore"
      them — and do **not** write them as defaulted to `[]` / `{}` / `[]`.
- [ ] 2.4 Add the **`status` option table** from `design.md` §1.4 (five values, both ptp and
      GitHub-default spellings, matched case-insensitively) and its four outcome rows: out-of-table
      option → `malformed-entry` never coerced; no option set → `malformed-entry`; no `Status` field or
      not a SINGLE_SELECT → `malformed-file` fatal; a missing **option** for some enum value → not a read
      defect, flagged as a `0041_05` seam. Add the symmetric row for the other required carrier: no
      `Backlog ID` field, **or one that is not a TEXT field**, is likewise `malformed-file` fatal — a required
      carrier of the wrong type yields its field no better than an absent one, and inferring a value out of a
      differently-typed field would be the coercion task 2.3 forbids.
- [ ] 2.5 Add the **unknown-field preservation** subsection covering both scopes: keys inside the block
      (top level **and** inside a `changeEpics` element) preserved with name and complete nested value,
      never re-sorted internally; unrecognized **board** fields never read, written, or removed. State
      that the block's **recognized keys are exactly four** — `changeEpics`, `attributionWarnings`,
      `runBaseline`, `notes` — and that a block key named `dependsOn`, `dependencyEvidence`, or
      `dependencyRejected` is therefore **unrecognized**: retained with its complete value, **reported as
      ignored**, playing no part in the entry model, on exactly the footing task 3.2 gives a block-carried
      `createdAt`. It is deliberately **not** `malformed-entry` (refusing a card over a harmless key is the
      over-strictness tasks 3.1–3.2 reject) and deliberately **not** read (that would contradict
      `dependencyTracking: false`). Then
      define the block's **canonical serialization** (the **four** block-carried recognized keys in the entry
      model's canonical order, then unknown keys ascending lexicographically — so a retained `dependsOn` emits
      in the unrecognized group, in lexicographic position, not in the schema position the entry model assigns
      it — two-space indent, LF) — **at both
      scopes**, since "in full" is otherwise false for the very scope this task singles out: within each
      **`changeEpics` element** the same two-part order applies (its recognized keys `id` then `attribution`,
      then its unknown keys ascending lexicographically), `changeEpics` elements keep their **array order as
      read**, and the "emitted exactly as read, never re-sorted" rule governs an **unknown value** and
      therefore does *not* reach a recognized `changeEpics` object — and state that
      the block is written **only** when a block-carried field is non-empty, an unknown key exists, **or the
      region has preserved text bound to it** — that third condition being necessary rather than a hedge:
      in-region prose and post-`end` text are anchored by the sentinel pair and nothing else, so dropping the
      pair over an empty block would either swallow that text into `description` on the next read or discard it,
      and both violate task 2.2a. Add the **duplicate-key** rule from `design.md` §1.5 in the same subsection: a
      duplicate JSON member name — at the block's top level or inside a `changeEpics` element — is
      `malformed-entry` on `description` with the region preserved byte-for-byte, **never** "last member wins",
      because a duplicate member is valid JSON and so escapes the parse rows, and because the canonical key
      order cannot represent two members of one name. All of it is
      defined here, **performed** by `0041_05`.
- [ ] 2.6 Add a `## Dependency tracking is off` section from `design.md` §1.7, in the store skill, carrying
      four things and no more: (i) the **declaration** — `dependencyTracking: false` on both GitHub
      `backlog.system` values — and what it means (the three fields carried nowhere, so no graph, no evidence,
      no rejection state, whereas a backend declaring `dependencyTracking: true` keeps all three — naming no
      other backend, per the confinement invariant above); (ii) **a citation, not a definition and not a
      table.** `design.md` §1.7's contrast table is a *design* artifact and does **not** go into the skill:
      `0041_02` requires that the ready set be defined once in the core, per `dependencyTracking` declaration,
      and that **no backend supply a definition of its own** — a four-row filter/order/"next" table in a backend
      skill reads as exactly such a definition, however it is headed. What the skill states instead is one
      sentence: because this backend declares `dependencyTracking: false`, the `ready-set` definition that
      applies to it is `ptp-backlog`'s **`dependencyTracking: false`** definition, **cited by name and not
      restated** — no filter, no order, and no "next" reproduced here; (iii) the consequence, phrased as a
      consequence of that core definition applying rather than as a rule of this backend's: no dependency
      predicate is evaluated, no topological pass is performed, and nothing is selected by graph-based
      filtering. State that the ready set's **withholding** under a fatal or structural problem is its own
      existing `backlog` requirement, applying here unchanged, and **not** part of the core `ready-set`
      operation; and (iv) §1.7's four consequences (the four vacuous codes, that no board
      defect can widen the ready set so misreading `status` is the only remaining way to get it wrong,
      that dependency detection has no write target here and is `0041_05`'s seam 7, and that the view renders
      the dependency cells as *not tracked* rather than empty). **Cite** the core `ready-set` operation; do
      **not** restate its definition, its order, or its suppression rule, and do **not** define a readiness
      notion of this backend's own (task 11.3 greps for exactly that).

## 3. Version, timestamps, allocation

- [ ] 3.1 Add a `## Version marker` section with the **two-step** detection from `design.md` §2 — a
      **candidate** is any line matching `^\s*ptp-backlog-version:` (the key present, whatever follows), and
      the **value** is what follows the colon, trimmed, so an **empty** value is a present-but-invalid marker
      (`malformed-file`) and **never** read as absent. State the **precedence** explicitly: the first
      candidate in `shortDescription` wins and `readme` is consulted only when `shortDescription` carries no
      candidate at all, so a malformed candidate is fatal rather than silently superseded by a well-formed one
      elsewhere. Then add the four-row gate table from `design.md` §2. Include the divergence justification paragraph — an absent
      marker reads as v1 **because** the marker is a convention on a human-edited string, not a document
      key a writer controls — and the header wording `1 (assumed — no version marker on the board)`. Name
      the two rejected alternatives in one sentence each so the divergence cannot be "fixed" into an
      unusable backend.
- [ ] 3.2 Add a `## Timestamps` section with `design.md` §3's five-row table: the board's stamps are
      authoritative and normalized to UTC instants; an unnormalizable stamp is `malformed-entry` never
      coerced; an omitted stamp reads `null` and is **not** a defect; block keys named
      `createdAt`/`updatedAt` are **not carriers** — ignored, retained as unrecognized keys with their
      complete value, and reported; and core canonical-write rule 7 ("bump only what changed") **stays in
      force**, discharged by the precise mechanism `design.md` §3 states: core `commit` still performs its
      in-memory bump, and `updatedAt`'s carrier here is the board item's **own** stamp, which Projects v2
      maintains and accepts **no** value for — a **store-maintained carrier** — so the value a read returns is
      always the board's, never one ptp supplied. Do **not** write "satisfied vacuously" (the bump does happen),
      and do not describe the rule as delegated or diverged. Note the consequence: a post-`commit` in-memory
      `updatedAt` is not the persisted value on this backend. **State no obligation on a write path here**:
      what a write does with the bumped value is `0041_05`'s, and §3 files the one store-contract clause that
      makes a store-maintained carrier's omission not a partial write — non-blocking for this slice, a
      prerequisite of `0041_05` (seam 4). Writing "the write path discards it" as a rule of this slice is
      exactly what §3 forbids. Cite the rule, do not
      restate it. Close with the sentence that nothing the view *computes* reads a timestamp, so UI churn
      cannot move the ready set.
- [ ] 3.3 Add a `## Id allocation over board items` section that **cites** `ptp-backlog`'s core
      `allocate-id` operation rather than restating its formula, padding, every-status-counted rule, or
      no-persisted-counter posture. State only this backend's contribution: the
      `PREPARE-FOR-ALLOCATE` block from `design.md` §4 and its four properties — the complete-fetch
      precondition (and that it is why a partial fetch is fatal); archived items count; unmanaged items
      contribute nothing; never derived from the item count — plus that a board carries **no manifest and
      no sentinel item**, and the hand-deletion limitation as accepted with its mitigation. State that this
      slice allocates nothing — first consumed by `0041_05`.

## 4. The nine codes over board-shaped defects

- [ ] 4.1 Add a `## Problem codes over a board` section stating up front that the vocabulary is
      `ptp-backlog`'s, is **fixed at nine**, and that the nine fall into `design.md` §5's **three** groups —
      superseding an earlier draft's "six are backend-invariant" split, which was written before
      `dependencyTracking: false`: **two backend-invariant and reachable** (`duplicate-id`, a pure function of
      the produced document; `unsupported-version`, differing only in where the version came from); **four
      vacuous on this backend** (`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected` — whose inputs are
      **all three** dependency fields, `unknown-id` reading `dependencyEvidence`'s keys too, derived solely
      from `dependsOn` and `dependencyRejected`, which this backend does not carry, so no board state can raise
      one); and **three carrying board-shaped conditions** (task 4.2). State the sum — two plus four plus three
      is nine — since that is what task 11.4 checks. For the vacuous four state all three qualifications: they
      are **not** removed, renamed, or reclassified and a consumer still handles all nine identically; this
      backend supplies **no** board-shaped condition for them; and their absence from a board's problem list is
      a fact about the backend, **never** evidence that a graph was checked and found clean. State explicitly
      what this rules out: there is **no** board-shaped condition for a malformed dependency edge, a missing or
      malformed `dependencyEvidence` entry, or a rejection recorded against a live edge, those carriers not
      existing here.
- [ ] 4.2 Add the three-row board-condition table (`unparseable-file`, `malformed-file`,
      `malformed-entry`) from `design.md` §5 — with `unparseable-file` scoped to a board that **was
      obtained** and proved uninterpretable — then the four-row Projects-only-defect table mapping a
      missing custom field, an unreadable board, a partial/paginated fetch, and a failed preflight onto
      their outcomes and classes. This table is this backend's *Fatal-condition mapping* in `0041_02`'s sense (§6.1
      of its design), so place it under that heading rather than inventing a second one.
- [ ] 4.2a Add the **`unreachable-store` outcome** subsection from `design.md` §5.0, quoting `0041_02`'s
      rule that the three fatal codes describe a document **obtained and then found unusable** and that a
      backend able to fail to reach its store SHALL define a distinct outcome rather than misreport it under
      a fatal code. Define the outcome (its four triggering conditions, the tool-name-and-transport-error
      detail, its distinctness from "no backlog exists yet"), and state its three consequences: it is an
      **outcome, not a code**, so the nine-code vocabulary and the no-tenth-code rule are untouched; it is
      **fatal-equivalent** (nothing computed, shorter fatal rendering, no allocation); and allocation refuses
      over it. Then state the preflight boundary: a **failed** preflight (`unavailable` / `misconfigured`)
      terminates through `0041_03`'s non-silent STOP and gets neither a problem code nor this outcome; the
      outcome covers transport and fetch failure **after** a verdict that admits reading. Note explicitly —
      and **scoped**, not as an absolute — that **defining** this outcome needs no `0041_02` amendment,
      because that contract already reserves the outcome and delegates its conditions, reporting, and
      recovery to the backend with the failure mode. Do **not** write the unqualified "this needs no
      `0041_02` amendment": **carrying** the outcome to a consumer does need one — amendment part 3, `load`
      propagating a document-less result — without which the outcome is defined and unreachable
      (`design.md` §5.4 part 3), which is why task 1.1a gates on it. State both halves so the sentence
      cannot be read as retiring that gate. Restate none of
      `0041_03`'s verdicts or message shape — cite them.
- [ ] 4.3 Add the two sub-rules from `design.md` §5.1 as their own subsections: **an unreadable board is a
      fatal-*equivalent* `unreachable-store` outcome — not a fatal validation *problem* — and never an empty
      backlog** (with the reason: a user acts on an empty backlog), scoped to **post-preflight** transport and
      fetch failure, and naming all three exits so they are not blurred: the outcome, a fatal *problem* for a
      board that **was** obtained, and `0041_03`'s STOP for a *failed* preflight; and
      **an unparseable block is per-entry and structural, not fatal**, with its block-carried fields
      reported **unavailable** rather than empty. State the reason `design.md` §5.1 now gives, which **changed**
      with `dependencyTracking: false` and must not be copied from an earlier draft: the four block-carried
      fields are `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`, **none** of which feeds the
      ready set (it reads `status` alone), so a broken block can no longer **widen** the ready set at all; what
      defaulting them would corrupt is the **attention section**, an empty `attributionWarnings` asserting that
      the entry holds no undispositioned warning and an empty `changeEpics` asserting that it links to no change
      epic — two claims the card does not support. Then state why "nothing the core computes reads an
      `unavailable` field" is true **by construction** here (`design.md` §5.4): `dependsOn` is not a block key,
      so it is never masked, and the four codes that read it are vacuous anyway (task 4.1) — the core derives
      nothing from any maskable field. So the mask governs **rendering** (the cells and the attention section
      read unavailable, never their empty values), nothing is substituted for a masked field, and **no core
      derivation is excluded because none reads one**. Do **not** write the earlier draft's id-graph exclusion
      rule, and do **not** copy task 7.3's withholding here either: task 7.3 removes an **entry**, making the
      *pending set* incomplete so the ready set's **head** may be wrong, whereas a mask removes no entry — every
      entry keeps a well-formed id and a read `status`, so the pending set and its order stay complete and the
      ready set is withheld under a mask only because `malformed-entry` is **structural** and the core's
      suppression rule already withholds it.
- [ ] 4.4 Add the **emission-order** subsection: the sort key is `ptp-backlog`'s, with the "entry index"
      fallback replaced by the **board item's node id** ordered ascending by Unicode code point of its
      canonical JSON serialization. State that everything else about the key is unchanged.
- [ ] 4.5 Add the **purity** subsection narrowing the guarantee honestly: the read is **not
      transactional**, two reads may differ, and the validator / ready set / problem list are pure
      functions of **the produced document** — not of the board over time.
- [ ] 4.6 Add the **interface-extension** subsection from `design.md` §5.4, naming the two affordances this
      backend needs from `0041_02` beyond its §6.1 split: a channel for **backend-discovered structural**
      problems (the unparseable-block `malformed-entry`, which the core validator cannot derive from the
      produced document) that the core merges and orders, and the **`unavailable`** field state as a
      rendering consequence of such a problem — carried as a **mask over entries and fields**, never as a
      substituted field value, so the produced document stays identical, over the slots this backend
      materializes, to the core's in-memory shape — phrased against the core rather than against a named
      sibling backend, per the confinement invariant above — and the unchanged-core-validator guarantee
      (task 5.3) survives. Say what the mask obliges: that it travels out of
      `read-document` alongside the document, and that a masked field is **rendered** unavailable rather than as
      its schema empty value, the attention section included, and is **never defaulted** to that value. State
      that **no core-side derivation-exclusion clause is requested**, and say why it is a narrowing rather than
      an omission: the maskable fields are `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`,
      `dependsOn` is not a carrier here so it can never be masked, and the core derives nothing from any maskable
      field (task 4.3). State that the
      channel for **backend-discovered problems** is **additive** — the standalone **document-less** fatal
      result survives it, since `unparseable-file` over an obtained-but-uninterpretable board has no document
      to accompany the problem. State that both are requested extensions of `0041_02`'s
      interface, not unilateral decisions, and that the core keeps every naming/classification/ordering
      rule.
- [ ] 4.7 **Re-check** that the two affordances this section leans on — the backend-discovered-problem channel
      and the `unavailable` field state, parts 1 and 2 of the amendment — are still present in `0041_02`'s
      landed surface, and that the text written above cites them as landed rather than as requested. Task 1.1a
      is the **sole** gate and has already stopped the slice if any part was absent, so reaching this task at
      all means the amendment landed; this is a drift check against a sibling revision that moved after 1.1a,
      not a second escalation point. If either affordance has since been withdrawn, stop and record it against
      `0041_02` — do **not** work around it by inventing a tenth code, by emitting a competing `backlog` delta
      here, or by defaulting a broken block's fields (task 8.2's escalate-don't-patch rule).

## 5. The `read-document` primitive

- [ ] 5.1 Add a `## Read path` section describing this backend's **`read-document` primitive** over the
      mapping: preflight (per `0041_03`) → fetch every page of the project's items → build the document in
      the core's in-memory shape, capturing unknown data for preservation. State that a **failed
      preflight** terminates through `0041_03`'s STOP, that a **post-preflight** transport failure
      terminates at the **`unreachable-store` outcome** (task 4.2a), and that **nothing is created** at any
      step. State that validating
      the document and computing the ready set are the core `load` and `ready-set` operations, invoked by
      the command and **not** part of this primitive.
- [ ] 5.2 State the **two return values**: the backend-agnostic `{ version, epics }` document, `epics`
      sorted **ascending numeric id** (never board/column order, and no `Iteration`/`Priority`/position
      influence), and state that the order is **total**: **cite** `ptp-backlog`'s existing malformed-id rule
      (after every well-formed id, ascending by Unicode code point of the canonical JSON serialization) rather
      than restating it, and add only this backend's tie-break — two entries sharing an id are ordered by their
      **board item node ids**, the same key task 4.4 uses, a case a file cannot produce, plus a **handle table keyed by the board item's node id** —
      `nodeId → { itemId, backlogId, contentType, isArchived }`, one row per entry, `backlogId` being the
      **raw** value as read — kept **outside** the entry objects. State both reasons from `design.md` §1.6:
      the handles are outside the entry objects because an injected `itemId` would make the model
      backend-specific and force unknown-key preservation to reason about a ptp-invented key; and the key is
      the **node id, not `BK-NNNN`**, because a duplicated id would silently lose one row and a malformed id
      has no well-formed key while §5.2 still needs its node id to order that entry's problem. Add that the
      `BK-NNNN` → handle lookup `0041_05` uses is a **derived** view, well-defined exactly when the store is
      writer-eligible (no `duplicate-id`, no `malformed-entry` on an `id`) — the same condition a write
      already requires.
- [ ] 5.3 State that the **core validator (invoked by `load`) and the `ready-set` operation are
      `ptp-backlog`'s, run unchanged** over the produced document, and that this section adds **no**
      readiness notion and **no** validator of its own. Add the one clarification `dependencyTracking: false`
      requires: "run unchanged" is literal — the same operation over a document that materializes no
      `dependsOn` for any entry, `0041_02` having redefined `ready-set` under this declaration, which is **why**
      the ready set here is the core's `dependencyTracking: false` `ready-set` definition (task 2.6).
      Cross-reference task 2.6 rather than restating any part of that definition, and do **not** phrase this as
      the operation being modified, relaxed, or replaced for this backend.
- [ ] 5.4 State the read's **losslessness obligation**: it retains everything `0041_05` must re-emit —
      unknown block keys (**including** any `dependsOn` / `dependencyEvidence` / `dependencyRejected` key a
      human put in a block, retained as unrecognized per task 2.5), malformed values verbatim, text after the
      `end` sentinel, and the handle table.
- [ ] 5.5 Add the `## Named seams for the write path` subsection listing `design.md` §6.3's **seven** items, so
      `0041_05` inherits them deliberately — the five earlier ones plus seam **6** (the `atomic` capability is
      `0041_05`'s to declare — explicitly `atomic: false` with `0041_02` §3.5's substitute contract, this slice's
      silence meaning `atomic: true` vacuously rather than an exemption claimed in advance) and seam **7** (a detection-invoking writer against a backend with nowhere to
      record an edge: a **wiring** obligation, not a decision — `0041_02` already requires that detection is
      never invoked under `dependencyTracking: false`, that `/ptp:backlog-add`'s detection step is a **no-op**,
      and that `/ptp:backlog-edit`'s edge / evidence / rejection write points do not exist, so `0041_05` wires
      those gates and must neither run detection and discard the result nor substitute a refusal for the no-op;
      record under seam 6 that
      `0041_05`'s delta currently re-declares `dependencyTracking: false` itself, which must collapse into
      **one** declaration — this slice's — with `0041_05` citing it, and must never write the
      three dependency keys while still preserving any a human put there).

## 6. `ptp-backlog` gains nothing beyond the registry rows

- [ ] 6.1 Add **no** cross-reference line to `skills/ptp-backlog/SKILL.md`. An earlier draft planned one in its
      *Problem codes* section naming this backend's *Fatal-condition mapping*; it is **dropped** (`design.md`
      §0) on two grounds. It would **fail `0041_02`'s task 7.4**, which verifies `ptp-backlog-store` hits appear
      only in `ptp-backlog`'s **registry table** — the table, not the file — the backend skill itself, and
      `README.md`'s skills table. And it is **redundant**: `0041_02` already points the fatal rows' `Condition`
      cells at *the resolved backend's* *Fatal-condition mapping* generically, with no backend name, so a reader
      is routed there already. **Confirm by inspection** that the generic pointer is present and that
      task 1.3's two registry rows are therefore the **only** edit this slice makes to `ptp-backlog`. If the
      generic pointer is missing from the landed `0041_02`, record it as a non-blocking note against `0041_02`
      rather than adding a named line here.

## 7. Wire the read-only view

- [ ] 7.1 Add **no** store-selection step and **no** backend test to `commands/backlog.md`: the command
      already calls `0041_02`'s core `load`, which resolves the backend once per invocation via the
      registry rows from task 1.3. Confirm by inspection that the command's read step needs no edit, and
      that a grep for a `github-projects` literal in `commands/backlog*.md` finds none this slice added.
- [ ] 7.2 Make the **header** row depend on the **loaded store**, not on a re-resolved config value: when
      the store was a board it names owner, project number, project title, and URL instead of a file path,
      and renders the version per task 3.1 — **alongside**, not replacing, the preflight verdict line
      `0041_03` already places in that header.
- [ ] 7.2a Make the **dependency-shaped cells and the ready-set section** honest, per `design.md` §6.1. The
      entries table's `dependsOn` cell and its unsatisfied-blockers cell are **still rendered** — the clause
      requiring them is untouched — but under this backend they read *not tracked on this backend* rather than
      showing an empty dependency list, because an empty cell asserts "this entry has no dependencies", a claim
      the backend cannot support. State that this is a presentation of the **same** cells and therefore does
      **not** widen task 10.2's one-requirement modification: the view requirement says which cells the table
      carries and says nothing about how an untracked field is displayed, so **no** second MODIFIED requirement
      is emitted. The **ready-set section renders normally** over the set the core `ready-set` operation
      returns — the `pending` entries in ascending `BK-NNNN` order (task 2.6) — with its wording, order, and
      suppression rule unchanged; what the view must **not** do is describe that set as dependency-filtered.
- [ ] 7.3 Add the **scope note**: unmanaged items (count and titles); entries that are board-archived;
      block keys that were ignored — `createdAt`/`updatedAt` and any `dependsOn` / `dependencyEvidence` /
      `dependencyRejected` found in a block (task 2.5); the statement that **this backend does not track
      dependencies** (`dependencyTracking: false`); and the **degraded-scope** state from
      `design.md` §6.1.1 when the namespace cannot return archived items — a **transport capability limit**,
      not a document defect, so **no problem code** and the read still proceeds, but with the next id
      rendered `unavailable` and **nothing allocated**, and with the **ready set withheld and stated as
      withheld**. State the reason `design.md` §6.1.1 now gives, and **not** the earlier draft's: an
      unreachable archived tier leaves the **`pending` set incomplete**, so a `pending` archived entry with a
      lower number would have been the **head** of the order a runner consumes. Do **not** write that the
      id-graph codes are withheld — `unknown-id`, `cycle`, `depends-and-rejected`, and `self-edge` are
      **vacuous** on this backend (task 4.1), so there is nothing to withhold and calling them withheld would
      imply a graph was checked. `0041_05` treats
      that state as writer-ineligible. Name the **still-reported** set exactly, per `design.md` §6.1.1 —
      `malformed-entry`, `unsupported-version`, `unparseable-file`, `malformed-file`, and
      `duplicate-id` among the visible entries — and state the criterion as **soundness over a subset**, not
      "judgeable from a single entry" (`duplicate-id` is pairwise yet stays reportable, because a missing
      entry can only make it be *missed*, never *fabricated*); the criterion is unchanged, what changed is that
      the codes it once excluded are now excluded by vacuity instead. Record the accepted false negative: an
      archived entry sharing an id with a visible one raises no `duplicate-id`, harmless while the state is
      already writer-ineligible.
      Do **not** compress this to "reflects non-archived items only" — that
      wording authorizes exactly the partial-id-space allocation task 3.3 forbids. State **how the read knows**
      (`design.md` §6.1.1): archive reachability comes from `0041_03`'s **preflight record** and is **never
      inferred from the returned item set**, since a complete fetch of a board with no archived cards looks
      identical to an archive-limited transport; and where that capability fact is unavailable the read
      **degrades and says so** rather than claiming a scope it cannot establish (task 1.1a records the
      dependency defect).
- [ ] 7.4 Add the board-shaped **empty state**: a board with no entries reads "no entries yet" and names
      the board — never `openspec/backlog.json`.
- [ ] 7.5 Extend the **hard rules** with their board-shaped teeth: creates **nothing** — no project, no
      missing custom field, no item, no version marker (a missing required field is *reported*, never
      created) — and, because the read now performs a **network call**, a **post-preflight** transport or
      fetch failure renders as the fatal-*equivalent* **`unreachable-store` outcome** through the shorter
      fatal output (a *failed preflight* instead exits through `0041_03`'s STOP) and **never** as an empty
      backlog.
- [ ] 7.5a Distinguish the **three failure exits** explicitly — across **two** rendering shapes, not three,
      per `design.md` §6.1.0 — so they cannot be
      conflated: a **failed preflight** (`misconfigured` / `unavailable`) exits through `0041_03`'s STOP and —
      because this slice registers a backend, so the reader now performs a store read and loses `0041_03`'s
      not-registered exemption — renders the **full STOP message**, **additively**: the header verdict line
      stays, its own surfacing requirement being unconditional ("in the header of whatever it renders"), so the
      STOP message accompanies it and never replaces it; a
      **post-preflight** transport or fetch failure renders the **shorter fatal output** naming the
      `unreachable-store` outcome; and an **obtained-but-uninterpretable** board renders the **same** shorter
      fatal output, naming an `unparseable-file` problem row instead — the last two differing in what the
      validation section names, not in shape. Cite `0041_03` for the STOP's message shape and restate none of it. Note
      that a `read-only` verdict stops **writers only**, so the read proceeds normally under it.
- [ ] 7.6 Confirm by inspection that the unchanged parts stay unchanged: six sections, the shorter fatal
      rendering, the attention section's three-way `attribution` distinction, the ready-set suppression
      rule, the starvation classification, the conditional stale-`in-progress` wording, no branch guard,
      no `ptp-run-at-model`, no argument, no reconciliation affordance.

## 8. Writers still refuse — verify, do not install

- [ ] 8.1 Read `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`, and
      `commands/backlog-continue.md` and confirm `0041_03`'s up-front refusal preamble is present in each
      and says both halves: it refuses under a GitHub Projects system naming the unimplemented GitHub
      path(s), and it never falls back to `openspec/backlog.json`. **Expect the landed wording to name the
      GitHub *read/write* paths**, not the write path alone — that is `0041_03`'s text and it is now stale
      because this slice ships the read path. That staleness is the **non-blocking** note task 1.1a records
      against `0041_03`, **not** a missing half and **not** grounds to stop. **Modify none of these four
      files** — correcting the wording here would install a second, divergently-worded refusal, which is the
      failure to avoid, and the wording is `0041_03`'s to narrow.
- [ ] 8.2 If a refusal is **absent**, or states only one half (no fallback prohibition, or no
      unimplemented-path statement at all), do **not** patch it here: record it as a
      blocking dependency defect in `0041_03` and stop, since the refusal is that slice's surface. A refusal
      that states both halves but names the **read** path as unimplemented alongside the write path is the
      stale-wording case above — non-blocking, note it and continue. Then
      confirm this slice's structural backstop is in place — the new store skill supplies `read-document`
      and **no `write-document`**, so a `commit` has nowhere to go (task 1.4).

## 9. Docs

- [ ] 9.1 Update `README.md`'s `/ptp:backlog` entry (currently naming `openspec/backlog.json` and "never
      creates the backlog file") with one sentence: on a Projects-backed backlog it renders the board and
      creates nothing there either, and every backlog writer refuses until the write path ships.
- [ ] 9.2 Add one row for `ptp-backlog-store-github-projects` to `README.md`'s skills table, matching the
      row shape `0041_02` used for `ptp-backlog-store-local-files`. Per `0041_02`'s task 7.4, that table,
      the registry table, and the backend skill itself are the **only** places a backend name may appear.

## 10. Spec delta

Write `specs/backlog-github-projects/spec.md` as an **ADDED Requirements** delta. It is split into five
requirement-group tasks so each lands a checkable slice of the capability rather than the whole file at
once; every requirement in every group gets SHALL/MUST prose plus at least one `#### Scenario:` block, and
each group is verifiable on its own by re-running task 11.1.

- [ ] 10.1a **Registration group** — the registration-and-store-seam requirement: two registry rows carrying
      value→skill and **no capability cell**, the **`dependencyTracking: false` declaration in the backend's own
      skill** (and no `atomic` value declared, which means `atomic: true` vacuously),
      `read-document` only (with `commit`'s refusal per task 1.4), no command-level backend branch, and the
      "a GitHub Projects system means either GitHub value" definition. Mirrors tasks 1.2–1.4a.
- [ ] 10.1b **Mapping group** — membership (an item is an entry iff it carries a `Backlog ID`); the
      thirteen-slot mapping with its **ten carriers and three unmapped fields**; the required-vs-optional
      carrier split with its no-coercion rule, and the separate statement that the three unmapped fields are
      **not materialized** by declaration rather than defaulted by that split; the
      `status` option table and its failure shapes; and the malformed-sentinel-boundary requirement.
      Mirrors tasks 2.1–2.4.
- [ ] 10.1b2 **Dependency-tracking group** — one requirement carrying task 2.6: this backend declares
      `dependencyTracking: false` in its own skill, so `dependsOn`, `dependencyEvidence`, and
      `dependencyRejected` are never read from or written to a board and are **not materialized** in the
      produced document; a block key of one of those names is an
      unrecognized key, retained and reported and never read; the ready set is the `pending` entries in
      ascending `BK-NNNN` order, its order and suppression rule inherited unchanged and its filtering condition
      carrying no dependency clause; and the four dependency-derived codes are vacuous. At least one scenario
      SHALL assert the ready set over a board whose entries carry no edges, and at least one SHALL assert that a
      hand-written `dependsOn` block key is preserved-and-ignored rather than read.
- [ ] 10.1c **Envelope group** — the version gate with its v1-default divergence, timestamp reconciliation
      (including that a post-`commit` in-memory bump is not the persisted value), and id allocation with the
      complete-fetch precondition.
      Mirrors tasks 3.1–3.3.
- [ ] 10.1d **Problem-code group** — the nine codes in their **three** groups (two backend-invariant, four
      vacuous, three board-shaped) including the three
      Projects-only defects and the preflight boundary; the unreadable-board-is-never-empty rule; the
      emission order and narrowed purity; the backend-discovered-problem and `unavailable` channels; and
      the degraded-scope requirement, whose withholding covers the **ready set** and not the vacuous graph
      codes. Mirrors tasks 4.1–4.7 and 7.3.
- [ ] 10.1e **Read-and-wiring group** — unknown-field preservation in both scopes with the canonical
      serialization; the read's two return values with the unchanged ready set and validator; the
      `/ptp:backlog` rendering with its creates-nothing rule and its *not tracked* dependency cells; and every
      writer's refusal with no fallback.
      Mirrors tasks 2.5, 5.1–5.5, 7.1–7.6, and 8.1–8.2.
- [ ] 10.2 Write `specs/backlog/spec.md` as a `## MODIFIED Requirements` delta carrying **exactly one**
      requirement — `backlog`'s *"`/ptp:backlog` renders a read-only view of the backlog"* — reproduced in
      full with only the header's **store identity** generalized (in the normal rendering, in the "no
      backlog yet" clause, and in the fatal-rendering "always shown" clause) plus the one new paragraph
      stating that store identity is the only backend-dependent part of the header, the read-only
      posture extended to a non-file store, the one explanatory phrase that follows from the
      substitution — "an unparseable **file** has neither" → "an unparseable **store** has neither" — and, in
      that same new paragraph, the one sentence stating the clause does **not** close the header (another
      capability may specify an additional header line, governed by that capability). That sentence is
      **required**, not optional: without it "store identity is the only backend-dependent part of the header"
      contradicts `0041_03`'s GitHub-only **preflight verdict line**, which already sits in this header, and two
      conjunctive SHALLs would conflict at archive time. Scenarios: **add one** for a non-file store's header, and
      **re-scope exactly one existing scenario** — *The view runs against a repository with no backlog
      file* gains "under the `local-files` backend" in its `WHEN`, because the clause it exercises
      (`openspec/backlog.json` being absent) is only meaningful on that backend once the header is
      backend-dependent. Every other clause and every other existing scenario stays byte-identical; the
      exhaustive edit list is `design.md` §0. Per `design.md` §0 this is the one place an ADDED requirement
      could not do the job, because the existing clause is unconditional.
- [ ] 10.3 Confirm the delta modifies **no other** existing requirement in any capability, and re-check
      that no sibling delta also modifies the view requirement (`0041_02` modifies seven others and adds four;
      `0041_05`'s `backlog` delta is ADDED-only). Re-read both counts from the siblings' current deltas rather
      than trusting the numbers here, which are a snapshot. If a sibling has since claimed it, coordinate rather than
      double-modifying.

## 11. Verification

- [ ] 11.1 `npx -y openspec validate 0041_04_github-projects-read-path --strict` passes.
- [ ] 11.2 Grep the new skill sections for a tenth problem code: every token used as a **validation problem
      code** must be one of the nine (`unparseable-file`, `unsupported-version`, `malformed-file`,
      `duplicate-id`, `malformed-entry`, `unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`).
      `unreachable-store` is the one permitted non-code token and must appear **only** as a `read-document`
      **outcome** — never in a problem row, never classed as one of the nine, and never described as fatal
      rather than fatal-*equivalent*. Confirm the converse too: no fatal code is used for a failure to reach
      the board (`unparseable-file` must appear only for a board that was obtained). Confirm also that
      `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` appear **only** in the vacuous-on-this-backend
      statements — never with a board-shaped condition, never in a problem row this backend can emit, and never
      described as withheld under degraded scope.
- [ ] 11.2a Grep every new and edited file for `dependsOn`, `dependencyEvidence`, and `dependencyRejected`.
      Each hit must be one of: an unmapped row in the thirteen-slot table; the unrecognized-block-key rule; a
      statement that the field is not tracked / not carried / not materialized by declaration; a vacuity statement about a
      code; a named seam for `0041_05`; or a contrast phrased against a **capability** rather than a named
      sibling backend ("a backend declaring `dependencyTracking: true`"). **No** hit may present
      one of them as a board carrier, a read input, a write target, an input to a computation this backend
      performs, or a field a defect can be raised on, and **no** hit may show one of them defaulted to `[]`,
      `{}`, or `[]` in a produced entry. Confirm the same for `dependencyTracking`: it appears in the store
      skill's declaration and in prose citing that declaration, with the value `false` in every occurrence, and
      **not** as a cell on a registry row.
- [ ] 11.2b **The new store skill names no other backend.**
      `grep -n "local-files\|ptp-backlog-store-local-files" skills/ptp-backlog-store-github-projects/SKILL.md`.
      **Verify: zero hits.** `0041_02`'s confinement rule forbids one skill naming another backend, and a
      `backlog.system` value names the backend the registry maps it to, so a contrast belongs against the
      **capability** ("a backend declaring `dependencyTracking: true`") and never against a sibling's name or
      value. A hit is a real failure, not a wording preference: it is the coupling the confinement rule exists
      to prevent. Confirm in the same pass that the skill **does** state the two `backlog.system` values it
      implements itself, which that rule explicitly permits.
- [ ] 11.3 Grep the new text for accidental restatement of `ptp-backlog`-owned rules — the ready-set
      satisfaction table, the transition table, the writer-eligibility rule, the fatal/structural
      definitions, the `allocate-id` formula and its no-persisted-counter posture, and canonical-write
      rule 7 — and replace any copy with a reference. Likewise grep for restatement of `0041_03`-owned
      transport rules (namespace derivation, the tool set, the five verdicts, the STOP message shape).
- [ ] 11.4 Confirm the thirteen-slot table names **every** field exactly once, that exactly **ten** rows name a
      carrier and exactly **three** name none, that the carrier recount (six carriers, three groups, four block
      keys) matches the table, and that each of the nine codes appears in exactly one of the three groups — the
      board-condition table, the two-code backend-invariant list, or the four-code
      vacuous-on-this-backend list — the three summing to nine.
- [ ] 11.5 Confirm no file under `workflows/`, `scripts/`, `agents/`, or the untouched-skills list
      (`ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
      `ptp-parallel-fanout`, `ptp-config`) was modified. Scope the check so it cannot fail on a correct
      implementation **and cannot miss an added file**. Do **not** use a bare `git rev-parse HEAD` baseline with
      `git diff --name-only <baseline>`: that is unsound here on two counts — the branch already carries
      uncommitted planning artifacts, so it would attribute pre-existing dirt to this slice, and `git diff`
      **does not list untracked files at all**, so it would silently miss
      `skills/ptp-backlog-store-github-projects/SKILL.md`, the principal file task 1.2 creates. Instead use the
      **scope baseline task 1.0 recorded** before task 1.2's first write — a
      `git status --porcelain --untracked-files=all` snapshot, which task 11.5 cannot take retroactively — take
      the same snapshot now, and compare the two
      path sets so that only paths whose status **changed** are considered, **excluding** this change's own
      planning artifacts under
      `openspec/changes/0041_04_github-projects-read-path/**` (which are authored by the planning step, not by
      this implementation). Every remaining path must be one of the files named
      in `proposal.md > Impact` — specifically **not** `skills/ptp-github-projects-mcp/SKILL.md` and
      **not** any of the four writer command files, both of which this slice only reads.
- [ ] 11.7 Confirm the value names: a grep of every artifact and every new/edited file finds no bare
      `github-projects` or `file` used as a `backlog.system` value — only `local-files`,
      `global-github-projects`, and `custom-github-projects`.
- [ ] 11.6 Manual trace against a hand-constructed board description (no live board required), mapping to
      `proposal.md > Success criteria`: (a) a card with `Backlog ID: BK-0001`, `Status: Todo`, a body with
      no sentinel → one `pending` entry, empty optional fields, no problem; (b) a **second, distinct** card —
      `Backlog ID: BK-0002`, `Status: Todo` — added alongside (a)'s card, so the fixture carries two pending
      entries. Assert the **redefined ready set**: it is `[BK-0001, BK-0002]`, in ascending id order, with
      **no** graph-based filtering, and the "next" entry is `BK-0001`; then with `BK-0001` flipped to `Done` it
      is `[BK-0002]`. That pair exercises the filter, the order, and the head in one fixture; (b2) a card
      whose sentinel block carries a hand-written `dependsOn: ["BK-0001"]` → the key is **retained and
      reported as ignored**, the entry's `dependsOn` field is **not materialized** — neither set from that key
      nor defaulted to `[]` — **no** problem is raised, and the ready
      set is **unaffected** — i.e. that entry is ready if `pending` regardless of the key. This is the trace
      that proves `dependencyTracking: false` is implemented as a declaration and not merely documented;
      (c) a hand-dragged card with no
      `Backlog ID` → unmanaged item, reported, **no** problem;
      (d) two cards sharing `BK-0001` → `duplicate-id`, ready set withheld; (e) a card whose `Status` is
      unset → `malformed-entry`, never coerced to `pending`; (e2) a card whose `Status` is set to an
      **out-of-table** option (`Needs review`) → `malformed-entry` on `status`, **never coerced** to a nearby
      table value, and the ready set withheld (the problem being structural) — the second half of success
      criterion 5, which trace (e) alone does not cover; (f) the board's `Status` field absent →
      `malformed-file`, shorter fatal output; (g) a simulated **post-preflight** tool failure (expired
      token) → the **`unreachable-store` outcome** through the shorter fatal output and **not** "no entries
      yet"; (g2) a simulated **failed preflight** (no
      required read tool, so the verdict is `unavailable`) → `0041_03`'s STOP, **no** problem code, and **not**
      "no entries yet" — note this exit is the STOP and, per task 7.5a, the **full STOP message** *plus* the
      header verdict line (additive, never a substitution), since registration makes the reader a store-reading
      operation; it is **not** the
      shorter fatal rendering; (g2b) a simulated **`read-only`** verdict → the read **proceeds** normally, no
      STOP, writers still refusing; (g3) a simulated **incomplete paged fetch** (a
      page errors, or the cursor is not exhausted while more items remain) → the **`unreachable-store`
      outcome** (fatal-equivalent), the
      shorter fatal output, the next id **not** computed and no id allocated, and **not** "no entries yet" —
      the third of success criterion 4's three exits, distinct from (g) and (g2); (h)
      `/ptp:backlog-add` against the same board → `0041_03`'s refusal naming the write path among the
      unshipped GitHub paths (its landed wording also names the read path — the stale-wording note of task
      1.1a, **not** a failed trace), with no write to `openspec/backlog.json`.
- [ ] 11.8 **Success-criteria closure — every criterion gets a named check.** Walk
      `proposal.md > Success criteria` 1–11 and record, criterion by criterion, the check that discharges it,
      so none is left resting on "the manual trace covers it":
      **1** thirteen-slot table complete, ten carriers and three unmapped, only two required carriers →
      task 11.4 plus task 11.2a's grep;
      **1a** `dependencyTracking: false` declared in the store skill with no capability cell on either registry
      row, and the
      ready-set filtering condition stated as `pending` with no dependency clause → task 11.2a's
      `dependencyTracking` grep, a read-through of task 2.6's section, and traces (b) and (b2);
      **2** no tenth code, and the four vacuous codes carrying no board condition → task 11.2;
      **3** missing required vs optional carrier → trace (f) plus the §1.3 required-column read-through;
      **4** its three distinct exits → trace (g) post-preflight transport failure and trace (g3) incomplete
      paged fetch, each yielding the **`unreachable-store` outcome and the shorter fatal output** (and
      **not** a fatal problem code), plus trace (g2) failed
      preflight, which exits through `0041_03`'s **STOP** with **no code of ours**, renders the **full STOP
      message** per task 7.5a, and therefore **not**
      through the fatal rendering — the three **exits** must not be collapsed, though note (g) and (g3)
      deliberately share **one rendering shape**, so the claim to check is "three exits, two shapes", not
      "three renderings"; and none may render "no entries yet";
      trace (g2b) additionally confirms a `read-only` verdict is not a fourth exit but a normal read;
      **5** unset `Status` → trace (e); **out-of-table** `Status` → trace (e2) (trace (e) does **not** cover
      it — that omission was a real gap in this closure list); the unmanaged item → trace (c);
      **6** allocation **cites** rather than restates `allocate-id` → task 11.3's restatement grep, plus a
      read-through confirming the four board-shaped contributions and the complete-fetch precondition are
      all present;
      **7** unknown block keys retained at both scopes with the canonical serialization stated, and
      unrecognized **board** fields never read/written/removed → inspect the task 2.5 text for both scopes,
      the key-order/indent/LF rule, and the write-only-when-non-empty rule, and confirm it claims **data**
      preservation, not byte-identical form — and that key-order normalization is stated as applying at the two
      **recognized** scopes only, the internal order of an **unrecognized** value's nested objects being emitted
      as read;
      **8** the ready set's **shape** unchanged and uninfluenced by any board notion → task 11.3's
      restatement grep plus a grep of the new text for `Iteration`, `Priority`, column, and position showing
      no ordering rule reads them; and its **filtering condition** stated as `pending` with no dependency
      clause → criterion 1a's checks. Both halves are checked, since "unchanged" alone would be false here and
      "no dependency clause" alone would license a second ordering rule;
      **9** all four writers still refuse, no second refusal, no `write-document` → tasks 8.1–8.2 and trace
      (h), plus a read-through confirming the refusal **obligation** is carried by this slice's own
      requirement (task 10.1e) rather than by `0041_03`'s lapsed read-and-write guard, and that the stale
      wording is recorded as the non-blocking note task 1.1a files;
      **10** two registry rows and no `if system == …` test → task 7.1's grep plus task 1.3;
      **11** strict validation → task 11.1.
      Any criterion with no check listed is a gap to close **here**, not at apply time.
