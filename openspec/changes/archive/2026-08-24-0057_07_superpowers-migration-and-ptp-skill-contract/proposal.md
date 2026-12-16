# Define the Superpowers migration policy and the shared PTP skill contract

## Why

Epic B2 replaces seven `superpowers:*` capabilities with PTP-owned skills across three authoring slices
and one rewiring slice. Written without a shared contract first, those four slices would each invent
their own finding shape, their own Codex-side delivery rule, and their own size discipline — reproducing
the mirrored-policy defect the token-reduction analysis exists to remove. This slice ships that contract,
and the migration policy that says which environment PTP is actually supported in, before any
replacement skill is written.

## What Changes

- Add `skills/ptp-skill-contract/SKILL.md`: one PTP-owned reference holding the shared artifact-shape
  pointer, the structured-finding emission format (stable key, severity, location, defect, evidence,
  remedy), the agent-neutrality rule, and the per-skill `SKILL.md` budget.
- Declare the supported migration, in a *Supported environment and coexistence* section of that same
  file: conflict-free operation of PTP's **replacement skills** requires Superpowers **absent or
  disabled**. The declaration is scoped to those skills and their authoring slices — it is not a claim
  about the plugin as it ships today, which still lists Superpowers as a prerequisite and still invokes
  it, and becomes the published prerequisite only when 0057_11 lands.
- Record that an independently installed Superpowers plugin can still inject
  `superpowers:using-superpowers` through its own `SessionStart` hook, and that PTP cannot neutralize
  another plugin's hook — so removing PTP's own invocations does not guarantee that no agent ever
  invokes a Superpowers skill.
- Declare coexistence an explicitly out-of-scope, separately testable compatibility mode with a named
  test obligation.
- Add one `README.md` caveat carrying the hook fact, which is true today.
- Add two capabilities, `skill-contract` and `superpowers-migration`; extend `plugin-docs` by one
  requirement.

## Context

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers.

The analysis section *Replace Superpowers completely with PTP-owned skills* names seven replacements
(`ptp-brainstorming`, `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`,
`ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`), then
states four cross-cutting rules that belong to none of them individually: agent neutrality, the
structured-finding format, the per-skill budget, and the shared-reference rule. It also states the
migration constraint — an installed Superpowers `SessionStart` hook is outside PTP's reach — and directs
that coexistence be treated as a separate, separately tested compatibility problem.

The repository confirms the hook constraint is real: PTP's active `superpowers:*` references live in its
own commands, skills, and agents, and rewriting all of them changes nothing about a hook another plugin
registers.

## Goals

- One file owns every rule shared by the seven replacements; no replacement skill needs to restate one.
- A Codex role and a Claude role are bound by the same PTP-owned text, with the delivery difference
  written down rather than left to each authoring slice.
- The environment PTP claims to support is stated, and the claim PTP must not make is stated with it.
- Later B2 slices can be reviewed against a fixed rubric instead of against each other.

## Non-goals

- **No replacement skill is created.** `ptp-brainstorming` and its six siblings belong to 0057_08–10.
- **No caller is rewired and no `superpowers:*` invocation is removed.** That is 0057_11.
- **No installation-prerequisite change, no plugin description/keyword edit, no README migration
  walkthrough.** Today `README.md` lists Superpowers as required and PTP still invokes it; publishing
  "conflict-free PTP requires Superpowers absent or disabled" as user guidance now would contradict a
  live prerequisite. 0057_11 moves that text when it becomes true.
- **No plugin version bump.** 0057_12 owns the epic's single major bump; a per-slice bump here would
  contradict it.
- **No coexistence support and no precedence test.** The policy names the obligation; it does not
  discharge it.
- **No restatement of the compact artifact contract.** 0057_02/0057_03 own it; this slice cites it.
- **No change to `review.minSeverity`, `review.maxIterations`, stage records, fingerprints, or the
  stable-key computation.** The finding format is an emission shape layered over those owners.

## Alternatives considered

**A. Reference skill + separate policy capability. (Chosen.)** The authoring contract binds 0057_08–10;
the migration policy binds 0057_11 and the docs. Separate capabilities let 0057_11 satisfy the policy
without touching the authoring rubric, and let a future coexistence epic extend the policy without
re-opening the rubric. Cost: two new capabilities rather than one.

**B. One combined capability.** Fewer moving parts, but it fuses an authoring rubric with a deployment
policy, so every B2 slice loads material it does not need and any edit to either touches both. Rejected
as the same mirrored-policy defect in miniature.

**C. Inline the shared shapes into each replacement skill; add no reference.** Self-contained skills,
attractive for a Codex role that may not resolve a second file. Rejected: seven copies of the finding
format is exactly the duplication the epic removes, the 500-word per-skill budget cannot hold the shared
shapes plus each skill's own method, and the Codex-side problem is solved by the delivery rule (inline
carriage of the *same* text) rather than by seven divergent copies.

## Design

See `design.md`. The three non-obvious decisions: capability naming follows the existing
prefix-stripping convention (`ptp-skill-contract` → `skill-contract`); the agent-neutrality rule admits
two delivery modes and bans only a weakened third; and the README edit is scoped to the one fact that is
true before 0057_11 lands.

## Risks & edge cases

- **A Codex role cannot always reach the plugin's resolved skill path.** The read-only reviewer is
  deliberately closed-book, and a `workspace-write` main run is rooted at the user's project rather than
  at the plugin cache. Mitigated by admitting verbatim inline carriage as a first-class mode and
  requiring a path read to be verified rather than assumed.
- **The contract could become a second artifact-shape authority.** Mitigated by the requirement that it
  cites 0057_02's contract and restates none of it; a duplicated shape is a defect.
- **The 500-word budget could be read as binding the reference itself,** which would force the shared
  material back into the seven skills. Mitigated by stating the exemption and replacing it with a
  no-duplication obligation.
- **The README caveat could be read as announcing the dependency removal.** Mitigated by an explicit
  prohibition in the requirement and by leaving the prerequisite row untouched.
- **Dependency skew.** 0057_02/0057_03 are planned concurrently, so their artifact-shape wording may
  settle after this slice is written. Mitigated by citing the capability by name rather than copying any
  shape text, so a late wording change cannot falsify this slice.
- **A later slice quietly widens the finding format.** Mitigated by making the six fields the closed set
  and requiring an extension to amend this capability rather than an individual skill.

## Impact

- **New capabilities:** `skill-contract`, `superpowers-migration`.
- **Modified capability:** `plugin-docs` (one added requirement).
- **Files:** create `skills/ptp-skill-contract/SKILL.md`; modify `README.md` (one added subsection).
- **Runtime behavior:** none. No command, agent, or workflow changes; no config key; no persisted
  artifact changes shape. Nothing invokes the new skill until 0057_08.
- **Backwards compatibility:** N/A — pre-production plugin, and no existing surface is altered.

## Success criteria

- `skills/ptp-skill-contract/SKILL.md` exists with a trigger-only description and contains the finding
  format's six fields, the agent-neutrality rule with both delivery modes, the transitive-closure delivery
obligation and the banned fallback, the
  per-skill budget with its four bans, the seven replacement-skill names, and a citation of the compact
  artifact contract with no restated artifact shape.
- No `superpowers:*` invocation is added or removed by this change, and no file under `commands/`,
  `agents/`, or `workflows/` is modified.
- `README.md` gains the `SessionStart`-hook caveat and does not gain any statement that Superpowers is
  no longer required; the existing prerequisite row is byte-identical.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are byte-identical after the change.

  The three criteria above are measured against the **pre-slice baseline** captured in `tasks.md` §1, not
  against `HEAD`: this epic applies its slices onto a single uncommitted feature branch, and 0057_03
  (a declared dependency), 0057_05, and 0057_06 already modify `commands/`, `agents/`, and `README.md` in
  the same working tree.
- `npx -y openspec validate 0057_07_superpowers-migration-and-ptp-skill-contract --strict` passes.

## Source

- Analysis: `openspec/analysis/ptp-token-reduction.md` — *Replace Superpowers completely with PTP-owned
  skills*, *Epic B2*, and the B2 acceptance criteria.
- Brainstorm: `openspec/changes/0057_07_superpowers-migration-and-ptp-skill-contract/brainstorm.md`
- Prior art consulted: `skills/ptp-run-at-model/SKILL.md` (the `main=codex` self-contained-prompt rule),
  `commands/codex-review-plan.md` (closed-book rationale), `skills/ptp-review-loop/SKILL.md` (stable
  finding key), `openspec/specs/review-severity/spec.md` (severity domain),
  `skills/ptp-workflow-cache-heal/SKILL.md` (the plugin cache path shape).
