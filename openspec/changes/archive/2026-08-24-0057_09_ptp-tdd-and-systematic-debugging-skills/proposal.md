# 0057_09 — PTP-owned TDD and systematic-debugging skills

## Why

PTP borrows its two implementation-discipline gates — `superpowers:test-driven-development` and
`superpowers:systematic-debugging` — from an external plugin whose prose assumes an interactive
human partner and a code-only repository, neither of which matches PTP's autonomous, largely
prose-shaped pipelines. Owning both gates is the prerequisite for removing the Superpowers runtime
dependency in `0057_11`.

## What Changes

- Add skill `ptp-test-driven-development` (`skills/ptp-test-driven-development/SKILL.md`): the
  RED → verify-the-expected-failure → minimal-GREEN → verify-the-suite → refactor cycle, with the
  test obligation scaled to behavior and risk and an explicit prose-contract exemption.
- Add skill `ptp-systematic-debugging` (`skills/ptp-systematic-debugging/SKILL.md`): reproduce →
  collect evidence → isolate the failing boundary → form and test one hypothesis → fix the root
  cause → regression check, with a current-state-only investigation record.
- Add a colocated `behavior-tests.md` fixture to each of the two new skill directories, carrying
  machine-checkable assertions plus named pressure-test scenarios (TDD shortcuts; symptom-level
  fixes that skip root cause).
- Add the shared, content-agnostic fixture runner `scripts/ptp-skill-behavior-tests.js`, executed
  as `node scripts/ptp-skill-behavior-tests.js`, unless an equivalent harness has already landed
  from any sibling slice — checked epic-wide, not only `0057_07`/`0057_08` — in which case this
  change adopts it instead of adding a second one.
- No caller is rewired: `agents/ptp-apply.md`, `commands/analyze.md`, and
  `skills/ptp-analyze/SKILL.md` keep their `superpowers:*` invocations until `0057_11`.

## Context

PTP invokes seven Superpowers capabilities today. Two of them are implementation-discipline gates:
`agents/ptp-apply.md:72` requires `superpowers:test-driven-development` during apply, while
`commands/analyze.md:54` and `skills/ptp-analyze/SKILL.md:32-33` route bug-shaped investigations
through `superpowers:systematic-debugging`. The skills themselves exist only inside the installed
plugin cache, so PTP cannot version, test, or compact them, and an uninstalled Superpowers plugin
silently removes both gates.

The originals also carry instructions that are wrong inside PTP. Both repeatedly escalate to "your
human partner" — an actor that does not exist inside `/ptp:apply`, `/ptp:full-apply`, or
`/ptp:backlog-run`. The TDD skill demands a failing test for *every* production change, which
cannot be honored honestly in a repository whose product is mostly prose (`commands/*.md`,
`skills/*/SKILL.md`), and whose only executable assertions today are `openspec validate --strict`
and two plain Node scripts under `scripts/`. The debugging skill delegates its test and
verification steps back into `superpowers:*`, which would defeat the dependency removal.

`openspec/analysis/ptp-token-reduction.md` specifies the replacements, the behavior each must
preserve, agent-neutrality, and a per-skill soft budget of about 500 words with a trigger-only
description. This slice writes both replacements and their tests; the shared PTP skill contract
they conform to comes from `0057_07`, and the rewiring plus measurement comes from `0057_11`.

## Goals

- `skills/ptp-test-driven-development/SKILL.md` exists and states, in order, the five cycle steps,
  the iron law that no implementation code is written before a failing test, the requirement that
  the observed failure be the *intended* failure, and the delete-and-restart rule for code written
  before its test.
- `skills/ptp-test-driven-development/SKILL.md` scales the test obligation to behavior and risk and
  states a bounded prose-contract exemption that never applies to a change touching executable code.
- `skills/ptp-systematic-debugging/SKILL.md` exists and states, in order, reproduction, evidence
  collection, isolation of the failing boundary, single-hypothesis formation and testing, a
  root-cause fix, and a regression check; it forbids a symptom-level fix and an investigation diary.
- Both skills are agent-neutral — no dependence on a vendor, a model, an agent product, or a
  third-party tool brand — and delegate no step to a `superpowers:*` skill. Naming the
  repository-local tooling this repo already runs on (`openspec`, `node`, `git`, and this repo's own
  scripts) is explicitly permitted and is not a neutrality violation; the skills are otherwise
  usable by any main role PTP resolves through `ptp-agent-roles`.
- The shared fixture runner — `node scripts/ptp-skill-behavior-tests.js`, or the invocation
  `<runner>` recorded by task 1.2 if an equivalent harness was adopted — exits 0 with both fixtures
  passing, exits non-zero when any assertion fails, and exits non-zero when it discovers no fixtures
  at all.
- The `ptp-test-driven-development` fixture carries at least two pressure-test scenarios for TDD
  shortcuts, and the `ptp-systematic-debugging` fixture carries at least two for symptom-level fixes
  that skip root cause — each scenario with `**Situation**`, `**Pressure**`, `**Required behavior**`,
  and `**Failure signature**`.
- `npx -y openspec validate 0057_09_ptp-tdd-and-systematic-debugging-skills --strict` passes.

## Non-goals

- Rewiring any caller, removing any `superpowers:*` invocation, or changing installation
  prerequisites, plugin keywords, or README text — that is `0057_11`.
- The other five replacement skills (`0057_08`, `0057_10`).
- Defining the shared PTP skill contract, its word budget, or its generic conformance rules —
  that is `0057_07`; this slice consumes it. `0057_07` ships those rules as prose and no executable
  checker, so this slice checks its own conformance mechanically rather than assuming one exists.
- Model-in-the-loop evaluation of the pressure scenarios, or any CI wiring.
- Compacting the artifact contract (`0057_02`–`0057_06`) or measuring token savings (`0057_01`,
  `0057_11`).

## Alternatives considered

**A. One combined `ptp-implementation-discipline` skill.** Half the files, no cross-reference
between the two, and one budget to police. Rejected: the two gates fire at different moments for
different callers (apply wants TDD; `ptp-analyze` wants debugging), the analysis table names them
as two replacements, and a merged skill would load debugging prose into every apply run — a token
*increase* in the most common path. Risk of the rejected option: low; effort: lower; reversibility:
high; blast radius: every apply run.

**B. Port the originals nearly verbatim and trim in a later slice.** Lowest authoring judgment and
maximum behavioral parity. Rejected: it imports human-partner gating into autonomous pipelines and
test-absolutism into a prose repository, roughly triples the word budget on arrival, and makes
`0057_11`'s savings measurement meaningless. Reversibility is high but the trimming work simply
moves to a slice that is already carrying rewiring risk.

**C. Ship the two skills with no tests.** Fastest. Rejected: the epic's acceptance criteria require
realistic pressure scenarios to *exist* for the replacement skills, and a silently-dropped gate
during a later compaction pass is precisely the regression this program invites. Note the limit
honestly: this slice authors and structurally validates those scenarios, it does not demonstrate
that a model obeys them — behavioral evaluation is a stated non-goal (alternative D).

**D. Model-in-the-loop evaluation as this slice's automated gate.** Tests behavior rather than text
and is the only way to prove a model actually obeys the skill. Rejected as the *automated* gate: it
is non-deterministic, needs a model budget, and cannot be a `tasks.md` checkbox the implementing
agent completes unaided. The chosen design keeps the pressure scenarios as durable,
structurally-validated fixtures so they can be run against a model later without re-authoring.

## Design

Two new skill directories follow the repository's existing discovery convention — Claude Code loads
plugin skills from `skills/*/SKILL.md`, and there is no registry file, so no manifest edit is
needed. Each directory holds exactly two files: `SKILL.md` (the normative gate) and
`behavior-tests.md` (its fixture).

`behavior-tests.md` opens with a single JSON code fence declaring `skill` (which must equal the
directory name) and an `assertions` array. The assertion vocabulary is three kinds only —
`requires`, `forbids`, and `ordered` — each carrying case-insensitive regular expressions matched
against the sibling `SKILL.md` body with YAML frontmatter stripped. `ordered` passes only when every
pattern matches and their first-match offsets strictly increase; the ordered patterns anchor on the
numbered step headings (`### 1. RED`, `### 2. Verify the failure`, …) so that a phrase appearing
early in an overview cannot satisfy a later step. After the fence come the pressure-test sections,
each headed `## Pressure test: <name>` and carrying `**Situation**`, `**Pressure**`,
`**Required behavior**`, and `**Failure signature**`.

`scripts/ptp-skill-behavior-tests.js` is plain Node with no dependencies, matching
`scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`. It walks a skills root
(defaulting to `<repo>/skills`, overridable by one positional argument so the runner can be tested
against a temporary fixture tree), parses every `behavior-tests.md` it finds, evaluates the
assertions, enforces the pressure-test structure, prints one line per failure, and exits 1 on any
failure — including a malformed fence, a fixture whose `skill` does not match its directory, a
fixture with no sibling `SKILL.md`, a fixture with zero pressure tests, and a run that discovers no
fixtures at all (so a broken discovery path cannot masquerade as green).

The runner is shared infrastructure, not slice-private: it is content-agnostic, so a later slice
covers a new PTP skill by adding a fixture and nothing else. Ownership is first-writer-wins — the
implementer scans the whole epic for an equivalent harness, not only `0057_07`/`0057_08`, and adopts
it rather than adding a second one; the same check applies to the `skill-behavior-tests` capability
spec. `0057_10` plans a *different* gate, `scripts/ptp-skill-pressure-check.js`, hardcoded to three
named skill directories and a central `tests/pressure/*.json` corpus rather than colocated fixtures,
so it is not an adoption candidate. The resulting two-gate overlap is a known epic-level dedupe
question, recorded under *Risks & edge cases*, that this slice flags rather than resolves
unilaterally.

Generic contract limits — word budget, description budget, agent-neutrality, and absence of
`superpowers:*` across all PTP skills — remain owned by the `0057_07` skill contract and are not
duplicated as fixture assertions. `0057_07` ships that contract as prose
(`skills/ptp-skill-contract/SKILL.md`) and no executable checker, so this slice verifies conformance
mechanically in `tasks.md` (task 5.3) rather than deferring to a checker that will not exist.

Three `forbids` assertions are deliberate exceptions, each guarding a behavioral property specific
to these two skills rather than restating a generic rule: `superpowers:` (the originals delegate
their test and verification steps to external skills; the replacements must not), `human partner`
(the originals gate steps on an interactive human who does not exist inside `/ptp:apply`), and — for
`ptp-systematic-debugging` only — `ptp-verification-before-completion` (a skill that does not exist
until `0057_10`, so pinning its absence prevents a dangling reference).

`ptp-systematic-debugging` names `ptp-test-driven-development` for its regression-test step, because
both land in this slice. It states its verification requirement inline — re-run the reproduction and
the surrounding checks, and record the command and result — rather than naming
`ptp-verification-before-completion`, which does not exist until `0057_10`, so this slice leaves no
dangling skill reference.

## Risks & edge cases

- **Cross-slice collision on the runner or its capability.** A sibling slice may land an equivalent
  harness first. Handled by an explicit adopt-or-create check as the first implementation task,
  scanning the whole epic across both `scripts/` and `openspec/specs/` by job rather than by
  filename, and by keeping the runner content-agnostic so adoption costs only the fixture files.
- **Known overlap with `0057_10`'s gate — an open epic-level dedupe question.** `0057_10` plans
  `scripts/ptp-skill-pressure-check.js`, a second dependency-free Node gate over `skills/*/SKILL.md`
  that also enforces no-`superpowers:`, agent-neutrality, and the word budget, but against three
  hardcoded skill directories and a central `tests/pressure/*.json` corpus instead of colocated
  fixtures. The two are not interchangeable, so neither slice's adopt-or-create check can absorb the
  other, and applying both leaves PTP with two divergent skill-test formats and two runners. This
  slice does not resolve that unilaterally: task 1.2 requires the overlap to be recorded for the
  epic owner, who decides whether to converge the two gates before `0057_09` and `0057_10` are both
  applied.
- **The 0057_07 contract differing from assumption A1.** The applied contract wins; the implementer
  reads it before authoring and conforms. If the contract's budget is tighter than what the gates
  need, the gates win and the overrun is justified in place, per the analysis document's rule that
  word targets are soft budgets, not truncation.
- **Assertions ossifying the prose.** Regex assertions pinned to incidental wording would block
  legitimate future compaction. Mitigated by anchoring `ordered` on step headings and by writing
  `requires` patterns as alternations over the normative clause, not over whole sentences.
- **The prose-contract exemption being abused as a blanket TDD opt-out.** Mitigated by bounding it
  in the skill text (never applies when the change touches executable code, and never when an
  executable check over the changed artifact exists) and by a fixture assertion on that bound plus a
  pressure test whose failure signature is exactly this abuse.
- **A green run that tested nothing.** A discovery-path bug would otherwise pass silently; the
  runner exits non-zero when it finds zero fixtures.
- **Windows line endings.** Fixture parsing and offset comparison normalize CRLF before matching, so
  a checkout with `core.autocrlf` set cannot change an assertion's outcome.
- **The two skills are inert on arrival.** Nothing invokes them until `0057_11`. That is intentional
  and makes this slice independently shippable and trivially revertible.

## Impact

- **New capabilities:** `test-driven-development`, `systematic-debugging`, `skill-behavior-tests`
  (the last adopted rather than added if a sibling slice already established it). No existing spec
  under `openspec/specs/` is modified.
- **Code/asset surface:** two new directories under `skills/`, plus one new file under `scripts/` —
  or, on task 1.2's adoption branch, no new `scripts/` file at all and instead an amendment to the
  adopted harness's capability delta. No command, agent, workflow, or manifest file changes.
- **Backwards compatibility:** N/A — additive only; every existing `superpowers:*` invocation keeps
  working unchanged until `0057_11`.
- **Telemetry:** none. Token measurement for this epic belongs to `0057_01`/`0057_11`.
- **Docs/migration:** none in this slice; README and installation prerequisites still name
  Superpowers, and correctly so until the rewiring slice lands.

## Success criteria

- The shared fixture runner (`node scripts/ptp-skill-behavior-tests.js`, or the adopted `<runner>`
  recorded by task 1.2) exits 0, reporting both new fixtures as passing.
- Temporarily corrupting any phrase **pinned by a fixture assertion** in either `SKILL.md` makes the
  runner exit non-zero and name the failing assertion. (The fixtures pin the normative clause of
  every numbered step plus each iron law and bound — not every sentence of the file.)
- Both `SKILL.md` files contain no `superpowers:` string, no `human partner` string, and no
  vendor/model name.
- Each `SKILL.md` is within the `0057_07` word budget, or exceeds it with an in-place justification.
- `npx -y openspec validate 0057_09_ptp-tdd-and-systematic-debugging-skills --strict` passes.
- No file under `agents/`, `commands/`, or `workflows/` is modified by this change.

## Source

`E:\git\AlmogMaayan\ptp\openspec\changes\0057_09_ptp-tdd-and-systematic-debugging-skills\brainstorm.md`

Supporting docs:

- `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md`
- `C:\Users\maaya\.claude\plugins\cache\claude-plugins-official\superpowers\6.3.0\skills\test-driven-development\SKILL.md`
- `C:\Users\maaya\.claude\plugins\cache\claude-plugins-official\superpowers\6.3.0\skills\systematic-debugging\SKILL.md`

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_07_superpowers-migration-and-ptp-skill-contract.
