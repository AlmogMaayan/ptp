# Tasks — 0057_09 PTP-owned TDD and systematic-debugging skills

Work top to bottom. Every checkbox is completable and verifiable by the implementing agent alone.
`<repo>` is `E:\git\AlmogMaayan\ptp`. `<tmp>` is a scratch directory the agent creates under the OS
temp directory. The only paths written by this change are
`<repo>/skills/ptp-test-driven-development/`, `<repo>/skills/ptp-systematic-debugging/`,
`<repo>/scripts/ptp-skill-behavior-tests.js`, `<tmp>/`, and this change's own folder
`<repo>/openspec/changes/0057_09_ptp-tdd-and-systematic-debugging-skills/` — the last only for the
apply notes and, in task 1.2's adoption branch, the spec delta that task names. **Apply notes**
means `<repo>/openspec/changes/0057_09_ptp-tdd-and-systematic-debugging-skills/apply-notes.md`,
created on first write.

## 1. Adopt-or-create preflight

- [x] 1.1 Read the applied `0057_07` skill contract before authoring anything: locate it under
  `openspec/specs/` (a capability whose spec text defines the PTP skill contract) or, if the change
  is still active, under `openspec/changes/0057_07_*/`. Record in the apply notes which document you
  read plus, verbatim, its sentences on: the body word budget and its stated-reason escape; the
  trigger-only frontmatter `description` rule; the agent-neutrality rule; the four content bans; and
  the requirement that a replacement skill reference `skills/ptp-skill-contract/SKILL.md` rather
  than restate what it owns. If the contract states no numeric `description` word budget, record
  that absence explicitly rather than inventing one. Verify: the path you read exists (`ls` it) and
  all five quoted items are present in the apply notes.
- [x] 1.2 Adopt-or-create scan — epic-wide, and by job rather than by filename. Run
  `ls <repo>/scripts`, `ls <repo>/openspec/specs | grep -i skill`, and
  `grep -rn "scripts/ptp-[a-z-]*\.js" <repo>/openspec/changes/0057_*/` so a sibling slice's planned
  gate is visible even under a name no `*skill*test*.js` glob matches (`0057_10` plans
  `scripts/ptp-skill-pressure-check.js`). Classify the result into exactly one of three cases and
  act only as that case says:
  - **Equivalent harness present** — it discovers colocated per-skill `behavior-tests.md` fixtures
    under a skills root and can run this change's two fixtures unchanged. Adopt it: skip tasks 2.x,
    write the two fixtures in *its* format, and record its exact invocation here as `<runner>`;
    from this point every later task's `node <repo>/scripts/ptp-skill-behavior-tests.js` command is
    read as `<runner>`. Do **not** delete `specs/skill-behavior-tests/spec.md` — it owns the fixture
    format and the empty-discovery rule that the `test-driven-development` and `systematic-debugging`
    deltas both depend on. Instead confirm the adopted runner satisfies that delta, and amend the
    delta so it names the adopted runner's invocation in place of
    `node scripts/ptp-skill-behavior-tests.js [skills-root]` — if the sibling slice already
    established an equivalent capability under `openspec/specs/`, convert this change's
    `## ADDED Requirements` to a `## MODIFIED Requirements` delta against it instead of adding a
    second capability. Re-run `npx -y openspec validate <change-id> --strict` after the amendment.
    If the adopted runner cannot satisfy the delta, the harness is not equivalent and this case does
    not apply.
  - **Overlapping but not equivalent** — a gate over the same skills with a different corpus shape
    or a hardcoded skill list, which is what `0057_10`'s checker is. Do **not** adopt and do **not**
    delete any spec delta; proceed with tasks 2.x unchanged, and record a one-line epic-level dedupe
    item naming both scripts, both corpus formats, and that the decision belongs to the epic owner
    before `0057_09` and `0057_10` are both applied.
  - **No hit** — proceed with tasks 2.x unchanged.
  Verify: all three command outputs recorded, the classification stated in one line, and — in the
  *overlapping but not equivalent* case — the dedupe item present in the apply notes.

- [x] 1.3 Record the pre-change worktree baseline: run `git status --porcelain` and save the exact
  output to the apply notes as `BASELINE`. Tasks 5.1 and 5.2 assert against
  *(final status) minus BASELINE*, not against an assumed-clean tree, so a pre-existing unrelated
  modification cannot fail this change's scope proof or be mistaken for one of its edits. Verify:
  the `BASELINE` block is present in the apply notes (an empty block if the tree was clean).

## 2. Fixture runner (test-first)

- [x] 2.1 Create `<tmp>/skills-fixture/demo-skill/SKILL.md` containing frontmatter
  (`name: demo-skill`, a one-line `description`) and a body with the headings `### 1. Alpha` and
  `### 2. Beta`, the sentence `always alpha before beta`, and no other content. Create
  `<tmp>/skills-fixture/demo-skill/behavior-tests.md` with a leading `json` fence declaring
  `"skill": "demo-skill"` and three assertions — an `ordered` over `["### 1\\. Alpha", "### 2\\. Beta"]`,
  a `requires` on `always alpha before beta`, and a `forbids` on `superpowers:` — followed by one
  `## Pressure test: demo` section carrying `**Situation**`, `**Pressure**`, `**Required behavior**`,
  `**Failure signature**`. Verify: both files exist and `node -e` parsing of the fence yields valid
  JSON.
- [x] 2.2 RED — run `node <repo>/scripts/ptp-skill-behavior-tests.js <tmp>/skills-fixture` and
  confirm it fails because the script does not exist (`MODULE_NOT_FOUND` / `Cannot find module`).
  Verify: non-zero exit, and the failure names the missing file rather than a fixture problem.
- [x] 2.3 GREEN — create `<repo>/scripts/ptp-skill-behavior-tests.js` implementing the algorithm in
  `design.md > Runner algorithm` exactly: optional positional skills-root argument defaulting to
  `path.join(__dirname, "..", "skills")`; CRLF normalization; exactly-one-`json`-fence extraction
  (zero fences, two or more fences, or a fence after the first `## Pressure test:` heading is a
  fixture error); `skill`-equals-directory check; sibling `SKILL.md` requirement with frontmatter
  stripped before matching; the three assertion kinds (`requires`, `forbids`, `ordered` with
  strictly increasing first-match offsets, `patterns` length ≥ 2); required non-empty and
  fixture-unique `id`; required non-empty `why`; pressure-section structure check with
  all four bold labels and at least one section; `FAIL <skill> <id>: <why>` lines; exit 1 on any
  failure; exit 1 with `no behavior-test fixtures found under <root>` when the discovery set is
  empty. Plain CommonJS Node, zero dependencies. Verify:
  `node <repo>/scripts/ptp-skill-behavior-tests.js <tmp>/skills-fixture` exits 0 and prints a
  `PASS demo-skill 3 assertions, 1 pressure tests` line.
- [x] 2.4 Negative cases — for each of the following, mutate only `<tmp>/skills-fixture`, run the
  runner, assert exit code 1 and the expected failure line, then restore: (a) swap the `### 1. Alpha`
  and `### 2. Beta` headings so the `ordered` assertion fails; (b) delete the `always alpha before
  beta` sentence so `requires` fails; (c) add the literal `superpowers:brainstorming` to the body so
  `forbids` fails; (d) rename the fixture's `skill` value so it mismatches the directory; (e) delete
  the sibling `SKILL.md`; (f) remove the `**Failure signature**` label; (g) delete the whole json
  fence; (h) point the runner at an empty directory and assert the `no behavior-test fixtures found`
  message; (i) add a second `json` fence after the first so the exactly-one-fence rule fails;
  (j) delete one assertion's `id` so the required-`id` check fails. Verify: ten runs, each exit 1
  with the expected message; a final restored run exits 0.
- [x] 2.5 Confirm the runner exits 1 today against the real tree —
  `node <repo>/scripts/ptp-skill-behavior-tests.js` — because `<repo>/skills` holds no fixtures yet.
  Verify: exit 1 with the `no behavior-test fixtures found` message. (This is the RED for tasks 3–4.)

## 3. `ptp-test-driven-development`

- [x] 3.1 Create `<repo>/skills/ptp-test-driven-development/behavior-tests.md` **before** the skill:
  a `json` fence with `"skill": "ptp-test-driven-development"` and assertions covering — `ordered`
  over `["### 1\\. RED", "### 2\\. Verify the failure", "### 3\\. GREEN", "### 4\\. Verify the suite", "### 5\\. Refactor"]`;
  `requires` for the iron law (implementation code never precedes a failing test), for the
  delete-and-rewrite rule, for "intended reason" on the verified failure, for minimality in GREEN,
  for whole-suite verification, for scaling tests to behavior and risk, for the prose-contract
  exemption, for the sentence bounding that exemption (it does not apply when the change also
  touches executable code), and for autonomous resolution without waiting on a human; `forbids` on
  `superpowers:` and on `human partner`. Every assertion carries an `id` and a `why`. Then add the
  two pressure-test sections from `design.md > Pressure tests` items 1 and 2, each with all four
  labels. The `requires` set MUST cover the normative clause of **every** numbered step, not only
  the step headings — including `### 5. Refactor`'s "only while green, behavior unchanged" — so that
  `proposal.md > Success criteria`'s corruption claim holds for every clause the fixture pins. Verify: `node <repo>/scripts/ptp-skill-behavior-tests.js <repo>/skills` exits 1 naming
  `ptp-test-driven-development` and the missing `SKILL.md`.
- [x] 3.2 Create `<repo>/skills/ptp-test-driven-development/SKILL.md` implementing every clause in
  `design.md > ptp-test-driven-development — required content`, conforming to the `0057_07` contract
  read in task 1.1: trigger-only `description`, agent-neutral wording — no vendor, model, agent
  product, or third-party tool brand, and no "human partner" — where naming repository-local tooling
  (`openspec`, `node`, `git`, this repo's own scripts) is permitted and expected, since the
  prose-contract exemption's own example is `openspec validate --strict`; no `superpowers:`
  reference, no `dot` diagrams, no language-specific code examples, section headings exactly
  `### 1. RED` … `### 5. Refactor`. Verify:
  `node <repo>/scripts/ptp-skill-behavior-tests.js <repo>/skills` reports
  `PASS ptp-test-driven-development` (it will still exit 1 while task 4 is outstanding, and must not
  report any `ptp-test-driven-development` failure).
- [x] 3.3 Check the word budget: count the `SKILL.md` body words — everything after the closing
  `---` — with `wc -w` or `node -e`. The `0057_07` budget is **under 500**, so 500 exactly already
  exceeds it. If the count is 500 or more, compact without dropping any clause the fixture pins; if
  it is still 500 or more after compaction, add a one-line justification inside the skill naming
  which gate needs the space. Verify: recorded word count, and either count < 500 or the
  justification line present in the file.

## 4. `ptp-systematic-debugging`

- [x] 4.1 Create `<repo>/skills/ptp-systematic-debugging/behavior-tests.md` before the skill:
  `"skill": "ptp-systematic-debugging"`; `ordered` over
  `["### 1\\. Reproduce", "### 2\\. Collect evidence", "### 3\\. Isolate", "### 4\\. Form and test one hypothesis", "### 5\\. Fix the root cause", "### 6\\. Regression check"]`;
  `requires` for the iron law (no fix before reproduction and an identified root cause), for naming
  the single failing boundary, for one hypothesis at a time with the smallest possible test, for the
  three-failed-hypotheses stop, for the single root-cause fix with no bundled cleanup, for the
  labelled-mitigation escape when the cause is external and unreachable, for a regression check that
  fails before the fix and passes after, for the current-state-only record and the explicit ban on
  an investigation diary, for the inline verification requirement (re-run and record the command and
  its result), and for the reference to `ptp-test-driven-development`; `forbids` on `superpowers:`,
  on `human partner`, and on `ptp-verification-before-completion` (which does not exist until
  `0057_10` — this guards against a dangling reference). Add pressure-test sections 3 and 4 from
  `design.md > Pressure tests`. As in task 3.1, the `requires` set MUST cover the normative clause of
  every numbered step, not only its heading. Verify: the runner exits 1 naming the missing
  `SKILL.md` for this skill only.
- [x] 4.2 Create `<repo>/skills/ptp-systematic-debugging/SKILL.md` implementing every clause in
  `design.md > ptp-systematic-debugging — required content`, under the same contract constraints as
  task 3.2, with headings exactly `### 1. Reproduce` … `### 6. Regression check`. Verify:
  `node <repo>/scripts/ptp-skill-behavior-tests.js` (no argument, real tree) exits 0 and prints a
  `PASS` line for both skills.
- [x] 4.3 Word-budget check for this skill, same rule and same verification as task 3.3.

## 5. Regression proof and closeout

- [x] 5.1 Mutation proof — copy `<repo>/skills` to `<tmp>/skills-mutated`, and in the copy only:
  (a) delete the "intended reason" clause from `ptp-test-driven-development/SKILL.md`; (b) delete the
  no-diary sentence from `ptp-systematic-debugging/SKILL.md`; (c) reorder two numbered headings in
  each. Apply the four mutations **one at a time**, re-copying `<repo>/skills` over
  `<tmp>/skills-mutated` before each so exactly one assertion can fail per run. After each mutation
  run `node <repo>/scripts/ptp-skill-behavior-tests.js <tmp>/skills-mutated` and assert exit 1
  naming the corresponding assertion id and no other. Verify: four runs, four distinct expected
  `FAIL` lines; `<repo>/skills` is unmodified, i.e. `git status --porcelain skills` minus the
  task-1.3 `BASELINE` shows only the two new directories.
- [x] 5.2 Scope proof — assert no caller was rewired: `git status --porcelain` minus the task-1.3
  `BASELINE` lists changes only under `skills/ptp-test-driven-development/`,
  `skills/ptp-systematic-debugging/`, `scripts/ptp-skill-behavior-tests.js` (absent on the adoption
  branch), and `openspec/changes/0057_09_*/`; and
  `grep -rn "superpowers:" agents commands workflows skills/ptp-analyze` still returns the three
  pre-existing call sites (`agents/ptp-apply.md`, `commands/analyze.md`,
  `skills/ptp-analyze/SKILL.md`). Verify: both command outputs recorded and matching.
- [x] 5.3 Contract conformance — `0057_07` ships prose and no executable checker (task 1.1 confirms
  this; if a checker did land after all, run it over the two new skills and fix what it reports).
  Assert each new `SKILL.md` mechanically, recording every command's output:
  (a) `grep -c "superpowers:"` is `0`;
  (b) `grep -ci "human partner"` is `0`;
  (c) `grep -ciE "claude|codex|anthropic|openai|gpt|gemini|chatgpt|copilot|cursor|windsurf"` is `0` —
  this closed list *is* the mechanical form of the agent-neutrality rule for this change, and is
  widened only by amending this task;
  (d) frontmatter carries exactly the keys `name` and `description`, `name` equals the directory
  name, and `description` is a single routing sentence naming when to invoke the skill and
  summarizing no part of its method (the trigger-only rule; `0057_07` states no numeric
  description-word budget, so none is asserted);
  (e) the body (everything after the closing `---`) is under 500 words, or the file carries an
  explicit one-line reason for exceeding it;
  (f) the four content bans hold — no tutorial section, no narrative example, no mandatory worktree
  or commit step, no meta-skill machinery;
  (g) the file references `ptp-skill-contract`, as the contract requires of every replacement skill;
  (h) cross-skill references are enumerated with `grep -oE "ptp-[a-z0-9-]+" <file> | sort -u`, and
  for `ptp-systematic-debugging` the result contains no PTP skill name beyond
  `ptp-test-driven-development`, `ptp-skill-contract`, and the file's own name — in particular not
  `ptp-verification-before-completion`.
  (i) enumerate every capitalized non-sentence-initial token and every backticked identifier in each
  body (`grep -oE "\\b[A-Z][A-Za-z0-9.+-]{2,}\\b" <file> | sort -u` and
  `grep -oE "\x60[^\x60]+\x60" <file> | sort -u`), list them in the apply notes, and assert that
  none names a vendor, a model, an agent product, or a third-party tool brand. Repository-local
  tooling is **permitted** and is not a finding: `openspec`, `node`, `git`, `npx`, and this repo's
  own script and skill names may appear. The regex in (c) is the cheap regression check; this
  enumeration is what actually establishes agent-neutrality, and any token that is a disallowed
  brand is either removed from the skill or added to (c)'s list.
  Verify: every listed check run with the expected result and its output recorded, including the
  enumerated token list from (i).
- [x] 5.4 Final verification, mapping to `proposal.md > Success criteria`: run
  `node <repo>/scripts/ptp-skill-behavior-tests.js` (exit 0, both skills PASS) and
  `npx -y openspec validate 0057_09_ptp-tdd-and-systematic-debugging-skills --strict` (exit 0), and
  confirm both new `SKILL.md` files exist with a non-empty `description`. Then, if task 1.2
  classified the scan as *overlapping but not equivalent*, confirm the epic-level dedupe item is
  present in the apply notes and restate it verbatim in this change's completion report, so the
  epic owner sees it before `0057_10` is applied. This slice deliberately does not converge the two
  gates on its own: `0057_10` is a separate change under its own review, and a cross-slice
  convergence decision is the epic owner's. Verify: both commands exit 0, their output is recorded,
  and — in that classification — the dedupe item appears in the completion report.
