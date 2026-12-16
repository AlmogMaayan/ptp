# Design — 0029_01_rename-full-run-to-full-apply

Mechanical rename of **every apply-phase "run"** across the repo (the user's explicitly widened
scope — see `brainstorm.md` § *Scope widening*), plus a version bump. The apply-phase "run" surface
is the union of two forms: (1) the `full-run` **identifier family** and (2) apply-phase **prose**
("run phase", "plan-and-run"/"plan-then-run", "Phase B — run", "run-convergence gate"). Two edit
surfaces: direct source edits (done by `/ptp:apply`) and canonical-spec updates (done at archive time
from this change's MODIFIED deltas). No behavior/contract changes — the workflow's machine enums
(`stageReached`, `terminalState = BOTH_PHASES_DONE/PHASE1_CAP/PHASE2_CAP`) are untouched.

## Token substitutions (exact, per-token — never a bare `\brun\b`)

| Old token | New token |
|---|---|
| `/ptp:full-run` | `/ptp:full-apply` |
| `ptp-full-run` (skill name / bare ref) | `ptp-full-apply` |
| `ptp:ptp-full-run` (workflow registry name) | `ptp:ptp-full-apply` |
| `workflows/ptp-full-run.js` / `ptp-full-run.js` | `workflows/ptp-full-apply.js` / `ptp-full-apply.js` |
| `full-run` (command name, `meta.name`) | `full-apply` |

Phase-naming prose (only where it names *this* apply phase):
`run phase` → `apply phase`; `plan-and-run` / `plan-then-run` → `plan-and-apply` / `plan-then-apply`;
`Phase B — run` → `Phase B — apply`; `run-convergence gate` → `apply-convergence gate`.

## File inventory — direct source edits (`/ptp:apply`)

**Renames (`git mv`, then edit content):**
- `commands/full-run.md` → `commands/full-apply.md`
- `skills/ptp-full-run/` → `skills/ptp-full-apply/` (dir; `SKILL.md` `name:`, `# ptp-full-run …`
  heading, `description:`, and every `ptp-full-run` prose reference inside)
- `workflows/ptp-full-run.js` → `workflows/ptp-full-apply.js` (+ `meta.name: 'ptp-full-run'` →
  `'ptp-full-apply'`; note the `.gitattributes` `workflows/*.js` LF rule already covers the new
  filename by glob, so no `.gitattributes` edit is needed)

**`Workflow({ name: 'ptp:ptp-full-run' })` → `'ptp:ptp-full-apply'` call sites:**
- `commands/full-run.md` (→ `full-apply.md`), `commands/full.md`,
  `skills/ptp-full/SKILL.md`, `skills/ptp-full-run/SKILL.md` (→ `ptp-full-apply/`, incl. the
  `resumeFromRunId` resume path)

**Cross-reference edits (identifier tokens):**
`README.md`, `agents/ptp-apply.md`, `agents/ptp-review.md`, `commands/apply.md`,
`commands/full.md`, `commands/full-plan.md`, `skills/ptp/SKILL.md`,
`skills/ptp-branch-guard/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
`skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
`skills/ptp-workflow-cache-heal/SKILL.md`.

**Apply-phase prose edits (first-class scope target, repo-wide):**
- `README.md` — "into the run phase", "the run phase".
- `commands/full.md` — "Plan-and-run" (frontmatter `description`), the "Run phase (the
  `ptp-full-apply` flow)" heading, every body "the run phase", and "run-convergence gate".
- `skills/ptp-full/SKILL.md` — "plan-then-run" (`description` + `# ptp-full — plan-then-run …`
  heading), "Phase B — run", every "the run phase", and "Run-convergence gate".
- `skills/ptp-archive-and-deploy/SKILL.md` — "plan and run phases", "blocking the run phase" (this
  file contains **only** apply-phase prose — no identifier token).

`skills/ptp-change-selector/SKILL.md`'s "full-run flow (apply + review-full per slice)" is an
identifier reference (`full-run` → `full-apply`), handled under *Cross-reference edits*, not here.

**Deliberate non-renames (documented so a reviewer does not flag them as misses):**
- `skills/ptp-archive-force/SKILL.md` — "**Dry-run phase (no writes)**" is a generic dry-run, not the
  apply phase. Untouched.
- Inside `ptp-full-apply` (renamed from `ptp-full-run`) and `commands/full-apply.md`, the phrases
  "halts the whole run", "start of the run", "run journal", and "launch the run workflow" denote a
  **single workflow execution instance** (the whole apply→review sequence per story, not just the
  apply phase) — the generic execute sense the user excluded ("run the workflow"). Left as-is. The
  noun phrase "the run workflow" is deliberately kept: "run" there is the generic *execute* modifier
  ("the workflow you run"), consistent with the excluded "run the workflow" verb form.
- `run-at-model` / `ptp-run-at-model`, `ptp-branch-prep`, and every generic "run" verb — untouched.

**Version bump:**
- `.claude-plugin/plugin.json` — `"version": "0.1.38"` → `"0.2.0"`
- `.claude-plugin/marketplace.json` — `plugins[0].version` `"0.1.38"` → `"0.2.0"`

## Canonical-spec updates — MODIFIED deltas (applied at archive time)

`/ptp:apply` does **NOT** edit `openspec/specs/*/spec.md`. The four capabilities below are updated
through this change's `specs/<capability>/spec.md` delta files. Each delta restates the affected
requirement verbatim with only the renamed identifiers (and the one codex-mode "run phase" prose
spot) substituted. Nine requirements total:

| Capability | Modified requirement | What changes |
|---|---|---|
| `workflow-packaging` | Workflow scripts are delivered with LF line endings on all platforms | `ptp-full-run.js` → `ptp-full-apply.js` (2 scenarios) |
| `workflow-packaging` | Cached workflow scripts are CRLF-self-healed before named-workflow invocation | "Full-run launch heals…" scenario: `/ptp:full-run`, `ptp-full-run`, `Workflow({ name: 'ptp-full-run' })` |
| `workflow-packaging` | Named-workflow invocations use the plugin-qualified name | `ptp:ptp-full-run`, `ptp-full-run`, `/ptp:full-run`, `workflows/ptp-full-run.js`, grep pattern `ptp-(full-run|branch-prep)` → `ptp-(full-apply|branch-prep)` |
| `codex-mode` | Dual-reviewer Codex-phase decision honors codex.mode | `/ptp:full-run` → `/ptp:full-apply` |
| `codex-mode` | Convergence gates accept a mode-skipped Codex phase as success | `ptp-full-run` → `ptp-full-apply`; "full-run does not halt…" scenario; "the run phase" → "the apply phase" |
| `review-loop` | Dual-reviewer orchestrators order phases as main-then-reviewer | `/ptp:full-run`, `ptp-full-run` workflow |
| `review-loop` | Convergence gates preserve mode-skip-as-success symmetrically | `workflows/ptp-full-run.js`, `ptp-full-run` |
| `run-at-model` | Effort is injected as a prompt directive, not a parameter | `workflows/ptp-full-run.js` / `ptp-full-run.js` `effortDirective` refs |
| `run-at-model` | Adopt run-at-model in /ptp:apply at the change's effort.md model/effort | `ptp-full-run` cross-refs ("as `ptp-full-run` instructs", "like `ptp-full-run`'s missing-`effort.md`") |

The `run-at-model` capability is **not** renamed — its "run" means execute-at-a-model, a generic
mechanism. Only its illustrative references to the renamed full-run file/skill change.

**No additional capability delta is required under the widened scope.** A fresh grep of
`openspec/specs/**/spec.md` confirms the only apply-phase "run" *prose* in any canonical spec is the
phrase "the run phase" in `codex-mode` (line ~96), which falls inside the already-MODIFIED
"Convergence gates accept a mode-skipped Codex phase as success" requirement — its delta already
rephrases that closing scenario to "before the apply phase". Every other canonical-spec "run" is
either the generic verb (e.g. `deploy` "watches the run", `review-prd` "the run proceeds") or an
identifier already covered by these four deltas. So the four deltas (`workflow-packaging`,
`codex-mode`, `review-loop`, `run-at-model`) exhaust the apply-phase "run" surface in the specs.

## Verification

Final grep over the **active** tree (excluding `openspec/changes/archive/`, which is immutable
history and legitimately keeps the old names, **and** this change's own folder
`openspec/changes/0029_01_rename-full-run-to-full-apply/`, which names the old token as the rename's
subject — so the check stays robust whether or not the planning artifacts have been committed) for
`full-run`, `ptp-full-run`, `ptp:ptp-full-run`, `/ptp:full-run`, `ptp-full-run.js` must return zero
matches. Then
`npx -y openspec validate 0029_01_rename-full-run-to-full-apply --strict`.

## Rollback

Pure text rename with no data/state migration; reverting the commit fully restores the prior names.
The version field returns to `0.1.38` on revert.
