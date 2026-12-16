# TL;DR

Sometimes ptp rates a planned change `opus`, its most expensive model.  `/ptp:plan-multiple` can be asked to cut such a change into smaller changes.

This slice writes the rule for when that cut is good enough to keep.

Every task and every requirement of the old change must land in exactly one new change, with all the limits that applied to it.

The cut is kept only when it is safe.  No new change may break the build on its own.  At least half of the work must move to a cheaper model.  At most one new change may stay `opus`, and only for a risky subject such as security or a migration.

If the cut does not pass, ptp does not split the change.

Nothing asks for this kind of cut yet, so ptp behaves exactly as before.
