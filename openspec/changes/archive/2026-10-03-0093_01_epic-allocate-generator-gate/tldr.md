# TL;DR

ptp gives every epic a number, like 0093.  A new script reserves that number on the shared git server, so two clones never pick the same one.  But that means every project pushes to its server, even projects that never wanted that.

This change adds a setting called `epic-id-generator`.  It has two choices.  `self` is the default: ptp just counts the folders on your own disk and adds one, and it never talks to git at all.  `github` turns the server reservation back on, working exactly as before.

A wrong value in one settings file is ignored, and the next valid one wins.  Asking for the one-time `--seed` setup while the setting is `self` stops with a message naming the setting.

The script's automatic test now covers both choices.  The docs come in the next change.
