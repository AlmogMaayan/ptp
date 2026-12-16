# Design — Claude family model consumption

## Decisions

### Where the rule lives

The rule lives in `skills/ptp-run-at-model/references/family-default-target.md`.

`ptp-run-at-model/SKILL.md` has about 30 words of body budget left.  `ptp-review-loop/SKILL.md` has about 2.  The budget checker caps a skill body at 10000 words.  So neither body can hold the rule.

Both bodies must end this change at or under 10000 words.  Their edits replace text rather than add it.

The reference file owns:

- the five family names and which commands each one covers;
- the resolution order;
- the validity rule, cited from the `model:` token's *Grammar* section and never copied;
- the `main=codex` rule;
- that a user-set entry is not a downgrade under the judgment rule, whose L128 audit verdict keeps covering the built-in targets;
- the list of commands that stay at `opus.high`.

It cites `skills/ptp-config/SKILL.md` for the entry names.  Slice `0082_01` adds those rows.

### Resolution

The outer session resolves the target once, before it spawns anything.

1. A valid `model:` token wins where the command already parses one.  Those commands are `analyze`, `brainstorm`, `brainstorm-full`, and the prompt family.
2. Otherwise the outer session reads `models.<family>` through the `ptp-workspace` layered contract.

   The normalizer accepts a string that matches `<model>.<effort>` exactly, with the `model:` token's two enums.  Anything else rejects that layer for that key.

3. Otherwise the target is `opus.high`.

The read never throws and never stops.  A config typo falls through to the next layer or to `opus.high`.

The resolved literal is passed to `ptp-run-at-model` as the caller's target.  The skill's rule that the caller supplies the target does not change.

Under `main=codex` the Claude entry has no effect, just as the `model:` token has none.

### The review loop's running target

Wrapped review commands pass their running target to `ptp-review-loop` as `runningTarget`.  `ptp-review-loop` already derives it from the supplied target, not from a literal.  So it follows the resolved family target with no edit.

The fix-target evaluation, its `opus.high` fallback, and `/ptp:review-fix` do not change.

### Full-apply review target

The launcher resolves `models.apply-review` once per run, beside `roles.main` and `tdd-plugin`.

- **Valid entry, model in `haiku`/`sonnet`/`opus`.**  Every story's `reviewModel` and `reviewEffort` are the entry's pair.  The `sonnet`/`high` floor does not apply.  The floor exists to lift a cheap apply recommendation into a review, and an explicit review choice needs no lifting.
- **Valid entry naming `fable`.**  `fable` is outside the workflow's closed review vocabulary.  The launcher keeps the derived target and notes that it skipped the entry.
- **Unset or invalid.**  Today's `effort.md` derivation is unchanged.

`workflows/ptp-full-apply.js` is unchanged.  Its `opus`/`high` fallback for an omitted field stays the built-in last layer.

`/ptp:full` Phase B cites the `ptp-full-apply` rule instead of restating it.

### Spec strategy

About ten existing requirements name `opus.high` as a family command's default.  One added requirement in `run-at-model` says that, for the family commands, those literals mean the family default target, rather than rewriting them under sibling slices that also touch `run-at-model`.

### Wording of the carve-out

The fix-work carve-out says "the `opus.high` row" and "wraps its own run at `opus.high`".  Those two phrases become "the review rows" and "its review target".  Behavior is unchanged.
