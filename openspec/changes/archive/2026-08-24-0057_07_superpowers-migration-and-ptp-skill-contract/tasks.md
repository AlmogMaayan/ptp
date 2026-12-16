# Tasks — 0057_07_superpowers-migration-and-ptp-skill-contract

Every task is performed and verified by the implementing agent. Paths are repo-relative. `CID` =
`0057_07_superpowers-migration-and-ptp-skill-contract`.

## 1. Capture a baseline for the untouched surfaces

The epic applies its slices onto one uncommitted feature branch, so by the time this slice runs the
working tree already carries the edits of 0057_01–0057_06 (this slice declares 0057_02 and 0057_03 as
dependencies, and 0057_03/0057_05/0057_06 modify `commands/`, `agents/`, and `README.md`). A `git diff`
against `HEAD` therefore cannot tell this slice's edits from its siblings'. Every "unchanged" assertion
below is instead made against a **pre-slice baseline** captured here, immediately before task 2.1.

- [x] 1.1 Capture the pre-slice content baseline of the surfaces this change must not alter:
  `cp README.md .git/ptp-0057-07-base-README.md` and
  `{ for f in .claude-plugin/plugin.json .claude-plugin/marketplace.json $(git ls-files -co --exclude-standard -- commands agents workflows); do printf '%s %s\n' "$(git hash-object "$f")" "$f"; done; } | sort -k2 > .git/ptp-0057-07-base-files.txt`;
  verify: `test -s .git/ptp-0057-07-base-README.md && test -s .git/ptp-0057-07-base-files.txt` succeeds and
  `grep -c ' \.claude-plugin/' .git/ptp-0057-07-base-files.txt` returns `2`.
- [x] 1.2 Capture a **repository-wide** pre-slice inventory, so the change's declared two-file scope can be
  enforced rather than only three directories:
  `{ for f in $(git ls-files -co --exclude-standard -- . ':(exclude)openspec'); do printf '%s %s\n' "$(git hash-object "$f")" "$f"; done; } | sort -k2 > .git/ptp-0057-07-base-repo.txt`;
  verify: `test -s .git/ptp-0057-07-base-repo.txt` succeeds and
  `grep -c ' README.md$' .git/ptp-0057-07-base-repo.txt` returns `1`.
- [x] 1.3 Capture the pre-slice `superpowers:` census over the executable surfaces:
  `grep -rIn 'superpowers:' commands agents workflows skills scripts 2>/dev/null | sort > .git/ptp-0057-07-base-sp.txt`;
  verify: `test -s .git/ptp-0057-07-base-sp.txt` succeeds (PTP still invokes Superpowers at this point in
  the epic, so the census is non-empty).

## 2. Create the shared contract skill

- [x] 2.1 Create `skills/ptp-skill-contract/SKILL.md` with frontmatter `name: ptp-skill-contract` and a
  trigger-only `description` (a routing sentence naming when to consult the contract, no summary of its
  content); verify: `grep -qx 'name: ptp-skill-contract' skills/ptp-skill-contract/SKILL.md` succeeds,
  `grep -c '^description: ' skills/ptp-skill-contract/SKILL.md` returns `1`, and the description line is
  a single routing sentence —
  `grep '^description: ' skills/ptp-skill-contract/SKILL.md | grep -c '\. [A-Z]'` returns `0`
  (no second sentence) and
  `grep '^description: ' skills/ptp-skill-contract/SKILL.md | grep -ciE 'six-field|500|verbatim inline|SessionStart'`
  returns `0` (no summary of the contract's content).
- [x] 2.2 Add a `## Scope` section naming all seven replacement skills verbatim
  (`ptp-brainstorming`, `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`,
  `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`);
  verify: `for s in ptp-brainstorming ptp-writing-plans ptp-test-driven-development
  ptp-systematic-debugging ptp-requesting-code-review ptp-receiving-code-review
  ptp-verification-before-completion; do grep -q "$s" skills/ptp-skill-contract/SKILL.md || echo
  "MISSING $s"; done` prints nothing.
- [x] 2.3 Add an `## Artifact shapes` section that cites the capability by its literal id
  `compact-artifact-contract` as the authority and reproduces no artifact shape, section list, or word
  target; verify: `grep -q 'compact-artifact-contract' skills/ptp-skill-contract/SKILL.md` succeeds and
  `grep -nE '^## (Why|Changes|Capabilities|Impact|Decisions|Invariants)' skills/ptp-skill-contract/SKILL.md`
  returns no match (no copied artifact template).
- [x] 2.4 Add a `## Structured findings` section carrying the closed six-field table from `design.md` §3
  with the field names spelled literally `key`, `severity`, `location`, `defect`, `evidence`, `remedy`
  (the first field is named `key`, never `stable key`), the closed-set rule, the citation of
  `skills/ptp-review-loop/SKILL.md` for key computation, the citation of the `review-severity` capability
  for the severity domain, and the statement that the format alters no loop, marker, or fingerprint
  behavior; verify: the table names exactly the six fields, anchored on the backticked field name so a
  near-miss like `xkey` cannot satisfy it —
  `grep -oE '^\| *`[a-z]+`' skills/ptp-skill-contract/SKILL.md | grep -oE '`[a-z]+`' | tr -d '`' | sort -u | tr '\n' ' '`
  prints exactly `defect evidence key location remedy severity `, and
  `grep -q 'ptp-review-loop' skills/ptp-skill-contract/SKILL.md && grep -q 'review-severity' skills/ptp-skill-contract/SKILL.md`
  succeeds.
- [x] 2.5 Add an `## Agent neutrality` section carrying `design.md` §4: the Claude Skill-tool rule and its
  Claude-side closure (a replacement skill also directs the Claude role to load `ptp-skill-contract`
  through the Skill tool, so neither role is left with a dangling reference), the
  two admissible Codex delivery modes (verbatim inline carriage; a path read from the plugin's resolved
  skill path only when verified readable), the ban on any paraphrase/summary/weaker inline fallback, and
  the transitive-closure rule (either mode delivers the replacement skill **and** every PTP-owned file it
  references for a rule it does not restate, `skills/ptp-skill-contract/SKILL.md` included), and the
  non-silent `refused` / `needs-human-action` outcome when neither mode can deliver the text; verify:
  every clause has its own assertion —
  `for p in 'Skill tool' 'verbatim' 'verified readable' 'transitive' 'paraphrase' 'refused' 'needs-human-action' 'read-only'; do grep -qi -- "$p" skills/ptp-skill-contract/SKILL.md || echo "MISSING $p"; done`
  prints nothing.
- [x] 2.6 Add a `## Skill budget` section carrying the under-500-word normal budget, the trigger-only
  description rule, the four bans (no tutorials, no narrative examples, no mandatory worktree or commit
  behavior, no meta-skill machinery), the explicit-reason escape, and this file's own exemption paired
  with its no-duplication obligation and that obligation's single stated exception (the hosted
  `superpowers-migration` policy text); verify: every clause has its own assertion —
  `for p in '500' 'trigger-only' 'tutorial' 'narrative example' 'worktree' 'meta-skill' 'exempt' 'stated reason' 'superpowers-migration'; do grep -qi -- "$p" skills/ptp-skill-contract/SKILL.md || echo "MISSING $p"; done`
  prints nothing.
- [x] 2.7 Add a `## Supported environment and coexistence` section carrying `design.md` §6: Superpowers
  absent or disabled — scoped to PTP's **replacement skills**, not to the plugin as it ships today —
  with its stated reason; the `SessionStart` hook injecting
  `superpowers:using-superpowers` and PTP's inability to neutralize another plugin's hook; the explicit
  ban on claiming that removing PTP's invocations guarantees no agent invokes a Superpowers skill; and
  coexistence as an out-of-scope compatibility mode whose discharge condition is platform-specific
  precedence tests; verify: every clause has its own assertion —
  `for p in 'absent or disabled' 'SessionStart' 'superpowers:using-superpowers' 'neutralize' 'guarantee' 'out[- ]of[- ]scope' 'precedence' 'platform'; do grep -qiE -- "$p" skills/ptp-skill-contract/SKILL.md || echo "MISSING $p"; done`
  prints nothing.
- [x] 2.8 Add a `## What this file does not own` section reproducing the ownership table from `design.md`
  §2 as citations; verify: `grep -q '^## What this file does not own' skills/ptp-skill-contract/SKILL.md`
  succeeds and every cited owner is named in it —
  `sed -n '/^## What this file does not own/,/^## /p' skills/ptp-skill-contract/SKILL.md > .git/ptp-0057-07-own.txt; for p in compact-artifact-contract review-severity ptp-review-loop superpowers-migration; do grep -q -- "$p" .git/ptp-0057-07-own.txt || echo "MISSING $p"; done`
  prints nothing.
- [x] 2.9 Assert the file adds no `superpowers:*` **invocation**: the only named Superpowers skill in the
  file is `superpowers:using-superpowers`, inside the coexistence prose. The glob form `superpowers:*` is
  expected there too — task 2.7's mandated ban is phrased over it — and names no skill, so the assertion
  must match only a *named* skill; verify:
  `grep -oE 'superpowers:[A-Za-z0-9_-]+' skills/ptp-skill-contract/SKILL.md | sort -u` prints exactly
  `superpowers:using-superpowers` (the bare glob `superpowers:*` yields no match under this pattern).

## 3. Add the README caveat

- [x] 3.1 Add a short caveat to `README.md`, placed with the prerequisites material, stating that an
  installed Superpowers plugin registers its own `SessionStart` hook which can inject
  `superpowers:using-superpowers` and direct an agent toward applicable Superpowers skills, and that PTP
  cannot neutralize another plugin's hook; verify: every mandated fact has its own assertion —
  `for p in 'SessionStart' 'superpowers:using-superpowers' 'neutralize' 'independently'; do grep -qi -- "$p" README.md || echo "MISSING $p"; done`
  prints nothing (the first three are the caveat's facts; the fourth is the "independently of PTP's own
  invocations" framing the `plugin-docs` requirement asks for — the caveat must not claim PTP's current
  invocations are irrelevant, since PTP still invokes Superpowers today).
- [x] 3.2 Assert the caveat announces no dependency removal and describes no migration; verify each banned
  meaning has its own assertion, not one narrow phrase —
  `for p in 'superpowers is (now )?(optional|deprecated)' 'superpowers is (now )?(no longer|not) (required|used)' 'no longer (uses|requires|invokes) superpowers' 'supersede[sd]? superpowers' 'migrat(e|ing|ion) (away )?from superpowers' 'ptp-owned replacement'; do grep -niE -- "$p" README.md && echo "BANNED $p"; done`
  prints nothing.
- [x] 3.3 Assert the existing Superpowers prerequisite row is unchanged, comparing against the task-1.1
  baseline rather than `HEAD` (sibling slices also edit `README.md` on this branch); verify:
  `diff -u .git/ptp-0057-07-base-README.md README.md | grep '^-' | grep -c 'superpowers-marketplace'`
  returns `0`.
- [x] 3.4 Assert no version-history row was added; verify:
  `diff -u .git/ptp-0057-07-base-README.md README.md | grep -c '^+| \*\*0\.'` returns `0`.

## 4. Verify the change's non-goals mechanically

All five assertions compare against the task-1 baseline, never against `HEAD`: the working tree already
holds 0057_01–0057_06's uncommitted edits, so a `HEAD`-relative diff would attribute a sibling slice's
change to this one.

- [x] 4.1 Assert no plugin manifest changed since the baseline; verify:
  `for f in .claude-plugin/plugin.json .claude-plugin/marketplace.json; do grep -qx "$(git hash-object "$f") $f" .git/ptp-0057-07-base-files.txt || echo "CHANGED $f"; done`
  prints nothing.
- [x] 4.2 Assert no command, agent, or workflow changed, and none was added or deleted, since the
  baseline; verify:
  `{ for f in $(git ls-files -co --exclude-standard -- commands agents workflows); do printf '%s %s\n' "$(git hash-object "$f")" "$f"; done; } | sort -k2 > .git/ptp-0057-07-now-files.txt`
  and then
  `diff <(grep -vE ' \.claude-plugin/' .git/ptp-0057-07-base-files.txt) .git/ptp-0057-07-now-files.txt`
  prints nothing.
- [x] 4.3 Assert no `superpowers:*` invocation was added or removed outside the new skill; verify:
  `grep -rIn 'superpowers:' commands agents workflows skills scripts 2>/dev/null | grep -v '^skills/ptp-skill-contract/' | sort > .git/ptp-0057-07-now-sp.txt`
  and then `diff .git/ptp-0057-07-base-sp.txt .git/ptp-0057-07-now-sp.txt` prints nothing.
- [x] 4.4 Assert the change's whole non-`openspec/` footprint is exactly the two declared files, which is
  what rules out a coexistence mechanism or precedence test smuggled into some other directory; verify:
  `{ for f in $(git ls-files -co --exclude-standard -- . ':(exclude)openspec'); do printf '%s %s\n' "$(git hash-object "$f")" "$f"; done; } | sort -k2 > .git/ptp-0057-07-now-repo.txt`
  and then
  `diff .git/ptp-0057-07-base-repo.txt .git/ptp-0057-07-now-repo.txt | grep -E '^[<>]' | awk '{print $3}' | sort -u`
  prints exactly the two lines `README.md` and `skills/ptp-skill-contract/SKILL.md`.
- [x] 4.5 Assert no replacement skill was created; verify:
  `ls -d skills/ptp-brainstorming skills/ptp-writing-plans skills/ptp-test-driven-development
  skills/ptp-systematic-debugging skills/ptp-requesting-code-review skills/ptp-receiving-code-review
  skills/ptp-verification-before-completion 2>/dev/null | wc -l` returns `0`.

## 5. Validate

- [x] 5.1 Run `npx -y openspec validate 0057_07_superpowers-migration-and-ptp-skill-contract --strict`
  and fix any reported error; verify: the command exits `0`.
- [x] 5.2 Run `npx -y openspec list --specs` and confirm `skill-contract` and `superpowers-migration` are
  not yet present (they appear only after archive), while `plugin-docs` still is; verify: the command
  exits `0`,
  `npx -y openspec list --specs | grep -cE '(^|[^a-z-])(skill-contract|superpowers-migration)([^a-z-]|$)'`
  returns `0`, `npx -y openspec list --specs | grep -q 'plugin-docs'` succeeds, and the delta folders
  `openspec/changes/0057_07_superpowers-migration-and-ptp-skill-contract/specs/{skill-contract,superpowers-migration,plugin-docs}/spec.md`
  all exist.
- [x] 5.3 Final coverage check against `proposal.md > Success criteria`: re-run the assertions in tasks
  2.1–2.9, 3.1–3.4, 4.1–4.5, and 5.1–5.2; verify: every one passes.
