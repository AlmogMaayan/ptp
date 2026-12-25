# TL;DR

After a code review, ptp saves a small note that says how the review ended.

The note holds a fingerprint: a short code worked out from the reviewed files.  If a file changes later, its fingerprint no longer matches.

Today the AI works out this code by hand, following a long list of rules.  That is slow, and mistakes are easy.

This change gives the job to a small tool.  The tool follows the same rules and gets the same answer, so old notes stay good.

Sometimes the fingerprint cannot be worked out, for example when git is missing.  Then the tool says why, and saves the note without it.

Nothing uses the tool for reviews yet.  A later piece of work does that.
