ptp has a review loop.  It checks a piece of work, fixes the problems it finds, and checks again.

Today the loop can only check files that belong to a planned change.

This change teaches it to check a piece of text too.  Whoever starts the loop hands over the text, the request the text should match, and the rules to check it by.  The loop hands back the fixed text and says how the check ended.

It saves nothing to disk while doing this.

Nobody uses the new ability yet.  The next change adds two commands that do.  The checks ptp already had work the same as before.

The plugin version goes from 0.52.0 to 0.52.1.
