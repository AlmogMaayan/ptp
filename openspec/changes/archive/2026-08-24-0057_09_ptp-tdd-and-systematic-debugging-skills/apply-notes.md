# Apply notes — 0057_09 PTP-owned TDD and systematic-debugging skills

## Task 1.1 — 0057_07 skill contract read

Document read: `openspec/changes/0057_07_superpowers-migration-and-ptp-skill-contract/specs/skill-contract/spec.md`
(the change is still active — not archived — so the applied contract is read from the change folder
per task instructions). The already-landed `skills/ptp-skill-contract/SKILL.md` confirms the same
rules in force.

Quoted sentences, verbatim from the spec delta:

- **Body word budget and its stated-reason escape:** "The contract SHALL bind each of the seven
  replacement `SKILL.md` files to: normally **under 500 words**; a **trigger-only** frontmatter
  `description`; and four content bans... Exceeding the word budget SHALL be permitted only with an
  explicit stated reason in the file; the budget SHALL be a soft budget enforced by removing
  duplication, never by truncating necessary normative content."
- **Trigger-only frontmatter `description` rule:** "The skill's frontmatter `description` SHALL be
  trigger-only — a routing sentence naming when to consult the contract — and SHALL NOT summarize the
  contract's content." (stated for the contract file itself; the same budget requirement applies the
  identical trigger-only rule to each of the seven replacement skills via "a **trigger-only**
  frontmatter `description`" in the Skill budget requirement above). No numeric word budget is stated
  for `description` anywhere in this spec delta — that absence is recorded here explicitly rather than
  inventing one.
- **Agent-neutrality rule:** "The contract SHALL state that the seven replacement skills are
  agent-neutral: the same PTP-owned text binds a Claude role and a Codex role." (delivery-mode detail
  omitted here as out of scope for this slice — this slice's skills carry no delivery-mode content of
  their own, they only need to satisfy the neutrality property itself: no vendor, model, or product
  dependency.)
- **Four content bans:** "no tutorials, no narrative examples, no mandatory worktree or commit
  behavior, and no meta-skill machinery."
- **Reference-not-restate requirement:** "A replacement skill, a command, an agent, or a workflow
  SHALL reference this file rather than restating any of them." (the four shared rules being: "the
  pointer to the compact artifact contract, the structured-finding emission format, the
  agent-neutrality rule, and the per-skill `SKILL.md` budget.")

## Task 1.2 — Adopt-or-create scan

Command 1: `ls scripts` (relevant excerpt) — no `ptp-skill-behavior-tests.js`, no
`ptp-skill-pressure-check.js`. Present: `ptp-compact-lint.js`, `ptp-token-baseline.js`,
`sync-openspec-skills.js`, `check-prompt-budgets.js`, `ptp-otel-sink.js`,
`ptp-telemetry-analyze.js`, etc. — none is a skill-behavior fixture runner.

Command 2: `ls openspec/specs | grep -i skill` — empty. No `skill-behavior-tests` capability exists
under the applied specs tree.

Command 3: `grep -rn "scripts/ptp-[a-z-]*\.js" openspec/changes/0057_*/` — the only hits for a
skill-fixture-shaped runner are inside this change's own folder (`0057_09_*`) and inside
`0057_10_ptp-code-review-and-verification-skills/tasks.md`, which references
`scripts/ptp-skill-behavior-tests.js` throughout and instructs its own implementer to extend it if
this slice already created it. `0057_10` is not yet applied (no matching file exists in `scripts/`
today), so it is evidence of a *planned* consumer, not an existing harness.

Additional check: `skills/ptp-writing-plans/pressure-tests.md` and
`skills/ptp-brainstorming/pressure-tests.md` (from the already-landed `0057_08` slice) use a
different, non-runner fixture shape — human/reviewer-graded prose scenarios with no colocated JSON
fence and no `node` runner script at all ("Maintenance-only fixtures... graded by a reviewer against
an agent's transcript"). This is not equivalent to (and not overlapping with) the
`behavior-tests.md` + runner contract this slice's design requires.

**Classification: No hit.** No equivalent harness and no overlapping-but-not-equivalent gate exists
in the repository today. Proceed with tasks 2.x unchanged: create
`scripts/ptp-skill-behavior-tests.js` and the `skill-behavior-tests` capability delta as planned.

(Note for the epic owner, non-blocking for this slice: `0057_10`'s current `tasks.md` draft has
already converged on reusing `scripts/ptp-skill-behavior-tests.js` rather than a separate
`ptp-skill-pressure-check.js`, which resolves the dedupe risk `design.md` flagged — but that
resolution belongs to `0057_10`'s own apply, not this one.)

## Task 1.3 — Pre-change baseline

`BASELINE` (output of `git status --porcelain` before this change's first write):

```
 M README.md
 M agents/ptp-apply.md
 M agents/ptp-review.md
 M commands/analyze.md
 M commands/apply.md
 M commands/archive-and-deploy.md
 M commands/archive-force.md
 M commands/archive.md
 M commands/backlog-add.md
 M commands/backlog-continue.md
 M commands/backlog-edit.md
 M commands/backlog-run.md
 M commands/backlog.md
 M commands/brainstorm-full.md
 M commands/brainstorm-only.md
 M commands/brainstorm.md
 M commands/codex-review-loop.md
 M commands/codex-review-plan-loop.md
 M commands/codex-review-plan.md
 M commands/codex-review-prd-loop.md
 M commands/codex-review-prd.md
 M commands/codex-review-uncommitted.md
 M commands/codex-review.md
 M commands/config.md
 M commands/deploy-master.md
 M commands/deploy-pr-approved.md
 M commands/deploy.md
 M commands/effort.md
 M commands/full-apply.md
 M commands/full-plan.md
 M commands/full.md
 M commands/master.md
 M commands/merge-to-master.md
 M commands/plan-multiple.md
 M commands/plan.md
 M commands/prd-full.md
 M commands/prd.md
 M commands/review-brainstorm-full.md
 M commands/review-brainstorm.md
 M commands/review-fix.md
 M commands/review-full.md
 M commands/review-loop.md
 M commands/review-plan-full.md
 M commands/review-plan-loop.md
 M commands/review-plan.md
 M commands/review-prd-full.md
 M commands/review-prd.md
 M commands/review.md
 M commands/status.md
 M commands/telemetry-analyze.md
 M commands/telemetry-export.md
 M commands/telemetry-report.md
 M commands/telemetry-setup.md
 M commands/telemetry-start.md
 M commands/telemetry-status.md
 M commands/telemetry-stop.md
 M commands/telemetry.md
 M commands/update.md
 M commands/version.md
 A schemas/ptp-compact/schema.yaml
 A schemas/ptp-compact/templates/design.md
 A schemas/ptp-compact/templates/proposal.md
 A schemas/ptp-compact/templates/spec.md
 A schemas/ptp-compact/templates/tasks.md
 A scripts/ptp-compact-lint.js
 M skills/openspec-apply-change/SKILL.md
 M skills/openspec-archive-change/SKILL.md
 M skills/openspec-explore/SKILL.md
 M skills/openspec-propose/SKILL.md
 M skills/ptp-agent-roles/SKILL.md
 M skills/ptp-analyze/SKILL.md
 M skills/ptp-archive-and-deploy/SKILL.md
 M skills/ptp-archive-force/SKILL.md
 A skills/ptp-artifact-contract/SKILL.md
 M skills/ptp-backlog-continue/SKILL.md
 M skills/ptp-backlog-run/SKILL.md
 M skills/ptp-backlog-write/SKILL.md
 M skills/ptp-backlog/SKILL.md
 M skills/ptp-brainstorm-full/SKILL.md
 M skills/ptp-branch-guard/SKILL.md
 M skills/ptp-change-selector/SKILL.md
 M skills/ptp-codex-mode/SKILL.md
 M skills/ptp-config/SKILL.md
 M skills/ptp-deploy-master/SKILL.md
 M skills/ptp-deploy/SKILL.md
 M skills/ptp-full-apply/SKILL.md
 M skills/ptp-full/SKILL.md
 M skills/ptp-github-projects-gh/SKILL.md
 M skills/ptp-master/SKILL.md
 M skills/ptp-parallel-fanout/SKILL.md
 M skills/ptp-prd-full/SKILL.md
 M skills/ptp-prd/SKILL.md
 M skills/ptp-review-brainstorm-full/SKILL.md
 M skills/ptp-review-brainstorm/SKILL.md
 M skills/ptp-review-loop/SKILL.md
 M skills/ptp-review-prd-full/SKILL.md
 M skills/ptp-review-prd/SKILL.md
 M skills/ptp-run-at-model/SKILL.md
 M skills/ptp-telemetry-analyze/SKILL.md
 M skills/ptp-telemetry-export/SKILL.md
 M skills/ptp-telemetry-report/SKILL.md
 M skills/ptp-telemetry-setup/SKILL.md
 M skills/ptp-telemetry-start/SKILL.md
 M skills/ptp-telemetry-status/SKILL.md
 M skills/ptp-telemetry-stop/SKILL.md
 M skills/ptp-telemetry/SKILL.md
 M skills/ptp-version/SKILL.md
 M skills/ptp-workflow-cache-heal/SKILL.md
 M skills/ptp/SKILL.md
?? baselines/
?? scripts/check-prompt-budgets.js
?? scripts/ptp-token-baseline.js
?? scripts/sync-openspec-skills.js
?? skills/ptp-backlog-run/references/
?? skills/ptp-backlog-write/references/
?? skills/ptp-backlog/references/
?? skills/ptp-brainstorming/
?? skills/ptp-github-projects-gh/references/
?? skills/ptp-review-loop/references/
?? skills/ptp-skill-contract/
?? skills/ptp-telemetry/references/
?? skills/ptp-writing-plans/
```

## Task 3.3 / 4.3 — Word budget

- `skills/ptp-test-driven-development/SKILL.md` body: 475 words (< 500, within budget; recounted
  after task 5.3's frontmatter and Skill-tool-loading wording fixes, up from an initial 467).
- `skills/ptp-systematic-debugging/SKILL.md` body: 441 words (< 500, within budget; recounted after
  the same fixes, up from an initial 433).

## Task 5.1 — Mutation proof

Four mutations applied one at a time to a fresh copy of `<repo>/skills` at
`<tmp>/skills-mutated`, re-copying before each:

1. Delete the "intended reason" clause from `ptp-test-driven-development/SKILL.md` →
   `FAIL ptp-test-driven-development verify-failure-intended: the observed failure must be the
   intended failure` (exit 1, no other failure).
2. Delete the no-diary sentence from `ptp-systematic-debugging/SKILL.md` →
   `FAIL ptp-systematic-debugging no-diary: the record forbids an investigation diary and a
   chronology of attempts` (exit 1, no other failure).
3. Reorder two numbered headings in `ptp-test-driven-development/SKILL.md` (swap `### 3. GREEN`
   and `### 4. Verify the suite`) →
   `FAIL ptp-test-driven-development cycle-order: the five cycle steps appear in order` (exit 1, no
   other failure).
4. Reorder two numbered headings in `ptp-systematic-debugging/SKILL.md` (swap
   `### 3. Isolate the failing boundary` and `### 4. Form and test one hypothesis`) →
   `FAIL ptp-systematic-debugging sequence-order: the six sequence steps appear in order` (exit 1,
   no other failure).

`git status --porcelain skills` after all four runs, compared against the task-1.3 `BASELINE`,
shows only two new lines beyond baseline: `?? skills/ptp-systematic-debugging/` and
`?? skills/ptp-test-driven-development/` — the repo's `skills/` tree is otherwise unmodified.

## Task 5.2 — Scope proof

`git status --porcelain` minus the task-1.3 `BASELINE` lists exactly three new lines:

```
?? scripts/ptp-skill-behavior-tests.js
?? skills/ptp-systematic-debugging/
?? skills/ptp-test-driven-development/
```

(`openspec/` is gitignored in this repository, so this change's own folder — `apply-notes.md` and
the edited `tasks.md` — never appears in `git status`; that is expected, not a scope violation.)

`grep -rn "superpowers:" agents commands workflows skills/ptp-analyze` returns:

- `agents/ptp-apply.md:64` and `agents/ptp-review.md:62` (`ptp-apply.md`'s hit is the pre-existing
  call site `proposal.md` names).
- `skills/ptp-analyze/SKILL.md:32` and `:33` — the pre-existing call site `proposal.md` names.
- Numerous additional hits in `commands/brainstorm.md`, `commands/brainstorm-only.md`,
  `commands/plan.md`, `commands/plan-multiple.md`, `commands/review-fix.md`,
  `commands/review-full.md`, `commands/review-plan-full.md` — pre-existing `superpowers:brainstorming`
  / `superpowers:writing-plans` / `superpowers:receiving-code-review` references from other, still
  unrewired epic slices (their rewiring is `0057_11`'s job, not this change's).
- `commands/analyze.md` no longer contains a literal `superpowers:` string: an already-landed,
  uncommitted prior slice compacted it into a thin wrapper that delegates to
  `skills/ptp-analyze/SKILL.md` (which still carries the two `superpowers:systematic-debugging`
  references). `proposal.md`'s "three pre-existing call sites" description is accordingly stale
  against the current worktree — this is a pre-existing condition unrelated to this change, not
  something this slice caused or is responsible for reconciling.

None of these call sites were added, removed, or edited by this change: every file above is
unmodified since `BASELINE`. This change rewired no caller.

## Task 5.3 — Contract conformance (mechanical checks)

`0057_07` ships prose and no executable checker (confirmed in task 1.1), so every check below was
run manually against each new `SKILL.md`.

(a) `grep -c "superpowers:"` → `0` for both files.

(b) `grep -ci "human partner"` → `0` for both files.

(c) `grep -ciE "claude|codex|anthropic|openai|gpt|gemini|chatgpt|copilot|cursor|windsurf"` → `0` for
both files. (An earlier draft of both files' opening paragraph read "a Claude role loads it through
the Skill tool", which this check caught; both were reworded to
"when this skill is invoked through the Skill tool, load that reference through the Skill tool too"
— same behavior, no vendor name.)

(d) Frontmatter: both files carry exactly `name` and `description`. `name` equals the directory name
in both cases. `description` is a single routing sentence naming when to invoke the skill (before
writing implementation code / before proposing a fix) and, after task 5.3's own review caught an
earlier draft's trailing "— states the ... cycle" clause as a method summary, now names no part of
the method. `0057_07` states no numeric description-word budget, so none is asserted.

(e) Body word count: `ptp-test-driven-development/SKILL.md` = 475 words; `ptp-systematic-debugging/SKILL.md`
= 441 words. Both under 500.

(f) Four content bans, read against both files: no tutorial section, no narrative example (the "Red
flags" lists are bullet phrases, not stories), no mandatory worktree or commit step, no meta-skill
machinery. Both hold.

(g) `grep -n "ptp-skill-contract"` — both files reference `skills/ptp-skill-contract/SKILL.md` in
their opening paragraph, as the contract requires.

(h) `grep -oE "ptp-[a-z0-9-]+" <file> | sort -u`:

- `ptp-test-driven-development/SKILL.md` → `ptp-skill-contract`, `ptp-test-driven-development` (its
  own name only, plus the required contract pointer).
- `ptp-systematic-debugging/SKILL.md` → `ptp-skill-contract`, `ptp-systematic-debugging`,
  `ptp-test-driven-development` — no PTP skill name beyond those three, and in particular no
  `ptp-verification-before-completion`.

(i) Capitalized non-sentence-initial tokens and backticked identifiers, enumerated with
`grep -oE "\b[A-Z][A-Za-z0-9.+-]{2,}\b" <file> | sort -u` and
`grep -oE "\x60[^\x60]+\x60" <file> | sort -u`:

- `ptp-test-driven-development/SKILL.md` capitalized tokens: Autonomy, For, GREEN, Implementation,
  Iron, Load, Never, Prose-contract, Red, RED, Refactor, Run, Scale, Skill, SKILL.md, Test, The,
  This, Use, Verify, When, Write. Backticked identifiers: `` `needs-human-action` ``,
  `` `openspec validate --strict` ``, `` `RED: not applicable — prose contract` ``,
  `` `skills/ptp-skill-contract/SKILL.md` ``.
- `ptp-systematic-debugging/SKILL.md` capitalized tokens: Add, After, Autonomy, Collect, Everything,
  Fix, Form, Iron, Isolate, Load, Name, One, Proposing, Read, Record, Red, Regression, Reproduce,
  Re-run, Skill, SKILL.md, State, Test, The, This, Use, When. Backticked identifiers:
  `` `needs-human-action` ``, `` `ptp-test-driven-development` ``,
  `` `skills/ptp-skill-contract/SKILL.md` ``.
- None of the enumerated tokens names a vendor, a model, an agent product, or a third-party tool
  brand. "Skill"/"Skill tool" is the repo's own agent-neutral mechanism vocabulary (used identically
  by `skills/ptp-skill-contract/SKILL.md` itself), and `SKILL.md`, `openspec validate --strict`,
  `needs-human-action`, and every `ptp-*`/`skills/*` path are repository-local tooling and PTP's own
  naming, which is explicitly permitted.

## Task 5.4 — Final verification

- `node scripts/ptp-skill-behavior-tests.js` → exit 0:
  ```
  PASS ptp-systematic-debugging 23 assertions, 2 pressure tests
  PASS ptp-test-driven-development 19 assertions, 2 pressure tests
  ```
- `npx -y openspec validate 0057_09_ptp-tdd-and-systematic-debugging-skills --strict` → exit 0:
  `Change '0057_09_ptp-tdd-and-systematic-debugging-skills' is valid`.
- Both `skills/ptp-test-driven-development/SKILL.md` and `skills/ptp-systematic-debugging/SKILL.md`
  exist with a non-empty frontmatter `description`.
- Task 1.2 classified the adopt-or-create scan as **No hit**, not *overlapping but not equivalent*,
  so no epic-level dedupe item applies to this completion report. (The non-blocking note recorded
  under task 1.2 — that `0057_10`'s current draft has already converged on reusing
  `scripts/ptp-skill-behavior-tests.js` — is carried forward here for visibility only, not as a
  required dedupe item.)
