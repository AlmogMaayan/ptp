# Brainstorm — 0052_01_review-convergence-marker

Durable code-review convergence state so a provably-redundant `/ptp:review-full` can be skipped.

> Produced by `superpowers:brainstorming` in **autonomous mode** (invoked from `/ptp:plan`): no
> clarifying questions were asked; every ambiguity is resolved below and recorded under
> *Assumptions*.

## The problem

`/ptp:backlog-continue`'s bare flow (`skills/ptp-backlog-continue/SKILL.md` § *The bare flow*, step 4)
**unconditionally** drives `/ptp:review-full <change-id>` for every prefix in the target entry's
`changeEpics`. For the overwhelmingly common `in-review` case that epic's `/ptp:full` apply phase
(`workflows/ptp-full-apply.js` → `agents/ptp-review.md`) already ran `review-full` on that exact
change to `BOTH_PHASES_DONE` minutes earlier, against code nobody has touched since. The second run
is a full two-phase dual-reviewer loop at `opus.high` per prefix — the single most expensive step in
the whole settle path — and it re-derives a conclusion that already exists.

The reason it is unconditional is **structural, not intentional**: `ptp-review-loop` writes a durable
marker for `kind ∈ {brainstorm, artifact, prd}` (`reviews/brainstorm.json`, `reviews/plan.json`,
`reviews/prd.json`) but writes **none** for `kind = code` — "there is no code-review column in
`/ptp:status` to feed" (`skills/ptp-review-loop/SKILL.md` § *Review-convergence marker*;
`openspec/specs/review-loop/spec.md` § *Review-loop writes a per-kind review-convergence marker…*).
And `ptp-backlog-continue` holds "no state across invocations… beyond what the store says at the
moment it reads." So a converged code review evaporates the moment the session that produced it ends.

## What makes this harder than the plan-review marker

A plan-review marker answers "was this artifact set reviewed?" and `/ptp:status` renders it purely
informationally — a stale marker misleads a human, nothing more. A **code**-review marker would be
consumed as *permission to skip a gate that guards an archive*, so a stale one is a correctness bug:
it would let `/ptp:archive`'s review-clean confirmation be answered with evidence about code that no
longer exists.

Two concrete staleness hazards, both already visible in the source material:

1. **The checkbox flip.** `ptp-backlog-continue` bare-flow **step 2** re-reads `tasks.md` and flips
   every remaining `- [ ]` to `- [x]` — a real, durable edit — *before* step 4 would consult any
   marker. `tasks.md` is part of the contract every code review loads (`ptp-review-loop` step (b)).
   A marker written before that flip does not describe the change as it now stands.
2. **`/ptp:archive`'s review-clean gate** (`commands/archive.md` step 4) wants review evidence
   gathered against the code **as it currently stands**; `ptp-backlog-continue` today supplies
   "**this invocation's own** converged `/ptp:review-full` … moments earlier, as its evidence."

A third, repo-specific trap: **`/openspec/` is gitignored in this repository** (`.gitignore` line 24;
`git check-ignore` confirms it, and `git ls-files openspec` is empty). Any fingerprint derived purely
from git — `HEAD`, a commit sha, `git status`, `git diff`, `git ls-files --others --exclude-standard`
— is **blind to `tasks.md` entirely**, and therefore blind to the exact edit hazard 1 describes.
Worse, ptp never commits during apply/review, so `HEAD` does not move at all across a whole
apply→review→settle cycle. Any commit-keyed marker is unsound here by construction.

## Options considered

### Option A — durable per-change `reviews/code.json` marker carrying a content fingerprint *(recommended)*

Extend the existing marker machinery to `kind = code`, writing `openspec/changes/<id>/reviews/code.json`
as a sibling of `plan.json` / `brainstorm.json` / `prd.json`, reusing the atomic
write-temp-then-rename protocol verbatim. Add one code-specific field, `fingerprint`: a digest over
**what the review actually evaluated**, computed in two independent halves —

- a **code half** derived from git (merge base, the merge-base→working-tree diff, and the untracked
  non-ignored file set), because ptp reviews uncommitted work; and
- a **contract half** derived from direct file hashes of `tasks.md`, `proposal.md`, `design.md`, and
  every `specs/**/spec.md` in the change folder, because git cannot see them here.

A consumer skips `review-full` **only** when the marker exists, is `converged`, carries a recognized
fingerprint, that fingerprint **re-computes to the same value at check time**, and its recorded
severity floor is at least as strict as the currently configured one. Anything else — absent,
malformed, `cap-reached`, mismatched, unrecognized version, uncomputable — falls through to running
`review-full`, which is exactly today's behavior.

- **Risk:** low. Every failure mode degrades to the status quo (fail-closed).
- **Effort:** medium — prose-contract edits across the review-loop skill, the `review-full`
  orchestrator + workflow agent, and `ptp-backlog-continue`, plus two spec-capability deltas.
- **Reversibility:** high. Remove the reader and every marker on disk becomes inert.
- **Blast radius:** the marker is *written* by every `review-full` caller (universal), but *read* by
  exactly one consumer initially, and the read is a pure optimization.

### Option B — key the marker on a git commit / `HEAD` sha

Record `git rev-parse HEAD` at convergence; skip when it still matches.

Rejected outright: ptp deliberately **never commits** during apply or review
(`ptp-full-apply` hard rules, `ptp-review-loop` hard rules, `agents/ptp-apply.md`), so `HEAD` is
constant across the entire window this marker must discriminate. And `/openspec/` being gitignored
means the checkbox flip is invisible to git in any form. The marker would report "unchanged" for
precisely the edit it exists to catch — the one failure mode the request explicitly forbids.

### Option C — in-session handoff instead of durable state

Have `/ptp:full`'s apply phase pass "already reviewed" forward to whatever settles the epic.

Rejected: `ptp-backlog-continue` is by contract a **separate invocation** run after a human performs a
manual walkthrough — often days later, in a new session ("the store is the only memory"). There is no
session to hand off through. It also helps only one caller, whereas the request asks for state "so
that a later `/ptp:backlog-continue` (**or any other caller**)" can use it.

### Option D — record convergence on the backlog board entry

Put a `reviewedAt` slot in the GitHub Projects entry.

Rejected: `ptp-backlog`'s entry model is a fixed ten-field contract mapped onto five board carriers,
and a backlog entry is **epic**-scoped while a review is **change**-scoped (one prefix expands to
`<prefix>_01`, `_02`, …). It would also make a local code fact depend on a remote store that may be
`read-only` or `unavailable`, and it would strand every non-backlog caller.

### Option E — freshness by timestamp / TTL

Skip if the marker is younger than N minutes.

Rejected: unsound in the exact hazard case — a marker one second old is already stale once step 2
flips a checkbox. Time is not a proxy for content.

## Recommendation

**Option A.** It is the only option that (i) survives a new session, (ii) is keyed to *content*
rather than to time, commits, or session identity, (iii) reuses an existing, already-specified
on-disk convention (`reviews/<kind>.json` + atomic replace) instead of inventing a second I/O
pattern, and (iv) is universal — written by `review-full` itself, so every caller benefits and no
caller is privileged.

## Design decisions

### D1 — Location and shape

`openspec/changes/<change-id>/reviews/code.json`. Same folder, same atomic write-temp-then-rename
protocol, same last-write-wins overwrite, same "a failed write leaves the prior marker intact"
guarantee, same "carried along by `openspec archive`" property as the three existing markers.

Schema = the existing five marker fields plus two:

```json
{
  "kind": "code",
  "terminalState": "converged",
  "gateState": "BOTH_PHASES_DONE",
  "reviewers": ["superpowers", "codex"],
  "iterations": 2,
  "minSeverity": "low",
  "timestamp": "2026-08-05T09:12:44Z",
  "fingerprint": {
    "version": 1,
    "algorithm": "sha256",
    "value": "<hex>",
    "inputs": {
      "baseBranch": "master",
      "mergeBase": "<sha>",
      "trackedDigest": "<hex>",
      "untrackedDigest": "<hex>",
      "contractDigest": "<hex>"
    }
  }
}
```

- `gateState` is new and code-only: it preserves the `review-full` terminal vocabulary
  (`BOTH_PHASES_DONE` / `PHASE1_DONE_CODEX_SKIPPED` / `PHASE1_CAP` / `PHASE2_CAP`) so a mode-skip is
  never flattened into a plain both-phases run in a later report. `terminalState` keeps its existing
  two-value domain so the marker stays schema-compatible with the family.
- `inputs` is recorded so a mismatch can be **explained** ("the contract digest changed") rather than
  reported as an opaque boolean — `ptp-backlog-continue`'s report contract demands the reason.

### D2 — The fingerprint

`value = sha256("ptp-code-fingerprint/1" ⏎ baseBranch ⏎ mergeBase ⏎ trackedDigest ⏎ untrackedDigest ⏎ contractDigest)`

- `mergeBase` = `git merge-base HEAD <base>` (`master`/`main`, per `ptp-branch-guard`'s base rule).
- `trackedDigest` = `sha256` of `git diff <mergeBase>` — the **one-revision form**, written with
  neither `..` nor `...`, which diffs
  the merge base against the **working tree** (staged + unstaged), not against `HEAD`. This is the
  half that matters, because ptp reviews uncommitted work.
- `untrackedDigest` = `sha256` over the sorted `<path>\0<sha256(bytes)>` list of
  `git ls-files --others --exclude-standard`. New source files are the common apply output.
- `contractDigest` = `sha256` over the sorted `<relpath>\0<sha256(bytes)>` list of the change folder's
  **review contract**: `tasks.md`, `proposal.md`, `design.md`, and every `specs/**/spec.md`. A member
  of that set that does not exist contributes `<relpath>\0<absent>`, so creating or deleting one moves
  the digest.
- **`HEAD` is deliberately NOT an input.** A pure `git commit` that changes no content leaves the
  reviewed bytes identical; including `HEAD` would invalidate a still-valid marker. `mergeBase` **is**
  an input: a rebase genuinely changes what "the diff" means.
- **`reviews/` is excluded** from `contractDigest` — the marker cannot be an input to its own value.
- `TLDR.md`, `brainstorm.md`, and `effort.md` are excluded: none is loaded by a code review
  (`ptp-review-loop` step (b) names the contract as proposal/design/tasks/spec-deltas), `TLDR.md` is
  contractually never an implementation input, and churn in them must not force a re-review.

### D3 — Who writes it

**`review-full` and the code loops themselves** — never `ptp-backlog-continue`. The marker is a
property of *having reviewed*, so it belongs to the reviewer:

- `ptp-review-loop` at `kind = code` writes `reviews/code.json` at **both** terminal states
  (`converged` / `cap-reached`), honoring the existing `deferMarker` contract.
- `/ptp:review-full` (`commands/review-full.md`) drives both phases with `deferMarker = true` and
  performs **exactly one** combined write after the run resolves — identical in structure to
  `commands/review-plan-full.md`'s combined `reviews/plan.json` write, so no new pattern appears.
- `agents/ptp-review.md` (the `/ptp:full` / `/ptp:full-apply` workflow path) performs the same single
  combined write. **This is the producer that matters for the motivating scenario**: it is the run
  whose result `/ptp:backlog-continue` later wants to trust.
- **The fingerprint is computed after the last fix edit of the run**, immediately before the write, so
  it describes the post-fix state the reviewer actually signed off.
- `/ptp:review-fix` continues to write **no** code marker: it is a single frozen-set fix pass, not a
  convergence proof. Its edits change the tracked digest, so any existing marker self-invalidates.

### D4 — Who reads it, and exactly where

`ptp-backlog-continue`'s bare flow, as a new **step 4a** evaluated **immediately before** step 4 would
invoke `/ptp:review-full`, i.e. **after** step 2's checkbox flip and **after** step 3's re-verification.
That ordering *is* the answer to the checkbox hazard: the fingerprint is recomputed at check time, so
a flip that actually changed `tasks.md` has already moved `contractDigest` and the marker cannot
match. A flip that was a genuine no-op (the expected `in-review` case) leaves the digest identical and
the skip is sound. The check is per prefix and per change folder, never cached across prefixes and
never hoisted earlier in the flow.

**Skip eligibility — five conjunctive conditions, evaluated at check time:**

1. `reviews/code.json` exists, is readable, parses as JSON, and its `kind` is `"code"`.
2. `terminalState === "converged"` (a `cap-reached` marker never authorizes a skip).
3. `fingerprint` is present with a **recognized** `version` and `algorithm`.
4. The **recomputed** fingerprint equals `fingerprint.value`.
5. `rank(marker.minSeverity ?? "low") <= rank(the currently resolved review.minSeverity)` — a run that
   converged at a *stricter* floor proves the looser requirement; the converse does not hold.

Anything else → **not eligible → run `/ptp:review-full` exactly as today**. Ineligibility is never an
error, never a refusal, and never a halt. This is fail-closed in the safe direction: the worst outcome
of any bug in the check is the status quo.

Condition 5 needs only a layered `review.minSeverity` read, which `/ptp:archive` already performs in
its own outer session — so the consumer takes on no new configuration surface. **`codex.mode` is still
not resolved by `ptp-backlog-continue`**, preserving that skill's explicit boundary.

### D5 — Archive evidence after a skip

`/ptp:archive`'s review-clean confirmation stays a **human** confirmation that is **performed, never
self-answered**. Only its *payload* changes: on a skipped prefix the evidence is the marker — its
timestamp, `reviewers`, `gateState`, `minSeverity`, and the statement that its fingerprint was
**verified against the working tree and contract as they stand at this moment**. The report must say
`review-full skipped (marker verified)` and must never claim a review ran in this invocation.

## Assumptions (autonomous mode — recorded, not asked)

- **A1.** A marker whose `gateState` is `PHASE1_DONE_CODEX_SKIPPED` is skip-eligible. `ptp-codex-mode`
  already makes the mode-skip a green, gate-success terminal state, and `ptp-backlog-continue` step 4
  already accepts it as satisfying its own gate today. Accepting it therefore changes nothing about
  which reviewer set is considered sufficient; it only avoids re-deriving the same verdict. A user who
  has since installed `codex` and wants the second reviewer runs `/ptp:review-full` (or
  `/ptp:codex-review-loop`) directly, or deletes the marker.
- **A2.** Reviewed content lives in the working tree plus the change folder's contract files. Source
  that is gitignored **and** outside the change folder is not covered — but it is not reviewed today
  either (the review's own merge-base diff cannot see it), so the marker is no weaker than the review
  it records.
- **A3.** Byte-level hashing is the right granularity. A whitespace-only or line-ending change
  invalidates the marker. That is the safe direction and costs only a re-review.
- **A4.** No `/ptp:status` code-review column is added in this change. `/ptp:status` requires a
  marker's `kind` to match the row it is reading, so a `kind: "code"` file is simply never rendered —
  no reader-side change is needed and none is made.
- **A5.** No migration. Every archived and active change lacking `reviews/code.json` reads as "no
  marker", which is exactly today's unconditional-review behavior.

## Spec interaction

- `openspec/specs/review-loop/spec.md` — the marker requirement currently states that `kind = code`
  writes **no** marker; that clause is modified, and the fingerprint and skip-eligibility rules are
  added.
- `openspec/specs/backlog-continue/spec.md` — the bare-invocation requirement currently states step 4
  invokes `/ptp:review-full` unconditionally; that is modified to the marker-gated form, with the
  ordering-after-the-flip rule and the archive-evidence rule made explicit.

## Handoff to `/ptp:plan`

The design is settled: location, schema, fingerprint inputs, writer set, reader location, the
five-condition predicate, and the fail-closed rule. The implementation is a prose-contract change
across `skills/ptp-review-loop`, `commands/review-full.md`, `agents/ptp-review.md`, the two
`kind = code` loop commands, `skills/ptp-backlog-continue`, and two spec-capability deltas.
