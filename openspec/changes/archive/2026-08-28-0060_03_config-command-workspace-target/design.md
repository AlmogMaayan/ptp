# Design — 0060_03_config-command-workspace-target

## 1. One rule decides whether a third entry exists

The workspace entry is offered **iff** the resolver yields a workspace root **and** that root's
config path differs from the project target's. The halves are ordered — no root means no path to
compare — and between them they settle everything the slice was asked to settle:

| Situation | Project path | Workspace path | Menu |
|---|---|---|---|
| Workspace root below the repo root | `<repo>/.claude/ptp/config.json` | `<ws>/.claude/ptp/config.json` | three entries |
| Workspace root **equals** repo root | same file | same file | two entries, coincidence noted |
| Outside a git repository | `<cwd>/.claude/ptp/config.json` (noted fallback, `SKILL.md:196-197`) | resolver yields none | two entries |
| Resolver unavailable or failing | unchanged | none | two entries, reason noted |

The invariant it protects is **no two menu entries resolve to the same file**. The rejected
alternative — always showing three entries and labelling the third "same file as Project" — is worse
than redundant: a user who picks a *workspace* label and gets a repo-wide write has been actively
misled about the scope of the value they just set.

**Comparison is on the resolved config-file paths, not on the roots**, because "the same file behind
two labels" is a statement about the file. Compare them absolute and normalized (separators folded,
`.`/`..` resolved, symlinks resolved where the platform permits), case-insensitively on Windows and
case-sensitively on POSIX. Comparing raw root strings would report a spurious difference whenever the
resolver and `git rev-parse` spell the same directory differently — a real hazard on Windows and
under worktrees.

## 2. Project resolution is deliberately not rerouted

Project keeps `git rev-parse --show-toplevel`. Only the **workspace** path comes from
`ptp-workspace`. Two independent resolutions are what make the equality test in §1 meaningful; a
single resolver returning both would make the test tautological in exactly the case it exists to
catch. The cost is the normalization in §1, which is cheaper than the ambiguity.

## 3. Menu construction is forgiving; writing stays strict

`ptp-config` is the strict half of the pair — it rejects and re-prompts rather than writing
(`skills/ptp-telemetry/references/1-config-resolution.md:70`). That asymmetry is about **values**,
not about **discovery**. A resolver that reports no workspace root, or fails outright, therefore
omits the entry and says why; it never ends the command. There is precedent inside this skill: the
step-2b member menu already performs a display-only read that "never STOPs and never reports a parse
or shape failure" (`SKILL.md:246-252`), because step 3 is the sole diagnosis site. The new resolution
follows the same split.

## 4. Two reads, two postures, one write

Step 3 now performs two distinct reads:

- **Authoritative** — the selected target file only. Unchanged rules: parse failure, non-object root,
  and a non-object parent all STOP without overwriting. This read is bound to the file about to be
  written, which is why it, and not an effective-value resolution, keeps the STOP.
- **Provenance (display only)** — the layer whose value is effective at read time, under the layered
  config contract slice 02 gives `ptp-workspace`; its layer order and provenance labels are cited,
  never restated. Shown only when that layer is **not** the selected target; forgiving in every failure mode, and evaluated at the effective path
  for a `map`-kind parameter, so a per-member answer stays per-member.

Making the authoritative read three-layered was rejected: it would move the STOP off the file being
written and make a malformed *unrelated* layer abort an unrelated edit.

**Idempotency compares the target file's stored value, never the effective one.** Writing `off` into
a workspace file that does not carry the key is a real change to that file even when global already
resolves to `off`; reporting a no-op there would leave the user with an unwritten value and a
success message. The provenance line informs the user; it never feeds the comparison and never
changes what is written.

## 5. `telemetry.root` stays repository-relative

The `telemetry.root` rules validate "strictly below the **repository** root" (`SKILL.md:417`,
`:716-720`) and mirror the `ptp-telemetry` reader's own validity rules. The target layer a value is
*stored in* has never determined what the value is *relative to*, and slice 02 changes only where
values are read from. Re-anchoring the validation to the workspace root when the workspace target is
selected would write a value the reader then rejects — the editor's writable set must stay a subset
of what the resolver accepts, the same doctrine `SKILL.md:571-574` already states.

## 6. The collision check stays single-layer, and this slice owns the sentence

`backlog.statusOptions`' collision check is evaluated against the **selected** target file merged onto
the default table, and reads no other layer. Adding a third *target* changes nothing about it: the rule
was always "the target file, and nothing else", and its stated residual (a cross-layer collision,
caught by `ptp-backlog`'s step-0 gate) widens by one layer without changing who catches it.

**This slice pluralizes "Do not read the other config layer.", and `0060_02` does not.** The sentence
spans `SKILL.md:565-566` — it begins on `:565` and the phrase sits on `:566`, which is why the two
slices originally cited different single lines and each believed it was pointing at something the other
was not. Two slices instructing one edit to one sentence is an apply-time hazard: whichever lands second
finds the text already changed, and its verify-grep either fails or the sentence is edited twice. So
exactly one slice must own it, and it is this one, for three reasons that all point the same way:

1. **`0060_02`'s sole-owner rule does not reach it.** That rule binds surfaces that restate the layer
   **list** or its **precedence**. "the other config layer" states neither; it is a count-dependent
   phrasing, not an enumeration, so it was never part of `0060_02`'s de-restatement sweep.
2. **It is an editor rule, not a reader rule.** Despite the verb "read", it constrains what the
   **editor** consults while validating a value — the collision check — and this slice normatively owns
   every editor rule under a third target (*Every editor rule applies to the workspace target
   unchanged*).
3. **This slice rewrites that paragraph anyway.** Task 1.7 adds the per-target clause to it, so making
   both edits here is one hunk by one slice instead of two slices contending for one paragraph.

The contrast that settles the other sentence is instructive: `SKILL.md:202-203`'s "These are the same
two files …" *is* a reader cross-reference stating a layer count, and it points at the `ptp-deploy`
enumeration `0060_02`'s task 2.3 deletes — that slice breaks it, so that slice repairs it. This slice
asserts it and edits it not (task 1.3). `0060_02` has recorded the identical split from its side: its
task 2.5 edits `:202-203` only, and verifies that its own diff is one hunk and that
`the other config layer.` still occurs once.
