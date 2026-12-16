# Tasks — 0050_02_pre-dispatch-body-presence-guard

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`) syntax
> for tracking. Source of truth: `proposal.md`, `design.md`, and `specs/` in this folder. `design.md`
> holds the **exact prose** to insert — transcribe it, do not re-derive it.

**Goal:** add a **sixth** emission obligation to `ptp-backlog-write`'s one normative obligation set — a
fail-closed **pre-dispatch presence-and-integrity guard** on every composed body/title value — place it so
it contradicts none of the existing pre-dispatch machinery, and update the transport contract's
by-reference citation so its count and its *no per-route addition* rule stay true.

**Architecture:** prose only. Two files carry the whole change:
`E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` (the obligation and its exegesis) and
`E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md` (the citation and the passthrough subject
rule). The two spec deltas in `specs/` record the contract and are synced by `/ptp:archive`, **not** by
these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework**, so every task's
verification cycle is a `grep` / `Read` assertion, and the final task runs the whole set plus
`npx -y openspec validate --strict` plus a structured manual read-through. Run every command from the
repository root, `E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only the two files named above. **Never** edit
  `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Never edit anything under `openspec/changes/archive/`.** Those folders are frozen history. Three
  archived folders contain stale copies of the *five obligations* phrasing; they stay stale, by design.
- **Prose only.** No JavaScript, no workflow script, no executable gate, no configuration edit.
- **Anchor every edit on a quoted sentence, never on a line number.** The sibling slice
  `0050_01_retire-temp-file-body-admission` edits **both** of these files concurrently. Line numbers cited
  in this folder are orientation only; **re-read the live file before every edit**.
- **Obligation 6 names no construction form.** No heredoc, no temp file, no substitution, no shell. It
  must bind whatever forms survive `0050_01`.
- **Obligations 1–5 are frozen** — unchanged in wording and in numbering. Nothing renumbers them.
- **Nothing new is added to any enumeration.** The six outcomes, the six terminal verdicts, the three write
  stages, the five carriers, the two pre-write-check categories, the four buckets of *Why there is no
  third check*, and the journal's five columns are all **frozen in number, name and meaning**.
- **Never restate an inherited contract.** The schema, the non-empty `title`, the field mapping, the
  validator, the transition table and the recovery machinery are `ptp-backlog`'s. The transport's argument
  construction, exit-code classification, output parsing and stderr surface are
  `ptp-github-projects-gh`'s. Cite, never copy.
- **Do not touch the read path, the preflight, the status-write machinery, or any `commands/` file.**

---

## Task 1 — Add obligation 6 to the one normative home

**Files:**
- Modify: `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` — §*The composed body's emission
  obligations* (orientation: around lines 646–686)

**Interfaces:**
- Consumes: nothing.
- Produces: the numbered obligation **6** that tasks 2, 3, 4 and 6 cite, and the phrase **"Six
  obligations, and all six bind together"** that task 3's `grep` asserts.

- [x] **Step 1: Read the live section end to end.** `Read` `skills/ptp-backlog-write/SKILL.md` from the
      heading `### The composed body's emission obligations` through to the next `---` separator. Confirm
      the list header still reads `**Five obligations, and all five bind together:**` and that item 5 still
      ends `…rather than truncate or re-encode.` If either has already moved under `0050_01`, adapt the
      anchor and continue — do **not** revert the sibling's edit.

- [x] **Step 2: Change the list header.** Replace

      `**Five obligations, and all five bind together:**`

      with

      `**Six obligations, and all six bind together:**`

- [x] **Step 3: Append obligation 6.** Immediately after numbered item 5, insert **verbatim** the item 6
      block from `design.md` §*Edit 1 — 1b*. It begins
      `6. **immediately before the dispatch that carries it, the composed value SHALL be verified to be the`
      and ends `…SHALL NEVER be treated as an intentionally empty one.**`

- [x] **Step 4: Verify.**

```bash
grep -n "Six obligations, and all six bind together" skills/ptp-backlog-write/SKILL.md
grep -n "SHALL NEVER be treated as an intentionally empty one" skills/ptp-backlog-write/SKILL.md
grep -c "Five obligations" skills/ptp-backlog-write/SKILL.md   # expect 0
```

      Expected: the first two print exactly one line each; the third prints `0`.

- [x] **Step 5: Verify the byte-match limb landed unconditional.** Read item 6 back and confirm that
      **byte-identical to what was composed** is stated **without** being conditioned on a non-empty
      value having been composed — the non-empty limb is a **consequence** of that byte match, never a
      gate on it. A conditional byte match would leave a composed-**empty** value guarded by presence
      alone, so a clobbered-to-non-empty value would dispatch. See `design.md` §*Edit 1 — 1b*.

- [x] **Step 6: Verify no construction form leaked into obligation 6.** Read item 6 back and confirm it
      contains none of the words `heredoc`, `temp`, `file`, `substitution`, `shell`. If any appears, the
      obligation is not form-agnostic — rewrite it from `design.md` rather than editing around it.

---

## Task 2 — Add the supporting subsection that places the guard

**Files:**
- Modify: `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` — same section, after the paragraph
  beginning `**The realization is the transport's, not this contract's.**`

**Interfaces:**
- Consumes: obligation 6 from task 1.
- Produces: the heading `#### Obligation 6 — the presence guard, and where it sits`, which task 6's
  read-through checklist walks.

- [x] **Step 1: Update the realization paragraph's citation.** Inside the paragraph beginning
      `**The realization is the transport's, not this contract's.**`, change `obligations 1–5 still bind`
      to `obligations 1–6 still bind`. Use the en dash `–` exactly as the file already does.
      **Change only that clause.** The same paragraph's earlier `the form that satisfies 1–5 is a
      single-quoted heredoc inside a command substitution` **stays `1–5`** — a construction form cannot
      satisfy obligation 6, which is a verification performed at dispatch rather than a property of a
      quoting form, and promoting it would assert that the right heredoc discharges the guard. See
      `design.md` §*Edit 1 — 1c*.

- [x] **Step 2: Insert the subsection.** Immediately **after** that paragraph, insert **verbatim** the
      whole `#### Obligation 6 — the presence guard, and where it sits` block from `design.md`
      §*Edit 1 — 1d*. It runs from `**What obligation 6 adds that 1–5 did not is a SUBJECT, not more
      rigour.**` through to `…exactly as the two fail-closed route/address leaves add none.`

- [x] **Step 3: Verify the placement claims are all present.**

```bash
grep -n "Obligation 6 — the presence guard, and where it sits" skills/ptp-backlog-write/SKILL.md
grep -n "obligations 1–6 still bind" skills/ptp-backlog-write/SKILL.md
grep -n "not a third check in the sense" skills/ptp-backlog-write/SKILL.md
grep -n "DISJOINT BY TRIGGER" skills/ptp-backlog-write/SKILL.md
grep -n "runBaseline\` clear is untouched" skills/ptp-backlog-write/SKILL.md
grep -n "empty composed TITLE always refuses" skills/ptp-backlog-write/SKILL.md
```

      Expected: one line each.

- [x] **Step 4: Verify nothing was added to a frozen enumeration.** Confirm by reading that the inserted
      block introduces **no** new outcome name, verdict name, stage name, carrier, journal column, or
      pre-write-check category — it only **cites** the existing `not-dispatched`, `refused` and
      `uncommitted-partial`. Then:

```bash
grep -c "The six outcomes" skills/ptp-backlog-write/SKILL.md
grep -n "^| \`unresolved\` |" skills/ptp-backlog-write/SKILL.md
```

      Expected: unchanged from before the edit — the outcome table is untouched.

---

## Task 3 — Update the transport contract's count citation

**Files:**
- Modify: `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md` — rule **3a** heading paragraph
  (orientation: around lines 1125–1132)

**Interfaces:**
- Consumes: the obligation count established by task 1.
- Produces: the corrected by-reference citation that task 6 asserts against task 1's count.

- [x] **Step 1: Read rule 3a in full**, from `**3a. The same body on a GraphQL variable argument` to the
      end of the numbered applications list. Note whether `0050_01` has already edited the carry-over
      paragraph near the end of the rule — leave any such edit alone.

- [x] **Step 2: Replace the heading paragraph** with the two-paragraph block from `design.md`
      §*Edit 2 — 2a*, **verbatim**. It changes `five` to `six`, restates the no-addition clause as
      `no obligation is added for either route beyond the six the home states`, and adds the paragraph
      beginning `**That last clause is a PER-ROUTE prohibition…**`.

- [x] **Step 3: Verify the citation is still by-reference and unrenumbered.** Confirm by reading that the
      rule still points at `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations*
      as the one normative home, and that **no obligation text is restated** in this file.

```bash
grep -n "six\*\* emission obligations" skills/ptp-github-projects-gh/SKILL.md
grep -n "one normative home" skills/ptp-github-projects-gh/SKILL.md
grep -c "five" skills/ptp-github-projects-gh/SKILL.md
```

      Expected: the first two print a line; for the third, inspect each remaining `five` hit and confirm
      **none** of them refers to the emission obligations (an unrelated *five carriers* or similar is
      fine).

- [x] **Step 4: Confirm no live citation still says five.**

```bash
grep -rn "five emission obligations\|Five obligations\|obligations 1–5" skills commands README.md openspec/specs
```

      Expected: **no output**. (Hits under `openspec/changes/archive/` are frozen history and are excluded
      from this search on purpose.)

---

## Task 4 — Add the passthrough value-subject rule to rule 3a

**Files:**
- Modify: `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md` — rule **3a**, the paragraph
  beginning `What this contract states is the **argv shape they bind to on the passthrough**:`

**Interfaces:**
- Consumes: obligation 6 from task 1.
- Produces: the `value portion after the first` clause that `specs/github-projects-gh/spec.md` and task 6
  both assert.

**Why this task exists, and why it is not cosmetic:** rule 3a currently says *"the whole `name=value` field
argument is the **one argument** those obligations govern."* Read over obligation 6, that makes the
argument `body=` — which is present and non-empty **as an argument** — satisfy a guard whose whole purpose
is to reject the **empty value** it carries. (*Empty*, not *absent*: the two are distinguished wherever
the obligations name a failed limb, and the element is non-empty exactly when its value is not.) Without
this task the guard **passes the incident**.

- [x] **Step 1: Replace the paragraph** with the block from `design.md` §*Edit 2 — 2b*, **verbatim**. The
      paragraph being replaced **does not end at `…unambiguous subject on this route.`** — it closes with
      `Three passthrough-specific **applications** follow. Each is an application of a rule that already
      exists; **none is a new obligation**.`, which introduces the numbered list immediately below it. The
      replacement block keeps the existing opening sentence intact, appends the qualification, the
      blockquoted rule and the `body=` worked example, and then **carries those two closing sentences
      through verbatim** as its final paragraph. Confirm after the edit that the numbered applications
      list is still introduced and that `none is a new obligation` still appears exactly once here.

- [x] **Step 2: Fix the cross-reference if the sibling renumbered the applications.** The inserted block
      cites *"a further application of the rule stated below as application 3 — a `name=value` argument's
      value is everything after the first `=`"*. Read the live applications list; if `0050_01` changed its
      numbering, keep the cross-reference pointing at that application **by its wording** and drop the
      number. Do **not** add the qualification to the numbered list — it is stated above the list so the
      list's count of three, which the paragraph's own closing sentences assert, does not change.

- [x] **Step 3: Verify.**

```bash
grep -n "VALUE PORTION AFTER THE FIRST" skills/ptp-github-projects-gh/SKILL.md
grep -n "non-empty argument whose VALUE is empty" skills/ptp-github-projects-gh/SKILL.md
grep -n "precisely the input it exists to reject" skills/ptp-github-projects-gh/SKILL.md
```

      Expected: one line each.

- [x] **Step 4: Verify it did not become a new obligation.** Confirm by reading that the inserted block
      describes itself as an **application** of an existing rule and **not** as an obligation, and that
      the *no obligation is added for either route* clause from task 3 is still present and still true.

---

## Task 5 — Confirm the spec deltas match the landed prose

**Files:**
- Read: `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/backlog/spec.md`
- Read: `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/github-projects-gh/spec.md`
- Read: `openspec/specs/backlog/spec.md`, `openspec/specs/github-projects-gh/spec.md`

**Interfaces:**
- Consumes: the landed prose from tasks 1–4.
- Produces: deltas that will archive cleanly.

**This task edits the deltas only if they have drifted from the landed prose.** The deltas were authored at
planning time; tasks 1–4 may have adapted an anchor under sibling pressure, and the delta must say what the
skill now says.

- [x] **Step 1: Check the `MODIFIED` base is still current.** Diff the requirement *A composed multi-line
      body reaches the transport as one intact argument* in this folder's `specs/backlog/spec.md` against
      the same requirement in `openspec/specs/backlog/spec.md`, ignoring the paragraphs this change adds.
      **If `0050_01` has already been archived** and changed that requirement, re-base the restatement onto
      its landed text — **never resurrect a sentence `0050_01` removed.** This is the single highest-value
      check in the task; a `MODIFIED` restatement silently reverts anything it omits.

- [x] **Step 2: Confirm the `github-projects-gh` delta is still `ADDED` and still non-colliding.** It must
      remain an **`## ADDED Requirements`** block introducing *An obligation whose subject is the composed
      value binds the value and not the whole argument*, and must **not** restate the shell-invocation
      requirement — that requirement is `0050_01`'s to modify. If a reviewer asks why this one is `ADDED`
      while the backlog one is `MODIFIED`, the answer is in `design.md` §*Edit 4*.

- [x] **Step 3: Confirm every landed claim has a spec sentence and vice versa.** Walk the five bullets in
      `design.md` §*Edit 3* against `specs/backlog/spec.md`, and the value-subject rule against
      `specs/github-projects-gh/spec.md`. Add nothing to the skills; if a claim is in a delta but not in
      the skill, that is a task-1/2/3/4 defect to fix there.

- [x] **Step 4: Verify.**

```bash
grep -n "^## \(ADDED\|MODIFIED\|REMOVED\|RENAMED\) Requirements" openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/*/spec.md
grep -c "^#### Scenario:" openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/backlog/spec.md
grep -c "^#### Scenario:" openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/github-projects-gh/spec.md
```

      Expected: `MODIFIED` for `backlog`, `ADDED` for `github-projects-gh`; `5` scenarios and `3`
      scenarios respectively.

---

## Task 6 — Verification pass, incident replay, and validate

**Files:**
- Read: both skill files, both delta files.
- Modify: only to fix a defect this task finds.

**Interfaces:**
- Consumes: everything above.
- Produces: the change's convergence evidence. Maps 1:1 onto `proposal.md` §*Success criteria*.

- [x] **Step 1: Run the validator.**

```bash
npx -y openspec validate 0050_02_pre-dispatch-body-presence-guard --strict
```

      Expected: passes. Fix any error **without changing direction** — a validator error here is a
      structural defect in a delta file, not a reason to redesign the guard.

- [x] **Step 2: Replay the incident against the amended text.** Read obligation 6 and its subsection, and
      walk this scenario explicitly, writing the answer to each limb before moving on: *a composed body was
      non-empty; a temp file written by one process was invisible to the process that read it; the
      substitution produced the empty string; that empty string was the `body` value of an `updateIssue`
      mutation.* Confirm the amended text yields: the **non-empty** limb fails **and** the **byte-match**
      limb fails — the empty string is **present**, so the **presence** limb is *not* the one that
      catches this, and a replay that says otherwise has mis-read the limbs; the guard **refuses before
      dispatch**; nothing is sent; **both** carriers' planned rows
      of that dispatch are `not-dispatched`; the verdict is `refused`; and the report names the **body**
      carrier and the failed limb as a **composition defect**. If any of the seven is not derivable from
      the landed text, the text is wrong — fix it in the skill.

- [x] **Step 3: Replay it once more on the passthrough spelling.** The mutation carried the body as
      `-f body="$(…)"`, so the argv element was `body=`. Confirm task 4's rule makes the guard's subject
      the **value portion**, so the element's non-empty `body=` prefix does **not** satisfy it. If it
      does, task 4 did not land.

- [x] **Step 4: Walk the non-contradiction checklist**, one line of written justification each:
      1. the **pre-dispatch snapshot** rule — is any decision's binding to the snapshot changed? (must be
         *no*: the guard consults no board state);
      2. the **pre-write field check** — did any field enter or leave its two categories? (must be *no*);
      3. **Why there is no third check** — do the four buckets still sum to the mapping's ten fields, and
         is `title` / `description` / `notes` still in the written-but-excluded bucket? (must be *yes*);
      4. the **compose read** — is it still *not a check*, and is its failure path still reported exactly
         once? (must be *yes*, on disjointness by trigger);
      5. the **joint title/body dispatch** — does the guard's halt reach **both** carriers' rows? (must be
         *yes*, at dispatch granularity);
      6. the **`--title` is required by `gh`** note — is it still true and still non-contradicted? (must be
         *yes*: it is create-scoped, the guard is route-wide);
      7. the **`runBaseline` clear** — is it still dispatchable? (must be *yes*: the body is not empty).

- [x] **Step 5: Re-run the verification pass over `gh` call sites** and confirm `proposal.md`'s table is
      still accurate:

```bash
grep -rn "gh api graphql\|item-create\|item-edit\|--body\|--title" --include=*.md skills commands | grep -v "^openspec/changes/archive"
```

      Expected: every hit is either inside `ptp-backlog-write` (covered by the guard), a **query** or a
      read call (no composed value), a by-reference mention, or `skills/ptp-deploy/SKILL.md`'s
      `gh pr create` (examined and excluded — see `proposal.md`). If a **new** mutating call site carrying
      a composed value has appeared, stop and report it rather than silently widening this change.

- [x] **Step 6: Cross-slice consistency read.** Read both edited skill files once more, end to end through
      the sections this change and `0050_01` both touch. Confirm: obligation 6 names no construction form;
      rule 3a's admitted-forms text and its obligations text do not contradict each other; and no sentence
      of `0050_01`'s was reverted. Report any contradiction rather than resolving it unilaterally — it is a
      cross-slice fact, not a local edit.

- [x] **Step 7: Confirm every success criterion in `proposal.md` is met**, criterion by criterion. Do not
      mark this task complete with an unmet criterion; a criterion that cannot be met is a finding to
      report.
