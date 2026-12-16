# Design — 0066_01_backlog-skill-latency-trim

## Decisions

**The boundary of "trigger-scoped" is: a section a read-only `/ptp:backlog` never consults.** A read
resolves config (`backlog.*` layered resolution + completeness verdict), runs the preflight, consumes
the preflight record, and applies the read protocol — so every one of those sections stays in the
always-loaded main file; relocating them would save a read nothing. Only two sections in the
always-loaded path have **no read-time reader**: `ptp-github-projects-gh` §*The content-body mutation
route*, which the read path and the preflight never touch (it is issued solely by the write path,
`skills/ptp-backlog-write/SKILL.md`), and `ptp-backlog` §*What `0036_01` did not ship*, which its own
first line marks historical ("not a live prohibition on the commands that exist today"). Those two are
the change's whole scope.

**The companion admitted-mutation table in §*The gh surface* stays.** It is ~13 lines and the surface
inventory a read does consult; the section's own text argues the "one row per subcommand + companion"
pairing, so splitting the companion row out would fracture that invariant for a marginal saving. The
~103-line body is where the latency lives, and it moves; the small table does not.

**Relocation only, never trimming.** `openspec/specs/prompt-compaction/spec.md` §*No SKILL.md is a
ten-thousand-word entry point* forbids rewording any normative sentence while sectioning. So the two
"duplicate" mutation tables (`SKILL.md:405-407` companion vs. `:444-446` in the moved section) are
**not** merged — the contract's own text states they answer different questions and SHALL NOT
diverge. The latency win is purely the move.

**Byte-identical move reconciled with citation re-pointing.** Three active-surface citations point
**into** the moved mutation section by in-file anchor (`#the-content-body-mutation-route`):
`ptp-github-projects-gh/SKILL.md:416` and `:891` (retained sections of the same file) and
`references/the-shell-invocation-contract.md:200`. Left unedited, the two in-`SKILL.md` anchors become
dangling in-file links. They are re-pointed at the new reference file — the single permitted edit to
an otherwise byte-identical retained body, which the ADDED requirement authorizes explicitly. The
anchors pointing **out** of the moved body (`#the-gh-surface`, `#why-projectid-is-added`) are left
byte-identical: they resolve as cross-file citations to the parent skill, the same convention
`the-shell-invocation-contract.md` already uses in reverse.

## Invariants / flow

- **Every top-level heading appears in exactly one file.** After the move, `## The content-body
  mutation route` lives only in the new reference; `## What 0036_01 did not ship` only in its
  reference. The `## Section index` in each main file names the new reference and its trigger.
- **Loader line shape is fixed:** `> Loaded from skills/<name>/SKILL.md when: <trigger>.` — the exact
  first-line form every existing reference uses.
- **The `ptp-backlog` → `ptp-github-projects-gh` cite-not-restate relationship
  (`ptp-backlog/SKILL.md:35`) is untouched** — neither moved section carries it.
- **The by-name cite in `ptp-backlog-write/references/the-ordered-write-sequence.md:35`** ("*The
  content-body mutation route*") is left as-is: it names the section, not a line, and the section name
  is preserved, so it still resolves.

## Risks

- A future editor inlines a moved section back, silently restoring the latency → the ADDED
  `prompt-compaction` requirement plus its scenarios lock the trigger-scoping in, and the moved
  headings' exactly-one-file placement is checkable.
- A byte-drift during the move reworths a normative sentence → mitigated by extracting the section
  verbatim and verifying with a diff-of-extracted-bytes check in `tasks.md` rather than retyping.
