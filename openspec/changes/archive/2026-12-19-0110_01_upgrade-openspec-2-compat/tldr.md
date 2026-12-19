ptp writes requirement texts, and a tool called OpenSpec checks them.

New versions of OpenSpec reject a requirement whose main text is longer than 500 characters.  Today ptp often writes longer ones, so the check fails and ptp stops.

This change adds one writing rule to ptp's rule book: keep that text to 500 characters or less, and put extra detail in the examples below it.  When copying an old requirement to change it, do not make an already-long text longer.

Two other files get a short line pointing to the rule.

The README says which OpenSpec and Node versions this applies to.

The plugin version goes from 0.50.0 to 0.51.0.
