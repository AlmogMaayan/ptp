# TL;DR

This adds a new command, `/ptp:prompt-new`.

You use `/ptp:prompt` to tell ptp what you want, and `/ptp:prompt-fix` to correct it.  ptp keeps that understanding in the conversation.

`/ptp:prompt-new` throws that understanding away and starts again with your new text.  Nothing from the old request leaks into the new one.

After a reset, `/ptp:prompt-fix` corrects only the new request.  `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` save only the new request.

If you give `/ptp:prompt-new` no text, it just forgets.  Then nothing is held until you run `/ptp:prompt` again.

The command saves no file and never switches git branches.  The README lists it, and the plugin version goes up.
