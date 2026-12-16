# TL;DR

Today, finishing a backlog epic takes two commands.  `/ptp:backlog-continue` checks the work and files it away (this is called "archiving").  Then you run `/ptp:deploy` to ship it.

This change adds one command, `/ptp:backlog-continue-and-deploy`, that does both.  It runs the continue step exactly as it works today.  It ships only if every piece of the epic was filed away.

If something fails before that point, nothing ships, and the report says so.  If you pass a problem description, or use `phase:apply`, it behaves like the old command and does not ship.

It refuses to run on `master` or `main`.  It never approves its own pull request.

The plugin version goes up to 0.31.0.
