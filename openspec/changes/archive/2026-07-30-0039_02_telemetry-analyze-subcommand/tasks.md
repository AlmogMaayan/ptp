# Tasks — 0039_02_telemetry-analyze-subcommand

Sequential. Each task is independently verifiable. Derived from `plan.md`, **which carries the exact
final text for every prose edit** — consult it rather than reconstructing wording from these
summaries. **The one deliberate exception is the version-history row and the version value**
(Task 5): both are shared with `0039_01` under a single lockstep bump, so neither can be pinned from
inside this slice. See Task 5.

Task numbering matches `plan.md`'s one-to-one (Task 1 → plan Task 1, and so on), except that plan
Task 6 is split here into Task 6 (verification sweep) and Task 7 (validation + success criteria).

## Global constraints

Copied from `plan.md`; every task's requirements implicitly include these.

- **Depends on `0039_01_telemetry-analyze-engine` and applies AFTER it.** Task 1 gates on that.
- **No test framework exists in this repo** — no `package.json`, no runner. Verification is by
  `grep` / read, spelled out per task.
- **Do not commit.** Leave the edits in the working tree for review.
- **Verification diffs are `git diff HEAD …`, and `/openspec/` is gitignored.** `git diff HEAD` so a
  staged tree does not blank the check; and because `.gitignore` ignores `/openspec/`, git can
  **never** witness the change folder or `openspec/specs/analyze/spec.md` — absence from a diff
  proves nothing about either. The "`openspec/specs/analyze/spec.md` unmodified" check is by
  **direct read**, never by diff.
- **`skills/ptp-telemetry/SKILL.md` edits are additive and append-only.** Never renumber an existing
  section; never reflow an untouched paragraph; never edit its frontmatter `description` (line 3).
- **Never write a section number for `0039_01`'s analyze section** — every **cross-reference** names
  it by title. This does not govern the appended subsection's **own** heading number, which Task 4
  resolves against the file at apply time so the file's universal `### <N>.<k>` convention holds.
- **Never edit `skills/ptp-change-selector/SKILL.md`** or `openspec/specs/analyze/spec.md`.
- **Never edit `report`'s argument parsing, output, or invariants** (§§16–21).
- **`analyze`'s posture sentence is exactly:** *creates no file, modifies no existing file, and
  deletes nothing.* Never `report`'s *"deletes only aged raw files"*.
- **`report` is still never called "read-only"**, in any form. `analyze` and `status` may be.

---

- [x] **Task 1 — Dependency gate**

  Verify `scripts/ptp-telemetry-analyze.js` exists. If it does not, **STOP**: `0039_01` has not
  landed and every reference this slice writes would dangle. Then locate `0039_01`'s analyze section
  in `skills/ptp-telemetry/SKILL.md` and **record its heading text verbatim** — Task 4 appends after
  that section's last line and every cross-reference names it by title. Confirm §§16–21 are present
  and unrenumbered.

  *Verify:* `ls scripts/ptp-telemetry-analyze.js` → present.
  `grep -n "^## 1[6-9]\.\|^## 2[01]\." skills/ptp-telemetry/SKILL.md` → §§16–21 intact.

- [x] **Task 2 — `commands/telemetry.md` frontmatter**

  Insert the `analyze` clause into the `description` after the `report` clause, and rewrite
  `argument-hint` to include `analyze` — keeping `export takes no flag and no argument` **verbatim**
  rather than merging it into a shared parenthetical. Exact strings: `plan.md` Task 2.

  *Verify:* `head -3 commands/telemetry.md` → `analyze` in both lines; the `export` parenthetical
  present word for word.

- [x] **Task 3 — `commands/telemetry.md` body, table, dispatch, hard rules**

  Seven edits, all with exact text in `plan.md` Task 3:
  1. `exactly six subcommands` → `exactly seven subcommands`.
  2. New `analyze` table row immediately after the `report` row.
  3. **`analyze` added to the Step-1 enumeration** — the slice's one functional edit; without it the
     subcommand is refused by the existing unsupported-subcommand path.
  4. New Step 3 stating that an `analyze` argument is **not** a selector, never reaches
     `ptp-change-selector`, that `write` carries no meaning here, and that an argument which is not
     one of the engine's explicit non-selector flags is reported as unsupported **without writing
     anything**. Renumber the old Step 3 to 4.
  5. The STOP step's terminal-state list gains the rendered `analyze` breakdown, stated so it names
     no written path.
  6. **Correction:** the existing no-selector enumeration in the hard rules gains `analyze` — keeping
     an existing rule true, not adding an exemption.
  7. Three new hard rules: the deletes-nothing posture (contrasted with `report`'s third clause), the
     selector posture (no grammar, store-wide including `_unattributed`, non-selector day/session
     flags, not delegated to `ptp-change-selector`, `report` stays the only selector-resolver), and
     the `/ptp:analyze` name-collision note.

  *Verify:* `grep -n "six" commands/telemetry.md` → no hit.
  `grep -n "analyze" commands/telemetry.md` → hits in the frontmatter, prose count, table, Step 1,
  the new Step 3, the STOP list, the selector enumeration, and the three new rules.
  Read every `read-only` hit → none applies to `report`.

- [x] **Task 4 — `skills/ptp-telemetry/SKILL.md` posture subsection + hard rules**

  Append the **Dispatch and selector posture** subsection as the last subsection of the analyze
  section located in Task 1 — headed `### <N>.<k> Dispatch and selector posture`, taking the next
  free number under that section, because **every** `###` in this 2,759-line file is numbered and an
  unnumbered one would be the file's only exception. `<N>` is read from the located section at apply
  time; this is the heading's own local numbering, not a cross-reference, so the reference-by-title
  constraint above is untouched. The subsection carries: the three structural divergences (inputs / blast radius /
  scope) each stated against the `report` invariant it would break; the "no shared executable core is
  available, because `report` has no executable implementation" statement; the **by-reference**
  inheritance of §17.0, §17.1/§17.2, and §19 with an explicit restate-none rule; the four-bullet
  **SELECTOR POSTURE**; the `report`-unchanged / `ptp-change-selector`-unedited consequences; the
  three-row posture-contrast table; the `write`/`analyze.md` deferral with its reason; and the
  `/ptp:analyze` collision note. Then append two bullets to the end of `## Hard rules`. Exact text:
  `plan.md` Task 4.

  *Verify:* `git diff HEAD --unified=0 skills/ptp-telemetry/SKILL.md | grep -c "^@@"` → **exactly
  `2`**, and reading those two hunks shows one at the analyze section's end and one at the end of
  `## Hard rules`. Do **not** use `--stat` here: it reports only an aggregate line count for the
  file, so a stray third edit anywhere in those 2,759 lines would pass it unnoticed.
  `git diff HEAD skills/ptp-telemetry/SKILL.md | grep "^-[^-]"` → no removed line from §§16–21 and
  none from line 3 (the frontmatter `description`). The `[^-]` is required: a bare `grep "^-"` also
  matches the diff's own `--- a/skills/ptp-telemetry/SKILL.md` header line, so it would report a hit
  on every run and the "no removed line" expectation could never be read cleanly.
  Read the appended subsection → it **cites** §17.0/§17.1/§17.2/§19 and reproduces none of their
  *content*: no computation formula or span-kind grouping from §17.1/§17.2, no non-disjointness
  argument from §17.0, no footer item list from §19, no table from §§17–19. **Naming the banned
  expression `wall − Σllm − Σtool` is expected, not a violation** — it is the invariant's identifier,
  which §17.0 itself puts in its heading (`wall − llm − tool`) and its opening sentence (the sigma
  form) (`design.md` §3). The test: strip the citations and the subsection must say nothing about
  *how* to compute or *what* to print.

- [x] **Task 5 — `README.md` + version lockstep**

  Four edits, exact text in `plan.md` Task 5: the `/ptp:telemetry <…>` catalog line gains `analyze`;
  an `analyze` bullet lands after the `report` bullet; a `#### /ptp:telemetry analyze — the de-nested
  work breakdown` subsection lands immediately before `#### Retention`, carrying the usage line, the
  six rendered outputs, the three not-a-report-mode reasons, the posture with its contrast, the
  selector posture and its consequence, the write deferral, the by-reference inheritance, and the
  collision note (which must name both front doors, inputs, outputs, and capabilities, per the
  `telemetry` delta); and the version history gains an entry while `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` stay in lockstep. **The version row and version value are the
  one un-pinned edit** — they are shared with `0039_01` under a single bump: extend `0039_01`'s row
  if it already added one and do not bump again, else add one row covering both slices and bump once.
  `plan.md` Task 5 Step 4 carries the rule.

  *Verify:* **four separate greps**, not one — `grep -n "telemetry analyze" README.md` matches only
  the new subsection heading, since the catalog line reads `<… | report | analyze | …>`, the bullet
  opens `**analyze**`, and the collision note names `/ptp:analyze`. Use `plan.md` Task 5 Step 5's
  four patterns (catalog line, bullet, subsection heading, collision note) and **read** the collision
  note to confirm it names both front doors, inputs, outputs, and capabilities.
  `grep -n '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` → identical.
  Read each `read-only` hit near the telemetry section → none applies to `report`.

- [x] **Task 6 — Verification sweep**

  1. **Dispatch:** read `commands/telemetry.md` Step 1 — `analyze` is enumerated, so an `analyze`
     invocation cannot reach the unsupported-subcommand path.
  2. **Posture wording:**
     `grep -rn "deletes nothing" commands/telemetry.md skills/ptp-telemetry/SKILL.md README.md` →
     present in all three, and every hit **about `analyze`** is the third clause of the full
     sentence. One further hit is expected and correct: the `status` row of the posture-contrast
     table Task 4 adds to the skill (*"read-only — deletes nothing (§8)"*), which is about `status`.
     `grep -rn "deletes only aged raw files" …` → every hit is about `report`, none about `analyze`.
  3. **No restatement:** the appended skill subsection cites the three invariants and restates none —
     applying **Task 4's precise test**, under which naming the banned expression is expected.
  4. **Untouched surface:** `git diff HEAD --name-only` → **exactly five** paths:
     `commands/telemetry.md`, `skills/ptp-telemetry/SKILL.md`, `README.md`, and the two plugin
     manifests. **Not** `skills/ptp-change-selector/SKILL.md`, **not** anything under `scripts/`. The
     change folder is absent by design (`/openspec/` is gitignored). Then, **by direct read** rather
     than by diff — git cannot see that path either — confirm `openspec/specs/analyze/spec.md` still
     holds only its three pre-existing requirements and nothing telemetry-related.
  5. **No renumbering:** `git diff HEAD skills/ptp-telemetry/SKILL.md` shows no changed existing
     section heading (the one **added** `### <N>.<k> Dispatch and selector posture` heading is
     expected).

- [x] **Task 7 — Validation and success criteria**

  Run `npx -y openspec validate 0039_02_telemetry-analyze-subcommand --strict` and fix any error
  **without changing the agreed direction**. Then walk `proposal.md > Success criteria` item by item
  and confirm each observably holds:

  1. `/ptp:telemetry analyze` dispatches to the engine rather than being refused.
  2. No "six" remains; `analyze` appears in all eight command-file locations.
  3. The exact posture sentence appears in all three surfaces; no *"deletes only aged raw files"* hit
     refers to `analyze`; no text calls `report` read-only.
  4. The skill subsection carries the three divergences, the four-bullet selector posture, the
     posture table, the deferral with its reason, and the collision note — citing, not restating.
  5. `git diff HEAD --name-only` lists exactly the five tracked paths (no change folder — `/openspec/`
     is gitignored), and a direct read confirms `openspec/specs/analyze/spec.md` is unmodified.
  6. The skill's frontmatter `description` is unchanged and §§16–21 have no removed line.
  7. `openspec validate --strict` passes.
