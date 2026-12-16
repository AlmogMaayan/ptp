## ADDED Requirements

### Requirement: Single-pass main-agent review commands resolve the role and run the resolved main agent

The single-pass "main-agent" review surfaces SHALL resolve the `{ main, reviewer }` pair from
`roles.main` per `ptp-agent-roles` and run the **resolved main agent's** review pass, rather than
hardcoding an in-session PTP/Claude dispatch. The surfaces in scope are exactly the read-only
single-pass reviewers `/ptp:review` (`commands/review.md`, `kind = code`), `/ptp:review-plan`
(`commands/review-plan.md`, `kind = artifact`), the `ptp-review-brainstorm` skill
(`skills/ptp-review-brainstorm/SKILL.md`, `kind = brainstorm`), and the `ptp-review-prd` skill
(`skills/ptp-review-prd/SKILL.md`, `kind = prd`); and the single-reviewer main-phase loop commands
`/ptp:review-loop` (`commands/review-loop.md`, `kind = code`) and `/ptp:review-plan-loop`
(`commands/review-plan-loop.md`, `kind = artifact`).

For the four read-only single-pass reviewers: at `main = claude` the review pass SHALL be the
in-session PTP/Claude pass, **byte-identical** to before this change; at `main = codex` it SHALL be a
**read-only** `codex exec -s read-only` pass assembled per `ptp-codex-mode`'s canonical flag-append
rule (the `(kind, reviewer = codex)` review-pass dispatch), taking model and effort from
`codex.model` / `codex.reasoningEffort`. These reviewers SHALL remain read-only in **both**
directions — they classify and report findings and SHALL NOT edit, fix, commit, or run a branch
guard — and the `main = codex` pass SHALL use the read-only reviewer invocation, never
`ptp-run-at-model`'s write-capable `-s workspace-write` main-implementer invocation. Their descriptions
SHALL remain "main-agent" passes and SHALL NOT be renamed to a "Claude pass".

For the two single-reviewer main-phase loop commands: they SHALL pass `ptp-review-loop`'s `reviewer`
input as the **dispatch of the agent playing `main`** — `ptp` at `main = claude`, `codex` at
`main = codex` — instead of hardcoding `reviewer = ptp`, per the reviewer-input dispatch-naming rule.
The role-aware inline fix SHALL be the one the fix-dispatch requirement already resolves from
`roles.main`; these commands SHALL add no fix wiring of their own.

When the resolved dispatch is `codex` (i.e. `main = codex`), each surface SHALL verify `codex` is on
PATH before running the pass and SHALL STOP with an install-or-set-`roles.main = claude` message when
it is absent, because a *main* phase carries no `codex.mode` gate. The `roles.main = claude` direction
SHALL introduce no behavior change on any of the six surfaces.

#### Scenario: A single-pass code review runs the resolved main agent

- **WHEN** `/ptp:review` runs with `roles.main = codex` and `codex` on PATH
- **THEN** it resolves `{ main, reviewer }`, runs the code review pass as a read-only
  `codex exec -s read-only` dispatch assembled per `ptp-codex-mode`'s flag-append rule, classifies and
  reports the findings, and edits nothing

#### Scenario: The default direction is byte-identical

- **WHEN** any of the six surfaces runs with `roles.main = claude` (the default)
- **THEN** the single-pass reviewers run the in-session PTP/Claude review pass and the loop commands
  pass `reviewer = ptp`, and every dispatch, verdict, convergence, marker, and fix behavior is
  byte-identical to before this change

#### Scenario: A single-reviewer loop derives the reviewer dispatch from the role

- **WHEN** `/ptp:review-loop` or `/ptp:review-plan-loop` runs with `roles.main = codex`
- **THEN** it passes `ptp-review-loop`'s `reviewer = codex` (the dispatch of the agent playing `main`)
  rather than `reviewer = ptp`, and the loop's inline fix is performed by the Codex main per the
  fix-dispatch requirement

#### Scenario: main=codex with codex absent stops

- **WHEN** any of the six surfaces resolves `main = codex` but `codex` is not on PATH
- **THEN** the surface STOPs and tells the user to install `codex` or set `roles.main = claude`, rather
  than running a Claude pass in its place

#### Scenario: The single-pass reviewers stay read-only under both directions

- **WHEN** `/ptp:review`, `/ptp:review-plan`, `ptp-review-brainstorm`, or `ptp-review-prd` runs at
  `main = claude` or `main = codex`
- **THEN** it edits no file, commits nothing, runs no branch guard, and — for the brainstorm and PRD
  surfaces — runs no `openspec validate`; at `main = claude` the pass is the in-session PTP/Claude
  pass, and at `main = codex` it is the read-only Codex reviewer invocation, never the write-capable
  main-implementer invocation
