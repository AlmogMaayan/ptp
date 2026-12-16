# Brainstorm — 0039_02_telemetry-analyze-subcommand

**Mode:** autonomous (run from `/ptp:plan` inside `/ptp:plan-multiple` beat 3). No clarifying
questions were asked; every ambiguity is resolved here and recorded under *Assumptions*.

**Scope:** this slice only — the **front door**. The analysis engine
(`scripts/ptp-telemetry-analyze.js`) and its methodology section in `skills/ptp-telemetry/SKILL.md`
belong to `0039_01_telemetry-analyze-engine` and are treated here as **given**.

---

## Context

`/ptp:telemetry` (`commands/telemetry.md`, 88 lines) is a thin front door over
`skills/ptp-telemetry/SKILL.md` (2,759 lines). Today the command states, in prose and in a
six-row table, that it accepts **"exactly six subcommands"**: `status`, `report`, `setup`, `start`,
`stop`, `export`. Its Step 1 enumerates that same set and instructs the model to
*"report any other subcommand as unsupported without writing anything."*

`0039_01` ships a dependency-free Node engine, invoked
`node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>`, that renders six outputs — the
leaf-work split, the inside-subagent vs main-agent split, token burn by model, tool work by
`tool_name`, bash-by-command, and a mandatory data-quality footer — under a wrapper-span-exclusion
invariant, timestamp-containment nesting detection, and raw-NDJSON-preferred source selection.

Nothing invokes it. Today a user would have to know the script path and type a `node` command by
hand, which is exactly the "predefined analysis code" this epic exists to remove. The gap is the
front door: one subcommand name, one table row, one Step-1 list entry, and the posture rules that
keep it from being confused with `report`.

**Grounding observation (measured, not assumed).** This repo's store today is:

```
openspec/telemetry/
  _unattributed/
    raw/20260729.ndjson
    spans.csv            (1,899 lines = 1 header + 1,898 rows)
```

There is **no epic directory at all**. Every row's `epic`, `change_id`, `command`, `phase`,
`agent_role`, `agent_label`, `cli`, and `run_id` columns are **empty**, and every row carries
`unattributed:no-containing-window` in `notes`. That measurement is what makes the third divergence
below a fact rather than a theory: an epic-scoped analysis of this store returns **nothing at all**.

---

## The question this brainstorm answers

The user asked for `/ptp:telemetry analyze`. The obvious cheaper alternative is to fold the engine
into `report` as a mode (`report analyze`, or a flag). So: **does `analyze` deserve to be a
subcommand of its own, or is it a mode of `report`?**

---

## Options considered

### Option A — a seventh subcommand, `analyze` *(recommended, chosen)*

`/ptp:telemetry analyze` joins the enumerated set. `report` is not touched at all — not its argument
parsing, not its output, not its invariants.

- **Pros.** It is literally what the user asked for. It keeps `report`'s three stated invariants
  intact (below). It makes the divergences visible in the surface rather than hidden behind a mode
  flag. It costs one table row, one list entry, and two hard rules.
- **Cons.** The front door grows from six to seven subcommands, and "exactly six" prose has to be
  rewritten in three places (command frontmatter, command body, README). The word `analyze` collides
  by name with the unrelated `/ptp:analyze` command and its `analyze` spec capability.
- **Risk / reversibility.** Low and fully reversible: the whole slice is prose plus one dispatch
  entry. Nothing executable changes; nothing is deleted.

### Option B — a `report` mode (`report analyze`, or `report --analyze`)

- **Pros.** No growth in the subcommand set. One dispatch site.
- **Cons — three of them are structural, and each one breaks a rule `report` states about itself:**

  1. **Inputs.** `analyze`'s bash-by-command table needs `bash_command`, which §10.5 defines as one
     of exactly three **raw-only** fields — it has **no CSV column**, deliberately. So `analyze`
     must read `raw/`. §17.4 states, as a *rule and not a preference*, that `report` reads
     `spans.csv` and `runs.ndjson` and **never `raw/`** — because pruning bounds `raw/` immediately
     while `spans.csv` only catches up at the next `export`, so a reader mixing them "would report a
     different past depending on when it ran". A mode that reads `raw/` is not a mode of a command
     that may never read `raw/`.
  2. **Blast radius.** A **default** `report` prunes the reported epic's `raw/` irreversibly (§21),
     which is why the skill forbids ever calling it "read-only", even qualified (§20.1). `analyze`
     deletes nothing. Two postures cannot be carried by one command without the safe one inheriting
     the dangerous one's warning label — and §20.1's whole point is that readers keep an adjective
     and drop the parenthesis.
  3. **Scope.** `report` is **per-epic**: the store path `<telemetry.root>/<epic>/` is keyed on the
     resolved epic, and §17.4 bars every `_unattributed` row from every body figure. `analyze` is
     **store-wide and day-scoped**, and — per the measurement above — the only data that exists in
     this store *is* `_unattributed`. A `report` mode obeying `report`'s scoping rule would render
     six empty tables against a store holding 1,898 rows.

  A fourth, softer objection: the two would have to share an argument parser, and `report`'s parser
  has a *stated* one-token reservation (`write`, §16.2) whose whole justification is that the
  selector "never receives a token it does not define". Adding a second reserved token to satisfy a
  mode would erode the one property that reservation was written to protect.
- **Verdict.** Rejected. Not on taste — on three of `report`'s own written invariants.

### Option C — a separate top-level command (`/ptp:telemetry-analyze`)

- **Pros.** Total isolation from `report`. No six→seven prose edit.
- **Cons.** A second front door onto the same store, duplicating config resolution, the store layout
  reference, and the branch-guard/auto-start exemptions that `/ptp:telemetry` already states once. It
  also breaks the pattern every other store operation follows (`status`, `setup`, `start`, `stop`,
  `export` are all subcommands, not commands), and it worsens the `/ptp:analyze` name collision by
  putting `analyze` in a *command* name rather than an argument position.
- **Verdict.** Rejected. The isolation it buys is already free under Option A, and it costs a
  duplicated front door.

---

## The chosen design

### 1. Seven subcommands

`commands/telemetry.md` gains: an `analyze` mention in the frontmatter `description`, `analyze` in
the `argument-hint`, "exactly seven subcommands" in the framing prose, a seventh table row, and
`analyze` in the Step-1 enumeration — so it dispatches instead of falling through the
*"report any other subcommand as unsupported"* path.

The Step-1 edit is the only functional one. Without it, every other edit is documentation of a
subcommand that gets rejected.

### 2. What is shared with `report`, and how

A shared **executable** core is not available: `report` has **no executable implementation at all**.
It is model-executed prose (§§16–21) — there is no `report` function to call. `scripts/ptp-otel-sink.js`
implements the receiver, `export`, `setup`, and the lifecycle; it implements no reporting.

So the sharing is at the **invariant** level, and it is **by reference**:

- **never conflate work time with elapsed time** (§17.1/§17.2),
- **the banned `wall − Σllm − Σtool` subtraction** (§17.0),
- **the mandatory, never-suppressed data-quality footer** (§19).

`analyze` inherits all three **by citing them**. It restates **none** of them. That is the same
single-source-of-truth posture the skill already holds for the record shape, the `run_id` rule, and
the mapping tables — and it means a later correction to §17.0 corrects `analyze` too, with no second
edit.

### 3. Selector posture — the load-bearing new rule

`analyze` takes **no selector of any kind**:

- **no selector grammar** — no `epic:`, no `story:`, no bare change id, no new prefix, no new token;
- **store-wide over the raw store, `_unattributed` included** — the opposite of §17.4's rule that
  `_unattributed` reaches only `report`'s footer count;
- **optionally narrowed by day or session** through **explicit non-selector flags** the engine
  defines — never through the change grammar;
- **explicitly not delegated to `ptp-change-selector`.**

The consequence is the point: **`report` remains the one and only `/ptp:telemetry` subcommand that
resolves a change selector.** `skills/ptp-change-selector/SKILL.md` §Role B already says so — its
line reads *"(The other `/ptp:telemetry` subcommands take no selector — `export` is global by
definition.)"* — and that sentence stays **true and unedited** with a seventh non-selector
subcommand. Not editing the selector skill is a deliberate outcome, not an omission.

Posture wording pattern, chosen to mirror how `status` and `report` are already deliberately worded
differently from each other (§20.1's parenthetical):

| Subcommand | Posture, as worded |
|---|---|
| `status` | **read-only** — deletes nothing |
| `report` | **creates no file, modifies no existing file, and deletes only aged raw files** |
| `analyze` | **creates no file, modifies no existing file, and deletes nothing** |

`analyze`'s wording deliberately reuses `report`'s first two clauses and **contrasts** on the third.
A reader comparing the two rows sees the difference in the one clause that matters. `analyze` may be
called read-only; `report` may not.

### 4. The name collision, called out rather than discovered

`analyze` already means something else in this repo, twice:

- **`/ptp:analyze`** — the read-only *investigation* command that writes an analysis doc into a
  change folder. Nothing to do with telemetry.
- **the `analyze` spec capability** (3 requirements) — which specs that command.

So the spec deltas for this slice go to the **`telemetry`** capability, and the artifacts state the
collision explicitly. `/ptp:telemetry analyze` and `/ptp:analyze` share four letters and nothing
else: different front door, different inputs, different outputs, different capability. Writing the
delta into `analyze/` would put a telemetry-rendering requirement beside three change-folder-writing
requirements and quietly imply they are one feature.

Renaming was considered (`breakdown`, `timing`, `work-split`) and rejected: the user asked for
`analyze` in those words, the collision is nominal rather than behavioral, and the position in the
argument (`/ptp:telemetry analyze`) already disambiguates. The mitigation is a stated note, not a
rename.

### 5. Deferred, deliberately — not forgotten

**No `write` keyword and no `analyze.md` analogue.** `report` has one (§20.2). `analyze` does not,
in this slice, and the artifacts say so as a **deferral with a reason** rather than an omission:
`report write` writes `<telemetry.root>/<epic>/report.md`, a path **keyed on the resolved epic**.
`analyze` resolves no epic — that is rule 3 above — so there is no path for it to write to that
would not have to be invented (`<telemetry.root>/analyze.md`? `_unattributed/analyze.md`?). Choosing
that path is a real decision and it is not this slice's. Until it is made, `analyze` prints to the
session and the answer to "where does it write?" is "nowhere, on purpose".

---

## Non-goals (this slice)

- No `write` keyword, no `analyze.md`, no file writing of any kind.
- No retention, no pruning, no deletion.
- No new selector grammar anywhere; no edit to `skills/ptp-change-selector/SKILL.md`.
- No change to `report`'s argument parsing, output, or invariants.
- No auto-start preamble and no branch guard — `analyze` inherits `/ptp:telemetry`'s existing
  exemptions (§15.7 and the command's own hard rule) rather than restating them.
- No re-specification of the engine script, its flags, its arithmetic, or its rendering — `0039_01`.
- No edit to `skills/ptp-telemetry/SKILL.md`'s **frontmatter `description`** — the analyze layer is
  `0039_01`'s to announce there, and a second slice editing the same string would collide for no
  gain.

---

## Assumptions (autonomous mode — recorded, not asked)

1. **A1 — engine invocation.** `analyze` runs the engine exactly as `0039_01` ships it:
   `node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>`, matching the convention every
   other bundled-script call site in the skill already uses (§12.6, §13.5, §14.8, §15.8). The
   subcommand relays the engine's rendered output and performs **no arithmetic of its own**.
2. **A2 — narrowing flags.** Whether day/session narrowing flags exist, and what they are spelled,
   is `0039_01`'s to decide. This slice specifies only their **kind**: if they exist they are
   explicit non-selector flags passed through verbatim, and they are never change-selector grammar.
   The slice defines no flag.
3. **A3 — ordering.** `0039_02` applies **after** `0039_01`. Both edit
   `skills/ptp-telemetry/SKILL.md`; sequential application means no concurrent edit. This slice's
   skill edit is an appended posture subsection plus appended `## Hard rules` bullets — additive,
   with no renumbering of any existing section.
4. **A4 — section numbering.** `0039_01`'s analyze section lands after §21 and the Codex layer is
   already §22, so the new section's **number** is not predictable from here. Every cross-reference
   this slice writes therefore names the section by **title** ("the analyze section") rather than by
   number. No number-dependent reference is introduced.
5. **A5 — version bump.** `0039_01` and `0039_02` ship together, so a **single** lockstep version
   bump across `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` covering both
   slices satisfies the docs requirement. This slice requires lockstep and a version-history entry
   naming the analyze subcommand; it does not require a second bump of its own.
6. **A6 — `_unattributed` is the normal case, not a defect.** The measured store is 100 %
   `_unattributed`. `analyze` treats that as the data it exists to analyze; the fact that it is also
   a join-health signal is the footer's business (`0039_01`), not a reason to refuse.
7. **A7 — README anchor drift.** The line numbers in the brief (~581, ~612) are indicative. The
   implementer locates the subcommand list and the report section by **heading and content**, not by
   line number.

---

## Risks & mitigations

| Risk | Mitigation |
|---|---|
| `analyze` is read as a `report` variant and someone later "unifies" them | The three divergences are written into the spec as the *reason* the subcommand exists, not just as behavior — so a future unification has to argue against a recorded rationale |
| `/ptp:telemetry analyze` confused with `/ptp:analyze` | Explicit collision note in the command file, the README, and the spec delta; deltas land in `telemetry`, never `analyze` |
| Someone copies `report`'s "deletes only aged raw files" wording onto `analyze` | The posture is specified as an exact three-clause sentence ending **"and deletes nothing"**, with the contrast stated as its purpose |
| The six→seven edit is made in the table but not in Step 1 | A dedicated task and a dedicated scenario: an `analyze` invocation must dispatch, not hit the unsupported path |
| `_unattributed` inclusion is read as licence to fold `_unattributed` into `report` | The delta scopes the inclusion to `analyze` and restates that §17.4's bar on `report` is unchanged |
| Both slices edit the same skill file | A3: sequential application; additive, append-only edits; no renumbering |

---

## Success criteria

1. `/ptp:telemetry analyze` dispatches to the engine instead of being reported as unsupported.
2. `commands/telemetry.md` says **seven**, in the frontmatter, the prose, the table, and Step 1 —
   with no "six" left anywhere.
3. `analyze`'s posture is stated as *creates no file, modifies no existing file, and deletes
   nothing*, contrasting explicitly with `report`'s third clause.
4. `analyze`'s selector posture is stated: no grammar, store-wide including `_unattributed`,
   optional non-selector day/session flags, not delegated to `ptp-change-selector` — and `report`
   remains the only selector-resolving subcommand.
5. The three shared invariants are inherited **by reference**, restated nowhere.
6. `report`'s argument parsing, output, and invariants are byte-unchanged.
7. The `/ptp:analyze` name collision is called out in the command file, the README, and the spec.
8. The `write`/`analyze.md` deferral is recorded as a deferral with its reason.
9. `npx -y openspec validate 0039_02_telemetry-analyze-subcommand --strict` passes.
