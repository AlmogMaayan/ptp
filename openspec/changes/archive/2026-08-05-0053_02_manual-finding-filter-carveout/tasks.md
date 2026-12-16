# Tasks — 0053_02_manual-finding-filter-carveout

> Every task below is fully specified and automatable by the implementing agent: it names the file,
> the exact text to match, the exact text to write, and a runnable check. No task asks a human to
> verify anything — this change is itself part of the epic that bans such tasks.

## Global constraints

- Touch **exactly three** source files: `skills/ptp-review-loop/SKILL.md`, `agents/ptp-review.md`, and
  (via the delta already written) the `review-loop` capability. Anything else under `commands/`,
  `skills/`, or `agents/` is out of scope for this slice.
- Do **not** renumber, re-letter, or reorder the per-iteration steps. `(c1)` and `(c2)` keep their
  labels.
- Do **not** alter the two vocabulary lists in `(c1)` or the existing "defect + missing test"
  sentence. The carve-out is **added** text.
- **Every fenced sample block below is shown indented because it sits inside a task list item.** That
  list indentation (6 spaces) is presentation only and is **NOT** part of the text to write. Strip it
  before inserting, then apply the target file's own indentation: the (c1) paragraph in task 1.2 lands
  at **column 0**, the Phase 1 sub-bullet in task 2.2 lands at the indentation task 2.2 names, and the
  Phase 2 bullet in task 3.2 lands at **column 0**. Inserting a sample at its displayed indentation
  would turn it into a Markdown indented code block and corrupt the rendered rule.
- Never commit. Never archive.

---

## 1. Add the carve-out to step (c1) of the shared loop skill

- [x] **1.1** Open `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` and locate the section
      `#### (c1) Manual-check / tests-required drop`. Confirm the paragraph that currently reads:

      `A finding that names a concrete code or artifact defect **AND** additionally mentions a missing test stays in scope — the defect half is fixable. Only pure "check this by hand" / "add a test" suggestions with no associated defect pointer are filtered.`

      is present and is immediately followed by a blank line and the line
      `Filtered findings do NOT count against convergence and do NOT trigger a fix pass.`

- [x] **1.2** Insert the following paragraph between those two lines (i.e. after the "defect half is
      fixable" paragraph, before the "Filtered findings do NOT count" line), separated by blank lines
      on both sides, changing nothing else in the section:

      ```markdown
      A finding whose **subject** is a banned manual-task line inside the change's own `tasks.md` is
      likewise **NOT** dropped. Both conditions must hold: the finding cites a task line in the
      change's `tasks.md` that the `tasks-authoring` capability bans (the offending text quoted as
      evidence), **and** its remedy is a concrete edit to that file — replace the offending task with
      one the implementing agent can perform or, absent an automated equivalent, relocate its intent
      as the `tasks-authoring` capability directs, never bare deletion. Such a finding does not ask a human to
      go check something; it asks for an artifact edit that happens to be *about* a manual check, so
      the manual-check words in it are quoted evidence, not the suggested fix. The banned task shapes
      live in the `tasks-authoring` capability and are not restated here. The general test is
      subject-vs-remedy: **(c1) drops a finding for what it asks _you_ to do, never for which words
      appear in it.** Surviving (c1) is not an exemption from (c2) — a carved-out finding is still
      ranked against `MIN_SEVERITY` like any other survivor.
      ```

- [x] **1.3** Verify the edit mechanically. Run, from the repo root:

      ```bash
      grep -n "subject-vs-remedy" skills/ptp-review-loop/SKILL.md
      grep -c "manual check required" skills/ptp-review-loop/SKILL.md
      grep -n "the defect half is fixable" skills/ptp-review-loop/SKILL.md
      grep -n "^#### (c1) Manual-check / tests-required drop" skills/ptp-review-loop/SKILL.md
      grep -n "^#### (c2) Severity-threshold partition" skills/ptp-review-loop/SKILL.md
      ```

      Expected: the first command prints exactly one line; the second prints `1` (the vocabulary list
      is untouched); the third still matches; both heading greps still match with `(c1)` before
      `(c2)`.

## 2. State the carve-out in the Phase 1 Filter of the code-review agent

- [x] **2.1** Open `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` and locate, under
      `## Phase 1 — main-agent code-review loop`, the sub-bullet that currently reads:

      ```markdown
        1. **Manual-check drop:** drop findings whose only remedy is "verify by hand" / "add a test" (these
           do NOT count against convergence). A finding that names a real defect AND mentions a missing test
           stays.
      ```

- [x] **2.2** Replace that sub-bullet with the following, preserving its list indentation exactly
      (three spaces of continuation under `  1. `):

      ```markdown
        1. **Manual-check drop:** drop findings whose only remedy is "verify by hand" / "add a test" (these
           do NOT count against convergence). A finding that names a real defect AND mentions a missing test
           stays. A finding whose *subject* is a banned manual-task line inside the change's own `tasks.md`
           also stays: both that the finding cites such a task line (banned per the `tasks-authoring`
           capability, quoted as evidence) and that its remedy is a concrete edit to that file — replace the
           task, or relocate its intent as `tasks-authoring` directs, never bare deletion — must hold. It
           does not ask a human to go check something, so the manual-check
           words in it are quoted evidence, not the suggested fix. The test is subject-vs-remedy: the drop
           keys on what the finding asks *you* to do, never on which words appear in it. Surviving part 1 is
           not an exemption from part 2.
      ```

- [x] **2.3** Verify. Run `grep -n "subject-vs-remedy" agents/ptp-review.md` and expect exactly two
      lines once task 3 is complete (one line at this point). Run
      `grep -n "1. \*\*Manual-check drop:\*\*" agents/ptp-review.md` and expect exactly one match.

## 3. Carry the carve-out into the Phase 2 Filter by reference

- [x] **3.1** In the same file, under
      `## Phase 2 — reviewer-agent code-review loop`, locate the bullet that currently begins:

      ```markdown
      - Apply the **same two-part Filter** (manual-check drop, then the severity partition against the same
        run-wide `MIN_SEVERITY`) and the same **in-scope** qualification as Phase 1, with a **fresh**
        below-threshold bucket — Phase 1's bucket does NOT carry over, matching the rule that Phase 1
        rejections do not carry over.
      ```

- [x] **3.2** Replace that bullet with:

      ```markdown
      - Apply the **same two-part Filter** (manual-check drop — **including Phase 1's banned-manual-task
        carve-out and its subject-vs-remedy test, carried here by reference rather than restated so the two
        phases cannot drift** — then the severity partition against the same run-wide `MIN_SEVERITY`) and the
        same **in-scope** qualification as Phase 1, with a **fresh** below-threshold bucket — Phase 1's
        bucket does NOT carry over, matching the rule that Phase 1 rejections do not carry over.
      ```

- [x] **3.3** Verify. Run `grep -n "carried here by reference" agents/ptp-review.md` and expect one
      match, and `grep -c "subject-vs-remedy" agents/ptp-review.md` and expect `2`. Confirm the Phase 2
      bullet does **not** re-enumerate the two conditions (it must name the carve-out, not restate it):
      `grep -n "tasks-authoring" agents/ptp-review.md` must print exactly **two** lines — task 2.2's
      sub-bullet names the capability twice (once per condition) and its text wraps across two lines —
      and **both** must fall inside Phase 1, with **none** inside Phase 2.

## 4. Confirm the spec delta matches the shipped wording

- [x] **4.1** Read
      `openspec\changes\0053_02_manual-finding-filter-carveout\specs\review-loop\spec.md` alongside the
      edited `(c1)` section and the two `agents/ptp-review.md` restatements. Confirm the **three
      enumerating** sites — the spec delta, `(c1)`, and the Phase 1 sub-bullet — state the **same two
      conjunctive conditions** (subject is a banned task line in the change's `tasks.md`; remedy is an
      edit to that file) and the **same** subject-vs-remedy framing. The fourth site, the Phase 2
      bullet, MUST NOT enumerate the conditions at all: confirm only that it names the carve-out and
      defers to Phase 1 (per task 3).

      **Source-of-truth hierarchy, on a discrepancy.** `(c1)` in
      `skills/ptp-review-loop/SKILL.md` remains the **authoritative operational rule** (design.md
      says so); the spec delta is authoritative on the **content** of the carve-out — its two
      conjunctive conditions and the subject-vs-remedy framing. The two cannot conflict here because
      tasks 1.2 and 2.2 prescribe their text verbatim from the delta, so any divergence is a
      transcription slip: re-apply the exact text those tasks specify to the site that deviates. Do
      **not** rewrite `(c1)`'s pre-existing rule to match the delta, and do not restate the delta's
      obligations beyond the carve-out.

      Mechanical anchors — run from the repo root; each must print the stated count:

      ```bash
      grep -c 'tasks-authoring' skills/ptp-review-loop/SKILL.md   # 3
      grep -c 'never bare deletion' skills/ptp-review-loop/SKILL.md   # 1
      grep -c 'never bare deletion' agents/ptp-review.md              # 1
      grep -c 'bare deletion' openspec/changes/0053_02_manual-finding-filter-carveout/specs/review-loop/spec.md   # 1
      ```

      (Baselines before this slice's edits: `0`, `0`, `0`, `1` respectively.)

- [x] **4.2** Run `npx -y openspec validate 0053_02_manual-finding-filter-carveout --strict` and
      confirm it exits 0. Fix any structural validation error without changing the agreed direction.

## 5. Verification (maps to proposal.md > Success criteria)

- [x] **5.1** Blast-radius check, scoped to **this slice's own edits** — never to the absolute
      cleanliness of the working tree, which a shared epic branch legitimately dirties. Run
      `git status --porcelain` and confirm that `skills/ptp-review-loop/SKILL.md` and
      `agents/ptp-review.md` ARE listed (tasks 1–3 edited them). This repo's `.gitignore`
      ignores `/openspec/`, so the change folder's own files are expected **not** to appear at all —
      their absence is correct, not a failure. List every other path the command printed verbatim in
      this task's output and stop there:
      make **no** provenance judgement about them and revert **nothing** — this slice's tasks write to
      exactly those two files, so any other path is pre-existing or sibling-slice work by construction
      (an epic run applies `0053_01`, which modifies `commands/plan.md`, into the same branch).

- [x] **5.2** Preserved-behavior check — a **whole-line literal** match, not a substring probe, so
      that a reordered, repunctuated, or partially rewritten line cannot pass. Run, from the repo
      root (each `grep -Fx` matches the entire line exactly; each must print `1`). The `-e` before
      every pattern is **required**, not stylistic: two of these patterns begin with `- `, which
      `grep` would otherwise parse as an option and abort with `unknown option`.

      ```bash
      grep -Fxc -e '- `manually verify`, `needs manual QA`, `manual check required`, `verify by hand`' skills/ptp-review-loop/SKILL.md
      grep -Fxc -e '- `should be covered by a test`, `add a regression test`, `test required`, `needs a test`' skills/ptp-review-loop/SKILL.md
      grep -Fxc -e 'A finding that names a concrete code or artifact defect **AND** additionally mentions a missing test stays in scope — the defect half is fixable. Only pure "check this by hand" / "add a test" suggestions with no associated defect pointer are filtered.' skills/ptp-review-loop/SKILL.md
      grep -Fxc -e 'Filtered findings do NOT count against convergence and do NOT trigger a fix pass.' skills/ptp-review-loop/SKILL.md
      ```

      Expected: `1` from each — the two vocabulary bullet lines, the pre-existing "defect + missing
      test" sentence, and the closing "Filtered findings" line are byte-identical to their
      pre-change text, so the pure "verify by hand" / "add a test" drop is textually intact and the
      carve-out was **added** rather than substituted for anything. A `0` from any of the four means
      that line was altered — restore it verbatim. Do **not** substitute a whole-file
      `git diff` assertion here: sibling slice `0053_03` also edits this file on the shared epic
      branch, so a non-empty diff is not evidence about this slice.

- [x] **5.3** Cross-reference integrity. Run
      `grep -n "(c1)" skills/ptp-review-loop/SKILL.md` and confirm every pre-existing reference to
      `(c1)` (the ordering note above the sub-filters, the `(c2)` partition line, and the fix-pass
      sub-numbering precedent note) still resolves to the same step — i.e. the step was amended in
      place and not renumbered.

- [x] **5.4** Re-run `npx -y openspec validate 0053_02_manual-finding-filter-carveout --strict` as the
      final gate and confirm exit 0.
