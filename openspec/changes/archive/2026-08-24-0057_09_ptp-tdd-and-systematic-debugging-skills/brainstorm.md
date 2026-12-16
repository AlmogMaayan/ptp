# Brainstorm — 0057_09 PTP-owned TDD and systematic-debugging skills

## Context

`openspec/analysis/ptp-token-reduction.md` (Epic B2, "Replace Superpowers completely with PTP-owned skills")
requires PTP to own the seven capabilities it currently borrows from the external Superpowers plugin.
Two of the seven are the implementation-discipline pair:

| Current invocation | PTP replacement | Required behavior |
|---|---|---|
| `superpowers:test-driven-development` | `ptp-test-driven-development` | Preserve RED → verify expected failure → minimal GREEN → verify suite → refactor. Scale tests to behavior and risk; do not force meaningless textual tests for pure documentation changes. |
| `superpowers:systematic-debugging` | `ptp-systematic-debugging` | Reproduce, collect evidence, isolate the failing boundary, form/test hypotheses, fix the root cause, and add a regression check. Keep investigation current-state-only; no diary. |

Today the originals live only in the plugin cache
(`.../superpowers/6.3.0/skills/test-driven-development/SKILL.md`, ~1,500 words plus
`writing-good-tests.md`; `.../systematic-debugging/SKILL.md`, ~1,400 words plus five supporting
files and four pressure-test scenarios). Active PTP callers are
`agents/ptp-apply.md:72`, `commands/analyze.md:54`, and `skills/ptp-analyze/SKILL.md:32-33`.

This slice creates the two replacement skills and their tests only. Rewiring those callers and
removing the Superpowers dependency is slice `0057_11`. The shared PTP skill contract
(frontmatter shape, trigger-only description, word budget, agent-neutrality, no `superpowers:*`
references) is defined by slice `0057_07`, which this slice consumes.

## Decision

Add two directory-shaped skills under `skills/`, each a single `SKILL.md` at or below the
0057_07 word budget, plus a colocated `behavior-tests.md` fixture, and one shared,
content-agnostic Node runner `scripts/ptp-skill-behavior-tests.js` that executes every
`skills/*/behavior-tests.md` fixture it discovers.

### What is preserved from the originals

**TDD:** the iron law (no production code without a failing test first), the five-step cycle in
order, "delete code written before its test", the mandatory *verify the expected failure* step
(fails for the intended reason, not a typo/import error), minimal GREEN, whole-suite verification
with pristine output, refactor-only-while-green, the rationalization table (compressed to the
handful that actually fire), and the red flags that mean "start over".

**Debugging:** root-cause-before-fix as an iron law, reproduce consistently, collect evidence at
component boundaries, isolate the failing boundary, one hypothesis at a time tested minimally,
a single root-cause fix with no bundled "while I'm here" work, a regression check that fails
before the fix and passes after, and the "three failed fixes ⇒ question the architecture" escape.

### What is dropped or changed

1. **Human-partner escalation → autonomous resolution.** The originals repeatedly say "ask your
   human partner" and gate exceptions on human permission. PTP's pipelines (`/ptp:apply`,
   `/ptp:full-apply`, `/ptp:backlog-run`) are autonomous and have no human in the loop. Both skills
   instead require the agent to pick the defensible option, record the decision in the artifact it
   is already writing, and continue; only a genuinely blocking unknown terminates with
   `needs-human-action`, which is PTP's existing terminal-state vocabulary.
2. **Test scaling replaces test absolutism.** The original's "every new function has a test" and
   "never fix bugs without a test" are wrong for this repository, whose product is largely prose
   (`commands/*.md`, `skills/*/SKILL.md`). The replacement scales the test obligation to behavior
   and risk and states an explicit documentation/prose-contract exemption: where the change alters
   no executable behavior, the RED step is satisfied by an executable contract check when one
   exists (`openspec validate --strict`, a fixture runner, a lint script) and is otherwise
   recorded as *not applicable — prose contract*, never by inventing a string-matching test whose
   only purpose is to be a test. The exemption is narrow: it never covers a change that also
   touches executable code, and never covers a skill/command change that a script does assert.
3. **Current-state-only investigation.** The debugging skill forbids an investigation diary:
   the record carries the reproduction, the evidence that located the boundary, the surviving
   root cause, the fix, and the regression check — not the sequence of discarded hypotheses.
   This aligns with the analysis document's current-state-only update policy.
4. **Agent-neutral phrasing and no external delegation.** Neither skill names Claude, Codex, or a
   tool by vendor, and neither delegates a step to a `superpowers:*` skill (the original debugging
   Phase 4 delegates its test step to `superpowers:test-driven-development` and its verification
   step to `superpowers:verification-before-completion`). `ptp-systematic-debugging` names
   `ptp-test-driven-development` for the regression-test step, since both land together in this
   slice; it states the verification requirement inline rather than naming
   `ptp-verification-before-completion`, which does not exist until slice `0057_10`.
5. **Narrative, tutorials, and supporting files removed.** No `dot` diagrams, no TypeScript
   examples, no `writing-good-tests.md` / `root-cause-tracing.md` / `defense-in-depth.md` /
   `condition-based-waiting.md` companions. The load-bearing rules from those files are compressed
   into one line each inside the parent skill or dropped where they are situational advice.

## Alternatives considered

**A. One combined `ptp-implementation-discipline` skill.** Fewer files and no cross-reference.
Rejected: the two are invoked at different moments by different callers (`agents/ptp-apply.md`
wants TDD; `skills/ptp-analyze` wants debugging), the analysis table names them separately, and a
combined skill would load debugging prose into every apply run — the opposite of the epic's goal.

**B. Port the originals nearly verbatim, then trim later.** Lowest authoring judgment.
Rejected: it carries the human-partner gating and the test-absolutism into an autonomous prose
repository where both are actively wrong, and it blows the 0057_07 word budget on day one, which
would make slice `0057_11`'s measurement meaningless.

**C. Skills with no tests, relying on plan/code review to catch drift.**
Rejected because the epic's acceptance criteria explicitly require the replacement skills to
"pass realistic pressure tests", and because a prose skill silently losing a gate during a later
compaction pass is exactly the regression this program risks.

**D. Model-in-the-loop evaluation as the test mechanism.** Genuinely tests behavior rather than
text. Rejected as this slice's *automated* gate: it is non-deterministic, needs a model budget in
CI, and cannot be a `tasks.md` checkbox the implementing agent completes unaided. The chosen
design keeps the pressure scenarios as durable, structurally-validated fixtures so a later slice
(or a human) can run them against a model without re-authoring them.

## Chosen test design

`behavior-tests.md` per skill = one leading JSON code fence (machine-checkable assertions) followed
by prose pressure-test sections. The runner's assertion vocabulary is deliberately tiny and
content-agnostic — `requires`, `forbids`, `ordered` (regexes over the SKILL.md body, matched
case-insensitively; `ordered` requires first-match positions to be strictly increasing) — so
sibling slices `0057_08` and `0057_10` can drop in their own fixtures with no runner change.
Each pressure-test section must carry `**Situation**`, `**Pressure**`, `**Required behavior**`
and `**Failure signature**`; the runner enforces that structure, so the scenarios cannot decay
into prose. The runner exits non-zero listing every failed assertion, and fails if a
`skills/*/behavior-tests.md` names a skill whose `SKILL.md` is missing.

Generic contract limits (word budget, description budget, agent-neutrality, absence of
`superpowers:*` across all PTP skills) stay owned by slice `0057_07`'s conformance check and are
not restated as fixture assertions — with one deliberate exception per skill: a `forbids`
assertion on `superpowers:` guards the *behavioral* property that these two skills delegate no
step to an external plugin, which is precisely what the originals do.

## Assumptions

1. **A1 — 0057_07 contract shape.** It defines a trigger-only frontmatter `description`, a
   soft SKILL.md budget of ~500 words, agent-neutral phrasing, and no `superpowers:*` references.
   These come from `openspec/analysis/ptp-token-reduction.md` ("Keep each `SKILL.md` focused and
   normally below 500 words, with a short trigger-only description", "These skills should be
   agent-neutral"). If the applied 0057_07 contract differs, the contract wins and this slice
   conforms; the implementer reads it before authoring.
2. **A2 — no test harness exists.** The repository has no test runner, framework, or `package.json`
   (`scripts/` holds two plain Node scripts). The runner is therefore plain Node with zero
   dependencies, invoked as `node scripts/ptp-skill-behavior-tests.js`.
3. **A3 — harness ownership.** This slice creates the shared runner only if no equivalent has
   already landed from `0057_07`/`0057_08`; the implementer checks first and adopts an existing
   harness rather than adding a second one.
4. **A4 — skill discovery.** Claude Code discovers plugin skills from `skills/*/SKILL.md`; there is
   no registry file, so no manifest edit is required to add two skills.
5. **A5 — no caller rewiring.** `agents/ptp-apply.md`, `commands/analyze.md` and
   `skills/ptp-analyze/SKILL.md` keep their `superpowers:*` invocations until `0057_11`. The two
   new skills are therefore inert on arrival, which is intentional and keeps this slice
   independently shippable and trivially revertible.
