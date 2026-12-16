# Tasks — 0056_01_ptp-analyze-opus-high

All paths are relative to the repo root (`E:\git\AlmogMaayan\ptp`). This change edits three markdown
files and adds no runtime code, so every verification step is either an OpenSpec strict validation or a
mechanical assertion over the edited text. Do **not** commit — ptp defers commits to `/ptp:deploy`.

The exact replacement text for every edit below is in `design.md` §4, §5, and §6. Use it verbatim
rather than paraphrasing.

## 1. Route the command through `ptp-run-at-model`

- [x] 1.1 Read `commands/analyze.md` in full and confirm its current `## Steps` section is exactly the
      two numbered items ("Invoke the `ptp-analyze` skill…" and "**STOP.**") with no `ptp-run-at-model`
      mention. Then record **four pre-edit baselines** that tasks 4.2 and 4.4 compare against — every
      "nothing else changed" assertion in this plan needs a before-picture, because an end-of-run
      snapshot alone cannot distinguish what this run did from what was already there:
      - (i) A **pre-edit copy of each of the three files this change edits** — `commands/analyze.md`,
        `skills/ptp-analyze/SKILL.md`, `skills/ptp-run-at-model/SKILL.md` — into a scratch directory
        outside the repo (e.g. `$TMPDIR/ptp-0056-baseline/`), plus `wc -l commands/analyze.md`. Tasks
        1.9, 2.4, and 3.4 diff against **these copies**, not against `HEAD`: the branch guard may have
        stashed and restored pre-existing work, so a target file can already be dirty at `HEAD` and a
        `git diff` would then mix that work into this change's hunks.
      - (ii) `git status --porcelain --untracked-files=all` — the tracked-worktree baseline. The tree
        may legitimately be non-empty (`ptp-branch-guard` may have stashed and restored work), so 4.2a
        compares against this rather than against "empty".
      - (iii) `sha256sum` over **every** file under `openspec/specs/` (sorted by path — one manifest).
        `/ptp:apply` never edits the live spec tree; deltas land there only at archive time. Git cannot
        police it because `/openspec/` is gitignored here.
      - (iv) `ls openspec/changes/` — the folder-name list.
- [x] 1.2 Replace the whole `## Steps` section of `commands/analyze.md` with the block given verbatim in
      `design.md` §4. Leave the frontmatter, the intro paragraph, the *Contrast with other commands*
      blockquote, `## Inputs`, `## Branch safety (first step)`, and `## Hard rules` untouched.
- [x] 1.3 Assert the command now names the skill and the target: `grep -c 'ptp-run-at-model'
      commands/analyze.md` returns ≥ 3 and `grep -c 'opus\.high' commands/analyze.md` returns ≥ 2. If
      either is lower, the replacement was truncated — redo 1.2.
- [x] 1.4 Assert the outer/inner boundary is stated: `grep -n 'only.*outer-session precondition'
      commands/analyze.md` matches, and `grep -n 'allocates no change id outer' commands/analyze.md`
      matches. Both must be present.
- [x] 1.5 Assert the guard still runs first and outer: confirm via `grep -n '^## ' commands/analyze.md`
      that the line number of `## Branch safety (first step)` is strictly less than that of `## Steps`.
- [x] 1.6 Assert the two mandatory prompt payloads are documented: `grep -n 'raw subject text'
      commands/analyze.md` matches and `grep -n 'ptp-branch-prep' commands/analyze.md` matches with the
      words `no-op` and `NOT` on or adjacent to that line.
- [x] 1.7 Assert the nesting note survives: `grep -n 'systematic-debugging' commands/analyze.md` matches
      a line stating it is an inline Skill call that launches no Agent and no Workflow.
- [x] 1.8 Assert the relay contract is stated and the inconclusive-analysis carve-out is present:
      `grep -n 'Result relay' commands/analyze.md` matches and `grep -n 'Needs more info'
      commands/analyze.md` matches.
- [x] 1.9 Assert every section other than `## Steps` is byte-identical to its pre-edit content: `diff -u
      $TMPDIR/ptp-0056-baseline/analyze.md commands/analyze.md` shows changed lines **only** between the
      `## Steps` heading and the `## Hard rules` heading. In particular no hunk touches the frontmatter,
      the intro, *Contrast with other commands*, `## Inputs`, `## Branch safety (first step)`, or
      `## Hard rules`. Diff against the baseline copy, not `git diff` — see task 1.1(i).

## 2. Record the no-op in the skill

- [x] 2.1 Read the `## Branch safety` section of `skills/ptp-analyze/SKILL.md` and confirm it currently
      ends at "…do not restate it here." with no `no-op` sentence.
- [x] 2.2 Append to that section the single sentence given verbatim in `design.md` §5 (the main run's own
      guard check is a no-op; it MUST NOT launch `ptp-branch-prep`).
- [x] 2.3 Assert the sentence landed in the right section: `grep -n 'no-op\|ptp-branch-prep'
      skills/ptp-analyze/SKILL.md` returns line numbers that fall between the `## Branch safety` heading
      and the next `## ` heading (`## Classify the input`).
- [x] 2.4 Assert nothing else in the skill changed: `diff -u $TMPDIR/ptp-0056-baseline/ptp-analyze-SKILL.md
      skills/ptp-analyze/SKILL.md` shows exactly one added hunk and **zero** deleted lines, and that hunk
      lies inside `## Branch safety`. Zero deleted lines means the sentence is appended as a **new
      paragraph** (blank line, then the sentence) rather than run onto the end of the existing line —
      matching `skills/ptp-prd/SKILL.md`, where the same no-op note is its own paragraph. Diff against
      the baseline copy, not `git diff` — see task 1.1(i).
- [x] 2.5 Assert the methodology is intact by count: `grep -c '^## ' skills/ptp-analyze/SKILL.md` returns
      the same value as before the edit, and `grep -n '^## '` still lists *Purpose*, *Branch safety*,
      *Classify the input*, *Route*, *Investigate (read-only)*, *Write the analysis doc*, *Hard rules*,
      and *Stop & recommend* in that order.

## 3. Enroll `analyze` in the `ptp-run-at-model` command table

- [x] 3.1 Locate the *Which commands use this skill* table in `skills/ptp-run-at-model/SKILL.md` and add
      `` `analyze` `` to the front of the `opus.high` row's command list, per `design.md` §6.
- [x] 3.2 Assert the row now carries it: `grep -n '| `opus.high` |' skills/ptp-run-at-model/SKILL.md`
      returns exactly one line and that line contains `` `analyze` ``.
- [x] 3.3 Add `` `analyze` `` to the front of the `commands/` list in the *Spawn-site audit* table's
      `opus.high` row as well, per `design.md` §6. That row is a **closed enumeration** ("Every
      `opus.high` site, **named in full**: …"), so this change would otherwise falsify it. Do **not**
      touch the row's Assessment or Verdict cells, and do **not** add a new audit row.
- [x] 3.4 Assert exactly the two intended lines changed: `diff -u
      $TMPDIR/ptp-0056-baseline/ptp-run-at-model-SKILL.md skills/ptp-run-at-model/SKILL.md` shows
      exactly two modified source lines (two `-`/`+` pairs, so four changed diff lines) — the
      `opus.high` row of the *Which commands use this skill* table and the `opus.high` row of the
      *Spawn-site audit* table — and both `+` lines contain `` `analyze` ``. No other row, no
      Assessment/Verdict cell, and no `Result: nil` line is touched. Diff against the baseline copy,
      not `git diff` — see task 1.1(i).

## 4. Validate and verify against the success criteria

- [x] 4.1 Run `npx -y openspec validate 0056_01_ptp-analyze-opus-high --strict` and confirm it exits 0
      with no errors. Fix any reported error without changing the agreed direction.
- [x] 4.2 Assert **no new path was touched**, in two halves, because one mechanism cannot cover both —
      each half compared against its task-1.1 baseline, never against an assumed-clean starting state.
      State the claim exactly: together with 1.9 / 2.4 / 3.4 (which pin the three target files
      byte-for-byte against their baseline copies) and 4.4, this proves *no file outside the three
      targets and this change folder was newly touched, and the live spec tree is unchanged*. It does
      **not** prove that a file already dirty in baseline (ii), or a file inside some **other**
      `openspec/changes/` folder, was left byte-identical — catching that would need a hash manifest of
      the whole tree, which is disproportionate for a three-file documentation edit and is not attempted
      here. Record that residual rather than reporting broader coverage than the checks deliver.
      - (a) *Tracked/unignored paths.* Re-run `git status --porcelain --untracked-files=all` and check
        the **path set**, not the entry count — a target file already dirty in baseline (ii) stays one
        entry rather than becoming a new one, so "exactly three new entries" would be wrong. Assert:
        all three of `commands/analyze.md`, `skills/ptp-analyze/SKILL.md`,
        `skills/ptp-run-at-model/SKILL.md` are present as added-or-modified, and **every other path
        listed also appeared in baseline (ii)**. A path in the baseline is pre-existing user work:
        leave it alone and do not count it as creep.
      - (b) *The gitignored `openspec/` tree, which half (a) is structurally blind to.* Recompute the
        `openspec/specs/` hash manifest and assert it is **identical** to baseline (iii) — this change
        edits no live spec at all, so it subsumes task 4.4's single-file check as well as protecting
        `run-at-model/spec.md`, `status/spec.md`, and every other capability. Then assert
        `ls openspec/changes/` still equals baseline (iv) (no change folder created or deleted), and
        that `ls -R openspec/changes/0056_01_ptp-analyze-opus-high/` contains only the expected
        artifacts (`brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, `effort.md`, `TLDR.md`,
        `specs/analyze/spec.md`, and any `stages/` review markers). This change folder's own files are
        deliberately excluded from the manifest rule — `tasks.md` checkboxes change by design.
- [x] 4.3 Assert the excluded non-goals were honored: `grep -c 'model:' commands/analyze.md` returns 0
      matches of a `model:<model>.<effort>` override token, and `grep -c 'fast:' commands/analyze.md`
      returns 0.
- [x] 4.4 Assert `openspec/specs/analyze/spec.md` was left **byte-identical** (the pre-existing
      `analysis.md` filename drift is an explicit non-goal). **A `git diff` assertion cannot do
      this** — `/openspec/` is gitignored in this repo, so that path can never appear in
      `git diff --name-only` whether it was edited or not, and a `grep -c` count cannot detect a
      rewording that preserves the count. Compare the **whole-file hash** instead: `sha256sum
      openspec/specs/analyze/spec.md` equals its entry in baseline (iii) recorded in task 1.1. That is
      the assertion that names and discharges this specific non-goal; task 4.2b's whole-manifest
      comparison covers the same bytes as part of the broader live-spec-tree check, so a failure here
      and a failure there are the same event. If it fails, revert the file rather than adjusting the
      baseline.
- [x] 4.5 Cross-check every automatable bullet of `proposal.md > Success criteria` against the assertions
      already run in tasks 1–3 and 4.1–4.4, and state in the final report which assertion discharges
      each bullet. Any bullet with no discharging assertion is a gap — add and run one before finishing.
