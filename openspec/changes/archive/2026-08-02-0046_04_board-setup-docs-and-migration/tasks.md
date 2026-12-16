# Tasks — `0046_04_board-setup-docs-and-migration`

Sequential. Each task is independently verifiable. This repo ships **prose**, not code, so the test cycle
per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **Apply `0046_01`, `0046_02`, and `0046_03` first.** This slice is written against their end state
  (`design.md` §0). Verify before task 1 with
  **one assertion per file** — `rg -n "in-review" skills/ptp-backlog/SKILL.md` and, separately,
  `rg -n "in-review" skills/ptp-backlog-run/SKILL.md` — and **STOP and report** if *either* returns
  nothing. Do not collapse the two into one multi-file `rg`: that succeeds when only one file matches,
  so a half-applied sibling state would pass the guard. `0046_02` needs its own check, since task 4 reads the status
  `/ptp:backlog-add` now creates from the applied `commands/backlog-add.md`: run
  `awk '/^---$/{n++;next} n>=2' commands/backlog-add.md | rg -n "\bpending\b"` over the command **body**
  (not its front matter, which task 7 handles separately and which may legitimately still be stale) — if
  it returns a hit, `0046_02` has not been applied, so **STOP and report** rather than guessing the new
  status name. Do not adapt this slice to the pre-`0046` text.
- **The default option table is `0046_01`'s.** Wherever the README echoes it, transcribe it from the
  applied `skills/ptp-backlog/SKILL.md` §*The `status` option table*. **Never** transcribe it from
  `proposal.md` or `design.md` — those describe it for planning and are not the source of truth.
- **This slice changes no behavior.** It edits `README.md`, the two manifests, the new spec delta, and —
  conditionally, per task 7 — two `description:` front-matter strings. Every other file is off limits. If
  a task appears to require a skill or command **body** edit, that is a sibling slice's gap: **report it,
  do not fix it**.
- **The README carve-out applies** (established by `0045_02`): the README may *describe* a rule in
  user-facing terms, but it names the owning skill as authoritative and introduces no obligation, bound,
  or exception the owner does not state. If the README and a skill disagree, the skill wins.
- **Rewrite no history.** No README version-history row for a **previously released** version (`0.2.26`
  and older) and no line of the `openspec/backlog.json` note above that table is edited, reworded,
  reordered, or deleted. Task 8 appends one new row — its **only** exception being a `0046` row a sibling
  slice already added for this same unreleased epic, which task 8 **extends** rather than duplicating
  (`design.md` §3: an unreleased row this epic authored is not history).
- **Do not commit.** No task ends in `git commit`.

---

## 1. `README.md` — the one-time board-setup `Status` row

- [x] Locate the *One-time board setup* table in the `### backlog.mcpServer, backlog.projectOwner, and
      backlog.projectNumber` section (search for `**One-time board setup.**`). Rewrite the `Status` row's
      **Notes** cell to state, per `design.md` §2: the field needs an option for **every** entry status
      value; the **workflow columns**, in this order, are `Backlog` → `Ready` → `In Progress` →
      `In Review` → `Done`; and `Blocked` and `Cancelled` are additionally required as options **ptp
      writes** when a run halts or an epic is cancelled, not columns a card is moved through by hand.
- [x] In the same cell, replace the five-value default listing with the table transcribed from the applied
      `skills/ptp-backlog/SKILL.md`. Keep `Cancelled` / `Canceled` as two accepted spellings. Keep the
      existing closing sentence that a board whose columns are already named something else sets
      [`backlog.statusOptions`](#backlogstatusoptions) instead, per status row.
- [x] In the paragraph immediately below the table (the one beginning *"Two consequences follow"*), leave
      the two consequences intact but extend the closing sentence of the section's *"A board missing the
      required field is reported fatally and actionably — ptp never creates a field, an option, an item,
      or a project."* to also state that ptp never **reorders** the field or its options: the documented
      order is an instruction to the reader, not something ptp establishes or enforces.
- [x] Name the authority, which this material does not do today (the `backlog.statusOptions` section
      already does, the setup table does not): state in the setup material that the `ptp-backlog` skill
      owns the status contract and is authoritative, and that the table here echoes it. This is what
      makes the README carve-out visible on the page rather than only in this plan, and it is the
      delta's *"SHALL name the owning skill as authoritative"* clause.
- [x] Verify: `rg -n "In Review" README.md` hits the setup row; `rg -n "ptp-backlog" README.md` hits the
      board-setup material; `rg -n "reorder" README.md` hits the
      board-setup section; and
      `rg -n "five entry status values|five status values" README.md` returns hits **only** below the
      `## Version history` heading — the `0.2.21` and `0.2.26` rows carry that phrase historically and
      are **not** rewritten.

## 2. `README.md` — the migration subsection

- [x] After the *One-time board setup* material **in full** — the table *and* the paragraphs explaining
      it, the *"Two consequences follow"* one included — and **immediately before**
      `### backlog.statusOptions`, add a `####` subsection titled *Migrating a board built before this
      release*. Not between the table and those paragraphs: a heading there would orphan them under the
      migration subsection (`design.md` §1).
- [x] Write the four required statements, per `design.md` §1, none hedged: (1) ptp still creates and
      reorders nothing on the board and this change did not alter that — the migration is a board edit or
      a config key performed by the reader, and no ptp command performs it; (2) a board built under the
      previous instructions keeps working **only insofar as its option names still match** the current
      default table, naming **every accepted spelling that still matches** — transcribed from the applied
      table, which retains the lowercase forms (`in-progress`, `done`, `blocked`, `cancelled`) alongside
      the display forms (`In Progress`, `Done`, `Blocked`, `Cancelled`/`Canceled`), so a reader whose
      board uses either spelling can see their own column named; (3) `Todo` no longer maps to any status by default and `pending` is no longer a status
      value, with the consequence for entries carrying such an option stated in user-facing terms and
      **cited** to the `ptp-backlog` skill's problem vocabulary rather than restated with a code name;
      (4) the two supported remedies — rename or add the board's columns to the current names, or set
      `backlog.statusOptions` to restore the previous spellings.
- [x] Add the paragraph a rename alone does not cover: the `Backlog` / `Ready` distinction is a
      **workflow change, not a rename**, so after migrating, epics sitting in `Backlog` are **not** taken
      by `/ptp:backlog-run` until they are moved to `Ready`. State the one-step alternative for a reader
      who wants the previous behavior directly — mapping the old column onto the **runnable** status
      (`ready`) via `backlog.statusOptions` rather than onto the parked one.
- [x] Add the note for a reader already using `backlog.statusOptions`, in **three** parts, because the
      first alone would be misleading: (a) a configured row keyed on a status the widened enum **still
      recognizes** is unaffected by the default-table change; (b) a row keyed on a status the enum
      **no longer has** — a `pending:` row written under the previous instructions — is now an
      unrecognized key, which the forgiving reader **ignores**, so that mapping silently stops applying
      and the row must be re-keyed; point such a reader at the runnable status if they want their old
      column to keep being picked up, consistent with the previous bullet; (c) the widened enum also
      means their board may carry no option for the new statuses, which surfaces as `/ptp:backlog`'s
      existing missing-option **advisory** — not a new failure and not a gate.
- [x] Verify: the subsection contains all four statements plus the workflow-change paragraph; `rg -n
      "\bTodo\b" README.md` shows hits only in this subsection and the `## Version history` section.

## 3. `README.md` — the `backlog.statusOptions` section

- [x] In `### backlog.statusOptions`, replace every "five entry status values" / "five status rows"
      phrasing with the count the applied enum actually has, and re-transcribe the recognized-key list
      from `skills/ptp-backlog/SKILL.md`.
- [x] Correct **every other cardinality-dependent claim** in the same section — the count is load-bearing
      in more places than the opening sentence, and a partial fix leaves the section self-contradictory.
      The ones present today: *"A key outside those **five** is **ignored** — never an error, and it never
      adds a **sixth** status"*; *"it is skipped for **all five**"*; and *"Configuring only `done` leaves
      the **other four** rows at their defaults."* Each is a count, not a rule — update the number, change
      no behavior.
- [x] Update the opening example (`Backlog / Doing / Shipped / Blocked / Dropped`) so it still reads as a
      *foreign* board — pick names that do not collide with the new defaults, since `Backlog` is now a
      default option name and using it as the example of a name ptp does **not** know is now false.
- [x] Update the JSON example block: rekey `"pending"` onto the current status values and keep the example
      showing a partial map (some rows configured, others left at their defaults).
- [x] Update *"**The default is unset**, which means the built-in option table in full: …"* to the
      transcribed default table.
- [x] Re-cast the *replaces rather than extends* rationale, currently built on `pending`/`Todo`, onto a
      pair the new default table actually contains — the rule is unchanged, only its worked example.
- [x] Re-cast the two refusal examples: the collision example (currently `pending: "Done"` against a
      default `done` row) and the write example (currently *"a board offering `Todo` and not `pending`
      gets `Todo`"*). Both must remain accurate against the applied `ptp-backlog` /
      `ptp-backlog-write` text; if the new default rows make either example impossible to state in its
      current shape, restate it in a shape the applied contracts support rather than inventing a bound.
- [x] Verify: `rg -n "\bpending\b" README.md` returns no hit outside the `## Version history` section
      and the task-2 migration subsection (which states, deliberately, that `pending` is no longer a
      status value). The word boundary matters — an unanchored `pending` also matches `appending` in the
      telemetry section.
- [x] Verify the cardinality sweep: over the live `### backlog.statusOptions` section only, `rg -n
      "\bfive\b|\bsixth\b|\bfour\b"` returns **no** hit that refers to the number of status rows. A
      surviving hit that counts something else (config layers, refusals) is fine and is recorded as such.

## 4. `README.md` — the backlog command catalog

- [x] `/ptp:backlog-add` entry (search for `**\`/ptp:backlog-add`): replace *"writes a single `pending`
      entry"* with the status the applied `commands/backlog-add.md` actually creates, and add that the
      entry lands in the parked column and is therefore **not** taken by the next `/ptp:backlog-run`
      until it is moved to `Ready`.
- [x] `/ptp:backlog-run` entry: state that the set it takes is the `Ready` entries, and update the
      terminal state a converged epic is left in to match `0046_03` — including that the runner still
      never archives or deploys.
- [x] `/ptp:backlog-continue` entry: it is currently described as *"the **only** command that can reach
      `done` from `blocked`"*. Amend it to match `0046_03`'s transitions, including the path from the
      in-review state, without inventing a transition the applied skill does not state.
- [x] `/ptp:backlog-edit` entry: correct the runner-only transition examples it cites (currently
      `pending → in-progress`, `in-progress → done`, and the `disown → pending` disposition) to the rows
      the applied transition table actually carries. **Cite, do not re-derive** — if a row's new shape is
      not plain from `skills/ptp-backlog/SKILL.md`, report rather than guess.
- [x] `/ptp:backlog` entry: verify its "computed ready set in run order" and "stale-`in-progress` flags"
      wording is still accurate; amend only what the applied skills contradict.
- [x] Verify: `rg -n "ptp:backlog" README.md` — no entry names a status value the applied enum does not
      contain.

## 5. `README.md` — the skill catalog row and the quick-reference card

- [x] In the skill-catalog table, the `ptp-backlog` row ends *"the ready-set definition — the `pending`
      entries in the board's **creation-stamp order**"*. Update it to the applied ready-set definition.
      This row echoes the skill's own `description:` front matter — keep the two consistent (see task 7).
- [x] Check the `ptp-backlog-run` and `ptp-backlog-continue` catalog rows for status names the enum no
      longer contains, and correct only those.
- [x] In the Quick-reference card's **Epic backlog** block, extend the `/ptp:backlog-add` and
      `/ptp:backlog-run` comment lines so the card conveys the split — an added epic lands parked, and the
      runner takes the `Ready` ones. Keep the block's alignment and its one-line-per-command shape.
- [x] Check — do not necessarily edit — the card's `/ptp:backlog-continue` line (*"finish the halted
      epic (bare) or one scoped fix pass (free text)"*) against `0046_03`'s transitions. The card is
      bound to **not contradicting** the converged state and the path to `done`, not to restating them
      (spec delta, requirement 2); edit it only if it now says something false, and record the check
      either way.
- [x] Verify: `rg -n "\bpending\b.{0,40}creation-stamp order" README.md` returns **nothing** — the
      ordering rule (`createdAt` ascending) is unchanged by this epic and the phrase legitimately
      survives; it is only its **membership** half that goes stale. Pair it with the positive assertion
      that the `ptp-backlog` catalog row now names the applied ready-set membership. The
      quick-reference block still renders as an aligned code block.

## 6. `README.md` — full-file consistency sweep

- [x] Run `rg -n "\bpending\b|\bTodo\b|five entry status values|five status values" README.md` and
      confirm every remaining hit is inside the `## Version history` section or the task-2 migration
      subsection. Both `\b` anchors are load-bearing: unanchored, `pending` also matches `appending`
      (telemetry section) and would report a false positive.
- [x] Run `rg -n "sixteen" README.md` and confirm the `/ptp:config` parameter count is still correct — the
      count does not change in this epic. If a sibling slice changed it, **report**, do not adjust.
- [x] Confirm no anchor link broke: the `[backlog.statusOptions](#backlogstatusoptions)` references still
      resolve to the section heading, which task 3 does not rename.

## 7. Residual front-matter sweep (verify-first)

- [x] Re-run the sweep over the **front matter only** of every `commands/*.md` and `skills/*/SKILL.md`,
      looking for `\bpending\b` and `\bTodo\b`. This repo's primary shell is **PowerShell**, so the
      POSIX form must be run through the **Bash tool** (POSIX sh) — it is not valid PowerShell:
      - Bash tool (POSIX sh):
        `for f in commands/*.md skills/*/SKILL.md; do awk '/^---$/{n++;next} n==1' "$f" | rg -o "\bpending\b|\bTodo\b" | sed "s|^|$f: |"; done`
      - PowerShell equivalent:
        `Get-ChildItem commands/*.md, skills/*/SKILL.md | ForEach-Object { $f = $_.FullName; $t = @(Get-Content $f); $s = [array]::IndexOf($t,'---'); $e = [array]::IndexOf($t,'---',$s+1); if ($e -gt ($s+1)) { $t[($s+1)..($e-1)] | Select-String -Pattern '\bpending\b|\bTodo\b' | ForEach-Object { "${f}: $($_.Line)" } } }`

      Either form is acceptable; run whichever matches the shell in use, and record which one was run.
- [x] For each hit, apply `design.md` §4: fix it **only if** its owning slice was applied and left it
      stale, and make the fix the minimal name substitution the owner's own applied text already implies.
      The two hits known at plan time are `commands/backlog-add.md` (owned by `0046_02`) and
      `skills/ptp-backlog/SKILL.md` (owned by `0046_01`).
- [x] Anything that is **not** plainly a doc-surface leftover — a rule statement, a spec sentence, a
      transition row — is **reported, not edited**.
- [x] Verify: the sweep returns no hit, or every remaining hit is recorded in the task report with the
      reason it was left alone.

## 8. Version bump and one appended version-history row

- [x] Check first whether a sibling `0046` slice already bumped the manifests and added a `0046`
      version-history row. **If one exists:** extend that row to cover what it left out (the board-setup
      instructions and the migration path), leave the manifests at the version it names, and skip the
      bump. **Do not** add a second row for the same epic and **do not** bump twice.
- [x] Otherwise: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` **in lockstep**
      from `0.2.26` to the next patch version.
- [x] Append **one** new row at the **top** of the README version-history table, above the current
      newest row, leading with **BREAKING** in the style of the `0.2.25` row. It describes the whole
      `0046` epic — the widened status enum, the five-column default with the ready set defined by
      `Ready`, the `in-review` stage, and `Todo` ceasing to be a default name — and points at the
      migration subsection by name.
- [x] Verify: `rg -n '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` shows the
      same value in both. Then verify the version-history table **semantically**, not by diff shape —
      a sibling's `0046` row may itself still be an uncommitted addition, so the extend branch can
      legitimately show up as an *added* line: (a) exactly **one** row mentions the `0046` epic;
      (b) `git diff README.md` modifies **no** row for `0.2.26` or older; (c) that one row covers every
      slice. Whether it appears in the diff as added or modified is not a signal either way.

## 9. Validate

- [x] Run `npx -y openspec validate 0046_04_board-setup-docs-and-migration --strict` and fix until it
      passes.
- [x] Walk `proposal.md` §*Success criteria* and confirm each item, recording the command and its result.
