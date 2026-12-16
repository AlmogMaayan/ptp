opus.high

Implementation is markdown authoring — one new `ptp-codex-mode` skill plus precondition edits to
six existing orchestrator command/skill files; no executable code and no automated tests (manual
trace verification). That alone would be sonnet, but the model dial is raised to **opus** for the
cross-cutting blast radius and one genuinely subtle invariant: the change touches the control flow
of every dual-reviewer entry point (`review-full`, `review-plan-full`, `full`, `full-run`) and must
keep two convergence gates correct — `/ptp:full`'s plan-convergence gate and `ptp-full-run`'s
review-convergence gate must newly treat a mode-skipped Codex phase as *success* rather than a
halt. Getting that wrong silently breaks the autonomous pipeline (a legitimate single-reviewer run
would be misread as non-convergence and halt the whole run), and the `required` path must remain a
hard stop with no regression. Effort is **high**: the edits are individually small but
interacting — six files must agree on the same decision contract and terminal-state vocabulary, and
the workflow-agent gate (`ptp-review` returning a gate-success terminalState) must line up with the
skill wording. Deliberate, consistent reasoning across all sites matters more than raw volume.
