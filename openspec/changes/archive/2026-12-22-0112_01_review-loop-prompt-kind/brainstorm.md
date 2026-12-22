## Decision

Add `kind = prompt` to `skills/ptp-review-loop/SKILL.md`.  Its subject is text the caller passes in, and the loop returns that text fixed.

The caller supplies three inputs: the text, the request it is checked against, and the review rubric.  The loop therefore names no rubric owner.

Most rules go in one new file, `skills/ptp-review-loop/references/prompt-kind.md`, with short pointers in the skill body.  The body is close to its 10000-word cap (`scripts/check-prompt-budgets.js:31`).

The kind needs no change folder, which every kind needs today (`SKILL.md:61-63`).  It writes no marker, which every kind does today (`SKILL.md:316-317`).  Its Codex calls use the existing `prompt` family (`skills/ptp-codex-mode/SKILL.md:148-149` gains the kind).

At `roles.main = codex` the fix is a read-only Codex call that returns the whole fixed text.  The write-capable call used today (`SKILL.md:212-217`) exists to edit files, and this kind has none.

## Alternatives

- Write the text to a temporary file and reuse `kind = brainstorm` — rejected: that kind needs a change folder and writes `stages/brainstorm.json` (`SKILL.md:63`, `:379`).
- Name the rubric owner inside the loop, as `brainstorm` does (`SKILL.md:477`) — rejected: the rubric belongs to a later slice, so this slice would point at a file that does not exist.
- Let the Codex main fix with `-s workspace-write` and tell it to edit nothing — rejected: the read-only sandbox enforces that, and a sentence does not.

## Assumptions

- A `dispatched` value runs as `inline` for this kind.  Every caller today passes `inline` (`SKILL.md:222-226`), and `inline` is the mode that cannot throw (`:219-220`).
- A missing input stops the run before iteration 1.  Without a rubric or a request there is nothing to judge the text against.
- The tally caption names `prompt` where it names a change id today (`skills/ptp-review-loop/references/review-tally-table.md:14`).
- Two more capabilities than the scope lists need a delta.  `effort-rubric` lists the three kinds the fix rubric scores, and `review-tally-format` requires a change id in the caption.
- `stage-records` needs no delta.  Its three review kinds are record kinds, and this kind writes no record.
- `review-brainstorm`, `ptp-config` and the list of loop callers (`SKILL.md:222`) stay as they are, because this slice adds no caller.
