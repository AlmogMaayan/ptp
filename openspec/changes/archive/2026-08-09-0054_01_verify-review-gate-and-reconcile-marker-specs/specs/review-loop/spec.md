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
review evaluated**, with fields `version` (the integer `1` for the algorithm defined here), `algorithm`
(the string `"sha256"`), `value` (the composite hex digest), and `inputs` (the individual component
digests, recorded so that a mismatch can be attributed to a component rather than reported as an opaque
boolean).

The `value` SHALL be the `sha256` of the LF-joined sequence of the literal domain tag
`ptp-code-fingerprint/1`, the base branch name, the merge base, the tracked digest, the untracked
digest, and the contract digest, where:

- the **base branch** is the base branch `ptp-branch-guard` recognizes (`master`, else `main`);
- the **merge base** is `git merge-base HEAD <base branch>`;
- the **tracked digest** is the `sha256` of the bytes of `git diff <merge base>` — the **one-revision
  form**, written with neither `..` nor `...`, which diffs the merge base against the **working tree**
  including staged and unstaged changes, because ptp never commits during apply or review and the
  reviewed work is therefore uncommitted; the two-dot and three-dot forms are commit-to-commit and SHALL
  NOT be used, both omitting the working tree entirely and so carrying none of the state the fingerprint
  must describe;
- the **untracked digest** is the `sha256` over the LF-joined, bytewise-path-sorted
  `<path>\0<sha256 of bytes>` lines for every path returned by
  `git ls-files --others --exclude-standard`;
- the **contract digest** is the `sha256` over the LF-joined, bytewise-path-sorted
  `<relpath>\0<sha256 of bytes>` lines for the change folder's **review contract set** — `tasks.md`,
  `proposal.md`, `design.md`, and every `specs/**/spec.md` — where a member that does not exist
  contributes `<relpath>\0<absent>`.

Each of the three digests above SHALL be computed over its stated scope **less the marker-directory
exclusion defined below**, which applies to all three and is not a property of the contract digest
alone.

The contract digest SHALL be computed by hashing those files directly rather than through git, because
`openspec/` may be gitignored (it is in this repository), which would otherwise make the marker blind to
a `tasks.md` edit. `HEAD` SHALL NOT be a fingerprint input, so a content-preserving commit does not
invalidate a valid marker. `TLDR.md`, `brainstorm.md`, and `effort.md` SHALL be excluded from the
contract set, none of them being loaded by a code review.

**Marker directories SHALL be excluded from all three digests.** Every path under
`openspec/changes/*/stages/` — not merely the change's own `stages/` subfolder, and not merely within
the contract set — SHALL be excluded from the contract digest, the tracked digest, **and** the untracked
digest. Where `openspec/` is gitignored the exclusion is automatic for the two git-derived digests, git
being blind to the folder. Where `openspec/` **is** tracked, the exclusion SHALL be effected explicitly:
the tracked digest SHALL be computed from a `git diff <merge base>` carrying a path exclusion for those
paths, and the untracked digest SHALL drop those same paths from the
`git ls-files --others --exclude-standard` list before hashing.

Two independent failures make this exclusion a precondition of the feature functioning rather than an
optimization, and either alone is fatal:

- **Self-invalidation.** The fingerprint is computed immediately before the marker write, so the write
  that creates or updates `stages/code.json` lands *inside* the digests it just hashed. Without the
  exclusion no marker could ever match itself at check time, and no skip could ever be authorized —
  wherever `openspec/` is tracked the capability would be inert.
- **Sibling invalidation.** A multi-story `/ptp:full-apply` run writes one marker per story, and other
  kinds write their own markers under the same change. Without the exclusion a sibling marker — another
  kind's under this change, or any marker under another change folder — would invalidate this marker for
  a write that changed no reviewed content at all. A marker is never reviewed content.

The exclusion SHALL be **narrowing and SHALL NOT weaken the skip predicate**: it removes marker files,
and only marker files, from view. No reviewed content escapes any digest because of it, so a marker
still SHALL NOT survive any edit to any reviewed file. The writer and every reader SHALL apply the
identical exclusion, so the recomputed value stays reproducible between them.

The fingerprint SHALL be computed **after the run's final fix edit and final verification**, immediately
before the marker write, so it describes the state the reviewer signed off. If any input cannot be
computed, the marker SHALL still be written with the `fingerprint` field **omitted entirely** and the
omission noted; there SHALL be no partial fingerprint.

#### Scenario: A converged code review records a recomputable fingerprint

- **WHEN** a `/ptp:review-full` run over a change converges and writes `stages/code.json`
- **THEN** the marker carries `fingerprint.version: 1`, `fingerprint.algorithm: "sha256"`, a `value`, and an `inputs` object, and recomputing the value while nothing has changed yields the identical `value`

#### Scenario: A tasks.md edit changes the fingerprint even though openspec is gitignored

- **WHEN** a `- [ ]` line in the change folder's `tasks.md` is flipped to `- [x]` after the marker was written, in a repository where `/openspec/` is gitignored
- **THEN** the recomputed contract digest — and therefore the composite value — differs from the recorded one, even though `git diff`, `git status`, and `git ls-files --others --exclude-standard` all report no change

#### Scenario: A source edit changes the fingerprint

- **WHEN** a tracked source file is modified without being committed, or a new untracked non-ignored file is added, after the marker was written
- **THEN** the recomputed tracked digest or untracked digest — and therefore the composite value — differs from the recorded one

#### Scenario: A content-preserving commit does not invalidate the marker

- **WHEN** the working tree is committed with no byte changed and the merge base is unchanged
- **THEN** the recomputed value equals the recorded one, because `HEAD` is not a fingerprint input

#### Scenario: An uncomputable fingerprint omits the field rather than fabricating one

- **WHEN** the merge base or the diff cannot be computed at marker-write time
- **THEN** the marker is still written, with no `fingerprint` field at all and the omission noted, and the terminal state the review reached is unchanged

#### Scenario: The mode-skip green state is recorded distinguishably

- **WHEN** a `/ptp:review-full` run converges Phase 1 and skips a Codex Phase 2 per `codex.mode`
- **THEN** the marker records `terminalState: "converged"` and `gateState: "PHASE1_DONE_CODEX_SKIPPED"` with `reviewers: ["superpowers"]`, so a later report can name the skip instead of flattening it into a both-phases run

#### Scenario: A Phase-1 cap still writes a cap-reached marker

- **WHEN** a `kind = code` `-full` run's Phase 1 reaches its iteration cap and STOPs at the Phase-1 gate, before the combined-summary verdict list is reached
- **THEN** the single combined write still happens, recording `terminalState: "cap-reached"`, `gateState: "PHASE1_CAP"`, and `reviewers: ["superpowers"]` — and that marker authorizes no skip, condition 2 of the skip predicate rejecting it

#### Scenario: A fix-target escalation writes no marker

- **WHEN** the `ptp-review` workflow agent returns `terminalState: "FIX_TARGET_ESCALATION"`, a dispatch signal emitted before any edit for the triggering finding set
- **THEN** no `stages/code.json` is written and no `gateState` is assigned, the phases not having resolved; the workflow's single re-spawned escalated run performs the write when it reaches a terminal state

#### Scenario: The marker write does not invalidate the marker it just wrote

- **WHEN** a converged code review computes its fingerprint and then writes `stages/code.json`, in a
  repository where `openspec/` **is** tracked
- **THEN** recomputing the fingerprint immediately afterwards yields the recorded `value`, because the
  tracked and untracked digests exclude every `openspec/changes/*/stages/` path and therefore did not
  observe the marker write

#### Scenario: A sibling marker does not invalidate this change's marker

- **WHEN** a multi-story `/ptp:full-apply` run writes a later story's `stages/code.json`, or a
  `stages/plan.json` is written under this same change, after this change's code marker was written,
  in a repository where `openspec/` **is** tracked
- **THEN** this marker's recomputed value is unchanged, no reviewed content having changed — the
  exclusion covering every marker directory rather than only this change's own

#### Scenario: The exclusion narrows without weakening

- **WHEN** a reviewed file is edited after the marker was written — a tracked source file, an untracked
  non-ignored file, or a contract-set member — in a repository where `openspec/` is tracked
- **THEN** the recomputed value differs from the recorded one and the marker authorizes no skip, the
  exclusion having removed marker files and only marker files from view
