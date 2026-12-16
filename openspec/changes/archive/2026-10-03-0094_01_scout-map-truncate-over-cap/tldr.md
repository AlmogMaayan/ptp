# TL;DR

Before planning, ptp can send a helper (the "scout") to list the code a change touches.  A checker then makes sure the list is at most 60 lines and 900 words.

Today, a list that is even one line too long is thrown away.  The planner then works with no list, and the saved copy for later runs is never written.

After this change, the checker cuts the extra lines off the end and keeps the rest.  It prints how many lines it cut, so the problem stays visible.  A list fails only when its one remaining line is still too long, or for the old reasons such as a line giving advice.

The helper's instructions also say more firmly to count its lines before answering.

The plugin version goes up to 0.27.1.
