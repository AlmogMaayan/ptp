# TL;DR

ptp can learn how you answer its questions.  It saves those lessons in two files, one for the project and one for you.

This change adds one line at the end of every ptp command's report.  It shows how big both files are, like `learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines`.

The line only appears when learning is turned on.  By default learning is off, so nothing changes.

Only the command you typed prints the line.  Commands running inside another command stay quiet.

A new check makes sure every command file asks for this line.

The plugin version goes up by one minor step.
