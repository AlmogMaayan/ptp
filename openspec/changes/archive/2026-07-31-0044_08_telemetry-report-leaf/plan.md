# 0044_08 Telemetry Report Leaf — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development`
> (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking. In ptp this plan is transcribed into `tasks.md`; that file
> is the executable list.

> **Superseded in part.** `0044_01_telemetry-substrate-core` converged after this plan was drafted and
> settled four things this plan had guessed at: §17.0–§17.2 and §19's footer obligation are
> **substrate** and do not move; an extracted leaf **preserves its section numbering** rather than
> restarting at 1; cross-file citations name an **anchor id**, not a section title, wherever `0044_01`
> gave the target one; and every heading in the numbered body must stay sentinelled and registered, so
> the redirect stubs take their own `class=substrate` sentinels and the `## 0` registry is updated.
> Two consequences follow: the external citations of the anchors this slice moves are corrected in
> `skills/ptp-config/SKILL.md` and `skills/ptp-change-selector/SKILL.md` (skill name only), and `§23`
> is cited as `` `ptp-telemetry` [analyze-methodology] `` rather than as the not-yet-existing
> `ptp-telemetry-analyze`.
> **`tasks.md`, `proposal.md`, `design.md` and the spec delta are the authority**; where
> this file still shows an `n − 15` mapping, a by-title citation of an anchored target, or a moved
> substrate subsection, follow them.

**Goal:** Move `skills/ptp-telemetry/SKILL.md`'s `report`-owned regions of §§16–21 into a
dedicated `ptp-telemetry-report` skill with its own `/ptp:telemetry-report` command, rewire the
router arm, and leave the substrate regions and resolvable headings behind — with **zero** behaviour
change.

**Architecture:** One skill, two thin front doors, six retained headings. Both front doors pass
`$ARGUMENTS` through verbatim to the one skill; neither parses the `write` keyword. The new skill
**keeps every section and subsection number**, so a pre-split reference resolves to the same content
under the same number without editing any referring site; the monolith keeps §16, §18, §20 and §21 as
plain redirect stubs, §17 as a retained **substrate** stub around §17.0–§17.2, and §19 as the
substrate section it already is, minus §19.1–§19.5.

**Tech Stack:** Markdown only. No code, no tests, no build. This repository has **no test
framework** — every verification step is a `grep`, a file read, or `npx -y openspec validate`.

## Global Constraints

- **Zero behaviour change.** A user running `/ptp:telemetry report` after this slice sees
  byte-identical output to before it.
- **The four permitted classes of edit to the moved prose**, exhaustively — anything else is a
  defect:
  1. Outbound cross-reference retargeting to the substrate **anchor id**, or to owning-skill
     **name + section title** where the target has no anchor; the number is dropped either way.
     **Nothing is renumbered**, so cross-references between moved sections are copied unchanged.
  2. Substrate citation in place of restatement — §19's shared footer rationale and every lean on
     §17.0/§17.1/§17.2 become citations; the five report-specific footer items are preserved in full.
  3. Scope-word rebinding ("this skill", "§16–§21", "elsewhere in this skill").
  4. Two new parent headings, for the new skill's `## 17.` and `## 19.`, whose pre-split parents' own
     content is substrate and stays behind.
- **No `class=substrate` region moves.** §17.0, §17.1, §17.2 and §19's obligation stay in the
  monolith, byte-identical, and are cited by anchor.
- **The canonical posture sentence, verbatim, wherever the posture is stated:**
  *creates no file, modifies no existing file, and deletes only aged raw files.*
- **The phrase "read-only" is never used for `report`**, not even qualified.
- **Renumber nothing**, in either file. `## 22.` and `## 23.` keep their numbers, and the new skill
  keeps §16–§21.
- **Do not touch:** the monolith's frontmatter `description`, §§1–15, §22, §23, `README.md`, either
  `.claude-plugin/*.json`, anything under `scripts/`. `skills/ptp-config/SKILL.md` and
  `skills/ptp-change-selector/SKILL.md` are touched only to correct the skill name in an anchor
  citation whose target this slice moves.
- **Every reference leaving the new skill is by skill name + anchor id — or section title where the
  target has no anchor — never by number.**
- Commits: this repo's memory records **never auto-commit**. Do not run `git commit` unless the user
  asks. Steps below that would be a commit are recorded as *stop points*, not commands.

---

### Task 1: Dependency gate — confirm the substrate landed

**Files:**
- Read: `skills/ptp-telemetry/SKILL.md`

**Interfaces:**
- Consumes: `0044_01_telemetry-substrate-core`'s data-quality-footer obligation and its
  `telemetry.retentionDays` config resolution.
- Produces: the **exact title** of the substrate's footer obligation, which Task 4 cites, and the
  **exact title** of the substrate's config-resolution and raw-file calendar-basis sections, which
  Task 6 cites.

- [ ] **Step 1: Locate the footer obligation**

Run: `grep -n "footer" skills/ptp-telemetry/SKILL.md | head -40`

Expected: a substrate-level obligation stating that a rendering subcommand's data-quality footer is
mandatory and never suppressed, owned by the substrate rather than by `report`.

- [ ] **Step 2: Locate the retention key and the calendar-date basis**

Run: `grep -n "retentionDays\|calendar" skills/ptp-telemetry/SKILL.md | head -20`

Expected: `telemetry.retentionDays` resolved in the substrate's config section (default 30, forgiving
reader), and the receiver's calendar-date basis for `YYYYMMDD.ndjson` filenames stated once.

- [ ] **Step 3: Gate**

If the footer obligation is **absent**, **STOP** and report that `0044_01_telemetry-substrate-core`
has not landed. Do **not** proceed by duplicating the rationale into the new skill — a duplicated
obligation is the single failure this slice's footer design exists to prevent.

Record the three exact section titles for use in Tasks 4 and 6.

---

### Task 2: Create the new skill and move §16 → §1 (selector + `write` strip)

**Files:**
- Create: `skills/ptp-telemetry-report/SKILL.md`
- Read: `skills/ptp-telemetry/SKILL.md:1644-1746`

**Interfaces:**
- Produces: skill `name: ptp-telemetry-report`, invoked by both front doors (Tasks 7, 8) via the
  Skill tool with the raw argument string as its only input.

- [ ] **Step 1: Write the frontmatter**

```markdown
---
name: ptp-telemetry-report
description: Single source of truth for the /ptp:telemetry report methodology — the timing analysis
  over the derived telemetry store. Owns the selector delegation and the literal write-keyword strip
  that happens before ptp-change-selector sees the argument; the two never-conflated headline numbers
  (aggregate work time, and elapsed wall time as a union of intervals that is never a sum and never a
  critical path) plus concurrency_factor; the BANNED wall-minus-components subtraction; the
  phase/agent_role/span_kind and tool_class breakdowns, the three top-N sinks, and the derived
  per-iteration review-loop view; the mandatory data-quality footer, instantiated from the
  ptp-telemetry substrate's footer obligation; the write posture — creates no file, modifies no
  existing file, and deletes only aged raw files, never called read-only — with the report.md-only-on-
  write rule and the two empty cases; and telemetry.retentionDays pruning of the reported epic's raw
  store, the one deletion in the telemetry contract. Consumes skills/ptp-telemetry/SKILL.md for
  config, store layout, the ledger, and spans.csv, and restates none of it. Reached through
  commands/telemetry-report.md and through commands/telemetry.md's report arm — two front doors,
  one methodology.
---
```

**Do not** write the word `read-only` anywhere in this frontmatter.

- [ ] **Step 2: Write the title, the migration note, and the outbound-reference rule**

```markdown
# ptp-telemetry-report — the `/ptp:telemetry report` methodology

**Provenance.** §§1–6 below were `skills/ptp-telemetry/SKILL.md` §§16–21 before
`0044_08_telemetry-report-leaf` split them out. The mapping is `n − 15` with the subsection suffix
preserved — `§16→§1`, `§17→§2`, `§18→§3`, `§19→§4`, `§20→§5`, `§21→§6`, so a pre-split `§17.4` is
`§2.4` here. Each heading below repeats its pre-split number, so the mapping resolves from either
end. **No rule, figure, threshold, or wording was changed by the move.**

**Every reference leaving this skill is by owning-skill name and section title, never by number** —
the substrate's sections are being re-homed by sibling slices, so a number written here would rot.
Section numbers appear in this file only for its own §§1–6.
```

- [ ] **Step 3: Move §16 as §1**

Copy `skills/ptp-telemetry/SKILL.md:1644-1746` verbatim under the heading:

```markdown
## 1. `/ptp:telemetry report` — the analysis methodology  *(was `ptp-telemetry` §16)*
```

Apply only the permitted edit classes. Specifically:

- `§17` (the retention deletion reference in the opening) → `§6` — note the pre-split text says
  "plus the bounded retention deletion of §17", which is a **pre-existing mis-citation** (retention
  is §21, not §17). Preserve the *intent*, cite `§6`, and record the correction in `tasks.md` so a
  reviewer sees it was deliberate rather than a transcription slip.
- `§20.2` → `§5.2`; `§20.3` → `§5.3`; `§17.4` → `§2.4`; `§19` → `§4`; `§21.2` → `§6.2`;
  `§16.1` → `§1.1`; `§16.2` → `§1.2`; `§18` → `§3`.
- `§2`/`§3`/`§10.1`/`§12.1` (substrate) → by title, e.g. *"the `ptp-telemetry` substrate's per-epic
  store layout"*, *"the substrate's ledger record"*, *"the substrate's 26-column `spans.csv`
  schema"*, *"the substrate's append-only, immutable raw store"*.
- `§23` (analyze) → *"`ptp-telemetry` [analyze-methodology]"* — never `ptp-telemetry-analyze`, which `0044_07` has not yet created — and the sentence *"nothing in §16–§21 governs
  `analyze`"* → *"nothing in this skill governs `analyze`"*.
- `skills/ptp-change-selector/SKILL.md` §2 / §3 step 2 / §Role B references are to a file **no slice
  in this epic touches** — keep them exactly as written, numbers included.

- [ ] **Step 4: Verify the move preserved the selector table and the `write` strip**

Run: `grep -n "epic:all\|story:NN\|write\b" skills/ptp-telemetry-report/SKILL.md | head -30`

Expected: the six-row selector table intact; the three `write`-strip bullets intact
(`report write epic:0032` → resolver gets `epic:0032` alone; `report epic:0032` → nothing written; a
bare selector is never a write request and `write` is never a selector value); the reserved-token
paragraph and the rejected-`--write`-flag paragraph intact.

- [ ] **Step 5: Stop point** — the new skill exists with §1. Nothing else is touched yet.

---

### Task 3: Move §17 → §2 (the two headline numbers and the banned subtraction)

**Files:**
- Modify: `skills/ptp-telemetry-report/SKILL.md` (append)
- Read: `skills/ptp-telemetry/SKILL.md:1748-1981`

**Interfaces:**
- Consumes: Task 2's file and its outbound-reference rule.
- Produces: `§2.0` (banned invariant), `§2.1`–`§2.7`, which `§3`, `§4`, and `§5` reference.

- [ ] **Step 1: Append §17 as §2 verbatim**

Heading:

```markdown
## 2. The two headline numbers, and the subtraction that is banned  *(was `ptp-telemetry` §17)*
```

Preserve without alteration: the `### 2.0 BANNED INVARIANT — no field is ever wall − llm − tool`
block and its three-bullet non-disjointness reason; the aggregate-work-time formula and its
`span_kind` grouping (`llm_request`/`api_request` vs `tool`/`tool.execution`/`tool_result`); the
"unclosed runs are excluded means the run's window, not its spans" paragraph; "absent, not `0`"; the
elapsed-wall-time union formula with **both** interval sets (a) and (b); the every-closed-run-
contributes-unconditionally paragraph; the empty-`start_ts` / empty-`duration_ms` rules; the
zero-length-interval-is-not-a-source rule; the consults-no-parent-graph paragraph; the four-bullet
why-it-is-not-a-critical-path argument; `concurrency_factor` with its plain-language reading and its
never-a-count-of-agents and never-clamped rules; the one-authoritative-set input rule; the
`_unattributed`-for-the-footer-count-only rule; the nested-chain diagnostic with its three-row
degenerate table, the `(trace_id, span_id)` identity rule, the row-order definition, and the
"no usable parent links" vs "all dangling" distinction; the ordering rule; and the wall-time source
record.

- [ ] **Step 2: Apply the reference edits**

- `§19.2` → `§4.2`; `§17.2` → `§2.2`; `§17.3` → `§2.3`; `§17.5` → `§2.5`; `§17.7` → `§2.7`;
  `§19.4` → `§4.4`; `§21` → `§6`; `§20` → `§5`; `§18.2` → `§3.2`.
- `§9.7` → *"the substrate's rule that `spans.csv` is current mid-run"*.
- `§10.2` → *"the substrate's span-record rule that `duration_ms` is written empty and never a
  fabricated zero"*; `§10.4`'s rule 2 → *"the substrate's instantaneous-event rule"*.
- `§12` / `§12.2` → *"the substrate's global `export`"*; `§23` / `§23.9` → *"`ptp-telemetry` [analyze-methodology]"*.

- [ ] **Step 3: Verify the banned invariant survived intact**

Run: `grep -n "BANNED\|wall − Σllm − Σtool\|critical path" skills/ptp-telemetry-report/SKILL.md`

Expected: the banned-invariant heading, the `wall − Σllm − Σtool` form named as non-existent, and the
never-a-critical-path rule all present.

- [ ] **Step 4: Stop point.**

---

### Task 4: Move §18 → §3 and §19 → §4 (breakdowns, sinks, review view, footer)

**Files:**
- Modify: `skills/ptp-telemetry-report/SKILL.md` (append)
- Read: `skills/ptp-telemetry/SKILL.md:1982-2230`

**Interfaces:**
- Consumes: Task 1's recorded title for the substrate's footer obligation; Task 3's `§2.x` numbers.
- Produces: `§3.1`–`§3.4` and `§4.1`–`§4.5`.

- [ ] **Step 1: Append §18 as §3**

```markdown
## 3. Breakdowns, top-N time sinks, and the per-iteration review view  *(was `ptp-telemetry` §18)*
```

Preserve: the phase × `agent_role` × `span_kind` table; the `tool_class` sub-table with its seven
buckets **and** the `(unclassified)` row that is **never merged into `other`** and the
sums-exactly-to-the-tool-figure argument; the three top-N lists with `N = 10` **stated in the
output**, the populated-durations-only rule, and the tie-break rules (row order for list 1, key
ascending by Unicode code point for lists 2 and 3); the costliest-repeated-identical-call key,
filter, and ranking with the timed-occurrences-only rule; the degraded-key **renaming** to
"costliest repeated tool *class*"; the why-this-list-exists paragraph; and the whole review-loop
per-iteration view — eligibility on **`command`** not `phase`, the three-step derivation, the
spans-join-through-`run_id` rule, both-figures-labelled, the loop-boundary problem surfaced never
solved, "likely" never "proven", and the positive-duration definition of overlap.

Reference edits: `§17.6` → `§2.6`; `§17.1` → `§2.1`; `§17.4` → `§2.4`; `§17.5` → `§2.5`;
`§19` → `§4`; `§19.5` → `§4.5`; `§18.2`/`§18.3`/`§18.4` → `§3.2`/`§3.3`/`§3.4`;
`§10.5`/`§10.6`/`§10.1` → *"the substrate's raw-only field rule"* / *"the substrate's `tool_class`
mapping table"* / *"the substrate's 26-column `spans.csv` schema"*; `§3.2`'s **phase** reference (a
substrate section, not this skill's `§3.2`) → *"the substrate's `phase` enumeration"* — **this one
is a genuine collision and must be retargeted, not renumbered**; `§4` (ledger append-only) →
*"the substrate's append-only ledger"*; `§11` → *"the substrate's ledger join"*.
`skills/ptp-review-loop/SKILL.md`'s forgiving `review.maxIterations` resolver stays cited by path.

- [ ] **Step 2: Append §19 as §4, citing the substrate obligation**

```markdown
## 4. The data-quality footer — mandatory, never suppressed  *(was `ptp-telemetry` §19)*
```

Open by **citing** the substrate's footer obligation by the title recorded in Task 1 — *"`report`'s
footer instantiates <TITLE> in `skills/ptp-telemetry/SKILL.md`; the obligation and its rationale are
stated there and restated nowhere"* — then keep the report-specific sentences: *every report ends
with this footer, and it is never omitted, shortened, or suppressed* — not on an empty store, not on
a clean store, not when every item is nil — and *every item appears in the footer itself, so a reader
who reads only the footer still sees every caveat*.

Then preserve all five items in full: `§4.1` store-wide unattributed count (with the *may* / never
*are* distinction); `§4.2` unclosed run count (with the exclusion-of-the-run-never-its-spans rule);
`§4.3` the Codex line — **both** independent inputs and the **seven-row** table, verbatim, including
the "not configured" and "did not run" as two separate facts rule and the absence-reported-the-same-
way-whether-temporary-or-permanent rule; `§4.4` wall-time sources, uncovered share, and the three
graph-repair counts **printed even as `0`** with the one omission case; `§4.5` the two review-loop
flags.

**The one permitted retarget inside `§4.3`:** the configuration-state input asks whether the
installed `skills/ptp-telemetry/SKILL.md` carries a Codex telemetry contract. Keep the predicate, the
three verdicts, and every table row **unchanged**; point the question at the substrate skill by name.
This is reference retargeting, not a methodology change.

Reference edits: `§11.4` → *"the substrate's rule that a span resolving to no run has no epic"*;
`§17.4` → `§2.4`; `§6.2` → *"the substrate's `codex exec` ledger bracketing"*; `§17.2` → `§2.2`;
`§18.4` → `§3.4`; `§17.7` → `§2.7`; `§17.5` → `§2.5`; `§23`/`§23.7`/`§23.9` →
*"`ptp-telemetry` [analyze-methodology]"* (and its own mandatory footer, *which neither replaces nor satisfies
this one*).

- [ ] **Step 3: Verify the footer is instantiated, not duplicated**

Run: `grep -n "worse than no report\|never omitted, shortened, or suppressed" skills/ptp-telemetry-report/SKILL.md skills/ptp-telemetry/SKILL.md`

Expected: the report skill states the never-suppressed rule for its own footer and **cites** the
substrate obligation; the shared rationale is not reproduced in two places.

- [ ] **Step 4: Verify all five footer items and the seven Codex rows are present**

Run: `grep -c "^| " skills/ptp-telemetry-report/SKILL.md` and read `§4.3`'s table.

Expected: seven data rows in the Codex table (plus its header), matching the pre-split text row for
row.

- [ ] **Step 5: Stop point.**

---

### Task 5: Move §20 → §5 (write posture and the two empty cases)

**Files:**
- Modify: `skills/ptp-telemetry-report/SKILL.md` (append)
- Read: `skills/ptp-telemetry/SKILL.md:2231-2293`

- [ ] **Step 1: Append §20 as §5**

```markdown
## 5. Write posture, and the two empty cases  *(was `ptp-telemetry` §20)*
```

Preserve exactly, and this is the highest-risk paragraph in the slice:

> **creates no file, modifies no existing file, and deletes only aged raw files.**

together with the *"therefore the phrase 'read-only' is never used for `report` — anywhere, in any
form"* rule, the *"not qualified: 'read-only (except pruning)' is worse than useless, because readers
keep the adjective and drop the parenthesis"* reason, the `status`-deletes-nothing-and-**is**-read-only
contrast, and the `analyze`-does-not-weaken-this paragraph.

Then `§5.2` (the optional `report.md`, keyed on the **resolved** epic, one per epic under
`epic:all`, the keyword stripped before the selector, and the **legacy-id writes nothing and says
so** case with its no-invented-directory rule), `§5.3` (an empty scope is **stated, never zeroed**,
the footer still renders, and the spans-but-no-ledger-run case that is **not** an empty scope), and
`§5.4` (`report` works with collection off, and retention still applies).

Reference edits: the `commands/telemetry.md` mentions in the never-say-read-only list gain
`commands/telemetry-report.md` — **this is an addition of a surface, not a change of rule**, and is
the one place the moved prose grows; `§8` → *"the substrate's `status` methodology"*;
`§21` → `§6`; `§16.2` → `§1.2`; `§16.1` → `§1.1`; `§19` → `§4`; `§5` (the gate ordering) →
*"the substrate's gate-and-failure ordering"*; `§23.8`/`§23.9` → *"`ptp-telemetry` [analyze-methodology]"*.

- [ ] **Step 2: Verify the forbidden adjective**

Run: `grep -n "read-only" skills/ptp-telemetry-report/SKILL.md`

Expected: every hit is either about `status`, about `analyze`, or is the rule **forbidding** the word
for `report`. **Zero** hits describe `report` as read-only.

- [ ] **Step 3: Stop point.**

---

### Task 6: Move §21 → §6 (retention), leaving the config key in the substrate

**Files:**
- Modify: `skills/ptp-telemetry-report/SKILL.md` (append)
- Read: `skills/ptp-telemetry/SKILL.md:2294-2366`

- [ ] **Step 1: Append §21 as §6**

```markdown
## 6. Retention — the one deletion in the telemetry contract  *(was `ptp-telemetry` §21)*
```

The title's scope word is **rebound**: *"the one deletion in this skill"* → *"the one deletion in the
telemetry contract"*, which is both true after the split and unambiguous.

Open by citing — not restating — the substrate's `telemetry.retentionDays` resolution (default 30,
the same forgiving reader as the other telemetry keys), by the title recorded in Task 1.

Preserve: `§6.1`'s **two-condition candidate rule** stated exactly (name parses as `YYYYMMDD.ndjson`,
**and** parsed date **strictly earlier** than `cutoff = today − telemetry.retentionDays` on the
substrate's calendar-date basis) with the *retention of 30 keeps 30 days plus today* consequence and
the never-delete-on-a-guess reason; `§6.2`'s five never-pruned bullets (`runs.ndjson` / `runs.csv` /
`spans.csv`; anything under `_unattributed/`; any other epic's `raw/`; nothing narrower than an epic,
with the story-scoped-report-prunes-its-whole-epic rule; nothing at all outside `report`, with the
no-pipeline-command-prunes rule and the `analyze`-is-covered-by-not-an-exception clause); `§6.3`'s
`export` consequence and the *"'`spans.csv` is never pruned' is true of the pruning step and not of
the store's eventual contents"* distinction with its four documentation sites; and `§6.4`'s
misconfigured-value-prunes-on-the-default rule.

Reference edits: `§1` → *"the substrate's config resolution"*; `§9.7` → *"the substrate's
`YYYYMMDD.ndjson` naming and its calendar-date basis"*; `§12.1`/`§12.2` → *"the substrate's
append-only raw store"* / *"the substrate's global `export`"*; `§17.4` → `§2.4`; `§16.1` → `§1.1`;
`§23`/`§23.8` → *"`ptp-telemetry` [analyze-methodology]"*. `skills/ptp-config/SKILL.md`, `commands/config.md`, and
the README stay cited by path in `§6.3`'s documentation-sites list — **plus this skill**, replacing
"this skill" in its pre-split sense.

- [ ] **Step 2: Verify the key was cited, not duplicated**

Run: `grep -n "retentionDays" skills/ptp-telemetry-report/SKILL.md`

Expected: the key is **used** (cutoff arithmetic, the misconfigured-value rule) and its resolution is
**cited**; the layered-reader definition is not reproduced.

- [ ] **Step 3: Add the skill's own `## Hard rules`**

Move the six report-owned bullets out of `skills/ptp-telemetry/SKILL.md`'s `## Hard rules` into the
new skill's own, retargeted to `§1`–`§6`:

1. `report` never derives a field by subtraction (`§2.0`).
2. Elapsed wall time is a union of intervals, never a sum, never a critical path; `concurrency_factor`
   is never a count of agents and is stated undefined rather than printed (`§2.2`, `§2.3`).
3. `report` reads only the derived files and never `raw/`; `_unattributed/spans.csv` reaches the
   footer count alone (`§2.4`).
4. The `§4` data-quality footer is mandatory (with its `ptp-telemetry-analyze` parenthetical).
5. `report` creates no file, modifies no existing file, and deletes only aged raw files; `report.md`
   only on the literal `write` keyword, stripped before the selector; **the phrase "read-only" is
   never used for `report`, not even qualified** (`§1.2`, `§5.1`, `§5.2`).
6. Pruning is `raw/`-only, reported-epic-only, and `report`-only (`§6`).

Add one bullet of the split's own: **two front doors, one methodology** — `commands/telemetry.md`'s
`report` arm and `commands/telemetry-report.md` both delegate here and **neither parses the `write`
keyword**; the strip happens in `§1.2`, before `ptp-change-selector` sees the argument.

- [ ] **Step 4: Stop point** — the new skill is complete.

---

### Task 7: Create `commands/telemetry-report.md`

**Files:**
- Create: `commands/telemetry-report.md`
- Read: `commands/telemetry.md` (for the house command shape)

**Interfaces:**
- Consumes: `skills/ptp-telemetry-report/SKILL.md` via the Skill tool.
- Produces: the `/ptp:telemetry-report` slash command.

- [ ] **Step 1: Write the frontmatter**

```markdown
---
description: Render the ptp telemetry timing analysis for a scope — aggregate work time and elapsed
  wall time as two never-conflated figures plus concurrency_factor, the phase/agent_role/span_kind
  and tool_class breakdowns, the top-N sinks, the per-iteration review cost, and a mandatory
  data-quality footer. Creates no file, modifies no existing file, and deletes only aged raw files.
  The same methodology `/ptp:telemetry report` runs — one skill, two front doors.
argument-hint: "[write] [selector]   (write is a literal keyword, stripped before the selector; selector is id | epic:XXXX | story:NN | epic:XXXX story:NN | epic:all; omit for every active epic)"
---
```

- [ ] **Step 2: Write the body — four steps and the hard rules**

Body requirements, kept to the thin-wrapper shape the repo uses:

1. Invoke the `ptp-telemetry-report` skill via the Skill tool, passing `$ARGUMENTS` **as the user
   typed it**. Do **not** parse, reorder, strip, or expand anything — the skill owns both the
   `write`-keyword strip and the selector delegation, and **never** hands `write` to the change
   selector.
2. STOP when the skill reports its result — the rendered report, and, when `write` was given, the
   path of the one `report.md` per resolved epic.

Hard rules (short imperative form; the methodology stays in the skill):

- Creates no file, modifies no existing file, and **deletes only aged raw files**. **Never** describe
  it as "read-only", not even qualified — a default invocation prunes the reported epic's `raw/` per
  `telemetry.retentionDays`, irreversibly.
- Writes `<telemetry.root>/<epic>/report.md` — and nothing else — **only** on the literal `write`
  keyword, and that keyword is stripped **before** the remaining argument reaches the selector.
- Adds **no selector grammar** and prunes nothing outside the reported epic's `raw/`.
- Never conflates work time with elapsed time; no field is derived by subtracting component sums from
  wall time; the data-quality footer is **mandatory**.
- **No branch guard, no `openspec validate`, no git write, and no auto-start preamble** — it does not
  use `ptp-run-at-model`, the same exemptions `/ptp:telemetry` holds. *(Stated here because a direct
  invocation no longer sits under the router's blanket statement.)*
- **Identical to `/ptp:telemetry report`.** Both front doors invoke the same skill with the same
  argument string; neither adds behaviour of its own.
- Never restate the skill's contract here.

- [ ] **Step 3: Verify**

Run: `grep -n "read-only" commands/telemetry-report.md`

Expected: exactly the rule forbidding the adjective for `report`; no hit applies it.

- [ ] **Step 4: Stop point.**

---

### Task 8: Rewire the `report` arm of `commands/telemetry.md`

**Files:**
- Modify: `commands/telemetry.md` — the `report` table row, Step 2, and the report hard rules.

- [ ] **Step 1: Rewire Step 2**

Replace Step 2's body so the `report` arm invokes **`ptp-telemetry-report`** (not `ptp-telemetry`),
passing the rest of the argument through **as the user typed it**, and stating that the skill owns
both the `write`-keyword strip and the selector delegation. **Do not add, remove, or renumber any
step** — Step 2 is already the report step; Step 1 (dispatch), Step 3 (analyze), and Step 4 (STOP)
are other slices' and are left untouched.

- [ ] **Step 2: Retarget Step 1's dispatch sentence for `report` only**

Step 1 currently sends every subcommand to `ptp-telemetry`. Amend **only** the `report` arm's target
— the minimal edit that leaves the other six arms byte-identical for the sibling slices rewiring
them.

- [ ] **Step 3: Update the `report` table row**

Keep the row's description; append that it delegates to `ptp-telemetry-report` and is also reachable
directly as `/ptp:telemetry-report`.

- [ ] **Step 4: Trim the report hard rules to pointers**

The four report-owned hard rules stay (the router itself renders text about `report` and must not
call it read-only) but their **rationale** is cut to a citation of `skills/ptp-telemetry-report/SKILL.md`.
The canonical posture sentence stays **verbatim**. Do not touch any `analyze`, `status`, `setup`,
`start`, `stop`, or `export` bullet.

- [ ] **Step 5: Verify no step was renumbered and no sibling arm changed**

Run: `git diff commands/telemetry.md`

Expected: hunks confined to the frontmatter `report` clause (if any), the `report` table row, Step 1's
`report` arm, Step 2, and the report hard rules. **No** hunk touches Step 3, Step 4, or another
subcommand's row or bullet.

- [ ] **Step 6: Stop point.**

---

### Task 9: Replace §§16–21 in the monolith with pointer stubs

**Files:**
- Modify: `skills/ptp-telemetry/SKILL.md:1644-2366` — delete the bodies, keep the six headings.

- [ ] **Step 1: Write the migration block under `## 16.`**

```markdown
## 16. `/ptp:telemetry report` — the analysis methodology

**Moved.** §§16–21 — the whole `/ptp:telemetry report` methodology — now live in
`skills/ptp-telemetry-report/SKILL.md`, split out by `0044_08_telemetry-report-leaf`. Nothing was
changed by the move.

**Number mapping**, so every pre-split reference resolves in one hop. The rule is `n − 15` with the
subsection suffix preserved, so `§17.4` is `§2.4` there and `§21.1` is `§6.1`:

| Was (here) | Now (`ptp-telemetry-report`) | Section |
|---|---|---|
| §16 | §1 | the analysis methodology — selector delegation and the `write`-keyword strip |
| §17 | §2 | the two headline numbers, and the subtraction that is banned |
| §18 | §3 | breakdowns, top-N time sinks, and the per-iteration review view |
| §19 | §4 | the data-quality footer — mandatory, never suppressed |
| §20 | §5 | write posture, and the two empty cases |
| §21 | §6 | retention — the one deletion in the telemetry contract |

`telemetry.retentionDays` itself is resolved **here**, in this skill's config section, unchanged;
only the pruning behaviour moved.
```

- [ ] **Step 2: Reduce §§17–21 to one-line stubs**

Each keeps its heading verbatim and carries a single pointer line naming its new home, e.g.:

```markdown
## 17. The two headline numbers, and the subtraction that is banned

**Moved to `skills/ptp-telemetry-report/SKILL.md` §2** (see the §16 mapping above). Subsection
numbers are preserved after the top-level digit: §17.0–§17.7 are §2.0–§2.7 there.
```

- [ ] **Step 3: Remove the six report-owned `## Hard rules` bullets**

Delete exactly the six bullets Task 6 Step 3 moved, and insert **one** replacement bullet in their
place:

```markdown
- **The whole `report` contract lives in `skills/ptp-telemetry-report/SKILL.md`** — the banned
  `wall − Σllm − Σtool` subtraction, the union-not-a-sum-not-a-critical-path wall time, the
  derived-files-only input rule, the mandatory data-quality footer, the *creates no file, modifies no
  existing file, and deletes only aged raw files* posture with its never-"read-only" prohibition, and
  the `raw/`-only / reported-epic-only / `report`-only pruning rule. Stated there and restated
  nowhere.
```

Do **not** touch the neighbouring `analyze` bullets — `0044_07` is moving them.

- [ ] **Step 4: Verify no renumbering and no collateral deletion**

Run: `grep -n "^## " skills/ptp-telemetry/SKILL.md`

Expected: `## 16.` through `## 21.` still present as stubs; `## 22.` and `## 23.` still carry those
numbers; `## Purpose`, `## 1.`–`## 15.`, and `## Hard rules` unchanged.

Run: `grep -c "" skills/ptp-telemetry/SKILL.md`

Expected: roughly 2,750 lines — down ~700 from 3,459.

- [ ] **Step 5: Stop point.**

---

### Task 10: Verification against the success criteria

**Files:**
- Read: all four touched paths.

- [ ] **Step 1: Both front doors, one behaviour**

Read `commands/telemetry.md` Step 2 and `commands/telemetry-report.md` Step 1 side by side. Confirm
both invoke `ptp-telemetry-report` with the raw argument and **neither** parses `write`.

- [ ] **Step 2: The forbidden adjective**

Run: `grep -rn "read-only" commands/telemetry.md commands/telemetry-report.md skills/ptp-telemetry-report/SKILL.md`

Expected: every hit is about `status`, about `analyze`, or is the prohibition itself.

- [ ] **Step 3: The canonical posture sentence**

Run: `grep -rn "creates no file, modifies no existing file, and deletes only aged raw files" commands/telemetry.md commands/telemetry-report.md skills/ptp-telemetry-report/SKILL.md`

Expected: present in all three.

- [ ] **Step 4: No stale outbound section numbers**

Run: `grep -nE "§[0-9]+" skills/ptp-telemetry-report/SKILL.md | grep -vE "§[1-6]([.][0-9]+)?\b"`

Expected: hits only inside the six heading annotations and the provenance block (which name §16–§21
deliberately) and the `ptp-change-selector` citations (a file this epic does not touch).

- [ ] **Step 5: Invariants preserved**

Read and compare against the pre-split text (`git show HEAD:skills/ptp-telemetry/SKILL.md`): the
banned-invariant block, the wall-time union formula with both interval sets, the seven-row Codex
footer table, the three `N = 10` lists, the `(unclassified)` rule, and the two-condition pruning
candidate rule.

- [ ] **Step 6: Blast radius**

Run: `git diff HEAD --name-only`

Expected (via `git status --short`, which unlike `git diff` shows the new untracked files) six paths: `commands/telemetry.md`, `commands/telemetry-report.md`,
`skills/ptp-telemetry/SKILL.md`, `skills/ptp-telemetry-report/SKILL.md`. **Not** `README.md`, **not**
either `.claude-plugin/*.json`, **not** `skills/ptp-change-selector/SKILL.md`, **not** anything under
`scripts/`. The change folder does not appear because `/openspec/` is gitignored in this repo — so
the spec delta's presence is confirmed by **reading the file**, never by the diff.

- [ ] **Step 7: Validate**

Run: `npx -y openspec validate 0044_08_telemetry-report-leaf --strict`

Expected: passes.

- [ ] **Step 8: Stop.** Do not commit; this repo's standing instruction is never to auto-commit.

---

## Rollback plan

Every edit is markdown and additive-or-move. To roll back:
`git checkout HEAD -- commands/telemetry.md skills/ptp-telemetry/SKILL.md` and delete
`commands/telemetry-report.md` and `skills/ptp-telemetry-report/`. Nothing executable changes, no
telemetry data is touched, and no migration exists to reverse.

## Test plan

This repository has **no test framework**. The test plan is the verification task above: greps whose
expected output is stated, side-by-side reads against `git show HEAD:` for the six invariant blocks,
a blast-radius diff, and `openspec validate --strict`. The genuine functional check — that
`/ptp:telemetry report` and `/ptp:telemetry-report` behave identically — is structural: both are thin
wrappers over one skill and neither parses anything.
