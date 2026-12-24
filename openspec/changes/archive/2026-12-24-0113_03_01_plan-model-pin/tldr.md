# TL;DR

When ptp plans a change, it hands the work to an AI model.  Today that is always the strong, costly setting, and you cannot change it.

This change adds a setting called `models.plan`.  Put a model and effort there, like `sonnet.high`, and ptp uses it for every plan.  If you do not set it, nothing changes.

If ptp splits a big change into parts, the plan of each part uses your model too.  The step that decides how to split stays on the strong setting.

ptp also prints which model it uses for planning and where that choice came from.

If you use Codex, another AI tool, for the main work, this setting does nothing there.

The plugin version becomes 0.56.0.
