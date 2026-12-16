# Tasks — 0057_06 prompt and Codex payload compaction

Work top to bottom: the checker lands first so every later group has a mechanical gate, and the
measurement record lands last so it measures the finished tree. Groups 2–6 are file-group tasks, not
one checkbox per file; the checker is what proves each group is complete.

## 1. Budget checker

- [x] 1.1 Create `scripts/check-prompt-budgets.js` (Node, no dependencies, run as `node
  scripts/check-prompt-budgets.js` from the repo root). It parses the frontmatter of every
  `commands/*.md`, `skills/*/SKILL.md` and `agents/*.md`, joins multi-line/block-scalar `description`
  values, counts whitespace-separated tokens, counts body words after the closing `---`, and evaluates:
  per-description 10–25 words split into the never-exemptible `description-present` rule (a
  description exists and is at least 10 words) and the exemptible `description-max` rule (the 25-word
  ceiling), plus the `description-form` rule exactly as the spec defines it — at most one sentence-terminating
  `.`, `?` or `!` and only as the final character; no list marker (a line beginning `-`, `*`, or
  `<digit>.`); no fenced or indented code block; no `SHALL` or `MUST`; and no token matching
  `[A-Z]{3,}` outside the fixed allowlist `PTP, PRD, TLDR, CLI, API, JSON, MCP, TDD, README`; skill description total ≤800; command description total ≤900; ordinary
  command body ≤300 together with the front-door shape (exactly one owning-skill invocation reference,
  the four report fields change id / state / failures / next command all
  present, and the closed three-section schema `## Arguments`, `## Owner`, `## Report` in that order
  with no other top-level heading); the owner-side validation of every explicit command → owner mapping — the
  checker reverse-scans every `SKILL.md` for the canonical `Owns command: /ptp:<name>` declaration and
  rejects a command that is declared yet self-mapped, a command mapped to a skill that does not declare
  it, and any command declared by two skills; the closed agent-prompt section
  sets (`agents/ptp-apply.md`:
  `## Inputs`, `## Task`, `## Return`; `agents/ptp-review.md`: `## Inputs`, `## Scope`, `## Task`,
  `## Return`);
  `skills/ptp/SKILL.md` body ≤600; any `SKILL.md` body ≤10,000; each `agents/*.md`
  ≤1,500; and the policy-index single-owner check over the `ptp` router's policy table. Because the
  checker lands before the router is rewritten (task 4), an absent or unparseable router command table
  falls back to the `skills/ptp-<name>/` directory test alone and an absent or unparseable policy index
  is reported as one named violation — neither aborts the run. The policy-index check
  additionally asserts that no other file under `commands/`, `skills/` or `agents/` carries an indexed
  policy's section heading (a duplicate heading is a duplicate owner). It carries an inline exemption
  allowlist whose every entry is `{ file, rule, reason }` and suppresses only the named rule for that
  file — and an `ordinary-command-body` entry is accepted only when that command's resolved owner is
  itself, so the 300-word budget can never be waived for a command that has an owning skill, prints one line per violation naming file, budget
  and measured value, and exits 0 when clean, 1 otherwise. It also provides the two listing modes the spec requires:
  `--list-exempt`, printing one line per allowlist entry as `<file>\t<rule>\t<reason>` and exiting 0
  (the mode task 2.4 runs), and `--list-ordinary`,
  printing one `<command path>\t<resolved owner path>` line per `commands/*.md` it classified as
  **ordinary** — the output tasks 3.1 and 3.2 verify against, which the violation lines alone cannot
  supply, because a compliant ordinary command produces no violation line at all. Verify — using only
  what this task itself creates, since task 1.2's fixtures do not exist yet and the group runs top to
  bottom: `node scripts/check-prompt-budgets.js` exits **non-zero** on the untouched tree and prints at
  least one violation line carrying a file, a budget and a measured value, and `node
  scripts/check-prompt-budgets.js --list-ordinary` exits 0 and prints one line per ordinary command, and
  `node scripts/check-prompt-budgets.js --list-exempt` exits 0 and prints one line per allowlist entry
  with a non-empty rule and reason.
  The `--self-test` verification belongs to task 1.2, which adds the fixtures it runs.
- [x] 1.2 Add a `--self-test` mode to the same script that runs in-memory fixtures covering: a file with
  no frontmatter, a `description` written as a quoted block scalar, a multi-line `description`, a
  missing `description` key, a zero-word `description`, a 30-word description, a 400-word ordinary
  command body, an 11,000-word `SKILL.md`, a 2,000-word agent file, a skill directory with no
  `references/` folder, a `ptp` router with no command table, a `ptp` router with no policy index, a
  skill-description inventory over 800 words, a command-description inventory over 900 words, a
  700-word `skills/ptp/SKILL.md`, an indexed policy whose section heading appears in two files, and an
  allowlist entry missing its `rule` or its `reason`, a description containing a bulleted list, a
  description containing an out-of-allowlist `[A-Z]{3,}` token, an ordinary command carrying a fourth
  top-level section, an agent file carrying an out-of-schema section, a description with a mid-value `.`, and
  a description containing an allowlisted token such as `CLI` (which must stay clean) — one clean and one violating fixture per
  rule, including `description-present`, `description-max` and `description-form` separately. Each fixture asserts the expected verdict (violation vs. clean) and that the run
  does not throw. Verify: `node scripts/check-prompt-budgets.js --self-test` exits 0 and prints the
  fixture pass count.
- [x] 1.3 Run the checker against the untouched tree and capture the violation list to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/pre-check.txt` (working scratch, deleted
  in task 9.4). Verify: the file is non-empty and the checker exited non-zero.
- [x] 1.4 Confirm the new script inherits LF normalization. Verify: `git check-attr text eol --
  scripts/check-prompt-budgets.js` reports `text: auto` or `text: set` with `eol: lf`, and the file
  itself contains no CR byte, asserted with Node rather than with `grep`:
  `node -e "process.exit(require('fs').readFileSync('scripts/check-prompt-budgets.js').includes(13)?1:0)"`.
  Do **not** assert this with `grep -q $'\r'`: Git Bash's `grep` opens files in text mode on Windows and
  strips CR before matching, so that form exits non-zero even on a CRLF file and the check would silently
  always pass. Do **not** use
  `git ls-files --eol` here: the script is new and untracked, so the index has no entry to report.

## 2. Frontmatter descriptions

- [x] 2.0 Before rewriting any description, capture the pre-edit inventory to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-descriptions.tsv` as one
  `<path>\t<current description>` row per `commands/*.md`, `skills/*/SKILL.md` and `agents/*.md`, read
  from the **working tree** (not `HEAD`, which holds pre-epic text). Normalise each captured value to a
  single TSV field before writing it — join a multi-line or block-scalar `description` on single spaces
  exactly as task 1.1's reader does, and replace any tab inside the value with a space — so one
  description-bearing file is always exactly one row and the row-count assertion below cannot be
  defeated by a value the checker is required to accept. The joined single-line value is what task 9.3
  greps `README.md` with. Verify: the file has one row per description-bearing file, asserted by comparing its
  row count to the file count.
- [x] 2.1 Rewrite the `description` of all 43 `skills/*/SKILL.md` files as a 10–25-word routing
  sentence naming what the skill owns and when to route to it, deleting rules, steps, terminal states,
  and contract detail from the description (the body keeps them). Verify: the checker reports zero
  skill-description violations and a skill description total ≤800 words.
- [x] 2.2 Rewrite the `description` of all 56 `commands/*.md` files under the same rule, preserving each
  command's `argument-hint` untouched. Verify: the checker reports zero command-description violations
  and a command description total ≤900 words.
- [x] 2.3 Rewrite the `description` of `agents/ptp-apply.md` and `agents/ptp-review.md` under the same
  rule. Verify: the checker reports zero agent-description violations.
- [x] 2.4 For any surface whose disambiguating routing signal cannot fit in 25 words, add it to the
  checker's exemption allowlist as `{ file, rule: "description-max", reason }` instead of leaving it over
  budget. Verify: the
  checker reports **zero** violations of the three description rules (`description-present`,
  `description-max`, `description-form`) and zero description-inventory-total violations — the same
  report-line form tasks 2.1–2.3 use, **not** a whole-checker exit 0, which cannot hold until group 9
  because groups 3–6 have not run yet — and `node scripts/check-prompt-budgets.js --list-exempt`
  prints every exempt file with a non-empty reason.

## 3. Command front doors

- [x] 3.0 Before any group-3 deletion touches them, capture the six closed-book protected fragments —
  the `-s read-only` invocation, the stdin pipe, the resolved `review.minSeverity` literal, the
  banned-manual-task instruction, the no-commands instruction block, and the `VERDICT:` line template —
  from every `commands/codex-review*.md` and from `skills/ptp-review-loop/SKILL.md` into
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-invariants.txt`. Task 3.3 must
  preserve them, and task 7.5 compares against this capture, so the invariants are proven unchanged
  across the whole change rather than only across group 7. Verify: the capture is non-empty and contains
  all six fragments for each file, asserted by a one-liner that exits non-zero on any missing fragment.
- [x] 3.0b Reproduce the seven policy → owning-file mappings fixed in
  `design.md > The seven policy owners` — do not re-derive them — as one row per policy as `<policy name>\t<owner path>\t<owner section heading>` in
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-policy-owners.tsv`. Task 3.3
  derives its signatures from these owners and task 4.2 publishes this file verbatim as the router's
  policy index. **Establish the heading where it does not yet exist.** The index, the recorded heading,
  and the owner's actual heading must be spelled identically, and on the current tree only one of the
  seven already is — `skills/ptp-review-loop/SKILL.md`'s `## Terminal states`. For each of the other
  six, add or rename a `##`/`###` heading in the owner file so it carries the policy's canonical name:
  `commands/effort.md` (no heading names the model/effort rubric today — the only
  `## Model + effort rubric` heading in the tree is `commands/plan.md`'s duplicate, which task 3.3
  deletes, so the owner must gain the heading or the policy would be left heading-less),
  `skills/ptp-review-loop/SKILL.md` for review severity behavior,
  `skills/ptp-branch-guard/SKILL.md` for branch safety, `skills/ptp-run-at-model/SKILL.md` for model
  dispatch, `skills/ptp-codex-mode/SKILL.md` for Codex mode resolution, and
  `skills/ptp-change-selector/SKILL.md` for selector grammar. This is a **heading-only** edit: retitle
  or insert the heading over text that already states the policy, and reword **no** normative sentence —
  the same boundary the sectioning protocol holds. Record the canonical name once, in this file's first
  column, and use that exact spelling in the heading and in task 4.2's published index. Verify: the file has exactly seven rows that are set-equal to the design
  table's policy/owner pairs, every owner path exists, every recorded heading is present in its
  owner file **as an actual `##`/`###` heading**, the recorded heading text equals the recorded policy
  name, and no owner file's non-heading text changed (a `diff` against a pre-edit capture of the seven
  owner files touches heading lines only)
  — asserted by a one-liner that exits non-zero otherwise.
- [x] 3.1 Build the ordinary/owner split and, in doing so, **produce** the authoritative command →
  owning-file map that task 4.1 later publishes verbatim in the router (it does not yet exist, so this
  task cannot read it): for each `commands/*.md`, resolve the owner by the `skills/ptp-<name>/`
  directory test first and by an explicit hand-resolved entry otherwise — a hand-resolved entry being valid only when the owning `SKILL.md`
  carries the canonical `Owns command: /ptp:<name>` declaration, which the checker verifies by
  reverse-scanning every skill — and write the map to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-command-owners.tsv` as one
  sorted `<command path>\t<owning file path>` row per command file — an owner command maps to its own
  path, which is exactly how the checker recognises it as non-ordinary, and the exemption allowlist
  carries the reason. Record every
  owner command (no owning skill) in the checker's exemption allowlist as
  `{ file, rule: "ordinary-command-body", reason }`. Verify: the map's command
  paths are set-equal to `commands/*.md` with exactly one row per command and every owner path
  existing on disk (asserted by a one-liner that exits non-zero on a missing, extra, duplicate or
  dangling row); `node scripts/check-prompt-budgets.js --list-ordinary` names exactly the map rows whose
  owner is the **conventional** `skills/ptp-<name>/` directory — and only those, because the router
  table task 4.1 publishes does not exist yet, so the checker is still on its directory-test fallback and
  cannot see a hand-resolved owner; the full-map equality is asserted in task 4.1, once the router
  publishes the table the checker reads. Every hand-resolved row is instead checked here against its
  owner's `Owns command: /ptp:<name>` declaration, and
  every non-ordinary command appears in the allowlist.
- [x] 3.2 Rewrite every ordinary command body to ≤300 words containing only argument parsing, the single
  owning-skill invocation, and a terminal report of change id, state, failures, and next command.
  Delete enumerations of deterministically-derivable created files. Verify: the checker reports zero
  ordinary-command violations — body ≤300 words, exactly one owning-skill invocation reference, all four
  report fields present, and the closed `## Arguments` / `## Owner` / `## Report` schema with no other
  top-level heading — for every file `--list-ordinary` names.
- [x] 3.3 Build a closed restatement inventory before deleting anything: for each of the seven indexed
  policies, first derive a deterministic signature set for that policy from the
  **owner recorded in task 3.0b** — the owner's exact section heading text — matched only where it occurs as
  an actual `##`/`###` heading, never as a table cell — plus at least one normative phrase
  copied verbatim from that section and selected by a fixed rule rather than by taste: the phrase is a
  contiguous run of **at least eight words** taken from a sentence inside the owner's section that
  contains `SHALL`, `MUST`, `NEVER` or `always`, and it must occur **exactly once** in the owner file.
  The rule is closed by a tie-breaker rather than left as an eligibility predicate: take the **first**
  qualifying sentence in document order within the owner's section, and within it the **first**
  eight-word window that occurs exactly once in the owner file. Two agents deriving the set from the
  same owner section therefore select the **same** phrase, and a deliberately unmatchable phrase is out
  of bounds. The rule is total, by a fallback ladder taken in order when a rung yields nothing: (i) the
  first qualifying sentence's first once-only eight-word window; (ii) failing that, the first once-only
  eight-word window of **any** sentence in the section, in document order; (iii) failing that, the first
  once-only window of **more** than eight words, in document order, lengthening one word at a time;
  (iv) failing all of those — the section carries no once-only window at all — the policy's signature set
  is the heading alone, and the row records `signature: heading-only` with the rung that was reached, so
  a weaker signature is disclosed rather than silently substituted. Record the reached rung for **every**
  policy, not only for a fallback. Exclude `skills/ptp/SKILL.md`'s policy-index rows from the
  scan, since naming each policy is exactly what that index is for, and record the derived set alongside the inventory, so the set is reproducible
  from the owner file rather than chosen freely; then scan `commands/`,
  `skills/` and `agents/` with those signatures and record every non-owner hit as `<path>\t<policy>\t<first line of the block>` in
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-restatements.tsv`. Then delete
  every inventoried block, replacing each with a one-line reference to the owning file. The inventory is closed in the sense that its
  signature set is fixed here rather than extended ad hoc; it is **not** a licence to leave a hit
  unresolved — task 9.4 re-runs the same signatures at the end and every non-owner hit must be gone. Verify: a
  one-liner exits 0 only when every recorded signature phrase is byte-identical to the one the
  selection rule above derives at the recorded rung, and every recorded rung is the **first** rung of
  the ladder that yields a phrase for that owner (so a weaker rung cannot be recorded to dodge a hit), re-running the recorded signature set over `commands/`, `skills/` and
  `agents/` yields **zero** non-owner hits, every inventoried first-line no longer appears at its
  recorded path, each of those paths now contains a reference to the recorded policy's owner, and
  `grep -rn "Model + effort rubric\|if this mirror ever disagrees\|mirror covers" commands/` matches
  nothing outside `commands/effort.md`.

## 4. The ptp router

- [x] 4.1 Rewrite `skills/ptp/SKILL.md` as a ≤600-word router: the command → owning file table
  produced in task 3.1, published verbatim from `scratch-command-owners.tsv` (task 4.1's verification
  byte-compares the published table against that file) and a
  policy → owning file index, with every restatement of command behavior, review variants, and terminal
  states removed. Verify: the checker reports the `skills/ptp/SKILL.md` body ≤600 words and the published command
  table is byte-identical to
  `scratch-command-owners.tsv` when both are normalised to the same sorted `<command>\t<owner>` form;
  and — the deferred half of task 3.1's check, now that the checker reads the published table rather
  than its directory-test fallback — `node scripts/check-prompt-budgets.js --list-ordinary` names
  exactly the set of map rows whose owner path differs from the command's own path, hand-resolved
  rows included.
- [x] 4.2 Populate the policy index by publishing task 3.0b's `scratch-policy-owners.tsv` verbatim —
  **exactly** the seven policies the spec closes over (the model/effort rubric, review severity
  behavior, branch safety, model dispatch, terminal states, Codex mode resolution, and selector
  grammar), each naming exactly one owning file that carries it as a section. The checker treats this list as closed: a missing entry is a violation, not an omission. Verify: the checker asserts the index's policy set is
  **set-equal** to the seven named policies — no fewer, no extra, no duplicates — and resolves each of
  those seven entries to exactly one existing file each containing a matching section heading,
  and reports no other file under `commands/`, `skills/` or `agents/` carrying the same heading.

## 5. Sectioning the oversized skills

- [x] 5.0 Apply every group-7 edit to `skills/ptp-review-loop/SKILL.md` — task 7.3's later-iteration
  rule and task 7.4's first-iteration per-kind sets. Take, in this task and in this order: (a) the
  protected-fragment capture of `skills/ptp-review-loop/SKILL.md` that task 7.5 compares against —
  **before** applying those edits, so an edit here cannot become its own baseline; (b) the group-7 edits
  themselves; and (c) the pre-split citation inventory that task 5.4 verifies against, written to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-citations.tsv`, one tab-separated row per hit carrying: the citing file's path, a stable locator for the citing line — the `##` heading
  enclosing it, that line's occurrence ordinal within the section, and its normalised text with the
  `path:line` citation token itself elided, so the locator survives the re-pointing edit — the target path, the target line number, and the normalised text
  of that target line. The citing line is recorded by its text and enclosing section rather than by a
  line number, because task 5.1 may itself move that line; the captured target text is what task 5.4
  compares the re-pointed target against. Before leaving this task, diff the post-edit file against its step-(a) capture and
  assert the diff touches only the payload-gathering block and the four review-kind rows — this is the
  unrelated-edit check for this file, run here because task 5.1 then legitimately moves whole sections
  out of it. Task 5.1 then captures and splits the file. Group 5 asserts byte-identity against its capture, so any group-7 edit to a
  file group 5 splits must land first; `skills/ptp-review-loop/SKILL.md` is the only such file. Verify: before task 5.1 runs,
  the same row-aware assertion task 7.3 states — all four elements of the
  later-iteration rule present in each of the four kind rows — already passes; task 7.3 is then a no-op re-check rather than an edit.
- [x] 5.1 For each of `skills/ptp-telemetry`, `skills/ptp-backlog`, `skills/ptp-backlog-write`,
  `skills/ptp-github-projects-gh`, `skills/ptp-review-loop`, `skills/ptp-backlog-run`: capture the
  pre-edit file **from the working tree** (`cp <path>
  openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-<name>-SKILL.md`) immediately
  before editing it — not `git show HEAD:`, because slices 0057_01-05 apply before this one without
  committing, so `HEAD` holds pre-epic text, first record the split manifest that `design.md > Sectioning protocol` step 2b
  defines — one row per section as `<pre-split heading> -> <destination reference path> -> <trigger>`,
  with distinct triggers — to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-split-manifest.tsv`, then move
  those operation-scoped `##` sections
  byte-for-byte into `skills/<name>/references/<kebab-section>.md` — except two pinned classes that stay in
  `SKILL.md`: `skills/ptp-review-loop/SKILL.md`'s Codex review-pass section, because tasks 7.3–7.5
  assert against its four kind rows in place, and any section that carries one of the seven indexed
  policies, because task 4.2's index names the owner **file** and moving that heading into a reference
  file would invalidate the index and task 3.3's recorded owner paths — (each opening with a one-line
  `> Loaded from skills/<name>/SKILL.md when: <trigger>.`), and in `SKILL.md` delete each moved section
  outright, collecting **all** reference entries — one line per reference file, naming its path and its
  trigger — in a single `## Section index` section placed directly after the contract summary, never at
  a removed section's former position (which would land inside the preceding retained section and break
  the byte-identity check in task 5.3). Verify: the checker reports no
  `SKILL.md` body over 10,000 words, and — re-run after the split — the policy-index single-owner check
  still resolves all seven policies to their indexed owner files; and a one-liner asserts the post-split
  tree reproduces `scratch-split-manifest.tsv` exactly: every manifest heading lives in its named
  reference file, every reference file appears in the manifest, and the `## Section index` entry for
  each carries that row's trigger verbatim.
- [x] 5.2 Assert no content was lost: for each split skill, every `##` heading of the pre-edit capture
  appears in exactly one of `SKILL.md` or its `references/*.md`, and the reconstruction of the post-split
  files (retained sections plus moved sections, in pre-edit order, with the section index and the
  `> Loaded from …` loader lines stripped) is byte-identical to the scratch capture. Verify: a
  script/one-liner performing that reconstruction and `diff` exits 0 for all six skills.
- [x] 5.3 Assert no normative rewording: for each split skill, every moved section's body is
  byte-identical to the corresponding pre-edit section apart from the leading `> Loaded from …` line,
  **and** every retained section's body in the post-split `SKILL.md` is byte-identical to its pre-edit
  counterpart. Verify: a `diff` of each extracted pre-edit section against its reference file (with the
  first line stripped) is empty, and a `diff` of each retained pre-edit section against the post-split
  `SKILL.md` section is empty, for all six skills.
- [x] 5.4 Re-point citations: `grep -rn "skills/ptp-telemetry/SKILL.md:\|skills/ptp-backlog/SKILL.md:\|skills/ptp-backlog-write/SKILL.md:\|skills/ptp-github-projects-gh/SKILL.md:\|skills/ptp-review-loop/SKILL.md:\|skills/ptp-backlog-run/SKILL.md:" commands/ skills/ agents/ scripts/ workflows/ README.md`
  — every file type in those surfaces, not only `*.md`, since `scripts/` and `workflows/` are JavaScript —
  — the active surfaces only, never `openspec/changes/archive/` or `openspec/analysis/`, which the
  proposal's non-goals exclude — reading the pre-split hits from
  `scratch-citations.tsv`, which task 5.0 captured before any section moved, then update every captured citation whose target path **or**
  target line number changed — a citation into moved text is re-pointed at the reference file, and a
  citation into retained text whose line number shifted because earlier sections were removed gets a
  line-only update.
  Verify: for every row of `scratch-citations.tsv` — including
  those now re-pointed at `skills/<name>/references/*.md`, which the original grep would no longer match
  — a one-liner first relocates the citing line in the post-split tree by its recorded locator —
  enclosing heading, occurrence ordinal, and elided text, which the re-pointing edit does not disturb
  (the line may now live in a `references/*.md` file) — then reads the citation's
  **current** target `path:line` and asserts that the line lies inside that
  file and that its normalised text equals the row's captured target text, and exits 0 only when every
  captured citation resolves to its intended text.

## 6. Agent prompts

- [x] 6.1 Rewrite `agents/ptp-apply.md` to ≤1,500 words carrying only the resolved change id, effort
  level, artifact paths, telemetry run id handling, and its return contract. Verify: the checker reports
  the file within budget, a grep finds each of the change-id, effort, artifact-path, telemetry-run-id
  and return-contract field labels present, and the checker reports the closed section set
  `## Inputs`, `## Task`, `## Return` with no other top-level heading — which is what excludes
  orchestration narration by shape rather than by wording.
- [x] 6.2 Rewrite `agents/ptp-review.md` to ≤1,500 words carrying only the resolved settings, the diff
  scope, the artifact paths, and its return contract, replacing the restated review-loop and fix-target
  contracts with a reference to `ptp-review-loop` and the restated model-dispatch contract with a
  reference to `skills/ptp-run-at-model/SKILL.md` — the owner `design.md > The seven policy owners`
  assigns model dispatch, which `ptp-review-loop` itself defers to rather than owning. Verify: the checker reports the
  file within budget; the checker reports the closed section set `## Inputs`,
  `## Scope`, `## Task`, `## Return` with no other top-level heading, so a restated loop, fix-target or
  model-dispatch contract cannot enter as a section of its own; task 9.4's re-run of the task-3.3
  signature set over `agents/` reports zero non-owner hits for the model-dispatch and terminal-states
  policies, which is what bounds the file's **content** rather than only its shape; reference lines to
  **both** `ptp-review-loop` and `ptp-run-at-model` are
  present; and a grep finds the diff-scope, resolved-settings, artifact-path and return-contract field
  labels present.

## 7. Codex payload composition

- [x] 7.1 First capture `commands/codex-review*.md` to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/scratch-codex-review-<name>.md` — task
  7.5 byte-compares the protected fragments against this capture, so it must be taken before the edits
  below. Then replace the "read every artifact" step in `commands/codex-review-plan.md` (and the equivalent
  gathering step in `commands/codex-review.md`, `commands/codex-review-prd.md`,
  `commands/codex-review-uncommitted.md`) with the per-kind required-artifact set from
  `design.md > Codex payload composition`. Those four are the **payload-composing** files, and they are
  this task's whole edit set. The other three files the `commands/codex-review*.md` glob matches —
  `codex-review-loop.md`, `codex-review-plan-loop.md`, `codex-review-prd-loop.md` — compose no payload
  of their own: each names the protocol file it runs inline and defers to `ptp-review-loop`, so there is
  nothing here to replace, and group 3 has already rewritten them as front doors. They are therefore
  outside this task's edit set **and** outside verification clause (b) below, which would otherwise
  demand a required set from a file that has no review kind. Apply the `codex-review-uncommitted` carve-out recorded
  there: it keeps its staged + unstaged + untracked working-tree scope (never a merge-base diff),
  inlines contract artifacts only when a change selector was supplied, and stays runnable with no
  change folder — it adopts only the exclusions and the required-set discipline. Verify: a one-liner exits 0 only when
  (a) each of the four payload-composing files carries the **canonical exclusion sentence** verbatim —
  `` `TLDR.md` and `effort.md` are never inlined for any kind.`` — and that sentence's line is the
  **only** line in that file on which either filename occurs, so the count of lines matching
  `grep -n "TLDR.md\|effort.md"` is exactly 1 per file and that line is byte-identical to the canonical
  sentence. A same-line co-occurrence of an inclusion directive and an exclusion phrase, which a
  match-both-patterns test would have passed, therefore fails. Over the remaining three
  `commands/codex-review*-loop.md` files the same grep must match **zero** lines, since they compose no
  payload; (b) each of the **four payload-composing**
  files named above names every member of
  its kind's required set from `design.md > Codex payload composition` and names, as an inlined
  artifact, **nothing outside** that kind's allowlist (its required set plus cited source excerpts) —
  so an unrelated artifact belonging to no kind fails too; exclusion sentences and the
  disputed-decision carve-out sentence are ignored by this check; and (c) `commands/codex-review-uncommitted.md` names the staged/unstaged/untracked working-tree
  scope and the optional-contract rule, and names neither a merge-base diff nor a validate result.
- [x] 7.2 Add the disputed-decision carve-out: `brainstorm.md` is inlined for `kind=artifact` only for
  the iteration carrying an open finding that disputes a decision's source. Verify: the carve-out text in
  `commands/codex-review-plan.md` matches all three of `disputes the source`, a current-iteration limit
  (`only for th(at|e) iteration`), and a resolved-or-rejected exclusion (`resolved or rejected`), each
  in its own grep; and the `kind=artifact` required set above it does not list `brainstorm.md`.
- [x] 7.3 Confirm the later-iteration rule already applied in task 5.0 is intact in
  `skills/ptp-review-loop/SKILL.md`'s Codex review-pass rows (it is applied there, not here, because
  group 5 splits this file and asserts byte-identity against its capture):
  on any iteration after the first in a fresh Codex process, re-inline the current text of the kind's
  required set plus compact open/rejected finding state, and never an earlier artifact version, an
  unchanged unrelated file, or narrative iteration history. Verify: a row-aware one-liner exits 0 only when each of the
  four kind rows (`artifact`, `code`, `brainstorm`, `prd`) independently carries all four elements of
  the rule — the phrase "fresh Codex process", the current text of the kind's required set, the compact
  open/rejected finding state, and the prohibition on an earlier artifact version, an unchanged
  unrelated file, and narrative iteration history — not merely the first phrase.
- [x] 7.4 Set the **first-iteration** required set per kind in `skills/ptp-review-loop/SKILL.md`'s four
  Codex review-pass rows — the surface that assembles brainstorm and prd payloads, for which no
  `commands/codex-review-brainstorm.md` exists: each row names its kind's required artifacts from
  `design.md > Codex payload composition` and its exclusions, with `brainstorm` and `prd` carrying no
  validate result. Apply this in task 5.0, before group 5 captures the file (it edits the same file group 5 splits). Verify: a row-aware
  one-liner exits 0 only when each of the four rows names every member of its own required set, names no
  artifact exclusive to another kind, and the `brainstorm` and `prd` rows contain no `openspec validate`
  reference.
- [x] 7.5 Assert the closed-book invariants survived: `-s read-only`, the stdin pipe, the resolved
  `review.minSeverity` literal, the banned-manual-task instruction, the no-commands block, and the
  `VERDICT:` line shape are unchanged, and no path-based read or session resume was introduced. Verify: **not** against `HEAD` — slices
  0057_01–05 apply uncommitted, so `HEAD` holds pre-epic text. The fragment baseline is task 3.0's capture, taken before any task
  in this change edits those files; the `commands/codex-review*.md` capture from task 7.1 and the
  `skills/ptp-review-loop/SKILL.md` capture from task 5.0 step (a) are used only for the diff-scope
  checks below; then `diff` each post-edit file against its capture and assert **separately** that no
  removed (`^-`) line matches `read-only|VERDICT:|minSeverity` and that no added (`^+`) line matches
  `--full-auto|resume|workspace-write`; **and** a post-change grep
  byte-compares, against task 3.0's `scratch-invariants.txt`, each of the six protected fragments — the `-s read-only` invocation, the stdin pipe (a
  trailing `-` argument to `codex exec`, or the phrase "over stdin"), the resolved `review.minSeverity`
  literal, the banned-manual-task instruction, the no-commands instruction block, and the `VERDICT:`
  line template — so an altered-then-reintroduced fragment fails rather than passing on mere presence; and asserts that no added line introduces a path-read or
  session-resume directive
  (`grep -nE "read (the )?file|open .* by path|--resume|resume(d)? session"` over `^+` lines returns
  nothing). The one-liner exits 0 only when all six fragments are byte-identical, the added-line scan
  is empty, and, for each `commands/codex-review*.md`, the full `diff` against its
  task-7.1 capture touches **only** the payload-gathering block and the four review-kind rows — any hunk
  outside those regions is an unrelated behavioral edit this slice does not own and fails the check. For
  `skills/ptp-review-loop/SKILL.md` that same diff-scope check runs at the **end of task 5.0**, against
  its step-(a) capture and before any sectioning, because task 5.1 legitimately moves whole sections out
  of that file; here task 7.5 only compares the protected fragments, whose survival through the split
  tasks 5.2–5.3 already prove.

## 8. B1 measurement

- [x] 8.1 Locate the baseline recorded by `0057_01_telemetry-attribution-and-baseline` (its archived
  change folder and the artifact it names) and record the resolved baseline path and method in a scratch
  note. If that tooling is absent, fall back to the rendered-entry-point sweep over the same representative
  corpus that `design.md > Measurement record` defines — the words actually loaded per corpus action,
  never a flat `wc -w` sweep of every file in the globs — and record which method was used. If neither
  0057_01's tooling nor its corpus can be reproduced, record `proxy: unavailable` and skip to task 8.3's
  no-verdict branch. Verify: the resolved path exists (or the fallback is recorded), asserted by a one-liner that
  exits 0.
- [x] 8.2 Re-measure the same fixture corpus and telemetry window on the post-change tree using the
  method resolved in 8.1, and capture the measured tree identity (`git rev-parse HEAD` plus a
  content digest over every measured file — a sorted list of `<path> <sha256-of-contents>` covering
  tracked *and* untracked files, since this change creates untracked `references/*.md` that enter the
  measurement and that `git diff` would not show) — the tree is
  normally dirty, since ptp does not commit. If the fallback method is used, it measures the words
  rendered per corpus action, not a flat sweep of every file in the globs. Verify: the measurement
  command exits 0, emits per-surface counts, and emits the tree identity.
- [x] 8.3 Write `openspec/analysis/ptp-token-reduction-b1-result.md` with, per surface, the baseline
  count, the post-B1 count, the percentage reduction, and the ≥60% verdict, plus **one aggregate
  ≥60% verdict** computed from the summed baseline and summed post-B1 counts across every measured
  surface — the acceptance criterion is stated over the corpus, not per surface — plus the measured tree identity
  (HEAD sha and dirty-state digest) and the method used, as a parseable per-surface table with one row
  per surface carrying baseline, post-B1, percentage, and verdict; where attributed input-token
  telemetry is unavailable, report the word-count proxy and mark the telemetry criterion explicitly
  pending. Record a shortfall as a shortfall. If task 8.1 recorded `proxy: unavailable`, the record instead
  states that the proxy could not be reproduced and issues **no** ≥60% verdict, and this task's
  verification asserts the absence of a verdict rather than its presence. Verify, in exactly one of two branches. **Measured branch** (8.1 resolved a
  method): a one-liner exits 0 only when the file exists, each of `baseline`, `verdict`, `method` and
  `HEAD` matches at least once in its **own** grep (four separate greps, not one alternation), every
  surface named in 8.2's output has a table row, each row's stated percentage equals the percentage
  recomputed from that row's own baseline and post-B1 counts, each row's verdict agrees with that
  recomputed percentage — failing for anything under 60%, passing at or above it — so a shortfall
  cannot be labelled a pass, and the aggregate verdict agrees with the percentage recomputed from the
  column sums of the same table, so a mixed set of surfaces cannot leave the criterion unanswered or be
  answered from a favourable subset. **Unavailable branch** (8.1 recorded
  `proxy: unavailable`): a one-liner exits 0 only when the file exists, `method` and
  `proxy: unavailable` each match, and no `verdict` (per-surface or aggregate), no `PASS`/`FAIL`, and no
  `≥60%` status field
  appears anywhere in the record.

## 9. Verification

- [x] 9.1 Run `node scripts/check-prompt-budgets.js`. Verify: exit code 0.
- [x] 9.2 Run `node scripts/check-prompt-budgets.js --self-test`. Verify: exit code 0.
- [x] 9.3 Check README drift: grep `README.md` for each pre-edit description captured in task 2.0's
  `scratch-descriptions.tsv` whose value this change changed, and write every hit to
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/readme-drift.txt`, and name that file's path in the apply
  summary as the authoritative drift report, without editing `README.md` (owned by slice 0057_05). The
  file is **not** deleted in task 9.5: it is the record, and a summary quotation cannot be verified. Verify: the file
  exists (possibly empty) and a re-run of the same grep is byte-identical to it, asserted by a one-liner
  that exits 0 on equality — so no hit can be dropped from the report.
- [x] 9.4 Re-run task 3.3's recorded policy signature set over `commands/`, `skills/` and `agents/`.
  This task is **assertion-only** — it edits nothing, because tasks 7.5, 8.2 and 9.1 have
  already measured and checked the tree. Verify: zero non-owner hits remain (the same exclusions apply: heading
  matches only at real headings, and `skills/ptp/SKILL.md`'s policy-index rows are not hits). A hit returns execution to
  task 3.3 for the deletion, after which tasks 7.5, 8.2, 8.3 and 9.1 are re-run before this task is
  attempted again.
- [x] 9.5 Name the retained reports' paths in the apply summary, then — **before** returning that
  summary — delete every scratch artifact this change created: those from tasks 1.3, 2.0, 3.0, 3.0b, 3.1, 3.3, 5.0, 5.1 (including the split manifest), 7.1
  (the `commands/codex-review*.md` captures) and 8.1 — i.e. every `scratch-*` path plus `pre-check.txt`. `readme-drift.txt`
  is deliberately **kept**: task 9.3 makes it the authoritative drift report. Verify: a one-liner over
  `openspec/changes/0057_06_prompt-and-codex-payload-compaction/` exits non-zero if `pre-check.txt` or any `scratch-*`
  path still exists, exits non-zero if `readme-drift.txt` is *missing*, and exits 0 otherwise.
- [x] 9.6 Run `npx -y openspec validate 0057_06_prompt-and-codex-payload-compaction --strict`. Verify:
  exit code 0.
