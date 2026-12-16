## Data flow

The outer session runs these steps in order.  Every step that can end the command runs before the main run starts.

1. Parse and strip the optional `model:` token, per `ptp-run-at-model`'s *Optional caller-side `model:` override token*.  An invalid or duplicate token STOPs here.

2. Resolve the workspace root once, per `ptp-workspace`.  A `no-workspace` or `no-git-root` result does not stop the command.  The script is then called the way `ptp-learn` documents for the fallback.

3. Resolve `learning-mode` through the script's read-only mode call.  Under `off`, report the opt-in message and stop.  No run starts and no file is touched.

4. If the token-stripped paste is empty or whitespace only, stop with state `not recorded`.

5. Start one foreground main run at the `prompt` family target (`family-default-target.md`) or the valid override.

6. Check the returned texts, append, and report.

Because step 3 precedes step 4, an empty `/ptp:learn` under `off` still tells the user how to opt in.

## Interfaces

The main run's prompt carries the token-stripped paste and the `## Lesson insights` request that 0101_02 puts in `skills/ptp-prompt-draft/SKILL.md` `## Lesson recording`.  So both entry points write insights by one rule.  The prompt carries the instruction as text and asks for no Skill call, so a `main=codex` run gets it with no extra delivery step.

The run returns one of two results:

- **A lesson:** Reference, Response, the specific insight, the general insight derived from it, and the scope (`general`, or `project-specific` when nothing generalizes).

- **`unsplittable`**, with a one-line reason.

It writes no file and asks nothing.  If it hits a real choice, it records that choice as an assumption inside the insight.

## Invariants

Before any write, the outer session checks that the Reference and the Response each occur in the paste as exact text.  Both sides are compared after CRLF is changed to LF and the ends are trimmed.  The two texts must also differ.

If any check fails, nothing is written and the state is `not recorded`.  This turns a run that paraphrased into a refusal, instead of a lesson whose two copies no longer match what the user said.

A missing result, or one that is neither shape, is handled the same way.

## Failure

The append goes through 0101_02's append operation, with source `learn`.  Its input JSON is written outside the repository tree, as `/ptp:prompt-fix` writes its own.  The outer session relays the operation's own outcome: lesson id, paths, any fallback, and the git report sentence `ptp-learn`'s `## Append` maps from the `git` value.  It does not retry.  A failed or partial append is reported as a failure, with the operation's message, and is never reported as `recorded`.

Report states are `recorded`, `learning off` and `not recorded`.  There is no change id, because a lesson belongs to no change.

## Decisions

`/ptp:learn` accepts no `--workspace` token.  A pasted `--workspace` stays in the text.

A paste that contains a `model:` candidate meets the token rule exactly as `/ptp:prompt-fix` does.

`/ptp:learn` reads no insight back in any mode.

## Interfaces: command file

The description is one routing sentence of 10 to 25 words, with no all-caps token and no inner full stop.  For example: `Save one lesson from a pasted model message and your answer to both learnings files, when learning is on`.
