ptp reviews each plan before it builds anything.  Sometimes a plan is too big, and the review gives up on it.

Today the whole run then stops and waits for you, unless you turned on a setting called `review.autoRecutOnBudgetExceeded`.

After this change that setting is on by default.  ptp cuts the big plan into smaller plans and keeps going.

If you want the old behavior, set it to `false` with `/ptp:config`, and the run stops and tells you, as before.

The existing limits on how often ptp may cut a plan stay the same.
