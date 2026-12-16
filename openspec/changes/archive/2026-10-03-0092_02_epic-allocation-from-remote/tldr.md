# TL;DR

Every ptp epic gets a number, like 0092.  Today ptp picks the next number by looking at folders on your own disk.

Two copies of the same project on different branches or machines cannot see each other's folders.  So they can pick the same number.

After this change, ptp asks the shared git server (the remote) for the highest number already taken, and reserves the next one there.  That reservation is a small push to a hidden spot that is not a branch.  It is the only push ptp makes outside its deploy step.

If there is no remote, ptp falls back to the old disk-only way and says so.  If the remote refuses, ptp stops and says why.

The plugin version goes up to 0.26.0.
