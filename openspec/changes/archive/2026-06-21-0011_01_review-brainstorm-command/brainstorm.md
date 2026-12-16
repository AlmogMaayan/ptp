# Brainstorm — `/ptp:review-brainstorm` command + `ptp-review-brainstorm` skill

> Autonomous brainstorm (non-interactive subagent — no clarifying questions were asked;
> assumptions are documented inline so a reader can revisit them). This is the durable
> handoff to `/ptp:plan` for change `0011_01_review-brainstorm-command`.

## Problem / intent

The ptp flow has an **artifact-quality gate** (`/ptp:review-plan`) that audits a change's
`proposal.md` / `design.md` / `tasks.md` / spec deltas **after** `/ptp:plan` and before
`/ptp:apply`. But there is **no gate one step earlier** — nothing audits the `brainstorm.md`
that `/ptp:plan` consumes as its source of truth. A thin or hand-wavy brainstorm (only one
real option, no tradeoffs, no recommendation, undocumented assumptions) silently produces
thin OpenSpec artifacts, and the first place that surfaces is `/ptp:review-plan`, after the
plan is already written. The fix is a **read-only brainstorm-quality gate** that sits between
`/ptp:brainstorm` (step 1) and `/ptp:plan` (step 2).

The user's explicit asks:

1. Add **both** a command (`commands/review-brainstorm.md`) **and** a skill
   (`skills/ptp-review-brainstorm/SKILL.md`). The rubric/protocol lives in the skill; the
   command is a **thin wrapper** that references it — the `commands/config.md` +
   `skills/ptp-config/SKILL.md` split pattern, NOT review-plan's inline-rubric pattern.
2. The review runs at **opus.high** via `ptp-run-at-model` (read-only → skips the branch
   guard but still wraps the audit work in the opus.high subagent and relays the result —
   exactly as `review-plan.md` does).
3. **Read-only**: edits nothing, fixes nothing, triggers no other ptp command. Reports
   findings + a verdict and recommends the next step (PASS → `/ptp:plan <change-id>`;
   WARN/FAIL → re-run `/ptp:brainstorm` to revise — do NOT hand-edit the brainstorm here).
4. A **brainstorm-specific rubric** (do NOT copy review-plan's artifact rubric verbatim).
   Since a brainstorm precedes OpenSpec artifacts, there is **no `openspec validate` step** —
   a deliberate difference from review-plan that must be called out.

## Context / grounding (verified)

- `commands/review-plan.md` is the model: read-only, no branch guard, runs steps 2–6 via
  `ptp-run-at-model` at `opus.high`, inline rubric, Critical/High/Medium/Low classification,
  PASS/WARN/FAIL verdict, report-don't-fix, triggers no other command.
- `commands/brainstorm.md` (step 1) writes `openspec/changes/<id>/brainstorm.md` and is the
  source of the brainstorm content shape: 2–3 options with concrete tradeoffs (what it
  changes / risk-blast-radius / effort / reversibility / interaction with existing specs), a
  recommended option with rationale, documented assumptions, a clean handoff to `/ptp:plan`.
- `commands/brainstorm-only.md` writes the change-agnostic
  `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`. So a brainstorm lives in **one of
  two** locations — the command must handle both, mirroring `/ptp:plan`'s Preconditions
  ordering (prefer the change-scoped file; else the general one).
- `commands/config.md` + `skills/ptp-config/SKILL.md` is the canonical thin-command →
  delegated-skill split: the command holds only frontmatter + a short `## Steps` (invoke the
  skill, then STOP) + `## Hard rules`; the skill holds the full methodology.
- `skills/ptp-run-at-model/SKILL.md`: caller supplies `<model>.<effort>` + a work
  description; read-only commands skip the branch guard but still wrap; one foreground
  subagent; relays `completed` / `refused` / `needs-human-action`.
- `skills/ptp-change-selector` resolves a change argument (bare id / `epic:` / `story:` /
  omitted). review-plan's empty-argument default is "review ALL active changes."
- The repo models commands/skills as OpenSpec **spec capabilities** (one capability dir per
  feature: `config`, `run-at-model`, `version-command`, …). So this change adds a new
  capability spec delta. The closest template is the archived
  `0008_01_version-command-and-shared-skill` (a command + a shared skill).

## Options considered

### Option A — Thin command + dedicated skill, mirroring review-plan's flow but retargeted (RECOMMENDED)

`commands/review-brainstorm.md` is a thin wrapper: frontmatter (`description`,
`argument-hint`), a short body that (a) states the read-only / no-branch-guard posture, (b)
runs the outer abort-preconditions (selector disambiguation that must STOP and ask — the
per-change brainstorm-file existence check is NOT an outer abort but a rubric step inside
the skill, where a missing file is a Critical finding), then (c) invokes `ptp-run-at-model` at
`opus.high` with the work being "run the `ptp-review-brainstorm` skill over the resolved
scope," and (d) lists `## Hard rules`. All the substance — locating the brainstorm file, the
rubric, the classification, the verdict, the report shape — lives in
`skills/ptp-review-brainstorm/SKILL.md`.

- **What it changes:** two new files (command + skill), a README registration, a version
  bump in both manifests, and one new capability spec delta.
- **Risk / blast radius:** very low. Purely additive, read-only, edits nothing in any target
  repo. No existing command or skill changes behavior. The only "wiring" risk is getting the
  thin-command ↔ skill seam and the `ptp-run-at-model` invocation phrasing consistent with the
  existing pattern — a documentation-consistency concern, not a runtime one.
- **Effort:** small. Five-ish files, all markdown/JSON, modeled closely on existing files.
- **Reversibility:** trivially reversible (delete two files, revert README + manifests + spec
  delta). Pre-production, additive.
- **Interaction with existing specs:** adds a new capability (e.g.
  `specs/review-brainstorm/spec.md`), the same way `version-command` and `config` are modeled.
  Touches `plugin-docs` conceptually (README catalog) but follows the established convention of
  putting the command's own behavior in its own capability rather than editing `plugin-docs`
  (which slice 0009_03 used specifically for README/registration work). **Assumption:** a new
  `review-brainstorm` capability is the right home — consistent with how every other
  command+skill pair in this repo is modeled.

### Option B — Inline rubric in the command, no dedicated skill (review-plan's actual shape) (REJECTED)

Copy review-plan's structure literally: keep the whole rubric inline in
`commands/review-brainstorm.md`, no skill.

- **Why rejected:** the user **explicitly** wants a dedicated skill. Beyond the directive,
  factoring the rubric into a skill is the better fit anyway: it matches the repo's thin-command
  convention (`config`, `version`), lets the rubric be referenced/evolved in one place, and
  keeps the command file scannable. review-plan keeping its rubric inline is a historical
  artifact, not a pattern to imitate here.
- **Tradeoff lost:** slightly fewer files. Not worth contradicting the explicit ask.

### Option C — Generalize into a shared "artifact reviewer" skill that both review-plan and review-brainstorm consume (REJECTED — over-engineering)

Extract a single shared review skill parameterized by `kind ∈ {brainstorm, plan}` (echoing
how `ptp-review-loop` is parameterized by `kind`/`reviewer`), and refactor review-plan to use
it too.

- **Why rejected:** YAGNI. review-plan's inline rubric works and is out of scope; refactoring
  it is blast-radius this change doesn't need and the user didn't ask for. A brainstorm rubric
  and an artifact rubric audit genuinely different objects (pre-artifact options/tradeoffs vs.
  proposal/spec-delta consistency + `openspec validate`), so a shared parameterized skill would
  carry two largely disjoint rubric bodies behind one switch — more coupling, not less. If a
  third reviewer ever appears, extraction can happen then with evidence.
- **Tradeoff lost:** a theoretical single source of truth for "review verdict vocabulary." But
  the vocabulary (Critical/High/Medium/Low, PASS/WARN/FAIL) is small and stable; duplicating a
  short scale is cheaper than the coupling.

## Recommendation

**Option A.** It satisfies every explicit user constraint (command + skill, thin wrapper,
opus.high via `ptp-run-at-model`, read-only, brainstorm-specific rubric, no validate step),
matches the repo's strongest existing convention (the `config`/`version` thin-command split),
and carries the least risk. Option B contradicts the explicit ask; Option C is speculative
generalization.

## Design detail for the recommended option

### File locating (the one piece review-plan doesn't have)

review-plan loads artifacts from a known folder. review-brainstorm must instead **locate the
brainstorm file**, mirroring `/ptp:plan`'s Preconditions ordering:

1. If the selector resolves to a change id, prefer
   `openspec/changes/<change-id>/brainstorm.md` (the `/ptp:brainstorm` output).
2. If that change-scoped file is absent, fall back to an
   `openspec/brainstorms/*-brainstorm.md` general brainstorm (the `/ptp:brainstorm-only`
   output). **Assumption:** when the selector is a change id but no change-scoped file exists,
   the skill may review a general brainstorm only if one is **unambiguously associated** —
   defined deterministically as: the general file names the change id (or its `NN_` story /
   `epic:` token) in its filename or body, and **exactly one** general file matches; zero or
   two-or-more matches mean no fallback, so the missing change-scoped brainstorm is the finding
   (Critical — see rubric). When
   the argument is empty, the analogue of review-plan's "review all active changes" is "review
   each active change's `brainstorm.md`"; a general-only brainstorm with no change folder is
   out of scope for the empty-argument default (it has no change id to key on) — documented as
   an assumption.

### Brainstorm-specific rubric (retargeted, NOT copied)

| # | Check | Worst severity if failed |
|---|-------|--------------------------|
| 1 | **Existence & non-placeholder** — the brainstorm file exists and has real content (not an empty stub / restated heading). | Critical (missing) / High (placeholder) |
| 2 | **≥2 real options with tradeoffs** — at least two options, each with the four tradeoff axes (what it changes / risk-blast-radius / effort / reversibility) **and** interaction-with-existing-specs. A single option is acceptable only with an explicit, reasoned "only one viable" statement. | High (no real second option) / Medium (options present but thin tradeoffs) |
| 3 | **Clear recommendation with rationale** — one option is marked recommended and says *why*. | High (no recommendation) / Medium (recommendation without rationale) |
| 4 | **Assumptions documented** — where a real choice was made autonomously, it is captured as an inline assumption. | Medium |
| 5 | **Scope / blast-radius addressed** — the brainstorm reasons about what the change touches and its risk. | Medium |
| 6 | **Interaction with existing specs considered** — cites/relates to existing capabilities where relevant. | Medium |
| 7 | **Usable handoff to `/ptp:plan`** — enough concrete substance that `/ptp:plan` can transcribe it into proposal/design/tasks/spec-deltas without re-deciding the direction. | High (unusable) / Medium (usable but gaps) |

Classification + verdict reuse review-plan's vocabulary verbatim:

- **Critical** — brainstorm file missing entirely (nothing to review / `/ptp:plan` has no source).
- **High** — placeholder/empty content; no real second option (and no "only one viable"
  rationale); no recommendation; the brainstorm is not a usable handoff.
- **Medium** — shallow tradeoffs, recommendation without rationale, undocumented assumptions,
  scope/blast-radius unaddressed, spec-interaction not considered, usable-but-gappy handoff.
- **Low** — nits: wording, formatting, ordering.
- **PASS** — no Critical or High. **WARN** — High present, no Critical. **FAIL** — any Critical.

### Deliberate difference from review-plan: NO `openspec validate`

review-plan's rubric step 1 runs `npx -y openspec validate <id> --strict`. A brainstorm
precedes any proposal/spec, so **there is nothing to validate** — the skill omits that step and
states the omission explicitly, so a reader doesn't think it was forgotten.

### Report + next-step

- **Single change/file:** findings grouped by severity → verdict → next step (PASS →
  `/ptp:plan <change-id>`; WARN/FAIL → re-run `/ptp:brainstorm` to revise — never hand-edit
  the brainstorm here, mirroring review-plan's "report, don't fix").
- **All changes (empty argument):** a summary table (`change-id → PASS/WARN/FAIL` + counts)
  then a detail block per non-PASS change.

### Where this sits in the flow / README

A `/ptp:review-brainstorm` entry under **Step 1 — Brainstorm** in the step-by-step workflow
(as the optional gate after brainstorm, before plan), plus a Quick-reference-card line and a
`ptp-review-brainstorm` row in the Skills table. The flow diagram comment stays
`brainstorm → plan → apply → review → archive`; review-brainstorm is an *optional* gate, like
review-plan, so the canonical 5-step line is unchanged.

## Handoff to `/ptp:plan`

This brainstorm gives `/ptp:plan` everything it needs: the chosen approach (Option A), the
exact file set (command + skill + README + both manifests + a new capability spec delta), the
rubric to encode in the skill, the read-only/opus.high/`ptp-run-at-model` posture, the
file-locating precondition, and the deliberate no-validate difference. Next: `/ptp:plan
0011_01_review-brainstorm-command`.

## Documented assumptions (collected)

1. **New capability spec.** This change gets its own `review-brainstorm` capability spec
   delta, consistent with how every command+skill pair in this repo is modeled (`config`,
   `version-command`, `run-at-model`). Not folded into `plugin-docs`.
2. **Empty-argument default.** Mirrors review-plan: review every **active change's**
   `brainstorm.md`. General `openspec/brainstorms/` files with no change folder are out of
   scope entirely (no change id to key on). The command is selector-only — `ptp-change-selector`
   resolves change selectors, not file paths — so a general file enters review only via the
   deterministic association fallback for a resolved change, never as a standalone file-path argument.
3. **Missing change-scoped brainstorm = Critical.** When a selector names a change but no
   `openspec/changes/<id>/brainstorm.md` exists (and no unambiguous general brainstorm is
   associated), the verdict is FAIL with a Critical "no brainstorm to review" finding and the
   recommendation to run `/ptp:brainstorm <change-id>` first.
4. **Version bump 0.1.21 → 0.1.22** in both `.claude-plugin/plugin.json` and
   `.claude-plugin/marketplace.json`, in lockstep (both currently carry `0.1.21`).
