# TL;DR

Before planning, ptp can send a helper (the "scout") to list the code a change touches.  Every line of that list must point at a file and line number.

Today, one line without a pointer makes a checker throw away the whole list.  The planner then works without it.

After this change, the checker deletes only the bad lines and keeps the rest.  It prints how many lines it deleted, so the problem stays visible.  If no good line is left, the list is still thrown away.

The helper's instructions also get stricter about the list format, so bad lines happen less often.

The plugin version goes up to 0.25.1.
