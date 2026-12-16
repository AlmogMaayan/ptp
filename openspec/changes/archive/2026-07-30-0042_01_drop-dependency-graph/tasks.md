# Tasks — 0042_01_drop-dependency-graph

Sequential. Each task is independently verifiable.

This slice is **subtractive**: it deletes the epic-dependency feature from a prose-artifact repo. The
deliverables are markdown skill / command / spec / README text, so each task's test cycle is a
**Verify** assertion over the written text — usually a `grep` — plus, at the end,
`npx -y openspec validate 0042_01_drop-dependency-graph --strict`.

It **references but never modifies** `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`,
`ptp-codex-mode`, `ptp-parallel-fanout`, and `ptp-config`. It touches **nothing** GitHub-related.

## Global constraints

Copied from `design.md`; every task's requirements implicitly include these.

- The backlog store is and remains **`openspec/backlog.json`**, a local JSON file. This slice changes
  no path, no format, and no IO protocol.
- `version` stays **`1`**. No schema version bump, no migration, no migration tooling.
- **Deletion only.** No new command, capability, config key, per-invocation token, problem code, or
  replacement ordering field (no `priority`, no manual order token).
- **Legacy data is preserved, never stripped.** `dependsOn`, `dependencyEvidence`, and
  `dependencyRejected` in an existing file become unrecognized keys, and `ptp-backlog`'s existing
  unrecognized-key rule — which this slice does **not** modify — preserves them verbatim.
- **`blocked` survives untouched** as a status, along with rows 3, 4, 5, 6, and 8 of the transition
  table and every behavior of `/ptp:backlog-continue`. The one thing that moves for that command is a
  **label**: the resume row's guard is renumbered 4 → 3 (`design.md` §3.4), so its citations change
  number while nothing they describe does. **Row numbers never move** — only guard labels.
- **The recovery-and-reconciliation machinery survives untouched**: `changeEpics`,
  `attributionWarnings`, `runBaseline`, the change-prefix-set definition, reconciliation, the gate,
  the availability table, dispositions, combining rules, every-settling-edit-clears-`runBaseline`, and
  never-yields-`done`.
- The named concept is **"the writer-eligible structural defect"**, singular. The phrase "the five
  writer-eligible structural defects" must not survive anywhere.
- README **version-history rows for 0.2.13 / 0.2.14 / 0.2.15 are not edited** — they record what those
  versions shipped. The new row records the removal.
- The **ready-set definition stays owned by `ptp-backlog`**; `ptp-backlog-run` and `/ptp:backlog` cite
  it and never restate it.

## File structure

| File | Responsibility |
|---|---|
| `skills/ptp-backlog/SKILL.md` | **modify** — the owner contract: schema, canonical write, validator, split, writer eligibility, ready set, detection (deleted), guard 3 (deleted), guards 1–2 rationale, frontmatter |
| `commands/backlog-add.md` | **modify** — remove the detection step and everything downstream of it |
| `commands/backlog-edit.md` | **modify** — 8 steps → 7, 4 mutation classes → 3, delete edge edits, re-detection, guard 3 |
| `commands/backlog.md` | **modify** — remove two entries-table cells and the starvation classification |
| `commands/backlog-run.md` | **untouched** — carries no dependency prose |
| `commands/backlog-continue.md` | **modify (label only)** — its two "row 8, guard 4" citations become "guard 3" under the §3.4 renumber; no dependency prose |
| `skills/ptp-backlog-run/SKILL.md` | **modify** — 6 terminal states → 4, antichain note, posture ground, remaining-ready count, fan-out rationale |
| `skills/ptp-backlog-continue/SKILL.md` | **modify** — two incidental graph references |
| `README.md` | **modify** — three backlog catalog entries plus the `/ptp:backlog-continue` entry's guard label, Quick-reference lines, the three backlog **Skills-table rows** (counts + the detection clause + the guard label), and one new version-history row. The `/ptp:plan-multiple` entry's "in dependency order" is a **change-slice** order and is not touched |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | **modify** — patch version bump only |
| `openspec/specs/backlog/spec.md`, `openspec/specs/backlog-run/spec.md` | **not edited by hand** — the deltas under this change folder are synced by `/ptp:archive` |
| `openspec/specs/backlog-continue/spec.md` | **untouched** — no published requirement mentions the graph |

---

## 1. Preconditions

- [x] 1.1 Read `skills/ptp-backlog/SKILL.md` in full and confirm it still carries every section this
      slice edits or deletes: the *Schema (v1)* entry table with rows 5–7 (`dependsOn`,
      `dependencyEvidence`, `dependencyRejected`), the *Validation* section with **nine** problem
      codes, *Fatal vs. structural*, *Writer eligibility*, *Cycle detection*, *The
      `depends-and-rejected` invariant*, *Ready set*, the whole *Dependency detection* section
      (Phases 1–5, *Additive only*, *Evidence as provenance*, *The report obligation*), the
      eight-row *Status transitions* table, **Guard 3**, and *Recovery and reconciliation*.
      **Verify:** every one is present. If any is already absent, **STOP** — the contract has drifted
      from what this plan was written against and the plan must be re-derived rather than
      force-applied.

- [x] 1.2 Confirm `openspec/backlog.json` does **not** exist in this repository.
      **Verify:** `ls openspec/backlog.json` reports no such file. If it exists, **STOP** and report
      it — this slice writes no backlog file and must not be the first thing to touch one.

- [x] 1.3 Record the pre-edit baseline for the final verification, so the sweep in task 8 is measured
      against a known starting point.
      **Verify:** run and save the output of
      `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected\|unknown-id\|self-edge\|depends-and-rejected" skills/ commands/ README.md`
      — it is non-empty now, and at task 8.2 it must have shrunk to **exactly** the README
      version-history rows 0.2.13–0.2.15, which carry these tokens deliberately and are never edited.
      Note which of those three rows appear in this baseline, so task 8.2 compares against a known
      residue rather than against zero.
      **Scope note (applies to every sweep in this plan):** `openspec/specs/` is **deliberately not in
      the sweep path**. This slice edits no published spec by hand — `openspec/specs/backlog/spec.md`
      and `openspec/specs/backlog-run/spec.md` are rewritten only when `/ptp:archive` syncs this
      change's deltas — so they still carry every deleted token for the whole life of the apply, and a
      sweep including them could never pass. Their convergence is asserted post-archive by task 8.7 —
      and asserted **differently**: the synced specs legitimately keep the deleted names inside
      *negative* statements ("SHALL NOT be recognized", "SHALL NOT exist", "no `dependsOn` cell"), so
      8.7 checks that every hit is such a statement rather than counting hits to zero.

## 2. `skills/ptp-backlog/SKILL.md` — the schema and the serializer

- [x] 2.1 Delete rows 5, 6, and 7 from the *Entry object* table and renumber the remaining rows 1–10.
      Change "Thirteen recognized fields" to "**Ten** recognized fields". Delete the
      `dependencyEvidence` one-line-value paragraph that follows the table.
      **Verify:** the table has ten numbered rows in the order `id`, `title`, `description`, `status`,
      `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`, `updatedAt`, `notes`; the
      words "Thirteen" and "thirteen" do not appear in the file.

- [x] 2.2 In *Why every field is defined now*, remove `dependencyEvidence` and `dependencyRejected`
      from the list of fields defined ahead of their writers. Keep `changeEpics`,
      `attributionWarnings`, and `runBaseline`, which still carry the argument.
      **Verify:** the paragraph names exactly three fields and its reasoning still reads correctly.

- [x] 2.3 In *Tolerant read*, drop `{}` from the empty-value list (no recognized field is an object
      any more) and leave the three required fields (`id`, `title`, `status`) unchanged.
      **Verify:** the empty-value list reads `""`, `[]`, `null`.

- [x] 2.4 In *Canonical write*: in item 3, delete `dependsOn` and `dependencyRejected` from the
      ascending-sort list, keeping `attributionWarnings`, a non-null `runBaseline`, and `changeEpics`.
      Delete item 4 (the `dependencyEvidence` key-ordering rule) entirely and renumber items 5–7.
      **Verify:** the numbered list runs 1–6 and mentions no dependency field.

- [x] 2.5 In the (now) malformed-identifier item, reduce the identifier-bearing-collection list to the
      id arrays (`attributionWarnings`, `runBaseline`) and the `changeEpics` elements' `id`. Remove
      `dependsOn`, `dependencyRejected`, and "the `dependencyEvidence` **keys**" from both the opening
      enumeration and the malformed-container sentence. Keep the whole malformed-container rule, the
      code-point fallback, and the `changeEpics`-element-with-no-usable-identifier clause.
      **Verify:** the item still states a total ordering rule; no dependency field name appears in it.

- [x] 2.6 Leave *Unrecognized keys are preserved*, *Version gate*, *IO protocol*, *No locking, no
      blind writes*, and *Id allocation* **byte-unchanged**.
      **Verify:** `git diff` shows no hunk inside those five sections.

## 3. `skills/ptp-backlog/SKILL.md` — the validator, the split, and the ready set

- [x] 3.1 In the *Validation* preamble's ordering rule, reduce the table-order enumeration to
      `unparseable-file`, `unsupported-version`, `malformed-file`, `duplicate-id`, `malformed-entry`.
      In tie-break part 3, keep "the duplicated identifier" and "the `changeEpics` element's `id`" and
      delete "the dangling … identifier", "the `dependencyEvidence` key", and "or for `cycle` the full
      canonical cycle path". Keep the closing claim that the key is total.
      **Verify:** the ordering rule names five codes and no graph artifact.

- [x] 3.2 Delete the four rows `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` from the
      *Problem codes* table. In the `malformed-entry` row's condition, delete the clause "a
      `dependencyEvidence` value contains a line break". Change "These nine codes" to "These **five**
      codes", and add one sentence recording that the four graph codes are removed because their only
      inputs — `dependsOn`, `dependencyRejected`, and the **keys** of `dependencyEvidence` — are no
      longer recognized fields.
      **Verify:** the table has five rows; the file contains no `unknown-id`, `self-edge`, or
      `depends-and-rejected`.

- [x] 3.3 Rewrite *Fatal vs. structural*'s structural bullet to: *the document parses and its entries
      still render individually, but the **id space** or an **individual entry's own data** is not
      trustworthy, so the **ready set is withheld***. Replace the closing justification paragraph with
      the two reasons withholding is now more load-bearing, not less: `duplicate-id` leaves undefined
      which entry heads the ascending-id order that is now the whole ready-set order, and a
      `malformed-entry` on an out-of-enum `status` leaves unreadable the `status` that is now the
      whole readiness predicate. Keep the fatal bullet unchanged.
      **Verify:** the section names no dependency graph and still explains why structural is not fatal.

- [x] 3.4 In *Writer eligibility*, keep the blockquoted rule verbatim (any fatal problem, plus
      `malformed-entry` on an `id` and `duplicate-id`) and keep its id-space justification. Replace
      the permissive paragraph — currently "A writer does **not** refuse over `unknown-id`,
      `self-edge`, `cycle`, `depends-and-rejected`, or a `malformed-entry` on any **non-`id`** field" —
      with a single-case version naming only the `malformed-entry` on a non-`id` field, and state
      explicitly that this one case is **the writer-eligible structural defect** (singular). Keep the
      lockout **argument**, but **re-ground its prose** per `design.md` §4.3: delete "Those describe
      the dependency **graph**, which a write neither reorders nor resolves" and the worked example
      "the user could not use the editor to remove the very edge causing the cycle", and replace them
      with the example the rule now protects — a `malformed-entry` on a non-`id` field is most often
      an **out-of-enum `status`**, which only `/ptp:backlog-edit` can repair, so refusing a writer
      there would strand the file. Keep the closing "a lockout, not a safeguard" sentence.
      **Verify:** the phrase "writer-eligible structural defect" appears in the singular, the word
      "five" does not appear anywhere near it, and the paragraph names neither a graph nor an edge nor
      a cycle.

- [x] 3.5 Delete the *Cycle detection* subsection and the *The `depends-and-rejected` invariant*
      subsection in full.
      **Verify:** neither heading exists in the file.

- [x] 3.6 Rewrite the *Ready set* section. Replace the two-condition definition and the five-row
      satisfaction table with: **an entry is ready when its `status` is `pending`; the ready set is
      the `pending` entries in ascending numeric `BK-NNNN` order**. Add the two guardrails from
      `design.md` §5.1 — it is not a relaxed filter, and it is not a conjunct vacuously satisfied over
      an empty edge set — and state that no topological pass is performed. In *Order*, delete
      "topological over `dependsOn`, tie-broken by" so the order is plainly ascending numeric id, and
      add the note that the observable order is unchanged because the topological pass never
      constrained order within a ready set. Keep *Determinism*, the *Ownership note*, and the closing
      "`/ptp:backlog` computes the ready set once" paragraph.
      **Verify:** the readiness predicate reads `status` alone. The words "topological" and
      "satisfied" **do** appear — and must — but **only** in the two negative statements this task
      requires: *no topological pass is performed* / *the topological pass never constrained order
      within a ready set*, and *not a conjunct vacuously satisfied over an empty edge set*. What must
      **not** survive is any **positive** use: no ordering described as topological over `dependsOn`,
      and no satisfaction table or any rule about one entry's status satisfying another's edge.

## 4. `skills/ptp-backlog/SKILL.md` — detection, guard 3, and the frontmatter

- [x] 4.1 Delete the entire ***Dependency detection*** section — its preamble, *Phase 1* through
      *Phase 5*, *Additive only*, *Evidence as provenance*, and *The report obligation*.
      **Verify:** the file jumps from the *Ready set* section straight to *Status transitions and
      their guards*; no heading contains "Phase" or "detection".

- [x] 4.2 Delete **Guard 3 — `cancelled` → `pending` (the inversion refusal)** in full, **except** its
      closing paragraph's substance: relocate the fact that *explicit user edits may target an entry
      in any status, `done` and `in-progress` included — on a `done` target such an edit documents
      history rather than schedules work* into the *Status transitions and their guards* section as a
      standalone one-line statement, with both of its old cross-references (guard 3's bypass 1, and
      detection's write-target restriction) removed.
      Also strip row 7's trigger cell in the transition table: "explicit user revival, subject to the
      inversion refusal (**guard 3**)" becomes plain "explicit user revival" — the row **stays**, and
      the table keeps **eight** rows with their existing numbers, because a guard was deleted, not a
      row.
      **Verify:** no "Guard 3" heading and no "inversion" text remains; row 7 is still present,
      numbered 7, and cites no guard; the table still has eight rows; the any-status edit permission
      is still stated exactly once.

- [x] 4.3 Renumber the surviving guards so the file reads **Guard 1** (`blocked` → `pending`),
      **Guard 2** (any → `cancelled`), **Guard 3** (`blocked` → `done`, the resume row), per
      `design.md` §3.4. Update every in-file reference to the old "guard 4" and to "**four** guards",
      including row 8's trigger cell in the transition table, the `blocked` → `done` bullet in
      *Refusals*, the guard's own heading, and the *Recovery and reconciliation* cross-reference.
      Row **numbers** do not move — only guard labels.
      **Verify:** the file contains exactly three guard headings numbered 1–3, no reference to a
      guard 4, and the transition table still has eight rows numbered 1–8.

- [x] 4.4 Edit guard 1's opening hazard: delete ", and `done` unblocks dependents" so the hazard is
      the unreviewed code still on the branch. Leave all five numbered obligations unchanged.
      **Verify:** guard 1 still requires the acknowledgement, still retains `changeEpics` in full, and
      no longer mentions dependents.

- [x] 4.5 Replace guard 2's opening sentence ("`cancelled` **satisfies** dependents' edges while
      `blocked` does not, so cancelling a failed epic unblocks every dependent in one step — guard 1's
      hazard reached by a shorter path") with the hazard it actually inherits: a `blocked` entry's
      retained `changeEpics` ids are the only record of which change folders hold applied-but-
      unreviewed code, so abandoning the epic without acknowledging that those slices were resolved
      discards that record's only reader. Leave the per-source rules, the stale-`in-progress`
      machinery, the ungated-first-row clause, and both pinned rules unchanged.
      **Verify:** guard 2 no longer mentions dependents or edges and still requires the same
      acknowledgement from `blocked` and from a stale `in-progress`.

- [x] 4.6 In *Repairing an out-of-enum `status`*, change "one of the five **writer-eligible structural
      defects**" to "**the writer-eligible structural defect**" and delete the clause stating that the
      defect "still suppresses detection for that invocation" from its final bullet. Leave the rest of
      the section — the permitted destinations, the null / non-null `runBaseline` split, the
      disposition-binding rule, and the baseline clear — unchanged.
      **Verify:** the section still routes a non-null-baseline repair through the recovery machinery
      and mentions no detection.

- [x] 4.7 In *Recovery never yields `done`*, replace the sentence "A wrongly-`done` epic would
      **satisfy its dependents' edges** and let the next epic build on unreviewed code — the exact
      hazard the runner halts on" with a dependency-free statement of the same harm: a wrongly-`done`
      epic records shipped work that was never reviewed, and both `/ptp:backlog` and
      `/ptp:backlog-continue` stop offering it as work a human still needs to finish. Leave the
      marker-based justification and the v2-seam sentence unchanged.
      **Verify:** the section no longer mentions edges and still refuses `done` from every
      disposition.

- [x] 4.8 Rewrite the *What `0036_01` did not ship* bullet about detection so it records history
      honestly without pointing at a deleted section: detection landed in `0036_02` and was **removed
      in `0042_01`**. Do not delete the section — it is a historical scope note.
      **Verify:** the bullet reads as history, and no sentence in it directs a reader to a
      *Dependency detection* section.

- [x] 4.9 Rewrite the frontmatter `description`. Remove every mention of the nine-code vocabulary
      (→ five), the whole dependency-detection contract clause, the four guards (→ three), and guard
      3's inversion refusal. Keep the file-contract, schema, IO, id-allocation, ready-set, transition-
      table, and recovery clauses, correcting their counts.
      **Verify:** the `description` mentions no dependency concept and no count that the body
      contradicts.

- [x] 4.10 In the **`done` → `cancelled` is permitted and unconditional** paragraph under *Refusals*,
      delete the parenthetical justification "(`done` already satisfied dependents' edges)" from the
      sentence "Cancelling a `done` epic documents abandonment of shipped work — it unblocks nothing
      (`done` already satisfied dependents' edges) and discards no link (`changeEpics` survives)".
      Delete "it unblocks nothing" with it, since nothing is blocked any more; keep the permission,
      keep the exhaustive naming of row 6's two gated sources, and keep "discards no link
      (`changeEpics` survives)". Leave the rest of the *Refusals* list unchanged apart from 4.3's
      guard relabel.
      **Verify:** the paragraph still states that `done` → `cancelled` is permitted and unconditional
      and that `changeEpics` survives, and contains no "dependents", "edges", or "unblocks".

- [x] 4.11 In the surviving resume-row guard (renumbered **Guard 3** by task 4.3), delete the clause
      ", and `done` unblocks dependents" from its opening rationale, so the reason the row needs
      same-invocation proof is the surviving one already stated beside it — the human's manual
      verification is real but **nothing in the file proves it**. Leave the guard's predicate, its two
      bullet conditions, the never-a-standalone-disposition paragraph, the contrast with a recovery
      disposition, and the write shape unchanged; its predicate reads `changeEpics` and was never
      graph-shaped.
      **Verify:** the guard no longer mentions dependents, and still refuses `blocked` → `done` to
      every performer but `/ptp:backlog-continue` in that same invocation.

- [x] 4.12 In *Recovery and reconciliation*'s gate-trigger paragraph, change the parenthetical "(An
      edit that touches only fields **or edges** of an `in-progress` entry changes no status and is
      therefore not gated at all.)" to name **fields** alone. The edge-edit mutation class is deleted,
      so the phrase would name a mutation `/ptp:backlog-edit` can no longer be asked for — and the
      `backlog` delta's `/ptp:backlog-edit` requirement already states the surviving form ("an edit
      touching only fields of an `in-progress` entry is not recovery-gated"), so leaving the skill's
      copy would put the owner and its published capability in direct disagreement. Leave the
      trigger rule itself, the staleness contrast, and the out-of-enum mirror-image trigger unchanged.
      **Verify:** the parenthetical names fields only, and the gate still triggers on `in-progress`
      plus a status-changing instruction rather than on staleness.

## 5. The commands

- [x] 5.1 `commands/backlog-add.md` — delete the "Run dependency detection" step and renumber the
      remaining steps; remove `dependsOn`, `dependencyEvidence`, and `dependencyRejected` from the
      composition step's empty-value list; delete the edge prohibitions and the detection-derived
      report obligations (the refusal grounds, and "there were no other entries to compare against");
      change the frontmatter `description` and the intro so neither mentions detection; and change the
      writer-eligibility passage to the singular defect. Add one explicit sentence: the command
      modifies **no entry other than the one it creates**.
      **Verify:** `grep -n "detect\|dependsOn\|dependency" commands/backlog-add.md` returns nothing.

- [x] 5.2 `commands/backlog-edit.md` — reduce the mutation classification from four classes to
      **three** (field edits, status transition, recovery disposition); reduce the fixed step order
      from **eight** steps to **seven** by deleting the re-detection step and renumbering; delete the
      re-detection trigger, its suppression rule, the already-present-edge precedence, the whole
      edge-removal/re-add settle block, the never-both invariant, the user-edge unknown-id/self-edge/
      introduces-only-cycle refusals, and the guard-3 revival refusal; change the writer-eligibility
      passage to the singular defect; and add the standalone any-status edit permission. Apply the
      §3.4 guard relabel to the guard-citation sentence: "**guards 1–3** — the guards this command is
      subject to (`blocked` → `pending`; any → `cancelled`; `cancelled` → `pending` and its two
      bypasses)" becomes **guards 1–2** over the two surviving gated rows, with the `cancelled` →
      `pending` clause and its bypasses dropped, and the trailing "**guard 4** (`blocked` → `done`)"
      becomes **guard 3**.
      **Verify:** `grep -n "detect\|dependsOn\|dependencyRejected\|dependencyEvidence\|self-edge\|unknown-id\|guard 4\|guards 1–3" commands/backlog-edit.md`
      returns nothing, and the step list is numbered 1–7.

- [x] 5.3 `commands/backlog.md` — delete the `dependsOn` cell and the unsatisfied-subset-with-blocker-
      status cell from entries-table row 2, leaving id / title / status / `changeEpics`-by-attribution
      / flags; delete the blocked-predecessor-starvation bullet and the paragraph deriving that
      structural starvation is already a validation problem. Add one sentence stating that no
      dependency cell is rendered in their place, and that an empty ready set means no `pending` entry
      remains.
      **Verify:** `grep -n "dependsOn\|starvation\|blocker" commands/backlog.md` returns nothing.

- [x] 5.4 Confirm `commands/backlog-run.md` needs no edit.
      **Verify:** `grep -n "dependsOn\|dependency\|starvation\|guard 4" commands/backlog-run.md`
      returns nothing. If it returns a hit, edit it here rather than leaving it for task 8.

- [x] 5.5 `commands/backlog-continue.md` — **label-only edit.** It carries no dependency prose, but it
      cites "**row 8, guard 4**" twice (the delegation line and the `blocked → done` write line). Per
      `design.md` §3.4 change both to **guard 3**. Change nothing else: the row number does not move,
      and no other sentence in the file is affected.
      **Verify:** `grep -n "guard 4" commands/backlog-continue.md` returns nothing, both citations
      still name **row 8**, and `git diff` on the file shows only those two lines.

## 6. The consumer skills

- [x] 6.1 `skills/ptp-backlog-run/SKILL.md` — change the load-and-validate stricter-posture
      justification from "it **consumes** the `dependsOn` graph to compute the ready set" to "it
      consumes **`status`** to compute the ready set, and a `malformed-entry` covers an out-of-enum
      `status`", keeping the posture itself and its contrast with the writer-eligibility rule. Change
      the writer-eligible-defect references to the singular.
      **Verify:** the posture section names `status` and no graph.

- [x] 6.2 `skills/ptp-backlog-run/SKILL.md` — delete the **antichain reading note** in full.
      **Verify:** the word "antichain" does not appear in the file.

- [x] 6.3 `skills/ptp-backlog-run/SKILL.md` — reduce the terminal-state table and the step-4
      classification from **six** states to **four** (`halted`, `rounds exhausted`, `file-defect
      halt`, `under-supply`). Delete the blocked-predecessor-starvation row, the structural-starvation
      row, the mechanical starvation-classification paragraph, the transitive-reachability worked
      example, the cycles-never-reach-this-classification paragraph, the totality argument, and the
      defence-in-depth paragraph. Simplify under-supply's condition to "the recomputed ready set is
      empty" and **keep** its lingering-`in-progress` clause verbatim. State once that both starvation
      states are unsatisfiable because the ready set **is** the `pending` entries.
      **Verify:** the state table has four rows; every "six" describing terminal states now reads
      "four"; the only surviving mention of "starvation" is the single sentence explaining why both
      states were removed.

- [x] 6.4 `skills/ptp-backlog-run/SKILL.md` — replace the recompute-loop's dependency-chain worked
      example with a plain three-`pending`-entry example, and restate the loop's justification as the
      two surviving reasons (mid-run defect detection; no in-memory model). Collapse the
      remaining-ready count from two derivations to one — the last validated read's ready set less the
      epics processed since that read — keeping the file-defect-halt case and every stale-labelling obligation
      unchanged. State, as `design.md` §5.4 does, that the subtrahend is **the epics processed since
      that read** — **not** the epics the whole invocation processed, which after a multi-round run
      is a larger set the read already reflects as `done`. Carry `design.md` §5.4's four-row table:
      the subtrahend is **one epic** on `halted`, `rounds exhausted`, and `file-defect halt` (all
      three exit *after* an epic ran), and **none** on `under-supply` **however many epics the run
      processed**, because under-supply exits at the top of an iteration on the very read that found
      the ready set empty — so its count is that read's ready set unchanged, i.e. zero. Change the
      `never-started` bucket's cause list from "(rounds exhausted, halt, or an unmet dependency)" to
      "(rounds exhausted or a halt)".
      **Verify:** the count derivation appears once; it subtracts **nothing** on any under-supply
      exit (including one that processed epics earlier in the run) and exactly one epic on the other
      three; and no sentence claims an epic can promote another.

- [x] 6.4a `skills/ptp-backlog-run/SKILL.md` — in the **pre-run blast-radius announcement**, keep the
      projected epic list's **projection** label but replace its justification: "because recomputation
      may promote epics that are not yet ready" becomes the ground that survives — the list is
      computed **once, before the loop**, while the ready set is recomputed from a fresh read before
      every iteration, so a mid-run hand edit (or a mid-run file defect that ends the run early) can
      change what is actually processed. Leave the cap/source, branch, one-branch-uncommitted, and
      afterwards items unchanged, and leave the announcement-is-not-a-confirmation-gate rule intact.
      **Verify:** the list is still labelled a projection, the word "promote" no longer appears in the
      announcement, and the announcement still waits for no user input.

- [x] 6.5 `skills/ptp-backlog-run/SKILL.md` — in the fan-out prohibition, delete "and carry dependency
      edges on each other" and state the shared-write-set ground as sufficient on its own. Change the
      README obligation's phrase "in dependency order" to "in ascending backlog-id order".
      **Verify:** the prohibition still forbids epic-level fan-out and cites only shared writes.

- [x] 6.6 `skills/ptp-backlog-continue/SKILL.md` — in *Target selection*, delete the `dependsOn` clause
      from the reassurance sentence, keeping the per-entry-predicate statement and the
      writer-eligibility STOP rule (changed to the singular defect). Delete the *"Detection does not
      run"* note in full. Apply the §3.4 guard relabel to all **three** "guard 4" citations — the
      durable-proof note, the write-shape header, and the ownership-table row — leaving every "row 8"
      reference as it stands.
      **Verify:** `grep -n "dependsOn\|detection\|Detection\|guard 4" skills/ptp-backlog-continue/SKILL.md`
      returns nothing, and every "row 8" citation survives.

## 7. README and manifests

- [x] 7.1 `README.md` — edit the `/ptp:backlog-add` catalog entry to drop the detection sentence and
      the refusal-grounds parenthetical; edit the `/ptp:backlog-edit` catalog entry to drop the
      dependency-edge clause and the "reviving a `cancelled` entry is refused while a dependent has
      already run, with exactly two bypasses" clause; edit the `/ptp:backlog-run` catalog entry to say
      "ascending backlog-id order" and "four terminal states". Edit any Quick-reference card line that
      mentions detection.
      **Verify:** `grep -n "dependsOn\|dependencyRejected\|dependency detection\|dependency order" README.md`
      returns hits **only** inside version-history rows 0.2.13–0.2.15 **and** on the
      `/ptp:plan-multiple` catalog line, whose *"runs `/ptp:plan` per slice in dependency order"*
      is about **change-slice** ordering inside an epic and has nothing to do with the backlog graph.
      That line MUST NOT be edited — it is the one live non-backlog use of the phrase in the file.

- [x] 7.2 `README.md` — add one new version-history row for this release stating: the epic-dependency
      feature is removed (fields, detection, four problem codes, one guard, both starvation states);
      the ready set is now the `pending` entries in ascending backlog-id order; and — explicitly —
      that an existing `backlog.json`'s dependency fields are **preserved but no longer read**, so a
      backlog that previously ran in a dependency-derived order will now run in id order.
      **Verify:** the row exists and states the behavior change in plain words rather than only the
      deletions.

- [x] 7.3 Leave version-history rows 0.2.13, 0.2.14, 0.2.15, and **0.2.17** **byte-unchanged** — the
      0.2.17 row states "guard 4" / "guard-4" and, like the others, records the number that shipped
      then.
      **Verify:** `git diff README.md` shows no hunk inside those four rows.

- [x] 7.3a `README.md` — **label-only edit** in the `/ptp:backlog-continue` catalog entry: change
      "(`ptp-backlog` row 8, guard 4: retain `changeEpics`, clear `runBaseline`, bump `updatedAt`)" to
      cite **guard 3**, per `design.md` §3.4. Nothing else in that entry changes.
      **Verify:** the only remaining "guard 4" / "guard-4" hits in `README.md` are inside the 0.2.17
      version-history row.

- [x] 7.3b `README.md` — the **Skills table**, which `design.md` §2.7 dispositions row by row and which
      no other task and no sweep in this plan reaches. In the **`ptp-backlog`** row (a near-verbatim
      copy of the skill's frontmatter `description`) mirror task 4.9's rewrite: "fixed **nine-code**
      problem vocabulary" → **five-code**; delete the whole "Also owns the **dependency-detection
      contract** every detection-invoking backlog writer runs unchanged — …" sentence with its
      five-phase enumeration; and change "eight rows … with its **four guards**" to **three guards**,
      dropping the guard-3 inversion-refusal clause from the parenthetical while keeping the reset,
      cancellation, and resume clauses. In the **`ptp-backlog-run`** row change "the **six**
      loop-terminal states" to **four**. In the **`ptp-backlog-continue`** row change "row 8 /
      **guard 4**" to "row 8 / **guard 3**".
      **Verify:** the three rows state five codes, three guards, four terminal states, and guard 3;
      none mentions detection; the `ptp-backlog` row still reads as a summary of the same skill
      description task 4.9 produced; and no other skills-table row is touched.

- [x] 7.4 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` — patch version bump only.
      **Verify:** `git diff` on both files shows a version field change and nothing else; neither has
      gained a command list entry.

## 8. Count sweep and verification

- [x] 8.1 Sweep every count from `design.md` §8 across the whole repository: entry fields 13 → **10**;
      problem codes 9 → **5**; writer-eligible structural defects 5 → **1** (and singular in every
      citation); guards 4 → **3**; `/ptp:backlog-edit` steps 8 → **7** and mutation classes 4 → **3**;
      loop-terminal states 6 → **4**.
      **Verify:** run
      `grep -rni "thirteen\|nine[- ]code\|five writer-eligible\|four guards\|six loop-terminal\|the six loop" skills/ commands/ README.md`
      — the patterns are **hyphen-tolerant and include `README.md`** because the README skills-table
      rows say "nine-code" and "six loop-terminal states", which a `skills/`+`commands/` sweep for
      "nine codes" would miss entirely (task 7.3b edits them). The only permitted hits are inside
      README version-history rows 0.2.13–0.2.15. Additionally: no surviving "six" in
      `skills/ptp-backlog-run/SKILL.md` describes the terminal states, and
      `skills/ptp-backlog/SKILL.md`'s intro sentence about "a thirteen-field schema and a nine-code
      validator" now states ten and five.

- [x] 8.1a **Guard-label sweep** — the one rename that carries **no deleted token**, so tasks 8.2 and
      8.3 are structurally blind to it. Run
      `grep -rn "guard 4\|Guard 4\|guard-4\|guards 1–3\|guards 1-3" skills/ commands/ README.md`
      **Verify:** the only surviving hit is inside `README.md`'s **0.2.17** version-history row.
      Cross-check the enumeration in `design.md` §3.4 — `ptp-backlog` ×4, `ptp-backlog-continue` ×3,
      `backlog-edit.md`, `backlog-continue.md` ×2, README catalog ×1 — is fully consumed, and that no
      "row 8" citation was relabelled by mistake: row numbers do not move.

- [x] 8.2 **Deleted-token sweep.** Run
      `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected\|unknown-id\|self-edge\|depends-and-rejected" skills/ commands/ README.md`
      **Verify, stated as one non-contradictory assertion:** `skills/` and `commands/` yield **zero**
      hits, and **every** `README.md` hit lies inside version-history rows **0.2.13**, **0.2.14**, or
      **0.2.15** — which do carry these tokens by design (0.2.13 names `dependsOn`; 0.2.14 names
      `dependsOn` and `dependencyRejected`; 0.2.15 names `dependencyEvidence` and
      `dependencyRejected`) and are never edited, so a bare "zero hits over all three paths" could
      never hold. Any hit on a **live** README line — a catalog entry, a Quick-reference line, a
      Skills-table row — is a failure.
      (`openspec/specs/` is out of the sweep path per task 1.3's scope note — it is not edited by this
      slice and converges only at `/ptp:archive`; task 8.7 asserts it then. `openspec/changes/` and
      `openspec/superseded/` are out because this change's own deltas and the archived/superseded
      history legitimately name the deleted concepts.)

- [x] 8.3 **Graph-sense `cycle` sweep.** Run `grep -rn "cycle" skills/ commands/` and inspect each hit
      by hand.
      **Verify:** every surviving hit is a non-graph sense (a review loop, an iteration cap, a
      lifecycle), and none refers to a dependency cycle, a cycle check, or a cycle problem code.

- [x] 8.4 **Survivor check** — confirm this slice did not over-delete.
      **Verify:** `blocked` is still written by the runner's non-convergence halt (row 3) and by
      recovery's `claim`, and still read by the reset (row 5), the cancellation (row 6), and
      `/ptp:backlog-continue`'s row 8; `changeEpics`, `attributionWarnings`, and `runBaseline` are
      still schema fields; the recovery/reconciliation section, the availability table, and the
      never-yields-`done` rule are all intact; the unrecognized-key preservation rule is
      byte-unchanged.

- [x] 8.4a **Residual-rationale check** — the deletions that carry no sweepable token, each asserted by
      hand because no grep can find them.
      **Verify:** `grep -rn "dependent\|unblock\|satisfie\|satisfy\|prerequisite\|predecessor\| edge" skills/ptp-backlog/SKILL.md skills/ptp-backlog-run/SKILL.md skills/ptp-backlog-continue/SKILL.md commands/backlog*.md README.md`
      and inspect every hit: none may state a dependency rationale. In particular the four this plan
      dispositions individually are gone — the `done` → `cancelled` parenthetical (task 4.10), the
      resume guard's "`done` unblocks dependents" (task 4.11), the recovery gate's "fields **or
      edges**" (task 4.12), and the writer-eligibility lockout's cycle-edge example (task 3.4) — and
      guard 1's and guard 2's rationales (tasks 4.4, 4.5) name only unreviewed code on the branch.
      Non-graph senses ("the sharp edge" of the branch guard, "satisfies the condition") are expected
      and are not defects.

- [x] 8.5 **Untouched-file check.**
      **Verify:** `git status --short` lists no change to `commands/backlog-run.md`,
      `openspec/specs/backlog-continue/spec.md`,
      `skills/ptp-change-selector/`, `skills/ptp-run-at-model/`, `skills/ptp-branch-guard/`,
      `skills/ptp-codex-mode/`, `skills/ptp-parallel-fanout/`, or `skills/ptp-config/`; and
      `openspec/backlog.json` still does not exist.

- [x] 8.6 **Final verification against Success criteria.** Walk `proposal.md`'s nine success criteria
      in order and assert each one:
      (1) zero `dependsOn` / `dependencyEvidence` / `dependencyRejected` hits — task 8.2;
      (2) zero `unknown-id` / `self-edge` / `depends-and-rejected` hits and only non-graph `cycle`
      hits — tasks 8.2 and 8.3;
      (3) `skills/ptp-backlog/SKILL.md` states five codes, ten fields, eight transition rows, three
      guards, and has no *Dependency detection* section — tasks 2.1, 3.2, 4.1, 4.3;
      (4) the ready set reads `status` alone, is ordered ascending numeric, and states that no
      topological pass runs — task 3.6;
      (5) `skills/ptp-backlog-run/SKILL.md` and the `backlog-run` delta enumerate four terminal
      states — task 6.3;
      (6) `commands/backlog-add.md` describes no detection and `commands/backlog-edit.md` describes
      seven steps and three mutation classes — tasks 5.1 and 5.2;
      (7) `blocked` survives every producer and consumer — task 8.4;
      (8) the unrecognized-key rule is unchanged and the release note states the preserved-but-ignored
      behavior — tasks 2.6 and 7.2;
      (9) `npx -y openspec validate 0042_01_drop-dependency-graph --strict` passes.
      **Verify:** all nine assertions hold, and the validate command exits 0. Criteria (1) and (2) are
      asserted over `skills/`, `commands/`, and `README.md` only; `openspec/specs/` is out of scope
      here per task 1.3's scope note and is asserted by task 8.7 instead.

- [x] 8.7 **Deferred — assert only after `/ptp:archive` has synced this change's deltas.** This task is
      **not** part of the apply and must not be checked off during it: `openspec/specs/backlog/spec.md`
      and `openspec/specs/backlog-run/spec.md` are rewritten by the archive step, not by hand, so
      until then they still carry every deleted token by design.
      **Verify:** after archive, run
      `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected\|unknown-id\|self-edge\|depends-and-rejected" openspec/specs/`
      and assert that **every surviving hit is a negative or legacy-preservation statement, and none
      describes live behavior**. A non-zero count is the *expected* result here, unlike the
      `skills/`+`commands/` sweep in 8.2: the deltas deliberately name the deleted things in order to
      say they are gone. The permitted hits are exactly these, all inside
      `openspec/specs/backlog/spec.md`:
      the schema requirement's *"The fields `dependsOn`, `dependencyEvidence`, and
      `dependencyRejected` SHALL NOT be recognized fields"* plus its unrecognized-key sentence and its
      legacy-preservation scenario; the validation requirement's *"The codes `unknown-id`,
      `self-edge`, `cycle`, and `depends-and-rejected` SHALL NOT exist"* and the sentence naming their
      former inputs; and the view requirement's *"SHALL carry **no** `dependsOn` cell"*. **Any hit
      that states a field is read, an edge is written, a code can be raised, or a cell is rendered is
      a failure.**
      Also assert: `openspec/specs/backlog/spec.md` no longer contains the eleven REMOVED requirement
      headings; `openspec/specs/backlog-run/spec.md` enumerates exactly **four** loop-terminal states
      and names no starvation state (proposal success criterion 5's deferred half); and
      `openspec/specs/backlog-continue/spec.md` is byte-unchanged.
