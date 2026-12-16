# Add the PTP-owned `ptp-brainstorming` and `ptp-writing-plans` skills

## Why

PTP's two planning steps are still supplied by an external plugin whose brainstorming skill demands
interactive approval gates, a `docs/superpowers/` copy, and a commit, and whose writing-plans skill
mandates pasted implementation code, 2–5-minute microsteps, and per-task commits — behaviors
`commands/plan.md` must override in prose on every run. Owning the two contracts removes the
override tax and the conflicting instructions in one place.

## What Changes

- **NEW** `skills/ptp-brainstorming/SKILL.md`: inspects real repository context before deciding,
  clarifies only consequential ambiguity in interactive mode, assumes-and-records in autonomous mode,
  compares only material alternatives, and persists exactly one decision capsule.
- **NEW** `skills/ptp-writing-plans/SKILL.md`: emits concise dependency-ordered, agent-executable
  checkboxes that name files and outcomes and carry an automated `verify:` check.
- **NEW** `skills/ptp-brainstorming/pressure-tests.md` and `skills/ptp-writing-plans/pressure-tests.md`:
  realistic pressure tests for planning ambiguity, artificial alternatives, and plan verbosity, plus
  the ceremony, history, microstep, rationale-duplication, manual-task, and ordering failure modes.
- Both skills **reference** `skills/ptp-skill-contract/SKILL.md` — the sole owner, per `0057_07`, of
  the artifact-contract pointer, the finding format, the agent-neutrality rule and its delivery
  modes, and the per-skill budget — and restate none of it. Neither claims that contract's
  stated-reason exception to its soft budget, so both hold a body of fewer than 500 words; both carry a
  trigger-only description of ≤25 words (the 10–25-word figure being the program analysis's, not
  `0057_07`'s), and neither contains the string `superpowers`.
- **No caller rewiring.** No `commands/`, `agents/`, `workflows/`, `README.md`, or
  `.claude-plugin/` file references either skill; both are unused until `0057_11`.

## Context

`commands/plan.md` step 2 invokes `superpowers:brainstorming` and `superpowers:writing-plans` and
then spends most of a screen undoing them: "you MUST run it autonomously", "do not ask the user
clarifying questions", "do not pause to get user approval", "do not use AskUserQuestion", and an
explicit override of the upstream default write location, which `commands/plan.md` calls
`docs/plans/`. Upstream 6.3.0 in fact writes to `docs/superpowers/specs/…` (brainstorming) and
`docs/superpowers/plans/…` (writing-plans), so `commands/plan.md`'s own `docs/plans/` is stale; the
replacement bans `docs/plans` — the name the program analysis uses — **and** any other documentation
folder, so both locations are covered. The upstream files
(`~/.claude/plugins/cache/claude-plugins-official/superpowers/6.3.0/skills/brainstorming/SKILL.md`
and `.../writing-plans/SKILL.md`) still carry a `<HARD-GATE>` forbidding progress without human
approval, a mandatory design-doc commit, a fixed "propose 2–3 approaches" count, a plan header that
requires two other Superpowers sub-skills, a five-step TDD microstep template ending in `git commit`,
and a rule to paste code blocks into every step. Each of these is either dead weight or an active
contradiction inside an autonomous OpenSpec pipeline.

`openspec/analysis/ptp-token-reduction.md` records the replacement contract for both capabilities in
its "Replace Superpowers completely with PTP-owned skills" table, and requires the replacements to be
agent-neutral, focused, normally below 500 words, and fronted by a trigger-only description. What
agent-neutrality *means* is owned by `0057_07`'s `skill-contract` capability, which admits two
delivery modes for a Codex role — verbatim inline carriage, always available and the mode used for a
closed-book reviewer, or a read from the plugin's resolved skill path, permitted only where that
path is verified readable and never assumed so. Neither skill file restates that rule; each points
at `skills/ptp-skill-contract/SKILL.md`.
This slice writes those two files and their tests only. The `skills/` tree today contains 43 skills
and no companion files; the two new directories are the first to carry one.

## Goals

- A PTP planning agent can produce a decision capsule and a checkbox plan using only PTP-owned
  instructions, with no Superpowers file loaded.
- The two skills state, in their own text, every behavior `commands/plan.md` currently has to
  override, so a later rewiring can delete that override prose.
- Each skill fits the shared contract's word budget and carries a description that routes only PTP
  planning work.
- Each named failure mode has a pressure test with a stated required behavior, failing behavior, and
  observable check.
- No caller references or invokes either skill, so every existing PTP step runs exactly the skills
  it ran before. (Discovery is not invocation: a skill `description` is model-facing routing surface
  from the moment the file lands. That residual exposure is named under Risks and accepted.)

## Non-goals

- **No rewiring.** `commands/plan.md`, `commands/brainstorm*.md`, the agents, the workflows, and the
  README keep their `superpowers:*` invocations; removing them is `0057_11`.
- **No other replacement skills.** TDD and systematic debugging are `0057_09`; code review and
  verification are `0057_10`.
- **No re-authoring of the compact artifact contract.** The capsule and checkbox shapes here are
  defaults used only when the calling command specifies none; `0057_02`/`0057_03` own the contract.
- **No restatement of the manual-task ban.** `tasks-authoring` owns the executor test, its exemplary
  vocabulary, and the substitute-else-relocate ladder; `ptp-writing-plans` references it.
- **No executable behavioral harness.** The repository has no test runner, and grading agent
  adherence requires an agent; pressure tests ship as fixtures with automated structural checks.
- **No fork of the Superpowers plugin**, and no edit to its cached files.

## Alternatives considered

**A. Two skills, caller-supplied artifact shape, fixture pressure tests. (Chosen.)** Risk: low —
purely additive, and no caller invokes either file until `0057_11`. Effort: four new markdown files.
Blast radius: no wired caller changes; the only runtime exposure is the residual auto-trigger surface
of the two descriptions, named under Risks. Reversibility: delete two directories. Deferring the artifact shape to the
caller is what keeps this slice from colliding with the concurrently-planned compact-artifact slices.

**B. One combined `ptp-planning` skill.** Rejected: the two contracts are invoked at different
pipeline steps, are replaced independently in `0057_11`, and would force every caller to load both
halves — the opposite of the budget this epic exists to enforce.

**C. Fork the two Superpowers files and delete the unwanted sections.** Rejected: the analysis
forbids forking the external plugin, and the originals are built around approval gates,
`docs/superpowers/` artifacts, mandatory commits, and TDD microsteps. Every structural element is a
banned behavior here, so the surviving text would be smaller than a clean rewrite and would carry
upstream framing with it.

**D. Build an executable behavioral test harness now.** Rejected as a slice-scope error: it needs an
agent-driving runner the repository does not have, and it would duplicate the grading the existing
plan/code review loops already perform against the shipped fixtures.

## Design

**Two directories, four files.** `skills/ptp-brainstorming/{SKILL.md,pressure-tests.md}` and
`skills/ptp-writing-plans/{SKILL.md,pressure-tests.md}`. Skills are auto-discovered from `skills/`
(`.claude-plugin/plugin.json` enumerates none), and the harness loads only `SKILL.md`, so the
companion file is inert at runtime; each `SKILL.md` names it in one line marked *maintenance only*.

**`ptp-brainstorming` contract.** Mode is caller-declared (`autonomous` | `interactive`) and
**defaults to autonomous** when unstated, because every PTP pipeline entry point is autonomous.
Autonomous forbids questions, user-question tools, and approval waits, and requires each resolved
ambiguity to appear under `## Assumptions` with its basis. Interactive permits only a question whose
different answers would change the decision, the scope, or a contract — never one the repository
answers — and requests approval once, on the decision. Both modes must read the named files and cite
them. Alternatives are compared only when material; a single viable direction is recorded as such
with its reason, never padded to a count. Output is exactly one capsule at the caller-named path,
in the caller's shape, replacing any previous capsule.

**`ptp-writing-plans` contract.** Inputs are the change's proposal, design (when present), spec
deltas, and capsule. Output is one checkbox file at the caller-named path, usually 5–15 boxes,
dependency-ordered so a box relies only on boxes above it, with the last box verifying the
automatable success criteria. Every box names its exact file paths and its outcome and ends with a
`verify:` check the implementing agent can run and read itself. Bans: pasted implementation code
(a literal is allowed only when the exact bytes are the requirement), 2–5-minute microsteps,
`git add`/`git commit`/`git push`/branch tasks, restated spec or design rationale, and placeholders.

**Description scoping.** Both descriptions are narrow PTP-planning routing sentences rather than the
upstream "You MUST use this before any creative work" shape, so that an installed-but-unwired skill
cannot hijack a general request in the window before `0057_11`.

**Verification design.** The skill files legitimately *contain* the strings `docs/plans`,
`git commit`, and `2-5 minute` because they state those bans, so no check may assert their absence;
the automated checks instead assert budget conformance, description length, absence of the string
`superpowers`, presence of the `skills/ptp-skill-contract/SKILL.md` reference together with the
absence of a restated delivery-mode clause, presence of each ban clause, pressure-test structure,
and — for no-rewiring — that no
file under `commands/`, `agents/`, `workflows/`, `README.md`, or `.claude-plugin/` mentions either
skill name. A working-tree-wide "only these paths changed" check is deliberately not used: the
feature branch carries the other slices of epic `0057`.

## Risks & edge cases

- **A sibling slice defines a competing artifact shape.** Mitigated by deferring to the caller's
  shape and marking the in-skill shape an explicit fallback.
- **`0057_07`'s budget moves.** Its budget is soft — normally under 500 words, exceedable with a
  stated reason in the file. Neither file claims that exception, so the local "fewer than 500 body words" / "at most 25 description words" assertions are
  checks on these two files rather than a second definition of the shared budget; if `0057_07` lands
  a different number, the two files are re-checked there.
- **Auto-trigger before rewiring.** A skill description is routing surface the moment the file
  exists. Mitigated by narrow descriptions; accepted residually, since the skills' behavior is a
  strict subset of what PTP planning already does.
- **Grep-based ban checks contradicting ban text.** Addressed above: all substring checks are
  positive (the ban clause is present), never negative.
- **A missing search root would make the no-rewiring check pass vacuously.** `commands/`, `agents/`,
  `workflows/`, `README.md`, and `.claude-plugin/` all exist in the repository today, and the check
  names all five explicitly, so a silent no-op is not possible.
- **`openspec/` is git-ignored**, so no artifact of this change is committable and no diff-based
  verification may depend on the change folder appearing in `git status`.
- **Word-count fragility.** The count is over the body after the frontmatter fence, so neither file
  may contain a bare `---` line in its body; the checks are run against the files as written.

## Impact

**Affected spec capabilities: two new ones.** `specs/ptp-brainstorming/spec.md` and
`specs/ptp-writing-plans/spec.md` under this change folder are both `## ADDED Requirements` against
capabilities that do not exist in `openspec/specs/` today (34 capabilities, none named for either
skill). No existing capability is modified: `tasks-authoring` and `manual-task-rubric` keep sole
ownership of the manual-task ban and its detection, and `run-at-model`, `full-plan`, and
`plan-multiple` are untouched because no command changes.

**Backwards compatibility:** N/A — pre-production plugin, and the change is purely additive with no
runtime caller.

**Telemetry / docs / migration:** none. No config key, no script, no workflow, no README entry (the
README catalogs commands, not skills). Documentation of the Superpowers migration belongs to
`0057_11`.

## Success criteria

- `skills/ptp-brainstorming/SKILL.md` and `skills/ptp-writing-plans/SKILL.md` exist, each with a
  `name`/`description` frontmatter, a body of fewer than 500 words, and a description of at most 25
  words that routes PTP planning work specifically.
- Neither skill file contains the string `superpowers`; each names
  `skills/ptp-skill-contract/SKILL.md` as the owner of the shared authoring rules, and neither
  restates the agent-neutrality rule or asserts that a Codex role reads it at the plugin's resolved
  skill path — that path read being one of two admissible delivery modes, and one `0057_07` forbids
  assuming.
- `ptp-brainstorming` states: the autonomous default, the no-questions/no-approval-wait rule, the
  consequential-ambiguity-only rule for interactive mode, the inspect-and-cite rule, the
  material-alternatives-only rule with its single-viable-direction escape, single-capsule output at
  the caller-named path, and the bans on a second copy, on `git commit`, and on appended history.
- `ptp-writing-plans` states: caller-named output path and caller-supplied shape, the 5–15 checkbox
  budget, dependency ordering, per-checkbox file naming plus automated `verify:`, deferral of the
  manual-task ban to `tasks-authoring`, and the bans on pasted implementation code, on 2–5-minute
  microsteps, on commit tasks, on repeated rationale, and on placeholders.
- Each `pressure-tests.md` contains at least five `### PT-` scenarios, each carrying **Failure
  mode**, **Setup**, **Prompt**, **Required behavior**, **Failing behavior**, and **Observable
  check**; the brainstorming set covers planning ambiguity and artificial alternatives, and the
  writing-plans set covers plan verbosity.
- A recursive search for either skill name across `commands/`, `agents/`, `workflows/`, `README.md`,
  and `.claude-plugin/` returns no match.
- `npx -y openspec validate 0057_08_ptp-brainstorming-and-writing-plans-skills --strict` passes.

## Source

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_07_superpowers-migration-and-ptp-skill-contract.

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_08_ptp-brainstorming-and-writing-plans-skills\brainstorm.md`
- Design drill-down: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_08_ptp-brainstorming-and-writing-plans-skills\design.md`
- Program analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md`
- Replaced originals: `C:\Users\maaya\.claude\plugins\cache\claude-plugins-official\superpowers\6.3.0\skills\brainstorming\SKILL.md`, `...\writing-plans\SKILL.md`
- Override prose absorbed: `E:\git\AlmogMaayan\ptp\commands\plan.md`
