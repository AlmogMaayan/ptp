# 0057_10_ptp-code-review-and-verification-skills

## Why

PTP's review and completion discipline is currently borrowed from the external Superpowers plugin, so the
quality gates PTP depends on are neither PTP's to specialize nor PTP's to keep. This slice adds the three
PTP-owned replacements — review requesting, review receiving, and verification before completion — with an
automated gate, so the later rewiring slice has something verified to point at.

## What Changes

- Add `skills/ptp-requesting-code-review/SKILL.md`: contract compliance first, code quality second, emitting
  only structured findings and no review essay.
- Add `skills/ptp-receiving-code-review/SKILL.md`: verify every finding against current code and artifacts,
  reject false positives and stale findings, fix only confirmed defects, re-run the relevant verification.
- Add `skills/ptp-verification-before-completion/SKILL.md`: fresh, risk-proportional evidence per completion
  claim, reported as the command and its result or as the unresolved gap.
- Add `tests/pressure/code-review-skills.json`: the pressure-case corpus, covering false-positive findings,
  premature completion claims, and contract-versus-code review separation.
- Add the automated conformance and coverage gate over the three skills and the corpus to
  `scripts/ptp-skill-behavior-tests.js` — the single canonical path for PTP's one generic skill harness,
  shared with `0057_09`: created here if this slice applies first, extended here if `0057_09` created it.
  The harness carries no skill content; skill names, rule prefixes, categories, and denylisted tokens live
  in the fixture's `meta` block. See `design.md > The shared harness`.
- Add the `code-review-skills` spec capability.
- No caller is rewired: every existing `superpowers:*` invocation stays exactly as it is.

## Context

PTP borrows seven capabilities from the Superpowers plugin. Three of them govern review and completion,
across **14 invocation sites in 10 files**: `superpowers:requesting-code-review` twice
(`skills/ptp-review-loop/SKILL.md:769`, `agents/ptp-review.md:160`);
`superpowers:receiving-code-review` eleven times (`skills/ptp-review-loop/SKILL.md:836,990`,
`agents/ptp-review.md:189`, `commands/review-fix.md:64`, `commands/review-full.md` twice,
`commands/review-plan-full.md`, and the four `commands/*review*loop*.md` files that carry it —
`codex-review-loop`, `codex-review-plan-loop`, `codex-review-prd-loop`, `review-loop`;
`review-plan-loop` does not); and `superpowers:verification-before-completion` once
(`agents/ptp-apply.md:72`). Those files carry Superpowers behavior that contradicts PTP orchestration — a
subagent-dispatch template, `BASE_SHA`/`HEAD_SHA` git recipes, and blocking "stop and ask your human
partner" instructions that an autonomous review loop cannot execute.

The replacements must fit machinery that already exists. `openspec/specs/review-loop/spec.md` owns the stable
finding key, the rejection carry-over set, the manual-check / tests-required filter, the per-kind
verification step, and the review-convergence marker; `openspec/specs/review-severity/spec.md` owns the
`Low < Medium < High < Critical` order, the in-scope / below-threshold partition, and the fail-safe treatment
of an unlabeled severity. A replacement skill that restated any of those would create a second definition of
one fact, which is the duplication this program exists to remove.

The repository ships Markdown instructions and two Node scripts (`scripts/ptp-otel-sink.js`,
`scripts/ptp-telemetry-analyze.js`); it has no `package.json` and no test runner. The `tasks-authoring`
capability forbids any task a human must perform, observe, or confirm, so the pressure tests this slice ships
must be executable by the implementing agent without a person in the loop.

## Goals

- Three PTP-owned skills exist under `skills/`, each agent-neutral, each conforming to the `0057_07` PTP skill
  contract and word budget, each stating its rules with stable rule ids.
- `ptp-requesting-code-review` emits the six fields `0057_07`'s finding format defines (key, severity,
  location, defect, evidence, remedy), filling `key` by applying `review-loop`'s stable-key schema without
  restating it, so its findings are consumable unchanged by that schema, the severity partition, and the
  rejection carry-over set.
- `ptp-receiving-code-review` **states, as pinned rules**, that a false-positive or stale finding is
  rejected with a recorded reason, that only defects verified against the file's current content are
  confirmed, and that no step blocks on a human. What is verified here is that each rule is present and that its
  pinned decisive clause is retained verbatim (rule id plus `ruleAnchor`) — not that its every word is
  unchanged; whether an agent obeys the rule is behavioral and out of scope, per *Non-goals*.
- `ptp-verification-before-completion` **states, as pinned rules**, that a completion claim is admitted
  only with evidence produced in the current run, proportional to the claim's risk, and that a declared
  not-applicable verification is distinct from an unresolved gap — again verified as rule presence and decisive-clause
  retention, not as whole-text equality and not as model behavior.
- The pressure gate exits `0` on the shipped tree and non-zero when any skill loses a rule, exceeds its
  budget without an explicit stated reason, or leaves a pressure category uncovered.

## Non-goals

- Rewiring any caller. No `superpowers:*` invocation is removed, replaced, or reworded — that is `0057_11`.
- Replacing the other four Superpowers capabilities (`0057_08`, `0057_09`).
- Defining the shared PTP skill contract itself, including the word budget (`0057_07`).
- Changing the review loop, the severity threshold, the stable-key schema, the carry-over set, the
  manual-check filter, the stage records, or any review command or agent.
- Grading model output. The gate proves contract conformance and case coverage, not that a model answered a
  pressure case correctly Consequently no goal or success criterion of this slice asserts a
  behavioral outcome; the corpus is called a *pressure-case* corpus because of what its cases describe, not
  because anything here executes them.
- Bumping the plugin version, editing `README.md`, or editing `.claude-plugin/plugin.json` (`0057_12`).

## Alternatives considered

1. **Fork or trim the Superpowers skill files into `skills/`.** Lowest authoring effort and preserves wording
   exactly. Rejected: the analysis forbids forking or editing the external plugin, and the forked text carries
   subagent dispatch and human-in-the-loop rules that contradict `ptp-run-at-model`'s nesting budget and the
   loops' autonomy. Reversible but wrong-shaped, and it would need rewriting at `0057_11` anyway.
2. **One combined `ptp-code-review` skill covering all three behaviors.** Fewer files, one contract statement.
   Rejected: the three fire at different points — the review pass, the per-finding confirmation step, and any
   completion claim — so a combined file would be loaded whole at each of the three, increasing exactly the
   per-invocation token load this program is reducing. Blast radius of the split is nil; the split is the
   cheaper option at runtime.
3. **Ship the skills now and test them in `0057_11`.** Smaller slice. Rejected: `0057_11` removes the old
   invocations, so if the replacements are ungated at that moment the rewiring has no evidence to rely on and
   a regression would land silently on every review path at once.
4. **Grade the pressure cases with a `claude plugin eval` suite.** The correct long-term mechanism.
   Rejected as this slice's gate: it is early-access gated and cannot be assumed available, so a task
   depending on it may be unrunnable. The corpus is nevertheless authored in a grader-ready shape
   (`mustContain` / `mustNotContain`) so adopting such a harness later needs no rewrite of the cases.

## Design

Three skill directories, one `SKILL.md` each, plus one JSON corpus and one Node checker. `design.md` carries
the full drill-down; the load-bearing decisions are:

- **Apply the key schema; never restate it.** `ptp-requesting-code-review` emits all six fields of
  `0057_07`'s finding format. It states the shape of the key *material* — repo-relative forward-slash path
  plus first cited line for code, artifact basename plus nearest enclosing `##`/`###` heading for artifacts,
  and a summary of at most 60 characters — and fills `key` by applying `review-loop`'s schema. The schema's
  normalization, bucketing, and truncation rules are cited and written down only in `review-loop`, so this
  slice adds no second key definition.
- **Cite, never restate.** The three skills reference `review-loop` and `review-severity` for the stable-key
  schema, the manual-check / tests-required filter, the severity partition, the carry-over set, and the
  per-kind verification step, and reproduce none of them.
- **Autonomy specialization.** An unverifiable or unclear finding is `REJECTED` with the reason
  `unverifiable: <what could not be checked>`. The skills never instruct an agent to stop and ask a human,
  because the loops that will call them are autonomous.
- **Rule ids plus anchors.** Every normative bullet carries an id (`RCR-n`, `RCV-n`, `VBC-n`) that the
  corpus binds to, and every case carries a `ruleAnchor` — a verbatim phrase from that rule — the checker
  requires to still occur in the skill body. The id alone would only prove a label survived; the anchor is
  what makes deleting or rewording a rule fail the checker.
- **Automated gate.** `node scripts/ptp-skill-behavior-tests.js` validates frontmatter, each skill's exact
  pinned trigger `description`, `0057_07`'s soft whole-file budget and its stated-reason exemption,
  agent-neutrality across the whole file, absence of `superpowers:` references, the enumerated
  off-vocabulary and agent-specific-tool denylist, the pinned capability references and
  forbidden-restatement patterns, the finding record's field list, the fixture schema, the pinned rule-id
  set, bidirectional rule coverage, `ruleAnchor` retention, unique case ids, and coverage of the three
  mandated pressure categories.

## Risks & edge cases

- **`0057_07`'s contract lands differently than assumed.** Mitigation: the checker reads its budget from a
  single named constant, and the skills state only the conformance points the checker enforces, so aligning
  with `0057_07` is a one-constant edit. If `0057_07` publishes a shared checker, this slice's checker becomes
  its caller rather than a second implementation.
- **Two definitions of the finding record.** Mitigation: `0057_07` owns the six-field format; among these
  three skills the fields are written out once, in `ptp-requesting-code-review`, and the other two reference
  it. The spec delta states this ownership so a later edit cannot quietly copy it, and narrowing the field
  set would have to amend `0057_07` rather than this capability.
- **Derived pins can go stale.** The fixture pins two values their owners define — the finding record's
  field list (`0057_07`) and the four severity labels (`review-severity`) — because neither capability
  publishes a machine-readable export and parsing their prose by position would break on an unrelated edit.
  Mitigation: each pin names its source, task `5.6` verifies it verbatim at implementation time, and the
  durable fix — a stable machine-readable marker in each owning capability that the shared harness reads —
  is named here as follow-up work outside this slice, which may edit neither capability.
- **Drift against `review-loop`.** If the stable-key schema or the severity domain changes, the new skills
  must not be a stale mirror. Mitigation: they emit key *material* and severity *labels* only, and cite the
  owning capability for everything else.
- **A second conformance harness.** `0057_09` planned its own runner for the same seven skills, and
  `0057_11` flags the overlap for this review to settle. Mitigation: both slices now use the one canonical
  path `scripts/ptp-skill-behavior-tests.js` (`design.md > The shared harness`), so neither has to detect
  the other; task `0.1` checks the path before any script is written. Two harnesses are not an accepted
  outcome.
- **Skills unused until `0057_11`.** A skill nothing calls can rot. Mitigation: the checker runs over them on
  every invocation, and `0057_11`'s rewiring is gated on it.
- **Word budget versus completeness.** The receiving skill is the densest of the three. Mitigation: rule ids
  plus citations instead of prose; examples limited to one line each; no rationalization tables.
- **JSON corpus drift.** A case naming a deleted rule, or a rule with no case, silently weakens the gate.
  Mitigation: the checker enforces both directions and fails on either.
- **Empty or malformed corpus.** Mitigation: the checker fails on unreadable JSON, a non-array root, a missing
  required field, a duplicate id, and an empty case list, rather than passing vacuously.
- **Windows path handling.** The checker resolves paths from its own location and normalizes separators, so it
  behaves identically from any working directory.

## Impact

- **New capability:** `code-review-skills` (`openspec/changes/0057_10_.../specs/code-review-skills/spec.md`).
- **Cited, unmodified capabilities:** `review-loop`, `review-severity`, `tasks-authoring`. No requirement in
  any existing spec changes; no existing behavior changes.
- **Files added:** three `skills/*/SKILL.md`, `tests/pressure/code-review-skills.json`, and the resolved
  shared harness — `scripts/ptp-skill-behavior-tests.js` when no harness exists yet and this slice creates
  it, otherwise the existing harness path task `0.1` resolved, which is **modified** rather than added and
  is the only pre-existing file this slice may touch. `tests/` is a new top-level directory
  and is not gitignored.
- **Backwards compatibility:** N/A — caller-preserving and behaviorally additive. Every current review path
  keeps invoking the Superpowers skills until `0057_11`; the shared harness only gains passes.
- **Docs / telemetry / migration:** none. README, `plugin.json`, and the version history are untouched; the
  `plugin-docs` capability constrains command documentation and these three additions register no command.

## Success criteria

- The resolved skill harness — `node scripts/ptp-skill-behavior-tests.js` unless task `0.1` resolved a
  different existing path — exits `0`.
- `npx -y openspec validate 0057_10_ptp-code-review-and-verification-skills --strict` passes.
- Task `7.1`'s dependency-free Node probe over the three new `SKILL.md` files reports `clean` — zero
  `superpowers:` occurrences. (Stated as the probe the tasks actually run, not as a `grep` invocation the
  plan never executes and Windows may not provide.)
- Task `7.2`'s comparison against the task `0.3` baseline — per-file digests plus status subtraction —
  shows this change touched no file under `commands/`, `agents/`, `workflows/`, and no pre-existing file
  under `skills/`. (Stated against the baseline rather than as a bare `git diff`, which on a tree already
  dirty from a sibling slice would both fail spuriously and hide a real edit.)
- None of the enumerated off-vocabulary tokens — `Blocker`, `Major`, `Minor`, `Nit`, `Trivial`,
  `Warning`, `ACCEPTED`, `APPROVED`, `NEEDS-FIX`, `PENDING` — appears in any of the three skill bodies,
  asserted by the checker's denylist check. (That check is a closed list, so it is evidence of no drift
  onto a *known* off-vocabulary token, not proof that every token used is on-vocabulary.)

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_10_ptp-code-review-and-verification-skills\brainstorm.md`
- Analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md` (the
  "Replace Superpowers completely with PTP-owned skills" table, rows for `superpowers:requesting-code-review`,
  `superpowers:receiving-code-review`, `superpowers:verification-before-completion`)
- Existing machinery: `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-severity\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\tasks-authoring\spec.md`
- Replaced behavior read in full at
  `C:\Users\maaya\.claude\plugins\cache\claude-plugins-official\superpowers\6.3.0\skills\{requesting-code-review,receiving-code-review,verification-before-completion}\SKILL.md`

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_07_superpowers-migration-and-ptp-skill-contract.
