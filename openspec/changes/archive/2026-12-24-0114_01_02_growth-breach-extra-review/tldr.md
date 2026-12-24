ptp reviews a document, fixes what it finds, and reviews it again.

If the document gets longer three times in a row, ptp stops today, even when the document is still short enough.  The last fixes are then never checked.

With this change, ptp does one more full review before it gives up.

If that review finds nothing left to fix, or its own fixes check out, the document passes.  If not, ptp stops and suggests splitting the work, as it does now.

There is only ever one extra review.

A document that is over its word limit still stops right away.
