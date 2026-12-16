# TL;DR

`/ptp:workspace-init` sets up a folder so ptp can work in it.  Today it refuses if the folder is not a git repository.  You then have to run `git init` yourself and try again.

After this change, the command runs `git init` for you and keeps going.  It only does this when no git repository exists yet.  It makes no commit, adds no remote, and creates no branch.

If `git init` fails, the command stops and tells you to run `git init` yourself.

The report tells you three things.  A git repository was created.  Deleting the `.git` folder undoes it.  You must make a first commit before using any ptp command that writes files.

Every other ptp command still stops when there is no git repository.

The plugin version goes up to 0.32.0.
