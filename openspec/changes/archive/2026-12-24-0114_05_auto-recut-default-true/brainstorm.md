## Decision

Change the default of `review.autoRecutOnBudgetExceeded` from `false` to `true` in its two live owners: the registry entry (`skills/ptp-config/SKILL.md:81-85`) and the one reader (`skills/ptp-full/SKILL.md:45-56`).

The menu wording (`skills/ptp-config/SKILL.md:604-607`), the README key row (`README.md:83`) and the `config` and `full-plan` specs follow.

## Alternatives

- Change only the reader — rejected: `/ptp:config` shows `unset (default: <entry.default>)` (`skills/ptp-config/SKILL.md:528`), so it would show the wrong default.
- Remove the key and always split — rejected: a user who set `false` would lose that choice.

## Assumptions

- No script, workflow, command or agent reads this key or states its default.  A search of `scripts`, `workflows`, `commands`, `agents` and `hooks` found nothing, so inline callers of `ptp-full` follow the new default with no edit.
- "An explicit `false` still stops the run" means `false` is the resolved value.  A more specific layer that validly sets `true` still wins, as it does today.
- The `0.6.1` changelog row (`README.md:481`) is history and stays.
- The `full-plan` delta removes the resolution requirement and adds a renamed one.  One of its scenarios is named "defaults to false", and OpenSpec rejects a `MODIFIED` block that drops a scenario name.
