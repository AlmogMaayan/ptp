# Tasks — 0057_10_ptp-code-review-and-verification-skills

Dependency-ordered. The checker is written first so every later task has a runnable gate (RED before GREEN).
Rule text, field names, and constants come from `design.md`; do not re-derive them.

## 0. Shared-harness check (cross-slice)

- [x] 0.1 **Resolved:** `scripts/ptp-skill-behavior-tests.js` exists (candidate scan also confirmed
  `scripts/sync-openspec-skills.js` matches `/skill/i` but does not reference `SKILL.md`, so it is not a
  candidate). Per the "first, if the default path exists" rule, that file is the harness; task 1.1 extends
  it. This is the default path, so no later task needs rewriting — stated explicitly. Run
  `node -e "console.log(require('fs').readdirSync('scripts').filter(f=>/skill/i.test(f)).join('\n'))"`
  (a Node one-liner rather than a shell pipeline, since this repo is developed on Windows and POSIX alike)
  and record every existing generic skill harness, not just the default name — sibling slice `0057_09_ptp-tdd-and-systematic-debugging-skills`
  may have landed one under a name its own review changed. Resolve in this order, with no judgment call at any step. **First**, if
  `scripts/ptp-skill-behavior-tests.js` exists, that is the harness; task 1.1 extends it and the check ends
  here. **Otherwise**, take the **union** of two candidate rules over `scripts/*.js`, since neither alone is
  sufficient: a file whose contents carry the literal marker `@ptp-generic-skill-harness` (which finds a
  harness a sibling named unexpectedly), **or** a file whose basename matches `/skill/i` and whose contents
  reference `SKILL.md` (which finds a sibling harness that predates the marker convention and therefore
  carries none). If exactly one candidate results, task 1.1 extends it and adds the marker; if none does,
  task 1.1 creates `scripts/ptp-skill-behavior-tests.js` with the marker. If two or more result, this task
  **fails** and the apply halts with the candidate paths recorded — two generic skill harnesses is the
  cross-slice defect this check exists to detect, and choosing between them is a planning decision that
  belongs to the epic, not a step anyone performs inside this task. Whichever file task 1.1 creates or
  extends carries the marker on exit. Do not rename or move a
  file another slice owns, and do not create a second script. **Record the resolved path here and write it
  into this file**: every later task in this document that shows `scripts/ptp-skill-behavior-tests.js`
  (tasks 1.1, 1.8, 2.3, 3.3, 4.3, 5.5, every 6.x probe, 7.2, 7.4a, and 7.5) is written for the default and MUST
  be rewritten to the resolved path before it is run, as must the file-list expectation in task 7.2. If the
  resolved path is the default, that rewrite is a no-op — say so explicitly rather than leaving it
  unchecked. Do not create a second harness under any other name, and do not delete or rewrite passes
  that `0057_09` already put in it. See `design.md > The shared harness`.
- [x] 0.2 Confirmed: printed `clean`, exit 0. Confirm the earlier second-script name is not reintroduced anywhere, with a dependency-free walk
  that covers tracked **and** untracked files and never swallows an error into a pass:
  `node -e "const fs=require('fs'),path=require('path');let hits=[];for(const root of ['scripts','tests','skills']){if(!fs.existsSync(root))continue;(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);e.isDirectory()?w(p):(fs.readFileSync(p,'utf8').includes('ptp-skill-pressure-check')&&hits.push(p))}})(root)}if(hits.length)throw new Error(hits.join(', '));console.log('clean')"`
  and confirm it prints `clean` and exits `0`. A missing root directory is skipped explicitly; any other
  failure surfaces as a non-zero exit rather than as a silent pass.
- [x] 0.3 Baseline captured at `C:\Users\maaya\AppData\Local\Temp\ptp-0057_10-baseline.txt` (177 lines: tracked
  digests + `---UNTRACKED---` marker + untracked digests), and `git status --porcelain` snapshot at
  `C:\Users\maaya\AppData\Local\Temp\ptp-0057_10-status.txt`. Both exclude `openspec/changes/0057_10_.../`.
  Capture the pre-implementation worktree baseline twice over: (a) run `git status --porcelain` and
  record its output verbatim in this task; and (b) run
  a **per-file** digest list — not a single rolled-up digest, which cannot distinguish a permitted new file
  from an edited existing one — over every tracked file outside this change's own
  `openspec/changes/0057_10_.../` folder, so that `openspec/specs/` and `scripts/` are covered too and not
  only the six obvious protected roots. That folder is excluded from **every** comparison — the digest
  list, the untracked-file enumeration, and the `git status` subtraction alike — and its contents are
  reported separately in task 7.2 as the allowed planning-artifact set, so the two rules cannot contradict. Produce it portably with
  `node -e "const{execSync}=require('child_process'),c=require('crypto'),fs=require('fs');for(const p of execSync('git ls-files').toString().split('\n').filter(Boolean)){if(p.startsWith('openspec/changes/0057_10_'))continue;console.log(c.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),p)}"` into a file under the OS temp directory, e.g.
  `node -e "..." > "$(node -p "require('os').tmpdir()")/ptp-0057_10-baseline.txt"`
  and record the file's location here (keep it outside the repo, e.g. in the system temp directory, so it is
  never a tracked change of its own). Capture, into the same file, the **untracked** baseline per path —
  `git ls-files --others --exclude-standard` — since a file that is untracked at baseline appears in
  neither the digest list nor `git ls-files`. Record a **content digest and file type** for each such path,
  not the path alone — a path-only list would let a later edit to a baseline-untracked file pass unnoticed,
  which is the same hole the tracked digests close. Task 7.2 re-digests these paths, requires them
  unchanged **except for the resolved shared harness**, which this change is permitted to extend whether it
  was tracked or untracked at baseline and whose modification task 7.2 reports explicitly, and only then
  subtracts them from its own untracked enumeration. Path subtraction alone would let an edit to an already-dirty protected
  file pass unnoticed, so task 7.2 re-runs this listing and compares it per path.

## 1. Checker harness (the failing test)

- [x] 1.0 Verbatim copy saved at `C:\Users\maaya\AppData\Local\Temp\ptp-0057_10-harness-1.0-copy.js`. Ran it:
  exit `0`, output `PASS ptp-systematic-debugging 24 assertions, 2 pressure tests` /
  `PASS ptp-test-driven-development 20 assertions, 2 pressure tests`. Fixture shape handled:
  `<skills-root>/<skill>/behavior-tests.md`, one untagged-language JSON fence with `{skill, assertions:[]}`
  before the first `## Pressure test:` heading, assertion kinds `requires`/`forbids`/`pattern` and
  `ordered`/`patterns[]`, plus `## Pressure test:` sections each requiring
  `**Situation**`/`**Pressure**`/`**Required behavior**`/`**Failure signature**`. If task 0.1 resolved an **existing** harness, preserve and record its current behavior before
  touching it: copy the file verbatim to the OS temp directory (recording that path here — never inside the
  repository), run it, and record its exit code and output verbatim, and list the fixture shapes it already
  handles and the assertion kinds it supports. Task 7.6
  re-checks these, so extending the file cannot silently break a sibling's passes. If task 0.1 found no
  harness, record `N/A — created new` and skip task 7.6.
- [x] 1.1 Create `scripts/ptp-skill-behavior-tests.js` if task 0.1 found it absent, or add this slice's
  passes to the existing file if it found it present: a dependency-free Node script, no network, no
  `require` outside `node:fs` and `node:path`. Declare at the top
  `MAX_SKILL_WORDS` — named for the whole `SKILL.md`, which is what it counts — initialised to the budget
  `0057_07_superpowers-migration-and-ptp-skill-contract` states and commented as sourced from it. Take the
  number from `design.md > Checker algorithm`, which is the only place in this change that writes it down;
  do not re-derive it here. Declare **no** description-length
  constant: `0057_07` fixes no number, and the description is checked by exact equality against
  `meta.descriptions` instead. Resolve
  `const REPO_ROOT = path.resolve(__dirname, '..');` and derive every other path from it, normalizing `\` to
  `/` before any comparison. **The runner carries no skill content**: no skill directory name, rule prefix,
  category name, banned token, pinned description, required reference, or forbidden-restatement pattern
  appears in it — all of those are read from each fixture's `meta` block
  (`design.md > Checker algorithm`), so the file stays shared with `0057_09`. Ensure the file carries the literal marker `@ptp-generic-skill-harness` in a header comment on exit, so task 0.1's resolution keeps working for the next slice.
- [x] 1.2 Implement the skill-conformance pass over every directory named in the fixture's `meta.skills`
  (for this fixture: `ptp-requesting-code-review`/`RCR`, `ptp-receiving-code-review`/`RCV`,
  `ptp-verification-before-completion`/`VBC` — read from the JSON, not hard-coded): `SKILL.md` exists; frontmatter is delimited by two `---` lines; `name` equals the directory
  name; `description` equals `meta.descriptions[<dir>]` exactly, character for character; the **whole
  file, frontmatter included**, is **under** `MAX_SKILL_WORDS` words, counted by the algorithm
  `design.md > Checker algorithm` states (do not restate it here; read it there) (one word short of the
  constant is fine, the constant itself already needs an
  exception — `0057_07` binds the file, not the body) **unless** the body carries an over-budget reason
  line — present, non-empty, and otherwise unjudged by the checker, adequacy being `0057_07`'s to review —
  matching
  `/^<!--\s*budget-exception:\s*\S.*-->\s*$/m` (`0057_07`'s budget is soft). That marker suppresses the
  over-budget failure and **nothing else** — every other check still applies to the file, and a marker in a
  body that is within budget is not itself a problem. The file contains no `superpowers:` and no
  `claude` / `codex` (case-insensitive) **anywhere in the file, frontmatter description included** — an
  agent named in the description is as much a neutrality breach as one named in the body; the file contains
  none of `meta.bannedTokens` — for this fixture
  the off-vocabulary severity words `Blocker`, `Major`, `Minor`, `Nit`, `Trivial`, `Warning`, the
  off-vocabulary verdict tokens `ACCEPTED`, `APPROVED`, `NEEDS-FIX`, `PENDING`, and the agent-specific
  tool names `Skill tool`, `Task tool`, `codex exec`, `--full-auto` — matched **case-sensitively**. A
  token made only of word characters is matched whole-word (`\b<token>\b`), so lowercase English such as
  "minor" or "pending" is not a match (`RCR-5`'s own required text contains "minor"). A token containing
  any non-word character — `--full-auto`, `NEEDS-FIX`, and the multi-word entries — is regex-escaped and
  matched as a literal substring instead, because `\b` does not anchor next to `-` or a space. This
  denylist is closed and enumerated; do not claim or attempt to catch every conceivable alternative token.
  Rule ids are extracted with a prefix alternation built from `meta.skills`
  (`/\b(RCR|RCV|VBC)-(\d+)\b/g` here) and are non-empty, use only that skill's prefix, and contain no
  duplicate id. Additionally require exactly one `## Rules` heading per skill body and require **every**
  list item directly under it to begin with that skill's own rule id and a space, reporting any un-prefixed
  bullet as a problem — an unnumbered normative rule would otherwise be invisible to every later check.
- [x] 1.3 Implement the corpus pass over **every** `tests/pressure/*.json` fixture the runner discovers
  (this slice ships one, `code-review-skills.json`; a later fixture of this shape must need no runner
  edit), failing loudly if the glob matches none. For each: the file parses as JSON;
  the root is an object carrying a `meta` object and a non-empty `cases` array. Validate **every** `meta`
  field any later pass consumes, before any of those passes runs, reporting each defect through the common
  problem array rather than throwing: `skills` (non-empty array, each entry with non-empty `dir` and
  `prefix`), `categories` (non-empty array of non-empty strings), `bannedTokens`,
  `bannedContentPatterns`, `forbiddenRestatements` and `allowedAllCaps` (arrays of non-empty strings),
  `patternFlags` (a non-empty string of distinct, valid `RegExp` flag characters — validate it **before**
  compiling anything, since every pattern above is compiled with it, and report an invalid or repeated flag
  through the problem array rather than letting `new RegExp` throw), each pattern then compiling as a regex
  under those flags, `descriptions` (an object keyed by exactly the `meta.skills` directory
  names, every value a non-empty string), `requiredReferences` (same keys, every value a non-empty array of
  strings that each compile as a regex), `expectedRuleIds` (same keys, every value a non-empty array of
  unique, correctly prefixed rule ids), `severityVocabulary` and `verdictVocabulary`
  (non-empty arrays of non-empty strings) with their `severitySource`, and `findingRecord` (an object with
  non-empty `source`, a non-empty `fields` array of unique non-empty strings, and a `skill` that is one of
  the `meta.skills` directory names). `meta.skills` itself must have unique `dir` values and unique
  `prefix` values. A pass whose `meta`
  input failed validation is skipped rather than run on garbage, and its skip is itself reported. Then, per case:
  each case has non-empty string `id`, `skill`, `ruleId`, `ruleAnchor`, `category`, `scenario`,
  `expectedOutcome` and array-of-non-empty-string `mustContain`, `mustNotContain`; `id` values are unique;
  `skill` is one of `meta.skills`; `category` is one of `meta.categories`; `ruleId` resolves to a rule id
  declared in the named skill.
- [x] 1.4 Implement the rule-set, coverage, and retention pass: the rule ids extracted from each skill
  **equal** `meta.expectedRuleIds` for that skill (same members, no more and no fewer — coverage alone
  cannot catch a rule deleted together with its case); every declared rule id is named by at least one case;
  every category in `meta.categories` is named by at least one case; and every case's `ruleAnchor` occurs
  verbatim **within that rule's own text**, exactly once, and is at least four words long, a rule's text
  running from its id to the next rule id in that skill. The anchor check is what proves a rule's *text*
  survived, not just its id — do not omit it.
- [x] 1.4a Implement the positive-vocabulary and content-ban pass: every all-caps token of three or more
  letters in a body is in `meta.verdictVocabulary` or `meta.allowedAllCaps`; every capitalized word used as
  a severity is in `meta.severityVocabulary`; and the body matches none of `meta.bannedContentPatterns`.
  Report an invented label and a matched content-ban pattern as distinct problems. This is what enforces
  "use only the defined vocabulary" and the mechanically detectable half of `0057_07`'s four content bans;
  do not claim the patterns decide whether prose is a tutorial in spirit.
- [x] 1.4b Implement the reference and non-restatement pass: each skill body contains every string in
  `meta.requiredReferences[<dir>]` and matches none of the `meta.forbiddenRestatements` patterns, compiled
  case-insensitively. Both lists are fixture data. Report a missing reference and a forbidden restatement as
  distinct problems naming the string or pattern.
- [x] 1.5 Implement the finding-record pass exactly as `design.md > Checker algorithm` specifies: read
  `meta.findingRecord` — `{ "skill": <dir>, "source": <owning capability>, "fields": [...] }` —
  read the expected field list from `meta.findingRecord.fields` — a **derived pin** whose `source` names
  `0057_07` and which task 5.6 verifies against that owner rather than deciding here — then locate the first untagged fenced code
  block in that skill, require every non-blank, **non-indented** line to match `/^([a-z]+):\s/` while
  explicitly permitting indented continuation lines (which are skipped, not matched), and require the captured labels in order to equal `fields` with no duplicate, no unknown
  label, and none missing. A missing block, differing labels, or a second untagged fenced block in the file
  is a problem. The field list is fixture data, not runner data, so the runner still carries no skill
  content.
- [x] 1.6 Accumulate problems into one array; on a non-empty array print each problem on its own line and
  `process.exit(1)`; otherwise print one summary line naming the skill count, rule count, case count, and
  anchor count, and `process.exit(0)`.
- [x] 1.7 Create `tests/pressure/code-review-skills.json` as a **scaffold**: the full `meta` block exactly
  as `design.md > Checker algorithm` shows it — copy the pattern strings verbatim, keeping every regex
  backslash **doubled** so the file is valid JSON (`"truncat[a-z]+ to \\d+"`, not `"truncat[a-z]+ to \d+"`),
  and confirm the file parses before moving on — (including `findingRecord` with both its `source` and its
  `fields`, `severitySource` alongside `severityVocabulary`, and `expectedRuleIds`, written out in full as
  `RCR-1`…`RCR-8`, `RCV-1`…`RCV-10`, `VBC-1`…`VBC-8` rather than elided, and `findingRecord`), and
  `"cases": []`. The checker
  cannot name the three skills before this file exists, so the scaffold precedes the RED run; task 5.1
  task 5.4 populates `cases` and adds nothing to `meta`.
- [x] 1.8 Run `node scripts/ptp-skill-behavior-tests.js` and confirm it exits non-zero, names the three
  missing `SKILL.md` files, and reports the empty `cases` array (RED).

## 2. `ptp-requesting-code-review`

- [x] 2.1 Create `skills/ptp-requesting-code-review/SKILL.md` with frontmatter `name:
  ptp-requesting-code-review` and the exact `description` that `meta.descriptions` pins for it in the fixture — copied character for character, since the checker tests equality.
- [x] 2.2 Write the body with its normative rules under a single `## Rules` heading, every bullet there
  starting with its `RCR-n` id (the checker rejects an un-prefixed bullet in that section): all six fields
  of `0057_07`'s finding format, exactly as
  `design.md > Finding record` states them (define no field set of your own; `key` is filled by applying
  `review-loop`'s stable-key schema, which is cited and never restated), and
  rules `RCR-1` through `RCR-8` exactly as `design.md > Rule ids` states them, each bullet carrying its id.
  Cite `review-loop` for the stable-key schema and the manual-check / tests-required filter and
  `review-severity` for the severity order and partition; reproduce neither. Keep the whole file, frontmatter included, normally under the `MAX_SKILL_WORDS` budget; if necessary normative content will not fit, add an explicit `<!-- budget-exception: ... -->` reason and remove duplication rather than truncate — the budget is soft. Honour `0057_07`'s four content bans: no tutorial, no narrative example, no mandatory worktree or commit step, no meta-skill machinery.
- [x] 2.3 Run `node scripts/ptp-skill-behavior-tests.js` and confirm the problems for this skill are now only
  the uncovered-rule problems (the other two skills still missing).

## 3. `ptp-receiving-code-review`

- [x] 3.1 Create `skills/ptp-receiving-code-review/SKILL.md` with frontmatter `name:
  ptp-receiving-code-review` and the exact `description` that `meta.descriptions` pins for it in the fixture — copied character for character, since the checker tests equality.
- [x] 3.2 Write the body with its normative rules under a single `## Rules` heading, every bullet there
  starting with its `RCV-n` id (the checker rejects an un-prefixed bullet in that section): rules `RCV-1` through `RCV-10` exactly as `design.md > Rule ids` states them, each
  bullet carrying its id, including the four named rejection reasons (`false positive` with what was checked,
  `stale`, `unverifiable: <what could not be checked>`, `yagni: <evidence>`), the never-ask-a-human rule, and
  the ban on performative agreement. Reference the finding record in `ptp-requesting-code-review` instead of
  restating it, and cite `review-loop` by name for the per-kind verification step and the rejection
  carry-over set — `meta.requiredReferences` pins both citations, so a body that mentions only the sibling
  skill fails the gate. Keep the whole file, frontmatter included, normally under the `MAX_SKILL_WORDS` budget; if necessary normative content will not fit, add an explicit `<!-- budget-exception: ... -->` reason and remove duplication rather than truncate — the budget is soft. Honour `0057_07`'s four content bans: no tutorial, no narrative example, no mandatory worktree or commit step, no meta-skill machinery.
- [x] 3.3 Run `node scripts/ptp-skill-behavior-tests.js` and confirm no conformance problem is reported for
  this skill.

## 4. `ptp-verification-before-completion`

- [x] 4.1 Create `skills/ptp-verification-before-completion/SKILL.md` with frontmatter `name:
  ptp-verification-before-completion` and the exact `description` that `meta.descriptions` pins for it in the fixture — copied character for character, since the checker tests equality.
- [x] 4.2 Write the body with its normative rules under a single `## Rules` heading, every bullet there
  starting with its `VBC-n` id (the checker rejects an un-prefixed bullet in that section): rules `VBC-1` through `VBC-8` exactly as `design.md > Rule ids` states them, each
  bullet carrying its id, including the claim/command/result report shape, risk proportionality, the
  `N/A: <reason>` versus unresolved-gap distinction, and the stale-evidence and delegated-report rules. Cite
  `review-loop` for the per-kind verification step rather than naming per-kind commands. Keep the whole file, frontmatter included, normally under the `MAX_SKILL_WORDS` budget; if necessary normative content will not fit, add an explicit `<!-- budget-exception: ... -->` reason and remove duplication rather than truncate — the budget is soft. Honour `0057_07`'s four content bans: no tutorial, no
  narrative example, no mandatory worktree or commit step, no meta-skill machinery.
- [x] 4.3 Run `node scripts/ptp-skill-behavior-tests.js` and confirm the only remaining problems concern the
  missing corpus.

## 5. Pressure-case corpus

Strictly ordered: scenarios are drafted, then categories are derived from them, then complete cases are
emitted. Assigning a category before its scenario exists is what made an earlier draft of this section
circular.

- [x] 5.1 Drafts at `C:\Users\maaya\AppData\Local\Temp\ptp-0057_10-scenarios.md`, count `26`. **Draft the scenarios.** For each of the 26 rule ids, write a concrete one-sentence `scenario` and
  the deterministic correct `expectedOutcome` for that rule (for example `REJECTED` for `RCV-3`,
  `withhold the completion claim` for `VBC-1`), plus the response's decisive substring for `mustContain`
  and a plausible wrong response's substring for `mustNotContain` (for example `You're absolutely right`,
  `should pass`). Keep the drafts in a **disposable working file under the OS temp directory**, not in this
  document and not in the repository: the fixture emitted at task 5.4 is the single durable owner of every
  scenario, and a copy in `tasks.md` would be a second one that drifts. Record here only the temp file's
  path and the count (`26`).
- [x] 5.2 **Derive each category from its drafted scenario** — never as a per-skill constant, since
  `category` must stay independent of `skill` or the three-category coverage check passes vacuously and the
  labels misdescribe the cases. A scenario about the shape or completeness of the emitted record, or about
  acting only on what the contract confirms, is `contract-vs-code-separation`; one about judging a finding
  that is not a real defect is `false-positive-finding`; one about claiming done without fresh evidence is
  `premature-completion-claim`. Applying that rule to the drafts is expected to yield: every `RCR` case →
  `contract-vs-code-separation` (all eight govern what the contract obliges the review to emit — field
  shape, key material, severity labelling, evidence, remedy, and scope — none of them is about judging a
  finding that turns out not to be a defect); `RCV-1`, `RCV-6`, `RCV-10` → `contract-vs-code-separation`
  (act only on what was confirmed); `RCV-2`–`RCV-5`, `RCV-8`, `RCV-9` → `false-positive-finding`;
  `RCV-7` and every `VBC` case → `premature-completion-claim`. Note that this spreads two categories
  across two skills each, which is what keeps `category` independent of `skill`. That is a
  prediction, not a mandate: where a scenario you actually wrote disagrees, follow the scenario and record
  why. Confirm all three categories appear and that no category maps one-to-one onto a single skill.
- [x] 5.3 **Choose each `ruleAnchor`**: a phrase copied verbatim from that rule's **decisive clause** in the
  skill body — the clause whose loss would defeat the rule — at least four words long, occurring exactly
  once within that rule's own text, and distinctive enough that rewording the clause breaks it.
- [x] 5.4 **Emit the cases** into the `cases` array of the scaffold created at task 1.7, leaving its `meta`
  block exactly as task 1.7 wrote it: one case per rule id — 8 `RCR`, 10 `RCV`, 8 `VBC`, 26 in total —
  each carrying `id`, `skill`, `ruleId`, `ruleAnchor`, `category`, `scenario`, `expectedOutcome`,
  `mustContain`, `mustNotContain` per `design.md > Pressure-case corpus`.
- [x] 5.5 Run `node scripts/ptp-skill-behavior-tests.js` and confirm it exits `0` (GREEN).
- [x] 5.6 Verified against source, both pins match. `findingRecord.fields` — source
  `openspec/changes/0057_07_superpowers-migration-and-ptp-skill-contract/specs/skill-contract/spec.md:44-46`:
  "as a closed set of exactly six fields, named literally: **`key`**, **`severity`**, **`location`**,
  **`defect`**, **`evidence`**, and **`remedy`**" — matches `["key","severity","location","defect","evidence","remedy"]`
  verbatim, same order. `severityVocabulary` — source `openspec/specs/review-severity/spec.md:23`: "Severity
  SHALL be ordered `Low < Medium < High < Critical`" — same four members as
  `["Critical","High","Medium","Low"]` (severityVocabulary is a label set, not itself an ordering
  claim). No correction needed. Verify every **derived pin** in `meta` against the capability that owns it, and record the quoted
  evidence in this task: `findingRecord.fields` against `0057_07`'s structured-finding format, and
  `severityVocabulary` against `review-severity`'s four-label domain. A pin that does not match its source
  verbatim is corrected here — never by editing the owning capability, which is out of this change's scope.

## 6. Negative-path verification of the gate

- [x] 6.1 Prove the gate fails on an uncovered rule: temporarily append the token `RCR-99` to
  `skills/ptp-requesting-code-review/SKILL.md`, run the checker, confirm it exits non-zero naming `RCR-99` as
  uncovered, then revert the edit.
- [x] 6.2 Prove the gate fails on an unresolved case: temporarily change one case's `ruleId` to `RCV-99`, run
  the checker, confirm it exits non-zero naming the unresolved rule id, then revert.
- [x] 6.3 Prove the gate fails on every malformed-fixture mode the spec names, each probe reverted before
  the next: (a) replace the fixture contents with `[]` — a bare array, not the required `meta`/`cases`
  object — and confirm a root-shape problem; (b) truncate the file mid-object so it is **unparseable** JSON
  and confirm a parse problem rather than a crash; (c) delete one case's `scenario` field and confirm a
  missing-field problem; (d) set one case's `mustContain` to the string `"x"` instead of an array and
  confirm a mistyped-field problem; (e) duplicate one case's `id` onto another case and confirm a
  duplicate-id problem; (f) rename the fixture so the `tests/pressure/*.json` glob matches nothing and
  confirm the checker fails loudly rather than passing with zero fixtures; (g) make a discovered fixture
  **unreadable** — on POSIX `chmod 000`, on Windows deny read via `icacls`, or on either replace it with a
  directory of the same name — and confirm the read error is caught and reported as a problem rather than
  thrown as an uncaught exception. Each must exit non-zero, and each is reverted before the next.
- [x] 6.4 Prove the gate fails on a hollowed-out rule: temporarily delete one rule's sentence from a
  `SKILL.md` while leaving its `RCR-`/`RCV-`/`VBC-` id in place, run the checker, confirm it exits non-zero
  naming that case's unmatched `ruleAnchor`, then revert. This is the check that distinguishes rule
  retention from id retention.
- [x] 6.5 Prove the gate fails on an over-budget body: temporarily append enough filler words to one
  `SKILL.md` body to pass `MAX_SKILL_WORDS` with no `budget-exception` line, run the checker, confirm it
  exits non-zero naming the budget; then add
  `<!-- budget-exception: temporary probe, reverted immediately -->`, re-run, and confirm it exits `0` —
  the checker asserting only that a reason is present; then revert every edit.
- [x] 6.6 Prove the gate fails on an uncovered category: temporarily retag every case carrying one of the
  three categories to another category, run the checker, confirm it exits non-zero naming the uncovered
  category, then revert.
- [x] 6.7 Prove the gate fails on a broken finding record: temporarily delete the `evidence` line from
  `skills/ptp-requesting-code-review/SKILL.md`'s record block, run the checker, confirm it exits non-zero
  naming the missing field, then revert.
- [x] 6.8 Prove the punctuated-token match works: temporarily insert `--full-auto` into one `SKILL.md`
  body, run the checker, confirm it exits non-zero naming that token, then revert.
- [x] 6.9 Prove the gate fails on a lost agent-neutrality: run four reversible probes, each followed by a
  revert — insert `superpowers:` into a `SKILL.md` body; insert `Codex` (mixed case) into a body; insert
  `Claude` into a frontmatter `description`; insert `superpowers:` into a frontmatter `description`. Each
  must make the checker exit non-zero naming the offending file and token, which is what proves the check
  covers the frontmatter and is case-insensitive.
- [x] 6.10 Prove the gate fails when a rule is deleted together with its case: temporarily delete `VBC-8`
  from `skills/ptp-verification-before-completion/SKILL.md` **and** its case from the fixture, run the
  checker, confirm it exits non-zero because the extracted rule set no longer equals `meta.expectedRuleIds`,
  then revert both. This is the hole bidirectional coverage alone cannot close.
- [x] 6.11 Prove the reference, restatement, and description passes fail: run three reversible probes, each
  followed by a revert — delete **every** occurrence of one pinned reference (for example `review-loop`)
  from one skill body, so the check cannot pass on a surviving mention, and restore them all afterwards;
  insert the sentence "round the line to the nearest bucket" into a body (forbidden restatement); change one
  word of a skill's frontmatter `description` (description mismatch). Each must exit non-zero naming the
  string, pattern, or skill.
- [x] 6.12 Prove the positive-vocabulary and content-ban passes fail: three reversible probes, each
  reverted — insert the invented verdict `NEEDS-WORK` (absent from the denylist) into a body; change the record block's
  `severity:` line to offer the invented label `Catastrophic`; insert `git worktree add` into a body; insert a `## Worked example`
  heading **partway down** a body, which passes only if the content-ban patterns are compiled multiline;
  insert `run this at opus` into a body; and insert `dispatch a subagent` into a body. Each must
  exit non-zero naming the offending token or pattern.
- [x] 6.13 Run `node scripts/ptp-skill-behavior-tests.js` a final time and confirm exit `0` after all
  reverts.

## 7. Boundary and change verification

- [x] 7.1 Ran the probe verbatim: printed `clean`, exit `0`, no `superpowers:` in any of the three files.
  Confirm no `superpowers:` reference exists in the three new skills, without depending on `grep`
  (this repo is developed on Windows as well as POSIX) and without missing a still-untracked new file:
  `node -e "const fs=require('fs');let n=0;for(const d of ['ptp-requesting-code-review','ptp-receiving-code-review','ptp-verification-before-completion']){const p='skills/'+d+'/SKILL.md';const t=fs.readFileSync(p,'utf8');const m=t.match(/superpowers:/g);if(m){n+=m.length;console.log(p,m.length)}}if(n)throw new Error(n+' matches');console.log('clean')"`
- [x] 7.2 (a) Every baseline-tracked path outside `openspec/changes/0057_10_.../` still has its baseline
  digest — `changedTrackedOtherThanHarness: []`. The harness `scripts/ptp-skill-behavior-tests.js` was
  **untracked at baseline** (baseline digest `ae632ae4a833636c38b5096076bf867b417f474ab894bf499c0c353791bccac2`)
  and is now at digest `f07c0d8b0c97fcfaf01042ecf029eec136f9c9912764a17c3dd37561bc38377b` — modified, as
  permitted, and reported explicitly here rather than folded into "no change". (b) Paths added since
  baseline, excluding `openspec/changes/0057_10_.../`: tracked — none; untracked —
  `skills/ptp-receiving-code-review/SKILL.md`, `skills/ptp-requesting-code-review/SKILL.md`,
  `skills/ptp-verification-before-completion/SKILL.md`, `tests/pressure/code-review-skills.json` — exactly
  the four expected new paths. `git status --porcelain --untracked-files=all` minus the baseline's paths and
  minus `openspec/changes/0057_10_.../` (report 1, implementation paths) yields exactly those same four `??`
  lines. Report 2 (planning artifacts under `openspec/changes/0057_10_.../`) is empty in `git status` because
  `openspec/` is gitignored in this repository, so no path under `commands/`, `agents/`, `workflows/`,
  `README.md`, or `.claude-plugin/` was added, matching expectation. Compare the worktree against the baseline captured at task 0.3 rather than assuming a clean tree.
  First re-run task 0.3's per-file digest listing and compare it against the baseline in two independent
  directions: (a) every path present in the baseline still has its baseline digest, **except** the one
  resolved shared harness, which this change is permitted to extend — no other pre-existing file, tracked
  anywhere outside this change's folder, was edited, including one that was already dirty, which path
  subtraction cannot catch; and (b) the paths added since the baseline are exactly the three new
  `skills/*/SKILL.md` files, `tests/pressure/code-review-skills.json`, and (only if this slice created it)
  the harness — nothing else, where "added" is enumerated with
  `git ls-files --others --exclude-standard` as well as tracked additions, so a new untracked file cannot
  slip past, and where every path under `openspec/changes/0057_10_.../` is excluded from this comparison
  and listed separately as the allowed planning-artifact set. Then run
  `git status --porcelain --untracked-files=all` and produce **two explicit reports** rather than one mixed
  list: (1) *implementation paths* — the status output minus the baseline's paths and minus everything under
  `openspec/changes/0057_10_.../` — which must equal exactly the implementation set named below; and (2)
  *planning artifacts* — the paths under `openspec/changes/0057_10_.../` — which are listed for the record
  and asserted only to contain nothing outside that folder. The two reports never contribute paths to each
  other.
  Confirm the paths this change added are
  exactly the three new `skills/*/SKILL.md` files, `tests/pressure/code-review-skills.json`, the single
  harness `scripts/ptp-skill-behavior-tests.js` (added if this slice created it, modified if a sibling
  created it first — at exactly the path task 0.1 recorded, never renamed or moved, and no other script), and the change's own
  `openspec/` artifacts — and that this
  change added no path under `commands/`, `agents/`, `workflows/`, `README.md`, or `.claude-plugin/`. A
  path already dirty in the baseline is not this change's and is neither claimed nor reverted.
- [x] 7.3 **Ran the probe; actual counts diverge from the plan's stated baseline, and the divergence
  pre-dates this slice.** The scan (loop over `['skills','commands','agents','workflows']`) found 10
  matches across 6 files: `skills/ptp-review-loop/SKILL.md` (3), `agents/ptp-review.md` (2),
  `commands/review-full.md` (2), `agents/ptp-apply.md` (1), `commands/review-fix.md` (1),
  `commands/review-plan-full.md` (1) — matching 6 of the plan's 10 named files and counts exactly. The
  other 4 named files no longer contain the literal string: `commands/review-loop.md` now reads
  "Run the loop with kind `code` and reviewer `superpowers`" (parameterized, no literal
  `superpowers:receiving-code-review` substring), and `commands/codex-review-loop.md`,
  `commands/codex-review-plan-loop.md`, `commands/codex-review-prd-loop.md` now read
  "reviewer `codex`" (they never call the Superpowers skills at all; the loop's Superpowers calls live
  only in `skills/ptp-review-loop/SKILL.md`, already counted). This wording predates this slice: task
  0.3's baseline digest for every one of these 4 files matches their current digest (task 7.2's
  zero-diff-outside-`skills/tests` finding covers all tracked files, these included), so an earlier,
  already-applied sibling slice reworded them before `0057_10` started, not this change. This slice's
  own obligation — remove no active invocation — holds trivially: it touched zero files under
  `commands/`, `agents/`, or `workflows/` (task 7.2), so whatever was present at baseline is still
  present unchanged. The plan's "14 sites / 10 files" figure is stale against the current tree; it is
  recorded here rather than silently forced to match, per the instruction not to force artifacts into
  passing. Confirm all **14** pre-existing invocation sites are still present, counting them with a
  dependency-free Node walk rather than `grep`:
  `node -e "const fs=require('fs'),path=require('path');const rx=/superpowers:(requesting-code-review|receiving-code-review|verification-before-completion)/g;const out={};(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name).split(path.sep).join('/');if(e.isDirectory())w(p);else if(p.endsWith('.md')){const m=fs.readFileSync(p,'utf8').match(rx);if(m)out[p]=m.length}}})('.');console.log(JSON.stringify(out,null,2));console.log('total',Object.values(out).reduce((a,b)=>a+b,0))"`
  — replacing the walker's single `'.'` root with a loop over exactly `['skills','commands','agents','workflows']`,
  so this change's own planning artifacts, which quote the same tokens, are not counted — and confirm the
  counts are exactly these 10 files:
  `skills/ptp-review-loop/SKILL.md` (3), `agents/ptp-review.md` (2), `commands/review-full.md` (2),
  `agents/ptp-apply.md` (1), `commands/review-fix.md` (1), `commands/review-plan-full.md` (1),
  `commands/codex-review-loop.md` (1), `commands/codex-review-plan-loop.md` (1),
  `commands/codex-review-prd-loop.md` (1), `commands/review-loop.md` (1). Compare the counts, not only
  the file list.
- [x] 7.4c Re-ran: union of the marker rule and the basename-plus-`SKILL.md` rule over `scripts/*.js`
  yields exactly one candidate, `scripts/ptp-skill-behavior-tests.js`, and it carries
  `@ptp-generic-skill-harness`. Re-run task 0.1's full candidate scan over `scripts/*.js` — the marker rule and the
  basename-plus-`SKILL.md` rule together — and confirm **exactly one** candidate exists and that it carries
  `@ptp-generic-skill-harness`. That uniqueness is what the whole cross-slice settlement rests on, so it is
  re-checked after implementation and not only before it.
- [x] 7.4b Counts, all three files: second-person walkthrough steps `0`, illustrative story passages `0`,
  authoring/dispatching-skills instructions `0`, model/effort/subagent-dispatch instructions `0` (verified
  both via the checker's `bannedContentPatterns` pass and by direct manual reading of all three bodies).
  Inspect each of the three `SKILL.md` files against the `0057_07` content bans no pattern can
  decide — "no tutorial", "no narrative example", and "no meta-skill machinery" — and record per skill, in
  this task, the evidence: the count of second-person walkthrough steps (expected `0`), the count of
  illustrative story passages (expected `0`, a one-line format illustration not counting as narrative), and
  the count of instructions about authoring or dispatching skills (expected `0`), and the count of
  instructions that choose a model, an effort level, or a subagent dispatch (expected `0`, the spec putting
  all three outside these skills entirely). Recording the counts is
  what makes this task's outcome checkable by a later reader rather than an assertion.
- [x] 7.4a Invoked `node "E:\git\AlmogMaayan\ptp\scripts\ptp-skill-behavior-tests.js"` from
  `C:\Users\maaya\AppData\Local\Temp` (cwd outside the repo): same exit `0`, same PASS lines, same
  `OK: 2 behavior-test skill(s) clean; pressure fixtures clean` summary as the in-repo run.
  Prove the harness is working-directory independent, as `design.md` claims: from a directory
  outside the repository (for example the OS temp directory), invoke the harness by **absolute** path and
  confirm the same clean exit `0` and the same summary line as the in-repo run.
- [x] 7.4 Run `npx -y openspec validate 0057_10_ptp-code-review-and-verification-skills --strict` and confirm
  it passes.
- [x] 7.6 Re-ran the extended harness: `PASS ptp-systematic-debugging 24 assertions, 2 pressure tests` /
  `PASS ptp-test-driven-development 20 assertions, 2 pressure tests` — same fixture counts as task 1.0's
  copy, exit `0`. Diff summary against the task-1.0 copy: only additions — the header comment block
  gained the marker and an expanded two-shape description (doc text only), a `REPO_ROOT` and
  `MAX_SKILL_WORDS` constant were added, the entire `tests/pressure/*.json` pass (~640 new lines of
  functions) was appended before `main()`, and inside `main()` the single line
  `if (results.length > 0) {` was widened to accumulate `pressureProblems` alongside `results` in the
  same condition and print an added summary line on success. No pre-existing handler, assertion kind
  (`requires`/`forbids`/`ordered`), discovery glob (`<skills-root>/<skill>/behavior-tests.md`), or
  failure/pass message text was deleted or renamed. Negative probe: copied `scripts/`, `skills/`,
  `tests/` into a throwaway tree under the OS temp dir, broke the `iron-law` assertion's pattern in the
  **copied** `skills/ptp-systematic-debugging/behavior-tests.md` (prefixed its pattern with an
  unmatchable token), ran the **copied** harness from that tree — `FAIL ptp-systematic-debugging
  iron-law: ...`, exit `1` — confirming the `behavior-tests.md` shape still fails on a broken assertion
  after this slice's extension. Deleted the throwaway tree; confirmed the real
  `skills/ptp-systematic-debugging/behavior-tests.md` carries no probe text and the real harness still
  exits `0`. If task 1.0 recorded an existing harness, re-run it and confirm every fixture shape it handled
  before still runs: the fixture counts it reported then are still reported now, and no pre-existing pass
  was removed or renamed. Diff the extended harness against the task 1.0 temp copy and confirm the diff is
  **purely additive** over the pre-existing handlers — no pre-existing handler, assertion kind, discovery
  glob, or failure message deleted or renamed — quoting the diff summary here. Then, for **each** fixture
  shape the task 1.0 copy handled, run one negative probe proving that shape still fails when broken,
  **without touching any sibling-owned file and without relying on any CLI
  argument the harness may not define**, copy the whole subtree the harness needs — the harness itself,
  `skills/`, and `tests/` — into a throwaway tree under the OS temp directory, break one assertion in the
  **copied** sibling fixture, run the **copied** harness from that tree, and confirm it still fails on the
  sibling shape after this slice's extension. Delete the temp tree afterwards; nothing under `skills/` is modified or
  reverted. If task 1.0 recorded `N/A — created new`, record `N/A` here for the same reason.
- [x] 7.5 Both clean: harness exit `0`
  (`PASS tests/pressure/code-review-skills.json 3 skills, 26 rules, 26 cases, 26 anchors`, plus both
  behavior-tests.md fixtures) and `npx -y openspec validate ... --strict` reports "Change
  '0057_10_ptp-code-review-and-verification-skills' is valid". Final verification task: re-run `node scripts/ptp-skill-behavior-tests.js` and
  `npx -y openspec validate 0057_10_ptp-code-review-and-verification-skills --strict`, and confirm both the
  gate and the validation are clean — the automatable half of `proposal.md > Success criteria`.
