# TL;DR

This change only updates the docs and the version number.

The rest of epic 0103 teaches `/ptp:full` and `/ptp:full-plan` a new trick.  When a planned slice is rated `opus`, they try once to cut it into smaller slices that a cheaper model can build.  If the cut does not work out, nothing changes.

This change tells readers about that in two README table rows.  It adds one `0.40.0` line to the changelog.

It also raises the plugin version from `0.39.0` to `0.40.0` in both plugin files.

There is no new setting.
