# 0052_01_review-convergence-marker

## Why

A code review that already converged evaporates the moment its session ends: `ptp-review-loop` writes
a durable marker for every review kind **except** `kind = code`. So `/ptp:backlog-continue`'s bare flow
re-runs a full two-phase `opus.high` `/ptp:review-full` for every prefix — including the ordinary case
where `/ptp:full`'s apply phase converged that exact review on that exact code minutes earlier — because
nothing on disk lets it prove otherwise.

## What Changes

- `ptp-review-loop` at `kind = code` now writes a durable marker at
  `openspec/changes/<change-id>/reviews/code.json`, a sibling of the existing `plan.json` /
  `brainstorm.json` / `prd.json`, using the same atomic write-temp-then-rename protocol.
  **BREAKING** for the review-loop contract: the standing rule "`kind = code` writes NO marker" is
  reversed.
- The code marker carries two fields the other markers do not: `gateState` (the `review-full` terminal
  vocabulary, so a mode-skip is never flattened) and `fingerprint` — a `sha256` digest over the merge-base
  working-tree diff, the untracked file set, and direct hashes of the change folder's review contract
  (`tasks.md`, `proposal.md`, `design.md`, `specs/**/spec.md`).
- `/ptp:review-full` drives its two phases with `deferMarker = true` and performs **exactly one** combined
  `reviews/code.json` write, structurally identical to `/ptp:review-plan-full`'s combined
  `reviews/plan.json` write. The `ptp-review` workflow agent reaches the same end state by construction
  rather than by signal: it **inlines** its two phase loops instead of invoking `ptp-review-loop`, so it
  takes no `deferMarker` input and simply writes once at its own terminal point.
- `/ptp:backlog-continue`'s bare flow gains a **marker-evaluation branch at the head of step 4** — named
  *step 4a* throughout for readability, but folded into a rewritten step 4 rather than added as a
  separately numbered step. Evaluated after the step-2 checkbox flip and step-3 re-verification, it skips
  `/ptp:review-full` for a prefix **only** when a six-condition eligibility predicate holds — otherwise
  it drives `review-full` and requires its convergence gate exactly as today.
- `/ptp:archive`'s review-clean confirmation payload gains a marker-evidence form for a skipped prefix;
  the confirmation itself is still performed and never self-answered.
- `/ptp:review-fix` still writes no code marker; its edits invalidate any existing one by fingerprint.

## Context

`skills/ptp-review-loop/SKILL.md` § *Review-convergence marker* and
`openspec/specs/review-loop/spec.md` § *Review-loop writes a per-kind review-convergence marker at its
terminal states* both state that `kind ∈ {brainstorm, artifact, prd}` write `reviews/<kind>.json` and
that `kind = code` writes none, justified by there being "no code-review column in `/ptp:status`" to
feed. That justification is about a *renderer*; it is not a reason for the *fact* of convergence to be
undiscoverable.

`skills/ptp-backlog-continue/SKILL.md` § *The bare flow* step 4 therefore drives
`/ptp:review-full <change-id>` unconditionally per prefix, and the skill states plainly that it "holds
no state across invocations and has no notion of which halt is 'current' beyond what the store says at
the moment it reads." The producer of the redundant review is `workflows/ptp-full-apply.js` →
`agents/ptp-review.md`, which converged the same change during the epic's `/ptp:full` run
(`skills/ptp-full-apply/SKILL.md` § *Sequencing*).

Two constraints shape the fingerprint. First, `ptp-backlog-continue` bare-flow **step 2 edits
`tasks.md`** (flipping `- [ ]` → `- [x]`) *before* step 4, and `tasks.md` is part of the contract every
code review loads. Second, in this repository **`/openspec/` is gitignored** (`.gitignore`), and ptp
never commits during apply or review — so no git-derived signal (`HEAD`, `git status`, `git diff`,
`git ls-files --others --exclude-standard`) can observe that edit at all.

## Goals

- A `/ptp:review-full` run — interactive, workflow-driven, or nested inside `/ptp:full` — leaves durable,
  content-keyed evidence of its terminal state at `openspec/changes/<id>/reviews/code.json`.
- `/ptp:backlog-continue`'s bare flow runs `/ptp:review-full` for a prefix **exactly when** it cannot
  prove a prior convergence still describes the current code, and skips it when it can.
- Any change to the reviewed content — source, untracked new files, or any of `tasks.md` /
  `proposal.md` / `design.md` / `specs/**/spec.md` — makes the marker ineligible for a skip.
- Every ineligibility path (absent, unreadable, malformed, `cap-reached`, unrecognized fingerprint
  version, mismatch, weaker severity floor) degrades to exactly today's behavior: run the review.
- A skipped prefix is reported as skipped, with the marker's evidence, and never as a review that ran.

## Non-goals

- **No `/ptp:status` code-review column.** `/ptp:status` requires a marker's `kind` to match the row it
  is reading, so `kind: "code"` is simply never rendered; no reader-side change is made.
- **No consumption of the marker by `/ptp:archive` as an automatic gate.** The review-clean confirmation
  stays a human confirmation; only its evidence payload changes when the caller skipped a review.
- **No freshness, expiry, TTL, or history mechanism**, and no marker garbage collection — last-write-wins,
  exactly like the existing markers.
- **No migration.** Existing active and archived changes carry no `reviews/code.json` and are not
  backfilled.
- **No new consumer beyond `ptp-backlog-continue`.** `/ptp:full-apply` still reviews every story it
  applies; it is the producer, not a skipper.
- **No change to `codex.mode` resolution ownership.** `ptp-codex-mode` still owns the mode, and
  `/ptp:review-full` still resolves and applies it for the review itself. `ptp-backlog-continue` performs
  one **read-only** resolution of that decision contract — the mode, plus the `codex` CLI-presence test
  it already specifies under `auto` — for the skip predicate's condition 6 and for nothing else: it gates
  on the mode nowhere, and passes no pre-resolved mode to anything.

## Alternatives considered

1. **Key the marker on a git commit / `HEAD` sha** (risk: high; effort: low; reversibility: high; blast
   radius: small). Rejected as unsound *in this repository specifically*: ptp never commits during apply
   or review, so `HEAD` does not move across the whole window the marker must discriminate, and
   `/openspec/` is gitignored so the checkbox flip is invisible to git in every form. The marker would
   report "unchanged" for precisely the edit it exists to catch.
2. **In-session handoff** — `/ptp:full` tells whatever settles the epic that the review already ran
   (risk: medium; effort: low; reversibility: high; blast radius: small). Rejected: `/ptp:backlog-continue`
   is by contract a separate invocation after a *human* performs a manual walkthrough, often in a new
   session; there is no session to hand off through, and only one caller would benefit.
3. **Record convergence on the backlog board entry** (risk: high; effort: high; reversibility: medium;
   blast radius: large). Rejected: `ptp-backlog`'s entry model is a closed ten-field contract, a backlog
   entry is epic-scoped while a review is change-scoped, and it would make a local code fact depend on a
   remote store that may be `read-only` or `unavailable`.
4. **Timestamp / TTL freshness** (risk: high; effort: low). Rejected: a one-second-old marker is already
   stale once step 2 flips a checkbox. Time is not a proxy for content.
5. **Hash the entire working tree including ignored files** (risk: low; effort: medium). Rejected as
   noisy and expensive — `node_modules/`, `.claude/`, and the telemetry store would all churn the digest.

The chosen approach won because it is the only one keyed to *content*, survives a new session, reuses an
existing on-disk convention rather than inventing a second I/O pattern, and is universal to every
`review-full` caller.

## Design

**Marker file.** `openspec/changes/<change-id>/reviews/code.json`, created on demand, written with the
atomic write-temp-then-rename protocol already specified for the other markers, last-write-wins, and
carried by `openspec archive` along with its `reviews/` siblings. Fields: the family's `kind`,
`terminalState`, `reviewers`, `iterations`, `minSeverity`, `timestamp`, plus code-only `gateState` and
`fingerprint`. See `design.md` for the exact schema.

**Fingerprint** (`version: 1`, `algorithm: "sha256"`):

```
value = sha256("ptp-code-fingerprint/1\n" + baseBranch + "\n" + mergeBase + "\n"
               + trackedDigest + "\n" + untrackedDigest + "\n" + contractDigest)
```

- `mergeBase` = `git merge-base HEAD <base>`; `trackedDigest` = `sha256` of `git diff <mergeBase>` (the
  **one-revision form** — no `..` and no `...` — which diffs the merge base **against the working tree**,
  so uncommitted work is covered);
  `untrackedDigest` = `sha256` over the sorted `<path>\0<sha256(bytes)>` list of
  `git ls-files --others --exclude-standard`; `contractDigest` = `sha256` over the sorted
  `<relpath>\0<sha256(bytes)>` list of `tasks.md`, `proposal.md`, `design.md`, and every
  `specs/**/spec.md` under the change folder, an absent member contributing `<relpath>\0<absent>`.
- `HEAD` is deliberately **not** an input (a content-preserving commit must not invalidate);
  `reviews/` is excluded (a marker cannot be an input to its own digest); `TLDR.md`, `brainstorm.md`
  and `effort.md` are excluded (none is loaded by a code review).

**Writers.** `ptp-review-loop` (`kind = code`, both terminal states, honoring `deferMarker`);
`/ptp:review-full` and `agents/ptp-review.md` as `-full` orchestrators performing one combined write
after the run resolves — including on a Phase-1 cap, which STOPs at the gate but still writes a
`cap-reached` marker, and **excluding** `agents/ptp-review.md`'s non-terminal `FIX_TARGET_ESCALATION`
return, which writes nothing. The fingerprint is computed **after the run's last fix edit**, immediately
before the write.

**Reader.** `ptp-backlog-continue` bare flow, at the head of **step 4** (*step 4a*), evaluated per prefix
per change folder at the moment `review-full` would be invoked — after the step-2 flip and step-3 re-verification, never
hoisted earlier and never cached across prefixes. Skip requires all six of: (1) the file exists,
parses, and has `kind: "code"`; (2) `terminalState === "converged"`; (3) a `fingerprint` with a
recognized `version`/`algorithm`; (4) the **recomputed** value equals the recorded one; (5)
`rank(marker.minSeverity ?? "low") <= rank(the currently resolved review.minSeverity)`; (6) the marker's
`reviewers` set is sufficient for **the reviewer set a `/ptp:review-full` invoked now would run**, per
`ptp-codex-mode`'s decision contract resolved at check time — where that is two-phase (`required`, or
`auto` with the `codex` CLI present) `reviewers` must contain both `"superpowers"` and `"codex"`;
where it is one-phase (`off`, or `auto` with the CLI absent) a single-reviewer marker suffices.

**Archive evidence.** On a skipped prefix the review-clean confirmation payload names the marker's
`timestamp`, `reviewers`, `gateState`, `minSeverity`, and the verified fingerprint, and states that
`review-full` was skipped as provably redundant. The confirmation is still put to the user.

## Risks & edge cases

- **A stale marker authorizing an archive.** The central risk. Mitigated structurally: the fingerprint
  is recomputed at check time, after every edit this flow makes, and covers `tasks.md` explicitly
  precisely because git cannot see it here. A flip that changed anything moves `contractDigest`.
- **False negatives (over-invalidation)** from whitespace, line-ending, or `git diff` format drift across
  git versions. Accepted: the cost is one review that would have run anyway under today's contract.
- **Content the fingerprint cannot see** — source that is gitignored *and* outside the change folder.
  Documented limitation: such content is not visible to the review's own merge-base diff either, so the
  marker is never weaker than the review it records.
- **A mode-skip marker** (`gateState: PHASE1_DONE_CODEX_SKIPPED`) is skip-eligible whenever a
  `/ptp:review-full` invoked *now* would itself run only one phase — `off`, or `auto` with the `codex`
  CLI still absent. This is deliberate and changes no reviewer-sufficiency judgment there:
  `ptp-codex-mode` already makes that a green terminal state and `ptp-backlog-continue` step 4 already
  accepts it today. Once the CLI is present under `auto`, the review the skip would replace is
  two-phase, and condition 6 rejects the marker.
- **A single-reviewer marker under a two-phase mode.** A standalone `/ptp:review-loop` or
  `/ptp:codex-review-loop` writes a converged `gateState: LOOP_DONE` marker with one reviewer. Under the
  first five conditions alone that marker would authorize skipping the two-phase `/ptp:review-full` that
  `required` makes mandatory — a silent weakening of the review gate — and the same hole exists under
  `auto` once `codex` is installed. **Condition 6** closes both: the marker's `reviewers` must be
  sufficient for the reviewer set the decision contract yields **at check time**, so wherever that is
  two-phase only a both-reviewers marker is eligible, a lone `"codex"` no more sufficient than a lone
  `"superpowers"`. Neither the mode nor the CLI-presence test is cached from, or stamped into, the
  marker — both can change between the write and the check, and it is the current requirement the skip
  must satisfy. See `design.md` §6 A1/A6.
- **A weaker severity floor.** A marker converged at `critical` does not prove cleanliness at `low`;
  condition 5 rejects it. An absent `minSeverity` reads as `low` (the strictest floor), so pre-existing
  markers, were any to exist, are never wrongly rejected.
- **Concurrency.** Parallel per-slice fan-out writes markers under each slice's own change folder, which
  is already an asserted `ptp-parallel-fanout` disjointness condition in `commands/full-plan.md`.
- **Fingerprint computation failure** (git absent, command error): the marker is written **without** the
  `fingerprint` field, and every reader treats an absent fingerprint as not skip-eligible.
- **Marker write failure** never changes the terminal state the review reached — the existing rule, kept.

## Impact

- Affected spec capabilities: `openspec/specs/review-loop/spec.md` (marker requirement modified;
  fingerprint and skip-eligibility requirements added) and `openspec/specs/backlog-continue/spec.md`
  (bare-invocation requirement modified; skip and evidence requirements added).
- Affected prose surfaces: `skills/ptp-review-loop/SKILL.md`, `commands/review-full.md`,
  `agents/ptp-review.md`, `commands/review-loop.md`, `commands/codex-review-loop.md`,
  `commands/review-fix.md`, `skills/ptp-backlog-continue/SKILL.md`, `commands/backlog-continue.md`,
  `skills/ptp-full-apply/SKILL.md`, and — for the condition-count citation only —
  `skills/ptp-backlog/SKILL.md`.
- Backwards compatibility: additive on disk. No marker exists today for any change, so every existing
  and archived change reads as "no marker" → review runs → today's behavior. `/ptp:status` is unchanged
  and ignores a `kind: "code"` marker by its existing kind-must-match rule.
- Telemetry: no new write point. The marker is not a telemetry record and mints no `run_id`.
- Docs: `README.md` command/skill inventory needs no new entry (no new command or skill is added).

## Success criteria

- A converged `/ptp:review-full` run over a change leaves `openspec/changes/<id>/reviews/code.json` with
  `kind: "code"`, `terminalState: "converged"`, a `gateState` from the `review-full` vocabulary, and a
  `fingerprint` whose `value` recomputes identically when nothing has changed.
- Editing any of `tasks.md`, `proposal.md`, `design.md`, or a `specs/**/spec.md` under the change folder,
  or any tracked or untracked source file, changes the recomputed fingerprint.
- A bare `/ptp:backlog-continue` over an `in-review` epic whose slices were just converged by `/ptp:full`
  performs **no** `/ptp:review-full` invocation and reports each prefix as skipped with marker evidence.
- The same invocation, after a real `- [ ]` → `- [x]` flip in `tasks.md`, **does** run `/ptp:review-full`
  for that prefix and reports the mismatch reason.
- A `cap-reached`, malformed, absent, or unrecognized-version marker produces a normal `review-full` run
  with no error and no refusal.
- A converged single-reviewer marker (`gateState: LOOP_DONE`, `reviewers: ["superpowers"]`) with a
  matching fingerprint authorizes **no** skip while a review run now would be two-phase (`codex.mode`
  `required`, or `auto` with the `codex` CLI on PATH), and does authorize one while it would be
  single-phase (`off`, or `auto` with the CLI absent) — the same marker file, the two outcomes decided
  by the decision contract resolved at check time.
- `npx -y openspec validate 0052_01_review-convergence-marker --strict` passes, and no file states both
  that `kind = code` writes no marker and that it writes one.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0052_01_review-convergence-marker\brainstorm.md` (the brainstorm this proposal transcribes)
- `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` § *Review-convergence marker*
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-continue\SKILL.md` § *The bare flow*
- `E:\git\AlmogMaayan\ptp\commands\review-full.md`, `E:\git\AlmogMaayan\ptp\agents\ptp-review.md`
- `E:\git\AlmogMaayan\ptp\commands\archive.md` step 4 (review-clean confirmation)
- `E:\git\AlmogMaayan\ptp\commands\review-plan-full.md` (the combined-write pattern this mirrors)
