# TL;DR

`/ptp:prompt-fix` is how you correct ptp when it misunderstood you.  Today ptp forgets those corrections.

After this change, ptp can save each correction as a "lesson", but only if you turned learning on.  A lesson holds what ptp said, what you answered, and what ptp learned about how you decide.

Each lesson is saved twice.  The project file gets a project-specific lesson.  Your personal file gets a general one that fits any repo.

ptp never commits these files.  It tells you whether git ignores the project file.

With learning off, which is the default, nothing changes.

The plugin version goes up by one minor version.
