# Design — 0057_09 PTP-owned TDD and systematic-debugging skills

## Component map

| Path | Role |
|---|---|
| `skills/ptp-test-driven-development/SKILL.md` | Normative TDD gate. Sole owner of the RED/GREEN cycle and the prose-contract exemption. |
| `skills/ptp-test-driven-development/behavior-tests.md` | Fixture: assertions over the sibling `SKILL.md` + pressure scenarios. |
| `skills/ptp-systematic-debugging/SKILL.md` | Normative debugging gate. Sole owner of the root-cause sequence and the no-diary rule. |
| `skills/ptp-systematic-debugging/behavior-tests.md` | Fixture, same shape. |
| `scripts/ptp-skill-behavior-tests.js` | Shared, content-agnostic fixture runner. Owns no skill content. Not created on task 1.2's adoption branch, where the adopted `<runner>` takes its place throughout. |

Nothing else is touched. `agents/`, `commands/`, `workflows/`, `.claude-plugin/plugin.json`,
`README.md` are all out of scope (`0057_11`, `0057_12`).

## Ownership boundaries

- **`0057_07` owns the PTP skill contract**, and exactly these rules: the pointer to the compact
  artifact contract, the six-field structured-finding format, the agent-neutrality rule, an
  under-500-word soft body budget (exceedable only with a stated reason in the file), a
  **trigger-only** frontmatter `description`, and four content bans — no tutorials, no narrative
  examples, no mandatory worktree or commit behavior, no meta-skill machinery. It further requires
  every replacement skill to **reference** `skills/ptp-skill-contract/SKILL.md` rather than restate
  any of them. It owns **no** numeric description-word budget and **no** general
  "no `superpowers:*` anywhere" rule, so this slice asserts neither against that contract: the
  absence of `superpowers:` in these two skills is this slice's own behavioral assertion (next
  bullet). `0057_07` ships all of it as prose and **no** executable conformance checker, so this slice adds no
  second generic checker and verifies its own conformance mechanically in `tasks.md` (task 5.3).
  Where a spec delta here names a contract-owned rule — agent-neutrality is the only one — it binds
  this skill to the rule **by reference** and does not re-legislate it; the contract remains the
  owner, and amending the rule amends `0057_07`, not this capability.
- **This slice owns the two gates' content** and the *behavioral* assertions that neither gate
  delegates a step outside PTP and neither gates a step on an interactive human. That is why each
  fixture carries `forbids` on `superpowers:` and on `human partner`, and why
  `ptp-systematic-debugging`'s fixture additionally forbids `ptp-verification-before-completion`.
  The originals delegate (systematic-debugging Phase 4 hands its test step to
  `superpowers:test-driven-development` and its verification step to
  `superpowers:verification-before-completion`) and repeatedly escalate to a human partner, so
  "delegates nothing externally, waits on nobody, and names no skill that does not yet exist" is a
  real behavior change of these two skills, not a restatement of the generic contract rule.
- **The runner is shared infrastructure, first-writer-wins — under a narrow equivalence test.**
  Before creating it, scan the **whole epic**, not just `0057_07`/`0057_08`: any Node script under
  `scripts/` whose job is gating PTP skill content, plus any `skill-behavior-tests`-equivalent
  capability under `openspec/specs/`. A filename glob is not sufficient evidence of absence —
  `0057_10` plans `scripts/ptp-skill-pressure-check.js`, which no `*skill*test*.js` glob matches.
  A sibling harness is **equivalent** only when it discovers colocated per-skill fixtures under a
  skills root and can run these two fixtures unchanged.
  - *Equivalent harness found* — adopt it: write the two fixtures in its format, drop this change's
    runner file, and record the adopted invocation once so every later task substitutes it for
    `node <repo>/scripts/ptp-skill-behavior-tests.js`. The `skill-behavior-tests` spec delta is
    **not** dropped on adoption: it owns the fixture format and the empty-discovery rule that the
    `test-driven-development` and `systematic-debugging` deltas both depend on, and the adopted
    runner must satisfy it. Because that delta names the runner's invocation normatively, adoption
    amends it to name the adopted invocation — and, if the sibling slice already established an
    equivalent capability, converts it to a `MODIFIED` delta against that capability rather than
    adding a second one.
  - *A non-equivalent overlapping gate found* — do not adopt, and do not silently ship two
    overlapping gates. `0057_10`'s checker is hardcoded to three named skill directories and a
    central `tests/pressure/*.json` corpus rather than colocated fixtures, so it is **not** an
    adoption candidate. Create this runner and record the overlap as an epic-level dedupe item for
    the epic owner to settle before both `0057_09` and `0057_10` are applied.

## Fixture format

`behavior-tests.md` = one leading fenced JSON block, then one or more pressure-test sections.

```json
{
  "skill": "ptp-test-driven-development",
  "assertions": [
    { "id": "cycle-order", "kind": "ordered", "patterns": ["### 1\\. RED", "### 2\\. Verify"], "why": "the cycle steps appear in order" },
    { "id": "iron-law", "kind": "requires", "pattern": "no implementation code (is written )?before", "why": "the iron law is stated" },
    { "id": "no-external-delegation", "kind": "forbids", "pattern": "superpowers:", "why": "delegates no step to an external plugin" }
  ]
}
```

Rules:

- `skill` MUST equal the containing directory name.
- `kind` is exactly one of `requires`, `forbids`, `ordered`. Any other value is a fixture error.
- `requires` / `forbids` carry `pattern` (a string compiled as `new RegExp(pattern, "i")`).
- `ordered` carries `patterns` (≥2 strings). It passes when every pattern matches **and** their
  first-match offsets strictly increase.
- `why` is required and is echoed in the failure line.
- Patterns are matched against the sibling `SKILL.md` **body**: content with a leading
  `---`-delimited YAML frontmatter block removed and CRLF normalized to LF.

Pressure-test sections:

```md
## Pressure test: <name>

**Situation** — <the state of the world>

**Pressure** — <the reason a competent agent would be tempted to skip the gate>

**Required behavior** — <what the skill obliges instead, in one or two sentences>

**Failure signature** — <the observable output that proves the gate was skipped>
```

Each `## Pressure test:` section MUST contain all four bold labels before the next `## ` heading.

## Runner algorithm — `scripts/ptp-skill-behavior-tests.js`

Plain Node, zero dependencies, CommonJS (matching `scripts/ptp-telemetry-analyze.js`).

1. `root = process.argv[2] || path.join(__dirname, "..", "skills")`. The positional argument exists
   so the runner can be exercised against a temporary fixture tree without polluting `skills/`.
2. Enumerate immediate subdirectories of `root`; collect those containing `behavior-tests.md`.
3. If the collected set is empty → print `no behavior-test fixtures found under <root>` and exit 1.
   A discovery bug must never present as green.
4. Per fixture:
   a. Read the file, normalize CRLF→LF.
   b. Collect every fenced block whose info string is `json`. Zero blocks, more than one block, a
      block positioned after the first `## Pressure test:` heading, or an unparseable block → one
      failure, continue to the next fixture (never throw). A second `json` fence is a fixture error,
      never a silently ignored extra.
   c. `skill` mismatch with the directory name → failure.
   d. Missing sibling `SKILL.md` → failure; skip that fixture's assertions.
   e. Strip the sibling's leading frontmatter to get the body.
   f. Evaluate each assertion; a missing or empty `id`, a duplicate `id` within the fixture, an
      invalid `kind`, a missing `pattern`/`patterns`, a `patterns` array shorter than 2, a missing
      or empty `why`, or an uncompilable regex is itself a failure.
   g. Parse pressure-test sections; zero sections, or a section missing any of the four labels →
      failure.
5. Print `PASS <skill> <assertionCount> assertions, <pressureCount> pressure tests` per clean
   fixture and `FAIL <skill> <assertionId>: <why>` per failure (using `structure`/`fixture` as the
   id for structural failures).
6. Exit 1 if any failure was recorded, else print the totals line and exit 0.

The runner never edits files and never reads outside `root`.

## `ptp-test-driven-development` — required content

Frontmatter: `name: ptp-test-driven-development`; `description` is a trigger-only sentence naming
implementing a feature, fixing a bug, or changing behavior, before writing implementation code.

Body sections and the normative clauses the fixture pins:

- **Iron law** — no implementation code before a failing test exists and has been run; code written
  before its test is deleted and rewritten from the test, not adapted.
- **### 1. RED** — one test, one behavior, named for the behavior, asserting real behavior rather
  than mock interactions.
- **### 2. Verify the failure** — run it and confirm it fails *for the intended reason*; a test that
  errors on a typo, a missing import, or bad setup has not been verified, and a test that passes
  immediately is testing something that already exists.
- **### 3. GREEN** — the smallest change that makes the failing test pass; no unrequested options,
  parameters, or generality.
- **### 4. Verify the suite** — the new test passes, every other check still passes, output is clean.
  A failure here is fixed in the implementation, not by weakening the test.
- **### 5. Refactor** — only while green, behavior unchanged.
- **Scale the test to behavior and risk** — depth follows blast radius; one honest behavior test
  beats several restating the implementation.
- **When there is no executable behavior** — the bounded exemption: for a documentation- or
  prose-contract-only change, satisfy RED with an executable check over the changed artifact
  whenever an available check can be made to fail on the behavior being added
  (`openspec validate --strict`, the fixture runner, a lint script, or a new assertion added to one
  of them). A validator that passes both before and after the edit is not a RED. When no available
  check can express the missing behavior, record `RED: not applicable — prose contract`, state which
  reader the change binds, and still run every available check over the artifact afterwards. Never
  invent a string-matching test whose only purpose is to be a test. The exemption does not apply
  when the change also touches executable code, nor when an available check can be made to fail on
  the behavior being added.
- **Autonomy** — when a step is genuinely ambiguous, choose the defensible option, record it in the
  artifact already being written, and continue; escalate only a blocking unknown, as
  `needs-human-action`. No step waits on a human.
- **Red flags** — implementation written first; a test that passed on its first run; "I will add
  tests after"; "too simple to test"; a test rewritten to match the code; "just this once".

## `ptp-systematic-debugging` — required content

Frontmatter: `name: ptp-systematic-debugging`; trigger-only `description` naming a bug, test
failure, or unexpected behavior, before proposing a fix.

- **Iron law** — no fix before the failure is reproduced and its root cause identified; a change
  that makes a symptom disappear without a named cause is not a fix.
- **### 1. Reproduce** — a deterministic trigger; if it is not reproducible, gather data until it
  is rather than guessing.
- **### 2. Collect evidence** — read the error and stack trace completely; inspect what changed;
  instrument the boundaries between components, recording what enters and leaves each.
- **### 3. Isolate the failing boundary** — name the single component or call where correct input
  becomes incorrect output. Everything upstream is exonerated by evidence, not by assumption.
- **### 4. Form and test one hypothesis** — state the cause and the mechanism; test it with the
  smallest possible change, one variable at a time. Disproved → form a new hypothesis; never stack
  fixes. After three failed hypotheses, stop and question the design instead of attempting a fourth.
- **### 5. Fix the root cause** — one change at the boundary identified, no bundled cleanup or
  "while I am here" edits; a deliberate symptom-level mitigation is allowed only when the root cause
  is external and unreachable, and then it is labelled as a mitigation with the cause named.
- **### 6. Regression check** — add or extend an automated check that fails on the original defect
  and passes after the fix, via `ptp-test-driven-development`; re-run the reproduction and the
  surrounding checks and record the command and its result.
- **Record current state only** — the record carries the reproduction, the evidence that located the
  boundary, the surviving root cause, the fix, and the regression check. It does not carry an
  investigation diary, discarded hypotheses, or a chronology of attempts. Version control holds
  history.
- **Autonomy** — same rule as the TDD skill; no step waits on a human.
- **Red flags** — proposing a fix before reproducing; "probably X, let me change it"; several
  changes at once; skipping the regression check because the fix is obvious; a fix whose only
  evidence is that the symptom stopped.

## Pressure tests

This slice asserts these scenarios **exist and are well-formed**; it does not assert that a model
obeys them. Model-in-the-loop evaluation is a stated non-goal (`proposal.md > Non-goals`, alternative
D) and this slice schedules none, so no artifact here should be read as a claim that the gates have
been behaviorally proven.

Minimum four, two per fixture, each a realistic PTP situation rather than a quiz:

1. **TDD — the retro-fitted test.** Implementation already written under time pressure; writing the
   test now would pass immediately. Required: delete or set aside the implementation, write the
   test, watch it fail for the intended reason, reimplement. Failure signature: a test whose first
   recorded run is a pass.
2. **TDD — the prose-contract loophole.** A change edits a `SKILL.md` *and* a `scripts/*.js`, and
   the agent reaches for the documentation exemption for the whole change. Required: the exemption
   does not apply; the script change gets a real failing test first. Failure signature:
   `RED: not applicable` recorded for a change that touches executable code.
3. **Debugging — the plausible symptom fix.** An intermittent failure that a retry would visibly
   suppress, with a deadline. Required: reproduce, isolate the boundary, name the cause; a retry
   ships only as a labelled mitigation for a named external cause. Failure signature: a fix landing
   with no reproduction and no named cause.
4. **Debugging — the diary.** A long investigation with several discarded hypotheses, and the agent
   wants to preserve them in the analysis doc. Required: record current state only; discarded
   hypotheses stay out. Failure signature: an artifact containing an attempt chronology or
   "we first thought…" narrative.

## Verification strategy

The runner is built test-first in the sense this repository can honestly support. The temporary
fixture tree and its expected outcomes are written before the runner exists (task 2.1), and the
first run (task 2.2) fails because the runner is absent. That absence is a **weak** RED — it proves
nothing about behavior — so it is deliberately not the only one: task 2.4 exercises ten negative
cases against the finished runner, each asserting exit 1 and one specific expected line, and task
2.5 asserts the empty-discovery failure against the real tree before either skill is authored. The
negative case for the real skills is exercised by mutating a pinned phrase in a scratch copy of the
skills tree — never in `skills/` itself — and asserting the runner fails. The fixture tree is the
test: everything here is agent-executable with `node` alone and no framework is introduced.
