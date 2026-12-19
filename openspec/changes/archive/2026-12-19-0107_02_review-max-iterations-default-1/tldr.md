ptp reviews a change, fixes what the review found, and can review it again.  A setting called `review.maxIterations` says how many full reviews it may run.

Today that setting starts at 5.  After this change it starts at 1.

One review is enough because the slice before this one adds a cheap last check.  That check looks only at the fixes, and when they all hold, the review ends as done.

You can still set a bigger number.  If your own config already says 5, it keeps winning, so set it to 1 with `/ptp:config` after you install this release.

The plugin version goes up one minor step.
