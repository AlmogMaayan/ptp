# TL;DR

This adds two new commands, `/ptp:prompt-full` and `/ptp:prompt-fix-full`.

Today `/ptp:prompt` repeats your request back to you in its own words, so you can check it understood.  `/ptp:prompt-fix` lets you correct it.

The new pair does the same, but two reviewers check that text first.  By default the first is Claude and the second is Codex, another AI tool.  They fix mistakes before you see anything.

You then get one checked version and one question: is this right, or do you want to correct it?

If the reviewers run out of rounds or something breaks, you still get the latest version, with a clear note saying so.

The commands save no planning files and never switch git branches.  They cost more time than the plain ones, because more work runs.
