# TL;DR

`/ptp:full` cuts a big change into smaller pieces and plans each one.  Sometimes a piece is still too big, and its planner says "needs split".

Today the whole run stops there and tells you to run `/ptp:plan-multiple` on that piece yourself.  You always do.

After this change, the run cuts that piece again by itself and keeps going.  A piece that is still too big gets cut again, but only up to the same limits that already exist.  When a limit is hit, the run stops and tells you, as before.

`/ptp:full-plan` and the backlog runner's plan-only mode behave the same way.  The end report says which reason caused each automatic cut.

Running `/ptp:plan` or `/ptp:plan-multiple` directly still only recommends the cut.

The plugin version goes up to 0.30.0.
