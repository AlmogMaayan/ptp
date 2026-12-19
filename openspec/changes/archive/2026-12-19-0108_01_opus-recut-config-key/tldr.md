When ptp plans a big change, it cuts it into slices.  Each slice gets a model rating: cheap `sonnet` or expensive `opus`.

Today ptp always tries to cut every `opus` slice into smaller `sonnet` slices.  That extra cutting costs planning runs, and the saving is at most half, because `opus` costs only twice as much as `sonnet`.

After this change the extra cutting is off by default.  A new setting, `plan.recutOpusSlices`, turns it back on when you set it to `true` with `/ptp:config`.

When it is off, `opus` slices are built at `opus`, and the final report says in one line that the step was turned off.

The other automatic cuts still happen as before.  The plugin version goes up one minor step.
