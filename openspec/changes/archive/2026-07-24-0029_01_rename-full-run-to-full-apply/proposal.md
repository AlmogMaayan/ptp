# Proposal — 0029_01_rename-full-run-to-full-apply

## Why

The ptp apply/implementation phase is named "run" in several artifacts (`/ptp:full-run`, the
`ptp-full-run` skill, `workflows/ptp-full-run.js`, and "run phase" / "plan-then-run" prose), which is
inconsistent with the phase's actual verb, **apply** — the pipeline already calls the per-story worker
the "apply agent" and the command it wraps runs `apply → review-full`. The user has explicitly scoped
this to **every place the word "run" denotes the apply/implementation phase, repo-wide** (not only the
`full-run` cluster) — while keeping the generic *execute-a-command* verb sense of "run" untouched.
Renaming that phase-naming "run" to "apply" makes the vocabulary consistent, and the breaking rename of
a public command warrants the requested `0.2.0` major-change release.

## What Changes

- **BREAKING** Rename the command `/ptp:full-run` → `/ptp:full-apply` (`commands/full-run.md` →
  `commands/full-apply.md`).
- **BREAKING** Rename the skill `ptp-full-run` → `ptp-full-apply` (`skills/ptp-full-run/` →
  `skills/ptp-full-apply/`, including `name:` frontmatter, heading, description, and all prose
  references).
- **BREAKING** Rename the workflow script `workflows/ptp-full-run.js` →
  `workflows/ptp-full-apply.js`, its `meta.name` `ptp-full-run` → `ptp-full-apply`, and every
  `Workflow({ name: 'ptp:ptp-full-run' })` call site → `'ptp:ptp-full-apply'`.
- Update every cross-reference to the renamed identifiers across `README.md`, `agents/*.md`,
  commands, and skills (the full active-tree set is enumerated in `design.md`).
- **Rename all apply-phase "run" prose repo-wide** (a first-class scope target, not incidental):
  "run phase" → "apply phase", "plan-and-run"/"plan-then-run" → "plan-and-apply"/"plan-then-apply",
  "Phase B — run" → "Phase B — apply", "run-convergence gate" → "apply-convergence gate" — wherever
  it names this phase, across `README.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`,
  `skills/ptp-archive-and-deploy/SKILL.md`, and the `codex-mode` canonical spec (via delta).
- Update references to the renamed identifiers inside the canonical specs `workflow-packaging`,
  `codex-mode`, `review-loop`, and `run-at-model` via MODIFIED requirement deltas (the capabilities
  themselves are **not** renamed).
- Bump the plugin version `0.1.38` → `0.2.0` in `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.

## Context

This is the ptp Claude Code plugin's own source repo. The user explicitly widened the scope from the
`full-run` command/skill/workflow cluster to **every apply-phase "run" across the whole repo**. A
fresh re-grep (`commands skills workflows openspec/specs README.md agents`) under that widened lens
shows the apply-phase "run" surface is the union of exactly two forms:

1. **The identifier family** — `/ptp:full-run`, the `ptp-full-run` skill, `workflows/ptp-full-run.js`
   (whose `meta.name` is `ptp-full-run` and whose harness registry name is `ptp:ptp-full-run`), and
   the `full-run` command name — referenced across **16 active files**: `commands/full-run.md`,
   `commands/full.md`, `commands/full-plan.md`, `commands/apply.md`, `agents/ptp-apply.md`,
   `agents/ptp-review.md`, `README.md`, `workflows/ptp-full-run.js`, and the skills
   `ptp-full-run`, `ptp-full`, `ptp`, `ptp-branch-guard`, `ptp-change-selector`, `ptp-codex-mode`,
   `ptp-run-at-model`, `ptp-workflow-cache-heal`.
2. **Apply-phase prose** — "run phase" / "plan-and-run" / "plan-then-run" / "Phase B — run" /
   "run-convergence gate" in `README.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`, and
   `skills/ptp-archive-and-deploy/SKILL.md`.

The "run phase" concept exists **only** inside `/ptp:full`'s plan-then-run vocabulary and its
underlying `ptp-full` / `ptp-full-run` / `ptp-archive-and-deploy` narration; everywhere else the
pipeline is already spelled `brainstorm → plan → apply → review → archive`. So the widened repo-wide
lens resolves to the enumerated locations above — now treated as primary targets, not as incidental
cross-references to the identifier rename.

Four canonical OpenSpec specs also reference these identifiers (and one carries apply-phase prose):
`openspec/specs/workflow-packaging/spec.md` (its scenarios *assert* the exact filename
`workflows/ptp-full-run.js`, the `meta.name` `ptp-full-run`, the qualified name `ptp:ptp-full-run`,
and a grep pattern), `openspec/specs/codex-mode/spec.md` (which additionally contains the phrase "the
run phase"), `openspec/specs/review-loop/spec.md`, and `openspec/specs/run-at-model/spec.md`
(illustrative cross-references to the workflow file/skill). Because OpenSpec updates canonical specs
only through archived deltas, those references — and the codex-mode "run phase" → "apply phase" prose
fix — travel through this change's spec-deltas. No other canonical spec contains apply-phase "run"
prose (verified: every other spec "run" is the generic verb or a covered identifier).

A repo-wide `\brun\b` grep returns 813 occurrences; the vast majority are the generic verb "run"
and are out of scope — only the two apply-phase forms above are renamed. Explicitly excluded
false-positives: `skills/ptp-archive-force/SKILL.md`'s "Dry-run phase (no writes)" (a generic
dry-run), and the "the whole run" / "launch the run workflow" execution-instance phrasing inside
`ptp-full-apply` itself (the generic execute sense, which names the whole apply→review workflow run,
not just the apply phase).

## Goals

- After the change, no active (non-archived) file in the repo references `/ptp:full-run`,
  `ptp-full-run`, `workflows/ptp-full-run.js`, or `ptp:ptp-full-run`; every such reference reads
  `full-apply` / `ptp-full-apply` / `workflows/ptp-full-apply.js` / `ptp:ptp-full-apply`.
- The workflow resolves under its new registry name `ptp:ptp-full-apply` at every call site.
- Phase-naming prose reads "apply phase" wherever it names this phase.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both report version `0.2.0`.
- `npx -y openspec validate 0029_01_rename-full-run-to-full-apply --strict` passes.

## Non-goals

- **Not** renaming the `run-at-model` spec capability or the `ptp-run-at-model` skill — "run" there
  means the generic *execute-at-a-model* mechanism (used by plan/review/prd/brainstorm at
  `opus.high`), not the apply phase. Only its references to the renamed full-run file/skill change.
- **Not** touching `workflows/ptp-branch-prep.js` or the `ptp-branch-prep` name.
- **Not** renaming any generic use of the verb "run" (run the workflow, runs at the model, run
  `npx openspec`, run the guard, dry-run, test run, runs its work).
- **Not** editing archived changes under `openspec/changes/archive/` (immutable history).
- **Not** adding a CHANGELOG entry — the repo has no CHANGELOG file (verified), so none is invented.

## Alternatives considered

1. **Single change (chosen).** One homogeneous, mechanical rename of a bounded token family plus a
   trivial version bump. Low risk, one linear `tasks.md`, one atomic reviewable unit. Won because
   the pieces are not independently shippable and splitting adds dependency overhead with no gain.
2. **Two slices (rename; then version bump).** Rejected — the version bump is a 2-field edit that is
   meaningless in isolation and semantically *is* this release; a separate slice would be pure
   overhead.
3. **Split by artifact type (command/skill/workflow vs. specs vs. version).** Rejected — shipping
   the rename without every cross-reference or without the paired spec-deltas leaves dangling
   references and a red `openspec validate`; the parts are a single atomic unit.

(Decomposition performed by `/ptp:plan-multiple`, which concluded no split — see `brainstorm.md`.)

## Design

The rename touches two surfaces handled by two mechanisms:

- **Direct source edits (performed by `/ptp:apply`):** the command file, skill directory, and
  workflow script are renamed on disk (`git mv`); the workflow's `meta.name` and every
  `Workflow({ name: … })` call site are updated; the four token forms (`/ptp:full-run`,
  `ptp-full-run`, `workflows/ptp-full-run.js`, `ptp:ptp-full-run`) are text-replaced across
  `README.md`, `agents/*.md`, `commands/*.md`, and `skills/*/SKILL.md`; and **all apply-phase prose**
  ("run phase", "plan-and-run"/"plan-then-run", "Phase B — run", "run-convergence gate") is updated
  repo-wide. Replacement is per-specific-token / per-enumerated-phrase, never a bare `\brun\b`, to
  avoid corrupting the generic "run" verb, the `run-at-model` / `ptp-branch-prep` names, the
  `ptp-archive-force` "Dry-run phase" phrase, or the execution-instance "the whole run" / "run
  workflow" phrasing inside `ptp-full-apply` (all deliberately left untouched — see `design.md`).

- **Canonical spec updates (performed at archive time from this change's deltas):** the four
  affected capabilities are updated via `## MODIFIED Requirements` deltas that restate each affected
  requirement verbatim with only the renamed identifiers (and, in `codex-mode`, the one "run phase"
  prose spot) substituted. `/ptp:apply` does **not** edit `openspec/specs/*/spec.md` directly; the
  deltas are the sanctioned path.

The machine contract of the workflow (the `terminalState` enum `BOTH_PHASES_DONE`/`PHASE1_CAP`/
`PHASE2_CAP`, the `stageReached` enum, the `BOTH_PHASES_DONE` gate) is **unchanged** — only names
change, not behavior. See `design.md` for the full file/reference inventory and the modified-
requirement map.

## Risks & edge cases

- **Over-replacement** (renaming generic "run", `run-at-model`, or `ptp-branch-prep`): corrupts
  unrelated text. Mitigated by replacing only the four specific token forms plus enumerated prose,
  never a bare word-boundary "run".
- **Under-replacement** (a missed reference): a stale `Workflow({ name: 'ptp:ptp-full-run' })` would
  fail to resolve at runtime; a stale `/ptp:full-run` in docs misleads users. Mitigated by the final
  verification task's zero-match grep across the active tree.
- **Spec/source drift:** if a canonical-spec reference is updated by a direct edit instead of a
  delta, archive would desync. Mitigated by routing all four spec capabilities through MODIFIED
  deltas and forbidding direct `openspec/specs/` edits in `/ptp:apply`.
- **Archived history:** archived changes under `openspec/changes/archive/` legitimately retain the
  old names; the verification grep must exclude that directory.

## Impact

- **Affected spec capabilities:** `workflow-packaging` (`openspec/specs/workflow-packaging/spec.md`),
  `codex-mode` (`openspec/specs/codex-mode/spec.md`), `review-loop`
  (`openspec/specs/review-loop/spec.md`), `run-at-model` (`openspec/specs/run-at-model/spec.md`) —
  all MODIFIED (references only; no capability renamed).
- **Backwards compatibility:** BREAKING for consumers who invoke `/ptp:full-run` — the command and
  workflow name change with no alias. This is the reason for the `0.2.0` major-change bump. Otherwise
  N/A (plugin-internal).
- **Docs:** `README.md` updated. **Migration:** users must call `/ptp:full-apply` instead of
  `/ptp:full-run`. **Telemetry:** none.

## Success criteria

- `git grep -nE 'full-run|ptp-full-run|ptp:ptp-full-run|/ptp:full-run'` over the active tree
  (excluding `openspec/changes/archive/` and this change's own folder
  `openspec/changes/0029_01_rename-full-run-to-full-apply/`, both of which legitimately keep the old
  token — archived history is immutable and the change folder names the old token as the rename's
  subject) returns **zero** matches.
- `commands/full-apply.md`, `skills/ptp-full-apply/SKILL.md`, and `workflows/ptp-full-apply.js`
  exist; the old paths do not.
- `workflows/ptp-full-apply.js` has `meta.name: 'ptp-full-apply'`, and every `Workflow({ name: … })`
  launch of it uses `'ptp:ptp-full-apply'`.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both report `"version":
  "0.2.0"`.
- `npx -y openspec validate 0029_01_rename-full-run-to-full-apply --strict` passes.
- `run-at-model` / `ptp-run-at-model` and `ptp-branch-prep` names are unchanged; no generic "run"
  verb was altered.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0029_01_rename-full-run-to-full-apply\brainstorm.md`
- Decomposition: `/ptp:plan-multiple` (epic `0029`, single change, no split).
