`/ptp:plan-multiple` splits a big change into smaller ones.

This change adds a hidden switch, the "opus re-cut input", that only another ptp command can turn on.  You cannot type it.

With the switch on, an already-planned change is split into child changes that keep its number, like `0001_03_01` and `0001_03_02`, instead of starting a new number.

The old change's brainstorm notes are saved in `openspec/brainstorms/`, so no child mistakes them for its own.

If the change cannot be split, nothing is touched and the report says "no split, plan kept".

If something is wrong, for example the change folder does not exist, the command stops before doing anything.

Nothing uses the switch yet, so ptp behaves exactly as before.
