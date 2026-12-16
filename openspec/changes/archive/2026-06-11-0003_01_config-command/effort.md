sonnet.high

Implementation is markdown authoring — a thin `commands/config.md`, a `skills/ptp-config/SKILL.md`
carrying the methodology, and a README entry; no executable code and no automated tests (manual
verification only). Blast radius is low and there is no concurrency or architectural subtlety, so
the model dial stays at **sonnet** rather than opus. Effort is **high** (not medium) because the
one genuinely fiddly part — the safe merge-write contract — is data-integrity-sensitive: the
instructions must precisely and consistently specify "set only `codex.mode`, preserve every other
key (esp. the `deploy` block), refuse to overwrite malformed JSON, create dir/file if absent" and
the single-parameter-skip rule across three files (command, skill, spec) so a careless wording
can't lead an implementer to clobber a user's config. Rounded up from medium for that
cross-file precision and the cost of getting config IO subtly wrong.
