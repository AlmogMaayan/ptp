## Decision

Gate the opus trigger pass behind a new boolean key `plan.recutOpusSlices`, default `false`, resolved once in `ptp-full`'s *Precondition* right after `review.autoRecutOnBudgetExceeded` with the same forgiving reader (`skills/ptp-full/SKILL.md:45-56`, `:62`).

With `false` the pass does not start: no listing, no `/ptp:plan-multiple` call, no `stages/opus-recut.json`, and `opusGrowth` stays 0, so every slice keeps its `effort.md` rating and the caps behave as before epic 0103 (`skills/ptp-full/references/opus-recut.md:5-46`).

The *Opus re-cut* report section then prints the one line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` (`skills/ptp-full/SKILL.md:306-317`).

With `true` nothing changes.

The new disabled-path text goes into `opus-recut.md`, and `SKILL.md` gets only short edits at lines 45-62, 108, 137, 306-317 and 332, because that body is 8,558 of its 10,000 words (`scripts/check-prompt-budgets.js:31`).

`/ptp:config` gains a `boolean` entry 7 under a new `plan` parent, beside the review key, with its own menu text, parent rules, error rows and Never rule (`skills/ptp-config/SKILL.md:80-86`, `:385`, `:475`, `:582-599`, `:953-956`, `:1016`).

## Alternatives

- Put the key under `review.*` — rejected: the pass is a planning step that runs before any review (`skills/ptp-full/SKILL.md:108`), and the user named `plan.recutOpusSlices`.
- Append the registry entry as number 35 so nothing is renumbered — rejected: the user asked for it beside the review key, and the count sentence must change either way (`openspec/specs/config/spec.md:1442`).
- When disabled, still walk the slices and record `not-needed` or a new `disabled` state — rejected: the request says no record is written, and a new state would change the stage-record vocabulary (`openspec/specs/stage-records/spec.md:67`).

## Assumptions

- The status and stage-records specs need no delta.  A slice with no record already shows `opus re-cut: not checked` (`commands/status.md:107-109`), and a missing record blocks nothing (`openspec/specs/stage-records/spec.md:268-270`).
- A record left by an earlier run with the key on stays on disk.  No step reads it to decide anything (`opus-recut.md:42`).
- `ptp-backlog-run` and `/ptp:prompt-write-and-full` run `ptp-full` inline, so they pick up the key through its *Precondition* (`skills/ptp-backlog-run/SKILL.md:243-244`, `skills/ptp-prompt-write-and-full/SKILL.md:10`).  They need no edit.
- The release is the next minor, 0.49.0, because it adds a key and changes a default behavior (`.claude-plugin/plugin.json:4`).
- The 8 prompt-budget violations on master are older than this change and are not ours (`commands/backlog-add-multiple.md`, `commands/backlog-draft-to-ready.md`).
- The opus pass has no script or test today, so the regression check is a set of text assertions added to `scripts/ptp-apply-role-tests.js`, which already checks `skills/ptp-full/SKILL.md` (`scripts/ptp-apply-role-tests.js:126`).
