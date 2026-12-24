Before ptp builds something, one run writes down the idea and another run writes the plan.

Today nothing is saved about who wrote them.  You cannot tell later which AI model did it, or how hard it was told to think.

This change saves a small file next to each new idea and each finished plan.  The file names the model and the effort that were used.

If ptp only copies an idea from somewhere else, no file is saved, because no run wrote it there.  If planning fails, no plan file is saved either.

If the small file cannot be saved, the work still counts.  The report just says so.

Two later changes move the file along with its idea, and show it in the status command.

Old work without these files still works.  Nothing in ptp makes a decision based on them.

The plugin version becomes 0.58.0.
