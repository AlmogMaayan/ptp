# TL;DR

Every ptp epic gets a number, like 0092.  Today ptp picks the next number by looking only at folders on your own disk.  So two branches or two clones can pick the same number.

This change adds a small script that asks the shared git server instead.  It looks at the highest number already reserved there, adds one, and reserves it with a tiny marker that holds no files.  If someone else grabs that number first, it tries the next one, up to five times.

If the server cannot be reached without a login prompt, the script stops and says which address failed.

Nothing uses the script yet.  The next change makes ptp call it.  The script comes with its own automatic test, which joins ptp's test suite.
