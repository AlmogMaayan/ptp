sonnet.medium

The work is additive and contained: three new Markdown skill files, one JSON case corpus, and one
dependency-free ~200-line Node checker. No existing file is modified, no runtime state, concurrency,
security, or migration is involved, and the blast radius is limited to files nothing calls until
`0057_11`. That keeps the model dial at **sonnet** — the opus triggers (subtlety, cross-cutting reach,
data integrity) do not fire.

The anchor row for "clear scope but fiddly text and a checker that must actually fail on the negative
paths" is `sonnet.high`. The round-down trigger applies: `tasks.md` names every file, the exact rule ids
and constants (`MAX_BODY_WORDS`, `MAX_DESCRIPTION_WORDS`, the regex, the denylists), the category
assignment, the case count, and the exact command that verifies each step, with the rule text itself
already written out in `design.md > Rule ids`. The implementer transcribes decisions rather than making
them, so the effort dial rounds one step down to **medium**.

The residual risk is executional but cheap to catch: tasks 6.1–6.3 force the checker's negative paths to
be demonstrated and reverted, and task 7.2 pins the no-rewiring boundary, so a mis-implemented gate fails
loudly rather than passing vacuously.
