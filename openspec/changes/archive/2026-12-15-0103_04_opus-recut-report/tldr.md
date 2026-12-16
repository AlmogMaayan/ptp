# TL;DR

When `/ptp:full` plans a big job, it can now try to cut a slice rated "opus" (the expensive model) into smaller slices.  This change makes the final report tell you about it.

The report now says when a slice was cut for the "opus" reason.  It shows the model each new piece was rated for.

A piece that was planned and still needs opus, or that is marked as leaving the build broken, is shown as kept as it is.

The report also says when a cut was tried but gave up or failed.  In those cases it does not tell you to run a manual re-cut command.

If ptp decided not to try at all, the report says nothing about it.
