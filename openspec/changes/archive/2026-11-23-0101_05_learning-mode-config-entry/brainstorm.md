## Decision

Register `learning-mode` in the `ptp-config` parameter registry as entry 34, a top-level `enum` shaped like `epic-id-generator` (skills/ptp-config/SKILL.md:299-309).

The registry is data-driven, so the flow itself does not change (skills/ptp-config/SKILL.md:23-24, 401-403).

The skill still spells each enum out in six fixed places, and each one gains a `learning-mode` line: the registry, the entry count (:313), the step-2 menu (:399), a step-4 enum subsection (:647-657), the step-5 top-level-key list (:877-879), the error table (:959) and the hard rules (:1011-1012).

The README *Key reference* table gains one row next to `epic-id-generator` (README.md:96).

## Alternatives

- Put the key under a parent object, such as `learning.mode` — rejected: the epic settles a top-level key (prompt.md assumption 1), and 0101_01 resolves it at `["learning-mode"]`.
- Insert the entry next to `tdd-plugin` instead of appending it — rejected: that renumbers menu lines 21-33, and the config spec pins `epic-id-generator` as entry 33 (openspec/specs/config/spec.md:1460).

## Assumptions

- The label is "Learning mode".  The four menu descriptions follow the four modes in prompt.md item 4. — No label is set by the epic, and every label in the registry is a short noun phrase (skills/ptp-config/SKILL.md:30-302).
- The step-4 subsection names `ptp-learn` (`scripts/ptp-learn.js`) as the reader and validity owner.  It does not say "no consumer reads this key yet", as the `tdd` and `tdd-plugin` subsections do (:626-628, 643-645). — By this slice, 0101_02 to 0101_04 have shipped recording, the size line and read-back, and 0101_01 owns the key's validity.
- "Global layer" is the editor's User target, `~/.claude/ptp/config.json` (:325).  The subsection and the README row recommend it for learning across all repos.  They also say a repo can opt out by setting `off` at its own layer. — prompt.md item 16.
- Step 3's top-level note mentions only `tdd` (:482-484), and it is not extended. — `tdd-plugin` and `epic-id-generator` were added without extending it.  It adds no STOP row either way.
- No script counts registry entries.  The only count is the prose line at :313. — A grep for `thirty-three` and `epic-id-generator` under scripts/ finds no registry count.  ptp-allocate-epic.js only reads its own key.
- The skill body has room for the new text.  It is about 8,100 words against a 10,000-word limit (scripts/check-prompt-budgets.js:31).
- The README requirement goes in a `plugin-docs` delta, as the `epic-id-generator` row's did (openspec/specs/plugin-docs/spec.md:772-779).  The version bump is a task only, so no spec text hard-codes a version number.
