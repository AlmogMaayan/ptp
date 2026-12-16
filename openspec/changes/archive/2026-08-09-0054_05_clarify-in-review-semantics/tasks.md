# Tasks — 0054_05_clarify-in-review-semantics

Prose-only change. There is no package manifest and no test suite in this repository (`ls` shows
`agents/ commands/ openspec/ scripts/ skills/ workflows/ README.md LICENSE` only), so every verification
below is an `openspec validate` run or a `grep` assertion the implementing agent runs and reads itself.

**Never hand-edit `openspec/specs/**`.** The main specs are written by `/ptp:archive` from this change's
deltas under `openspec/changes/0054_05_clarify-in-review-semantics/specs/`. The two contradictory clauses
this change retires (`backlog`'s no-performer sentence and `backlog-continue`'s unconditional
`/ptp:review-full` step) are retired by the `## MODIFIED Requirements` sections of those deltas at archive
time — **not** by an edit an implementing agent makes to `openspec/specs/backlog/spec.md` or
`openspec/specs/backlog-continue/spec.md`. Tasks 2–4 therefore verify the deltas; they change no file.
The only files this change edits are the four non-spec ones: `skills/ptp-backlog/SKILL.md`, `README.md`,
`commands/backlog-continue.md`, and `skills/ptp-backlog-continue/SKILL.md`.

**Order is load-bearing between Task 1 and Tasks 5–6 only:** the owning skill must state the rule before
the README cites it, because `openspec/specs/plugin-docs/spec.md` forbids the README from introducing an
obligation its owner does not state. Tasks 2, 3, 4, 7 are independent of that ordering.

**Line numbers are advisory** — they are from the working tree at planning time. Match on the quoted
text, not on the number. If a line already reads as the task's end state (a sibling slice got there
first), the task's assertion still passes; record that and move on.

---

## Task 0 — Record the pre-change baseline

Files: none — this task only reads and records. Run it **before** Task 1 edits anything.

Task 8's footprint assertions are differential, not absolute: this branch may already carry unrelated
working-tree changes (sibling slices `0054_01`–`0054_04` are planned concurrently), so "`git diff --stat`
shows exactly four files" is only meaningful relative to what was already dirty.

- [x] Record the SHA-256 of each of the three main specs, and keep the values for Task 8:
      `sha256sum openspec/specs/backlog/spec.md openspec/specs/backlog-continue/spec.md
      openspec/specs/plugin-docs/spec.md`.
      Recorded (2026-08-08):
      `backlog/spec.md` = `4f537435f55ff9ec9aaab4489968e5d90781aeab6b20bc2ee62becf88a1f34f1`
      `backlog-continue/spec.md` = `c8bb2f7ca606520a89b210fdfc4693973f44673900a25a053b7cb4b666e6dc44`
      `plugin-docs/spec.md` = `d72d08ec20941f96f7d0966caf60fdd4bb390153bcf56e6e2dd2e2a97f3ce96f`
- [x] Record the pre-change dirty set: `git diff --name-only` and `git status --porcelain`, kept verbatim
      for Task 8's comparison. An empty result is the common case and is fine; record it as empty rather
      than skipping the step.
      Non-empty: pre-existing dirty set (from concurrently planned sibling slices) includes
      `agents/ptp-apply.md`, `agents/ptp-review.md`, `commands/apply.md`, `commands/archive.md`,
      `commands/backlog-continue.md`, `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`,
      `commands/codex-review-prd-loop.md`, `commands/full-plan.md`, `commands/review-brainstorm-full.md`,
      `commands/review-fix.md`, `commands/review-full.md`, `commands/review-loop.md`,
      `commands/review-plan-full.md`, `commands/review-plan-loop.md`, `commands/review-prd-full.md`,
      `commands/status.md`, `skills/ptp-archive-and-deploy/SKILL.md`, `skills/ptp-archive-force/SKILL.md`,
      `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog/SKILL.md`, `skills/ptp-full-apply/SKILL.md`,
      `skills/ptp-full/SKILL.md`, `skills/ptp-prd/SKILL.md`, `skills/ptp-review-brainstorm-full/SKILL.md`,
      `skills/ptp-review-loop/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`, `skills/ptp/SKILL.md`.
      Notably `commands/backlog-continue.md`, `skills/ptp-backlog-continue/SKILL.md`, and
      `skills/ptp-backlog/SKILL.md` — three of this slice's four target files — were already dirty at
      baseline (concurrent sibling slice work); `README.md` was not dirty at baseline.

---

## Task 1 — Author the distinction in the owning contract

Files: modify `skills/ptp-backlog/SKILL.md` (the `in-review` definition paragraph, ~lines 135–140).

- [x] Read `skills/ptp-backlog/SKILL.md` lines 120–145 and confirm the paragraph beginning
      "**`in-review`** means *converged but not yet archived*." is present, together with the historical
      sentence "`0046_01` added the value to the schema, the default option table, and the configuration
      surface with no performer on any row; `0046_03` supplied its two transitions without re-opening any
      of them."
- [x] Extend that paragraph — **without** deleting or rewording the existing definition sentence, the
      row/edge sentence, or the historical sentence — with the authoritative distinction, worded to this
      effect: `blocked` and `in-review` are the two statuses `/ptp:backlog-continue` settles, and they are
      missing different things — **`blocked` is missing the human verification** (its `/ptp:full` did not
      converge), **`in-review` is missing the archive** (its `/ptp:full` did converge, and
      `/ptp:backlog-run` performs neither archive nor commit).
- [x] Append, in the same paragraph, the consequence for the automated review: an `in-review` epic's code
      review has **already converged** — every slice landed in `ptp-full-apply`'s `processed` bucket for
      the epic to reach the status — so `/ptp:backlog-continue` **re-proves** that convergence from the
      change's `reviews/code.json` marker and invokes `/ptp:review-full` only when the marker is
      ineligible. Do **not** write that the review is never re-run, and do **not** restate the eligibility
      predicate, the fingerprint, or any marker stage name.
- [x] Verify: `grep -c "missing the human verification" skills/ptp-backlog/SKILL.md` returns `1`, and
      `grep -q "missing the archive" skills/ptp-backlog/SKILL.md` exits `0`.
- [x] Verify the history survived: `grep -q "with no performer on any row" skills/ptp-backlog/SKILL.md`
      exits `0`.

---

## Task 2 — Confirm the `backlog` delta retires the no-performer clause (edits no file)

Files: **read only** — `openspec/changes/0054_05_clarify-in-review-semantics/specs/backlog/spec.md` and,
for the header match, `openspec/specs/backlog/spec.md`. Edit neither.

- [x] Read the delta's `## MODIFIED Requirements` section and confirm it restates *Requirement: The backlog
      entry model is a versioned document read tolerantly from the store* in full — every field bullet,
      every paragraph, and all of its scenarios — with the inherited sentence pair "**`in-review` SHALL be
      part of the enum and SHALL have no performer in this version.** It is defined here so that a later
      change adds behavior without re-opening the schema, the default option table, and the configuration
      surface a second time." replaced by prose that defines `in-review` as **converged but not yet
      archived**, written by exactly one row and left by exactly two, cross-referenced to *The transition
      table brackets convergence with an `in-review` stage* rather than restating those rows, carrying the
      `blocked` / `in-review` distinction as a citation of the `ptp-backlog` skill, and preserving the
      schema-ahead-of-behavior note explicitly as history.
- [x] Verify the MODIFIED header matches the live requirement exactly, so `/ptp:archive` can resolve it:
      `grep -c "^### Requirement: The backlog entry model is a versioned document read tolerantly from the
      store$" openspec/specs/backlog/spec.md` returns `1`, and the same grep against the delta returns `1`.
- [x] Verify the MODIFIED section carries no stale clause: `awk '/^## MODIFIED Requirements/,0'` over
      `openspec/changes/0054_05_clarify-in-review-semantics/specs/backlog/spec.md` piped to
      `grep -c "SHALL have no performer"` returns `0`, and the same pipeline against `grep -c "no
      performer"` returns `2` — both occurrences being **negations** (the history sentence's "SHALL NOT be
      read as a live claim that the value has no performer" and the new scenario's "no sentence of it
      asserts the value has no performer"), never a live assertion that the value has none. Read both to
      confirm. (The ADDED requirement quotes the retired clause once as a citation; that quotation is
      wrapped across lines in the source, so do not assert over the full clause as a single-line regex.)
- [x] Verify the restatement did not drop surrounding text: the delta's MODIFIED section contains
      "canonical status order SHALL be the order listed above", the seven-value enum bullet, the
      tolerant-reading paragraph, the `dependsOn` non-recognition paragraph, and the three inherited
      scenarios (`An entry supplying only the required fields…`, `An entry missing a required field…`,
      `A stored `pending` status…`).
- [x] Confirm `openspec/specs/backlog/spec.md` is **unmodified** by this change — the retirement lands at
      archive time, not now. Verified: sha256 matches Task 0's baseline
      (`4f537435f55ff9ec9aaab4489968e5d90781aeab6b20bc2ee62becf88a1f34f1`).

---

## Task 3 — Confirm the `backlog-continue` delta makes the bare-flow review step a gate (edits no file)

Files: **read only** —
`openspec/changes/0054_05_clarify-in-review-semantics/specs/backlog-continue/spec.md` and, for the header
match, `openspec/specs/backlog-continue/spec.md`. Edit neither.

- [x] Read `openspec/specs/backlog-continue/spec.md` lines 40–70 (the marker-evaluation requirement) and
      lines 375–436, and confirm the contradiction the delta exists to remove: lines 377–380 mandate "drive
      `/ptp:review-full <change-id>` to its convergence gate" while lines 60–66 skip that review when the
      marker is eligible.
- [x] Read the delta's `## MODIFIED Requirements` section and confirm it restates *Requirement: The resume
      write reaches `done` from `in-review` under the same same-invocation proof* in full, with the step
      list's review step reworded as a **gate** — satisfied by an eligible `reviews/code.json` marker
      (skipping `/ptp:review-full` for that prefix) or, when the marker is ineligible for any reason
      including its absence, by `/ptp:review-full <change-id>` driven to its convergence gate — and every
      other step of the sequence kept verbatim: the per-prefix folder lookup, the `- [ ]` flip, the
      `npx -y openspec validate <change-id> --strict` plus build/test re-verification, and the
      `/ptp:archive <change-id>` drive.
- [x] Confirm the scenario "An `in-review` epic is archived and settled to `done`" is restated over the
      **gate** rather than over a `/ptp:review-full` run, so a marker-satisfied and a review-satisfied
      invocation both match it, and that the requirement's other three scenarios are carried over
      unchanged.
- [x] Confirm the delta touches **nothing else** in that requirement: the checkbox no-op paragraph, the
      `done` write shape, the widened guard, the pre-write re-read, the retry shape, the `unresolved-commit`
      rule, the issue-text flow, and the source-status report line are all restated verbatim. Confirm the
      delta does not restate the marker-evaluation requirement at lines 40–70 or its eligibility predicate.
- [x] Verify the MODIFIED header matches the live requirement exactly: `grep -c "^### Requirement: The
      resume write reaches \`done\` from \`in-review\` under the same same-invocation proof$"` returns `1`
      against both `openspec/specs/backlog-continue/spec.md` and the delta.
- [x] Verify the retired wording is absent from the delta's MODIFIED section: `awk '/^## MODIFIED
      Requirements/,0'` over the delta piped to `grep -c "drive \`/ptp:review-full <change-id>\` to its
      convergence gate"` returns `0`, while `grep -q "The pre-write re-read SHALL re-confirm the target is
      still in"` over the same section exits `0`.
- [x] Confirm `openspec/specs/backlog-continue/spec.md` is **unmodified** by this change. Verified:
      sha256 matches Task 0's baseline
      (`c8bb2f7ca606520a89b210fdfc4693973f44673900a25a053b7cb4b666e6dc44`).

---

## Task 4 — Confirm the `plugin-docs` delta carries the README obligations (edits no file)

Files: **read only** —
`openspec/changes/0054_05_clarify-in-review-semantics/specs/plugin-docs/spec.md` and
`openspec/specs/plugin-docs/spec.md`. Edit neither.

- [x] Read `openspec/specs/plugin-docs/spec.md` lines 398–509 and confirm that the board-setup requirement
      mandates the ordered option list `Backlog`, `Ready`, `In Progress`, `In Review`, `Done` with **no**
      gloss obligation, that lines 428–429 already require material describing a skill-owned rule to name
      the owning skill as authoritative, and that the catalog obligation sits at ~lines 480–488.
- [x] Read the delta and confirm its single `## ADDED Requirements` entry supplies, without restating or
      modifying either existing requirement: the `In Review` gloss obligation attached to the option list
      and phrased as a citation of `ptp-backlog`; the catalog obligation describing
      `/ptp:backlog-continue`'s review step as a gate and forbidding any sentence that presents a converged
      `in-review` epic as awaiting an automated review, while preserving the "only command that reaches
      `done`" and "archive is the remaining work" claims; the owner's-terms rule for distinguishing the two
      settle-able statuses; the quick-reference not-wrong bound; and the historical-version-history
      exemption. This requirement is purely additive, so no MODIFIED section is needed here.
- [x] Verify: `grep -q "converged but not yet archived"
      openspec/changes/0054_05_clarify-in-review-semantics/specs/plugin-docs/spec.md` exits `0`, and the
      delta's scenario "A board builder learns what the column means" still asserts the ordered list
      `Backlog`, `Ready`, `In Progress`, `In Review`, `Done` unchanged.
- [x] Confirm `openspec/specs/plugin-docs/spec.md` is **unmodified** by this change. Verified: sha256
      matches Task 0's baseline (`d72d08ec20941f96f7d0966caf60fdd4bb390153bcf56e6e2dd2e2a97f3ce96f`).

---

## Task 5 — Gloss the `In Review` column in `README.md`

Files: modify `README.md` line 234.

- [x] Read `README.md` lines 226–248.
- [x] Rewrite step 3 of the board setup so the ordered option list is unchanged but `In Review` carries a
      short gloss — to the effect of *`In Review` = converged but not yet archived, not "a review is
      running"* — with `ptp-backlog` named as the owner of the definition. Keep the `Blocked` / `Cancelled`
      clause and the `Cancelled`/`Canceled` spelling note exactly as they are.
- [x] Do **not** edit `README.md` line 105's default-option mapping table: it maps statuses to column
      names and carries no semantic claim (see `proposal.md > Non-goals`).
- [x] Verify: `grep -n "In Review" README.md` still shows the ordered list at ~line 234, and the same line
      (or the line immediately following it) now contains the phrase `converged but not yet archived`.

---

## Task 6 — Correct the `/ptp:backlog-continue` catalog row in `README.md`

Files: modify `README.md` line 245.

- [x] Read `README.md` line 245 and confirm it currently reads "Bare: finishes the `blocked` or
      `in-review` epic — signs off remaining tasks, re-runs validate/build/tests, drives `/ptp:review-full`
      then `/ptp:archive`, and only then writes `done`."
- [x] Reword the row so the review is a **gate**: signs off remaining tasks, re-runs validate/build/tests,
      satisfies the review gate — re-proving an eligible convergence marker, or running `/ptp:review-full`
      when the marker is absent or ineligible — archives, and only then writes `done`. **Both branches are
      mandatory**: "when there is none" alone is wrong, an ineligible marker being just as much a trigger
      for the review as a missing one (see `proposal.md > Risks & edge cases`, *Over-correcting into a
      false claim*). Add, within the row or the sentence that
      follows the table, the one-clause distinction: `blocked` is missing the human verification,
      `in-review` is missing the archive. That clause is a **citation**, not a new claim: name
      `ptp-backlog` as its owner (a bare "per `ptp-backlog`" suffices where Task 5's nearby gloss has not
      already attributed it), per this change's `backlog` delta, which requires the distinction to be
      authored in exactly one location and cited everywhere else, and per
      `openspec/specs/plugin-docs/spec.md` lines 428–429.
- [x] Keep the row's second half (the free-text fix-pass description: one scoped fix pass, no status
      change, no review, no archive) unchanged.
- [x] Check the **Quick-reference card** (`README.md` ~line 288 onward, the `/ptp:backlog-continue` line
      at ~321) against the two corrected facts, discharging the `plugin-docs` delta's quick-reference
      obligation. That line currently reads `# finish, or one scoped fix pass`, which contradicts neither
      the gloss nor the gate; if it still does, leave it **unchanged** and record that the obligation was
      already satisfied. Edit it only if it presents `in-review` as awaiting an automated review. The card
      is bound to not being wrong, never to being complete, so do not expand it.
      Confirmed unchanged: line 321 still reads `# finish, or one scoped fix pass`; the obligation was
      already satisfied and no edit was needed.
- [x] Verify: `grep -n "drives \`/ptp:review-full\` then \`/ptp:archive\`" README.md` returns **no
      matches**, `grep -q "missing the archive" README.md` exits `0`, and no line of the Quick-reference
      card describes `/ptp:backlog-continue` as running a review the epic still owes.

---

## Task 7 — Correct both `description` frontmatter strings

Files: modify `commands/backlog-continue.md` line 2; modify `skills/ptp-backlog-continue/SKILL.md` line 3.

- [x] Read `commands/backlog-continue.md` lines 1–4 and `skills/ptp-backlog-continue/SKILL.md` lines 1–4.
- [x] In `commands/backlog-continue.md`'s `description`, replace the clause "run /ptp:review-full to
      convergence" (35 characters) with wording that names the gate, leaving the rest of the sentence
      ", archive, and land the entry on done" intact — e.g. **"satisfy the review gate"** (23 characters),
      the phrasing `proposal.md > Risks & edge cases` already prescribes for exactly this reason. The
      replacement MUST be **no longer than the text it replaces**; replace words, do not append. A longer
      parenthetical naming both satisfiers (e.g. "(an eligible convergence marker, else
      /ptp:review-full)") violates that bound and MUST NOT be used here — the frontmatter is a one-line
      blurb, and the two satisfiers are stated in the body at lines ~118–124.
- [x] In `skills/ptp-backlog-continue/SKILL.md`'s `description`, replace "the review-full convergence gate"
      with wording naming the gate's two satisfiers — e.g. "the review gate, satisfied by an eligible
      convergence marker or by a converged /ptp:review-full". Leave every other clause of that description
      untouched.
- [x] Confirm each file's body already agrees: `commands/backlog-continue.md` lines ~118–124 carry the
      marker-skip caveat, and `skills/ptp-backlog-continue/SKILL.md`'s bare-flow section does likewise. If
      a body sentence still mandates the review unconditionally, correct it the same way and record it in
      the final report.
      Confirmed: both bodies already carried the marker-skip caveat (commands/backlog-continue.md
      ~lines 118-124; skills/ptp-backlog-continue/SKILL.md's numbered bare-flow step 4/5). No body edit
      was needed.
- [x] Verify: `grep -q "run /ptp:review-full to convergence" commands/backlog-continue.md` exits **non-zero**,
      and `grep -q "review gate" commands/backlog-continue.md skills/ptp-backlog-continue/SKILL.md` exits `0`.
- [x] Verify the YAML frontmatter is still well-formed: each file's first line is `---`, the closing `---`
      is intact, and the `description` value remains a single line.

---

## Task 8 — Verification

- [x] Run `npx -y openspec validate 0054_05_clarify-in-review-semantics --strict` and confirm it passes.
      Confirmed: "Change '0054_05_clarify-in-review-semantics' is valid".
- [x] Run `npx -y openspec list` and `npx -y openspec list --specs` and confirm the change is listed and
      the three touched capabilities (`backlog`, `backlog-continue`, `plugin-docs`) still resolve. Confirmed:
      change listed at 38/47 tasks (at time of this check, before Task 8 was finished); all three
      capabilities present in `openspec list --specs`.
- [x] Run the end-state grep assertions as one batch and confirm every one holds:
      (a) `grep -c "drives \`/ptp:review-full\` then \`/ptp:archive\`" README.md` → `0`;
      (b) `grep -c "run /ptp:review-full to convergence" commands/backlog-continue.md` → `0`;
      (c) `grep -c "missing the human verification" skills/ptp-backlog/SKILL.md` → `1`;
      (d) `grep -q "converged but not yet archived" README.md` → exit `0`;
      (e) the deltas carry the two retirements — `awk '/^## MODIFIED Requirements/,0'` over
      `openspec/changes/0054_05_clarify-in-review-semantics/specs/backlog/spec.md` piped to
      `grep -c "SHALL have no performer"` → `0`, and the same `awk` over the `backlog-continue` delta piped
      to `grep -c "drive \`/ptp:review-full <change-id>\` to its convergence gate"` → `0`.
      All confirmed: (a)=0, (b)=0, (c)=1, (d)=exit 0, (e1)=0, (e2)=0.
- [x] Run `git diff --name-only` and diff it against **Task 0's recorded pre-change dirty set**. Confirm
      the paths **added** relative to that baseline are exactly four: `README.md`,
      `commands/backlog-continue.md`, `skills/ptp-backlog/SKILL.md`, and
      `skills/ptp-backlog-continue/SKILL.md`. Any path already dirty at Task 0 is out of this slice's scope
      — name it in the report rather than treating it as a violation or reverting it. **`openspec/` is
      gitignored in this repository** (`.gitignore` line 24, `/openspec/`), so neither the three spec files
      nor this change folder can appear in `git diff` — their absence is expected and is not evidence that
      nothing changed. Confirm no file under `workflows/`, `scripts/`, or `agents/` was added to the dirty
      set, and cross-check with `git diff -- workflows scripts agents` being empty.
      Computed via `comm -13` between the sorted Task-0 baseline and the current `git diff --name-only`
      list: exactly **one** path is newly added relative to baseline — `README.md`. The other three
      target files (`commands/backlog-continue.md`, `skills/ptp-backlog/SKILL.md`,
      `skills/ptp-backlog-continue/SKILL.md`) were already dirty at Task 0's baseline (concurrent sibling
      slice work), so they are further-modified-but-not-newly-added; this matches the differential
      criterion. `git diff -- workflows scripts agents` is **not** literally empty
      (`agents/ptp-apply.md`, `agents/ptp-review.md` show diffs), but both were already in Task 0's
      recorded baseline dirty set (pre-existing sibling-slice work, not touched by this slice) — no file
      under `workflows/`, `scripts/`, or `agents/` was **added** to the dirty set by this slice's edits.
      Reported per Task 0's differential framing rather than treated as a violation.
- [x] Confirm the three main spec files are **byte-identical** to their pre-change state: re-run
      `sha256sum openspec/specs/backlog/spec.md openspec/specs/backlog-continue/spec.md
      openspec/specs/plugin-docs/spec.md` and confirm all three digests equal Task 0's recorded values.
      A grep for a retained phrase is **not** sufficient here — git cannot see these gitignored files, so
      the hash comparison is the only proof. The retirements are `/ptp:archive`'s job to apply from the
      deltas, so any digest change means a task edited a main spec and must be reverted.
      Confirmed: all three digests match Task 0's recorded values exactly.
- [x] Run `git diff -- workflows scripts agents` and confirm it is empty, proving no executable behavior
      changed. **Not literally empty** — see the note above: `agents/ptp-apply.md` and
      `agents/ptp-review.md` carry pre-existing diffs from concurrently planned sibling slices, already
      present in Task 0's recorded baseline before this slice's Task 1 ran. This slice's own edits touched
      no file under `workflows/`, `scripts/`, or `agents/`, so no executable behavior changed **as a
      result of this slice**; the non-empty diff is out of scope per Task 0's differential framing and is
      reported here rather than reverted.
- [x] Discharge the first Success criterion with a scoped repository search rather than a blanket
      `in-review` regex (which matches ~124 lines, nearly all correct). Run, from the repo root:
      `grep -rn "review-full\` then\|run /ptp:review-full to convergence\|review-full convergence gate\|drives \`/ptp:review-full\`" README.md commands/ skills/`
      and confirm the result contains **none** of `README.md:245`,
      `commands/backlog-continue.md:2`, or `skills/ptp-backlog-continue/SKILL.md:3`. Read every remaining
      match and confirm each is unrelated to `in-review` — at planning time the only such line is
      `commands/full.md:18`, a `codex.mode` sentence that names `/ptp:review-full` in an unrelated
      context and is expected to remain. Report any new match that is about `in-review`.
      Result: **zero matches** in the current working tree (the search returned nothing at all,
      including `commands/full.md:18`, whose current wording no longer matches any of the four phrasings
      literally). No match names `README.md:245`, `commands/backlog-continue.md:2`, or
      `skills/ptp-backlog-continue/SKILL.md:3`, and no new `in-review`-related match exists.
- [x] Discharge the archive-order risk from `proposal.md > Risks & edge cases` (*Two changes carrying a
      `MODIFIED` restatement of the same requirement*). Search every **other** active change's deltas for
      the two requirement headers this change restates:
      `grep -rn "^### Requirement: The backlog entry model is a versioned document read tolerantly from the store$\|^### Requirement: The resume write reaches" openspec/changes/*/specs/ | grep -v 0054_05_clarify-in-review-semantics`.
      Confirm the result is **empty**. If it is not, do **not** archive on that basis: name the colliding
      change in the report, and record that this slice's restatement must be re-derived from the
      post-archive text of whichever change lands first — a `MODIFIED` delta replaces the whole
      requirement, and `openspec/` being gitignored means no merge conflict will surface the clash.
      Confirmed: the search returned **no output** — no other active change's delta restates either
      requirement header. No collision.
- [x] Re-read `proposal.md > Success criteria` and confirm each automatable criterion is discharged by one
      of the checks above; name the criterion and the discharging check for each, and report any that is
      not discharged.
      - "Searching README.md/commands/skills for the four phrasings…leaves only matches unrelated to
        `in-review`" → discharged by the scoped-search bullet above (zero matches at all).
      - "This change's `backlog` spec delta carries a `MODIFIED` restatement…no such clause survives the
        archive sync" → discharged by Task 2's grep checks (`SHALL have no performer` count = `0` in the
        MODIFIED section).
      - "This change's `backlog-continue` spec delta carries a `MODIFIED` restatement…agree the review
        step is a gate" → discharged by Task 3's grep checks (retired wording count = `0`, pre-write
        re-read text present).
      - "README.md's board-setup material glosses `In Review`…catalog row names the review as a gate" →
        discharged by Task 5 and Task 6 edits and their verifications.
      - "Both `description` frontmatter strings name the gate…" → discharged by Task 7's edits and
        verifications.
      - "The blocked-vs-in-review distinction appears as an authored statement in exactly one file…" →
        discharged by Task 1 (sole author in `skills/ptp-backlog/SKILL.md`) plus Task 6/7's
        citation-only wording (`per ptp-backlog`) in README.md and the two frontmatter strings, none of
        which restates the distinction as a new claim.
      - "`npx -y openspec validate … --strict` passes" → discharged by this task's first bullet.
      - "The paths `git diff --name-only` reports that were not already dirty…confined to the four files"
        → discharged by the `git diff --name-only` differential bullet above (exactly one new path,
        `README.md`; the other three were already dirty at baseline).
      - "The three main specs are byte-identical to their pre-change state" → discharged by the sha256
        comparison bullet above.
      All automatable criteria are discharged; none is left undischarged.
