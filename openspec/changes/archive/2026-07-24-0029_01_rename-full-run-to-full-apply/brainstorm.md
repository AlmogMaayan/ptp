# Brainstorm — 0029_01_rename-full-run-to-full-apply

> Autonomous brainstorm (no clarifying questions — assumptions documented inline).
> Produced under `/ptp:plan-multiple` → `/ptp:plan`. Decomposition decided **no split**:
> this is one homogeneous mechanical rename + version bump.

## Problem

Several ptp artifacts name the **apply/implementation phase** with the word "run":
the `/ptp:full-run` command, the `ptp-full-run` skill, the `workflows/ptp-full-run.js`
workflow script (and its `meta.name` / registry name `ptp:ptp-full-run`), plus prose that
calls that phase "the run phase". The user wants the phase-naming "run" renamed to "apply"
(e.g. `/ptp:full-run` → `/ptp:full-apply`) and the plugin bumped to a `0.2.x` major-change
release.

## Scope classification (the core judgment work)

A repo-wide `\brun\b` grep returns **813 occurrences across 75 files** — the overwhelming
majority are the generic verb "run" (run the workflow, runs at the model, run `npx openspec`,
run the guard, dry-run, test run) and are **out of scope**. Under the widened lens (see *Scope
widening* below), the apply-phase-meaning "run" resolves to two forms — an identifier family plus
apply-phase prose — enumerated here:

| Identifier | Renames to |
|---|---|
| `/ptp:full-run` (command invocation) | `/ptp:full-apply` |
| `commands/full-run.md` (file) | `commands/full-apply.md` |
| `skills/ptp-full-run/` (dir + `name:` + heading + refs) | `skills/ptp-full-apply/` |
| `workflows/ptp-full-run.js` (file) | `workflows/ptp-full-apply.js` |
| `meta.name: 'ptp-full-run'` | `'ptp-full-apply'` |
| `Workflow({ name: 'ptp:ptp-full-run' })` (registry name) | `'ptp:ptp-full-apply'` |
| prose "run phase" / "plan-and-run" / "Phase B — run" / "run-convergence gate" | "apply phase" / "plan-and-apply" / "Phase B — apply" / "apply-convergence gate" |

### Judgment call: `ptp-run-at-model` / `run-at-model` is OUT of scope

The `run-at-model` spec capability and the `ptp-run-at-model` skill use "run" as the generic
verb **execute-at-a-model** — a deterministic-execution mechanism reused by plan, review, prd,
and brainstorm at `opus.high`, **not** exclusively the apply phase. Renaming it to
`apply-at-model` would be semantically wrong (you don't "apply" a brainstorm). So the capability
and skill **names stay**. Only their *references to the renamed full-run file/skill* change
(`workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js`; "as `ptp-full-run` instructs" →
"as `ptp-full-apply` instructs"). Likewise `ptp-branch-prep` / `workflows/ptp-branch-prep.js`
are untouched.

## Scope widening (explicit user decision, 2026-07-24)

The user was asked whether "rename the run phase to apply" meant **only** the `full-run`
command/skill/workflow family or **every** place the word "run" denotes the apply/implementation
phase across the whole repo. **The user chose the wider reading:** rename every apply-phase "run"
throughout the entire repo (`commands/`, `skills/`, `workflows/`, `openspec/specs/`, `README.md`,
`agents/`), not just the `full-run` cluster — while still **excluding** the generic *execute-a-command*
verb sense ("run a command", "run tests", "run the workflow", "dry-run", "run `npx openspec`", "runs
its work") and the `run-at-model` / `ptp-run-at-model` skill+spec and `ptp-branch-prep`.

**Fresh re-grep result (whole repo, widened lens).** Applying the wider lens and re-grepping
`commands skills workflows openspec/specs README.md agents` for every apply-phase "run" form
(`run phase`, `plan-and-run` / `plan-then-run`, `Phase B — run`, `run-convergence gate`, plus the
`full-run` identifier family) shows the complete apply-phase "run" surface is **exactly** the union of
two forms, and every location already appears in this change's `tasks.md`:

1. **Identifier family** — `full-run` / `ptp-full-run` / `ptp:ptp-full-run` / `workflows/ptp-full-run.js`
   across **16 active files**: `commands/{full-run,full,full-plan,apply}.md`,
   `skills/{ptp-full-run,ptp-full,ptp,ptp-branch-guard,ptp-change-selector,ptp-codex-mode,ptp-run-at-model,ptp-workflow-cache-heal}/SKILL.md`,
   `agents/{ptp-apply,ptp-review}.md`, `README.md`, `workflows/ptp-full-run.js`.
2. **Apply-phase prose** — `run phase` / `plan-and-run` / `plan-then-run` / `Phase B — run` /
   `run-convergence gate` in `README.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`,
   `skills/ptp-archive-and-deploy/SKILL.md`, and (via a MODIFIED delta) the canonical
   `openspec/specs/codex-mode/spec.md`.

**Why the file set did not grow:** the "run phase" concept exists only inside `/ptp:full`'s
plan-then-run vocabulary and its underlying `ptp-full`/`ptp-full-run`/`ptp-archive-and-deploy`
narration — there is no apply-phase "run" anywhere else in the repo (the pipeline everywhere else is
already spelled `brainstorm → plan → apply → review → archive`). So the widened, repo-wide lens
resolves to the same enumerated locations — but they are now scoped as **primary targets in their own
right**, not as incidental "cross-references" to the `full-run` rename.

**Excluded (verified false-positives / generic sense under the widened lens):**
- `skills/ptp-archive-force/SKILL.md` — matches only **"Dry-run phase (no writes)"**, a generic
  dry-run, NOT the apply phase. Untouched.
- Inside `ptp-full-run` → `ptp-full-apply` itself, phrases like "halts the whole run", "start of the
  run", "run journal", and "launch the run workflow" denote a **single workflow execution instance**
  (the whole apply→review sequence, not just the apply phase) — the generic execute sense the user
  excluded. Left as-is (documented in `design.md`).
- `run-at-model` / `ptp-run-at-model`, `ptp-branch-prep`, and all generic "run" verbs — untouched.

## Decomposition decision — single change, no split

**Assumptions:**
- "0.2.x" = **0.2.0** (fresh minor-zero under the 0.x scheme). Current version is `0.1.38` in
  both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
- **No CHANGELOG file exists** in the repo → no changelog-entry task.

**Options considered:**
1. **Single change** covering the whole rename + version bump. *Chosen.*
2. Two slices (rename; then version bump). Rejected — the version bump is a 2-field edit that is
   meaningless alone and semantically *is* this release; splitting manufactures a dependency with
   zero reviewability gain.
3. Split by artifact type (command/skill/workflow vs. specs vs. version). Rejected — the pieces
   are not independently shippable; shipping the rename without every cross-reference (or without
   the paired spec-deltas) leaves dangling references and a red `openspec validate`.

The work is one homogeneous, mechanical rename of a single bounded token family plus a trivial
version bump. A single `tasks.md` is a linear, low-risk checklist, not unwieldy.

## Design sketch

- **Direct source edits (apply step):** `git mv` the 3 files; update `meta.name`; text-replace the
  four token forms across README, commands, skills, agents (careful discrimination vs. generic
  "run"); update "run phase" prose; bump the two version fields.
- **Spec-deltas (this plan):** the canonical specs `workflow-packaging`, `codex-mode`,
  `review-loop`, `run-at-model` reference the renamed identifiers. OpenSpec updates canonical specs
  only via archived deltas, so those references are updated through **MODIFIED requirement deltas**
  (9 requirements total). None of those capabilities is renamed — only their references change.

## Risks

- **Over-replacement:** a blind global replace would corrupt generic "run" or rename
  `run-at-model` / `ptp-branch-prep`. Mitigation: replace only the four specific token forms and
  the enumerated prose spots; never a bare `\brun\b`.
- **Under-replacement:** a missed reference leaves a dangling `/ptp:full-run` or a broken
  `Workflow({ name: 'ptp:ptp-full-run' })` (the workflow would fail to resolve). Mitigation: a
  final verification grep for every old token across the whole repo must return zero matches
  (excluding archived changes under `openspec/changes/archive/`, which are immutable history).
