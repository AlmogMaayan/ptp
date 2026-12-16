# TL;DR

When ptp plans a big change, it rates each piece with a model.  `opus` is the strongest and most expensive.

This change adds a third automatic re-cut to `/ptp:full`.  After planning, it looks at each piece rated `opus` and tries to split it into smaller pieces that a cheaper model can do.

It only tries when the piece is opus because it is big: many tasks, many spec files, or a wide reach.  Risky subjects stay opus.

If no split is made, nothing changes.  The piece stays as it was, and the run carries on with no stop and no error.

There is no setting for it.  The full rules live in a new reference file, and the main skill file only points to it.
