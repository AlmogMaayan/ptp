# TL;DR

When ptp reviews work, it counts things.  How many problems were found?  How many were real?  How many were fixed?

At the end it shows these numbers in a small table.

Today the AI does the adding and draws the table by hand.  It has to read long instructions first, and it can make a mistake.

This change gives the adding and the drawing to a small script.  The AI still does the counting.  It hands the numbers over, and the script adds them up and prints the table.

If the numbers do not add up, the script says so, but it never changes them.

If the script fails, the review result stays the same.  The report only says that the numbers are unknown.

The table looks the same as before.  Its title line now always has the same wording.
