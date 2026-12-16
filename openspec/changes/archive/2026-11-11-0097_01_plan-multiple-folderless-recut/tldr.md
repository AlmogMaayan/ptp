# TL;DR

Sometimes a piece of planned work turns out too big, and the planner says "split this".  It then tells you to run `/ptp:plan-multiple` with that piece's name.

If the piece was planned straight from an epic's shared notes, it never got its own folder.  Today, `/ptp:plan-multiple` sees no folder and treats the name as brand-new work.  It starts a whole new epic instead of splitting the piece.

After this change, a piece name with no folder is still split in place when its epic's shared-notes folder exists.  The split reads those shared notes, moves nothing, deletes nothing and never writes into them.  The new parts are numbered under the piece, the same way any split is.

If there is no shared-notes folder, the name is still treated as new work, as before.

The plugin version goes up to 0.29.0.
