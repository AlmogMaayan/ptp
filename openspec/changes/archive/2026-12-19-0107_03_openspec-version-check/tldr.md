ptp needs a tool called OpenSpec.  Your copy of OpenSpec can get old, and nothing tells you.

After this change, when you start Claude Code in a project that uses ptp, ptp quietly checks two numbers: the OpenSpec version you have, and the newest one online.

If yours is older, you see one line telling you so, with the exact command to update.  If yours is current, or the check fails for any reason (no internet, OpenSpec missing, too slow), you see nothing and your session starts as normal.

ptp never updates anything for you.

The README is also fixed to name the right install package, `@fission-ai/openspec`.  The plugin version goes up by one minor step.
