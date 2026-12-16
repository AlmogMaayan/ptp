# Brainstorm — 0057_10_ptp-code-review-and-verification-skills

Autonomous brainstorm run inside `/ptp:plan` (no user questions; every ambiguity resolved here and
recorded under **Assumptions**).

## Context

The PTP token-reduction analysis (`openspec/analysis/ptp-token-reduction.md`, epic B2) requires PTP to
own every capability it currently borrows from the external Superpowers plugin. Three of the seven are
review/completion capabilities:

| Superpowers capability | PTP replacement | Required behavior (analysis rows 254-256) |
|---|---|---|
| `superpowers:requesting-code-review` | `ptp-requesting-code-review` | contract compliance first, code quality second; emit only structured findings (stable key, severity, location, defect, evidence, remedy); no rubric restatement, no review essay |
| `superpowers:receiving-code-review` | `ptp-receiving-code-review` | verify every finding against current code/artifacts; reject false positives and stale findings; fix only confirmed defects; re-run relevant verification; no performative agreement |
| `superpowers:verification-before-completion` | `ptp-verification-before-completion` | fresh evidence per completion claim, proportional to risk; report the command and result, or the unresolved gap |

Current callers (`skills/ptp-review-loop/SKILL.md:769,836`, `agents/ptp-review.md:160,189`,
`commands/review-fix.md:64`, five `commands/*review*loop*.md` files) still invoke the `superpowers:*`
skills. **This slice rewires none of them** — that is `0057_11`'s job. This slice only adds the three
replacement skills and their automated pressure tests.

The three skills must produce findings the existing review machinery already knows how to handle:
`openspec/specs/review-loop/spec.md` (stable-key schema, rejection carry-over, manual-check/tests-required
filter, severity partition, per-kind verification) and `openspec/specs/review-severity/spec.md`
(`Low < Medium < High < Critical`, in-scope/below-threshold partition, fail-safe for unlabeled severity).

The current Superpowers files were read in full: `requesting-code-review` (421 words plus a
`code-reviewer.md` subagent template), `receiving-code-review` (913 words), and
`verification-before-completion` (580 words).

## What is worth preserving vs. trimming

**Preserve (the real gates):**

- Reviewer works from crafted context, never session history (requesting).
- Verify-before-implement; reject technically wrong feedback with reasoning; YAGNI check (receiving).
- No completion claim without fresh evidence from a command run *now*; name the command and its result
  (verification).
- The forbidden performative vocabulary ("You're absolutely right", "Great point", gratitude) — cheap to
  state, and it is the failure mode these loops actually exhibit.

**Trim (cost without value in PTP):**

- The `code-reviewer.md` subagent-dispatch template and the "dispatch a `general-purpose` subagent" rule.
  PTP dispatch is owned by `ptp-review-loop` / `ptp-run-at-model` / `ptp-agent-roles`; a second dispatch
  rule would contradict the nesting budget.
- `BASE_SHA`/`HEAD_SHA` git recipes and the worked example transcript (the loop already captures the
  merge-base diff).
- "Ask your human partner / stop and ask for clarification" — PTP review loops are autonomous; a blocking
  question is not an available move.
- Narrative examples, rationalization tables, "your human partner" framing, GitHub thread-reply advice.
- Superpowers' absolutist "run the FULL command" — PTP needs risk proportionality (an artifact-only change
  verifies with `openspec validate --strict`, not a test suite; a brainstorm/PRD review verifies `N/A`).

## Design questions resolved (autonomously)

### Q1 — Who owns the stable key?

`ptp-review-loop` step (d) computes the stable key today, and the `review-loop` capability owns the schema
(code key: normalized path + line bucket + severity + 60-char summary; artifact key: basename + nearest
heading + 60-char summary). If `ptp-requesting-code-review` also computed keys there would be two
definitions of one fact — exactly the duplication this epic exists to remove.

**Decision:** the reviewer skill emits **key material**, not a computed key: repo-relative path with
forward slashes and the first cited line (code), or artifact basename and the nearest enclosing
`##`/`###` heading (artifact), plus a 60-character-or-shorter one-line summary. The consumer computes the
key per `review-loop`. The analysis row's "stable key" requirement is satisfied by emitting sufficient,
stable, drift-tolerant key material. The three new skills cite `review-loop`/`review-severity` and restate
neither schema, nor filter, nor partition.

### Q2 — One capability or three?

**Decision: one** new capability, `code-review-skills`. The three skills share one finding record, one
conformance checker, one pressure-test corpus, and one no-rewiring boundary; three capabilities would have
to restate all four. Sibling slices `0057_08`/`0057_09` group their skills the same way.

### Q3 — What is a "behavior/pressure test" in a repo with no test framework?

The repo has no `package.json`, no test runner, and no eval harness; it ships Markdown skills plus two Node
scripts. `tasks-authoring` forbids any task a human must perform or confirm, so "run the skill and judge
the output by hand" is not writable as a task.

Options considered:

- **(A) Prose pressure-test cases only, inside the skill files.** Cheapest, but nothing is executable and
  the epic's success criterion ("pass realistic pressure tests") stays unverifiable. Also inflates the
  skills past their word budget. Rejected.
- **(B) `claude plugin eval` suite.** The right long-term mechanism for grading prompt behavior, but it is
  early-access gated and cannot be assumed present in this environment; a task depending on it may be
  unrunnable. Rejected as this slice's gate — the case file is nevertheless authored in a shape a grader
  can consume later.
- **(C, chosen) A machine-checkable case corpus plus a Node conformance/coverage checker.** Each skill
  states its rules with stable rule ids (`RCR-n`, `RCV-n`, `VBC-n`).
  `tests/pressure/code-review-skills.json` holds one record per pressure case: `id`, `skill`, `ruleId`,
  `category`, `scenario`, `expectedVerdict`, `mustContain`, `mustNotContain`.
  `node scripts/ptp-skill-pressure-check.js` exits non-zero unless every case resolves to a real rule id in
  the named skill, every rule id is covered by at least one case, each of the three mandated categories is
  covered, ids are unique, and every skill passes contract conformance (frontmatter name matches its
  directory, trigger-only description within budget, body within the word budget, no `superpowers:`
  reference, no agent-specific tool name).

**Honest limitation, recorded rather than hidden:** (C) proves contract conformance and case coverage —
that each pressure scenario is authored, wired to the rule that decides it, and carries a deterministic
expected verdict. It does not run a model. Grading a model's answer is out of scope here and belongs to
whatever eval harness the epic later adopts; the case records are authored in a grader-ready shape
(`mustContain` / `mustNotContain`) so that adoption needs no rewrite of the corpus.

### Q4 — Autonomy specialization for `ptp-receiving-code-review`

Superpowers says: if a finding is unclear, STOP and ask. Inside an autonomous review loop there is nobody
to ask, and stopping would strand the loop. **Decision:** an unverifiable or unclear finding is `REJECTED`
with the reason `unverifiable: <what could not be checked>` — never silently confirmed, never blocking.
That keeps the loop's carry-over semantics intact (a rejection is recorded with its reason) and never
fabricates a confirmation.

### Q5 — Risk proportionality for `ptp-verification-before-completion`

The iron law stays: no completion claim without evidence produced in this run. What changes is *what
counts*: the evidence must be proportional to the risk of the claim, and PTP's per-kind verification
(tests/lint/typecheck for code, `npx -y openspec validate <id> --strict` for artifacts, `N/A` for
brainstorm/PRD) is owned by `review-loop` and cited, not restated. A legitimately not-applicable
verification is reported as a **declared N/A with its reason**, which is distinct from an **unresolved
gap**; conflating the two would either block brainstorm loops or launder real gaps.

## Chosen design (summary)

1. Three skill directories under `skills/`, each a single `SKILL.md`, agent-neutral (no Claude-only tool
   names, no Codex-only invocation), conforming to the `0057_07` PTP skill contract and word budget.
2. One shared finding record — stable key material, severity, location, defect, evidence, remedy — stated
   once, in `ptp-requesting-code-review`, and referenced by the other two.
3. Rule ids in every normative bullet, so tests bind to rules and rules cannot be silently deleted.
4. `tests/pressure/code-review-skills.json` plus `scripts/ptp-skill-pressure-check.js` as the automated gate.
5. No caller rewiring, no README/version/manifest edits, no `superpowers:*` removal.

## Alternatives considered (top level)

- **Fork or trim the Superpowers files.** Rejected: the analysis forbids forking the external plugin, and
  the files carry dispatch and human-in-the-loop rules that contradict PTP orchestration.
- **One combined `ptp-code-review` skill.** Rejected: the three are invoked at different points (review
  pass, confirmation step, completion claim) and a single file would be loaded whole at each of them — the
  opposite of the epic's goal.
- **Ship the skills without tests, and test in `0057_11`.** Rejected: `0057_11` removes the old
  invocations; if the replacements are unverified at that point, the rewiring has no gate to pass.

## Assumptions

- **A1.** `0057_07` publishes the shared PTP skill contract (frontmatter shape, trigger-only description,
  word budget, agent-neutrality, "cite the owner, never restate"). This slice conforms to it and states
  only the conformance points its checker enforces. If `0057_07`'s published budget differs from the
  analysis's "normally below 500 words", the checker reads the budget from the single constant `0057_07`
  defines; until then the constant is local to the checker and set to 500 body words.
- **A2.** Capability name `code-review-skills` collides with nothing: the 33 existing specs contain no such
  name.
- **A3.** The plugin major-version bump belongs to `0057_12`; this slice edits neither `plugin.json` nor the
  README version history.
- **A4.** Skills are discovered from `skills/*/SKILL.md` with no manifest registration (confirmed:
  `.claude-plugin/plugin.json` lists no skills), so adding three directories needs no manifest edit.
- **A5.** `node` is available (v24 in this environment) and is an acceptable test-runner-free gate,
  consistent with the two existing `scripts/*.js`.
