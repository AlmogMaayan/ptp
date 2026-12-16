# TL;DR

ptp gives every epic a number, like 0093.  A new setting, `epic-id-generator`, picks how that number is chosen.

With `self`, the default, ptp looks only at folders on your own disk.  With `github`, ptp also reserves the number on the shared git server, so other copies of the project cannot take it.

The program that picks the number already reads this setting (the sibling change 0093_01).  This change fixes the written instructions to match.  They now say the reservation, and its push to the git server, happen only under `github`.

You can now set the value with `/ptp:config`, and the README explains it.

The plugin version goes up to 0.27.0.
