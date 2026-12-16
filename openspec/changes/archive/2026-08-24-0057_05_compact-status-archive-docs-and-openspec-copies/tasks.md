# Tasks — 0057_05_compact-status-archive-docs-and-openspec-copies

**Goal:** roll the compact artifact contract into the remaining consumers (`/ptp:status`, archive,
`/ptp:apply`, the agents, `plan-multiple`), the prose docs, and the OpenSpec skill layer, and make the
vendored copies of **all four** OpenSpec skills generated rather than hand-maintained (only three of
the four are also rewritten, in section 2 — the generator covers the fourth,
`openspec-archive-change`, all the same).

**Global constraints (apply to every task below):**

- Do **not** touch `commands/plan.md`, `commands/brainstorm*.md`, `commands/effort.md`,
  `commands/review-plan*.md`, `commands/codex-review-plan*.md`, `skills/ptp-review-loop/SKILL.md`,
  `openspec/specs/run-at-model/spec.md`, `openspec/specs/review-loop/spec.md`, or
  `openspec/specs/telemetry/spec.md` — they belong to 0057_03 / 0057_04 or are history (`design.md` §1).
- Do **not** modify anything under `openspec/changes/archive/`, `openspec/superseded/`, or
  `openspec/analysis/`.
- Never edit `.claude/skills/**` or `.codex/skills/**` by hand after task 1.2 exists — edit
  `skills/openspec-*/` and regenerate.
- Do not commit. `/ptp:apply` defers commits to deploy.
- All commands below run from the repository root, `E:\git\AlmogMaayan\ptp`.

## 1. The vendored-copy generator

- [x] 1.1 Record the pre-change drift so the regeneration's effect is provable. Run
  `diff <(tr -d '\r' < skills/openspec-apply-change/SKILL.md) <(tr -d '\r' < .claude/skills/openspec-apply-change/SKILL.md)`
  and confirm it prints the two-line ptp agent-neutrality paragraph (the `Implementer is agent-neutral`
  block) as present only in `skills/`; verify: the diff exits non-zero and its output contains
  `Implementer is agent-neutral`.

  Then record a **content** baseline of every out-of-scope path, so task 7.4 can prove this slice
  touched none of them. A git-status baseline would not do: sibling slices 0057_02–04 apply onto the
  same branch and `/ptp:apply` defers every commit to deploy, so their files are *already* dirty when
  this slice runs and a further edit would not change their porcelain line; and `/openspec/`,
  `/.claude/`, and `/.codex/` are gitignored in this repository, so no `openspec/**` path appears in
  `git status` at all. Hash the files instead:

  ```bash
  find commands/plan.md commands/effort.md commands/brainstorm*.md commands/review-plan*.md \
       commands/codex-review-plan*.md skills/ptp-review-loop \
       openspec/changes/archive openspec/superseded openspec/analysis \
       openspec/specs/run-at-model openspec/specs/review-loop openspec/specs/telemetry \
       -type f 2>/dev/null | sort | xargs -r sha256sum > .git/ptp-0057_05-baseline.txt
  ```

  The output path is inside `.git/`, so the baseline is itself untracked and invisible to `git status`.
  Verify: `test -s .git/ptp-0057_05-baseline.txt` succeeds.

- [x] 1.2 Create `scripts/sync-openspec-skills.js` with exactly this content:

  ```js
  #!/usr/bin/env node
  'use strict';
  /**
   * sync-openspec-skills — regenerate the vendored OpenSpec skill copies from their single source.
   *
   * Source of truth: the skills/openspec-* directories (edit here).
   * Generated copies: .claude/skills/openspec-* and .codex/skills/openspec-* (never hand-edit).
   * (Those paths are written without a trailing slash on purpose: a literal "*" followed by "/"
   * would close this block comment.)
   *
   * Normative contract: openspec/specs/workflow-packaging/spec.md, requirement
   * "The vendored OpenSpec skill copies are generated from one source".
   *
   * Modes:
   *   node scripts/sync-openspec-skills.js           regenerate the copies
   *   node scripts/sync-openspec-skills.js --check    verify only; non-zero exit on any difference
   *
   * Exit codes: 0 = success / clean check, 1 = drift found in --check, 2 = usage or I/O error.
   */

  const fs = require('fs');
  const path = require('path');

  const REPO_ROOT = path.resolve(__dirname, '..');
  const SOURCE_ROOT = path.join(REPO_ROOT, 'skills');
  const TARGET_ROOTS = [
    path.join(REPO_ROOT, '.claude', 'skills'),
    path.join(REPO_ROOT, '.codex', 'skills'),
  ];
  const PREFIX = 'openspec-';

  function usage() {
    console.log('Usage: node scripts/sync-openspec-skills.js [--check]');
    console.log('  (no flag)  regenerate .claude/skills and .codex/skills from skills/openspec-*');
    console.log('  --check    verify only; exits 1 if any copy differs from its source');
  }

  // Line endings are normalised to LF for both comparison and writing: the source tree may be
  // checked out CRLF on Windows while the copies are LF, and that must not read as drift.
  function normalise(filePath) {
    return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  }

  function listFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        for (const rel of listFiles(path.join(dir, entry.name))) {
          out.push(path.join(entry.name, rel));
        }
      } else if (entry.isFile()) {
        out.push(entry.name);
      }
    }
    return out.sort();
  }

  function label(absPath) {
    return path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
  }

  function run(argv) {
    let check = false;
    for (const arg of argv) {
      if (arg === '--check') {
        check = true;
      } else if (arg === '--help' || arg === '-h') {
        usage();
        return 0;
      } else {
        console.error(`sync-openspec-skills: unknown argument "${arg}"`);
        usage();
        return 2;
      }
    }

    const skills = fs
      .readdirSync(SOURCE_ROOT, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name.startsWith(PREFIX))
      .map((e) => e.name)
      .sort();

    if (skills.length === 0) {
      console.error(`sync-openspec-skills: no ${PREFIX}* skill found under ${label(SOURCE_ROOT)}`);
      return 2;
    }

    let differences = 0;
    let writes = 0;

    for (const skill of skills) {
      const srcDir = path.join(SOURCE_ROOT, skill);
      const sourceFiles = listFiles(srcDir);

      for (const targetRoot of TARGET_ROOTS) {
        const dstDir = path.join(targetRoot, skill);

        for (const rel of sourceFiles) {
          const dstPath = path.join(dstDir, rel);
          const want = normalise(path.join(srcDir, rel));
          const have = fs.existsSync(dstPath) ? normalise(dstPath) : null;

          if (have === want) {
            console.log(`${check ? 'ok        ' : 'up-to-date'} ${label(dstPath)}`);
            continue;
          }
          differences += 1;
          if (check) {
            console.log(`${have === null ? 'missing   ' : 'drift     '} ${label(dstPath)}`);
            continue;
          }
          fs.mkdirSync(path.dirname(dstPath), { recursive: true });
          fs.writeFileSync(dstPath, want, 'utf8');
          writes += 1;
          console.log(`synced     ${label(dstPath)}`);
        }

        const targetFiles = fs.existsSync(dstDir) ? listFiles(dstDir) : [];
        for (const rel of targetFiles) {
          if (sourceFiles.includes(rel)) continue;
          const dstPath = path.join(dstDir, rel);
          differences += 1;
          if (check) {
            console.log(`extra      ${label(dstPath)}`);
            continue;
          }
          fs.unlinkSync(dstPath);
          writes += 1;
          console.log(`pruned     ${label(dstPath)}`);
        }
      }
    }

    // Orphaned target skill directories. The per-file prune above only ever visits a directory that
    // still has a source, so a skill deleted from (or renamed under) skills/ would otherwise linger
    // in both target roots forever. Sweep for openspec-* target directories with no source.
    for (const targetRoot of TARGET_ROOTS) {
      if (!fs.existsSync(targetRoot)) continue;
      const orphans = fs
        .readdirSync(targetRoot, { withFileTypes: true })
        .filter((e) => e.isDirectory() && e.name.startsWith(PREFIX) && !skills.includes(e.name))
        .map((e) => e.name)
        .sort();

      for (const orphan of orphans) {
        const orphanDir = path.join(targetRoot, orphan);
        const orphanFiles = listFiles(orphanDir);

        if (orphanFiles.length === 0) {
          differences += 1;
          if (check) {
            console.log(`extra      ${label(orphanDir)}/`);
            continue;
          }
          fs.rmSync(orphanDir, { recursive: true, force: true });
          writes += 1;
          console.log(`pruned     ${label(orphanDir)}/`);
          continue;
        }

        for (const rel of orphanFiles) {
          const dstPath = path.join(orphanDir, rel);
          differences += 1;
          if (check) {
            console.log(`extra      ${label(dstPath)}`);
            continue;
          }
          console.log(`pruned     ${label(dstPath)}`);
          writes += 1;
        }
        if (!check) fs.rmSync(orphanDir, { recursive: true, force: true });
      }
    }

    if (check) {
      console.log(
        differences === 0
          ? `sync-openspec-skills: ${skills.length} skill(s) verified, no drift`
          : `sync-openspec-skills: ${differences} difference(s) found — run "node scripts/sync-openspec-skills.js"`
      );
      return differences === 0 ? 0 : 1;
    }
    console.log(`sync-openspec-skills: ${skills.length} skill(s) synced, ${writes} file(s) written`);
    return 0;
  }

  try {
    process.exitCode = run(process.argv.slice(2));
  } catch (err) {
    console.error(`sync-openspec-skills: ${err && err.message ? err.message : err}`);
    process.exitCode = 2;
  }
  ```

  Verify: `node --check scripts/sync-openspec-skills.js` exits 0, and
  `node scripts/sync-openspec-skills.js --help` exits 0 while
  `node scripts/sync-openspec-skills.js --bogus; echo $?` prints `2`.

- [x] 1.3 Run the generator and confirm it repairs the recorded drift. Run
  `node scripts/sync-openspec-skills.js`; verify: it exits 0, its output contains
  `synced     .claude/skills/openspec-apply-change/SKILL.md` and
  `synced     .codex/skills/openspec-apply-change/SKILL.md`, and
  `diff <(tr -d '\r' < skills/openspec-apply-change/SKILL.md) <(tr -d '\r' < .codex/skills/openspec-apply-change/SKILL.md)`
  now exits 0.

- [x] 1.4 Prove the check mode both passes clean and catches drift. Run
  `node scripts/sync-openspec-skills.js --check` and expect exit 0; then run
  `printf '\nHAND EDIT\n' >> .codex/skills/openspec-explore/SKILL.md`,
  re-run `node scripts/sync-openspec-skills.js --check` and expect exit 1 with a line containing
  `drift      .codex/skills/openspec-explore/SKILL.md`; then run
  `node scripts/sync-openspec-skills.js` followed by `node scripts/sync-openspec-skills.js --check`
  and expect exit 0 with no `HAND EDIT` remaining
  (`grep -c "HAND EDIT" .codex/skills/openspec-explore/SKILL.md` returns `0`), and
  `git diff --name-only -- skills/openspec-explore/` empty (the source was never written). Scope the
  check to `skills/openspec-explore/` rather than to all of `skills/`: sibling slices 0057_02–04 edit
  other files under `skills/` (for example `skills/ptp-review-loop/SKILL.md`) and leave them
  uncommitted in the same tree, so a tree-wide check would report their edits as this generator's.

- [x] 1.5 Prove pruning of a stray **file**. Run
  `printf 'stale\n' > .claude/skills/openspec-propose/STALE.md`, then
  `node scripts/sync-openspec-skills.js --check` and expect exit 1 with a line containing
  `extra      .claude/skills/openspec-propose/STALE.md`; then run
  `node scripts/sync-openspec-skills.js` and verify `test ! -e .claude/skills/openspec-propose/STALE.md`
  succeeds and `node scripts/sync-openspec-skills.js --check` exits 0.

- [x] 1.6 Prove pruning of an orphaned **skill directory** — the case the per-skill loop cannot reach,
  because it only ever visits target directories that still have a source. Run
  `mkdir -p .codex/skills/openspec-gone && printf 'stale\n' > .codex/skills/openspec-gone/SKILL.md`,
  then `node scripts/sync-openspec-skills.js --check` and expect exit 1 with a line containing
  `extra      .codex/skills/openspec-gone/SKILL.md`; then run `node scripts/sync-openspec-skills.js`
  and verify `test ! -e .codex/skills/openspec-gone` succeeds (the whole directory is removed, not
  just its file) and `node scripts/sync-openspec-skills.js --check` exits 0.

## 2. The three OpenSpec skill rewrites (source only, then regenerate)

- [x] 2.1 In `skills/openspec-propose/SKILL.md`, replace the `**Output**` block's four summary bullets
  with a single result line — the change name and path, and `Next: /opsx:apply` — and delete step 5's
  standalone `openspec status --change "<name>"` display so the skill does not print the full status
  table as well. Keep steps 1–4, the `applyRequires` completion test, and the guardrail that `context`
  and `rules` are constraints and never file content. Verify:
  `grep -c "All artifacts created! Ready for implementation." skills/openspec-propose/SKILL.md`
  returns `0`, `grep -c "applyRequires" skills/openspec-propose/SKILL.md` returns a value ≥ 2, and
  `wc -w < skills/openspec-propose/SKILL.md` is below `650` (it is 671 today).

- [x] 2.2 In `skills/openspec-explore/SKILL.md`, make exploration concise by default: change the
  `**Visual**` stance bullet from "Use ASCII diagrams liberally when they'd help clarify thinking" to a
  diagram-only-when-it-materially-clarifies rule; replace the `**Visualize**` ASCII banner block with a
  one-line statement of the same rule; delete the `- Be brief (this is thinking time)` line from the
  *What You Don't Have To Do* list; change the closing `- **Do visualize** - A good diagram is worth
  many paragraphs` bullet to a bullet requiring conciseness with diagrams reserved for relationships
  prose cannot carry; and delete the four long worked transcripts under *Handling Different Entry
  Points*, replacing that section with a three-line summary of the same four entry points (vague idea,
  specific problem, stuck mid-implementation, comparing options). Preserve the stance bullets
  (curious, open threads, adaptive, grounded), the OpenSpec-awareness section including its
  insight→artifact capture table, and the "don't implement / don't auto-capture" rules. Verify:
  `grep -c "diagrams liberally" skills/openspec-explore/SKILL.md` returns `0`,
  `grep -c "Be brief (this is thinking time)" skills/openspec-explore/SKILL.md` returns `0`,
  `grep -c "Don't auto-capture" skills/openspec-explore/SKILL.md` still returns `2` (both the
  *OpenSpec Awareness* line and the *Guardrails* bullet are preserved — neither sits in a deleted
  region), and `wc -w < skills/openspec-explore/SKILL.md` is below `900` (it is 1208 today; the
  enumerated deletions remove ≈344 words — ≈272 from the transcripts, ≈65 from the ASCII banner block,
  ≈7 from the "Be brief" line — so ≈864 is the expected landing point, and a lower budget would
  require deleting content this task explicitly preserves).

- [x] 2.3 In `skills/openspec-apply-change/SKILL.md`, rewrite step 4 (`**Read context files**`) as a
  selective read over the CLI's `contextFiles`: read the specs and tasks entries first, read the design
  entry only when the CLI listed it and the file exists, read the proposal entry only when a task's
  intent is unclear, and — for a schema other than `spec-driven` — read every listed file. Keep the
  existing guardrail line "Use contextFiles from CLI output, don't assume specific file names"
  unchanged, and keep the `Implementer is agent-neutral` paragraph. Verify:
  `grep -c "don't assume specific file names" skills/openspec-apply-change/SKILL.md` returns `1`,
  `grep -c "Implementer is agent-neutral" skills/openspec-apply-change/SKILL.md` returns `1`,
  `grep -c "Read every file path listed under .contextFiles." skills/openspec-apply-change/SKILL.md`
  returns `0`, and `grep -ci "only when.*intent is unclear" skills/openspec-apply-change/SKILL.md`
  returns a value ≥ 1.

- [x] 2.4 Regenerate the copies after the three rewrites. Run `node scripts/sync-openspec-skills.js`
  then `node scripts/sync-openspec-skills.js --check`; verify: the check exits 0 and, for each of
  `openspec-propose`, `openspec-explore`, `openspec-apply-change`,
  `diff <(tr -d '\r' < skills/<name>/SKILL.md) <(tr -d '\r' < .claude/skills/<name>/SKILL.md)` and the
  same against `.codex/skills/<name>/SKILL.md` both exit 0.

## 3. `/ptp:status` — design.md stops gating the plan row

- [x] 3.1 In `commands/status.md`, Step D's derivation table, change the **plan** row's *Derivation*
  and *Done condition* cells to require `proposal.md` + `tasks.md` present AND (`specs/` present or no
  behavior deltas) AND validate_pass — removing `design.md` from both — and change the *Absence /
  failure* cell so a missing `design.md` never produces "incomplete". Add a sentence immediately after
  the table stating that `design.md` is conditional under the compact artifact contract, that Step B
  still inspects it, that the plan row's Signal/Notes cell discloses `design: present` or
  `design: absent (conditional)`, and that the disclosure never lowers the cell, never reads as a
  problem, and never changes the Step E recommendation. Leave Step B's artifact table (which already
  lists `design.md`) unchanged. Verify:
  `grep -c "design: absent (conditional)" commands/status.md` returns a value ≥ 1, and
  `grep -n "proposal.md. + .design.md. + .tasks.md" commands/status.md` returns nothing.

- [x] 3.2 In `commands/status.md`, Step F's rendered-table row for **plan**, extend the Signal/Notes
  description to name the design disclosure alongside the artifact list and validate result. Verify:
  `grep -c "^| plan |.*design" commands/status.md` returns `1`.

- [x] 3.3 In `commands/status.md`'s *Hard rules*, extend the "An absent artifact maps to a
  'not started' cell" bullet so it states that an absent `design.md` is neutral like an absent
  `analysis.md` and never renders the plan step as incomplete. Verify:
  `grep -c "absent .design.md. is neutral" commands/status.md` returns `1`.

## 4. Archive — explicit tolerance, explicit no-rewrite

- [x] 4.1 In `commands/archive.md`'s *Hard rules*, add two bullets: (a) the gates are exactly
  tasks-complete, strict validation, and the review-clean confirmation — artifact presence is never a
  gate, so an absent `design.md` / `TLDR.md` / `brainstorm.md` / `analysis.md` / `effort.md` never
  refuses, warns, or delays; (b) the archive rewrites, compacts, trims, reformats, or deletes **no**
  artifact of the change being archived and **no** artifact already under `openspec/changes/archive/` —
  its only writes are the folder move, the delta-spec sync, and `stages/archive.json`. Verify:
  `grep -c "artifact presence is never a gate" commands/archive.md` returns `1` and
  `grep -c "rewrites, compacts, trims, reformats, or deletes" commands/archive.md` returns `1`.

- [x] 4.2 In `skills/ptp-archive-and-deploy/SKILL.md`, add the same two facts as a single short
  paragraph in the section that describes Phase A's per-change archive gates, pointing at
  `commands/archive.md` as the owner rather than restating the gate definitions. Verify:
  `grep -c "artifact presence is never a gate" skills/ptp-archive-and-deploy/SKILL.md` returns `1`
  **and** `grep -c "rewrites, compacts, trims, reformats, or deletes" skills/ptp-archive-and-deploy/SKILL.md`
  returns `1` — the second fact needs its own assertion, or the paragraph could satisfy the first
  check while omitting the no-rewrite guarantee entirely.

## 5. Phase-scoped artifact loading

- [x] 5.1 In `commands/apply.md`, *Subagent responsibilities* step 1, reorder and re-qualify the
  artifact list to: `tasks.md` (execution order, source of truth) and `specs/**/spec.md` (the behavior
  contract) first; `design.md` **only when present**; `proposal.md` **only when a task's intent is
  unclear**. Verify: `grep -c "only when a task's intent is unclear" commands/apply.md` returns `1`,
  and the ordering holds —
  `` [ $(grep -n '^   - `tasks.md`' commands/apply.md | head -1 | cut -d: -f1) -lt $(grep -n '^   - `proposal.md`' commands/apply.md | head -1 | cut -d: -f1) ] ``
  exits 0.

- [x] 5.2 In `agents/ptp-apply.md`, apply the identical reordering and qualification to its
  "Read the change artifacts" step (today a single unordered prose list, so the reorder is a real
  edit, not a no-op). Verify: `grep -c "only when a task's intent is unclear" agents/ptp-apply.md`
  returns `1`, `grep -c "design.md. (if present)" agents/ptp-apply.md` returns `1`, and the ordering
  holds —
  `` grep -A 3 "Read the change artifacts" agents/ptp-apply.md | grep -o "tasks\.md\|proposal\.md" | head -1 ``
  prints `tasks.md`.

- [x] 5.3 In `agents/ptp-review.md`, in the **Review:** bullet that loads the contract, qualify
  `design.md` as read only when present, leaving `proposal.md`, `tasks.md`, and `specs/**/spec.md`
  unchanged and leaving the "never edit planning artifacts" rule untouched. Verify:
  `grep -c "design.md. (when present)" agents/ptp-review.md` returns `1` and
  `grep -c "Never edit planning artifacts" agents/ptp-review.md` returns `1`.

- [x] 5.4 In `commands/plan-multiple.md`, in the bullet that reads an existing monolithic change's
  artifacts, qualify `design.md` as read only when present. Verify:
  `grep -c "design.md. (if present)" commands/plan-multiple.md` returns a value ≥ 1.

## 6. Documentation

- [x] 6.1 In `README.md`, rewrite the `/ptp:plan` row of the **Plan** table so it reads: writes
  `proposal.md`, `tasks.md`, `effort.md` (one `{model}.{effort}` line), and
  `specs/<capability>/spec.md` deltas, plus `design.md` only when the change carries non-obvious
  decisions or invariants, then runs `npx -y openspec validate <id> --strict` (the full form the
  plugin-docs delta requires, not today's bare `openspec validate`). Verify:
  `grep -c "TLDR" README.md` returns `0`, `grep -c "only when the change carries non-obvious" README.md`
  returns `1`, and `grep -c "^| ./ptp:plan \[change-id\]. |.*npx -y openspec validate <id> --strict" README.md`
  returns `1`.

- [x] 6.2 In `README.md`, add a short paragraph to the existing `## Skills` section — immediately
  after the sentence that already names the `openspec-*` skills as backing the `opsx:` commands; the
  README has no bundled-files or workflow-scripts section to attach it to — stating that the OpenSpec skills
  are edited only in `skills/openspec-*/`, that `.claude/skills/openspec-*/` and
  `.codex/skills/openspec-*/` are generated and must not be hand-edited, and naming
  `node scripts/sync-openspec-skills.js` and `node scripts/sync-openspec-skills.js --check`. Verify:
  `grep -c "scripts/sync-openspec-skills.js --check" README.md` returns a value ≥ 1 and
  `grep -c "must not be hand-edited" README.md` returns `1`.

- [x] 6.3 In `skills/ptp/SKILL.md`, rewrite the `/ptp:plan` row of the per-command artifact table so it
  lists `proposal.md`, `tasks.md`, spec deltas, `effort.md` as a **single** `{model}.{effort}` line
  (not the "first line" of a longer body — the plugin-docs delta requires both documents to describe
  it that way), and `design.md` marked conditional, and so it closes by naming
  `npx -y openspec validate <id> --strict` exactly as the README row does — the delta's *umbrella
  skill matches* scenario requires the two rows to carry the same output set. No `TLDR.md`, and no
  enumeration of required proposal sections (the schema owns those). Verify:
  `grep -c "TLDR" skills/ptp/SKILL.md` returns `0`,
  `grep -ci "design.md.*conditional\|design.md.*only when" skills/ptp/SKILL.md` returns a value ≥ 1,
  `grep -c "single .{model}.{effort}. line" skills/ptp/SKILL.md` returns a value ≥ 1, and
  `grep -c "^| ./ptp:plan. |.*npx -y openspec validate <id> --strict" skills/ptp/SKILL.md` returns `1`.

## 7. Sweep and close

- [x] 7.1 Run the allow-listed TLDR sweep and confirm the surfaces this slice owns are clean:

  ```bash
  grep -rln "TLDR" README.md commands agents skills .claude .codex scripts workflows \
    | grep -v -e '^commands/plan\.md$' -e '^commands/review-plan' -e '^commands/codex-review-plan' \
              -e '^skills/ptp-review-loop/SKILL\.md$' \
              -e '^commands/archive\.md$' -e '^skills/ptp-archive-and-deploy/SKILL\.md$'
  ```

  Verify: the pipeline prints nothing. (`commands/archive.md` and
  `skills/ptp-archive-and-deploy/SKILL.md` are excluded because tasks 4.1 and 4.2 **deliberately**
  introduce the string: the archive's tolerance statement has to name `TLDR.md` to promise that an
  absent one never refuses and that a legacy one is never rewritten. Those two occurrences are the
  only ones this slice is permitted to add, and they must appear in that compatibility context — not
  as a `/ptp:plan` output. `commands/plan.md`, `commands/review-plan*.md`,
  `commands/codex-review-plan.md`, and `skills/ptp-review-loop/SKILL.md` are 0057_03/0057_04 surfaces;
  `openspec/specs/run-at-model`, `openspec/specs/review-loop`, `openspec/specs/telemetry`,
  `openspec/changes/**`, `openspec/superseded/**`, and `openspec/analysis/**` are excluded by not
  being in the search roots.)

- [x] 7.2 Confirm the generator is still clean after every edit above:
  `node scripts/sync-openspec-skills.js --check`; verify: exit 0 and the summary line reads
  `4 skill(s) verified, no drift`.

- [x] 7.3 Run `npx -y openspec validate 0057_05_compact-status-archive-docs-and-openspec-copies --strict`;
  verify: it exits 0.

- [x] 7.4 Confirm no out-of-scope file was touched **by this slice**, by re-hashing exactly the file
  set task 1.1 baselined and diffing the two digest lists. This catches an edit, an addition, and a
  deletion alike, and — unlike a `git status` check — it works on paths that were already dirty at
  baseline and on the gitignored `openspec/**` tree:

  ```bash
  find commands/plan.md commands/effort.md commands/brainstorm*.md commands/review-plan*.md \
       commands/codex-review-plan*.md skills/ptp-review-loop \
       openspec/changes/archive openspec/superseded openspec/analysis \
       openspec/specs/run-at-model openspec/specs/review-loop openspec/specs/telemetry \
       -type f 2>/dev/null | sort | xargs -r sha256sum > .git/ptp-0057_05-final.txt
  diff .git/ptp-0057_05-baseline.txt .git/ptp-0057_05-final.txt
  ```

  Verify: the `diff` exits 0 and prints nothing.
