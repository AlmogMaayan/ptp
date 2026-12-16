# TL;DR

ptp can save lessons about how you answer its questions.  This change lets ptp use those lessons.

It only happens when the `learning-mode` setting is `learn-and-suggest` or `learn-and-use`.  With the default `off`, or with `learn-only`, nothing changes.

Before ptp restates your request (`/ptp:prompt`, `/ptp:prompt-fix`) or brainstorms (`/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`, `/ptp:full`, `/ptp:brainstorm-decompose`), it reads your project lessons and your personal lessons.  It hands them to the model.

In `learn-and-suggest`, the model keeps its own choice and shows the lesson beside it.  In `learn-and-use`, the model follows the lesson and says so, so you can push back.

If a project lesson and a personal lesson disagree, the project lesson wins.

The plugin version goes up by one minor step.
