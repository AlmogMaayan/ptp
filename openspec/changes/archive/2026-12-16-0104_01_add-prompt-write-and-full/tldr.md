This adds one new command, `/ptp:prompt-write-and-full`.

Right now you save your request with `/ptp:prompt-write`, and then you must start `/ptp:full` yourself.

The new command does both in a row.  It saves the request to `prompt.md`, then it plans, builds and reviews it, without stopping to ask you.

If the folder you point it at is already brainstormed or planned, it refuses before writing anything.  That is because `/ptp:full` would ignore the new `prompt.md` in that folder.

Options are shared out: the planning options go to the full run, and the model option goes to the save step.

The two old commands do not change.  The plugin version goes up to 0.41.0.
