# TLDR — 0009_03_readme-and-registration

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Make `/ptp:archive-and-deploy` and the `epic:all` selector discoverable in
`README.md` (selector table, Shipping subsection, Quick-reference card) and verify the `.claude-plugin`
manifest needs no command entry — a behavior-neutral docs/registration slice that ships after the two
functional slices.

## What changes

- README **## Change ids and selectors** selector table gains an `epic:all` row (all active changes
  across every epic, `(epic, story)` ascending, legacy appended) — matching slice 0009_01.
- README **### Shipping — `/ptp:deploy`** subsection gains a `/ptp:archive-and-deploy` entry in the same
  format as `/ptp:archive` and `/ptp:deploy` (archive each resolved change in story order, then deploy
  once only if all archives succeeded; selector incl. `epic:all`; refuses on master; never self-approves).
- README **## Quick-reference card** surfaces `/ptp:archive-and-deploy` and lists `epic:all` in its
  selectors line.
- `.claude-plugin/plugin.json` and `marketplace.json` are verified to need no command entry — commands
  are auto-discovered from `commands/*.md` — so this is a verify-no-op, not an edit.
- Out of scope (already in 0009_02): the §5 set-capable-consumer registration in
  `skills/ptp-change-selector/SKILL.md`.

## Surface area

- **Files:**
  - `README.md` — modified (in apply) — selector table, Shipping subsection, Quick-reference card.
  - `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — verified only, no edit
    (auto-discovery; no command list).
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** None
