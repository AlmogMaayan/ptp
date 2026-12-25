# TL;DR

When ptp finishes a review, it saves a small file that says how the review ended.

Today the AI writes that file by hand.  It follows long instructions about temporary files, dates and checksums, and those instructions are copied in several places.

A small script from the earlier slices can now do this work.  This change makes every review use it.

The AI still decides what to say: how the review ended, who reviewed, and how many rounds it took.  The script does the rest.

The old instructions are deleted, so each review has less to read.

If the script fails, ptp says so and goes on.  The result of the review stays the same.
