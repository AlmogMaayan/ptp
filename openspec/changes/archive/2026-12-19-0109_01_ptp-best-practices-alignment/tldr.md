ptp starts helper agents and tells each one how hard to think.  Today it does that with a sentence in the agent's instructions.  Claude Code now has a real setting for it, called `effort`, so ptp will use that setting instead of the sentence.

The repo also gets an automatic test run on GitHub for every pull request.  It only shows pass or fail.  It does not block merging.

A new test checks that the version number is the same in the two plugin files and has a line in the README changelog.

Five over-loud lines in the command files are made calmer, with the same meaning.

The plugin version goes from 0.49.0 to 0.50.0.
