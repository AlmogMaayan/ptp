When `/ptp:full` plans work, it tries to split each slice rated for the big Opus model into smaller Sonnet slices.

Today, when it decides not to split a slice, the final report says nothing.  You cannot tell "skipped on purpose" from "never tried".

After this change the final report always has an "Opus re-cut" section.

It prints one line for each Opus slice: "split into …" or "not split, because …".  A slice with a broken `effort.md` gets a line too.

A slice the step never looked at says "did not run" or "not checked".

One summary line ends the section.

The report writes no file.  The version goes to 0.42.0.
