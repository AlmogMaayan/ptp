# review-loop — footprint-scoped code-marker fingerprint (v2)

## MODIFIED Requirements

### Requirement: The code review-convergence marker carries a content fingerprint

A `kind = code` marker SHALL carry a `gateState` naming the terminal vocabulary of the run that produced
it — `"BOTH_PHASES_DONE"`, `"PHASE1_DONE_CODEX_SKIPPED"`, `"PHASE1_CAP"`, or `"PHASE2_CAP"` for a
two-phase `-full` run, and `"LOOP_DONE"` or `"LOOP_CAP"` for a standalone single-reviewer `kind = code`
loop run — so a mode-skipped run is never flattened into a plain both-phases run by a later reader.
`terminalState` SHALL keep its two-value `"converged"` / `"cap-reached"` domain; the mode-skip green
state SHALL be recorded as `"converged"`.

The `gateState` SHALL be sourced from the run's **own terminal outcome**, not solely from the verdict
list a `-full` command renders past its Phase-1 gate: a Phase-1 cap STOPs before that summary, and it
SHALL still write a marker with `terminalState: "cap-reached"` and `gateState: "PHASE1_CAP"`. Conversely,
the `ptp-review` workflow agent's `"FIX_TARGET_ESCALATION"` return SHALL NOT be mapped to any
`gateState` and SHALL write **no** marker, that value being a dispatch signal returned before any edit
for the triggering finding set rather than a terminal outcome; the re-spawned escalated run performs the
write when it terminates.

A `kind = code` marker SHALL additionally carry a `fingerprint` object describing **the content the
review evaluated**, with fields `version` (the integer `2` for the algorithm defined here), `algorithm`
(the string `"sha256"`), `value` (the composite hex digest), `footprint` (the path set the digests were
taken over, recorded verbatim so a later reader recomputes over exactly the writer's paths), and
`inputs` (the individual component digests and scalars, recorded so that a mismatch can be attributed to
a component rather than reported as an opaque boolean).

The fingerprint SHALL claim only that **the content this review evaluated has not moved**, and SHALL
NOT be defined so as to claim that the working tree as a whole is unchanged. Content outside the
reviewed change's own footprint is content this review did not evaluate, and is covered by the review
gate of whatever change owns it; a marker authorizes skipping a review only for its own change.

**The footprint.** The `footprint` object SHALL carry three bytewise-sorted, duplicate-free lists of
repository-root-relative, forward-slash-separated paths, captured at marker-write time:

- `codeTracked` — every path returned by `git diff --no-renames --name-only -z <merge base>`, the
  **one-revision form**;
- `codeUntracked` — every path returned by `git ls-files --others --exclude-standard -z --full-name`;
- `contract` — the change folder's **review contract set** (`tasks.md`, `proposal.md`, `design.md`, and
  every `specs/**/spec.md`, relative to `openspec/changes/<change-id>/`), recorded for attribution.

The footprint SHALL be captured at the same ordering point as the fingerprint itself — after the run's
final fix edit and final verification, immediately before the marker write — so that every file the
review evaluated, including files the review's own fixes touched, falls inside it. The marker-directory
exclusion SHALL be applied **at capture**, so that no path under any `openspec/changes/*/stages/`
directory ever enters a recorded list, and a reader SHALL apply no further exclusion of its own. A
footprint whose lists are empty because the change touched no tracked and no untracked file SHALL be a
valid footprint, distinct from an uncomputable fingerprint.

The `value` SHALL be the `sha256` of the LF-joined sequence of the literal domain tag
`ptp-code-fingerprint/2`, the base branch name, the merge base, the footprint digest, the tracked
digest, the untracked digest, and the contract digest, where:

- the **base branch** is the base branch `ptp-branch-guard` recognizes (`master`, else `main`);
- the **merge base** is `git merge-base HEAD <base branch>`;
- the **footprint digest** is the `sha256` over the LF-joined lines `T\0<path>` for each `codeTracked`
  path, then `U\0<path>` for each `codeUntracked` path, then `C\0<relpath>` for each `contract` path,
  each list in bytewise-sorted order and the three groups in that fixed order;
- the **tracked digest** is the `sha256` of the bytes of
  `git diff --no-renames --no-ext-diff --no-textconv --no-color <merge base> -- :(literal)<path> …`
  taken over **exactly** the recorded
  `codeTracked` paths in bytewise-sorted order, and is the `sha256` of the empty byte string when that
  list is empty, the command not being run at all;
- the **untracked digest** is the `sha256` over the LF-joined `<path>\0<sha256 of bytes>` lines — or
  `<path>\0<absent>` where the path does not exist at hash time — for **exactly** the recorded
  `codeUntracked` paths in bytewise-sorted order; `git ls-files --others --exclude-standard` SHALL NOT
  be re-run when the fingerprint is recomputed;
- the **contract digest** is the `sha256` over the LF-joined, bytewise-path-sorted
  `<relpath>\0<sha256 of bytes>` lines for the change folder's review contract set **enumerated by rule
  at the moment of computation**, not from the recorded `contract` list, where a member that does not
  exist contributes `<relpath>\0<absent>`.

The one-revision `git diff` rule SHALL apply to both the `--name-only` capture and the scoped diff:
written with neither `..` nor `...`, it diffs the merge base against the **working tree** including
staged and unstaged changes, because ptp never commits during apply or review and the reviewed work is
therefore uncommitted; the two-dot and three-dot forms are commit-to-commit and SHALL NOT be used, both
omitting the working tree entirely.

`--no-renames` SHALL be mandatory on the scoped tracked diff, because rename detection under a pathspec
can pair a footprint path against a counterpart outside that pathspec, which would make the digest a
function of content the footprint deliberately excludes and could differ between writer and reader.
Each recorded path SHALL be passed with `:(literal)` pathspec magic, so that a path containing glob or
pathspec-magic characters selects itself and nothing else.

`--no-renames` SHALL likewise be mandatory on the **`--name-only` capture**, for an independent reason:
under the default rename detection `git diff --name-only` reports a rename as its destination path
alone, so the source path — a deletion the review evaluated — would never enter `codeTracked` and no
digest would cover it, letting that file be restored after the marker was written without denying the
skip. With `--no-renames` a rename renders as an unpaired deletion and an unpaired addition, so both
paths enter `codeTracked`.

The scoped tracked diff SHALL additionally be taken with `--no-ext-diff`, `--no-textconv`, and
`--no-color`, so that its hashed bytes never depend on an external diff driver, a `textconv` filter
(either of which can render differing content identically, and either of which can be introduced via
`.gitattributes` between write and read), or a terminal's color settings. Writer and reader SHALL use
the byte-identical invocation.

Every capture, digest, and read-time recomputation command SHALL be executed with the **repository root**
as its working directory, and `git ls-files` SHALL be passed `--full-name`, because that command is
otherwise implicitly scoped to — and renders paths relative to — the current directory, which would
silently omit untracked paths outside a subdirectory and record the remainder under wrong path strings.

Both capture commands SHALL be NUL-delimited (`-z`), so that no recorded path is C-quoted. In their
default output git C-quotes any path carrying a non-ASCII or shell-special byte, and a quoted string
recorded as a path matches nothing when passed back as a `:(literal)` pathspec — which would drop that
file from the footprint silently and identically for writer and reader, authorizing every later edit to
it. That is silent under-scoping and SHALL NOT be reachable through an ordinary filename.

Paths SHALL be hashed as their raw bytes and sorted bytewise over those same bytes, so that ordering is
locale-independent. A captured path containing an LF byte, which the LF-joined serializations above
cannot represent unambiguously, or a captured path that is not valid UTF-8, which has no faithful
JSON-string representation and so could not round-trip identically between writer and reader, SHALL make
the fingerprint **uncomputable** and be handled by the omit-the-field rule below, never serialized
ambiguously.

The footprint digest SHALL be a fingerprint input rather than merely recorded metadata, so that a
footprint mismatch is attributable as its own component and so that the composite value commits to the
exact path set the other digests were taken over: an altered `footprint` moves the value and the marker
fails recomputation rather than authorizing a skip over a narrower set than the writer hashed.

The contract digest SHALL be computed by hashing those files directly rather than through git, because
`openspec/` may be gitignored (it is in this repository), which would otherwise make the marker blind to
a `tasks.md` edit. `HEAD` SHALL NOT be a fingerprint input, so a content-preserving commit does not
invalidate a valid marker. A marker SHALL never be an input to its own digest. `TLDR.md`,
`brainstorm.md`, and `effort.md` SHALL be excluded from the contract set, none of them being loaded by a
code review.

The fingerprint SHALL be computed **after the run's final fix edit and final verification**, immediately
before the marker write, so it describes the state the reviewer signed off. If any input cannot be
computed — no git, no merge base, a command error, an unreadable file, or a captured path carrying an
LF byte or invalid UTF-8 — the marker SHALL still be
written with the `fingerprint` field **omitted entirely** and the omission noted; there SHALL be no
partial fingerprint and no fabricated one, and an empty footprint SHALL NOT be substituted for an
uncomputable one.

#### Scenario: A converged code review records a footprint-scoped recomputable fingerprint

- **WHEN** a `/ptp:review-full` run over a change converges and writes `stages/code.json`
- **THEN** the marker carries `fingerprint.version: 2`, `fingerprint.algorithm: "sha256"`, a `value`, a `footprint` object carrying `codeTracked`, `codeUntracked` and `contract`, and an `inputs` object carrying `baseBranch`, `mergeBase`, `footprintDigest`, `trackedDigest`, `untrackedDigest` and `contractDigest`, and recomputing the value while nothing has changed yields the identical `value`

#### Scenario: An edit outside the footprint leaves the marker valid

- **WHEN** a file that is in neither `footprint.codeTracked` nor `footprint.codeUntracked` is edited, or a brand-new file is created, after the marker was written
- **THEN** the recomputed value equals the recorded one, because every digest is taken over exactly the recorded footprint and the contract set, and the marker remains eligible

#### Scenario: An edit inside the footprint invalidates the marker

- **WHEN** any file listed in `footprint.codeTracked` or `footprint.codeUntracked` is edited after the marker was written
- **THEN** the recomputed tracked digest or untracked digest — and therefore the composite value — differs from the recorded one

#### Scenario: A deletion or rename inside the footprint invalidates the marker

- **WHEN** a path listed in `footprint.codeTracked` is deleted or renamed away, or a path listed in `footprint.codeUntracked` no longer exists
- **THEN** the scoped diff renders the tracked path as a deletion, or the untracked path hashes as `<absent>`, so the composite value differs from the recorded one and the marker is invalid; the rename's new path is outside the footprint and is hashed by nothing

#### Scenario: A tasks.md edit changes the fingerprint even though openspec is gitignored

- **WHEN** a `- [ ]` line in the change folder's `tasks.md` is flipped to `- [x]` after the marker was written, in a repository where `/openspec/` is gitignored
- **THEN** the recomputed contract digest — and therefore the composite value — differs from the recorded one, even though `git diff`, `git status`, and `git ls-files --others --exclude-standard` all report no change

#### Scenario: A spec delta added after the write is caught by re-enumeration

- **WHEN** a new `specs/<capability>/spec.md` is added to the change folder after the marker was written
- **THEN** the contract digest, enumerated by rule rather than from the recorded `contract` list, includes the new file and the composite value differs from the recorded one

#### Scenario: A moved merge base invalidates the marker

- **WHEN** the branch is rebased or the base branch advances so that `git merge-base HEAD <base branch>` resolves to a different commit
- **THEN** the recomputed merge-base input differs and the composite value no longer matches the recorded one

#### Scenario: A content-preserving commit does not invalidate the marker

- **WHEN** the working tree is committed with no byte changed and the merge base is unchanged
- **THEN** the recomputed value equals the recorded one, because `HEAD` is not a fingerprint input

#### Scenario: An empty footprint is valid and an uncomputable one omits the field

- **WHEN** the change's merge-base diff names no path and no untracked path exists, every capture command having succeeded
- **THEN** the footprint's code lists are empty, the digests are computed over that empty input, and the marker carries a normal fingerprint — whereas if any capture or digest command had failed, the marker would instead have been written with no `fingerprint` field at all and the omission noted, and the terminal state the review reached would be unchanged either way

#### Scenario: A renamed file's source path is still covered by the footprint

- **WHEN** a file the review evaluated was renamed before the marker was written, and the old path is later restored in the working tree
- **THEN** the `--no-renames` capture had recorded both the old and the new path in `codeTracked`, the scoped diff over the old path differs from what was recorded, and the marker is invalid

#### Scenario: A path git would C-quote is still recorded and still denies

- **WHEN** the change touches a file whose path carries a non-ASCII or shell-special byte, so that git's default output would render it C-quoted, and that file is edited after the marker was written
- **THEN** the NUL-delimited capture recorded the raw path, the `:(literal)` pathspec selects that very file, the recomputed digest differs from the recorded one, and the marker is invalid — the path having never been silently dropped from the footprint

#### Scenario: The mode-skip green state is recorded distinguishably

- **WHEN** a `/ptp:review-full` run converges Phase 1 and skips a Codex Phase 2 per `codex.mode`
- **THEN** the marker records `terminalState: "converged"` and `gateState: "PHASE1_DONE_CODEX_SKIPPED"` with `reviewers: ["superpowers"]`, so a later report can name the skip instead of flattening it into a both-phases run

#### Scenario: A Phase-1 cap still writes a cap-reached marker

- **WHEN** a `kind = code` `-full` run's Phase 1 reaches its iteration cap and STOPs at the Phase-1 gate, before the combined-summary verdict list is reached
- **THEN** the single combined write still happens, recording `terminalState: "cap-reached"`, `gateState: "PHASE1_CAP"`, and `reviewers: ["superpowers"]` — and that marker authorizes no skip, condition 2 of the skip predicate rejecting it

#### Scenario: A fix-target escalation writes no marker

- **WHEN** the `ptp-review` workflow agent returns `terminalState: "FIX_TARGET_ESCALATION"`, a dispatch signal emitted before any edit for the triggering finding set
- **THEN** no `stages/code.json` is written and no `gateState` is assigned, the phases not having resolved; the workflow's single re-spawned escalated run performs the write when it reaches a terminal state

### Requirement: A code marker authorizes skipping a review only under six conjunctive conditions

An otherwise-mandatory `/ptp:review-full` SHALL be skipped only on a code marker satisfying every condition below.

A caller MAY skip an otherwise-mandatory `/ptp:review-full` for a change **only** when all six of the
following hold, evaluated at the moment the review would have been invoked:

1. `openspec/changes/<change-id>/stages/code.json` exists, is readable, parses as JSON, and its `kind`
   is exactly `"code"`.
2. Its `terminalState` is `"converged"` (a `"cap-reached"` marker SHALL never authorize a skip). The
   `gateState` SHALL be reported and SHALL NOT decide *this* condition; a `"PHASE1_DONE_CODEX_SKIPPED"`
   marker satisfies condition 2, that state already being a green, gate-success terminal state under
   `ptp-codex-mode`. Reviewer sufficiency is decided solely by condition 6.
3. It carries a **well-formed** `fingerprint` whose `version` and `algorithm` the reader recognizes.
   Well-formed means the whole object is present: `version`, `algorithm`, `value`, a `footprint` object
   carrying all three lists by name (`codeTracked`, `codeUntracked`, `contract` — any of which may be
   empty), and an `inputs` object carrying all six component entries by name (`baseBranch` and
   `mergeBase`, which are a branch name and a commit id rather than digests, plus `footprintDigest`,
   `trackedDigest`, `untrackedDigest`, and `contractDigest`). A fingerprint that is merely *partial* is
   **malformed** and therefore ineligible. A `version` the reader does not recognize — including
   `version: 1`, the superseded repo-wide algorithm, which SHALL NOT be recognized by a reader
   implementing the algorithm above — makes the marker ineligible, with the fail-closed consequence that
   the review runs exactly as it would without any marker.
4. The fingerprint **recomputed at check time** equals the recorded `value`. The recomputation SHALL use
   the marker's recorded `footprint` as its path set — never a path set re-derived at check time — and
   SHALL enumerate the contract set by rule.
5. `rank(marker.minSeverity, absent read as "low") <= rank(the currently resolved review.minSeverity)` —
   a run that converged at a stricter floor proves the looser requirement, and the converse does not
   hold.
6. The marker's `reviewers` set is **sufficient for the reviewer set a `/ptp:review-full` invoked at
   this moment would run**, per `ptp-codex-mode`'s decision contract resolved at check time. The
   reader SHALL perform that resolution — the `codex.mode` value *and*, under `auto`, the `codex`
   CLI-presence test that contract already specifies — at the moment it evaluates the marker, and
   SHALL NOT read a mode captured in the marker or otherwise cached from the marker's write time.
   Neither `codex.mode` nor the presence of the `codex` CLI is stable between the review that wrote
   the marker and this evaluation, and it is the *current* requirement the skip must satisfy.
   Sufficiency is defined as:

   - When the decision contract would run **both** phases — `codex.mode = required`, and
     `codex.mode = auto` with the `codex` CLI **present** — `reviewers` SHALL contain **both**
     `"superpowers"` and `"codex"`, the two agents a completed two-phase run always comprises in
     either `roles.main` direction. **Every** single-reviewer marker SHALL therefore be ineligible:
     neither the `["superpowers"]` marker a standalone `/ptp:review-loop` writes, nor the `["codex"]`
     marker a standalone `/ptp:codex-review-loop` writes (both `gateState` `"LOOP_DONE"`), nor a
     `PHASE1_DONE_CODEX_SKIPPED` marker written while the CLI was absent — a lone `"codex"` being no
     more sufficient than a lone `"superpowers"`, since what is required is both phases and not merely
     the Codex one.
   - When the decision contract would run **one** phase — `codex.mode = off`, and `codex.mode = auto`
     with the `codex` CLI **absent**, both of which make a single-reviewer terminal state the run's own
     green outcome — a single-reviewer marker SHALL be sufficient.

   This is keyed on what a review run **now** would produce, not on what the marker's run happened to
   face: a user who installs the `codex` CLI under `auto` thereby makes the second reviewer part of the
   review the skip would replace, and a marker recording one reviewer no longer stands in for it.
   `gateState` remains reported and never deciding — `reviewers` is the load-bearing field, so a
   marker whose `gateState` and `reviewers` disagree (a combination no writer defined by this
   capability can produce) is decided by `reviewers` alone.

Any other outcome — absent, unreadable, malformed, wrong-`kind`, `cap-reached`, fingerprint-less,
unrecognized-version, mismatched, weaker-floor, or reviewer-insufficient — SHALL make the marker
ineligible, and an ineligible marker SHALL cause the review to run exactly as it does without this
feature. Ineligibility SHALL never be an error, a refusal, or a halt, and SHALL NOT be reported as a
failure. Evaluating eligibility SHALL NOT write, repair, or delete the marker.

A caller that skips a review on this basis SHALL report the skip explicitly, naming the marker's
`timestamp`, `reviewers`, `gateState`, and `minSeverity`, and SHALL NOT report a review as having run in
that invocation. A caller that finds an ineligible marker SHALL name the reason it was ineligible.

#### Scenario: A marker whose fingerprint recomputes over its recorded footprint authorizes the skip

- **WHEN** all six conditions hold and the value recomputed over the marker's recorded `footprint` equals the recorded `value`
- **THEN** the caller skips the otherwise-mandatory `/ptp:review-full` for that change and reports the skip with the marker's evidence

#### Scenario: A version-1 marker authorizes nothing

- **WHEN** a `stages/code.json` carries `fingerprint.version: 1`
- **THEN** condition 3 fails on an unrecognized version, the marker is ineligible, and `/ptp:review-full` runs exactly as it would without any marker — no error, no refusal, no halt

#### Scenario: A fingerprint missing its footprint object is malformed

- **WHEN** a marker carries `version: 2`, a `value`, and a full `inputs` object but no `footprint`
- **THEN** condition 3 fails, because the reader cannot recompute over the writer's path set, and the marker is ineligible

#### Scenario: An edited footprint does not narrow what the marker covers

- **WHEN** a marker's recorded `footprint.codeTracked` is edited to remove a path, leaving `value` untouched
- **THEN** the recomputed footprint digest differs, the composite value no longer equals the recorded `value`, condition 4 fails, and the marker is ineligible

#### Scenario: A cap-reached marker never authorizes a skip

- **WHEN** a marker records `terminalState: "cap-reached"` and a fingerprint that still recomputes to its recorded value
- **THEN** condition 2 fails and `/ptp:review-full` runs

#### Scenario: A single-reviewer marker is rejected under codex.mode = required

- **WHEN** the marker records `terminalState: "converged"`, `gateState: "LOOP_DONE"`, and `reviewers: ["superpowers"]` — written by a standalone `/ptp:review-loop` run — its fingerprint still matches, and the `codex.mode` resolved at check time is `required`
- **THEN** condition 6 fails, the marker is ineligible, and the mandatory two-phase `/ptp:review-full` runs exactly as it would without any marker, the report naming reviewer insufficiency under `required` as the reason

#### Scenario: A codex-only single-reviewer marker is rejected under codex.mode = required just as a superpowers-only one is

- **WHEN** the marker records `terminalState: "converged"`, `gateState: "LOOP_DONE"`, and `reviewers: ["codex"]` — written by a standalone `/ptp:codex-review-loop` run — its fingerprint still matches, and the `codex.mode` resolved at check time is `required`
- **THEN** condition 6 fails because `reviewers` does not contain both `"superpowers"` and `"codex"`, the marker is ineligible, and the mandatory two-phase `/ptp:review-full` runs — the presence of `"codex"` alone never satisfying a mode that mandates both phases

#### Scenario: The same single-reviewer marker is accepted when the current mode requires no second reviewer

- **WHEN** that same `LOOP_DONE` marker is evaluated while the `codex.mode` resolved at check time is `off`, or is `auto` with the `codex` CLI absent
- **THEN** condition 6 holds, a review run now requiring no second reviewer, and the marker is eligible on the strength of the other five conditions

#### Scenario: Installing the codex CLI under auto makes a single-reviewer marker ineligible

- **WHEN** a converged single-reviewer marker (`gateState: "LOOP_DONE"` or `"PHASE1_DONE_CODEX_SKIPPED"`, `reviewers: ["superpowers"]`) whose fingerprint still matches is evaluated while `codex.mode` resolves to `auto` and the `codex` CLI is now present on PATH
- **THEN** condition 6 fails, because a `/ptp:review-full` invoked at this moment would run both phases and the marker records only one, and the review runs exactly as it would without any marker

#### Scenario: Reviewer sufficiency is resolved at check time, never inherited from the marker

- **WHEN** a marker was written while `codex.mode` was `off` and `codex.mode` is `required` by the time a caller evaluates it
- **THEN** condition 6 is decided against the `required` resolved now — not against any mode captured in, or inferred from, the marker — and the marker is ineligible

#### Scenario: A mismatched fingerprint runs the review with the reason named

- **WHEN** the recomputed fingerprint differs from the recorded value
- **THEN** condition 4 fails, the review runs exactly as it would without a marker, and the report names the mismatch and the component that changed — `footprintDigest` included among the components it can name

#### Scenario: A weaker recorded floor is rejected

- **WHEN** the marker records `minSeverity: "critical"` and the currently resolved `review.minSeverity` is `low`
- **THEN** condition 5 fails and the review runs, because convergence at Critical-only does not prove cleanliness at every severity

#### Scenario: A stricter recorded floor is accepted

- **WHEN** the marker records `minSeverity: "low"` (or omits the field, which reads as `low`) and the currently resolved `review.minSeverity` is `high`
- **THEN** condition 5 holds, the recorded run having converged against a strictly larger finding set

#### Scenario: An absent marker is exactly today's behavior

- **WHEN** no `stages/code.json` exists for the change — as for every change created before this capability
- **THEN** the marker is ineligible, the review runs, no error or refusal is produced, and no migration or backfill is performed

#### Scenario: The eligibility check never mutates the marker

- **WHEN** a caller evaluates a malformed or mismatched marker
- **THEN** it does not repair, overwrite, or delete the file; producing a marker remains the reviewer's job
