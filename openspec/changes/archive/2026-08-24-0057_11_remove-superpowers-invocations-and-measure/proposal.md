# Remove every active Superpowers invocation and measure B2 independently

## Why

Epic B2 has written seven PTP-owned replacement skills and a shared skill contract, but nothing calls
them: 36 `superpowers:<capability>` invocations across 18 active files still route PTP's brainstorming,
planning, TDD, debugging, review and verification discipline into an external plugin, `README.md` still
lists that plugin as a required install, and the plugin manifest still advertises it. Until the callers
move, B2 has cost tokens and delivered no independence. This slice completes B2 — it rewires every
caller, drops the dependency from the installation and documentation surface, proves the result, and
measures what B2 actually cost or saved without borrowing B1's savings.

## What Changes

- **Rewire all 36 invocation sites** in 18 files onto the PTP-owned skills: `superpowers:brainstorming`
  to `ptp-brainstorming`, `writing-plans` to `ptp-writing-plans`, `systematic-debugging` to
  `ptp-systematic-debugging`, `test-driven-development` to `ptp-test-driven-development`,
  `requesting-code-review` to `ptp-requesting-code-review`, `receiving-code-review` to
  `ptp-receiving-code-review`, `verification-before-completion` to `ptp-verification-before-completion`.
- **Delete the override prose** that exists only to undo Superpowers behavior (the `docs/plans/` write
  path override and the "the skill defaults to …" sentences), which the replacement skills now state
  themselves.
- **Rename the main-agent reviewer identity** from `superpowers` to `ptp` in every value that is written
  — stage records, `reviewers` arrays, role arguments, terminal labels — while every reader accepts the
  legacy literal as the same identity.
- **Rename the workflow review result fields** `superpowersFixes`/`codexFixes` to the role-based
  `mainFixes`/`reviewerFixes`, add `mainAgent`/`reviewerAgent` so the agent identity is not lost, and
  read the legacy fields from old workflow results.
- **Drop Superpowers from the dependency surface**: the `README.md` prerequisite row and fallback
  sentence, the plugin description and the `superpowers` keyword, command descriptions, agent and
  workflow prose, and the "Superpowers phase / Superpowers-only" wording (which becomes main-phase /
  main-only). The composed-with wording becomes "OpenSpec and Codex"; Superpowers survives only in the
  migration note stating that conflict-free PTP operation requires it absent or disabled.
- **Add a static independence gate** — one `grep` command, owned by the `superpowers-migration`
  capability — asserting that no active runtime surface carries a `superpowers:` invocation other than the
  migration note's citation of the `superpowers:using-superpowers` hook skill, and an
  end-to-end PTP run performed with PTP-owned skills only.
- **Add a `compare` subcommand** to `scripts/ptp-token-baseline.js` and capture B2's own measurement:
  this slice's pre/post rewiring delta, a scope-list attribution against the frozen 0057_01 baseline
  with B1-shared files excluded from the headline, and the Superpowers skill bodies PTP no longer loads.
- **Leave history alone**: archived changes under `openspec/changes/archive/` and the README changelog
  rows are not rewritten. (This repository keeps no `CHANGELOG.md`; the README table is the changelog.)

## Context

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_01_telemetry-attribution-and-baseline, 0057_07_superpowers-migration-and-ptp-skill-contract (which creates the `superpowers-migration` capability this slice extends and writes the README migration note this slice must preserve), 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills.

**Known cross-slice issue to resolve during plan review — two skill-test harnesses.** Sibling slices
0057_09 and 0057_10 each independently plan their own skill-checking script: 0057_09 adds
`scripts/ptp-skill-behavior-tests.js` with `skills/*/behavior-tests.md` fixtures, and 0057_10 adds
`scripts/ptp-skill-pressure-check.js` with a `tests/pressure/code-review-skills.json` corpus. 0057_08
uses neither, verifying its two skills with inline `node -e` commands, and 0057_07's shared skill
contract owns no harness at all. 0057_09's design carries an adopt-or-create check, but it names only
`0057_07`/`0057_08` as prior art and therefore will not detect 0057_10's script. Applied as planned, B2
ships two overlapping conformance harnesses, two fixture formats, and three verification styles for the
same seven skills. This slice deliberately adds no third harness (its independence gate is a single
`grep`, and its measurement extends 0057_01's existing tool), but it cannot fix the duplication without
editing sibling artifacts.

**Settled during plan review (this slice's record, requiring no sibling edit).** Two harnesses are
accepted as intentional, with a stated ownership boundary rather than an overlap:
`scripts/ptp-skill-behavior-tests.js` (0057_09) owns **behavioural conformance** — does each of the seven
skills do what its contract says, one `behavior-tests.md` fixture per skill, covering all seven;
`scripts/ptp-skill-pressure-check.js` (0057_10) owns **adversarial pressure** — does a code-review skill
hold its line under the specific pressures its corpus encodes, scoped to the review skills alone. A check
belongs to exactly one of them: contract conformance to the first, pressure resistance to the second, and
neither re-implements the other's fixtures. 0057_08's inline `node -e` checks stay as they are; its two
skills are covered by the behaviour harness once 0057_09 lands. This slice adds no third harness, and its
own gate (one `grep`) and measurement (an extension of 0057_01's existing tool) are outside both, which is
why the boundary can be recorded here without reopening a sibling.

**A second cross-slice interaction, smaller.** 0057_04 modifies the `manual-task-rubric` requirement
whose title is *"Superpowers artifact rubric detects banned manual tasks in `tasks.md`"* and keeps that
title. Renaming it here would collide with that slice's `MODIFIED` block, so this slice rewires the
rubric's prose in `commands/review-plan.md` but leaves the requirement title to 0057_04 or a follow-up.

The repository state this slice acts on: 36 invocation sites in `commands/` (13 files), `agents/` (2),
and `skills/` (3 more); `Superpowers` prose in 39 files including `README.md`,
`.claude-plugin/plugin.json`, and `workflows/ptp-full-apply.js`; and eight spec capabilities that name
Superpowers (`codex-mode`, `manual-task-rubric`, `review-brainstorm`, `review-loop`, `review-prd`,
`review-severity`, `run-at-model`, `status`). The analysis's B2 section directs exactly this work and
its acceptance criteria, and states the limitation this slice must respect: no measurement attributes
token cost to Superpowers, so B2 is justified on independence and must not claim B1's savings.

## Goals

- No active runtime surface invokes a `superpowers:` skill, and the gate that proves it is one command.
- PTP's documented prerequisites, plugin metadata, and command descriptions describe a plugin that
  composes OpenSpec and Codex, with the Superpowers migration note as the only mention.
- A record written after this slice names the main **phase** `ptp` (the phase being identified by the
  skill set that governs it, while the agent that filled the role is carried in `mainAgent`); a record
  written before it is still read correctly, by every reader, with no fallback and no fabricated value.
- An old `workflows/ptp-full-apply.js` review result still yields fix counts after the field rename.
- B2's measured result is published with its scope, its exclusions, and its unavailable parts named.

## Non-goals

- **No behavior redesign.** The seven replacement skills' contracts are 0057_08/09/10's; this slice
  changes call sites, not discipline.
- **No new skill and no third test harness.** The independence gate is a `grep`; the measurement extends
  `scripts/ptp-token-baseline.js`.
- **No rewriting of history.** Archived changes under `openspec/changes/archive/` and the README
  changelog table keep their Superpowers wording.
- **No coexistence support.** 0057_07 declared coexistence a separately tested compatibility mode; this
  slice publishes that policy, it does not discharge it.
- **No plugin version bump.** 0057_12 owns the epic's single major bump.
- **No artifact-shape, rubric, or prompt compaction.** Those are B1's slices, and every file they and
  this slice both touch is excluded from B2's headline rather than split.
- **No change to `review.minSeverity`, the iteration cap, the fingerprint algorithm, the stable finding
  key, or any convergence gate.** Only the identity written into them changes.

## Alternatives considered

**A. Rewire, rename with legacy-tolerant readers, measure with a scoped comparison. (Chosen.)** The
only option that satisfies both acceptance criteria — no active `superpowers:*` invocation, and PTP
running with Superpowers absent — while leaving every already-written record readable and keeping B1's
savings out of B2's number.

**B. Rewire the invocations but keep the `superpowers` identity string.** Cheaper: no reader changes, no
spec deltas, no result-field migration. Rejected because the stored identity would then name a plugin
PTP no longer uses, which is the drift this program exists to remove, and the analysis explicitly
directs the rename.

**C. Rename without legacy tolerance.** Simplest readers. Rejected: every existing `stages/*.json`
marker in the repository carries `["superpowers", …]`, and a strict reader would silently demote them —
a converged code marker would stop authorizing its skip, forcing redundant reviews.

**D. Measure B2 against the 0057_01 baseline directly, headline included.** Rejected: by the time this
slice runs, the B1 slices have compacted many of the same files, so the difference would credit B2 with
B1's reductions — precisely what the analysis forbids.

## Design

See `design.md`. The three non-obvious decisions: the rename is owned by one capability and only four
requirements that write or compare a literal are modified (five of the eight Superpowers-naming
capabilities are already being modified by B1 siblings); the result fields are renamed in pairs with the
agent identity moved into its own fields; and the measurement classifies every file as B2-only, shared
with B1, or external, and headlines only the first.

## Risks & edge cases

- **Sibling `MODIFIED` collisions.** Mitigated by choosing the four requirements no sibling touches and
  by putting the vocabulary in `superpowers-migration`, a capability only 0057_07 creates.
- **A legacy code marker losing its skip authority.** Condition 6 compares a literal set; mitigated by
  the tolerance clause carried in the modified predicate itself, not only in the migration capability.
- **An old workflow result silently reporting zero fixes.** Mitigated by requiring the legacy field to be
  read and by forbidding a defaulted zero when neither field is present.
- **A replacement skill missing at apply time** (0057_08/09/10 not yet applied) would rewire callers onto
  nothing. Mitigated by a preflight task that aborts unless all seven skill files exist.
- **`Superpowers` appears legitimately after the change** — in the migration note and in history — so the
  independence gate asserts the absence of the `superpowers:` invocation token, not of the word:
  `openspec/changes/archive/` is outside its roots by construction, and the README changelog rows,
  which are inside them, name the plugin by word only and so carry no token to match.
- **B2's headline may be a net increase.** Seven new skill files are B2's cost while its saving is mostly
  external (skill bodies no longer loaded). Reporting an increase honestly is the correct outcome; the
  analysis already accepts B2 on independence rather than on token savings.
- **The Superpowers plugin cache may be absent** on the measuring machine, making the external saving
  unmeasurable; it is then recorded `unavailable` with the reason, never zero.
- **A `SessionStart` hook from an installed Superpowers plugin can still inject its skills.** Stated in
  the docs per 0057_07; removing PTP's calls does not and must not claim otherwise.

## Impact

- **Modified capabilities:** `review-loop` (2 requirements), `review-severity` (1), `status` (1).
- **Extended capabilities:** `superpowers-migration` (5 added requirements), `token-baseline` (1 added).
- **Files:** 18 files rewired under `commands/`, `agents/`, `skills/`; prose in about 20 more including
  `README.md`, `.claude-plugin/plugin.json`, `workflows/ptp-full-apply.js`;
  `scripts/ptp-token-baseline.js` gains a subcommand; new frozen records under `baselines/`.
- **Backwards compatibility:** readers stay tolerant of every legacy value and field; writers emit only
  the new ones. Pre-production plugin, so no consumer contract is broken.
- **Runtime behavior:** no PTP-owned call site requests or loads a Superpowers file. An independently
  installed plugin's own `SessionStart` hook remains outside PTP's reach, so this is a statement about
  PTP's call sites, not a guarantee that no Superpowers skill is ever injected into a session.
- **B2's measured result**, read from the two frozen records `baselines/b2-result.json` and
  `baselines/b2-attribution.json`, both produced under counting rule 1 over the same scope list:
  - **slice-local delta** — `+45` words over the 18 `b2`-classified files this comparison could
    measure (`b2-pre` → `b2-post`): the rewiring itself is close to word-neutral, the replacement
    invocations being the same length as the ones they replace.
  - **B2-scope attribution** — `+2796` words against the frozen `0057_01` program baseline, of which
    8 files are `added`: the seven replacement skills and the skill contract, which did not exist at
    that baseline, are counted as B2's cost. 16 `shared` files are excluded from both headlines and
    named individually in each record — `commands/brainstorm.md`, `commands/brainstorm-only.md`,
    `commands/plan.md`, `commands/plan-multiple.md`, `commands/review-full.md`,
    `commands/review-plan.md`, `commands/review-plan-full.md`, `commands/review-plan-loop.md`,
    `commands/codex-review.md`, `commands/status.md`, `agents/ptp-apply.md`, `agents/ptp-review.md`,
    `skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
    `skills/ptp-review-loop/SKILL.md`, and `README.md`. **No B1 saving is claimed here**: a shared
    file's reduction is structurally unavailable to this headline, never split or prorated.
  - **external skill bodies** — measured, not `unavailable`: all 7 Superpowers bodies PTP stops
    loading were readable on the measuring machine and total `-7257` words, reported beside the
    in-repository headline and never added into it.
  - **Measurement caveat, stated rather than hidden:** 11 scope-listed paths are reported as scope
    defects because the capture corpus covers `commands/*.md` and `skills/*/SKILL.md` only — the
    `agents/`, `workflows/`, `scripts/`, `.claude-plugin/`, `README.md`, `behavior-tests.md`,
    `pressure-tests.md` and `references/` entries are in neither captured record, so their words enter
    no figure above rather than being estimated.

## Success criteria

- `! grep -rno "superpowers:[a-z-]*" commands agents skills workflows scripts README.md .claude-plugin |
  grep -v ":superpowers:using-superpowers$"` exits `0` — no match is the pass condition, and the leading `!`
  makes that condition a zero exit status rather than the `1` a selecting-nothing `grep -v` returns. It is
  a token-level filter, not a line-level one,
  so a forbidden invocation sharing a line with the admitted citation is still caught. The one admitted
  occurrence is the migration note's citation of the hook skill `superpowers:using-superpowers`, which
  `0057_07` requires the note to name.
- The seven `skills/ptp-*/SKILL.md` replacement files exist and every rewired call site names one of
  them; no call site names a skill that does not exist.
- `README.md` has no Superpowers prerequisite row and no "Without Superpowers, PtP falls back …"
  sentence; `.claude-plugin/plugin.json` has no `superpowers` keyword and its description names OpenSpec
  and Codex. The migration note is README prose, not manifest metadata, so `README.md` still carries it
  while the manifest description names Superpowers nowhere at all.
- A stage record written after this change carries `reviewers` containing `"ptp"`; a marker carrying
  `["superpowers","codex"]` still satisfies condition 6 of the code-marker skip predicate and still
  renders in `/ptp:status`.
- A workflow review result carrying only `superpowersFixes`/`codexFixes` is read as
  `mainFixes`/`reviewerFixes`; a result carrying neither is reported as unknown, not as zero.
- `node scripts/ptp-token-baseline.js compare …` writes **two** frozen records — `baselines/b2-result.json`
  (this slice's own rewiring delta) and `baselines/b2-attribution.json` (B2's whole-epic cost and saving
  against the frozen 0057_01 baseline) — each with a headline covering only B2-scope files, each listing
  every B1-shared file as excluded, and each marking the external block measured or `unavailable`.
- `npx -y openspec validate 0057_11_remove-superpowers-invocations-and-measure --strict` passes.
- *(Not a checkbox — no agent can install or uninstall a plugin on the operator's machine.)* On a machine
  where the Superpowers plugin is not installed, `/ptp:plan` and `/ptp:review-full` complete without a
  missing-skill error. The automatable stand-in is the static gate plus an end-to-end run that loads only
  PTP-owned skills.

## Source

- Analysis: `openspec/analysis/ptp-token-reduction.md` — *Replace Superpowers completely with PTP-owned
  skills* (final paragraphs on migration, stage-record renaming, and installation prerequisites), *Epic
  B2*, and the B2 acceptance criteria.
- Brainstorm: `openspec/changes/0057_11_remove-superpowers-invocations-and-measure/brainstorm.md`
- Depended-on artifacts: `openspec/changes/0057_01_telemetry-attribution-and-baseline/` (the
  `token-baseline` capability and `scripts/ptp-token-baseline.js`),
  `openspec/changes/0057_07_superpowers-migration-and-ptp-skill-contract/` (the `superpowers-migration`
  capability and the skill contract), `openspec/changes/0057_08…`, `0057_09…`, `0057_10…` (the seven
  replacement skills).
