ptp runs each step with an AI model, and tells it how hard to think.

After some steps, ptp saves a small file that says how the step ended.  Today that file does not say which model did the work.

This change adds that.  The file now also names the model and the thinking level that were used.  When two reviewers check the same work, each one gets its own entry.

A model cannot reliably tell which model it is.  So ptp tells it at the start, and the model copies that into the file.

The status command shows the new information as a note.

Old files without it still work.  Nothing in ptp makes a decision based on it.

The plugin version becomes 0.57.0.
