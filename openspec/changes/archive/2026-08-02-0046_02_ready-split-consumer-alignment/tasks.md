# Tasks — `0046_02_ready-split-consumer-alignment`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, not code, so the
test cycle per task is a targeted `rg` assertion, plus `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **Apply `0046_01_status-enum-and-default-columns` first.** Task 0 is the gate; do not start task 1 until
  it passes.
- The authoritative decisions are `design.md` §§0–8. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **`design.md` §1 is the complete substitution table.** Every `pending` this slice touches resolves through
  one of its rows. If an occurrence appears that no row covers, **stop and report** — do not choose.
- **NEVER run a global `pending` → `ready` replace** (`design.md` §8). Two occurrences are not statuses and
  must survive byte-identical: `applied (review pending)` and `/ptp:backlog`'s *"in-progress with a pending
  run baseline"*. Two more resolve to `backlog`, not `ready`.
- **Never edit `skills/ptp-backlog/SKILL.md`, `README.md`, or `openspec/specs/**`.** The first is
  `0046_01`'s, the second `0046_04`'s, the third is written by `/ptp:archive` from this change's deltas.
- **Never restate a contract in a consumer.** The enum, the default option table, the ready-set definition,
  the transition table, its guards, and the recovery machinery stay in `skills/ptp-backlog/SKILL.md` only.
  Every file below **cites** them.
- **Write no status count** (`design.md` §4). Not "five", not "seven".
- **Do not commit.** No task ends in `git commit`.

---

## 0. Gate — verify the owner landed as contracted

- [x] Confirm `skills/ptp-backlog/SKILL.md` carries the seven-value `status` enum, the default option table
      with `backlog → Backlog` and `ready → Ready`, a ready set defined as the `ready` entries, and a
      transition table whose take row is `ready` → `in-progress` with `backlog` ↔ `ready` as
      `/ptp:backlog-edit` rows. If **any** of those is absent, **STOP and report** — do not adapt this slice
      to a different `0046_01`.
- [x] Confirm the **disposition and guard destination cells** in that same file no longer read `pending` —
      row 4's `disown` / `rerun anyway`, guard 1's `blocked` reset, row 7's `cancelled` revival, and the
      disposition-outcome table's status column. If they still read `pending`, **STOP and report**: they are
      `0046_01`'s to fix (`design.md` §8), and this slice's citations of them would otherwise name a value
      the owner no longer defines.
- [x] Record the applied table's **row ordering** (`design.md` §7): note which row number now carries
      `blocked → done`, and confirm the two new user rows added no guard, so guards 1–3 keep their numbers
      and meanings. This is a **reading**, not an edit — it is the input tasks 6 and 8 consume. If the table
      carries no row numbers at all, record that: the transition-named citations those tasks adopt are
      correct either way.
- Verify: `rg -n 'pending' skills/ptp-backlog/SKILL.md` returns nothing that is a `status` value.

## 1. `skills/ptp-backlog-write/SKILL.md` — the commit-target selection rule

- [x] In §*Which `Status` option the commit writes*, replace "the entry `status` is an enum of five values"
      with a count-neutral reference to the schema's `status` enum (`design.md` §4). Leave the rule
      sentence, the normalization, and the three properties otherwise untouched.
- [x] Replace the third property's worked example per `design.md` §5: the **`ready`** row resolves to
      `ready`, `Ready`; a board created per the documented setup offers `Ready` and not `ready`, so the rule
      selects `Ready`, and *always write the row's first name* is rejected because it would select `ready`.
      Name the **`backlog`** row beside it as `/ptp:backlog-add`'s commit and the most common commit on a
      fresh board. Do **not** reproduce the default table — cite it.
- Verify: `rg -n 'Todo|enum of five' skills/ptp-backlog-write/SKILL.md` returns nothing;
  `rg -n 'Ready|Backlog' skills/ptp-backlog-write/SKILL.md` shows the rebuilt example.

## 2. `skills/ptp-backlog-write/SKILL.md` — the orphan repair and its pre-W1 justification

- [x] In §*The commit refuses when the resolved row does not identify exactly one board option*, the *Why
      before W1 rather than at the commit* paragraph cites the orphan repair as *sets the item's `Status` to
      `pending`*. Re-point it to **`backlog`** (`design.md` §3). The unrepairable-orphan argument is
      unchanged.
- [x] In §*The orphan repair*, re-point *set the item's `Status` on the board to the intended `pending`* to
      the intended **`backlog`**, and keep *intended* — it is what makes the destination the creating
      operation's rather than a constant.
- [x] In the same section's board-automation paragraph, re-point *does not assert the value is the intended
      `pending`* to `backlog`.
- [x] Add one sentence recording why this destination is `backlog` while the recovery dispositions settle to
      `ready`: an orphan completes an **interrupted creation**, and `/ptp:backlog-add` is the only creating
      writer. Do not restate assumption 1 — cite it.
- Verify: `rg -n 'intended `backlog`' skills/ptp-backlog-write/SKILL.md` shows both the repair and the
  refusal justification; `rg -n 'intended `pending`' skills/ptp-backlog-write/SKILL.md` returns nothing
  (scope the path — this change's own artifacts quote the old wording, so an unscoped `rg` never passes).

## 3. `skills/ptp-backlog-write/SKILL.md` — the `runBaseline`-clear grounds

- [x] In §*Ground 3 — the reverse order's residual is strictly worse in three ways*, re-point *Settled to
      `pending` → the baseline is silently destroyed by the next take* to **`ready`**, and *never by a take
      directly, the runner taking only `pending` entries* to *only `ready` entries*.
- [x] In §*Ground 4*, re-point *leaves `pending` with a baseline that the next take simply overwrites* to
      **`ready`**. The chosen-order decision, the residual, and the four grounds are otherwise unchanged.
- Verify: `rg -n 'pending' skills/ptp-backlog-write/SKILL.md` returns nothing.

## 4. `skills/ptp-backlog-run/SKILL.md` — the ready set and the runner's transitions

- [x] Re-point every `pending` that names the ready set's membership to `ready`: the stricter-posture
      paragraph's *could take an epic that is not `pending`*; the re-read example's *three `pending`
      entries*; the two *the ready set **is** the `pending` entries* derivations in *Two former starvation
      states are gone*; and the ladder's *a halt that happens to leave no `pending` entries*.
- [x] In §*Required report content per state*, re-point under-supply's *no further `pending` epics* and its
      *its condition tests `pending` only* / *when `pending` is empty and `in-progress` is not* clauses to
      `ready`. The un-reconciled-`in-progress` carve-out is unchanged.
- [x] In §*The runner's transition scope*, change the first row to `ready` → `in-progress` (WRITE 0). The
      other two rows and the never-resets/never-revives/never-retries/never-dispositions sentence are
      unchanged, and the table stays cited rather than copied.
- [x] In the WRITE-1 gate discussion, re-point *an unconfirmed-only gate would wave that entry straight
      through to `pending`* to `ready`.
- [x] In §*WRITE 1 merges; it never replaces*, re-point *re-taken after a `blocked` → `pending` reset* to
      `blocked` → `ready`.
- Verify: `rg -n 'pending' skills/ptp-backlog-run/SKILL.md` no longer returns any of the occurrences listed
  above. The file still carries the occurrences **task 5** re-points (the `store-write halt` report table,
  the WRITE-0 stranded-baseline paragraphs, and the two terminal-report bucket rows) plus
  `applied (review pending)`; the file-wide assertion belongs to task 5, not here.

## 5. `skills/ptp-backlog-run/SKILL.md` — the write-failure and terminal-report surfaces

- [x] In §*WRITE 0 — the take*, re-point *scatter stranded baselines across several `pending` entries*, *A
      stranded `runBaseline` on a `pending` entry is inert*, and the `unresolved-commit` exception's *SHALL
      NOT state that the entry is `pending`* to `ready`.
- [x] In the `store-write halt` per-group report table, re-point WRITE 0's *stranded on a `pending` entry*
      to `ready`.
- [x] In §*The terminal report*, re-point the `take-failed` row's *normally `pending`*, and the
      `never-started` row's *ready or pending epics* / *unchanged `pending`*, to `ready` — the
      `never-started` meaning cell becoming simply *ready epics the invocation never reached*, the old
      disjunction having been a tautology under the pre-split enum.
- [x] Leave *`applied (review pending)` is deliberately not reused at backlog level* byte-identical.
- Verify: `rg -n 'pending' skills/ptp-backlog-run/SKILL.md` now returns **only**
  `applied (review pending)` occurrences, and
  `rg -n 'ready or pending|normally .pending' skills/ptp-backlog-run/SKILL.md` returns nothing.

## 6. `skills/ptp-backlog-continue/SKILL.md` — the transition references, the report pointer, and the row citations

- [x] In §*Purpose*, re-point *`ptp-backlog`'s table permits only `blocked → pending` out of `blocked`* to
      `blocked → ready`. The rest of the sentence — a full reset that discards nothing but re-runs
      everything — is unchanged and still correct.
- [x] In the candidate-outcome table's **zero** row, re-point *it was already reset to `pending`* to
      `ready`.
- [x] In §*Report contract* shape 1, re-point the closing pointer: it currently names *the epics the
      transition made ready*, which the `backlog-continue` delta forbids. It becomes a pointer at the rest
      of the ready set **as the store already holds it**, attributing readiness to the `ready` status those
      entries already carried. Re-word the matching aside earlier in the file (*the one place a ready set is
      mentioned at all is report shape 1's closing **newly-ready** pointer*) to match. Leave the
      structural-problem withholding, its ground, and the `/ptp:backlog` fallback pointer untouched — that
      rule is `ptp-backlog`'s and is cited, not restated (`design.md` §6).
- [x] Per `design.md` §7 and task 0's reading, make this file's four positional citations of the transition
      table name the **transition** rather than only its position: the frontmatter `description`'s *row 8
      and guard 3*, §*The write shape*'s *`ptp-backlog`'s row 8 under guard 3*, the hard rule's *row 8's
      write shape*, and the delegation table's *row 8 and guard 3* all become the `blocked → done` row under
      guard 3, keeping the number only where task 0 confirmed it still holds. The guard numbers are
      unchanged. Leave the `ptp-backlog-run` row references (rows 1–6 of **that** skill's WRITE-1 table)
      alone — a different table, unaffected by this split.
- [x] Apply the same transition-named form to `commands/backlog-continue.md`'s two citations — its intro's
      *status transition table (row 8, guard 3)* and its bare-flow step's *`ptp-backlog`'s row 8 under
      guard 3*. This is **unconditional**, whatever task 0 found: the transition-named form is correct under
      either ordering, and making it conditional would leave the verification below unsatisfiable in exactly
      the case where the number did not move. These two lines are the **only** edit this slice makes to that
      file.
- [x] Add nothing about `in-review`. This command's `blocked → done` row is untouched (`design.md` §8).
- Verify: `rg -n 'pending' skills/ptp-backlog-continue/SKILL.md` returns nothing;
  `rg -n 'row 8' skills/ptp-backlog-continue/SKILL.md commands/backlog-continue.md` shows no bare
  position-only citation; and
  `rg -n 'made ready|newly-ready' skills/ptp-backlog-continue/SKILL.md` returns nothing.

## 7. `commands/backlog-add.md` — a freshly added epic is not runnable

- [x] Frontmatter `description`: *writes a single pending entry* → *writes a single `backlog` entry that is
      not yet ready to run*.
- [x] In step 4.3, re-point *The subject entry's `status: pending` is the commit* to `status: backlog`. The
      surrounding dispatch-count paragraph (create carries title and body, payload stage empty, two
      dispatches) is unchanged.
- [x] In step 4.4's `unresolved-commit` clause, re-point *the report SHALL NOT assert `pending`* to
      `backlog` (`design.md` §2, consequence 3).
- [x] In *Entry composition*, re-point *The new entry's `status` is `pending`* to `backlog`, and add one
      sentence stating that this is deliberate: the entry is **recorded, not scheduled**, and
      `/ptp:backlog-run` will not take it.
- [x] Extend step 4.4's report obligation: alongside `id`, `title`, and `status`, the report SHALL state
      that the entry is **not yet ready to run** and name `/ptp:backlog-edit` performing `backlog → ready`
      as the promotion (`design.md` §2, consequence 2). Cite the transition table; do not copy a row.
- Verify: `rg -n 'pending' commands/backlog-add.md` returns nothing;
  `rg -n 'backlog → ready|not yet ready' commands/backlog-add.md` shows the composition note and the report
  obligation.

## 8. `commands/backlog-edit.md` — the guard-and-transition summary

- [x] In §*Delegated methodology — do not restate it here*, re-point the guards this command is subject to:
      `blocked` → `ready` (guard 1); any → `cancelled` (guard 2). Guard 3 (`blocked` → `done`) remains
      `/ptp:backlog-continue`'s alone and this command still refuses it unconditionally.
- [x] In the same paragraph, name the split's two **new** user-performed rows this command performs —
      `backlog` → `ready` and `ready` → `backlog` — and state that they are **ungated**, being a user
      parking or unparking work with no attempt behind it. Name them **by row**; do **not** reproduce the
      transition table, and add no guard.
- [x] Leave the **guard numbers** as they are: the two new rows are ungated, so `0046_01` adds no guard and
      guards 1–3 keep both their numbering and their meaning (`design.md` §7). Only the guards' destination
      **values** move, per the bullets above.
- [x] Leave the report obligations, the atomicity scoping, and the hard rules untouched, `Never set `done``
      included.
- Verify: `rg -n 'pending' commands/backlog-edit.md` returns nothing;
  `rg -n 'backlog. → .ready|ready. → .backlog' commands/backlog-edit.md` shows both new rows.

## 9. `commands/backlog.md` and `commands/backlog-run.md` — the view and the runner front doors

- [x] `commands/backlog.md`: re-point *an empty ready set means no `pending` entry remains* to *no entry
      carries the `ready` status* — and, per `design.md` §2 consequence 1, state that this is **not** the
      same as an empty backlog and point at `/ptp:backlog-edit` for `backlog → ready`. The
      readiness-is-`status`-alone clause and the citation of `ptp-backlog`'s ready-set definition are
      unchanged.
- [x] `commands/backlog.md`: in the withheld-advisory paragraph, re-point *an advisory computed anyway
      would name **all five** statuses* to a count-neutral phrasing — *every status in the schema's `status`
      enum* (`design.md` §4). The advisory's withholding bound, its ground, and the `malformed-file` sentence
      are unchanged. Leave the loop-terminal and bucket counts elsewhere in the backlog surfaces alone —
      they are not enum sizes.
- [x] `commands/backlog.md`: leave the stale `in-progress` flag's *"in-progress with a pending run
      baseline"* wording **byte-identical** — it is English, not a status (`design.md` §1).
- [x] `commands/backlog-run.md`: verify it names **no** status value and that *Which epics are ready, and in
      what order, is `ptp-backlog`'s definition* still delegates. Make no edit unless a status value is
      found.
- Verify: `rg -n 'pending' commands/backlog.md` returns only the run-baseline flag wording;
  `rg -n 'all five' commands/backlog.md` returns nothing;
  `rg -n 'pending|ready' commands/backlog-run.md` shows no status value.

## 10. Whole-repo consistency sweep

- [x] `rg -n '\bpending\b' skills/ commands/ README.md` and confirm every surviving hit falls into one of
      exactly four buckets: `applied (review pending)`; `/ptp:backlog`'s run-baseline wording; a non-backlog English
      *pending* in a file this slice never touches — all of them **under `skills/`**, so the one command
      covers them: `skills/openspec-*/SKILL.md` and `skills/ptp-telemetry*/SKILL.md`; or one of the **three
      surfaces owned by another slice** — `skills/ptp-github-projects-mcp/SKILL.md` and
      `skills/ptp-config/SKILL.md`, which carry the `backlog.statusOptions` member set that `0046_01` widens
      (`design.md` §0), and `README.md`, which is `0046_04`'s. **Report** the third and fourth kinds; edit
      neither. A hit that fits no bucket is a **STOP**.
- [x] Confirm no file this slice edited states a count of `status` enum values, and that none of them writes
      `in-review` a transition, a performer, or a report line.
- [x] Confirm `skills/ptp-backlog/SKILL.md`, `README.md`, and `openspec/specs/**` are unmodified by this
      change. Check it **positively rather than by a whole-tree diff**: `git diff --name-only -- README.md
      skills/ptp-backlog/SKILL.md openspec/specs/` must be **empty**, and every shipped file that *is*
      modified must be one this slice's tasks named. Expect **seven**: the three `ptp-backlog-*` skills,
      `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog.md`, and
      `commands/backlog-continue.md` (its two row citations alone). `commands/backlog-run.md` is
      **verification-only** and SHALL be **absent** from the diff unless task 9 actually found a status
      value in it — its absence is the expected result, not a missed task. A bare `git diff --name-only` is **not** the check: it is scoped to neither this
      change nor a clean starting tree, `openspec/` may be ignored in the host repo so the change folder
      need not appear in it at all, and it attributes nothing.

## 11. Validate

- [x] `npx -y openspec validate 0046_02_ready-split-consumer-alignment --strict` passes.
- [x] Confirm the two deltas under `specs/` still match the shipped surfaces: the `backlog-run` delta's
      seven MODIFIED requirements name `ready` wherever the skill does, and the `backlog-continue` delta's
      one MODIFIED requirement matches `skills/ptp-backlog-continue/SKILL.md`'s no-chaining behavior **and
      its re-worded report-shape-1 pointer** — the delta's second scenario and the skill's closing pointer
      must not disagree about whether finishing an entry can make another ready.

## 12. Close the deferred `backlog` capability gap (added at code review)

- [x] Author `specs/backlog/spec.md` with five MODIFIED requirements — `/ptp:backlog-add` creates one
      backlog entry from a free-text request; a creation whose commit did not land leaves one repairable
      orphan shape; the status commit selects a board option from the resolved table and refuses when
      none exists; every writer takes a pre-dispatch snapshot and binds every decision to it; and a
      settling edit's `runBaseline` clear is a payload write dispatched before the status
      commit — re-pointing each from the retired `pending` value onto `backlog`/`ready` exactly as
      `commands/backlog-add.md` and `skills/ptp-backlog-write/SKILL.md` already ship it. The first four
      are exactly the requirements `0046_01`'s delta deferred here; the fifth is re-pointed for the same
      reason though `0046_01` did not enumerate it.
- [x] Confirm the delta **removes no scenario**: every `#### Scenario:` heading the current
      `openspec/specs/backlog/spec.md` carries on those five requirements SHALL survive into the delta,
      each body otherwise verbatim except for `design.md` §1's substitutions. A MODIFIED requirement
      replaces the whole requirement at archive, so a dropped scenario is a silently removed obligation
      — which this slice's non-goals forbid.
- [x] `npx -y openspec validate 0046_02_ready-split-consumer-alignment --strict` passes with the new delta
      present.
