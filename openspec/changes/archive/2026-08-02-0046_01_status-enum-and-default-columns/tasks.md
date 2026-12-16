# Tasks — `0046_01_status-enum-and-default-columns`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
test cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- The authoritative decisions are `design.md` §§0–8. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **The rename rule (`design.md` §1):** wherever `pending` denoted the **runnable** state, write `ready`.
  Never write `backlog` where `pending` stood, except in the schema table's *Written by* cell for
  `/ptp:backlog-add` (Task 1) — that one cell is a forward reference to `0046_02`, not a wiring.
- **Never restate a contract in a consumer.** The enum, the default table, the merge, the collision rule,
  the ready set, the transition table, its guards, and the repair rule live in
  `skills/ptp-backlog/SKILL.md` **only**; `backlog.statusOptions`'s key resolution lives in
  `skills/ptp-github-projects-mcp/SKILL.md` **only**; the editor flow lives in
  `skills/ptp-config/SKILL.md` with `commands/config.md` citing it.
- **Do not touch these files — later slices own them:** `skills/ptp-backlog-write/SKILL.md`,
  `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`, `commands/backlog.md`,
  `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`,
  `commands/backlog-continue.md`, and `README.md`. They still say `pending`, `Todo`, and *five* after
  this slice; that is deliberate and enumerated in `proposal.md > Deliberate residue for later slices`.
  `commands/config.md` **is** in scope (Task 9) — it is the configuration surface, not a backlog consumer.
- **Do not hand-edit `openspec/specs/**`.** Main specs are synced from the delta by `/ptp:archive`.
- **Do not renumber transition-table rows 1–8** (`design.md` §4).
- **Do not commit.** No task ends in `git commit`.
- **The canonical status order, verbatim, wherever an artifact enumerates the values:**
  `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled`.

---

## 1. `skills/ptp-backlog/SKILL.md` — the enum

- [x] In **§Entry object**, replace the `status` sentence *"**`status`** is exactly one of `pending`,
      `in-progress`, `done`, `blocked`, `cancelled`."* with the seven-value form from `design.md` §1:
      exactly one of `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled`, in
      that canonical order; the first five are the **pipeline** values and the last two are **auxiliary**
      values that are not pipeline stages.
- [x] Immediately after it, add the two-sentence meaning paragraph: **`backlog`** means *accepted but not
      yet ready to run*; **`ready`** means *ready to run*; the two are the split of the single value
      `pending`, with `ready` inheriting every behavior `pending` carried and `backlog` expressing a state
      the previous version could not. State that `pending` is **no longer a value of the enum**.
- [x] Add the `in-review` sentence: it is part of the enum and has **no performer in this version**,
      defined now so `0046_03` adds behavior without re-opening the schema, the default table, and the
      configuration surface a second time.
- [x] In the ten-field entry table, row 4's **Written by** cell currently reads *"add sets `pending`;
      transitions in `0036_03` / `0036_04`"*. Replace it with: *"add sets `backlog` (wired in `0046_02`);
      transitions below"*. Do not edit any other cell of that table.

**Verify:** `rg -n "in-review" skills/ptp-backlog/SKILL.md` shows the enum sentence and the no-performer
sentence. `rg -n "exactly one of" skills/ptp-backlog/SKILL.md` shows seven values and no `pending`.

## 2. `skills/ptp-backlog/SKILL.md` — the default option table and the recommended layout

- [x] In **§The `status` option table — configurable, with a built-in default**, replace the five-row
      table body with the **seven** rows of `design.md` §2, in canonical order, each row's cell listing
      the lowercase-kebab spelling first and the Title-Case board name second. Leave the table's heading
      row and the *Default accepted option names* column label as they are.
- [x] Add, directly beneath the table, the **recommended board layout** paragraph: the first five rows'
      Title-Case names in the order declared — `Backlog` | `Ready` | `In Progress` | `In Review` | `Done`
      — are the recommended left-to-right layout; that order is **documentation, not a rule**, since
      nothing reads a board option's position, index, or color, and the existing prohibition on inferring
      from order, position, or color is untouched.
- [x] In the same paragraph or the one following, state that `blocked` and `cancelled` are **deliberately
      not columns**, and that a board carrying no `Blocked` or `Cancelled` option is **not a defect on
      that ground** — it simply has no writable option, already governed by the write path's zero-match
      refusal and named by the existing advisory. Add **no** new rule, code, or verdict.
- [x] Add the `Todo` paragraph from `design.md` §2: `Todo` appears on **no** row; it is not retained as an
      alias on the `backlog` row (retaining it would make it impossible to stop `Todo` meaning `backlog`
      — the same ground as replace-not-extend); a board still running a `Todo` column **whose resolved
      table no `backlog.statusOptions` override re-admits `Todo` into** reads
      `malformed-entry` on `status` for every card in it and the ready set is withheld; and the two
      recovery paths are `backlog.statusOptions` (no column rename) and the unset/out-of-enum repair.
- [x] Change *"it never adds a sixth status — the five entry `status` values are the schema's"* to *"it
      never adds an eighth status — the seven entry `status` values are the schema's"*.
- [x] In **§Replace, not extend**, re-cut both worked examples off `Todo`: reason 1 becomes a board that
      uses **`Backlog`** for something else — a triage column for non-epic work — having every card in it
      read as a `backlog` epic; reason 2 becomes a user whose ready column is literally named `Done`
      configuring `ready: "Done"`.
- [x] In **§The collision rule**, change the realistic-case parenthetical `(pending: "Done" against the
      untouched done row)` to `(ready: "Done" against the untouched done row)`, and change the
      within-row duplicate example `["Todo","todo"]` to `["Backlog","backlog"]`.
- [x] In the **four-situation** table, change row 4's condition *"lacks an option for one of the five
      values"* to *"…one of the seven values"*. Leave all four rows, all four outcomes, and the *never
      coerced* wording otherwise untouched.

**Verify:** `rg -n "In Review|Backlog" skills/ptp-backlog/SKILL.md` shows the seven-row table and the
layout paragraph. `rg -n "Todo" skills/ptp-backlog/SKILL.md` shows **only** the breaking-change paragraph
— never a table cell. `rg -n "sixth status|five values|five entry" skills/ptp-backlog/SKILL.md` returns
nothing.

## 3. `skills/ptp-backlog/SKILL.md` — the ready set

- [x] In **§Ready set**, replace the opening with: *An entry is **ready** when its `status` is **`ready`**.
      The ready set is the `ready` entries in the **canonical order** below. **No topological pass is
      performed.*** Leave the two "wrong readings" bullets and the whole **§Order** subsection unchanged
      **but for the `pending` → `ready` rename where they name the predicate** — the order does not
      change, only membership. Concretely, §Order's membership sentence *"a backlog that carried edges
      now admits every `pending` entry at once"* becomes `ready`; every other word of §Order, including
      the canonical-order sentence, the determinism paragraph, and the release-note remark, is
      byte-identical.
- [x] Add the `backlog` exclusion from `design.md` §3: an entry whose status is `backlog` is **not**
      ready, whatever its age, its position in the canonical order, or the emptiness of the ready set;
      the predicate stays a **single equality** on `status` and gains **no** second disjunct, **no**
      fallback to `backlog` when no `ready` entry exists, and **no** reader-performed promotion.
- [x] Add the empty-ready-set paragraph from `design.md` §3: an empty ready set no longer implies an empty
      backlog of un-run work; a board may hold `backlog` entries and an empty ready set; that is a
      **deliberate triage state**, not a starvation condition, and raises no problem code. State
      explicitly that how `/ptp:backlog` *renders* that state is **not** settled here and lands in
      `0046_02`.
- [x] Leave the **Ownership note**, the determinism paragraph, and the degraded-scope withholding
      paragraph unchanged but for the `pending` → `ready` rename where they name the predicate.

**Verify:** `rg -n "ready when its" skills/ptp-backlog/SKILL.md` shows the new predicate.
`rg -n "pending" skills/ptp-backlog/SKILL.md` returns nothing in the §Ready set region.

## 4. `skills/ptp-backlog/SKILL.md` — the transition table

- [x] Replace the eight-row table with the **ten**-row table of `design.md` §4 verbatim in substance.
      Rows 1–8 keep their numbers and change only `pending` → `ready`; rows 9 and 10 are appended.
- [x] Update the section's opening paragraph: `/ptp:backlog-edit` now performs **six** user rows (4, 5, 6,
      7, 9, 10), `/ptp:backlog-run` the three runner rows, `/ptp:backlog-continue` the single resume row
      8. Add the **no-renumbering** sentence: the two new rows are appended so every existing citation of
      a row by number stays correct, and the table is not renumbered into pipeline order.
- [x] Add the unconditionality sentences for rows 9 and 10 from `design.md` §4 — **no writer** produces a
      `backlog` or `ready` entry holding a non-null `runBaseline` (the runner writes it only with
      `in-progress`; every settling edit clears it before the settling commit), so there is nothing to
      reconcile and no prior attempt to acknowledge. Do **not** write that such an entry is impossible: a
      hand edit can produce it, this slice adds no guard for it, rows 9 and 10 pass the baseline through
      untouched, and the gate's trigger set stays exactly the two the *hand-edited entry* section already
      enumerates. Add **no** new trigger, gate, or problem code.
- [x] Add the **`in-review` note** immediately below the table, quoted verbatim from `design.md` §5.
- [x] In **§Refusals**, restate the runner-only row list over the renamed rows (row 1 `ready` →
      `in-progress`, row 2, row 3), and rewrite the absent-from-table list as: **`backlog` →
      `in-progress` first** (the runner takes only `ready` entries — name this as the split's purpose),
      then `backlog` → `done`, `ready` → `done`, `done` → `ready`, `done` → `backlog`, `done` →
      `in-progress`, `cancelled` → `done`, `cancelled` → `blocked`, `cancelled` → `backlog`, and
      `blocked` → `backlog`. Add a bullet refusing **every** transition into or out of `in-review` other
      than a cancellation, citing the note.
- [x] Leave the `blocked` → `done` row-8 refusal bullet, the no-op refusal bullet, the *edits may target
      an entry in any status* sentence, and the `done` → `cancelled` paragraph unchanged but for the
      rename.

**Verify:** `rg -n "^\| 9 \||^\| 10 \|" skills/ptp-backlog/SKILL.md` shows the two appended rows.
`rg -n "row 8" skills/ptp-backlog/SKILL.md` still names `blocked` → `done`.
`rg -n "backlog. → .in-progress|no performer" skills/ptp-backlog/SKILL.md` shows the headline refusal and
the note.

## 5. `skills/ptp-backlog/SKILL.md` — the repair rule

- [x] In **§Repairing a `status` that is unset or out of enum**, change *"defined over the **five** enum
      values"* to *"over the **seven** enum values"*.
- [x] Replace the permitted-destinations bullet with: the repair may set **`backlog`**, **`ready`**,
      **`in-review`**, **`blocked`**, or **`cancelled`** only; **`in-progress`** is row 1's runner-owned
      outcome and **`done`** is never written by this command at any time; requesting either is refused
      naming this rule.
- [x] Add the `in-review` justification from `design.md` §5: the rule denies only what the table denies,
      the table contradicts nothing about `in-review`, and excluding it would leave a board already
      carrying an `In Review` column with un-repairable cards. State the disclosed cost — a repair landing
      there has only `any` → `cancelled` out until `0046_03` — and require the report to say so.
- [x] Apply the rename inside the disposition-outcome-is-binding paragraph: *where the repair's
      destination is `ready` or `blocked`*, and `disown` → `ready`, `rerun anyway` → `ready`, `claim` →
      `blocked`. Leave the `cancelled` exception, the `runBaseline` routing, the same-write clear, and the
      named-in-the-report rule otherwise byte-identical.
- [x] Fix the one count the widening invalidates: the ungated-first-row sentence *"any of the **three**
      permitted destinations may be repaired to"* becomes *"any permitted destination may be repaired
      to"* — matching the delta, which states no count there. Recount nothing else in the section.

**Verify:** `rg -n "may set" skills/ptp-backlog/SKILL.md` lists exactly the five permitted destinations.
`rg -n "seven enum values" skills/ptp-backlog/SKILL.md` returns a hit.
`rg -n "three permitted destinations" skills/ptp-backlog/SKILL.md` returns nothing.

## 6. `skills/ptp-backlog/SKILL.md` — guards, dispositions, and the combining table

- [x] **§Guard 1** — retitle to `blocked` → `ready` and rename every `pending` in its body that names the
      **status value**. No other change. **Do not touch the phrase `applied (review pending)`** in the
      section's opening sentence: that `pending` is ordinary English describing unreviewed code, not the
      entry `status` enum, and renaming it to `applied (review ready)` would invert its meaning. This is
      the one occurrence of the word in these three files that the rename rule does **not** reach.
- [x] **§Guard 2** — replace *"From **`pending`** — no attempt, nothing applied: **unconditional**"* with
      a clause naming **`backlog`** and **`ready`** (both unconditional, for the same reason: no attempt,
      nothing applied). Rename `pending` throughout the rest of the section.
- [x] **Disposition outcome table** — `disown` → **`ready`**, `rerun anyway` → **`ready`**; `claim` stays
      `blocked`. Add the one-sentence rule from `design.md` §6: **no disposition lands an entry in
      `backlog`**, because a disposition returning an entry to the run queue restores the state the runner
      took it from and the runner takes only `ready` entries.
- [x] **§The availability table** — rename only, in exactly two places: the `attributionWarnings`-only
      row's `dismiss` outcome *status → `pending`* becomes *status → `ready`*, and the `disown`-withheld
      paragraph's *"returns the entry to `pending`"* becomes `ready`. Leave all four rows, all four
      gates, every offered disposition, and the warnings-only-row-is-not-a-dead-case paragraph otherwise
      byte-identical.
- [x] **Combining table** — every `pending` result becomes `ready`.
- [x] Rename `pending` → `ready` in the remaining recovery prose: the stale-entry section, the gate's
      trigger enumeration, the *Every settling edit clears `runBaseline`* section, and the
      never-yields-`done` section. Change **no** other word in those sections.
- [x] **Frontmatter `description`** — three edits and no others: *"the ready-set definition — the pending
      entries in the board's creation-stamp order"* → *"the `ready` entries…"*; *"the status transition
      table — **eight** rows"* → *"**ten** rows"*; *"the gated blocked-to-pending reset"* →
      *"blocked-to-ready reset"*.

**Verify:** `rg -n "pending" skills/ptp-backlog/SKILL.md` returns **nothing that names the `status` enum
value**. The permitted remaining hits are exactly: guard 1's `applied (review pending)` (ordinary
English, above); the Task-2 `Todo`/breaking-change paragraph if it uses the word historically; and the
`0036_03`/`0042` provenance sentences if they quote a former rule name. Inspect each remaining hit and
rename any that states current behavior.

## 7. `skills/ptp-github-projects-mcp/SKILL.md` — the recognized key set

- [x] In the **§Resolving `backlog.statusOptions`** pseudocode, replace the loop list
      `[ "pending", "in-progress", "done", "blocked", "cancelled" ]` with
      `[ "backlog", "ready", "in-progress", "in-review", "done", "blocked", "cancelled" ]` and update the
      trailing comment *"keys of `m` outside the five are IGNORED"* to **seven**.
- [x] In consequence **(a)**, change *"Each of the five status keys"* to *"each of the seven status
      keys"*, and re-cut its example off `pending`: *an invalid `ready` in a layer does not discard that
      same layer's valid `done`, and does not reset an earlier layer's valid `ready`*.
- [x] In the **archived-items** rationale (the paragraph explaining why `archiveReachable` exists),
      rename **both** occurrences: *"The backlog's **ready set** is the `pending` entries"* becomes
      *"the `ready` entries"*, and *"an archived `pending` entry that belongs at that head"* becomes
      *"an archived `ready` entry"*. No `pending` may remain in that paragraph.
- [x] Confirm — do not add — that this skill still holds **no** default table and states no status option
      name. If any status option name is present, it is a pre-existing ownership violation; report it
      rather than fixing it here.

**Verify:** `rg -n "pending" skills/ptp-github-projects-mcp/SKILL.md` returns nothing.
`rg -n "in-review" skills/ptp-github-projects-mcp/SKILL.md` shows the pseudocode list.
`rg -n "Backlog\"|Ready\"|In Progress" skills/ptp-github-projects-mcp/SKILL.md` returns nothing (no
default table leaked in).

## 8. `skills/ptp-config/SKILL.md` — the registry entry and the editor flow

- [x] Replace the registry entry's `members` array with the seven members in canonical order, each with
      its `design.md` §2 default row:
      `backlog` → `["backlog", "Backlog"]`; `ready` → `["ready", "Ready"]`; `in-progress` →
      `["in-progress", "In Progress"]`; `in-review` → `["in-review", "In Review"]`; `done` →
      `["done", "Done"]`; `blocked` → `["blocked", "Blocked"]`; `cancelled` →
      `["cancelled", "Cancelled", "Canceled"]`. Change **nothing else** in the entry — `key`, `label`,
      `jsonPath`, `kind`, `memberKind`, and `default` all stay.
- [x] Leave the **sixteen entries** count and the step-2 parameter menu untouched: the parameter count
      does not change, only this one entry's member set.
- [x] In **§Step 2b**, change *"the five entry status values in the schema's canonical order"* to
      **seven**, and replace the numbered list with the seven members and their new default rows.
- [x] In **§Step 3**'s current-value example, replace `Current value: unset (default: done, Done)` only if
      it names a removed status; otherwise leave it. Replace any `Todo` in an example with a name from the
      new table.
- [x] In **§Step 4 → kind = `map`**, re-cut the worked examples off `pending`/`Todo`: the
      present-but-invalid sibling example becomes a hand-edited `"ready": []` falling back to its default
      row `ready`, `Ready`, with an editor that treated the present `[]` as the row happily writing
      `in-review: Ready`, which the consumer would then refuse on.
- [x] In the **error-handling table**, replace `"statusOptions":"Todo"` with `"statusOptions":"Ready"` and
      any other `Todo`/`pending` token in that section.

**Verify:** `rg -n "in-review" skills/ptp-config/SKILL.md` shows the registry member and the step-2b list.
`rg -n "pending|Todo" skills/ptp-config/SKILL.md` returns nothing.
`rg -n "sixteen" skills/ptp-config/SKILL.md` still returns its hit.

## 9. `commands/config.md` — the one member count

- [x] Change *"one of the five entry status values, and only that one row is written per invocation"* to
      **seven**. Change nothing else in this file; the parameter count stays **sixteen**.

**Verify:** `rg -n "five entry status" commands/config.md` returns nothing;
`rg -n "sixteen" commands/config.md` still returns its hit.

## 10. Verification

- [x] `npx -y openspec validate 0046_01_status-enum-and-default-columns --strict` passes.
- [x] `rg -n "pending" skills/ptp-backlog/SKILL.md skills/ptp-github-projects-mcp/SKILL.md skills/ptp-config/SKILL.md`
      returns nothing that states current behavior.
- [x] `rg -n "Todo" skills/ptp-backlog/SKILL.md skills/ptp-config/SKILL.md commands/config.md` returns
      only the deliberate breaking-change paragraph in `ptp-backlog`.
- [x] `skills/ptp-backlog/SKILL.md` states a seven-value enum, a seven-row default table, the five-column
      recommended layout, a `ready`-only ready set, a ten-row transition table whose rows 1–8 keep their
      numbers, the `in-review` no-performer note, and a repair rule naming exactly five permitted
      destinations.
- [x] `git diff --name-only` lists **only** `skills/ptp-backlog/SKILL.md`,
      `skills/ptp-github-projects-mcp/SKILL.md`, `skills/ptp-config/SKILL.md`, `commands/config.md`, and
      the files under `openspec/changes/0046_01_status-enum-and-default-columns/`. Any other path is a
      scope breach — revert it and report.
- [x] Each bullet of `proposal.md > Success criteria` is checked off against the edited files.
