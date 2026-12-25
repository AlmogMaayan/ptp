# TL;DR

When you run a ptp command, a helper does the real work.  Today every helper starts with a full toolbox.  Reading the labels on all those tools costs a lot before any work begins.

After this change ptp has four kinds of helper: one for general work, one for reviews, one for archiving and one for restating a request.  Each gets only the tools it needs, so it starts with much less to read.

One command, `/ptp:analyze`, keeps the full toolbox, because it sometimes needs a browser or the web.

If a helper needs a tool it does not have, it stops and says which tool and why.

A small check makes sure the list of helpers and their tools always match.
