# TL;DR

When ptp writes a plan, it checks three things.  Does the plan follow the format rules?  Does it follow the style rules?  Is any file too long?

Today these are separate jobs, and ptp counts the words by itself each time.

This change adds one small tool that does all three at once and prints a short answer.  It also shows how much room each file has left.

The tool only says "failed" when the format check really failed.  If that check could not start, it says so instead.

It can also print only the file sizes, which is quicker.

Nothing uses the tool yet.  The next piece of work makes ptp use it.
