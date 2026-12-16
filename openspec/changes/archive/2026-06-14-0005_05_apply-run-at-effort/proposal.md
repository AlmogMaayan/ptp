# Proposal — 0005_05 apply runs at its change's effort.md model/effort

> **Provenance:** Depends on 0005_01; part of epic 0005.

## Why

The standalone `/ptp:apply` command ignores the change's `effort.md` and implements at whatever
model/effort the session happens to be set to, while `/ptp:full-run` already applies each story at its
`effort.md` model — so the same change gets effort-aware implementation through one entry point but not
the other. This slice closes that gap by adopting the shared `ptp-run-at-model` skill's read-from-`effort.md`
path that 0005_01 defined for exactly this purpose.

## What Changes

- `/ptp:apply` runs its per-task implementation work via `ptp-run-at-model` with the **read-from-`effort.md`**
  target, at the model + effort from the change's own `effort.md` (line 1 `{model}.{effort}`).
- For a multi-change selector (`epic:XXXX`), `/ptp:apply` spawns **one subagent per change**, in ascending
  story order, **sequentially** — each at **its own** `effort.md` model/effort.
- Missing/unparseable `effort.md` → default `opus.high`, noted — **exactly** like `ptp-full-run`.
- Selector resolution + `ptp-branch-guard` stay in the **outer session**; the per-task TDD loop,
  re-validation, final verification, and the never-archive rule move into the subagent, textually
  preserved — and the never-commit discipline (apply never commits; commit is deferred to deploy, as
  `ptp-full-run` already instructs its apply agent) is carried into the subagent alongside them.
- Spec delta under `run-at-model` adds the apply-at-effort requirement (three scenarios).
- Patch version bumped in **both** manifests; README Step-3 `/ptp:apply` line updated.

## Context

`/ptp:apply` (`commands/apply.md`) is step 3 of the ptp flow. Today it resolves the change selector via
`ptp-change-selector`, runs the `ptp-branch-guard` preamble, then reads artifacts, re-validates,
implements tasks one at a time with TDD, checks `[x]` only after verification, does a final pass, and
STOPs — all **in the session's own model/effort**. It never reads `effort.md`.

By contrast, the orchestrator path (`skills/ptp-full-run/SKILL.md` + `workflows/ptp-full-run.js`) reads
each story's `effort.md` line 1 (`{model}.{effort}`, default `opus.high` noted) and launches a Workflow
that applies each story at that model, with effort injected as a prompt directive via `effortDirective`
(`xhigh`/`high`/`medium`/`low`, unknown → `high`). So per-story effort-aware apply exists only behind
`/ptp:full-run`.

Slice **0005_01** introduces `skills/ptp-run-at-model/SKILL.md`, whose contract already includes a
**read-from-`effort.md`** target path explicitly reserved for this slice
(`openspec/changes/0005_01_shared-run-at-model-skill/design.md`, step 3). This change is the first
consumer of that path: the gap it closes is making the standalone command effort-aware too.

## Goals

- `/ptp:apply <id>` runs the implementation work at the model + effort from that change's `effort.md`,
  via `ptp-run-at-model`'s read-from-`effort.md` target — not at the session's incidental model/effort.
- `/ptp:apply epic:XXXX` applies each resolved change at **its own** `effort.md` model/effort, in a
  separate subagent, sequentially in ascending story order (one change fully applied before the next).
- Missing/unparseable `effort.md` defaults to `opus.high`, noted, matching `ptp-full-run` exactly.
- Every existing apply discipline rule is preserved (TDD, one-task-at-a-time, `[x]` only after verified,
  re-validate, final verification, never archive); the never-commit discipline is carried into the
  subagent alongside them (apply never commits — commit is deferred to deploy, matching `ptp-full-run`).
- The branch guard + selector resolution remain outer-session steps; the subagent never tries to cut a
  branch.

## Non-goals

- No change to `effort.md`'s format, location, or authorship (`/ptp:effort`, `/ptp:plan`) — this slice
  only consumes line 1.
- No change to `ptp-full-run` or `workflows/ptp-full-run.js` — the standalone command converges in
  *behavior* via a different *mechanism* (foreground Agent-tool subagent, not a Workflow).
- No change to the `ptp-run-at-model` skill itself — 0005_01 already defined the read-from-effort path;
  this slice only adopts it.
- No session-model gate / no `ptp-model-effort-check` for apply — its target is data-driven from
  `effort.md`, so there is no fixed dial to gate.
- No commit, no archive, no push. The never-archive rule is unchanged from current `apply.md`; apply
  also never commits or pushes (commit/push belong to deploy) — this slice carries that into the
  subagent, it does not introduce committing.

## Alternatives considered

- **A. Per-change subagent, read-from-effort target (CHOSEN).** Each resolved change runs in its own
  foreground subagent at its own `effort.md` model, sequentially. *Tradeoffs:* honors per-change
  recommendations (a `sonnet.medium` story and an `opus.xhigh` story in one epic each get the right
  model); mirrors `ptp-full-run`'s per-story semantics; keeps each apply context focused; low risk
  (plugin-text edit, fully reversible). *Won because* it is the only option honoring **per-change**
  effort, which both the scope and `ptp-full-run` establish as correct.
- **B. Single subagent for the whole selector.** Read one model and loop all changes in it. *Tradeoffs:*
  simpler outer loop, but a single model under/over-powers heterogeneous stories and discards the
  per-change recommendation. *Rejected:* wrong semantics.
- **C. Keep apply in-session + a `ptp-model-effort-check` nudge.** No subagent nesting, but reintroduces
  the interactive model-thrash gate the epic exists to remove, and cannot run different models for
  different changes in one session. *Rejected:* regresses the epic's whole direction.

## Design

The outer-vs-subagent split mirrors 0005_01's `archive.md` edit: **branch guard + abort-guaranteeing
preconditions (incl. selector resolution/disambiguation) run in the OUTER session; the actual work runs
in the subagent.**

- **Outer session, once:** resolve `$ARGUMENTS` via `ptp-change-selector` → an ordered id list (a STOP
  here — no such change / ambiguous `story:NN` / empty with no default — aborts without spawning); run
  `ptp-branch-guard` (cut `ptp/<id>` or `ptp/epic-XXXX` if HEAD is `master`, else no-op).
- **Per change, sequentially (ascending story):** invoke `ptp-run-at-model` with the read-from-`effort.md`
  target for that change id and the work description "run the apply per-task protocol for this single
  change." `ptp-run-at-model` reads line 1 of `openspec/changes/<id>/effort.md`, parses `{model}.{effort}`
  (missing/unparseable → `opus.high`, noted), spawns one **foreground** subagent at that model with the
  effort directive, and notes that the subagent's own branch-guard check is a no-op.
- **Subagent:** runs read-artifacts → re-validate → TDD per-task loop (`[x]` only after verified) → final
  verification, never archive/commit, then returns its terminal result.
- **Relay:** the outer session surfaces each subagent's result; a refusal (e.g. validation fail, plan
  mismatch) is surfaced and does **not** silently proceed to the next change.

Effort remains a **soft** prompt directive (the same `effortDirective` mapping `ptp-full-run` uses);
this slice writes nothing new there — it relies on `ptp-run-at-model`. See `design.md` for the full
mechanism and the `ptp-full-run` comparison.

## Risks & edge cases

- **Missing/empty/unparseable `effort.md`** → `opus.high`, noted; never crash, never stop (default lives
  in `ptp-run-at-model`, inherited).
- **Multi-change selector where one change's subagent refuses** → outer loop surfaces the refusal and does
  not apply the next change on top of a broken one (apply's existing stop-and-bounce rule, via the relay).
- **Branch-guard ordering** → the guard MUST run outer before the first spawn; the subagent's own guard
  check is a documented no-op (it must not launch `ptp-branch-prep`).
- **Empty-selector default** → defers to the command's existing default per `ptp-change-selector` §3, then
  applies per-change; no regression.
- **`effort.md` line 1 with extra content** → parse only the `{model}.{effort}` token (the strict format
  `/ptp:effort` writes); anything unparseable → default. Same parse as `ptp-full-run`.
- **Dependency ordering** → if applied before 0005_01, the `ptp-run-at-model` reference would dangle;
  mitigated by the provenance/dependency declaration and epic apply order.

## Impact

- **Affected spec capability:** `run-at-model` (introduced by 0005_01) — extended via the spec delta in
  this change (`specs/run-at-model/spec.md`). No other capability changes.
- **Affected files:** `commands/apply.md` (execution model rewired), `README.md` (Step-3 line),
  `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` (patch bump).
- **Backwards compatibility:** N/A — pre-production plugin. `/ptp:apply`'s observable discipline is
  unchanged; only the model/effort it runs at changes (now data-driven).
- **Telemetry/docs/migration:** none beyond the README line; no data migration, no runtime state.

## Success criteria

- `commands/apply.md` invokes `ptp-run-at-model` with the read-from-`effort.md` target and no longer runs
  the per-task implementation loop in the outer session.
- For a multi-change selector, `apply.md` documents one subagent per change, sequentially, ascending story
  order, each at its own `effort.md` model.
- Branch guard + selector resolution remain outer-session; the TDD per-task loop, re-validation, final
  verification, and never-archive rule remain (now in the subagent), textually preserved, and the
  never-commit discipline is carried into the subagent alongside them.
- Missing/unparseable `effort.md` → `opus.high` noted, matching `ptp-full-run`.
- Both manifests' patch version bumped (current + 1); README Step-3 line updated.
- Spec delta under `run-at-model` adds the apply-at-effort requirement with the three scenarios.
- `npx -y openspec validate 0005_05_apply-run-at-effort --strict` passes.

## Source

- Brainstorm / design doc: `E:\git\AlmogMaayan\ptp\openspec\changes\0005_05_apply-run-at-effort\brainstorm.md`
- Foundation: `openspec/changes/0005_01_shared-run-at-model-skill/design.md`,
  `openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md`
- Grounding: `commands/apply.md`, `skills/ptp-full-run/SKILL.md`, `workflows/ptp-full-run.js`,
  `skills/ptp-change-selector/SKILL.md`
