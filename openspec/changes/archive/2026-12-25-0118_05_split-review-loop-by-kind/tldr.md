# TL;DR

ptp can review four kinds of things: code, a plan, a brainstorm, or the text of a prompt.

All the review rules sit in one long file.  So a run that reviews code also reads the rules for plans, brainstorms and prompts, and pays for reading them.

This change cuts that file up.  The rules everyone needs stay in the main file.  Each kind of review gets its own small file.  A run then reads the main file and one small file.

Some rules were written down twice, and the extra copy goes away.

Reviews work exactly as before.  They find the same problems, fix them the same way and stop at the same point.  They just read less.

The release note says how many words each kind of review reads before and after.
