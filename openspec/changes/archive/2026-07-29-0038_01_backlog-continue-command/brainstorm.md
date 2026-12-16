# Brainstorm — `/ptp:backlog-continue`

## Context

`/ptp:backlog-run` drives epics through `/ptp:full` one at a time. When an epic's apply phase leaves
manual-only verification tasks unchecked (e.g. a WPF GUI walkthrough no tool in the session can
perform), `/ptp:full` does not converge, code review never runs, and `ptp-backlog-run` marks the
epic `blocked` with `changeEpics` recording the halted change (attribution `terminal-report`).

Per `ptp-backlog`'s status transition table, a `blocked` entry has exactly one legal transition —
`blocked → pending`, gated, via `/ptp:backlog-edit` — and **no writer may ever set `status: done`
except the runner itself** (`in-progress → done`, on `/ptp:full` convergence). So today, once a user
manually finishes verifying a halted epic's remaining tasks, there is no path back to `done` for that
backlog entry short of resetting to `pending` and re-running the entire `/ptp:full` cycle — which
would re-plan/re-apply work that is already implemented and just needs review + archive.

Separately, `ptp-apply`'s return schema (`{ stageReached, tasksChecked, tasksTotal, validationPassed,
notes }`) has no structured way to say *why* it stopped short of `completed` — a manual-only
verification gap and a genuine bug both surface as `stageReached: "blocked"` with free text in
`notes`. That matters because a command that resumes "trust me, I checked" must be able to tell those
two cases apart, or it risks fast-forwarding past a real failure.

## The user's request

> I got a `/ptp:backlog-run` → nested `/ptp:full` report where BK-0001 halted on 13 manual-GUI-only
> tasks (out of 47) for change `0185_01_provision-tab-split`. I don't want to re-run `/ptp:full` on
> this text. I want a `/ptp:backlog-continue` command: typed bare, it means "I did the manual check,
> it's fine, continue"; typed with issue text, it means "I found problems, here's what's wrong."

## Decisions made in conversation

1. **Scope of a bare invocation**: operate on the single currently-halted epic only. It does **not**
   chain into resuming further ready backlog epics — that stays a separate, explicit
   `/ptp:backlog-run` call. (User confirmed: "the single halted epic".)
2. **Issue-text path**: re-apply a scoped fix pass against the same change/branch using the user's
   issue text as the brief, re-verify (build/tests/openspec validate), and leave the epic `blocked`
   again — waiting for another manual check. (User confirmed: "re-apply fix pass, then re-halt for
   manual re-check".)
3. **Target selection**: the command must find the halted epic itself rather than take an id — the
   backlog entry in `blocked` status with non-empty `changeEpics` (i.e. halted with real recorded
   work behind it, distinct from some other blocked reason with no attached change). Zero or more
   than one such candidate refuses, naming them.
4. **The `done` gap is real and must be closed deliberately.** `/ptp:backlog-continue`'s bare path
   becomes a **second legitimate writer of `done`**, for exactly this scenario: it performs the
   review-full → archive sequence itself and then performs the transition, rather than pretending the
   runner did it. This needs an explicit new row in `ptp-backlog`'s transition table, guarded on the
   entry being `blocked`, `changeEpics` non-empty, and the change having just been archived by this
   same invocation (never applied retroactively to an already-`blocked` entry from a stale command
   run).
5. **Spec location**: this repo is itself OpenSpec/ptp-driven — every prior feature (0032, 0035, 0036,
   0037…) is specced as an OpenSpec change and run through `/ptp:plan`'s review loop, not a standalone
   `docs/superpowers/specs` file. User confirmed: use OpenSpec + the `/ptp:plan` artifact shape.

## Alternatives considered

- **Reset to `pending` and let `/ptp:backlog-run` redo the whole `/ptp:full` cycle.** Rejected: wastes
  the already-completed plan + apply work, and risks a second, divergent plan/apply pass touching the
  same files a second time.
- **Have `/ptp:backlog-edit` itself gain a `done` disposition for a manually-verified `blocked`
  entry**, rather than a new command. Rejected: `ptp-backlog`'s "no recovery path may set done" rule
  is a deliberate invariant (crash-recovery dispositions are about *disowning or reclaiming a stale
  run*, not about *finishing* one) — conflating "recover a stranded entry" with "finish a halted one
  that has already been through review + archive" would blur two different operator intents behind
  one command. A dedicated command keeps the review+archive+transition sequence atomic and named for
  what it does.
- **Have the apply agent itself distinguish "manual-only remaining" from "genuinely blocked"** via a
  new structured field, and have `/ptp:full`/`/ptp:backlog-run` auto-detect and label the halt
  differently. Deferred out of scope for this change: broadening `ptp-apply`'s return schema and
  `ptp-full-apply`'s outcome mapping is a larger, separate surface. `/ptp:backlog-continue` does not
  need that signal — the user's own explicit invocation (bare vs. with issue text) **is** the signal
  for this command; it never has to infer intent from `ptp-apply`'s free-text `notes`.

## Open design questions resolved during writing

- **Does the bare path re-check `tasks.md`'s remaining boxes itself, or trust the user blindly?** It
  checks off any remaining unchecked tasks in the halted change's `tasks.md` (the user's bare
  invocation *is* the manual sign-off), then re-validates the change (`openspec validate --strict`)
  and re-runs the project's build/test suite **before** trusting the sign-off far enough to run
  review-full — so a stale automated failure (not just an unchecked box) still surfaces rather than
  being silently waved through by an over-eager bare invocation.
- **What if the fix-pass path introduces new tasks?** It does not invent new `tasks.md` entries (same
  discipline as `ptp-apply`); it fixes existing code/tests against the existing task list and the
  user's issue text, and if a genuinely new task is needed it stops and says so rather than
  fabricating one.
