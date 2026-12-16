Each change folder can hold a `stages/` folder.  It keeps small records of the reviews that change went through.

`/ptp:plan-multiple` can split one change into several smaller ones and then delete the old folder.

Today, on one kind of split, the old `stages/` folder is carried into the first new change.  That new change then looks reviewed when it was not.

After this change, the old `stages/` folder is simply deleted with the old change, on both kinds of split.  It is never copied anywhere.

When nothing is split, nothing changes.  The plugin version goes up to 0.44.0.
