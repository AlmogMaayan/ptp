# TL;DR

The command that moves every parked backlog item to "ready" was set to run on our strongest and most expensive model.  That was copied from the neighbouring commands that write new backlog items, which really do need it.

This command only checks one status word and flips it, item by item.  A mid-sized model does that just as well.

After this change the command runs on the mid-sized model by default.  Anyone can still ask for the strongest model on a single run.  The plugin's list of which commands use which model now records the reasoning for all four backlog commands.

The plugin version goes up to 0.27.2.
