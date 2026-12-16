# 0039_02_telemetry-analyze-subcommand

## Why

`0039_01` ships a working analysis engine (`scripts/ptp-telemetry-analyze.js`) that nothing invokes —
a user would have to know the script path and type a `node` command by hand, which is exactly the
manual step this epic exists to remove. This slice gives it a front door: a seventh `/ptp:telemetry`
subcommand, `analyze`, with the posture and selector rules that keep it from being mistaken for
`report`.

## What Changes

- **`commands/telemetry.md` accepts a seventh subcommand, `analyze`** — added to the frontmatter
  `description`, the `argument-hint`, the framing prose ("exactly six" → "exactly seven"), the
  subcommand table, and, crucially, the **Step-1 enumeration**, so `analyze` dispatches instead of
  falling through the existing *"report any other subcommand as unsupported"* path.
- **A hard rule states `analyze`'s posture: creates no file, modifies no existing file, and
  **deletes nothing**** — worded deliberately against `report`'s *"deletes only aged raw files"*, the
  same way `status`'s read-only posture is already worded differently from `report`'s because the two
  genuinely differ. `analyze` may be called read-only; `report` still may not, not even qualified.
- **A hard rule states `analyze`'s SELECTOR POSTURE**: no selector grammar of any kind, store-wide
  over the raw store **including `_unattributed`**, optionally narrowed by day/session through
  explicit **non-selector** flags, and **explicitly not delegated to `ptp-change-selector`** — so
  `report` remains the one subcommand that resolves a selector. The existing hard-rule enumeration of
  no-selector subcommands is corrected to include `analyze`.
- **`skills/ptp-telemetry/SKILL.md` gains one appended *Dispatch and selector posture* subsection**
  (inside the analyze section `0039_01` adds) plus two appended `## Hard rules` bullets. The
  subsection records the three structural divergences that make `analyze` a subcommand rather than a
  `report` mode, and states that the shared invariants are inherited **by reference**.
- **A hard rule calls out the `/ptp:analyze` name collision** so `/ptp:telemetry analyze` is never
  conflated with the unrelated read-only investigation command.
- **README** gains the subcommand in its `/ptp:telemetry <…>` catalog line, a bullet in the
  subcommand list, and a dedicated `#### /ptp:telemetry analyze` subsection; version history and the
  two plugin manifests stay in lockstep.
- **Spec deltas land in the `telemetry` capability** — five ADDED requirements — plus one ADDED
  requirement in `plugin-docs` for the documentation surface it governs. **Nothing is added to the
  pre-existing `analyze` capability**, which specs the unrelated `/ptp:analyze` command.
- Not breaking. No existing behavior changes; `report` is byte-unchanged.

## Context

Part of splitting "add a `/ptp:telemetry analyze` subcommand that renders a de-nested LLM-vs-tools
work breakdown with predefined analysis code" into slices `0039_01_telemetry-analyze-engine`,
`0039_02_telemetry-analyze-subcommand`. This slice depends on `0039_01_telemetry-analyze-engine`.

`/ptp:telemetry` (`commands/telemetry.md`, 88 lines) is a thin front door over
`skills/ptp-telemetry/SKILL.md` (2,759 lines), which is the single source of truth for the whole
telemetry contract. The command states in three places — the `argument-hint`, the framing sentence
*"It accepts exactly six subcommands"*, and the six-row table — that the set is `status`, `report`,
`setup`, `start`, `stop`, `export`; its Step 1 enumerates that same set and instructs the model to
report anything else as unsupported **without writing anything**. So a new subcommand is not merely
undocumented until the enumeration changes: it is actively refused.

The gap is the front door only. `0039_01` delivers the engine — invoked
`node <plugin>/scripts/ptp-telemetry-analyze.js --repo <repo root>`, rendering the leaf-work split,
the inside-subagent vs main-agent split, token burn by model, tool work by `tool_name`,
bash-by-command, and a mandatory data-quality footer — together with its owning methodology section
in the skill. What is missing is the subcommand name, the dispatch entry, and the posture rules that
distinguish it from `report`.

Those posture rules are the substance of this slice, because the cheap alternative (fold `analyze`
into `report` as a mode) is blocked by three of `report`'s own written invariants:
`skills/ptp-telemetry/SKILL.md` §17.4 forbids `report` from **ever** reading `raw/` — yet
bash-by-command needs `bash_command`, which §10.5 defines as one of exactly **three raw-only fields
with no CSV column**; §20.1/§21 make a *default* `report` prune irreversibly, while `analyze` deletes
nothing; and §17.4 bars every `_unattributed` row from every `report` body figure, while `analyze` is
store-wide over exactly those rows. That last point is measured, not theoretical: this repo's store
contains **no epic directory at all** — only `openspec/telemetry/_unattributed/`, whose `spans.csv`
held 1,898 rows **as measured at planning time** (the row count grows with every ptp run, so the
number is a snapshot; the shape it evidences is not), every one of which has empty `epic`,
`change_id`, `command`, `phase`, and `agent_role` and carries `unattributed:no-containing-window`. An
epic-scoped analysis of that store returns nothing.

## Goals

- A user can run `/ptp:telemetry analyze` and get the engine's rendered breakdown, rather than an
  "unsupported subcommand" refusal.
- `commands/telemetry.md` describes seven subcommands consistently — frontmatter, prose, table, and
  Step 1 — with no "six" left anywhere.
- `analyze`'s write posture is stated exactly as *creates no file, modifies no existing file, and
  deletes nothing*, and the contrast with `report`'s third clause is stated as its purpose.
- `analyze`'s selector posture is stated: no grammar, store-wide including `_unattributed`, optional
  non-selector day/session flags, not delegated to `ptp-change-selector` — and the docs state the
  consequence, that `report` remains the only selector-resolving subcommand.
- The three shared invariants (never-conflate work with elapsed, the banned wall-minus-components
  subtraction, the never-suppressed footer) are inherited **by reference** and restated nowhere.
- A reader of `commands/telemetry.md`, the skill, or the README learns that `/ptp:telemetry analyze`
  and `/ptp:analyze` are unrelated.
- `report`'s argument parsing, output, and invariants are unchanged; `skills/ptp-change-selector/SKILL.md`
  is unedited; `openspec/specs/analyze/spec.md` is unedited.

## Non-goals

- **No `write` keyword and no `analyze.md`.** Explicitly deferred with a reason (`report`'s path is
  keyed on a resolved epic; `analyze` resolves none, so every candidate path would be an invention),
  not forgotten.
- **No retention and no pruning.** `analyze` triggers no deletion; §21 stays `report`-only.
- **No new selector grammar anywhere**, and no edit to `skills/ptp-change-selector/SKILL.md`.
- **No change to `report`** — not its argument parsing, not its output, not its invariants.
- **No auto-start preamble and no branch guard** for `analyze`; it inherits `/ptp:telemetry`'s
  existing exemptions rather than restating them.
- **No re-specification of the engine** — its flags, arithmetic, source selection, wrapper-span
  exclusion, nesting detection, and rendering are `0039_01`'s.
- **No edit to `skills/ptp-telemetry/SKILL.md`'s frontmatter `description`** — announcing the analyze
  layer there belongs to `0039_01`; a second slice editing the same string would collide for no gain.
- **No spec delta in the `analyze` capability.**

## Alternatives considered

**A — a seventh subcommand `analyze` (chosen).** Risk: low. Effort: low — prose plus one dispatch
entry. Reversibility: total; nothing executable changes and nothing is deleted. Blast radius: the
front door's subcommand set and three documentation surfaces. It is literally what was asked for, it
leaves `report`'s three invariants intact, and it makes the divergences visible in the surface
instead of hiding them behind a mode flag. Cost: "exactly six" prose must be rewritten in three
places, and the word `analyze` collides by name with `/ptp:analyze`.

**B — a `report` mode (`report analyze` / `report --analyze`).** Rejected. Cheaper on paper (no
growth in the subcommand set, one dispatch site) but it breaks three of `report`'s own stated rules:
(1) it would make `report` read `raw/`, which §17.4 forbids as a **rule and not a preference** —
because pruning bounds `raw/` immediately while `spans.csv` only catches up at the next `export`, so
a mixed reader "would report a different past depending on when it ran"; (2) it would put a
deletes-nothing mode inside a command whose default invocation prunes irreversibly, and §20.1's
entire point is that a reader keeps an adjective and drops the parenthesis; (3) it would inherit
`report`'s per-epic scoping and §17.4's `_unattributed` bar, which on the measured store renders six
empty tables against 1,898 rows. A fourth, softer objection: it would need a second reserved token in
`report`'s argument parser, eroding the one property §16.2's `write` reservation exists to protect —
that the selector never receives a token it does not define. Reversibility of a wrong choice here is
poor: once `report` is documented as reading `raw/`, unwinding it means re-litigating §17.4.

**C — a separate top-level command (`/ptp:telemetry-analyze`).** Rejected. It buys isolation from
`report` that option A already provides for free, and costs a second front door onto the same store —
duplicating config resolution, the store-layout reference, and the branch-guard / auto-start
exemptions `/ptp:telemetry` states once. It also breaks the pattern every other store operation
follows (all are subcommands) and worsens the name collision by putting `analyze` in a *command*
name rather than an argument position.

**D — rename to avoid the `/ptp:analyze` collision (`breakdown`, `timing`, `work-split`).** Rejected.
The collision is nominal, not behavioral; the argument position (`/ptp:telemetry analyze`) already
disambiguates; and the user asked for `analyze` in those words. The mitigation is a stated note in
three surfaces, not a rename.

## Design

**Dispatch.** `commands/telemetry.md` Step 1 enumerates the accepted subcommands; adding `analyze`
there is the slice's one functional edit. Everything else — frontmatter `description`,
`argument-hint`, the "exactly seven subcommands" sentence, and the table row — is the documentation
that makes the dispatch discoverable. A new Step 3 states that an `analyze` argument is **not** a
selector, is never handed to `ptp-change-selector`, and that an argument which is not one of the
engine's explicit non-selector flags is reported as unsupported **without writing anything** — the
same safe fall-through the command already uses for an unknown subcommand.

**Where the normative text lives.** `commands/telemetry.md` is a thin wrapper by contract, so the
rationale lives in `skills/ptp-telemetry/SKILL.md`: one appended subsection, *Dispatch and selector
posture*, placed as the final subsection of the analyze section `0039_01` adds, plus two appended
`## Hard rules` bullets. The subsection carries the three divergences, the by-reference inheritance,
the SELECTOR POSTURE list, the three-row posture-contrast table, the `write`/`analyze.md` deferral,
and the name-collision note. The command file carries the short imperative form of the same rules.

**Sharing is at the invariant level, by reference — because there is no executable core to share.**
`report` has **no executable implementation at all**: §§16–21 are model-executed prose, and
`scripts/ptp-otel-sink.js` implements the receiver, `export`, `setup`, and the lifecycle but no
reporting. So `analyze` inherits §17.0's banned `wall − Σllm − Σtool` subtraction, §17.1/§17.2's
never-conflated figures, and §19's mandatory never-suppressed footer **by citing them**, restating
none — the same single-source posture the skill already holds for the record shape, the `run_id`
rule, and the mapping tables. A later correction to any of the three corrects `analyze` with no
second edit.

**Cross-file wiring and ordering.** Both `0039` slices edit `skills/ptp-telemetry/SKILL.md`; this one
applies **after** `0039_01`, and its edits are strictly additive (append a subsection, append two
bullets) with **no renumbering** of any existing section. Because the Codex layer is already §22, the
number `0039_01`'s section receives is not predictable from here, so every cross-reference in this
slice names it by **title**, never by number.

**Section-number references that are safe.** References to §8, §10.5, §16.2, §17.0–§17.4, §19, §20.1,
§20.2, and §21 are to sections that already exist and are not renumbered by either slice.

## Risks & edge cases

- **The table row lands but Step 1 does not.** The change would look complete and `analyze` would
  still be refused. Mitigated by a dedicated task step, a dedicated verification step, and a spec
  scenario asserting dispatch rather than documentation.
- **Someone copies `report`'s posture wording onto `analyze`.** Mitigated by specifying the exact
  three-clause sentence ending *"and deletes nothing"* and by a verification grep that every
  *"deletes only aged raw files"* hit is about `report`.
- **`_unattributed` inclusion is read as licence to relax §17.4 for `report`.** Mitigated by scoping
  the inclusion to `analyze` in the same sentence that states §17.4 is unchanged, and by a spec
  scenario asserting `report`'s bar still holds.
- **`/ptp:telemetry analyze` filed against the wrong capability.** Mitigated by the collision note in
  three surfaces and by placing every delta in `telemetry`.
- **Concurrent edits to the skill file.** Both slices touch it; mitigated by sequential application
  (this slice depends on `0039_01`), append-only edits, and a Task-1 gate that stops if the engine is
  absent.
- **Section-number drift.** Mitigated by referencing `0039_01`'s section by title and by never
  renumbering.
- **Empty / boundary data.** A store with no raw files, or one whose rows are entirely
  `_unattributed` (the measured state today), is `analyze`'s **normal** input, not an error — the
  engine's footer reports data quality; the subcommand refuses nothing.
- **A user passes `analyze epic:0032`.** Defined: not a selector, never resolved, reported as
  unsupported without writing anything. No grammar is invented and nothing is guessed.
- **Unhappy path — the engine is missing or fails.** `/ptp:telemetry` writes nothing in any case;
  the failure is relayed and the command stops. No partial state exists to clean up because `analyze`
  creates nothing.

## Impact

- **Affected spec capabilities:** `openspec/specs/telemetry/spec.md` (five ADDED requirements) and
  `openspec/specs/plugin-docs/spec.md` (one ADDED requirement, the README surface it governs).
  **Explicitly not** `openspec/specs/analyze/spec.md` — that capability's three requirements spec the
  unrelated `/ptp:analyze` investigation command and merely collide by name.
- **Backwards compatibility:** N/A — pre-production, and additive regardless. No existing subcommand,
  argument, or output changes. A user who never types `analyze` sees no difference.
- **Docs:** README catalog line, subcommand bullet, and a new `#### /ptp:telemetry analyze`
  subsection; version history entry; `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` in lockstep (a single bump covering both `0039` slices is correct
  — they ship together).
- **Telemetry:** none of its own. `/ptp:telemetry` runs no auto-start preamble and is not routed
  through `ptp-run-at-model`, so `analyze` records no ledger run — the existing exemption, inherited.
- **Migration:** none. Nothing is written, moved, or deleted.

## Success criteria

1. `/ptp:telemetry analyze` dispatches to the engine; it is not reported as unsupported.
2. `grep -n "six" commands/telemetry.md` returns nothing, and `analyze` appears in the frontmatter
   `description`, the `argument-hint`, the prose count, the table, Step 1, the new Step 3, the STOP
   list, and the corrected selector enumeration.
3. The exact sentence *creates no file, modifies no existing file, and deletes nothing* appears for
   `analyze` in the command file, the skill, and the README; no *"deletes only aged raw files"* hit
   refers to `analyze`; no text calls `report` read-only.
4. The skill's appended subsection states the three divergences, the SELECTOR POSTURE (four bullets),
   the posture-contrast table, the `write`/`analyze.md` deferral with its reason, and the
   `/ptp:analyze` collision — and **cites** §17.0/§17.1/§17.2/§19 without restating them.
5. `git diff HEAD --name-only` after apply lists **exactly five** tracked paths —
   `commands/telemetry.md`, `skills/ptp-telemetry/SKILL.md`, `README.md`, and the two plugin
   manifests — and **not** `skills/ptp-change-selector/SKILL.md`, **not** anything under `scripts/`.
   The change folder does **not** appear, and neither would `openspec/specs/analyze/spec.md`:
   `/openspec/` is gitignored in this repo (`.gitignore`), so git cannot witness either path. That
   `openspec/specs/analyze/spec.md` is unmodified is therefore confirmed by **reading the file**, not
   by the diff — a git-only check there would pass whether or not it had been edited.
6. `skills/ptp-telemetry/SKILL.md`'s frontmatter `description` (line 3) is unchanged, and §§16–21
   have no removed line.
7. `npx -y openspec validate 0039_02_telemetry-analyze-subcommand --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0039_02_telemetry-analyze-subcommand\brainstorm.md`
- Implementation plan: `E:\git\AlmogMaayan\ptp\openspec\changes\0039_02_telemetry-analyze-subcommand\plan.md`
- Surface read: `E:\git\AlmogMaayan\ptp\commands\telemetry.md` (all 88 lines);
  `E:\git\AlmogMaayan\ptp\skills\ptp-telemetry\SKILL.md` §8, §10.5, §§16–21, `## Hard rules`;
  `E:\git\AlmogMaayan\ptp\skills\ptp-change-selector\SKILL.md` §Role B;
  `E:\git\AlmogMaayan\ptp\README.md` telemetry section;
  `E:\git\AlmogMaayan\ptp\openspec\specs\telemetry\spec.md`;
  `E:\git\AlmogMaayan\ptp\openspec\specs\plugin-docs\spec.md`;
  `E:\git\AlmogMaayan\ptp\openspec\specs\analyze\spec.md` (read to confirm the name collision is
  nominal).
- Measured store: `E:\git\AlmogMaayan\ptp\openspec\telemetry\_unattributed\spans.csv` (1,899 lines;
  every row `_unattributed`), `E:\git\AlmogMaayan\ptp\openspec\telemetry\_unattributed\raw\20260729.ndjson`.
