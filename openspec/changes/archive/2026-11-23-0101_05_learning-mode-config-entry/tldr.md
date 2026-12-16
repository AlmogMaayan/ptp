# TL;DR

ptp can learn how you answer its questions.  A setting called `learning-mode` turns this on or off.

Today you can only change that setting by editing a JSON file by hand.

After this change, `/ptp:config` lets you pick it from a menu.  The four choices are `off`, `learn-only`, `learn-and-suggest` and `learn-and-use`.  `off` is the default, so nothing is learned unless you choose to turn it on.

The menu suggests setting it in your user config, so ptp learns in every repo.  A single repo can still turn it off for itself.

The README gets a row that explains the setting.  The plugin version goes up by one minor version.
