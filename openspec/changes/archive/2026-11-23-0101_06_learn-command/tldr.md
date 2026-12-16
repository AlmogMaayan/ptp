# TL;DR

This adds a new command, `/ptp:learn`.

You paste in what the model said and how you answered it.  ptp splits the paste into those two parts.  It works out what your answer says about how you decide.  Then it saves that lesson twice: once for this project and once for you in general.

Learning is off by default.  When it is off, `/ptp:learn` saves nothing.  It tells you to turn learning on by setting `learning-mode` with `/ptp:config`.

If ptp cannot tell which part is the model's and which part is yours, it saves nothing.

The command never switches git branches.  The README lists the new command, and the plugin version goes up.
