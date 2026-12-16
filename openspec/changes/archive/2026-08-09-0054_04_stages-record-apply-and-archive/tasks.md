# Tasks — 0054_04_stages-record-apply-and-archive

**Prerequisite:** `0054_02_rename-review-markers-to-stages` must already be applied — every task below
assumes the durable marker folder is `openspec/changes/<id>/stages/`. Before starting, confirm it with
`rg -n "changes/<id>/stages/|stages/code\.json" skills/ptp-review-loop/SKILL.md` returning at least one
hit; if it returns none, stop and report that the dependency has not landed rather than editing anything.

Every verification below is a command the implementing agent runs and reads the result of. Run commands
from the repo root `E:\git\AlmogMaayan\ptp`.

## 1. Stage vocabulary reference block (single source for the edits that follow)

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md`, in the section that documents the marker family, add a
      short **Stage-record family** note stating that the four review kinds are members of a six-kind
      family whose full contract (the two lifecycle kinds `apply` / `archive`, the record shape, the
      tolerant read, and the non-deciding rule) lives in the `stage-records` capability, and that review
      behavior is unchanged. Do **not** restate the six-condition predicate.
      *Verify:* `rg -n "stage-records" skills/ptp-review-loop/SKILL.md` returns ≥ 1 hit and
      `rg -c "six-condition" skills/ptp-review-loop/SKILL.md` is unchanged from its pre-edit count
      (capture the count before editing).
- [x] 1.2 In the same note, state explicitly that no lifecycle stage record is an input to the
      code-review skip predicate and that no kind other than `code` carries `fingerprint` or `gateState`.
      *Verify:* `rg -n "apply\.json|archive\.json" skills/ptp-review-loop/SKILL.md` returns ≥ 1 hit and
      the surrounding text contains "non-deciding" (`rg -n "non-deciding" skills/ptp-review-loop/SKILL.md`).

## 2. Apply executor writes `stages/apply.json`

- [x] 2.1 In `agents/ptp-apply.md`, in the terminal-result section (around the
      `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` description), add a
      **Stage record** step: immediately before returning the JSON, write
      `openspec/changes/<change-id>/stages/apply.json` with `kind: "apply"`, `terminalState` equal to the
      `stageReached` value being returned, an ISO-8601 UTC `timestamp`, and the optional
      `tasksChecked` / `tasksTotal` / `validationPassed` / `writer: "ptp-apply-agent"` fields — using the
      atomic write-temp-then-rename protocol, creating `stages/` on demand, at **every** terminal state
      including `blocked` and `failed`, and treating a write failure as reported-but-non-fatal that never
      changes the returned `stageReached`.
      *Verify:* `rg -n "stages/apply\.json" agents/ptp-apply.md` returns ≥ 1 hit and
      `rg -n "blocked|failed" agents/ptp-apply.md` still shows the enum documented unchanged.
- [x] 2.2 In `commands/apply.md`, *Subagent responsibilities* step 5, add the same write with
      `writer: "ptp-apply-command"`, phrased as the direct-path counterpart of 2.1. Because this path
      returns no `stageReached` (step 5 says only "**Return** the terminal result", and the *Closing
      report* uses the relay vocabulary `completed / refused / needs-human-action`), also state the
      mapping from `design.md` §4.1 verbatim: `terminalState` is `completed` when every task is checked and
      validation passed, `blocked` when the run stopped needing something it could not do itself, `failed`
      when it ended in error — i.e. relay `completed` → `completed`, `refused` / `needs-human-action` →
      `blocked`, errored → `failed`. Do **not** add a new return value to `/ptp:apply` or change the relay.
      *Verify:* `rg -n "stages/apply\.json" commands/apply.md` returns ≥ 1 hit and
      `rg -n "completed.*blocked.*failed|blocked.*failed" commands/apply.md` returns ≥ 1 hit showing the
      mapping is documented; `rg -n "needs-human-action" commands/apply.md` still shows the relay
      vocabulary unchanged in the *Closing report*.
- [x] 2.3 In `skills/ptp-full-apply/SKILL.md`, near the existing "file I/O is impossible inside a workflow
      script" statement, add one sentence recording that the apply stage record is therefore written by
      the apply **agent**, not by the workflow, and that the halt gate keeps reading the returned
      `stageReached` rather than the file.
      *Verify:* `rg -n "stages/apply\.json" skills/ptp-full-apply/SKILL.md` returns ≥ 1 hit.
- [x] 2.4 Confirm no gate was introduced on the new file: `rg -n "stages/apply\.json" workflows/` returns
      **zero** hits, and `rg -n "stageReached" workflows/ptp-full-apply.js` still shows the halt gate
      reading the returned value.

## 3. Archive flow writes `stages/archive.json`

- [x] 3.1 In `commands/archive.md` step 6, after the `npx -y openspec archive <change-id> --yes` bullet
      and before the **Report** bullet, add a **Stage record** bullet: on success, resolve the archive
      location (from the CLI's report, else `openspec/changes/archive/<YYYY-MM-DD>-<change-id>`) and write
      `<location>/stages/archive.json` with `kind: "archive"`, `terminalState: "archived"`, an ISO-8601
      UTC `timestamp`, and — when known — `archivedTo` and `specsSynced` (defined by **outcome**: `true`
      when delta specs were synced into the main specs, `false` when none were — on this CLI path that is
      exactly the `--skip-specs` case), via the atomic write-temp-then-rename protocol. State that the write
      happens **only after success**, is **never** written to the pre-move folder, and that a resolution
      or write failure is reported and does not change the archive's terminal state.
      *Verify:* `rg -n "stages/archive\.json" commands/archive.md` returns ≥ 1 hit and
      `rg -n "only after|post-success|after the CLI reports success" commands/archive.md` returns ≥ 1 hit.
- [x] 3.2 Extend `commands/archive.md`'s manual-fallback bullet (the "Fallback if the CLI rejects the
      change" bullet, the non-CLI archive path) with the same post-move record write, so both archive paths
      behave identically. On this path `specsSynced` is `true` when delta specs were manually synced and
      `false` when the change had none — the fallback never runs the CLI, so it can never carry
      `--skip-specs`.
      *Verify:* `rg -c "stages/archive\.json" commands/archive.md` is ≥ 2 **and** the fallback bullet
      itself carries one of them — `rg -n -A 12 "Fallback if the CLI rejects" commands/archive.md | rg -c "stages/archive\.json"`
      is ≥ 1.
- [x] 3.3 In `skills/ptp-archive-and-deploy/SKILL.md` Phase A, add one sentence stating that Phase A
      inherits the `/ptp:archive` stage-record write unchanged and that the archive-convergence gate keys
      on the subagent's terminal state, never on the record.
      *Verify:* `rg -n "stages/archive\.json" skills/ptp-archive-and-deploy/SKILL.md` returns ≥ 1 hit.
- [x] 3.4 In `skills/ptp-archive-force/SKILL.md`, add one sentence that the force path writes the same
      post-success record and that the record carries no force-archive marker.
      *Verify:* `rg -n "stages/archive\.json" skills/ptp-archive-force/SKILL.md` returns ≥ 1 hit.

## 4. `/ptp:status` renders the fuller picture

- [x] 4.1 In `commands/status.md` Step B, add `stages/` to the inspected artifacts table (directory
      present?), leaving the existing rows untouched.
      *Verify:* `rg -n "^\| \`stages/\`" commands/status.md` returns 1 hit.
- [x] 4.2 In `commands/status.md` Step D, add two derivation rows — **code review** (from
      `stages/code.json`) and **archive** (from `stages/archive.json`) — each falling back to `unknown`.
      *Verify:* `rg -n "stages/code\.json|stages/archive\.json" commands/status.md` returns ≥ 2 hits.
- [x] 4.3 In `commands/status.md`, add a **Step D-stage** subsection defining the tolerant read verbatim
      per `design.md` §5: resolve to the recorded `terminalState` or to **unknown** (absent, unreadable,
      invalid JSON, missing/out-of-vocabulary `terminalState`, missing/mismatched `kind`); unknown is
      never an error and never blocks; an unusable **optional** field never causes unknown; unrecognized
      extra files in `stages/` are ignored.
      *Verify:* `rg -n "Step D-stage" commands/status.md` returns ≥ 1 hit and
      `rg -n "degrades? to \*\*unknown\*\*|resolves to \*\*unknown\*\*" commands/status.md` returns ≥ 1 hit.
- [x] 4.4 In `commands/status.md` Step F, change the rendered table from seven rows to nine, appending
      **code review** and **archive** in that order after **apply completed**, and update the sentence
      that says "exactly these seven rows" to "exactly these nine rows".
      *Verify:* `rg -n "seven rows" commands/status.md` returns **zero** hits and
      `rg -n "nine rows" commands/status.md` returns ≥ 1 hit.
- [x] 4.5 In `commands/status.md` Step D, add the apply-row note rule: the **apply** and **apply
      completed** cells stay derived from the checkbox tally, `stages/apply.json` may contribute only a
      Signal/Notes note, and the tally wins on disagreement.
      *Verify:* `rg -n "apply record:|tally wins" commands/status.md` returns ≥ 1 hit.
- [x] 4.6 Update `commands/status.md`'s *Hard rules*: permitted reads include `stages/<kind>.json`; the
      command creates, repairs, overwrites and deletes no stage record; the recommendation ladder
      consults no stage record; and `/ptp:status` neither renders nor acts on `fingerprint` / `gateState`.
      *Verify:* `rg -n "fingerprint" commands/status.md` returns ≥ 1 hit inside the Hard rules section and
      `rg -n "read-only" commands/status.md` still returns ≥ 1 hit.
- [x] 4.7 In `commands/status.md`, make the archive row reachable — without it the row always renders
      unknown, since the record only ever exists in the archived folder while Step A resolves only
      `openspec/changes/<id>/`. Two edits: (a) in Step D's archive derivation, read
      `openspec/changes/<id>/stages/archive.json` and, when absent, the archived copy at
      `openspec/changes/archive/<YYYY-MM-DD>-<id>/stages/archive.json`; (b) in Step A, add one clause — an
      explicit `<change-id>` with no active folder but a matching `openspec/changes/archive/*-<id>/`
      folder renders its table from that archived folder instead of the "no change folder yet" note.
      State that this is a directed per-id lookup only: the bare-`/ptp:status` active-change enumeration
      is unchanged and never sweeps in archived changes.
      *Verify:* `rg -n "changes/archive" commands/status.md` returns ≥ 2 hits (one in Step A, one in
      Step D) and `rg -n "no change folder yet" commands/status.md` still returns ≥ 1 hit.

- [x] 4.8 Confirm the Step E recommendation ladder is byte-for-byte unchanged — the heading test alone
      would miss an edited rung, so compare the whole section. **Before** any edit in section 4, capture it:
      `awk '/^#### Step E/,/^#### Step F/' commands/status.md > /tmp/stepE.before`. **After** the section-4
      edits, capture it again into `/tmp/stepE.after` with the same command and require
      `diff /tmp/stepE.before /tmp/stepE.after` to report **no differences**.

## 5. Non-deciding sweep

- [x] 5.1 Confirm no gate anywhere reads a lifecycle record. Sweep the **whole repo**, not a fixed four
      directories, so the sweep matches the proposal's "no file in the repo" success criterion:
      `rg -n "stages/(apply|archive)\.json" -g '!openspec/changes/**' .` and check by inspection
      of each hit that every occurrence is a **write**, a **render**, or a **statement that nothing gates
      on it** — no occurrence sits inside a skip, halt, refusal, or precondition rule. Record the hit list
      and that per-hit classification in this task's completion report (ptp never commits during apply, so
      it does not go in a commit message).
- [x] 5.2 Confirm `/ptp:backlog-continue`'s review skip is untouched:
      `rg -n "stages/code\.json" commands/backlog-continue.md skills/ptp-backlog-continue/SKILL.md`
      returns hits and `rg -n "stages/(apply|archive)\.json" commands/backlog-continue.md skills/ptp-backlog-continue/SKILL.md`
      returns **zero** hits.

## 6. Verification

- [x] 6.1 Run `npx -y openspec validate 0054_04_stages-record-apply-and-archive --strict` and confirm it
      passes.
- [x] 6.2 Run `npx -y openspec list --specs` and confirm `stage-records` is **not** yet listed (it becomes
      a capability only at archive time). For the no-capability-was-dropped half, compare against a real
      baseline rather than eyeballing one listing: `ls openspec/specs/` is the canonical set, and every
      name it contains must still appear in the `list --specs` output. (This slice edits no file under
      `openspec/specs/`, so the two sets must match exactly.)
- [x] 6.3 Confirm every Success-criteria grep from `proposal.md > Success criteria` holds: `stages/apply.json`
      documented in `agents/ptp-apply.md` and `commands/apply.md`; `stages/archive.json` documented in
      `commands/archive.md`; `nine rows` in `commands/status.md`; zero `stages/(apply|archive).json` hits
      in `workflows/`.
- [x] 6.4 Confirm no `.js` behavior changed. `git diff --stat` alone would miss staged and untracked
      files, so check all three: `git diff --stat HEAD -- workflows/ scripts/` shows **no** files (this
      covers staged *and* unstaged), and `git ls-files --others --exclude-standard workflows/ scripts/`
      returns **zero** lines (no new file was added under either directory).
