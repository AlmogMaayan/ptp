# TL;DR

When you archive finished work, the plugin stops to ask you two questions for each change: "was this reviewed?" and "go ahead?".  You always answer yes, so the questions only slow you down.

After this change the plugin asks nothing.  It prints one line saying it assumes the review is done, with the review strictness setting it found.  It prints a short summary of what it is about to move, then does it.

The two real safety checks stay.  It still refuses if a task is unchecked or if the change fails validation.

The same goes for the two "archive and ship" commands and for finishing a backlog item.  The plugin version goes to 0.28.0.
