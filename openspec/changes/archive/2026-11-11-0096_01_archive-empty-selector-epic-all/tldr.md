# TL;DR

Four commands move finished work into the archive.  When you run one of them without saying which work, today it either asks you to pick or asks you to confirm.  You always answer "all of it".

After this change, running any of the four with nothing after it means "all of it", the same as typing `epic:all`.  No question is asked.

The force-archive command still prints a line listing what it is about to archive, but it no longer waits for you.

The rule now lives in one place, and the four commands point to it.

The questions asked per item during an archive are not touched here.  A follow-up change removes those.

The plugin version goes up to 0.27.4.
