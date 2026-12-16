# 0057_06 — Prompt and Codex payload compaction

## Why

B1 has compacted what PTP *writes* but not what PTP *renders into context*: 80,846 words of command
files, 198,437 words of skill bodies, a 7,251-word frontmatter description inventory paid on every
routing turn, two agent prompts carrying orchestration history, and a closed-book Codex payload that
re-inlines every artifact on every iteration. This is the last B1 slice, so it also has to measure the
epic's ≥60% reduction criterion against the 0057_01 baseline and record the verdict — a shortfall is a
reportable outcome, not a reason to delete more text.

## What Changes

- **BREAKING** Every `commands/*.md`, `skills/*/SKILL.md`, and `agents/*.md` frontmatter `description`
  is rewritten as a 10–25-word routing sentence (or allowlisted with a rule-scoped reason where a
  disambiguating trigger genuinely cannot fit); the skill inventory drops from 4,931 to ≤800 words and
  the command inventory from 2,255 to ≤900 words.
- **BREAKING** Command files that have an owning skill become thin front doors: ≤300 words, one named
  owner, and a terminal report of change id, state, failures, and next command. Copied rubrics and
  duplicated hard-rule lists are deleted, not summarized.
- **BREAKING** The `ptp` umbrella skill becomes a router plus a policy-owner index instead of a
  restatement of every command and review variant.
- **BREAKING** No `SKILL.md` exceeds 10,000 words: the six oversized skills move operation-specific
  text verbatim into `skills/<name>/references/*.md`, with SKILL.md keeping a section index.
- **BREAKING** `agents/ptp-apply.md` and `agents/ptp-review.md` carry only resolved ids, settings,
  artifact paths, and diff scope; the review-loop, fix-target, and model-dispatch contracts are
  referenced, not restated.
- **BREAKING** The closed-book Codex payload is composed from a per-review-kind required-artifact
  table; `TLDR.md` and `effort.md` are never inlined, `brainstorm.md` only on an explicit
  disputed-decision follow-up, and later fresh-process iterations carry only the current compact phase
  contract plus compact finding state.
- New `scripts/check-prompt-budgets.js` enforces every budget above with a non-zero exit code.
- New `openspec/analysis/ptp-token-reduction-b1-result.md` records the final B1 measurement against the
  0057_01 baseline and the acceptance-criteria verdict.
- Closed-book stays the supported default; no path-based sandbox reads and no resumed-session delta
  prompting are adopted.

## Context

The measured surfaces on this branch are `commands/*.md` (56 files, 80,846 words),
`skills/*/SKILL.md` (43 files, 198,437 words) and `agents/*.md` (2 files, 4,739 words). Only three
command files are under 300 words; six skills exceed 10,000 words, topped by
`skills/ptp-telemetry/SKILL.md` (23,458), `skills/ptp-backlog/SKILL.md` (21,256) and
`skills/ptp-backlog-write/SKILL.md` (19,560), so a narrow action such as reading the backlog loads a
21,000-word entry point. Frontmatter descriptions total 4,931 words across skills, 2,255 across
commands and 65 across agents, and are presented for routing even when the body is never loaded.

Duplication is structural rather than incidental. `commands/plan.md` carries a full copy of the
model/effort rubric that `commands/effort.md` owns, and says so in its own text;
`commands/review-full.md` and `commands/review-plan-full.md` restate the closed-book protocol that
`commands/codex-review*.md` owns; `skills/ptp/SKILL.md` restates every command and review variant that
each command file already describes.

On the Codex side, `commands/codex-review-plan.md` step 1 reads *every* artifact in the change folder —
including `brainstorm.md` and `TLDR.md` — and step 4 inlines all of them under `=== <filename> ===`
delimiters, on every loop iteration, after every fix.

## Goals

- Every frontmatter `description` in `commands/`, `skills/` and `agents/` is 10–25 words, or carries a
  rule-scoped `description-max` exemption with a reason; skill descriptions total ≤800 words and command
  descriptions total ≤900 words.
- Every command file that has an owning skill has a body of ≤300 words and names exactly one owner.
- `skills/ptp/SKILL.md` has a body of ≤600 words and routes rather than restates.
- No `SKILL.md` **body** (the text after the closing frontmatter delimiter, which is what every budget
  here measures) exceeds 10,000 words; moved text is byte-identical to the text it replaced.
- `agents/ptp-apply.md` and `agents/ptp-review.md` each have a body of ≤1,500 words.
- `scripts/check-prompt-budgets.js` exits 0 on a compliant tree and non-zero on each violation class.
- The closed-book Codex payload for each review kind contains only that kind's required artifacts plus
  cited source excerpts, and never `TLDR.md` or `effort.md`.
- `openspec/analysis/ptp-token-reduction-b1-result.md` states, per surface, the 0057_01 baseline count,
  the post-B1 count, the percentage reduction, the measured tree identity, and the measurement method —
  plus the per-surface ≥60% verdicts and the single aggregate ≥60% verdict over the summed corpus
  counts when the baseline corpus was reproducible, or `proxy: unavailable` and **no**
  verdict when it was not.

## Non-goals

- Rewriting any oversized skill's normative contract into a script (analysis option C, "later epics").
- Adopting path-based sandbox reads or resumed-session delta prompting for Codex review.
- Changing `review.maxIterations`, `review.minSeverity`, phase gates, terminal states, stage records,
  fingerprints, or the `VERDICT:` line shape.
- Re-deciding any writer, reader, rubric, docs, or OpenSpec-copy policy owned by slices 0057_02–05.
- Compacting the bodies of `commands/plan.md`, `commands/effort.md`, `commands/apply.md` and the
  `review-plan`/`codex-review*` protocol files beyond removing duplication — those bodies are owned by
  slices 0057_03 and 0057_04. The one exception is the payload-composition change this proposal defines:
  replacing those files' artifact-gathering step with the per-kind required set is in scope here,
  because this slice owns that contract; every other behavior in them stays as 0057_03/04 left it.
- Rewriting archived changes or historical analyses. Citation re-pointing (below) therefore covers the
  active surfaces only — `commands/`, `skills/`, `agents/`, `scripts/`, `workflows/`, and `README.md` —
  and never `openspec/changes/archive/` or `openspec/analysis/`.

## Alternatives considered

1. **Prose rules only ("be brief", no checker).** Lowest effort and touches no tooling. Rejected: the
   source analysis' own diagnosis is that reviewers regenerate removed prose, and it rates the
   word-limits-only option at a "modest and unstable" 20–40% saving
   (`openspec/analysis/ptp-token-reduction.md:85-91`). It would also leave every requirement here
   unverifiable by the applying agent, which the `tasks-authoring` capability forbids.
2. **Machine-first extraction — rewrite the oversized skills as scripts returning JSON.** Largest
   long-term saving and highest determinism. Rejected for this slice: the analysis scopes it to
   "Later epics C — deterministic extraction" after B1 stabilizes
   (`openspec/analysis/ptp-token-reduction.md:109-115`, `379-381`), and rewriting a 21,000-word
   normative state machine into code inside a prompt-compaction slice would put behavior change and
   token reduction in one blast radius.
3. **Chosen: budgets + a checked-in budget checker + verbatim sectioning + a per-kind payload table.**
   One script turns every budget into a command with an exit code, so the task list is agent-verifiable
   and the budgets survive the archive. Sectioning by verbatim move keeps normative contracts intact
   while removing them from a narrow action's entry cost. Cost: one new script and six new
   `references/` folders.
4. **Codex payload: path-based sandbox reads / resumed-session delta prompting.** Rejected by the
   source analysis, which requires closed-book to remain the default until a separate Windows
   experiment covers sandboxed OpenSpec denial, nested PowerShell quoting, transient sandbox spawn
   failure, and reviewer-context loss (`openspec/analysis/ptp-token-reduction.md:318-324`). This slice
   adopts items 1 and 2 of that numbered list only.

## Design

**One new capability, `prompt-compaction`,** owns the rendered-prompt-surface budgets, the
single-owner rule, the Codex payload composition, and the B1 measurement record. No existing capability
is modified: `codex-mode` owns mode resolution and the flag-append rule (both unchanged),
`review-severity` owns the inlined-threshold literal (unchanged), `manual-task-rubric` owns the
banned-manual-task audit instruction (unchanged), and `review-loop` owns iteration and convergence
semantics (unchanged). This slice only changes *which artifacts* the payload carries.

**Front-door rule.** A command is *ordinary* when its owner is a **skill** (e.g.
`commands/status.md` → `skills/ptp-status`); a router-table entry mapping a command to itself or to
another command file leaves it an owner command. Ordinary commands get a body of ≤300 words: argument
parsing, the single owner invocation, and a terminal report of change id, state, failures, and next
command. Commands with no owning skill (`plan`, `effort`, `apply`, `review-plan`, `codex-review*`,
`review-fix`) are themselves the owner of their policy; they appear in the checker's exemption
allowlist — each entry `{ file, rule, reason }`, suppressing only the named rule — and are still bound
by the single-owner rule. Only the 25-word `description-max` ceiling is waivable; a description's
presence, its routing-sentence form, and its 10-word floor never are.

**Policy-owner index.** `skills/ptp/SKILL.md` becomes a router: a command → owning file table and a
policy → owning file table. The checker asserts each indexed policy name resolves to exactly one owner
file, that this file carries the policy as a section heading, and that no other file under `commands/`,
`skills/` or `agents/` carries that same section heading — a duplicate heading is a duplicate owner.
Heading uniqueness is what makes "a policy has one owner" mechanical; a paraphrase that carries neither the owner's
heading nor any of its verbatim phrases is out of reach of both the checker and the signature scan, and
is a follow-up rather than something this slice claims to have eliminated. Those tasks do not
invent their search phrases: each policy's signature set is **derived** from its owner — the owner's
exact section heading text (matched only where it occurs as an actual `##`/`###` heading, never as a
table cell) plus at least one distinctive normative phrase taken verbatim from that section — so the set
is reproducible from the owner file rather than chosen freely at apply time. `skills/ptp/SKILL.md`'s
policy-index rows are excluded from that scan by construction, since naming each policy is the index's
whole purpose.

**Sectioning.** For each `SKILL.md` over 10,000 words, operation-scoped sections move verbatim into
`skills/<name>/references/<section>.md`; `SKILL.md` retains the contract summary plus a section index
naming each reference file and the trigger that loads it. `.gitattributes` already normalizes markdown
to LF, and `scripts/*.js text eol=lf` already covers the new script.

**Codex payload table.** Required inlined artifacts by review kind: `artifact` → `proposal.md`,
`design.md` (when present), `tasks.md`, `specs/**/spec.md`, the authoritative `openspec validate
--strict` result, cited source excerpts; `code` → the contract artifacts (`proposal.md`,
`design.md` when present, `tasks.md`, `specs/**/spec.md`), the merge-base diff, the validate result,
test results, cited source excerpts — except for an uncommitted-working-tree review, which carries the
staged + unstaged + untracked contents instead of a merge-base diff, carries the contract artifacts only
when a change selector was supplied, and carries no validate result; `brainstorm` → `brainstorm.md` plus cited
excerpts, no validate; `prd` → `prd.md` plus cited excerpts, no validate. `TLDR.md` and `effort.md` are
never inlined for any kind. `brainstorm.md` is inlined for kind `artifact` only when a specific finding
disputes a decision's source. On iteration ≥2 with a fresh Codex process, the payload carries the
*current* text of that same required set plus compact open and rejected finding state — never an
earlier version of an artifact, an unchanged unrelated file, or narrative iteration history.

**Measurement.** The result record consumes 0057_01's baseline and method; if 01's tooling is absent at
apply time the fallback is a rendered-entry-point sweep over the same representative corpus — the words
actually loaded per corpus action, never a flat `wc -w` sweep of every file in the globs — with the
method named in the record; if that corpus cannot be reproduced at all, the record reports the proxy as
unavailable and issues no ≥60% verdict.
Where input-token attribution is unavailable, the record states the word-count proxy result and marks
the telemetry criterion explicitly pending, exactly as the acceptance criterion allows.

## Risks & edge cases

- **A 25-word description degrades routing.** Trigger-heavy descriptions such as `ptp-analyze`'s carry
  real signal. Mitigated by a 10-word floor and by requiring the sentence to name both what the surface
  does and when to reach for it. If a description cannot be written under 25 words without losing a
  disambiguating trigger, the surface is recorded in the checker's exemption allowlist with the reason.
- **Moved text breaks `path:line` citations** into the six split skills. Mitigated by a repo-wide grep
  for `skills/<name>/SKILL.md:` citations and a re-point task.
- **A verbatim move silently drops a paragraph.** Mitigated by verifying that the post-split `SKILL.md`
  plus its `references/*.md` together carry every heading and at least the word count of the pre-split
  file, compared against the pre-edit file captured from the **working tree** immediately before the edit —
  not `git show HEAD:<path>`, which holds pre-epic text because slices 0057_01–05 apply uncommitted.
- **Sibling-slice collisions** on `commands/review*.md` and `skills/ptp-review-loop/SKILL.md` with
  slice 0057_04. Mitigated by the ordering assumption: this slice applies last and only removes
  duplication that 04 left behind.
- **Empty and boundary cases for the checker:** a file with no frontmatter, a description spanning
  multiple YAML lines or written as a quoted block scalar, a skill with no `references/` folder, and a
  zero-word description must each be handled rather than crashing.
- **Concurrent measurement drift:** the result record must be produced from the tree as it stands after
  every B1 slice has applied, not mid-slice; the record names the commit it measured.
- **The ≥60% criterion may not be met.** The record states the shortfall and the criterion verdict
  honestly rather than being tuned to pass; a failing verdict is a reportable outcome of this slice,
  not a reason to delete more text.

## Impact

- New capability spec `openspec/specs/prompt-compaction/spec.md` (created on archive from this change's
  delta). No existing spec capability is modified.
- Runtime surfaces touched: all `commands/*.md`, all `skills/*/SKILL.md`, both `agents/*.md`,
  new `skills/<six>/references/*.md`, new `scripts/check-prompt-budgets.js`, new
  `openspec/analysis/ptp-token-reduction-b1-result.md`.
- Backwards compatibility: N/A — pre-production plugin. No config key, stage record, marker,
  fingerprint, or `VERDICT:` line shape changes. Every behavior contract keeps its existing owner except
  the two this slice takes: the prompt-surface budgets and the closed-book payload composition, both
  newly owned by `prompt-compaction`.
- Docs: `README.md` is owned by slice 0057_05. This slice does not edit its **catalog text**: it
  verifies that no README catalog entry quotes a frontmatter description it just rewrote and reports any
  such drift rather than fixing it. Re-pointing a `path:line` citation inside `README.md` after the
  sectioning split is the one permitted README edit, because that citation would otherwise be wrong.
- Telemetry: no writer changes; this slice reads 0057_01's attributed baseline.

## Success criteria

- `node scripts/check-prompt-budgets.js` exits 0 on the post-change tree.
- Skill frontmatter descriptions total ≤800 words; command descriptions total ≤900 words; every
  individual description in `commands/`, `skills/` and `agents/` is 10–25 words or listed as an
  exemption with a reason.
- Measured over bodies (text after the closing frontmatter delimiter): every command file with an
  owning skill is ≤300 words; `skills/ptp/SKILL.md` is ≤600 words; no
  `SKILL.md` exceeds 10,000 words; each agent file is ≤1,500 words.
- The closed-book payload assembly in `commands/codex-review*.md` and `skills/ptp-review-loop/SKILL.md`
  names the per-kind required set and never inlines `TLDR.md` or `effort.md`.
- `openspec/analysis/ptp-token-reduction-b1-result.md` exists and states per-surface baseline count,
  post-B1 count, percentage reduction, the measured tree identity, the method, and the telemetry-pending
  note when input-token attribution is unavailable — with the per-surface ≥60% verdicts **and** one
  aggregate ≥60% verdict over the summed counts when the baseline corpus was
  reproducible, or `proxy: unavailable` and no verdict when it was not.
- `npx -y openspec validate 0057_06_prompt-and-codex-payload-compaction --strict` passes.

## Source

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_01_telemetry-attribution-and-baseline, 0057_04_compact-readers-and-review-rubrics (which transitively carries 0057_02 and 0057_03), 0057_05_compact-status-archive-docs-and-openspec-copies.

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_06_prompt-and-codex-payload-compaction\brainstorm.md`
- Source analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md` — "Prompt and skill changes", the "Command and skill prompts" evidence table, "Review redesign" > "Keep Codex review closed-book by default", and the Acceptance criteria bullets on description budgets and the 60% reduction criterion.
