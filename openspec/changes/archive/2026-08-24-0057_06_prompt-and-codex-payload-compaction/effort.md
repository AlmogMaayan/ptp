opus.high

Cross-cutting by construction: the task list rewrites the frontmatter of all 43 skills, all 56
commands and both agents, restructures every ordinary command body, splits six normative skill
contracts of 11,000–23,000 words, and changes the Codex payload assembly in five files. Blast radius
spans every runtime surface of the plugin, which is an Opus trigger on its own.

The round-down trigger does not fire. Real design judgment stays open during implementation: writing
101 routing sentences that keep their disambiguating signal inside 25 words, classifying each command
as ordinary or owner, choosing section boundaries that keep a state-machine contract coherent, and
deciding which policy statements are duplicates versus genuinely local. Tasks name the files and the
verification, but they do not decide those calls.

Effort stays at `high` rather than `xhigh`: the risky operations are verbatim moves and deletions
guarded by mechanical checks (heading-set comparison, byte-identical section diff, the budget checker),
so a mistake is caught by a command rather than by reasoning. There is no concurrency, security, or
data-migration surface here.
