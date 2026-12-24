# Family default target — `models.<family>`

This file is the single source of truth for how a Claude command family picks its default target.
Every consuming site cites this file and does not restate it.  `ptp-run-at-model`'s rule that the
caller supplies the target is unchanged: the rule below only decides which literal the caller supplies.

## The five families

The entry names and the command membership are owned by the `models.<family>` rows of
`skills/ptp-config/SKILL.md` (its *Family to command mapping* table).  In summary:

| Family | Config entry | Commands |
|--------|--------------|----------|
| `analyze` | `models.analyze` | `/ptp:analyze` |
| `prompt` | `models.prompt` | `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:prompt-write`, `/ptp:prompt-write-to-backlog`, `/ptp:learn` |
| `brainstorm` | `models.brainstorm` | `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`, `/ptp:review-brainstorm`, `/ptp:review-brainstorm-full` |
| `plan-review` | `models.plan-review` | `/ptp:review-plan`, `/ptp:review-plan-loop`, `/ptp:review-plan-full` |
| `apply-review` | `models.apply-review` | `/ptp:review`, `/ptp:review-loop`, `/ptp:review-full` |

The review step inside `/ptp:full-apply` also reads `models.apply-review`, but by its own rule, in
`skills/ptp-full-apply/SKILL.md` (a valid entry replaces each story's review target; a `fable` entry is
skipped with a note).  It does not use the resolution below.

## Resolution

The outer session resolves the target **once, before it spawns anything**, in this order:

1. **A valid `model:` token** wins, only for a command that parses one today (`analyze`,
   `brainstorm`, `brainstorm-full`, and the prompt family).  The token's grammar, validation and
   refusal are unchanged: an invalid token still refuses.
2. **The `models.<family>` entry**, read through the `ptp-workspace` layered configuration contract.
   A layer's value is accepted only when it is a string matching the `<model>.<effort>` grammar of the
   `model:` token exactly — see *Grammar* under *Optional caller-side `model:` override token* in
   `skills/ptp-run-at-model/SKILL.md`; that grammar is cited, never copied.  Any other value (a
   non-string, `opus`, `opus.max`, `model:opus.high`) rejects that layer for that key only and leaves
   whatever an earlier layer validly set.
3. **The built-in target:** `opus.high` for an unscored run.  A scored run takes its target from
   *Scored target* below.

The read never throws and never stops the command.  A config typo falls through to the next layer or
to the built-in target: `opus.high` for an unscored run, else per *Scored target*.

The resolved literal is the target the command passes to `ptp-run-at-model`.  A wrapped review command
passes it on to `ptp-review-loop` as its running target; the fix-target evaluation and its `opus.high`
fallback do not change.

A fan-out member that runs a family command's steps (for example a `/ptp:full` Phase A
`review-plan-full` member) is spawned at that family's resolved target.  A `brainstorm-decompose`
beat-3 member is a scored run, so its target follows *Scored target* below.

Where another requirement or passage names `opus.high` as a family command's default or wrapped
target, it means the target resolved here; `opus.high` stays the built-in last layer of every unscored
run (*Scored target* covers the rest).

## Scored target

A scored run is a run in this table. The outer session scores it with the *Planning-stage rubric* in `commands/effort.md`, at the named stage.

| Stage | Scored runs |
|-------|-------------|
| prompt | the restatement run of `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full` and `/ptp:prompt-fix-full` |
| brainstorm | the main run of `/ptp:brainstorm` and `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full` (under `/ptp:full` too), and each `/ptp:brainstorm-decompose` member |
| plan | steps 2-6 of `/ptp:plan`, and each per-slice member of `/ptp:plan-multiple` |

The one exception to *Resolution*'s "before it spawns anything": a `/ptp:brainstorm-decompose` or `/ptp:plan-multiple` member needing a score is scored on its own, after beat 2 returns and before the first member starts. Its target line starts with its slice id.

- The score replaces only the built-in `opus.high`, step 3 of *Resolution*. When a valid `model:` token or a valid `models.<family>` entry supplies the target, nothing is scored.
- The outer session scores in its own context, once, before the run starts. It starts no extra agent and writes no file.
- For the plan stage the pin is `models.plan`, and the score is the built-in plan target of *Plan target*. Beat 2 of `/ptp:plan-multiple` is unscored.
- Under `main=codex` nothing is scored, so resolve `main` first.
- Every other run of a family command is unscored and uses the family default target. That includes `/ptp:learn`, the `/ptp:prompt-write*` commands and every review run.

### Printing the target

A command with a run in the table prints one line right before each main run it starts, scored or not:

`target: <model>.<effort> (<source>)`

`<source>` is one of:

- `model: token`;
- the config key that supplied the target, such as `models.prompt`;
- `scored: <the readings that decided it>`, such as `scored: reach high`;
- `built-in`.

Under `main=codex` the line carries the values sent to Codex, as `<model>--<effort>`. Its source names the config key of each value, model first, or one key when both share it. A value from the end of the lookup chain has the source `built-in`. A value ptp leaves unset, so no flag is sent, prints as `codex-default` with the source `unset`.

Other files cite this rule and do not restate it.

## Plan target

The *plan target* is the target of steps 2-6 of `/ptp:plan` and of each `/ptp:plan-multiple` member.  The outer session resolves it in two steps:

1. **A valid `models.plan` entry**, read through the `ptp-workspace` layered configuration contract and validated as a `models.<family>` entry is (step 2 of *Resolution*).  A bad value rejects that layer only, and the read never throws and never stops the command.  Any model the `model:` token accepts is allowed, `haiku` and `fable` included.
2. **The built-in plan target:** the plan-stage score of *Scored target*, which also gives the printed source.

`models.plan` is not a command family and has no `codex.*` twin.  No `model:` token is added.  Beat 2 of `/ptp:plan-multiple` does not use the plan target and returns no target.

The entry is read before the branch guard, because the guard can stash an uncommitted project config.  `/ptp:plan` reads it after step 1 settles the change id.  `/ptp:plan-multiple` reads it in beat 1, after the epic allocation, once for all members.

Both commands print one line right before each main run, beat 2 included, by *Printing the target*.  A member's line starts with its slice id, because members can start together.

Under `main=codex`, planning runs ignore `models.plan` and pass the literal `opus.high`, which selects the Codex judgment tier.  The printed line names the values sent to Codex.

## `main=codex`

Under `main=codex` the `models.<family>` entry has no effect, just as the `model:` token has none.
Codex's model and effort are resolved per *The `main=codex` direction* in
`skills/ptp-run-at-model/SKILL.md`.

## Not a downgrade

A target set through a `models.<family>` entry or `models.plan` is the user's own choice, like a
`model:` token.  It does not count as a downgrade under the judgment rule (*Choosing a target* in
`skills/ptp-run-at-model/SKILL.md`).  That rule, and the L128 spawn-site audit verdict, keep governing
the fixed built-in targets.  A target scored per task (*Scored target*) is not a downgrade either.

## Commands that stay at their current targets

These runs read no `models.<family>` entry and no `models.plan`: beat 2 of `/ptp:plan-multiple`,
`/ptp:review-fix`, every `codex-review*` command (including `/ptp:codex-review-loop` and
`/ptp:codex-review-plan-loop`, which stay at `opus.high`), and every `backlog-*` command.
