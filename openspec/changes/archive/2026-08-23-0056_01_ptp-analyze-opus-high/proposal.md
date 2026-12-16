# Route `/ptp:analyze` through `ptp-run-at-model` at `opus.high`

## Why

`/ptp:analyze` is the last write-capable ptp command that still runs its real work inline at whatever model and effort the session happens to be on, so the quality of a root-cause analysis is incidental to the user's current dial rather than deterministic. Its output — an `analysis.md` that `/ptp:plan` later consumes without re-deriving the root cause — is exactly the judgment-carrying kind `ptp-run-at-model` forbids leaving un-routed.

## What Changes

- `/ptp:analyze` runs its investigation and analysis-doc write via the `ptp-run-at-model` skill at target `opus.high`, in one foreground main run, instead of inline in the session.
- The `ptp-branch-guard` preamble becomes the command's **only** outer-session precondition; the command allocates no change id outer.
- Change-folder resolution-or-allocation (`ptp-change-selector` §4), `<subject-slug>` derivation, folder creation, and the analysis-doc write all execute **inside** the main run, which receives the raw subject text.
- `/ptp:analyze`'s terminal result is relayed per `ptp-run-at-model`'s *Result relay* (`completed` / `refused` / `needs-human-action`) rather than reported ad hoc.
- `skills/ptp-analyze/SKILL.md` records that its own branch-guard check is a no-op on that path and must not launch `ptp-branch-prep`.
- `skills/ptp-run-at-model/SKILL.md` lists `analyze` in the `opus.high` row of its representative command table **and** in the `opus.high` row of its *Spawn-site audit* table, whose command list is a closed "named in full" enumeration that a new `opus.high` site would otherwise falsify.
- No change to the investigation methodology, the analysis-doc schema, the hard rules, or the STOP-and-recommend contract.

## Context

Every write-capable ptp step names a deterministic `{model}.{effort}` target and hands its work to one foreground main run through `skills/ptp-run-at-model/SKILL.md` — `plan`, `plan-multiple`, `brainstorm`, `brainstorm-only`, `prd`, `apply`, the review family, `archive`, and the deploy family all do. `/ptp:analyze` is the single exception. `commands/analyze.md` today is three moves: the `ptp-branch-guard` preamble, step 1 *"Invoke the `ptp-analyze` skill via the Skill tool, passing the subject"*, and step 2 STOP. Everything in `skills/ptp-analyze/SKILL.md` — *Classify the input*, *Route*, *Investigate (read-only)*, the resolve-or-allocate rule, and the doc write — therefore executes in the session's own context.

`skills/ptp-run-at-model/SKILL.md` (*Choosing a target*) permits a cheaper target only for work that is fully specified, leaves no design judgment, and has a single verifiable correct outcome, and it explicitly forbids downgrading "any step whose output another step trusts without re-checking." An analysis doc fails all four conditions: its schema mandates hypothesis formation, `file:line` evidence weighing, and a calibrated confidence statement, and `/ptp:plan` consumes it as an evidence base. The same skill's spawn-site audit already classifies every comparable stage (`brainstorm`, `plan`, `prd`, the review family) as judgment-carrying and pins it at `opus.high`; `/ptp:analyze` was simply never enrolled.

The gap is observable: a user on `sonnet.medium` asking `/ptp:analyze "why does X hang"` gets a shallower root cause than the same command produces for a user on opus, and nothing in the written doc records which happened.

## Goals

- `/ptp:analyze` produces its analysis at `opus.high` regardless of the session's model or effort.
- The outer session runs the branch guard and nothing else before handing off, so no throwaway branch or producer state is created ahead of the work.
- The change-folder relevance judgment is made inside the routed run, on the evidence the investigation produced.
- The command's terminal state is surfaced with `refused` and `needs-human-action` distinguishable from `completed`.
- `skills/ptp-analyze/SKILL.md` and `commands/analyze.md` state mutually consistent branch-guard ownership.

## Non-goals

- **No `model:` override token for `/ptp:analyze`.** That token has a deliberately enumerated opt-in list (`brainstorm`, `prd`, `brainstorm-full`, `prd-full`); adding a fifth member is a separable feature.
- **No `fast:` text in `commands/analyze.md`.** `ptp-run-at-model`'s *Caller obligation (generic)* binds every free-text caller automatically and forbids command files from restating the grammar.
- **No change to the investigation methodology, the analysis-doc schema, the filename/collision rule, the hard rules, or the stop-and-recommend protocol.** Only the executing context moves.
- **No fix for the `analysis.md` filename drift** in `openspec/specs/analyze/spec.md` (it still says `YYYY-MM-DD-<subject>-analysis.md` while the skill and `openspec/specs/status/spec.md` say `analysis.md`). Real, pre-existing, and unrelated to model routing.
- **No refusal gate inside `skills/ptp-analyze/SKILL.md`** to block direct skill auto-triggering; such a gate would break the legitimate path that reaches the skill *through* `ptp-run-at-model`.
- **No `main=codex` special-casing.** `ptp-run-at-model` owns both directions behind one caller-facing contract.

## Alternatives considered

**Option A — wrap the whole skill invocation; outer session runs the branch guard only. (Chosen.)** The command becomes guard → `ptp-run-at-model` at `opus.high` with work "invoke the `ptp-analyze` skill on this subject and run it to completion" → relay. Risk: very low (the methodology is untouched; only its executing context moves). Effort: two markdown hunks plus two table-row cells. Reversibility: trivial. Blast radius: one command, no other caller. It is byte-for-byte the `/ptp:brainstorm-only` shape, with `/ptp:prd`'s allocation-inside-the-subagent rationale.

**Option B — split: hoist change-folder resolution/allocation into the outer session, mirroring `/ptp:plan` step 1.** Rejected on four counts. It hoists judgment *out* of the routed context, defeating the change's purpose for one of the decisions most likely to misfile a doc. It forces the relevance decision **before** the investigation that informs it — `skills/ptp-analyze/SKILL.md` deliberately orders resolution under *Write the analysis doc*, after investigation. It creates producer state before the work justifying it, which `skills/ptp-prd/SKILL.md` explicitly forbids ("allocation is a producer write concern and MUST NOT create any producer state before the branch is confirmed"). And it buys nothing: unlike `/ptp:plan`, whose branch is named `ptp/<change-id>` and which therefore *must* allocate outer, `/ptp:analyze` names its branch from a ≤5-kebab-word subject summary (`ptp-branch-guard` *Branch naming* case 3) and needs no id. Higher effort and worse reversibility, since the skill's contract would have to accept an externally-supplied folder.

**Option C — put the `ptp-run-at-model` call inside `skills/ptp-analyze/SKILL.md` so every entry point is routed.** Rejected as structurally wrong, not merely more expensive. It inverts ptp's layering — in every existing case the *command* is the `ptp-run-at-model` caller and the *skill* is the work handed to the main run. A self-wrapping skill recurses: the spawned main run invokes the same skill, which wraps again. And the outer branch guard could not be run from inside the skill anyway, since a main run cannot launch the `ptp-branch-prep` Workflow.

## Design

**Boundary.** The outer session (`commands/analyze.md`) keeps exactly what only it can do: the `ptp-branch-guard` preamble, because cutting a branch launches the `ptp-branch-prep` **Workflow** and neither an Agent-tool subagent (one-level nesting) nor a `codex exec` shell-out (outside the Agent tree) can launch one. `/ptp:analyze` has no abort-guaranteeing precondition (its argument is free text with no selector to fail, and no change folder must pre-exist) and asks the user nothing, so `ptp-run-at-model` step 1 adds no second outer obligation. This is exactly the `/ptp:brainstorm-only` shape, where the guard is likewise the sole outer precondition.

**What moves inside.** Everything in `skills/ptp-analyze/SKILL.md`: classification, routing, read-only investigation, the resolve-or-allocate rule, `<subject-slug>` derivation, folder creation, and the doc write. The prompt therefore carries the **raw subject text**, mirroring how `skills/ptp-prd/SKILL.md` passes raw `$ARGUMENTS` to its free-text subagent.

**Prompt obligations**, each already mandated by `ptp-run-at-model`: the main run's own branch-guard check is a **no-op** and it must **NOT** launch `ptp-branch-prep`; the raw subject is passed through; and the terminal result returns per *Result relay*.

**Nesting.** `skills/ptp-analyze/SKILL.md` routes bug/failure subjects to `superpowers:systematic-debugging` via the Skill tool. That skill was read and spawns no Agent and launches no `Workflow()` — it is pure inline methodology — so `/ptp:analyze` wraps cleanly with no second nesting level. The command notes this so a future editor does not add a spawn there unexamined.

**Skill-side edit.** `skills/ptp-analyze/SKILL.md` *Branch safety* gains the standard sentence already used at `skills/ptp-prd/SKILL.md:132`: on the normal `/ptp:analyze` path the outer session has already run the guard, so this check is a no-op and the skill MUST NOT launch `ptp-branch-prep`. Guard *ownership* stays where it is — in the command's *Branch safety* section — so the two files cannot both claim it.

**Documentation edit.** `skills/ptp-run-at-model/SKILL.md`'s *Which commands use this skill* table gains `analyze` in its `opus.high` row. That table is self-labeled representative documentation rather than the resolution mechanism (the caller always supplies the target), so this is an accuracy edit, not wiring.

## Risks & edge cases

- **Skill auto-trigger bypasses the routing.** `ptp-analyze`'s frontmatter lists trigger phrases ("analyze", "root cause", "why is X happening"), so prose can auto-invoke the skill directly, which then runs inline at the session model. Accepted as a known limitation: the command is the documented entry point, every other ptp work-skill behaves the same way, and the skill's own branch guard still protects the write. A refusal gate would break the legitimate spawned path.
- **Latency and cost on trivial subjects.** Every `/ptp:analyze` now pays an opus round trip, including simple "how does X work" questions. Accepted — identical to the tradeoff `/ptp:brainstorm-only` already makes, and `ptp-run-at-model` forbids downgrading a judgment-carrying step to save latency.
- **A low-confidence analysis is not a refusal.** `/ptp:analyze` can legitimately end in "Needs more info". That is a **completed** run with inconclusive *content*, not a `refused` state; the outer session must relay the main run's own terminal state rather than re-deriving one from the doc's confidence section.
- **Leftover `fast:` token contaminating the subject or branch name.** Prevented by `ptp-run-at-model`'s generic caller obligation plus its strip-before-use ordering, both of which bind automatically the moment `/ptp:analyze` becomes a caller.
- **Drift between the two edited files over guard ownership.** Handled by keeping ownership in the command's *Branch safety* section and having the skill state only that its own check no-ops on that path.
- **A future editor adding an Agent spawn under `superpowers:systematic-debugging`'s branch** would create a second nesting level that throws. Mitigated by the explicit nesting note in `commands/analyze.md`.
- **Boundary case — the guard fires and prep fails.** Unchanged from today: `ptp-branch-guard` requires `onBranch === true` before any write, and a failed prep STOPs before the main run is ever started, so no subagent is spawned and no producer state exists.

## Impact

**Affected spec capability: `analyze`** (`openspec/specs/analyze/spec.md`, 3 existing requirements). This change adds one requirement to that capability rather than modifying any existing one: the three current requirements govern *where the analysis doc is written*, *what the hard rules permit*, and *analyze's limited-producer status in `ptp-change-selector`*, and all three survive unchanged. The routing, the outer/inner boundary, and the relay are genuinely new observable surface, so the delta is **ADDED**.

Placement was a real choice. The sibling adoption statements ("Adopt run-at-model in the `opus.high` brainstorm commands", "…in the `opus.high` plan commands", "Adopt run-at-model in `/ptp:apply`…") all live in `openspec/specs/run-at-model/spec.md`, and adding a fourth there would have been defensible. It was rejected as the primary home because the requirement's *subject* is `/ptp:analyze`'s behavior, and a reader auditing the analyze contract would not find it in a mechanism spec that already carries 29 requirements. Adding to `analyze` is superset-safe: it cannot invalidate the run-at-model spec. That spec's *Stage targets follow cheapest-model-that-suffices* requirement governs the **rule** and records that a nil audit outcome is valid; it mandates no particular enumeration in the skill file. This change adds an `opus.high` site and downgrades none, so both the rule and the recorded `Result: nil` survive — the two skill-file table edits (the self-labeled *representative* command table, which hardcodes no complete caller list, and the audit row's "named in full" enumeration) are documentation accuracy under that requirement, not amendments to it. This is therefore **not** a purely internal mechanism change — the outer/inner boundary and the relay states are user-observable — so a spec delta is warranted rather than skipped.

**Backwards compatibility:** N/A — pre-production plugin. No persisted artifact changes shape: the analysis doc path, filename, collision rule, and schema are untouched, so existing change folders and `/ptp:status`'s `analysis.md` probe are unaffected.

**Telemetry:** `/ptp:analyze` becomes a `ptp-run-at-model` main run, so it is now bracketed by the telemetry run ledger's open/close lines when `telemetry.mode` is `on` — a free consequence of enrollment, requiring no telemetry edit here.

**Docs / migration:** none beyond the three edited markdown files. No config key, no workflow script, no runtime code.

## Success criteria

- `commands/analyze.md` invokes the `ptp-run-at-model` skill with target `opus.high`, after the `ptp-branch-guard` preamble, and relays the main run's terminal result per *Result relay*.
- The branch guard is stated to be the command's only outer-session precondition, and no change id is allocated in the outer session.
- The command states that change-folder resolution/allocation and the analysis-doc write happen inside the main run, and that the raw subject text is passed through.
- The command carries the branch-guard no-op note (must not launch `ptp-branch-prep`) and the no-second-nesting note for `superpowers:systematic-debugging`.
- `skills/ptp-analyze/SKILL.md` *Branch safety* states its own check is a no-op on the `/ptp:analyze` path and must not launch `ptp-branch-prep`.
- `analyze` appears in the `opus.high` row of `skills/ptp-run-at-model/SKILL.md`'s *Which commands use this skill* table **and** in the `opus.high` row of its *Spawn-site audit* table; that audit row's Assessment and Verdict cells, and the audit's `Result: nil` line, are unchanged.
- `skills/ptp-analyze/SKILL.md`'s *Classify the input*, *Route*, *Investigate (read-only)*, *Write the analysis doc* schema, *Hard rules*, and *Stop & recommend* sections are byte-identical to their pre-change content apart from the *Branch safety* sentence.
- `npx -y openspec validate 0056_01_ptp-analyze-opus-high --strict` passes.
- Non-checkbox observation, relocated here because no automated equivalent exists: a human reading `commands/analyze.md` and `skills/ptp-analyze/SKILL.md` side by side should find exactly one owner of the branch-guard rule (the command) and no contradiction about where allocation happens.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0056_01_ptp-analyze-opus-high\brainstorm.md`
- Design drill-down: `E:\git\AlmogMaayan\ptp\openspec\changes\0056_01_ptp-analyze-opus-high\design.md`
- Prior art consulted: `E:\git\AlmogMaayan\ptp\commands\plan.md`, `E:\git\AlmogMaayan\ptp\commands\brainstorm-only.md`, `E:\git\AlmogMaayan\ptp\commands\apply.md`, `E:\git\AlmogMaayan\ptp\skills\ptp-prd\SKILL.md`, `E:\git\AlmogMaayan\ptp\skills\ptp-run-at-model\SKILL.md`, `E:\git\AlmogMaayan\ptp\skills\ptp-branch-guard\SKILL.md`
