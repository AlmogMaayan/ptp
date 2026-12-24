# TL;DR

ptp plans a big job in pieces and has each piece reviewed.

When pieces are reviewed at the same time, ptp later checks that pieces which depend on each other still agree.  It also splits pieces that turned out too big.

Today it checks first and splits second.  After a split it has to check again, so some work is done twice.

After this change it does all the splitting first, and then checks once.

If a piece was split, everything that depended on it is always checked against the new, smaller pieces.

ptp makes that check even when the run is going to stop anyway, so you see all the problems in one report.

When pieces are reviewed one after another, nothing changes.
