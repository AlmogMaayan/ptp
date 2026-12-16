## Decision

Cut the always-loaded cost of every `/ptp:backlog*` invocation by moving two operation-scoped
sections out of the two always-loaded main contract files and into new trigger-scoped
`references/*.md` files, as a **byte-identical relocation** — the exact manner
`openspec/specs/prompt-compaction/spec.md` §*No SKILL.md is a ten-thousand-word entry point* already
fixes for sectioning (moved body byte-identical apart from a leading loader line; retained bodies
unchanged; every top-level heading in exactly one file; the only new text a section-index entry and
the loader line). The two moves:

- `skills/ptp-github-projects-gh/SKILL.md` §*The content-body mutation route* (lines 434-536, ~103
  lines) — a **write-path-only** section a read never touches — moves to
  `skills/ptp-github-projects-gh/references/content-body-mutation-route.md`, loaded only when writing
  a non-draft item's content title/body through the GraphQL passthrough.
- `skills/ptp-backlog/SKILL.md` §*What `0036_01` did not ship* (lines 411-438, ~28 lines) — an
  explicitly **historical** scope note ("not a live prohibition on the commands that exist today") —
  moves to `skills/ptp-backlog/references/slice-0036_01-scope-note.md`, loaded only when auditing
  which behaviors that slice shipped.

Each main file gains one `## Section index` entry and each reference a `> Loaded … when:` loader
line, matching the existing references verbatim. Three active-surface citations that pointed **into**
the moved mutation section are re-pointed to the new reference file:
`skills/ptp-github-projects-gh/SKILL.md:416` and `:891`, and
`skills/ptp-github-projects-gh/references/the-shell-invocation-contract.md:200`. Every consumer-visible
fact — schema, verdicts, refusal grounds, the preflight record, and the `ptp-backlog` →
`ptp-github-projects-gh` cite-not-restate relationship (`skills/ptp-backlog/SKILL.md:35`) — resolves
identically; only the loading/latency shape changes.

## Alternatives

- Prose-trimming / de-duplicating the main files to shrink them — rejected: the governing
  `prompt-compaction` requirement forbids rewording any normative sentence during sectioning, and the
  two "duplicate" mutation tables are deliberately distinct per the contract's own text
  (`skills/ptp-github-projects-gh/SKILL.md:409-416`). Relocation captures the latency win with zero
  correctness risk.
- Also moving the small companion admitted-mutation table out of §*The gh surface* — rejected: it is
  ~13 lines woven into the surface inventory a read consults, and moving it fractures the
  "one-row-per-subcommand + companion" invariant the section argues; the ~103-line body is the win.
- Moving read-needed sections (config resolution, preflight, preflight record) — rejected: a read
  consumes all of them, so relocating them saves a read nothing.

## Assumptions

- A spec delta is required despite "no behavior change": `openspec validate --strict` refuses a change
  with zero deltas (verified), and sub-ceiling trigger-scoping to bound read load is itself a genuine
  normative property. It lands as one ADDED requirement in `prompt-compaction`, built on the existing
  byte-identical manner. Basis: `openspec/specs/prompt-compaction/spec.md:132`.
- Anchor/name citations from the moved mutation body out to retained sections (`#the-gh-surface`,
  `#why-projectid-is-added`) stay byte-identical — the established cross-file reference convention
  (`skills/ptp-github-projects-gh/references/the-shell-invocation-contract.md:200` already anchors
  across files). The by-name cite in `skills/ptp-backlog-write/references/the-ordered-write-sequence.md:35`
  survives unchanged, the section name being preserved.
- Neither main file exceeds the 10,000-word ceiling (github-projects-gh 9120, backlog 4849), so this
  is a latency change, not a compliance fix.
