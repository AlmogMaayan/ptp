# Tasks — 0055_01_merge-to-master-dirty-recovery

Every verification below is a command the implementing agent runs and reads the result of. Run all
commands from the repo root `E:\git\AlmogMaayan\ptp`. Nothing here requires a human, a network call, a
real remote, or a `gh` session.

**Tooling note — read before running any verification.** The `rg` invocations below state *what to
match*; they are not the only way to run it. **`rg` is not guaranteed to be on PATH — it is absent in
this environment.** Run each check with whichever equivalent is available: the harness's
ripgrep-backed Grep tool (preferred — it maps `-n`, `-c`, `-A n`, `-i` and multiline directly),
`grep -nE` under Git Bash, or `Select-String` under PowerShell. A check counts as performed when its
**assertion** was evaluated against the real file, never when a particular binary was invoked. Two
quoting rules apply whenever you do shell out:

- **Single-quote any pattern containing a backtick.** In PowerShell a backtick inside double quotes is
  the escape character, and a backslash-backtick sequence ends up escaping the **closing quote**, which
  breaks the command outright rather than merely mis-matching; in Bash a bare backtick inside double
  quotes starts command substitution. Single quotes are literal in both shells.
- **Prefix a pattern that begins with `-` with a `--` separator**, as task 1.2 already does for
  `--untracked-files=all`.

**Before starting**, capture two baselines used by the "unchanged" assertions later:

- [x] 0.1 Record the exact pre-edit `deploy`-mode precondition-3 sentence so tasks 5.1 and 9.5 can prove
      it survived. Run `rg -N -A 1 "nothing to deploy" skills/ptp-deploy/SKILL.md` (`-N` = no line
      numbers, because later insertions shift them; `-A 1` because the protected sentence is wrapped).
      The file has **two** hits today — one in "Branch safety — special case" (~line 81, "…there is
      nothing to deploy from there.") and one in precondition 3 (~line 96). The precondition-3 one is
      the sentence task 5.1 must leave byte-for-byte unchanged:
      *nothing to deploy — you are on the base branch. Run /ptp:deploy from the feature branch that
      holds the change.* **It is wrapped across two physical lines (~96–97), and line 97 also carries
      the opening of the `merge-only` arm** ("…holds the change." In `merge-only`). So capture the whole
      quoted **sentence** across both physical lines, not just the `rg`-matched line — and note that
      task 5.1 must rewrite merge-only text that shares a line with the sentence it may not touch.
      *Verify:* the command returns exactly 2 matched hits, and the precondition-3 sentence is recorded
      verbatim across both of its physical lines.
- [x] 0.2 Confirm the out-of-scope files are currently clean so task 9.4's untouched-check is
      meaningful. For the three **tracked** ones:
      `git status --porcelain -- workflows/ptp-branch-prep.js skills/ptp-run-at-model/SKILL.md
      skills/ptp-archive-and-deploy/SKILL.md`. `openspec/specs/run-at-model/spec.md` is **gitignored**
      in this repo (`.gitignore` line 24; `git ls-files openspec` returns nothing), so no `git status`
      / `git diff` pathspec can ever report it — capture a content hash for it instead
      (`sha256sum openspec/specs/run-at-model/spec.md`, or PowerShell `Get-FileHash -Algorithm SHA256`).
      *Verify:* the `git status` command prints nothing, and the hash is recorded for task 9.4.

## 1. `commands/merge-to-master.md` — step 1 becomes classify-then-recover

- [x] 1.1 Rewrite step 1's precondition list so the order is: (a) `gh` authenticated (`gh auth status`)
      — else **STOP** with install/`gh auth login` guidance; (b) `base` = `git rev-parse --abbrev-ref
      HEAD`; (c) if `base` is not `master`/`main`, proceed unchanged. State explicitly that `gh` is
      checked **first** because it is the only remaining guaranteed abort, so a doomed run never leaves a
      throwaway branch.
      *Verify:* in `commands/merge-to-master.md`, the first `gh auth status` hit sits at a **lower line
      number than both** (i) the first `git rev-parse --abbrev-ref HEAD` hit **and** (ii) the first
      `git status --porcelain --untracked-files=all` hit. Checking only against the classification is
      not enough — the classification already follows the branch check, so an implementation that kept
      today's branch-check-first ordering would pass that half while violating the rule this task
      exists to enforce.
- [x] 1.2 **Before editing**, record the existing clean-tree STOP message verbatim — today it is the
      parenthetical *nothing to merge from the base branch; run from the feature branch* in step 1, and
      it is **line-wrapped** between "run" and "from", so capture it as a normalized single-space
      string, not as one physical line. Then, in step 1, add the tree classification for the
      base-branch case: run `git status --porcelain --untracked-files=all` at the repo top level.
      **Empty ⇒ STOP**, reusing that recorded message **verbatim**. Note in one sentence that ignored
      paths are deliberately excluded because the set matched is exactly what the pipeline's
      `git add -A` would stage.
      *Verify:* the clean-tree STOP in the edited file, with runs of whitespace normalized to single
      spaces, is **byte-identical** to the recorded baseline — a substring hit on "nothing to merge from
      the base branch" is **not** sufficient, since Goal 2 and Success criterion 2 both say *verbatim*
      and a substring check would pass on altered trailing guidance. Also
      `rg -n -- "--untracked-files=all" commands/merge-to-master.md` returns ≥ 1 hit.
- [x] 1.3 In step 1, add the dirty branch: derive the feature-branch name per `ptp-branch-guard`'s
      "Branch naming" **case 4** (reference it; do not restate the three sub-rules here), then run the
      `ptp-workflow-cache-heal` step via the Bash tool, then launch
      `Workflow({ name: 'ptp:ptp-branch-prep', args: { branch, base, description } })` **in the outer
      session** and wait for it. State the reason it cannot live in the spawned subagent: one-level Agent
      nesting means a subagent cannot launch a Workflow.
      *Verify:* read step 1's **dirty-tree branch** and confirm the three appear there in this order:
      the `git status --porcelain --untracked-files=all` classification, then `ptp-workflow-cache-heal`,
      then the `Workflow({ name: 'ptp:ptp-branch-prep' … })` call. Bound the check to that subsection —
      comparing first occurrences anywhere in the file would pass on a stray earlier mention (task 2.1
      also names `ptp-branch-prep` in the Branch-safety section) and would not prove the heal sits on
      the recovery path at all. The order is load-bearing: the CRLF self-heal must run before **any**
      `Workflow({ name })` call.
- [x] 1.4 In step 1, add the gate as a closed four-condition rule: continue **only if** the return is
      non-null, has no `error`, has `onBranch === true`, and is **not** (`stashed === true` **and**
      `stashRestored !== true`). Any other outcome is a hard **STOP** that writes nothing and spawns
      nothing, surfacing `branch`, `onBranch`, `stashed`, `stashRestored`, and `notes`/`error`.
      *Verify:* mere presence of the field names is **not** sufficient — `onBranch`, `stashRestored`,
      and `error` would each appear even if the gate were written with the wrong predicate. Read the
      gate paragraph and assert all four of:
      (a) all four conditions are stated — non-null, no `error` key, `onBranch === true`, and the
      compound stash clause;
      (b) the fourth clause is the **conjunctive** form — `stashed === true` **and** `stashRestored !==
      true` — and **not** a bare unconditional `stashRestored !== true` (which would STOP a clean prep
      that omits the optional key) nor `stashRestored === false` (which would fall through when the key
      is absent). Confirm by inspection that every occurrence of `stashRestored` in the gate is
      predicated on `stashed`;
      (c) the failure branch is a **hard STOP** that "writes nothing" and "spawns nothing" — grep for
      `STOP`, and for wording to that effect, within the same gate paragraph;
      (d) the STOP surfaces `branch`, `onBranch`, `stashed`, `stashRestored`, and `notes`/`error`.
- [x] 1.5 Immediately after the gate, add one sentence naming why it is stricter than
      `ptp-branch-guard`'s general "surface a stash-pop conflict" wording: the pipeline's next action is
      `git add -A` + `git commit`, which would stage and ship conflict markers or commit onto the base
      branch.
      *Verify:* `rg -n "git add -A" commands/merge-to-master.md` returns ≥ 1 hit.
- [x] 1.6 Delete the now-false sentence "this outer step is the abort-precondition only — no
      `ptp-branch-prep` workflow runs in the outer session", replacing it with the conditional statement
      (prep runs only on a dirty base branch).
      *Verify:* `rg -n "abort-precondition only" commands/merge-to-master.md` returns **0** hits.
- [x] 1.7 Add one sentence to step 3's `completed` relay bullet requiring the report to disclose that the
      work was recovered from the base branch, naming the derived branch and the paths that were moved.
      *Verify:* `rg -n "recovered" commands/merge-to-master.md` returns ≥ 1 hit.

## 2. `commands/merge-to-master.md` — the two prose statements of the old rule

- [x] 2.1 In the "Branch safety — special case" section, replace "**refuses to run on `master`/`main`**
      (there is nothing to merge from the base branch)" with the conditional form: refuses on a **clean**
      base branch; on a **dirty** one it recovers via `ptp-branch-prep` before the pipeline. Keep the
      "inverse of `/ptp:master`" framing and the existing "no `ptp/deploy-fix-*` branches" sentence, and
      point at `ptp-branch-guard` as the owner of the exemption rationale.
      *Verify:* `rg -n "clean" commands/merge-to-master.md` returns ≥ 1 hit inside that section, and
      `rg -c "refuses to run on" commands/merge-to-master.md` is ≤ its pre-edit count.
- [x] 2.2 In "Hard rules", rewrite the first bullet to "Operates on the **current feature branch**;
      refuses on a **clean** `master`/`main` and recovers a **dirty** one onto a fresh feature branch
      before committing."
      *Verify:* `rg -n "recovers a" commands/merge-to-master.md` returns ≥ 1 hit.
- [x] 2.3 Update the command's YAML `description` front-matter line so it no longer says "Refuses to run
      on master/main" without qualification — replace that clause with the conditional form (refuses on a
      clean `master`/`main`, recovers a dirty one). Keep the rest of the description intact; it is what
      the plugin surfaces for command selection.
      *Verify:* three assertions, in order — (a) `rg -c "^description:" commands/merge-to-master.md`
      returns exactly **1** (the line still exists; deleting it must not count as a pass); (b) that line
      does **not** contain the unqualified "Refuses to run on master/main"; and (c) that line **does**
      state the conditional behavior (it mentions a clean base branch and the dirty-branch recovery).
      A bare "the filtered pipeline counts 0" check passes when the `description:` line is gone.

## 3. `skills/ptp-branch-guard/SKILL.md` — split the exception paragraph

- [x] 3.1 Replace the single "Deliberate ship-from-a-feature-branch exception — `/ptp:deploy`,
      `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master`" paragraph with a paragraph titled for an
      **unconditional** exemption naming only `/ptp:deploy` and `/ptp:deploy-pr-approved`, preserving
      today's rationale ("pointless… or harmful") and the `ptp/deploy-fix-*` sentence.
      *Verify:* `rg -n "Deliberate ship-from-a-feature-branch exception" skills/ptp-branch-guard/SKILL.md`
      no longer lists `/ptp:merge-to-master` on the same heading line
      (`rg -n "exception — .*merge-to-master" skills/ptp-branch-guard/SKILL.md` returns 0 hits).
- [x] 3.2 Add a second, adjacent paragraph for `/ptp:merge-to-master`'s **conditional** exemption:
      exempt on a **clean** base branch (the STOP is intended, the guard would be harmful); **not**
      exempt on a **dirty** one, where it launches `ptp-branch-prep` from the outer session and gates on
      the result. State explicitly that "running the guard would be pointless or harmful" is no longer
      true for this command in the dirty case. Cross-reference naming case 4 and the four-condition gate,
      and keep the note that it has no deploy phase and cuts no `ptp/deploy-fix-*` branches.
      *Verify:* `rg -n "merge-to-master" skills/ptp-branch-guard/SKILL.md` shows the command in its own
      paragraph, and `rg -n "conditional" skills/ptp-branch-guard/SKILL.md` returns ≥ 1 hit.
- [x] 3.3 Add one sentence stating that `/ptp:merge-to-master` is deliberately **not** added to the "Run
      the guard — write-capable" list, because that list means an unconditional preamble whereas this
      command invokes the prep conditionally from its own step 1.
      *Verify:* `rg -n -A 2 "Run the guard — write-capable" skills/ptp-branch-guard/SKILL.md |
      rg -c "merge-to-master"` returns **0**. The check must read the command **list**, which sits on a
      different line from the "write-capable" heading — piping only lines that themselves contain
      `write-capable` would never see the list and would pass vacuously.
      That negative check alone is **not sufficient**: the list omits `merge-to-master` today, so it
      passes before this task is done. Pair it with a **scoped positive** assertion — inside the new
      `/ptp:merge-to-master` conditional-exemption paragraph from task 3.2 (not merely somewhere in the
      file), the added sentence must state **both** halves: that the list means an **unconditional
      preamble**, and that this command instead invokes the prep **conditionally from its own step 1**.
      A bare `rg -n "unconditional preamble"` hit anywhere in the file does not establish either the
      location or the second half.

## 4. `skills/ptp-branch-guard/SKILL.md` — branch-naming case 4

- [x] 4.1 In "Branch naming (decide from context)", append a fourth numbered case: **a no-argument
      command deriving from the dirty tree** (e.g. `/ptp:merge-to-master` recovering a dirty base
      branch), with the three sub-rules — exactly one `openspec/changes/<change-id>/` prefix ⇒
      `ptp/<change-id>`; several change folders sharing one epic ⇒ `ptp/epic-XXXX`; otherwise a
      ≤5-kebab-word summary of the changed paths.
      *Verify:* `rg -n "epic-XXXX" skills/ptp-branch-guard/SKILL.md` returns ≥ 2 hits (existing case 2
      plus the new case 4) and `rg -n "no-argument" skills/ptp-branch-guard/SKILL.md` returns ≥ 1 hit.
- [x] 4.2 Under case 4, add the path-normalization rules: read the paths from
      `git status --porcelain --untracked-files=all` run at the repo top level (git prints status paths
      relative to the cwd), take the **destination** of a rename entry (`R  <old> -> <new>`), and unquote
      `"…"`-wrapped paths. State that the existing lowercase-kebab / single-`ptp/`-segment constraint
      applies.
      *Verify:* `rg -n "show-toplevel|top level" skills/ptp-branch-guard/SKILL.md` returns ≥ 1 hit and
      `rg -n "rename" skills/ptp-branch-guard/SKILL.md` returns ≥ 1 hit.
- [x] 4.3 Add one sentence noting that the two `openspec/changes/` sub-rules fire only where `openspec/`
      is tracked, and that in a repo which gitignores it the ≤5-kebab-word fallback is the live rule — so
      a reader is not surprised when the precise rules never trigger.
      *Verify:* `rg -n "gitignore" skills/ptp-branch-guard/SKILL.md` returns ≥ 1 hit.

## 5. `skills/ptp-deploy/SKILL.md` — precondition 3, mode-scoped

- [x] 5.1 Split precondition 3 into two arms. Leave the `deploy`-mode sentence **byte-for-byte
      unchanged** (the text captured in task 0.1). Add a `merge-only` arm: it still STOPs on the base
      branch, but the reason is that the **outer session's** dirty-tree recovery did not run or did not
      pass its gate — and this skill cannot repair it, because a subagent cannot launch
      `ptp-branch-prep` (one-level Agent nesting). Replace the old merge-only "run
      `/ptp:merge-to-master` from the feature branch that holds the change" advice, which is now
      misleading.
      *Verify:* `rg -N -A 1 "nothing to deploy" skills/ptp-deploy/SKILL.md` still emits the
      precondition-3 sentence byte-identical to the 0.1 capture **through its closing quote after
      "holds the change."** — the merge-only rewrite shares that physical line, so checking only the
      `rg`-matched line would miss a mangled tail. Compare the **text**, not line numbers. Also
      `rg -n "outer session" skills/ptp-deploy/SKILL.md` returns ≥ 1 hit inside the preconditions
      section.
- [x] 5.2 Confirm the change is scoped by **mode**, not by command name, so `/ptp:archive-and-deploy`
      (which drives this skill in `deploy` mode) is exempt structurally.
      *Verify:* `rg -c "archive-and-deploy" skills/ptp-deploy/SKILL.md` finds **no match** (`rg` exits 1
      with no output). This is an **absolute** check, not a before/after comparison: the skill names that
      command **zero** times today, and this change must introduce no command-name list — so no baseline
      capture is needed and none can be gamed by capturing it after the edit. Additionally
      `rg -n "merge-only" skills/ptp-deploy/SKILL.md` shows the new precondition-3 arm keyed on the
      **mode** (`mode == merge-only`), not on a command name.

## 6. `skills/ptp-deploy/SKILL.md` — branch-safety section and hard rule

- [x] 6.1 In "Branch safety — special case (the inverse of ptp-master)", add one sentence: in
      `merge-only` mode the base-branch refusal covers the **clean-tree** case, the dirty-tree case being
      recovered upstream in the outer session; the rationale is owned by `ptp-branch-guard`.
      *Verify:* `rg -n "merge-only" skills/ptp-deploy/SKILL.md` returns ≥ 1 hit within the Branch-safety
      section.
- [x] 6.2 In "Hard rules", qualify "**Never run on the base branch (`master`/`main`).**" with the same
      mode distinction, keeping the `deploy`-mode statement absolute.
      *Verify:* `rg -n "Never run on the base branch" skills/ptp-deploy/SKILL.md` returns ≥ 1 hit and the
      following two lines mention `merge-only`.

## 7. `README.md` — the ship-table row

- [x] 7.1 Rewrite the `/ptp:merge-to-master` row so it no longer relies on "Same as `/ptp:deploy`" to
      carry the refusal: state that it runs the same pipeline minus the deploy workflow step, refuses on
      a **clean** `master`/`main`, and recovers a **dirty** one onto a fresh feature branch first.
      *Verify:* `rg -n "merge-to-master" README.md | rg -c "clean"` returns ≥ 1.
- [x] 7.2 Leave the `/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:archive-and-deploy`, and
      `/ptp:deploy-master` rows untouched.
      *Verify:* `git diff -U0 -- README.md | rg "^[+-][^+-]"` emits exactly two content lines — the
      removed and the added `/ptp:merge-to-master` row — and neither is a `/ptp:deploy`,
      `/ptp:deploy-pr-approved`, `/ptp:archive-and-deploy`, or `/ptp:deploy-master` **row**. Do **not**
      grep the whole diff for the bare string `ptp:deploy`: the removed merge-to-master row reads
      "Same as `/ptp:deploy` without the deploy workflow step", so such a count can never return 0.

## 8. Spec delta sanity

- [x] 8.1 Confirm `openspec/changes/0055_01_merge-to-master-dirty-recovery/specs/deploy/spec.md` contains
      a single top-level `## MODIFIED Requirements` heading and exactly the three requirement headings
      "Refuses to run on the base branch", "Merge-to-master ship variant without the deploy action", and
      "Deploy trio runs at a deterministic model via run-at-model". Each heading must match the
      corresponding heading in `openspec/specs/deploy/spec.md` **byte-for-byte**, or the archive step
      will not resolve the MODIFIED requirement onto an existing one.
      *Verify:* against `openspec/changes/0055_01_merge-to-master-dirty-recovery/specs/deploy/spec.md` —
      (a) `rg -c "^## MODIFIED Requirements$"` returns **1** and `rg -c "^## "` returns **1** (no other
      top-level delta section); (b) `rg -c "^### Requirement:"` returns **3**; and (c) each of the three
      exact headings is present, e.g. `rg -n "^### Requirement: (Refuses to run on the base branch|Merge-to-master ship variant without the deploy action|Deploy trio runs at a deterministic model via run-at-model)$"`
      returns **3** hits. A bare count of `### Requirement:` would pass with three unrelated names.
- [x] 8.2 Confirm **each** of the three requirements carries at least one `#### Scenario:` block, and that
      the dirty-recovery, prep-failure, stash-pop-conflict, clean-tree, and unauthenticated-`gh`
      scenarios are all present by name.
      *Verify:* against the same delta file — (a) read the file and confirm at least one
      `#### Scenario:` appears **between** each `### Requirement:` heading and the next (a global count
      cannot distinguish three requirements with one scenario each from one requirement with six); and
      (b) `rg -n "^#### Scenario: (merge-to-master invoked on a clean master|merge-to-master recovers a dirty master|merge-to-master STOPs when the branch prep fails|merge-to-master STOPs on a stash-pop conflict|gh is unauthenticated on a dirty base branch)$"`
      returns **5** hits.

## 9. Final verification

- [x] 9.1 Run `npx -y openspec validate 0055_01_merge-to-master-dirty-recovery --strict`.
      *Verify:* exit code 0 with no reported errors.
- [x] 9.2 Re-run the grep suite for **success criterion 2** (the `commands/merge-to-master.md` half —
      criteria 1, 3, 4, 5 and 6 are covered by tasks 9.1, 3.x/4.x, 9.5, 7.1 and 9.4 respectively), in
      one pass:
      `rg -n "nothing to merge from the base branch|ptp-workflow-cache-heal|ptp:ptp-branch-prep|onBranch|stashRestored" commands/merge-to-master.md`
      plus `rg -n -- "--untracked-files=all" commands/merge-to-master.md` (separate, because the pattern
      begins with `-`).
      *Verify:* every one of the six patterns has at least one hit; the clean-tree STOP still matches the
      task-1.2 baseline verbatim; and, **within step 1's dirty-tree branch**, `ptp-workflow-cache-heal`
      precedes the `ptp:ptp-branch-prep` Workflow call — checked in that subsection, not by whole-file
      first-occurrence.
- [x] 9.3 Assert no stale unconditional refusal survives anywhere. The claim is stated **seven** ways
      across these files today and one of them is **line-wrapped**, so search multiline and across the
      phrasing variants rather than for one exact string. The pattern contains backticks, so it **must**
      be single-quoted (see the Tooling note above):

      ```
      rg -n -U '[Rr]efuses? (to run )?on\s+(the base branch \()?\s*`?master`?/`?main`?' \
         commands/merge-to-master.md README.md skills/ptp-deploy/SKILL.md skills/ptp-branch-guard/SKILL.md
      ```

      Two pattern details are load-bearing. `-U` is required: `commands/merge-to-master.md`'s "Branch
      safety" statement breaks the line between "refuses to run on" and the backticked `master`/`main`,
      so a single-line pattern misses it entirely. And the backticks must be **optional** (`` `? ``):
      the command's YAML front-matter states the claim **unbackticked** as "Refuses to run on
      master/main", which is precisely the instance task 2.3 exists to remove — a backtick-requiring
      pattern would report that stale claim as absent. Third, the whitespace after `on` must be
      `\s+`, not a literal space: the wrapped instance breaks the line immediately after `on`, so a
      literal space makes `-U` useless against the very instance it was added for. The widened
      pattern finds **seven** statements of the rule across these four files today.
      *Verify:* every remaining hit is **qualified** — it belongs to `/ptp:deploy`,
      `/ptp:deploy-pr-approved`, or `/ptp:archive-and-deploy` (which keep the unconditional refusal by
      design, including the untouched README rows), or it sits within two lines of the word `clean`.
      **No** hit states `/ptp:merge-to-master`'s refusal unconditionally. Read each hit — do not judge
      by count alone.
- [x] 9.4 Assert the out-of-scope files are untouched. The three **tracked** ones:
      `git diff --quiet -- workflows/ptp-branch-prep.js skills/ptp-run-at-model/SKILL.md
      skills/ptp-archive-and-deploy/SKILL.md`. The **gitignored** one — re-hash
      `openspec/specs/run-at-model/spec.md` and compare against the baseline captured in task 0.2,
      because `git diff --quiet` over a gitignored path exits 0 whether or not the file was edited and
      therefore proves nothing.
      *Verify:* the `git diff --quiet` exits 0 **and** the re-hash equals the 0.2 baseline.
- [x] 9.5 Re-run `rg -N -A 1 "nothing to deploy" skills/ptp-deploy/SKILL.md` and compare the emitted
      text against what task 0.1 captured. Compare **text only**: tasks 5.1 and 6.1 insert lines into
      this file, so the precondition-3 sentence's line number necessarily shifts and an `rg -n`
      comparison would fail even when the sentence is byte-identical.
      *Verify:* the precondition-3 `deploy`-mode sentence is byte-for-byte unchanged across **both** of
      its physical lines, through the closing quote after "holds the change." — and the Branch-safety
      hit is unchanged too.
