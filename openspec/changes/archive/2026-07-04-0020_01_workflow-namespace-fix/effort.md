haiku.low

Pure mechanical string substitution across six markdown protocol files: `'ptp-full-run'` →
`'ptp:ptp-full-run'` and `'ptp-branch-prep'` → `'ptp:ptp-branch-prep'` at named-workflow call sites,
with a clearly-bounded do-not-touch list (`meta.name` declarations, `.js` filenames). Every edit is
fully specified in `tasks.md` with no design judgment left, no state/concurrency/security surface, and
no code execution — only doc edits plus a grep and an `openspec validate`. The only subtlety is
catching every occurrence (some files carry the name in both prose and a code block), which the grep
verification task (3.1/3.2) makes deterministic. This sits at the `haiku · low` anchor (mechanical
copy/config edits); the model needs no extra capability and each edit is obvious from the task text.
