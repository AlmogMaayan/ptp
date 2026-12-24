## ADDED Requirements

### Requirement: Beat 2 records the capsule it writes

When beat 2 of `/ptp:plan-multiple` writes its decompose capsule into the new epic container, it SHALL save `stages/brainstorm-run.json` in that container right after it, before any member starts.  The record SHALL carry `dispatch` under that field's copy and omit rules.

A failed record write or a left-out `dispatch` SHALL NOT change beat 2's return or add a line to it.

#### Scenario: A container capsule is recorded

- **WHEN** a fresh split of a free-text request writes its capsule into `0092_00_big/` in a Claude run at `opus.high`
- **THEN** `0092_00_big/stages/brainstorm-run.json` is `completed` with `dispatch` `opus` / `high` before any member starts

#### Scenario: A failed record write keeps the slice list valid

- **WHEN** beat 2 cannot write the capsule's record
- **THEN** it still returns only the `PLAN-MULTIPLE-SLICES` block, and the members run

### Requirement: The report names missing brainstorm records

Before any member starts, the outer session SHALL run a record check: when beat 2 put `brainstorm.md` into a change folder, it SHALL read `stages/brainstorm-run.json` there.

Step 6 SHALL report a capsule whose record is missing, unreadable or without a usable `dispatch`, SHALL name a record that moved with its brainstorm, and SHALL relay every record notice a member returned.  None of these SHALL block a step or make the run unsuccessful.

#### Scenario: A missing capsule record is reported

- **WHEN** beat 2 wrote a capsule into `0092_00_big/` and no `stages/brainstorm-run.json` is there
- **THEN** every member still runs, and the report says that the record for `0092_00_big` is missing

#### Scenario: An older parent without a record is not a gap

- **WHEN** a split moves a `brainstorm.md` whose parent holds no `stages/brainstorm-run.json`
- **THEN** the report names the moved file and reports no missing record

#### Scenario: A member's notice is relayed

- **WHEN** a successful member reports that its record has no `dispatch`
- **THEN** the report repeats that notice for its slice, and the slice still counts as a success

## MODIFIED Requirements

### Requirement: Fan-out results are joined, verified, and reported deterministically

After every beat-3 member has returned, `/ptp:plan-multiple` SHALL, in the outer session and in this
order: (1) join all member results, recording a failed or refused member rather than dropping it;
(2) read each slice's `proposal.md`, confirm the split cross-reference line is present, and append it
when missing or thin — the one sanctioned exception to letting `/ptp:plan` author the proposal —
except that when a failed or refused member left no `proposal.md`, the command SHALL record that
slice as unverified and preserve its failure outcome rather than creating a `proposal.md` or
attempting an undefined read; and
(3) emit the step-6 report sorted by **ascending change id**, listing every slice's scope,
dependency, validation result, and recommended apply model/effort, plus every member failure. The
report SHALL also carry two non-member fields:
whether a monolithic plan was deleted (and which id), and — **only when every member succeeded** —
the exact next command `/ptp:apply <first-slice-id>`. When any member failed or was left
cross-reference-unverified, the report SHALL name those slices and SHALL offer **no** apply command,
so a failed run never recommends applying an unplanned slice.

The report's content SHALL be a function of the joined member results, beat-2's deterministic
terminal metadata (the slice list and the monolith-deletion outcome) and the pre-member record check alone, and SHALL NOT vary with
member completion order, so that a parallel run and a serial run over the same joined results produce
the same report content. When any member failed, the command
SHALL NOT report the overall run as successful. The command SHALL NOT invoke or chain `/ptp:apply`
under any circumstance.

#### Scenario: Report order does not follow completion order

- **WHEN** the members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` return in that order
- **THEN** the report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*`, with content identical to
  the report the same three member results would have produced in any other completion order

#### Scenario: Cross-reference verification happens after the join

- **WHEN** members are running concurrently
- **THEN** no `proposal.md` is read or amended for cross-reference verification until every member
  has returned

#### Scenario: A failed member is reported, not dropped

- **WHEN** one member fails while the others succeed, leaving no `proposal.md` for its slice
- **THEN** the joined report includes that member's failure, that slice is recorded as
  cross-reference-unverified rather than having a `proposal.md` created for it, the report offers no
  `/ptp:apply` next command, and the overall run is not reported as successful

#### Scenario: A record gap does not depend on completion order

- **WHEN** the record check found no capsule record, and the same member results arrive in two different orders
- **THEN** both reports name the missing record in the same place, with the same content

### Requirement: A split parent's stage records are dropped with it

When `/ptp:plan-multiple` step 4 splits a parent that has an `openspec/changes/<id>/` folder, the parent's `stages/` folder SHALL be deleted with it on either split path.

When step 4 moves `brainstorm.md` into another change folder, it SHALL first move `stages/brainstorm-run.json`, if present, unchanged into that folder's `stages/`.  A failed record move SHALL NOT stop the split.  No other `stages/` file SHALL move, and none SHALL move to `openspec/brainstorms/`.

On a path that moves nothing — container mode, a folderless re-cut, or a `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input — the command SHALL leave `stages/` as it is.

#### Scenario: A re-cut drops the parent's stage records

- **WHEN** `/ptp:plan-multiple` re-cuts `0001_03_bulk-load-seam`, whose folder holds `brainstorm.md`, `analysis.md`, `stages/brainstorm.json` and `stages/plan.json`
- **THEN** `brainstorm.md` and `analysis.md` move as before, no child folder and no `openspec/brainstorms/` path holds a `stages/` file from the parent, and the parent folder is gone

#### Scenario: A fresh decomposition does not move stage records into the first slice

- **WHEN** `/ptp:plan-multiple 0090_01_big` splits in fresh mode under new epic `0092`, and `0090_01_big` holds `prompt.md`, `stages/plan.json` and one other file `notes.txt`
- **THEN** `prompt.md` moves into `0092_00_big/`, `notes.txt` moves into `0092_01_…`, and neither `0092_00_big/` nor any slice holds the parent's `stages/plan.json`

#### Scenario: An opus re-cut fallback keeps the stage records

- **WHEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` under the opus re-cut input for `0001_03_bulk-load-seam`, whose folder holds `stages/plan.json`
- **THEN** `openspec/changes/0001_03_bulk-load-seam/stages/plan.json` is still there afterward

#### Scenario: A moved brainstorm takes its run record along

- **WHEN** a fresh split of `0090_01_big` moves its `brainstorm.md` into `0092_00_big/`, and `0090_01_big/stages/` holds `brainstorm-run.json`, `brainstorm.json` and `plan-run.json`
- **THEN** `0092_00_big/stages/` holds only `brainstorm-run.json`, unchanged

#### Scenario: A brainstorm moved out of the change folders loses its record

- **WHEN** an opus re-cut moves the parent's `brainstorm.md` to `openspec/brainstorms/`
- **THEN** the parent's `stages/brainstorm-run.json` is deleted with the parent
