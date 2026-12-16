# Design — 0052_01_review-convergence-marker

## 1. The marker file

**Path:** `openspec/changes/<change-id>/reviews/code.json` — the `reviews/` subfolder is a sibling of
`specs/`, created on demand, and already carries `brainstorm.json`, `plan.json`, and `prd.json`. Nothing
about its OpenSpec properties changes: `openspec validate --strict` ignores it (it is not an artifact
folder) and `openspec archive` carries it with the change.

**Schema.**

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
    "value": "9f2c…",
    "inputs": {
      "baseBranch": "master",
      "mergeBase": "4fb402e…",
      "trackedDigest": "1a7b…",
      "untrackedDigest": "c033…",
      "contractDigest": "77de…"
    }
  }
}
```

| Field | Shared with the other markers? | Value |
|---|---|---|
| `kind` | yes | the literal `"code"` — a new value in the field's domain, which `/ptp:status`'s kind-must-match-the-row rule already ignores |
| `terminalState` | yes | `"converged"` (loop/orchestrator reached `DONE` / a green gate) or `"cap-reached"` (an iteration cap) |
| `gateState` | **no — code only** | the `review-full` terminal vocabulary: `"BOTH_PHASES_DONE"`, `"PHASE1_DONE_CODEX_SKIPPED"`, `"PHASE1_CAP"`, `"PHASE2_CAP"`. A standalone `kind = code` `-loop` run, which has no two-phase gate, records `"LOOP_DONE"` or `"LOOP_CAP"` |
| `reviewers` | yes | the reviewer(s) that actually ran, a subset of `["superpowers","codex"]` |
| `iterations` | yes | the last phase that ran's iteration count |
| `minSeverity` | yes | the effective resolved floor, lowercase canonical; **absent reads as `"low"`** |
| `timestamp` | yes | ISO-8601 UTC |
| `fingerprint` | **no — code only** | see §2. Absent when it could not be computed |

`terminalState` keeps its existing two-value domain so the code marker stays schema-compatible with the
family and any future generic reader. `gateState` exists so the two green states stay distinguishable —
`ptp-backlog-continue`'s report contract forbids flattening a mode-skip into a plain both-phases run.

**Write protocol.** Identical to the existing markers, restated nowhere: serialize to a uniquely named
temp file in the same `reviews/` directory, then replace-if-exists rename; on any failure clean up the
temp and leave the live marker untouched; last-write-wins; a write failure is reported and does **not**
change the terminal state the review reached.

## 2. The fingerprint

### 2.1 Value

```
value = sha256( "ptp-code-fingerprint/1" LF
                baseBranch              LF
                mergeBase               LF
                trackedDigest           LF
                untrackedDigest         LF
                contractDigest )
```

The leading literal is a domain-separation tag carrying the same number as `fingerprint.version`, so a
future algorithm change cannot collide with a v1 value.

### 2.2 Inputs

| Input | How it is derived |
|---|---|
| `baseBranch` | the base branch `ptp-branch-guard` recognizes — `master`, else `main` |
| `mergeBase` | `git merge-base HEAD <baseBranch>` |
| `trackedDigest` | `sha256` of the bytes of `git diff <mergeBase>` — the **one-revision form** (no `..`, no `...`), which diffs the merge base against the **working tree** (staged *and* unstaged). A two-dot `git diff <mergeBase>..HEAD` would be commit-to-commit and is **not** what is meant |
| `untrackedDigest` | `sha256` over `<path>\0<sha256(bytes)>` lines, LF-joined, for every path from `git ls-files --others --exclude-standard`, sorted bytewise by path |
| `contractDigest` | `sha256` over `<relpath>\0<sha256(bytes)>` lines, LF-joined, sorted bytewise by `relpath`, for the **review contract set** below |

**The review contract set** (paths relative to `openspec/changes/<change-id>/`): `tasks.md`,
`proposal.md`, `design.md`, and every `specs/**/spec.md`. A member of the fixed three that does not
exist contributes `<relpath>\0<absent>`, so creating or deleting one moves the digest.

### 2.3 Why each choice

- **`git diff <mergeBase>` rather than `<mergeBase>...HEAD` or `<mergeBase>..HEAD`.** ptp never commits
  during apply or review (`ptp-apply` / `ptp-review-loop` / `ptp-full-apply` hard rules), so the reviewed
  work is *uncommitted*. Both the three-dot and the two-dot forms are **commit-to-commit**: whatever
  else they contain, they omit the working tree entirely, and so carry **none** of the state this marker
  must describe. Only the bare one-revision form reaches the working tree.
- **`HEAD` is not an input.** A `git commit` that changes no bytes leaves the reviewed content identical;
  including `HEAD` would invalidate a still-valid marker for free. `mergeBase` **is** an input, because a
  rebase changes what "the diff" means.
- **`contractDigest` is computed by direct file hashing, not by git.** In this repository `/openspec/` is
  gitignored (`.gitignore`), so `git diff` and `git ls-files --others --exclude-standard` are both blind
  to `tasks.md`. Direct hashing is also correct in a repository where `openspec/` *is* tracked — the same
  bytes are hashed twice (once inside `trackedDigest`, once in `contractDigest`), which is harmless.
- **`reviews/` is excluded** from the contract set: a marker cannot be an input to its own digest.
- **`TLDR.md`, `brainstorm.md`, `effort.md` are excluded.** None is loaded by a code review —
  `ptp-review-loop` step (b) names the contract as proposal / design / tasks / spec deltas — and `TLDR.md`
  is contractually never an implementation input. Excluding them keeps their churn from forcing a
  re-review; including them would be safe but wasteful.

### 2.4 Failure

If any input cannot be computed (no git, detached state with no merge base, a command error), the writer
**still writes the marker**, omitting the `fingerprint` field entirely, and notes it. Every reader treats
an absent or malformed fingerprint as **not skip-eligible**. There is no partial fingerprint.

## 3. Writers

| Writer | What it does |
|---|---|
| `ptp-review-loop`, `kind = code` | writes `reviews/code.json` at **both** terminal states, `gateState` = `LOOP_DONE` / `LOOP_CAP`, `reviewers` = the single reviewer that ran — **unless** invoked with `deferMarker = true`, in which case it writes nothing and returns its outcome, exactly as the other kinds do |
| `/ptp:review-full` (`commands/review-full.md`) | drives both phases with `deferMarker = true` and performs **exactly one** combined write after the run resolves, `gateState` = the overall verdict it already reports (`BOTH_PHASES_DONE` / `PHASE1_DONE_CODEX_SKIPPED` / `PHASE2_CAP`) **plus `PHASE1_CAP`** for the Phase-1-cap path, `reviewers` = the union of phases that ran |
| `agents/ptp-review.md` (the `/ptp:full-apply` workflow path) | the same single combined write, in the agent's own context, before it returns its structured JSON — **except** on a `FIX_TARGET_ESCALATION` return, which writes **no** marker. **This is the producer for the motivating scenario** |
| `/ptp:review-fix` | **writes no code marker** (unchanged). It is a single frozen-set fix pass, not a convergence proof; its edits move `trackedDigest`, so an existing marker self-invalidates |

**Ordering.** The fingerprint is computed **after the run's final fix edit and final verification**, in
the same step as the write, so it describes the state the reviewer signed off — never an intermediate one.

**The two non-obvious `gateState` cases.**

- **`PHASE1_CAP`.** `commands/review-full.md` § *Combined summary* item 3 enumerates only the three
  verdicts reachable *past* the Phase-1 gate (`BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED`,
  `PHASE 2 ITERATION CAP REACHED`); a Phase-1 cap **STOPs at the gate** (`commands/review-full.md`
  *Gate*) before that summary is reached. The combined write still happens on that path, with
  `terminalState: "cap-reached"` and `gateState: "PHASE1_CAP"`, so `gateState` is sourced from *the run's
  own terminal outcome*, not from the summary section alone. A `cap-reached` marker authorizes no skip,
  so writing it is free of risk and keeps the file's meaning "the last review that ran and how it ended".
- **`FIX_TARGET_ESCALATION`.** `agents/ptp-review.md` may return this value (its *Return value* domain),
  and its own hard rules class it as "a dispatch signal returned *before* any edit for the triggering
  finding set, not a terminal outcome" that must **never** be treated as convergence. The phases have not
  resolved, so there is nothing to record: the agent writes **no** marker on that return, and it is
  therefore deliberately absent from the `gateState` domain. The workflow's single re-spawned escalated
  run is the one that reaches a terminal state and performs the write.

**Why the orchestrator, not the phases.** Identical to `review-plan-full`'s rationale: a per-phase write
would leave a provisional single-reviewer marker on disk that a later failed combined write could not
correct. Deferring means a first review whose single write fails leaves *no* marker (consumers fall back
to running the review), and a re-review whose write fails leaves the prior real marker — whose fingerprint
now almost certainly mismatches, so it authorizes nothing.

## 4. Reader — the skip check

**Where.** `ptp-backlog-continue`'s bare flow, at the head of **step 4** — the marker-evaluation branch
this design calls **step 4a** for readability. It is *not* a separately numbered step: step 4 is
**rewritten** into a two-branch step (see the `backlog-continue` spec delta and `tasks.md` §6.1), and 4a
names its first branch. It is evaluated per prefix and per change folder at the moment `/ptp:review-full`
would be invoked — i.e. **after** step 2's checkbox flip and **after** step 3's re-verification.

```
1  locate folder      (existing step 1)
2  flip - [ ] → - [x] (existing step 2)   ← the edit hazard
3  re-verify          (existing step 3)
4  review gate (rewritten):
   4a evaluate the marker ─── eligible ──► skip /ptp:review-full, go to step 5 (archive)
                          └── not eligible ─► drive /ptp:review-full (today's behavior)
5  archive            (existing step 5)
```

Placing 4a *after* 2 is the whole answer to the staleness hazard: the fingerprint is recomputed at check
time, so a flip that actually changed `tasks.md` has already moved `contractDigest` and no marker written
before the flip can match. A flip that was a genuine no-op — the expected shape on an `in-review` target,
where convergence required every box already `- [x]` — leaves the digest identical and the skip is sound.

**Never hoisted, never cached.** The evaluation happens per prefix, at that prefix's turn. A marker
evaluated for `<prefix>_01` says nothing about `<prefix>_02`, and an evaluation performed before step 2
would be evaluating the wrong content.

**Eligibility — six conjunctive conditions:**

| # | Condition | Rationale |
|---|---|---|
| 1 | `reviews/code.json` exists, is readable, parses as JSON, and `kind === "code"` | the same present-and-matching guard `/ptp:status` applies, so a mis-stamped or wrong-row file never authorizes anything |
| 2 | `terminalState === "converged"` | a `cap-reached` review is not a convergence; `gateState` does not decide *this* condition — the mode-skip green state is recorded as `converged`. Reviewer sufficiency is condition 6's job |
| 3 | `fingerprint` present, with a **recognized** `version` and `algorithm` | an unrecognized version means the reader cannot recompute comparably |
| 4 | the **recomputed** fingerprint value equals `fingerprint.value` | the actual proof |
| 5 | `rank(marker.minSeverity ?? "low") <= rank(currently resolved review.minSeverity)` | a run converged at a *stricter* floor proves the looser requirement; the converse does not hold |
| 6 | the marker's `reviewers` set is sufficient for **the reviewer set a `/ptp:review-full` invoked now would run**, per `ptp-codex-mode`'s decision contract resolved at check time (mode *and*, under `auto`, the CLI-presence test): two-phase modes — `required`, and `auto` with `codex` present — need `reviewers ⊇ {"superpowers","codex"}`, so **no** single-reviewer marker qualifies (a lone `"codex"` no more than a lone `"superpowers"`); one-phase modes — `off`, and `auto` with `codex` absent — accept a single-reviewer marker | a marker may not stand in for a review the *current* environment would run more thoroughly than the marker's own run — see §6, A1/A6 |

Anything else → **not eligible → run `/ptp:review-full` exactly as today**. Ineligibility is never an
error, never a refusal, never a halt. Fail-closed: the worst outcome of any bug in the check is the
status quo.

**Configuration surface.** Condition 5 needs only the layered `review.minSeverity` read that
`/ptp:archive` already performs in its own outer session. Condition 6 adds one **read-only**
`ptp-codex-mode` resolution — the mode plus, under `auto`, that contract's own `codex` CLI-presence
test — performed at check time and used for the predicate and nothing else: the
reader still does not gate on `codex.mode`, still passes no pre-resolved mode to anything, and the
`/ptp:review-full` it may go on to invoke still resolves and applies the mode itself. The narrower
boundary `ptp-backlog-continue` keeps is therefore "never resolves `codex.mode` to *drive* a review",
which condition 6 does not cross — but **all three** of the skill's blanket "neither resolves nor gates
on `codex.mode`" sites must be narrowed to say exactly that: § *Codex mode*, the step-2/3 precondition
note, and the § *Delegated methodology* row's trailing clause (see `tasks.md` §9, tasks 9.4 and 9.4b).

## 5. Archive evidence after a skip

`/ptp:archive` step 4's review-clean confirmation stays **performed, never self-answered**. Only the
evidence payload changes:

- **Review ran this invocation** (today's wording, unchanged) — the converged `/ptp:review-full` terminal
  state, moments earlier.
- **Review skipped** — the marker as evidence: its `timestamp`, `reviewers`, `gateState`, `minSeverity`,
  and the explicit statement that its fingerprint was **verified against the working tree and the change
  contract as they stand at this moment**, plus that `/ptp:review-full` was skipped as provably
  redundant. It must **never** be phrased as a review that ran in this invocation.

Withheld or declined still stops that prefix, exactly as today.

## 6. Assumptions carried from the brainstorm

- **A1 (narrowed by A6).** A `PHASE1_DONE_CODEX_SKIPPED` marker is skip-eligible **whenever a
  `/ptp:review-full` invoked at check time would itself run only one phase** — i.e. under `off`, and
  under `auto` with the `codex` CLI still absent. In exactly those cases `ptp-codex-mode` makes the
  mode-skip a green terminal state, `ptp-backlog-continue` step 4 already accepts it, and the check
  changes no reviewer-sufficiency judgment. It does **not** extend to `codex.mode = required`, nor to
  `auto` once the `codex` CLI is present: in both, the review the skip would replace is two-phase, so a
  one-reviewer marker no longer stands in for it. See A6.
- **A6 (added after the code review of this change).** *The standalone single-reviewer marker.* The
  original five-condition predicate reasoned only about the mode-skip case (A1) and never about the
  other way a marker can record a single reviewer: a standalone `/ptp:review-loop` or
  `/ptp:codex-review-loop` run, which has no two-phase gate at all and writes `gateState: "LOOP_DONE"`.
  Such a marker is `converged`, carries a valid fingerprint, and can be at or below any severity floor —
  so under the five conditions it would authorize `/ptp:backlog-continue` to skip `/ptp:review-full`
  entirely and proceed to archive, **even under `codex.mode = required`**, where a two-phase review is
  mandatory. That is a silent weakening of the review gate, and it is not reachable from the marker's
  own fields alone, because the question is not what the marker recorded but what the configuration
  requires *now*.

  **Remedy: condition 6**, keyed on reviewer sufficiency rather than on `gateState`, and measured
  against **the reviewer set a `/ptp:review-full` invoked now would run** rather than against the raw
  mode string. Where that decision contract yields **two** phases — `codex.mode = required`, and
  `codex.mode = auto` with the `codex` CLI present — the marker's `reviewers` must contain **both**
  `"superpowers"` and `"codex"`, the two agents a completed two-phase run always comprises in either
  `roles.main` direction. That admits `gateState: BOTH_PHASES_DONE` and rejects **every**
  single-reviewer marker: the `["superpowers"]` `LOOP_DONE` a standalone `/ptp:review-loop` writes, the
  `["codex"]` `LOOP_DONE` a standalone `/ptp:codex-review-loop` writes, and a
  `PHASE1_DONE_CODEX_SKIPPED` marker (unreachable under `required` at all, `required` hard-requiring
  the CLI; reachable under `auto` only from a moment when the CLI was absent). Testing membership of
  `"codex"` **alone** would be the obvious but wrong rule: it would admit the
  `/ptp:codex-review-loop` marker, which records exactly one phase and so proves no more than its
  `/ptp:review-loop` counterpart does. Where the contract yields **one** phase — `off`, and `auto` with
  the CLI absent, both of which make a single-reviewer terminal state the run's own green outcome — a
  single-reviewer marker remains sufficient, preserving A1 in its narrowed form.

  **Reviewers, not `gateState`, is the load-bearing field.** `gateState` stays reported-never-deciding
  (condition 2), so "only `BOTH_PHASES_DONE` qualifies under a two-phase mode" is a *consequence* for
  the markers this capability's writers can produce, not a second test. A marker whose `gateState` and
  `reviewers` disagree is producible by no writer defined here; should one appear, `reviewers` decides,
  which is the conservative direction for the case that matters (`LOOP_DONE` with one reviewer).

  **Resolved at check time, never cached.** Both halves of the decision — the layered `codex.mode` and,
  under `auto`, the `codex` CLI-presence test — can change between the marker's write and a later
  `/ptp:backlog-continue` invocation, plausibly in exactly the direction that matters: a user tightening
  `auto` → `required`, or simply **installing `codex` while staying on `auto`**, which silently turns
  the review the skip would replace into a two-phase one. The predicate therefore performs that
  resolution when it evaluates the marker, and deliberately does **not** stamp a mode into the marker or
  read one back from it: a mode captured at write time answers the wrong question. This also keeps the
  marker schema unchanged by this remedy.

  Rejected alternatives: (i) key eligibility on `gateState ∈ {BOTH_PHASES_DONE,
  PHASE1_DONE_CODEX_SKIPPED}` unconditionally — rejected because it hard-codes a reviewer policy the
  `codex.mode` configuration owns, and would needlessly reject a perfectly sufficient `LOOP_DONE`
  marker under `off`; (ii) record the resolved mode in the marker and compare it to the current one —
  rejected as strictly weaker than comparing `reviewers` against the current requirement, while adding
  a schema field; (iii) make every standalone loop stop writing a marker — rejected because the marker
  is also the durable record of *what was reviewed*, and suppressing it would lose that for no gain.
- **A2.** Reviewed content = the working tree + the change folder's contract set. Source that is
  gitignored *and* outside the change folder is uncovered — but it is invisible to the review's own diff
  too, so the marker is never weaker than the review it records.
- **A3.** Byte-level hashing is the right granularity; a whitespace or line-ending change invalidates, in
  the safe direction.
- **A4.** No `/ptp:status` code-review column is added.
- **A5.** No migration and no backfill.

## 7. Rollback

Revert the prose edits. Any `reviews/code.json` left on disk becomes inert — nothing reads it,
`/ptp:status` never rendered it, `openspec validate --strict` ignores it, and `openspec archive` carries
it harmlessly. No data migration is needed in either direction.
