# Brainstorm — 0005_05 apply runs at its change's effort.md model/effort

*Design doc produced by `superpowers:brainstorming` in autonomous mode (invoked from `/ptp:plan`). Source-of-truth input for the OpenSpec artifacts in this change folder.*

Slice **0005_05** of epic **0005**. **Depends on 0005_01** (the shared `ptp-run-at-model` skill).

## Context

`/ptp:apply` is step 3 of the ptp flow: it implements an OpenSpec change sequentially from `tasks.md`
with TDD discipline. Today (`commands/apply.md`) it runs entirely **in the session's own model/effort**
— it resolves the change selector via `ptp-change-selector`, runs the `ptp-branch-guard` preamble, then
reads artifacts, re-validates, implements tasks one at a time (checking `[x]` only after verification),
does a final verification pass, and STOPs (never archives, never commits).

The grounded gap: **the standalone `/ptp:apply` command does NOT read `effort.md`.** Each change folder
carries an `effort.md` whose line 1 is the machine-readable apply recommendation `{model}.{effort}`
(written by `/ptp:plan` / `/ptp:effort`), but only the **orchestrator** path consumes it. In
`skills/ptp-full-run/SKILL.md` + `workflows/ptp-full-run.js`, the command reads each story's `effort.md`,
parses line 1 (default `opus.high`, noted), and launches a Workflow that spawns an apply agent at that
story's model with the effort injected as a **prompt directive** (`effortDirective`: `xhigh`/`high`/
`medium`/`low`, unknown → `high`). So a user who runs `/ptp:full-run` gets per-story effort-aware apply;
a user who runs `/ptp:apply` directly does not — they get whatever the session happens to be set to.

Slice **0005_01** introduces the shared skill `skills/ptp-run-at-model/SKILL.md`, whose contract already
defines a **"read target from `effort.md`"** path expressly anticipating this slice
(`openspec/changes/0005_01_shared-run-at-model-skill/design.md` step 3:
*"The read-from-effort path is used by 0005_05; defined here so the contract is complete"*). The contract:
the outer session runs abort-preconditions + `ptp-branch-guard` **first**, resolves the target (read line 1
of `effort.md`, default `opus.high` noted), spawns **one foreground Agent-tool subagent** at the resolved
model with the effort directive in its prompt, waits, and relays the subagent's terminal result verbatim
in meaning. This slice is the **first consumer** of that read-from-effort path.

## Goals

- `/ptp:apply` runs its implementation work at the **model + effort from the change's own `effort.md`**
  (line 1 `{model}.{effort}`), via `ptp-run-at-model`'s read-from-effort target path — not at the
  session's incidental model/effort.
- For a **multi-change selector** (`epic:XXXX`), each resolved change is applied in its **own** subagent
  at **its own** `effort.md` model/effort, **sequentially** in ascending story order (one change fully
  applied — tasks checked + final verification — before the next begins).
- Missing/unparseable `effort.md` for a change **defaults to `opus.high`, noted** — behaving **exactly**
  like `ptp-full-run` (never crash, never stop on it).
- All existing apply discipline is **preserved unchanged**: TDD, one-task-at-a-time sequencing, `[x]` only
  after the task is verified, re-validation at start, final verification, and the hard rules (never
  archive, never commit, never invent tasks not in `tasks.md`, bounce back to `/ptp:plan` if the plan is
  wrong).
- The `ptp-branch-guard` preamble **stays in the outer session** (a subagent cannot launch the
  `ptp-branch-prep` Workflow — one-level nesting), exactly as the 0005_01 contract requires.

## Non-goals

- **No change to `effort.md`'s format, location, or how it is generated** — this slice only *consumes*
  line 1; it does not touch `/ptp:effort` or `/ptp:plan`'s authorship of the file.
- **No change to `ptp-full-run`** — its Workflow-based per-story-effort apply is untouched. This slice
  makes the **standalone** command converge in *behavior* (per-change effort), via a different
  *mechanism* (foreground Agent-tool subagent, not a Workflow).
- **No change to `ptp-run-at-model`** itself — 0005_01 already defined the read-from-effort path; this
  slice only *adopts* it. (If a genuine contract gap surfaces during apply, bounce back to 0005_01.)
- **No new session-model gate / no `ptp-model-effort-check`.** Unlike `archive`/`master` (which 0005_01
  wires at a fixed `sonnet.medium`), apply's target is **data-driven from `effort.md`**, so there is no
  fixed dial and nothing to gate against.
- **No commit, no archive, no push** — apply's terminal discipline is untouched.

## Alternatives considered

### A. Per-change subagent, read-from-effort target (CHOSEN)

For each resolved change, the outer session reads that change's `effort.md` and invokes
`ptp-run-at-model` with the read-from-effort target for that change id; the skill spawns one foreground
subagent at that change's model and runs the apply work for **only that change**. Changes processed
sequentially in ascending story order.

- **Tradeoffs:** each change runs at the model **its own** `effort.md` recommends — a `sonnet.medium`
  story and an `opus.xhigh` story in the same epic each get the right model. Mirrors exactly what
  `ptp-full-run` already does per story, so behavior is consistent across the two entry points. One
  subagent boundary per change keeps each apply context focused (no cross-change context bleed).
- **Risk/effort/reversibility:** low risk — it is a documentation/skill-wiring change to a plugin (no
  executable code), fully reversible by reverting the command edit. Blast radius is one command file.
- **Why it won:** it is the only option that honors **per-change** effort, which the scope mandates and
  which `ptp-full-run` already establishes as the correct semantics for a multi-change run.

### B. Single subagent for the whole selector

Resolve the selector, read the **first** change's `effort.md` (or some aggregate), spawn **one** subagent
at that single model, and have it loop all resolved changes.

- **Tradeoffs:** simpler outer loop. **But** it applies every change in the selector at one model — a
  `sonnet.medium` model would under-power an `opus.xhigh` story (or vice-versa, wasting capability). It
  contradicts the per-change `effort.md` semantics `ptp-full-run` already uses and the scope's explicit
  "each change has its OWN effort.md → separate subagent per change."
- **Why rejected:** wrong semantics — it discards the per-change recommendation that is the entire point.

### C. Keep apply in-session; add a session-model gate (status quo + `ptp-model-effort-check`)

Leave apply running in the outer session and add a `ptp-model-effort-check`-style prompt that nudges the
user to `/model`+`/effort` to match `effort.md` before applying.

- **Tradeoffs:** no subagent nesting. **But** it is an interactive dial-thrash gate (the very thing
  0005_01/`ptp-full-run` deliberately removed), it cannot run different models for different changes in a
  multi-change selector within one session, and it relies on the user manually switching. It also diverges
  from the epic's whole direction (deterministic per-command model via a sub-context).
- **Why rejected:** regresses to the interactive model-thrash the epic exists to eliminate; can't do
  per-change models.

## Design

### Outer session vs subagent split (mirrors the `archive.md` split in 0005_01)

The 0005_01 contract and its `archive.md`/`archive-force.md` edits establish the split: **branch guard +
abort-guaranteeing preconditions (incl. empty/ambiguous-selector disambiguation) run in the OUTER
session; the actual work runs in the subagent.** `/ptp:apply` adopts the same split:

**Outer session (before any subagent spawns):**
1. **Resolve the selector** `$ARGUMENTS` via `ptp-change-selector` → an ordered list of change ids
   (ascending by `(epic, story)`). A selector that STOPs (no such change / ambiguous `story:NN` / empty
   with no default) is an abort-guaranteeing precondition → abort in the outer session, **never spawn**.
2. **Branch guard** — run the `ptp-branch-guard` preamble once: if HEAD is `master`, cut
   `ptp/<resolved-id>` (or `ptp/epic-XXXX` for a multi-change selector, per the guard's naming) via the
   `ptp-branch-prep` Workflow *before* spawning anything; if already on a feature branch, no-op. This MUST
   be outer — a subagent cannot launch `ptp-branch-prep`.

**Per change, sequentially (ascending story order):**
3. Invoke **`ptp-run-at-model`** with the **read-from-effort target for this change id** and the work
   description "run the `/ptp:apply` per-task implementation protocol for this single change." The skill:
   reads line 1 of `openspec/changes/<id>/effort.md`, parses `{model}.{effort}` (missing/unparseable →
   `opus.high`, noted), spawns one **foreground** Agent-tool subagent at that model with the effort
   directive in its prompt, and includes the note that the subagent's own `ptp-branch-guard` check is a
   no-op (HEAD already on the feature branch — it must NOT launch `ptp-branch-prep`).
4. The **subagent runs the apply work for that one change**: read artifacts, re-validate
   (`npx -y openspec validate <id> --strict`), implement tasks one at a time with TDD, check `[x]` only
   after verification, final verification, then return its terminal result (completed / refused /
   needs-human-action). **Never archive, never commit.**
5. **Relay** the subagent's result (per `ptp-run-at-model`'s relay contract). Only after a change's
   subagent returns `completed` does the outer loop proceed to the next change. If a change's subagent
   refuses or stops (e.g. validation fails, plan is wrong), the outer session surfaces that and does
   **not** silently proceed — consistent with apply's "stop and bounce to `/ptp:plan`" rule.

### Effort as a prompt directive (unchanged mechanism)

`ptp-run-at-model` injects the effort token as a deliberation directive mirroring
`workflows/ptp-full-run.js` `effortDirective` (`xhigh`/`high`/`medium`/`low`, unknown → `high`). It is a
**soft hint**, the same limitation `ptp-full-run` already accepts. This slice writes nothing new here —
it relies on the shared skill.

### Relationship to `ptp-full-run` — converge in behavior, differ in mechanism

| | `ptp-full-run` (orchestrator) | `/ptp:apply` (this slice) |
|---|---|---|
| Per-change model from `effort.md` | yes | **yes (new)** |
| Effort as prompt directive | yes (`effortDirective`) | yes (via `ptp-run-at-model`, same mapping) |
| Mechanism | **Workflow** (`workflows/ptp-full-run.js`) spawning workflow agents | **foreground Agent-tool subagent** via `ptp-run-at-model` |
| Why that mechanism | full-run also runs review per story and needs the workflow run-journal/resume | apply standalone is one level deep — no nested Workflow needed; the Agent tool suffices |
| Default on missing `effort.md` | `opus.high`, noted | `opus.high`, noted (identical) |

They **converge in behavior** (per-change effort-aware apply) and **differ in mechanism** for a reason:
a standalone apply is a single level of nesting, so a foreground Agent-tool subagent is sufficient and
simpler than launching a Workflow. `ptp-full-run` keeps its Workflow because it also sequences
`review-full` per story and benefits from the workflow run-journal/resume.

### Spec delta

Extend the **`run-at-model`** capability (the capability 0005_01 introduces) with one ADDED requirement:
`/ptp:apply` runs at its change's `effort.md` model/effort via `ptp-run-at-model`, **per-change** for a
multi-change selector. Scenarios: (1) single change runs at its `effort.md` target; (2) multi-change
selector spawns a separate subagent per change, sequentially; (3) missing/unparseable `effort.md` defaults
to `opus.high`, noted. (Placing it under `run-at-model` keeps adoption requirements co-located with the
skill they exercise, exactly as 0005_01 placed its archive/master adoption requirement there.)

### Version + docs

Bump the **patch** version in **both** manifests (`.claude-plugin/plugin.json`,
`.claude-plugin/marketplace.json`). They read `0.1.8` today, but 0005_01 bumps to `0.1.9`; this slice
bumps **current + 1 relative to whatever it merges on top of** (the absolute number depends on merge
order — do not hardcode it brittlely; the apply step picks `current patch + 1`). Update the README
commands/skills line for `/ptp:apply` only if its description materially changes (it gains "runs at the
change's effort.md model").

## Risks & edge cases

- **Missing / empty / unparseable `effort.md`** (a hand-created change, or `effort.md` not yet written) →
  default `opus.high`, noted in the relay. Must behave **exactly** like `ptp-full-run` (never crash,
  never stop). The default lives in `ptp-run-at-model`, so apply inherits it.
- **Multi-change selector where one change's subagent refuses** (validation fails, plan wrong) → the
  outer loop surfaces the refusal and does not silently apply the next change on top of a broken one.
  (Apply's existing "stop and bounce to `/ptp:plan`" rule, now surfaced via the relay.)
- **Branch-guard ordering** — the guard MUST run in the outer session before the first subagent spawns;
  a subagent that tried to cut a branch would fail (cannot launch `ptp-branch-prep`). The subagent's own
  guard check is a documented no-op.
- **Empty-selector default** — `/ptp:apply` with no argument defers to the command's existing default
  (per `ptp-change-selector` §3); whatever that resolves to is then applied per-change. No regression.
- **`effort.md` line 1 with trailing/extra content** — parse only the `{model}.{effort}` token on line 1
  (the strict format `/ptp:effort` writes); anything unparseable → default. Same parse as `ptp-full-run`.
- **Subagent context limits on a large change** — unchanged from today; apply already runs task-by-task.
  The subagent boundary does not change task granularity.
- **Dependency on 0005_01** — if applied before 0005_01, `skills/ptp-run-at-model/SKILL.md` won't exist
  and the command reference would dangle. Mitigated by the provenance line + epic ordering; apply order
  is enforced by the orchestrator (depends-on 0005_01).

## Success criteria

- `commands/apply.md` invokes `ptp-run-at-model` with the **read-from-effort** target (references line 1
  of the change's `effort.md`) and **no longer** runs the per-task implementation work in the outer
  session.
- For a multi-change selector, `apply.md` documents **one subagent per change, sequentially** in ascending
  story order, each at its own `effort.md` model.
- The branch guard + selector resolution remain **outer-session** steps; the TDD per-task loop,
  re-validation, final verification, and never-archive/never-commit rules remain in the (now subagent)
  work and are **textually preserved**.
- Missing/unparseable `effort.md` → `opus.high` noted, matching `ptp-full-run`.
- Both manifests' patch version is bumped (current + 1).
- Spec delta under `run-at-model` adds the apply-at-effort requirement with the three scenarios.
- `proposal.md` carries the provenance line: *"Depends on 0005_01; part of epic 0005."*
- `npx -y openspec validate 0005_05_apply-run-at-effort --strict` passes.

## Assumptions

1. **Per-change subagent** is the intended semantics (Alternative A), confirmed by the scope and by
   `ptp-full-run`'s existing per-story behavior. Documented here rather than asked.
2. The **branch-guard naming** for a multi-change apply follows `ptp-branch-guard`'s own rule
   (`ptp/epic-XXXX` for an epic selector; `ptp/<id>` for a single change) — this slice defers to that
   skill and does not redefine it.
3. `ptp-run-at-model`'s read-from-effort path (0005_01) is **complete enough** to adopt as-is. If apply
   surfaces a real contract gap, the correct response is to bounce back to 0005_01, not to patch the
   contract here.
4. The **version bump is a patch** (no new command, no breaking change — only apply's execution model
   changes), and its absolute number is resolved at apply time as `current + 1` because it depends on
   merge order relative to the other 0005 slices.
5. Apply remains **set-capable** (Role B in `ptp-change-selector`); this slice changes *how* each change
   in the set is executed, not *that* it iterates the set.
