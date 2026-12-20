ptp has an archive command that files away finished work.

Before it does, it asks a checker called OpenSpec to look at the work in its strictest mode.  If the checker finds any problem at all, ptp refuses.

A recent rule says each requirement's main text should be 500 characters or less.  Work written before that rule breaks it, so ptp now refuses to archive that work, even though the checker only calls it a warning.

This change lets the archive go ahead when that one warning is the only problem.  The report names the long requirements.  Any other problem still stops the archive.

The plugin version goes from 0.51.1 to 0.52.0.
