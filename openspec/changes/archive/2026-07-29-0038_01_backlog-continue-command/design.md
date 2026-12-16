# Design — `/ptp:backlog-continue`

## Overview

`/ptp:backlog-continue [issue text]` is a thin command backed by a new skill,
`ptp-backlog-continue`, that closes the one gap `/ptp:backlog-run` + `/ptp:backlog-edit` leave open:
finishing a `blocked` epic whose halted change has been manually verified, without re-running
`/ptp:full` from scratch. It reuses `/ptp:review-full` and `/ptp:archive` as subordinate commands
rather than reimplementing review or archival.

## Target selection

Read `openspec/backlog.json` through `ptp-backlog`'s IO protocol (whole-file read, no in-memory
carry-over across invocations — this command runs once and exits). Compute the candidate set:

```
candidates = epics.filter(e => e.status === "blocked" && e.changeEpics.length > 0)
```

- **Exactly one candidate** → proceed, acting on it.
- **Zero candidates** → refuse: "no halted epic found (no `blocked` entry carries a recorded
  change)". Point at `/ptp:backlog-edit` if the user believes one should exist but the file disagrees
  (e.g. it was already reset to `pending`).
- **More than one candidate** → refuse, naming every candidate id, title, and its `changeEpics`. Do
  **not** guess by recency or any other heuristic — `ptp-backlog` writes no field this command could
  use to rank them, and inventing one would be exactly the kind of undocumented tie-break
  `ptp-backlog-run`'s own *Antichain reading note* warns against replicating ad hoc.

A candidate's `changeEpics` MAY hold more than one change-epic prefix (a multi-slice `/ptp:full` run
that halted partway through). Both flows below act on **every** prefix in `changeEpics`, in array
order — the same order `ptp-full-apply`'s per-story loop used originally — not only the first.

## The bare flow ("I checked it, it's fine")

For each change-epic prefix in the candidate's `changeEpics`, in order:

1. **Locate the change folder** `openspec/changes/<prefix>_*` (the `_01`, `_02`, … story suffixes a
   `/ptp:full` slice run may have produced). If a prefix names no folder on disk (already archived by
   hand, or the folder was moved), skip it and note that in the report rather than failing the whole
   invocation.
2. **Check off remaining tasks.** Re-read `tasks.md`. Any task still `- [ ]` is flipped to `- [x]` —
   the user's bare invocation *is* the sign-off for exactly those remaining boxes. This command never
   invents or removes a task line, only toggles existing checkboxes.
3. **Re-verify before trusting the sign-off.** Run, in this change's context:
   - `npx -y openspec validate <change-id> --strict`
   - the project's build and test suites (the same commands `ptp-apply` itself ran — discovered the
     same way: repository tooling conventions, e.g. `dotnet build` / `dotnet test` for this repo).

   Any failure here **stops this prefix** and reports it as a refusal naming the failing check — the
   bare invocation does not silently paper over a real automated failure just because the user typed
   the confirm command. This is **not** re-running the manual GUI walkthrough (that's the user's job,
   already done); it is re-confirming the automated half still holds after the checkbox flip.
4. **Run `/ptp:review-full <change-id>`.** Standard convergence gate: `BOTH PHASES DONE` or
   `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (per `ptp-codex-mode`) both count as converged; anything
   else (an iteration cap) stops this prefix and reports the non-convergence — the epic stays
   `blocked`, unchanged, and no archive or transition happens for it.
5. **Run `/ptp:archive <change-id>`** once review converges.

**Only once every prefix in `changeEpics` has archived successfully** does this command perform the
new transition (`blocked → done`, below) on the backlog entry. If any prefix stalls at step 3 or 4,
the entry stays `blocked`, the successfully-archived prefixes are **not** re-processed on a later
retry (their change folders are gone — the "locate the change folder" step at (1) will simply skip
them and note they're already archived), and the report says exactly which prefixes finished and
which didn't.

**Never chains into `/ptp:backlog-run`.** Once the candidate entry reaches `done` (or stops partway),
the command's report closes with a pointer to `/ptp:backlog-run` for resuming the rest of the ready
set — it does not invoke it.

## The issue-text flow ("I found problems")

Given non-empty free text, this command does **not** touch backlog status at all. For **the first**
change-epic prefix in `changeEpics` whose folder still exists on disk (the flow assumes one halted
change is being iterated on at a time — a multi-prefix halt is unusual and, if hit, this command
reports it and asks the user to be specific about which prefix the issue text concerns rather than
guessing):

1. Spawn a fix-pass agent — same tool surface and TDD discipline as `agents/ptp-apply.md`, reusing
   that agent's hard rules verbatim (no invented tasks; if a genuinely new task is needed, stop and
   report rather than fabricate one) — with a prompt carrying: the change id, `tasks.md`'s current
   state, and the user's issue text verbatim as the brief for what to fix.
2. The agent patches code/tests against the existing task list and the reported issue, re-runs the
   relevant build/test/lint for touched files, and re-validates
   `npx -y openspec validate <change-id> --strict`.
3. It does **not** re-check any manual-only task box on the user's behalf — those still require a
   human, and the whole reason this command exists is to not fabricate that verification.
4. **No status transition.** The backlog entry stays exactly `blocked`, `changeEpics` unchanged. The
   report states what was fixed and that the epic is waiting on another manual check, followed by a
   bare `/ptp:backlog-continue` once that check is done.

This intentionally mirrors `ptp-full-apply`'s "review convergence gate halts the whole run" posture:
a fix pass that itself fails (can't validate, hits a task it can't do without inventing one) is
reported as a refusal, same as the bare flow's step-3 failure — the entry stays `blocked` either way.

## The new transition row

Add to `ptp-backlog`'s status transition table:

| # | From → To | Trigger | Performer |
|---|---|---|---|
| 8 | `blocked` → `done` | **only** as the direct result of `/ptp:backlog-continue`'s own bare-flow review-full → archive sequence converging for every prefix in `changeEpics`, in the same invocation | `/ptp:backlog-continue` |

**Guard 4 (new).** This transition is available **only** when:
- the entry's `status` is `blocked` and `changeEpics` is non-empty (the same predicate that made it a
  target-selection candidate), **and**
- the write happens **in the same `/ptp:backlog-continue` invocation** whose own bare flow just
  archived every prefix in `changeEpics` successfully.

It is **never** available as a standalone disposition on an already-`blocked` entry from a prior
session — there is no "mark this done" free action independent of actually performing (in this
invocation) the review + archive that proves it. This is the load-bearing difference from a
hypothetical `/ptp:backlog-edit` disposition: the proof is this invocation's own successful
review-full report, not an assertion about the past.

**Write shape**, mirroring row 2's (`in-progress → done`, the runner's own convergence write): set
`status: done`; clear `runBaseline` (already `null` on a `blocked` entry reached via row 3, so this is
a no-op in the common case, but stated for completeness in case a hand edit left it non-null);
`changeEpics` is **retained as-is** (it already correctly records every prefix now archived — nothing
to add, nothing to clear, unlike `runBaseline`); bump `updatedAt`. One single durable write, same
whole-file read-modify-write IO protocol as every other `ptp-backlog` writer.

**Amends the existing refusal list.** `ptp-backlog`'s spec currently states `blocked` → `done` is
refused unconditionally (listed alongside `done → pending`, `cancelled → done`, etc.). This change
narrows that to: refused **except** via row 8's guarded path. Every other caller of that transition —
in particular `/ptp:backlog-edit`, which has no review-full/archive machinery of its own to satisfy
guard 4 — still refuses it exactly as before; only `/ptp:backlog-continue` can ever reach it, and
only by having just done the work the transition claims.

## Branch safety

Standard `ptp-branch-guard` preamble. In practice this is always a no-op: the halt that produced the
`blocked` entry already left the session on that epic's feature branch, and `/ptp:backlog-continue`
is meant to be invoked from there. If HEAD is somehow on the base branch, the guard's normal behavior
applies (derive a branch name and cut it) — but note this means the guard cannot know *which* feature
branch the halted change actually lives on beyond what `git` itself reports, so a user invoking this
command from a stale checkout of the base branch will not automatically land back on the right
branch. Document this as a known sharp edge rather than solving branch discovery in this change: the
command's own report states the branch it ran on, so a wrong branch is visible immediately.

## Codex mode

Both flows call `/ptp:review-full`, which resolves and applies `codex.mode` itself per
`ptp-codex-mode`. `/ptp:backlog-continue` does not re-resolve or gate on it independently — it is
`/ptp:review-full`'s concern, referenced not restated, same discipline as every other ptp orchestrator
in this repo.

## Report contract

- **Bare flow, full success**: the finished prefixes, the review-full terminal state for each, that
  they archived, and that the backlog entry is now `done`.
- **Bare flow, partial**: which prefixes finished, which stalled and why (a failing validate/build/
  test check, or a review non-convergence), and that the entry remains `blocked`.
- **Issue-text flow**: what the fix-pass agent changed, its re-verification result, and the reminder
  that a bare `/ptp:backlog-continue` is the next step once satisfied.
- **No candidate / multiple candidates**: as described in *Target selection*.

## Hard rules

- Never touches a backlog entry that is not `blocked` with non-empty `changeEpics`.
- Never invents a `tasks.md` task on either flow.
- Never chains into `/ptp:backlog-run`.
- Never performs the `blocked → done` transition except as the direct, same-invocation result of its
  own review-full → archive sequence succeeding for every recorded prefix.
- Never silently swallows a re-verification failure on the bare flow — a stale automated failure is a
  refusal, not a skip.
