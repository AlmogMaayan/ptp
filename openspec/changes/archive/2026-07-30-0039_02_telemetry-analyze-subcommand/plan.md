# `/ptp:telemetry analyze` front door — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:executing-plans` (or ptp's
> `/ptp:apply`, which carries the same discipline) to implement this plan task by task. Steps use
> checkbox syntax for tracking. `tasks.md` is the checkbox surface; **this file carries the exact
> final text** for every prose edit — consult it rather than reconstructing wording. The **one
> deliberate exception** is Task 5 Step 4's version-history row and version value, shared with
> `0039_01` under a single lockstep bump and therefore governed there by a rule rather than by
> pinned text.

**Goal:** Expose `0039_01`'s analysis engine as the seventh `/ptp:telemetry` subcommand, `analyze`,
with its own posture and selector rules, without touching `report`.

**Architecture:** Pure prose + dispatch. `commands/telemetry.md` gains a subcommand name in five
places (frontmatter `description`, `argument-hint`, framing prose, table, Step 1) plus three hard
rules and one corrected enumeration. `skills/ptp-telemetry/SKILL.md` gains one appended posture
subsection inside the analyze section `0039_01` adds, plus two appended `## Hard rules` bullets.
`README.md` gains a subcommand-list entry, a bullet, and one new subsection. No executable code is
written or modified by this slice.

**Tech Stack:** Markdown (Claude Code plugin command + skill contracts), OpenSpec, JSON plugin
manifests.

## Global Constraints

Every task's requirements implicitly include these.

- **This slice depends on `0039_01_telemetry-analyze-engine` and applies AFTER it.** Task 1 is a
  hard gate on that.
- **No test framework exists in this repo** — no `package.json`, no runner. Verification is by
  `grep` / read, spelled out per step.
- **Do not commit.** The user's standing instruction: nothing is committed without an explicit
  request. Leave the edits in the working tree for review.
- **Every verification diff is `git diff HEAD …`, and `/openspec/` is gitignored.** `git diff HEAD`
  rather than bare `git diff` so a staged working tree does not blank the check. And because
  `.gitignore` ignores `/openspec/`, **git can never witness** the change folder or
  `openspec/specs/analyze/spec.md` — so "it did not appear in the diff" proves nothing about either.
  The `openspec/specs/analyze/spec.md`-is-unmodified check is by **direct read**, never by diff.
- **Additive, append-only edits to `skills/ptp-telemetry/SKILL.md`.** Never renumber an existing
  section; never reflow an untouched paragraph.
- **Never write a section *number* for `0039_01`'s analyze section.** Its number is not predictable
  (the Codex layer is already §22). Every **cross-reference** names it by title. This does not
  govern the appended subsection's **own** heading number — Task 4 resolves that against the file at
  apply time, so `skills/ptp-telemetry/SKILL.md`'s universal `### <N>.<k>` convention holds.
- **Never edit `skills/ptp-telemetry/SKILL.md`'s frontmatter `description`** — that string's analyze
  clause belongs to `0039_01`.
- **Never edit `skills/ptp-change-selector/SKILL.md`.** Its §Role B sentence stays true unedited;
  leaving it alone is the outcome, not an oversight.
- **Never edit `report`'s argument parsing, output, or invariants** (§§16–21), and never edit
  `openspec/specs/analyze/spec.md`.
- **The exact posture sentence for `analyze` is:** *creates no file, modifies no existing file, and
  deletes nothing.* Never "deletes only aged raw files" (that is `report`'s), never shortened.
- **`report` is still never called "read-only", in any form.** `analyze` and `status` may be.

---

## File structure

| File | Responsibility after this slice |
|---|---|
| `commands/telemetry.md` | Thin front door; dispatches seven subcommands; states `analyze`'s posture, selector posture, and the `/ptp:analyze` name collision as hard rules |
| `skills/ptp-telemetry/SKILL.md` | Adds one *Dispatch and selector posture* subsection to the analyze section and two `## Hard rules` bullets — the normative home of the divergence rationale and the by-reference invariant inheritance |
| `README.md` | User-facing catalog entry, subcommand bullet, and a dedicated `analyze` subsection; version history entry |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | Version in lockstep |
| `openspec/changes/0039_02_.../specs/telemetry/spec.md` | Five ADDED requirements |
| `openspec/changes/0039_02_.../specs/plugin-docs/spec.md` | One ADDED requirement |

---

### Task 1: Dependency gate

**Files:** none modified.

- [ ] **Step 1: Verify the engine exists**

Run: `ls scripts/ptp-telemetry-analyze.js`
Expected: the file exists. If it does not, **STOP** — `0039_01` has not landed and every reference
this slice writes would dangle.

- [ ] **Step 2: Locate the analyze section in the skill**

Run: `grep -n "analyze" skills/ptp-telemetry/SKILL.md | head -40`
Expected: `0039_01`'s analyze methodology section is present. **Record its heading text verbatim**
— Task 4 appends a subsection immediately after that section's last line, and every cross-reference
this slice writes names it by that title, never by number.

- [ ] **Step 3: Confirm `report` is untouched territory**

Run: `grep -n "^## 1[6-9]\.\|^## 2[01]\." skills/ptp-telemetry/SKILL.md`
Expected: §§16–21 present and unrenumbered. These are read-only for this slice.

---

### Task 2: `commands/telemetry.md` — frontmatter

**Files:** Modify `commands/telemetry.md:2-3`

- [ ] **Step 1: Insert the `analyze` clause into `description`**

In line 2, immediately after the `report` clause's closing `deleting only aged raw files;` insert:

```
 `analyze` (read-only) renders the de-nested LLM-vs-tools work breakdown store-wide over the raw store — leaf work, the inside-subagent vs main-agent split, token burn by model, tool work by tool_name, bash-by-command, and a mandatory data-quality footer — taking no selector, creating no file, modifying no existing file, and deleting nothing;
```

- [ ] **Step 2: Rewrite `argument-hint` (line 3) to exactly**

```
argument-hint: "status | report [write] [selector] | analyze | setup | start | stop | export   (analyze takes no selector; export takes no flag and no argument)"
```

The `export` parenthetical is **kept verbatim** — it restates a hard rule and must not be diluted
into a shared clause.

- [ ] **Step 3: Verify**

Run: `head -3 commands/telemetry.md`
Expected: `analyze` appears in both the description and the hint; `export takes no flag and no
argument` is still present word for word.

---

### Task 3: `commands/telemetry.md` — body, table, dispatch, hard rules

**Files:** Modify `commands/telemetry.md` (framing prose ~line 7, table ~lines 9–16, Steps ~25–35,
Hard rules ~37–88)

- [ ] **Step 1: six → seven**

Replace `exactly six subcommands:` with `exactly seven subcommands:`.

- [ ] **Step 2: Add the table row immediately after the `report` row**

```
| `analyze` | **Read-only.** Renders the de-nested LLM-vs-tools work breakdown — leaf work, the inside-subagent vs main-agent split, token burn by model, tool work by `tool_name`, bash-by-command, and a mandatory data-quality footer — by running the bundled analysis engine over the **raw** store, **store-wide including `_unattributed`**. **Takes no selector.** **Creates no file, modifies no existing file, and deletes nothing.** |
```

- [ ] **Step 3: Add `analyze` to the Step-1 enumeration**

In Step 1, replace

```
one of `status`, `report`, `setup`, `start`, `stop`, `export`
```

with

```
one of `status`, `report`, `analyze`, `setup`, `start`, `stop`, `export`
```

This is the **only functional edit in the slice**. Without it `analyze` falls through to *"report
any other subcommand as unsupported without writing anything."*

- [ ] **Step 4: Insert a new Step 3 after the existing Step 2, and renumber the old Step 3 to 4**

```
3. For `analyze`, pass the rest of the argument through **as the user typed it** — but it is **not a
   selector**. The skill owns analyze's flag handling; nothing from an `analyze` invocation is ever
   handed to `ptp-change-selector`, and `write` carries no meaning here. An argument that is not one
   of the analysis engine's explicit non-selector flags is reported as unsupported **without writing
   anything**, exactly as an unsupported subcommand is.
```

- [ ] **Step 5: Extend the STOP step's terminal-state list**

In the (now) Step 4, after the `report` clause, insert:

```
the rendered `analyze` breakdown (which names no written path, because it writes none),
```

- [ ] **Step 6: Correct the existing selector enumeration in the hard rules**

In the *"No branch guard, no `openspec validate`, no git write"* bullet, replace

```
`status`, `setup`, `start`, `stop`, and `export` take no selector at all.
```

with

```
`status`, `analyze`, `setup`, `start`, `stop`, and `export` take no selector at all.
```

This keeps an existing rule **true**; it is not a new exemption.

- [ ] **Step 7: Add three hard rules immediately after the `report`-posture rules**

```
- **`analyze` creates no file, modifies no existing file, and deletes nothing.** The third clause is
  worded deliberately against `report`'s: `report` "deletes only aged raw files" because a default
  invocation prunes irreversibly, while `analyze` performs **no deletion of any kind**, triggers no
  retention pass, and writes no `analyze.md`. `analyze` **may** be called read-only — exactly as
  `status` may and `report` may not. The three postures are worded differently because they
  genuinely differ.
- **`analyze` takes no selector and adds no grammar.** It is **store-wide over the raw store,
  `_unattributed` included** — optionally narrowed by day or session through explicit
  **non-selector** flags the skill defines — and is **never** delegated to `ptp-change-selector`. It
  reads `raw/`, which `report` may never do; `export` reads it too, as the global re-derivation path
  rather than an analysis one, so the property `analyze` holds alone is being an **analysis** over
  `raw/`. `report` therefore remains the **one** `/ptp:telemetry` subcommand that resolves a change
  selector.
- **`/ptp:telemetry analyze` is not `/ptp:analyze`.** The names collide and nothing else does:
  `/ptp:analyze` is the read-only investigation command that writes an analysis doc into a change
  folder, specced by the **`analyze`** capability; `/ptp:telemetry analyze` renders a telemetry work
  breakdown and is specced by the **`telemetry`** capability. Never route one to the other, and never
  file a change against the wrong capability because of the shared word.
```

- [ ] **Step 8: Verify**

Run: `grep -n "six\|analyze" commands/telemetry.md`
Expected: no occurrence of "six" remains; `analyze` appears in the frontmatter, the prose count, the
table, Step 1, the new Step 3, the STOP list, the selector enumeration, and the three new rules.

Run: `grep -c "read-only" commands/telemetry.md` and read each hit.
Expected: no hit applies the phrase to `report`.

---

### Task 4: `skills/ptp-telemetry/SKILL.md` — the posture subsection

**Files:** Modify `skills/ptp-telemetry/SKILL.md` (append inside the analyze section located in
Task 1 Step 2; append two bullets to `## Hard rules`)

- [ ] **Step 1: Append this subsection as the analyze section's last subsection**

**Heading numbering.** Every `###` subsection in `skills/ptp-telemetry/SKILL.md` is numbered
`### <N>.<k> <title>` — there is not one unnumbered exception in the file — so this subsection takes
the **next free `<N>.<k>` under the analyze section**, with `<N>` read from the section located in
Task 1 Step 2. Do **not** paste the bare heading below verbatim; substitute the resolved number and
keep the title *Dispatch and selector posture* exactly. Resolving the heading's own number against
the file is not a breach of the reference-by-title constraint — that constraint governs the
**cross-references** this slice writes (which still name the section by title, never by number) and
forbids this plan from predicting the number, which it does not.

```markdown
### <N>.<k> Dispatch and selector posture

`analyze` is the **seventh** `/ptp:telemetry` subcommand (`commands/telemetry.md`), dispatched by
name exactly as `status`, `report`, `setup`, `start`, `stop`, and `export` are. It is **not** a mode
of `report`, and the reason is three structural divergences from `report`'s own stated invariants —
each of which a mode would have to break:

1. **Inputs.** `analyze` reads the **raw** store, because the bash-by-command table needs
   `bash_command`, one of §10.5's exactly three **raw-only** fields, which deliberately has **no CSV
   column**. §17.4 forbids `report` from **ever** reading `raw/`, and says why it is a rule rather
   than a preference: pruning bounds `raw/` immediately while `spans.csv` only catches up at the next
   `export`, so a reader mixing them would report a different past depending on when it ran.
2. **Blast radius.** `analyze` deletes nothing. A **default** `report` prunes the reported epic's
   `raw/` irreversibly (§21) — which is precisely why §20.1 forbids ever calling `report` read-only,
   even qualified.
3. **Scope.** `analyze` is store-wide over the raw store, `_unattributed`
   **included**. `report` is per-epic — its store path is keyed on the resolved epic — and §17.4 bars
   every `_unattributed` record from every body figure. A `report` mode obeying `report`'s scoping
   rule would render empty tables against a store whose rows are entirely `_unattributed`, which is
   the observed state of a store where the ledger join has not attributed anything.

**A shared executable core is not available**, and that is a fact about `report` rather than a choice
made here: `report` has **no executable implementation at all** — §§16–21 are model-executed prose,
and `scripts/ptp-otel-sink.js` implements the receiver, `export`, `setup`, and the lifecycle but no
reporting. The sharing is therefore at the **invariant** level, and it is **BY REFERENCE**: `analyze`
inherits **never conflate work time with elapsed time** (§17.1, §17.2), the **BANNED**
`wall − Σllm − Σtool` subtraction (§17.0), and the **mandatory, never-suppressed** data-quality
footer (§19) **by citing them, and restates none of them.** A later correction to any of the three
therefore corrects `analyze` with no second edit — the same single-source posture this skill already
holds for the record shape, the `run_id` rule, and the mapping tables.

**SELECTOR POSTURE — `analyze` takes no selector of any kind.**

- **No selector grammar**: no `epic:` form, no `story:` form, no bare change id, no new prefix, no
  new token. It adds nothing to any grammar and reserves nothing.
- **Store-wide over the raw store, `_unattributed` included.** This is the deliberate inverse of
  §17.4's rule for `report`, and it is scoped to `analyze` **alone**: §17.4 is **unchanged**, and no
  `_unattributed` record reaches any `report` body figure as a consequence of this section.
- **Optionally narrowed by day or session through explicit non-selector flags** — the analysis
  engine's own flags, never change-selector grammar. Narrowing by day or session narrows by *when
  the work happened*, not by *which change it belonged to*, which is exactly why the change selector
  has nothing to resolve here.
- **Explicitly NOT delegated to `ptp-change-selector`.** Nothing from an `analyze` invocation ever
  reaches that skill. An argument that is not one of the engine's explicit non-selector flags is
  reported as unsupported **without writing anything** — never guessed at, and never resolved as a
  selector.

The consequence, stated because it is the property this posture exists to preserve: **`report`
remains the one and only `/ptp:telemetry` subcommand that resolves a change selector.**
`skills/ptp-change-selector/SKILL.md` §Role B already records that the other `/ptp:telemetry`
subcommands take no selector, and that sentence stays **true and unedited** with a seventh
non-selector subcommand — this change edits that skill **not at all**.

**Write posture, worded against `report`'s deliberately:**

| Subcommand | Posture |
|---|---|
| `status` | **read-only** — deletes nothing (§8) |
| `report` | **creates no file, modifies no existing file, and deletes only aged raw files** (§20.1) |
| `analyze` | **creates no file, modifies no existing file, and deletes nothing** |

`analyze` reuses `report`'s first two clauses and **contrasts on the third**, the same way §20.1
already words `status` differently from `report` because the two genuinely differ. `analyze` **may**
be called read-only; `report` may not, not even qualified. `analyze` triggers **no** retention pass:
§21's pruning remains `report`-only, and a seventh subcommand does not become a second deletion site.

**No `write` keyword and no `analyze.md` — deferred, with the reason.** `report write` writes
`<telemetry.root>/<epic>/report.md`, a path **keyed on the resolved epic** (§20.2). `analyze`
resolves no epic, so there is no such path to key on, and every candidate
(`<telemetry.root>/analyze.md`, an `_unattributed/` file, a per-day file) is an invention that has
not been chosen. Until it is, `analyze` prints to the session and writes nowhere. This is a
**deferral with a stated reason**, not an omission.

**The name collision with `/ptp:analyze`, stated so the two are never conflated.** `/ptp:analyze` is
the read-only *investigation* command that writes an analysis doc into a change folder, specced by
the **`analyze`** capability. `/ptp:telemetry analyze` renders a telemetry work breakdown and is
specced by the **`telemetry`** capability. They collide by name and nothing else — not a front
door, not an input, not an output, not a capability.
```

- [ ] **Step 2: Append two bullets to the end of `## Hard rules`**

```markdown
- **`analyze` creates no file, modifies no existing file, and deletes nothing** — it triggers no
  retention pass, writes no `analyze.md`, and (unlike `report`) **may** be called read-only. It reads
  `raw/` — the only subcommand that *analyses* it, `export` being the global re-derivation that also
  reads it — and §17.4's bar on `report` reading it is unchanged.
- **`analyze` takes no selector and resolves none.** Store-wide over the raw store, `_unattributed`
  included, narrowed only by explicit non-selector flags, and never delegated to
  `ptp-change-selector` — so **`report` remains the only `/ptp:telemetry` subcommand that resolves a
  change selector.** `analyze` inherits §17.0's banned subtraction, §17.1/§17.2's never-conflated
  figures, and §19's mandatory footer **by reference** and restates none of them.
```

- [ ] **Step 3: Verify no renumbering and no frontmatter edit**

Run: `git diff HEAD --unified=0 skills/ptp-telemetry/SKILL.md | grep -c "^@@"`
Expected: **exactly `2`** — one hunk at the analyze section's end, one at the end of `## Hard rules`.
Read both to confirm the locations. `--stat` is **not** sufficient here: it reports one aggregate
line count for the whole file, so a stray third edit anywhere in the 2,759 lines would pass it.

Run: `git diff HEAD skills/ptp-telemetry/SKILL.md | grep "^-[^-]" | head`
Expected: **no output at all** — the edits are purely additive. The `[^-]` matters: a bare
`grep "^-"` also matches the diff's own `--- a/skills/ptp-telemetry/SKILL.md` header, which would
show a hit on every run and make "no removed line" unreadable. Confirm in particular that **line 3
(the frontmatter `description`) is untouched**.

---

### Task 5: `README.md`

**Files:** Modify `README.md` (telemetry subcommand list ~581, the subcommand bullets ~585–610, a
new subsection before `#### Retention` ~694, version history ~1039)

- [ ] **Step 1: Update the catalog line**

Replace

```
**`/ptp:telemetry <status | report | setup | start | stop | export>`**
```

with

```
**`/ptp:telemetry <status | report | analyze | setup | start | stop | export>`**
```

- [ ] **Step 2: Add a bullet immediately after the `report` bullet**

```markdown
- **`analyze`** — **read-only**, and the only telemetry subcommand that *analyses* the **raw** store
  (`export` reads it too, to re-derive the CSVs; `report` may never read it at all). Runs
  the bundled analysis engine over the whole store (`_unattributed` included) and prints the
  de-nested work breakdown: leaf work split LLM-vs-tools, inside-subagent vs main-agent, token burn
  by model, tool work by `tool_name`, bash work by command, and a mandatory data-quality footer.
  **Takes no selector** — narrowing, where offered, is by explicit day/session flags, never by the
  change grammar. It **creates no file, modifies no existing file, and deletes nothing**. Not to be
  confused with **`/ptp:analyze`**, the unrelated read-only investigation command.
```

- [ ] **Step 3: Add a subsection immediately before `#### Retention`**

```markdown
#### `/ptp:telemetry analyze` — the de-nested work breakdown

```
/ptp:telemetry analyze                     # the whole store, every day it holds
```

`analyze` answers a different question from `report`. `report` asks *"where did this epic's time
go?"*; `analyze` asks *"across everything recorded, how does de-nested leaf work divide between the
model thinking and tools running?"* Note what that is **not**: it is not a share of the wall clock.
LLM and tool spans overlap, so their totals can exceed elapsed time and are never a partition of it —
`analyze` inherits that never-conflate rule from the report layer rather than restating it. It runs
the bundled analysis engine and
prints six things: the **leaf-work split** (LLM versus tools, with wrapper spans excluded so a
parent's duration is never counted alongside its children's), the **inside-subagent versus
main-agent** split, **token burn by model**, **tool work by `tool_name`**, **bash work by command**,
and a **mandatory data-quality footer**.

**It is a subcommand, not a `report` mode**, for three reasons that are structural rather than
stylistic:

1. **It reads the raw store.** The bash-by-command table needs the raw-only `bash_command` field,
   which has no `spans.csv` column at all — and `report` is barred from ever reading `raw/`, because
   pruning bounds the raw store immediately while the CSV only catches up at the next `export`.
2. **It deletes nothing**, whereas a default `report` prunes irreversibly.
3. **It is store-wide and includes `_unattributed`**, whereas `report` is per-epic and keeps every
   `_unattributed` row out of every body figure. On a store where the ledger join has attributed
   nothing — every row `_unattributed` — an epic-scoped analysis would return nothing at all.

**Posture:** *creates no file, modifies no existing file, and **deletes nothing***. The third clause
is deliberately the opposite of `report`'s. `analyze` **may** be called read-only; `report` may not.
It takes **no selector**, resolves none, and adds nothing to the change grammar — `report` remains
the only `/ptp:telemetry` subcommand that resolves a selector. There is **no `write` keyword and no
`analyze.md`**: `report`'s file path is keyed on a resolved epic and `analyze` resolves none, so the
write is deliberately deferred rather than given an invented path.

It inherits the report layer's invariants **by reference** — work time and elapsed time are never
conflated, `wall − llm − tool` remains banned, and the data-quality footer is never suppressed —
rather than restating them, so a correction there applies here automatically.

**Not `/ptp:analyze`.** The two collide by name and by nothing else. `/ptp:analyze` is the unrelated
read-only *investigation* command: its own front door, its input is the codebase or a question, its
output is an analysis doc **written into a change folder**, and it is specified by the **`analyze`**
capability. `/ptp:telemetry analyze` is a subcommand of `/ptp:telemetry`, its input is the telemetry
raw store, its output is a breakdown **printed to the session** and it writes nothing, and it is
specified by the **`telemetry`** capability.
```

- [ ] **Step 4: Version history + lockstep**

**This is the one step whose exact text this plan deliberately does NOT pin**, and the reason is
structural rather than an omission: the version-history row and the version value are **shared with
`0039_01` under a single lockstep bump** (both slices ship together), so neither is knowable from
inside this slice. Pinning a value here would either collide with `0039_01`'s bump or silently
overwrite it.

The rule instead:

- If `0039_01` has already added a `0039` version-history row and bumped the manifests (it applies
  first), **extend that row** to also name the `analyze` **subcommand** — do **not** add a second row
  and do **not** bump again.
- If it has not, add one row covering both slices and perform one lockstep bump.
- Either way the row must name the seventh subcommand, its deletes-nothing posture, and its
  no-selector posture, and `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` must
  declare the **same** version.

Run: `grep -n '"version"' .claude-plugin/plugin.json .claude-plugin/marketplace.json`
Expected: identical values.

- [ ] **Step 5: Verify**

Four **separate** checks — a single `grep -n "telemetry analyze" README.md` matches only the new
subsection heading, because the catalog line reads `<status | report | analyze | …>`, the bullet
opens `**analyze**`, and the collision note names `/ptp:analyze`. None of the three contains that
contiguous string, so one grep would look like three missing edits.

Run: `grep -n "report | analyze" README.md` → the catalog line.
Run: `grep -n '^- \*\*`analyze`\*\*' README.md` → the subcommand bullet.
Run: `grep -n "^#### .*telemetry analyze" README.md` → the new subsection heading.
Run: `grep -n "Not `/ptp:analyze`" README.md` → the collision note; **read** it and confirm it names
both front doors, both inputs, both outputs, and both capabilities (`analyze` vs `telemetry`).

Run: `grep -n "read-only" README.md | sed -n '1,40p'` and read each hit near the telemetry section.
Expected: none of them applies to `report`.

---

### Task 6: Verification sweep

**Files:** none modified.

- [ ] **Step 1: Dispatch check**

Read `commands/telemetry.md` Step 1 and confirm `analyze` is enumerated, so an `analyze` invocation
cannot reach the unsupported-subcommand path.

- [ ] **Step 2: Posture-wording check**

Run: `grep -rn "deletes nothing" commands/telemetry.md skills/ptp-telemetry/SKILL.md README.md`
Expected: `analyze`'s posture sentence in all three, and every hit **about `analyze`** is the third
clause of *creates no file, modifies no existing file, and deletes nothing*. One further hit is
expected and correct — the `status` row of the posture-contrast table this task adds to the skill
(*"**read-only** — deletes nothing (§8)"*), which is about `status`, not `analyze`.

Run: `grep -rn "deletes only aged raw files" commands/telemetry.md skills/ptp-telemetry/SKILL.md README.md`
Expected: every hit is about `report`, none about `analyze`.

- [ ] **Step 3: No-restatement check**

Confirm the appended skill subsection **cites** §17.0 / §17.1 / §17.2 / §19 and does not restate
their content — no §17.1/§17.2 computation formula or span-kind grouping, no §17.0 non-disjointness
argument, no §19 footer item list, no §§17–19 table. **Naming the banned expression
`wall − Σllm − Σtool` is expected and correct**: it identifies the invariant, which §17.0 itself puts
in its heading (`wall − llm − tool`) and in its opening sentence (the sigma form) — see `design.md`
§3. The test is whether stripping the citations leaves any instruction on *how* to compute or *what*
to print — it must not.

- [ ] **Step 4: Untouched-surface check**

Run: `git diff HEAD --name-only`
Expected: **exactly five** paths — `commands/telemetry.md`, `skills/ptp-telemetry/SKILL.md`,
`README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`. **Not**
`skills/ptp-change-selector/SKILL.md`, **not** anything under `scripts/`. The change folder is
**absent by design**: `/openspec/` is gitignored, so git never reports it.

Then, separately — and **not** by diff, because git cannot see the path either: **read**
`openspec/specs/analyze/spec.md` and confirm it still holds exactly its three pre-existing
requirements (*Analysis doc is written into the appropriate change folder*; *Hard rules permit a
doc-only change-folder write and §4 allocation*; *Analyze is a sanctioned limited producer in
`ptp-change-selector`*) and nothing telemetry-related. A `git diff` check here would pass whether or
not the file had been edited, which is exactly the failure this step exists to catch.

Run: `git diff HEAD skills/ptp-telemetry/SKILL.md | grep -n "^[-+].*§1[6-9]\|^[-+].*§2[01]"`
Expected: only added lines that *cite* those sections; no removed line from §§16–21.

- [ ] **Step 5: OpenSpec validation**

Run: `npx -y openspec validate 0039_02_telemetry-analyze-subcommand --strict`
Expected: passes.

---

## Self-review

**Spec coverage.** Every brainstorm success criterion maps to a task: (1) Task 3 Step 3; (2) Tasks 2
and 3; (3) Tasks 3/4/5 posture text + Task 6 Step 2; (4) Task 3 Steps 6–7 and Task 4 Step 1; (5)
Task 4 Step 1 and Task 6 Step 3; (6) Task 6 Step 4; (7) Task 3 Step 7, Task 4 Step 1, Task 5 Step 3;
(8) Task 4 Step 1 and Task 5 Step 3; (9) Task 6 Step 5.

**Placeholder scan.** No "TBD"/"TODO"/"similar to Task N". Every prose edit carries its final text,
with **one stated exception** — Task 5 Step 4's version-history row and version value, which are
shared with `0039_01` under a single lockstep bump and are therefore governed by a rule rather than
pinned text. That is recorded as a deliberate exception, not left as a gap.

**Consistency.** The posture sentence, the selector-posture bullets, and the collision note use the
same wording in all three files; the table row and the README bullet enumerate the same six engine
outputs in the same order.
