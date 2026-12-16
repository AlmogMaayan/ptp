ptp has a step that tries to split a big, expensive slice of work into smaller, cheaper ones.  Today that step leaves no note behind, so later you cannot tell whether it ran.

This change makes the step leave a small note file, `stages/opus-recut.json`, in each slice's folder.  The note says what happened: split, declined, fell back, failed, or not needed.

All notes are written at the very end of the step, so they cannot confuse the step's own safety check.  A note is never written into a folder that does not exist.  A note never blocks anything.

The version goes to 0.45.0.
