# Tasks — 0050_01_retire-temp-file-body-admission

**Read `design.md` first.** It carries the exact final prose for every edit below, together with the
verbatim text each one replaces. This slice is a transcription: do not re-decide wording. If a passage in
the file does not match what `design.md` quotes as current, **stop and report** rather than improvising —
a mismatch means the file moved under the plan.

**Global constraints**

- Edit **only** `skills/ptp-github-projects-gh/SKILL.md` and files inside
  `openspec/changes/0050_01_retire-temp-file-body-admission/`.
- `skills/ptp-backlog-write/SKILL.md` must end **byte-identical** to its pre-change state.
- `openspec/specs/backlog/spec.md` and `openspec/specs/github-projects-gh/spec.md` must end
  **unchanged** — the delta lives in the change folder; `/ptp:archive` syncs it later.
- Add **no** obligation. This slice is subtractive plus clarifying only.
- Preserve the file's existing markdown conventions: hard-wrap at the surrounding width, `**bold**` for
  normative emphasis, backticked literals.

---

- [x] **Task 1 — Rule 1: replace the two-form reconciliation with the one-form retirement**

  File: `skills/ptp-github-projects-gh/SKILL.md` (~L1074–1086).

  Replace both paragraphs — the one beginning **"Two body-construction forms are admitted, and they sit
  on opposite sides of that boundary."** and the following one beginning **"No other substitution is
  admitted"** — with the three-paragraph block in `design.md` §*Edit A*, verbatim.

  Leave the preceding paragraph (**"1. One contract call is one `gh` process."** …) untouched.

  Verify: the file contains the sentence *"Stating this reconciliation is not optional"* exactly once;
  the phrase *"No other substitution is admitted"* no longer appears; the citation
  `skills/ptp-backlog-write/SKILL.md` appears in rule 1.

- [x] **Task 2 — Rule 3: delete the temp-file alternative and extend the *Never* bullet**

  File: `skills/ptp-github-projects-gh/SKILL.md` (~L1110–1112).

  a. Delete the whole line `  — or write the body to a temp file and pass `--body "$(cat "$f")"`.`
     (`design.md` §*Edit B1*). Nothing replaces it; the heredoc bullet ends at the closing fence of its
     example.

  b. Replace the **Never** bullet with the four-entry version in `design.md` §*Edit B2*, verbatim.

  Verify: `grep -n 'or write the body to a temp file' skills/ptp-github-projects-gh/SKILL.md` returns
  nothing; the *Never* bullet names the retired form and cites `skills/ptp-backlog-write/SKILL.md`.

- [x] **Task 3 — Rule 3: make the trailing-newline caveat singular**

  File: `skills/ptp-github-projects-gh/SKILL.md` (~L1117–1123).

  Replace the bullet beginning **"A composed body SHALL NOT depend on a trailing newline"** with the
  version in `design.md` §*Edit C*, verbatim. The caveat's substance is unchanged — only *"both admitted
  forms are command substitutions"* → *"the one admitted form is a command substitution"* and *"through
  either route"* → *"through this route"*.

  Verify: the bullet no longer contains the word `both`; the sentinel-fenced-region sentence is intact
  and unedited.

- [x] **Task 4 — Rule 3a: single-form carry-over with the warning inverted**

  File: `skills/ptp-github-projects-gh/SKILL.md` (~L1152–1160).

  Replace the paragraph beginning **"Both of rule 3's body-construction forms carry over unchanged"** and
  ending **"…at the call site or in a statement feeding it."** with the paragraph in `design.md`
  §*Edit D*, verbatim.

  Verify: `-f body="$(cat "$f")"` now appears only in a sentence saying it is **not** admitted; the
  paragraph still contains the flag-spelling warning, now pointing at the retirement rather than at the
  exception; rule 3a's three numbered passthrough applications above it are untouched.

- [x] **Task 5 — The `@file` deferral note: name the second bar**

  File: `skills/ptp-github-projects-gh/SKILL.md` (~L1166).

  Replace only the final sentence, **"A later change may admit it, on verification."**, with the block in
  `design.md` §*Edit E*, verbatim. The paragraph's first three sentences are untouched.

  Verify: the paragraph still opens **"The typed field's `@file` form is deliberately deferred, not
  forbidden on principle."** — the form's status is unchanged; the added text states a consequence and
  contains no new SHALL/SHALL NOT obligation.

- [x] **Task 6 — Confirm the spec delta is complete and faithful**

  File: `openspec/changes/0050_01_retire-temp-file-body-admission/specs/github-projects-gh/spec.md`
  (already written; this task audits it, and repairs it if the audit fails).

  Diff it against `openspec/specs/github-projects-gh/spec.md` L529–652 and confirm:

  a. the delta file opens with a `# ` title, then `## MODIFIED Requirements`, then
     `### Requirement: Every transport call obeys one shell-invocation contract`;
  b. **twelve** requirement paragraphs are present, and every one other than the two named in
     `design.md` §*F1* / §*F2* is **verbatim** identical to the live spec;
  c. paragraph 2 carries `design.md` §*F1*'s replacement sentence and **no** *"single admitted
     exception"* text;
  d. paragraph 4 carries `design.md` §*F2*'s replacement text, retains its trailing
     *"A body SHALL carry no carriage returns…"* sentence, and no longer contains *"a temporary file read
     at the call site"*;
  e. **eight** `#### Scenario:` blocks are present — the seven live ones verbatim, plus
     *"A body written to a file and read back at the call site is admitted on no route"* placed
     immediately after *"The same body is written through the passthrough"*.

  Verify: `grep -c '^#### Scenario:' <delta>` prints `8`; `grep -n 'temporary file' <delta>` returns
  exactly **two** hits — §F1's *no exception* sentence and §F3's added scenario — and no third.

- [x] **Task 7 — Confirm no `backlog` delta is needed**

  Re-read the requirement *"A composed multi-line body reaches the transport as one intact argument"* in
  `openspec/specs/backlog/spec.md` (~L2321–2358) and confirm it still states, unconditionally, *"**No
  composed body SHALL be written to a file as an intermediate step**"*.

  If it does: create **no** `specs/backlog/spec.md` in this change (`design.md` §*Edit G*), and confirm
  `proposal.md` §*Impact* already records that judgment.

  If it does **not** — i.e. the sentence has changed or been qualified since planning — stop and report;
  do not invent a delta.

- [x] **Task 8 — Residue sweep**

  From the repository root, run each of these and read every hit:

  ```bash
  grep -rn 'cat "\$f"' skills/ commands/ workflows/ scripts/ openspec/specs/
  grep -rn 'body-construction' skills/ commands/ openspec/specs/
  grep -rnE 'temp file|temporary file' skills/ commands/ workflows/ scripts/ openspec/specs/
  grep -nE 'both|either form|either route|the other form' skills/ptp-github-projects-gh/SKILL.md
  ```

  The `temp file|temporary file` sweep is deliberately **repository-wide across the live trees**, so
  that success criterion 11 rests on evidence rather than on the two files the plan happened to look
  at. It returns many **unrelated** hits — the atomic write-temp-then-rename protocols in
  `ptp-telemetry`, `ptp-review-loop`, `ptp-review-brainstorm-full`, `ptp-review-prd-full`,
  `ptp-parallel-fanout`, `ptp-workflow-cache-heal`, `scripts/ptp-otel-sink.js`, `commands/`, and the
  `telemetry` / `review-loop` specs. **Classify every hit**; only a hit about a **composed board body**
  is in scope, and any such hit that reads as an **admission** is a failure.

  The last grep is the **main-risk** sweep named in `proposal.md` §*Risks & edge cases*: **no** hit
  inside *The shell-invocation contract* (~L1061–1235) may presuppose a second body-construction form.
  Hits elsewhere in the file are unrelated and expected.

  **Classify every hit from the first three greps into exactly one of two buckets.** Out-of-scope hits
  are expected and numerous — every hit that is not about a **composed board body** (the atomic
  write-temp-then-rename protocols and the like, enumerated above) — and are simply set aside. The
  **in-scope** bucket, hits that *are* about a composed board body, must contain these and **nothing
  else**:

  - `skills/ptp-backlog-write/SKILL.md` — the **Rejected: a temp file…** passage (untouched);
  - `skills/ptp-github-projects-gh/SKILL.md` — rule 1's retirement paragraph, rule 3's *Never* bullet,
    and rule 3a's not-admitted-here sentence, each stating the form is **not** admitted;
  - `openspec/specs/github-projects-gh/spec.md` — the **live** spec still carries the old exception text
    (correct: the live spec is synced by `/ptp:archive`, not by this change).

  An in-scope hit that is **not** on that list, or any in-scope hit in a live skill that reads as an
  **admission**, is a failure of Tasks 1–5; fix it there.

  Also confirm `git diff --stat` shows exactly one modified tracked file outside the change folder:
  `skills/ptp-github-projects-gh/SKILL.md`, and that `skills/ptp-backlog-write/SKILL.md` is absent from
  the diff entirely.

- [x] **Task 9 — Read-through of the reconciled contract**

  Read `skills/ptp-github-projects-gh/SKILL.md` L1061–1235 end to end, in one pass, and confirm each of
  the following holds on a plain reading:

  1. exactly one body-construction form is admitted, and the same one on both routes;
  2. **neither rule 1 nor rule 3a** reads as forbidding rule 3's own prescribed heredoc — check each
     absolute-sounding "no substitution" sentence in both, and confirm every one either scopes itself to
     **inside** a contract call or names the heredoc capture as the one substitution a feeding statement
     may perform;
  3. nothing left in the section presupposes a second form (no stray *both* / *either form* / *the other
     form*);
  4. the retirement is stated by citation to `skills/ptp-backlog-write/SKILL.md`, whose reasoning is not
     reproduced;
  5. no sentence added by Tasks 1–5 imposes a new obligation on a caller;
  6. the five emission obligations are still referenced, never restated, and still number five.

  Then read `skills/ptp-backlog-write/SKILL.md` L646–690 and confirm it is unchanged and that its
  rejection now reads as the governing rule rather than as one contract's dissent.

- [x] **Task 10 — Validate, and check against Success criteria**

  Run:

  ```bash
  npx -y openspec validate 0050_01_retire-temp-file-body-admission --strict
  ```

  Expected: passes. Fix any reported error **without changing direction** — format and structure only;
  the wording decisions are `design.md`'s.

  Then walk `proposal.md` §*Success criteria* 1–12 in order and tick each against evidence produced
  above: criteria 1–5 from Tasks 1–5 and 9; criterion 6 from Task 8's `git diff --stat`; criterion 7 from
  Task 6; criterion 8 from Task 7; criteria 9–10 by reading `proposal.md` and
  `skills/ptp-backlog-write/SKILL.md`; criterion 11 from Task 8; criterion 12 from this task's validate
  run.

  Report any criterion that cannot be ticked. Do **not** commit — committing is not part of this change.
