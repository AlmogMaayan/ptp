# TL;DR

When ptp plans a change, it hands the work to an AI model.  Unless you picked a model yourself, it always uses the strong, costly one, even for a small and simple change.

After this change, ptp first takes a quick look at the task.  A small, clear task gets a cheaper model.  A risky task gets the strong model, sometimes with extra thinking time.  When ptp is not sure, it uses the strong model as before.  It never picks the weakest models by itself.

If you split a big change into parts, each part gets its own choice.  The step that decides how to split stays on the strong model.

You can turn this off.  Set the option `models.plan` to one fixed model, and planning always uses it.

If you use Codex, another AI tool, for the main work, nothing changes.
