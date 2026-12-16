## Decision

Make every branch ptp cuts in a nested workspace `ptp/<workspace-slug>/<leaf>`, leave the git-root
workspace cutting today's two-segment `ptp/<leaf>` unchanged, and flip
every consumer in this one slice. `ptp-workspace` (from `0060_01`) owns the shape, the slug
constraints, and the git ref directory/file rule; `ptp-branch-guard` keeps owning only the
`<leaf>` (`skills/ptp-branch-guard/SKILL.md:100-116`, whose "no slashes beyond the single `ptp/`
prefix segment" at :116 is the invariant being replaced). The motivating hazard is
`skills/ptp-branch-guard/SKILL.md:116`: the prep workflow *switches to* an existing branch rather
than failing, so two workspaces that both allocate `0275_01` would silently land on each other's
branch. The slug segment removes that collision between workspaces whose slugs differ, while the
switch behaviour is kept intact. Naming rules 4a/4b (`:108-109`) match `openspec/changes/<id>/` prefixes, so their
match now runs on paths re-expressed **relative to the resolved workspace root** after the
existing top-level/rename/unquote normalisation at `:112`. Consumers that *parse* a branch name —
`skills/ptp-deploy/SKILL.md:150` — take the change id from the branch's **final** segment, which
reads the nested shape, the root shape, and a pre-change `ptp/<change-id>` branch with one rule.
Because two workspaces can still slug alike, this slice also claims the slug-collision concern
`0060_01` leaves to whoever keys on the slug, and discharges it with a workspace binding recorded on
the branch (`branch.<branch>.ptpWorkspace`) that prep compares before switching.

## Alternatives

- Flatten to a suffix, `ptp/<slug>-<change-id>` — rejected: it dodges the ref conflict but both
  halves are lowercase-kebab, so the boundary is unparseable, and `git branch --list 'ptp/web/*'`
  stops grouping a workspace's work.
- Add the segment only in repos that hold more than one workspace — rejected: the shape would then
  depend on repo *state* at cut time, so adding a second workspace would silently change the first
  one's names. Keying on the resolved workspace instead makes the root form a stable property of
  that workspace, not of the repo's current topology.
- An unconditional three-segment shape, the empty root slug falling back to the slugged git root
  basename — rejected: it is the tidier shape, with one writer and no bimodal reader, but it renames
  every existing single-product repo's branches (`ptp/0275_01_x` → `ptp/ptp/0275_01_x`), and this
  epic requires that a repo whose `openspec/` sits at the git root behave identically. `0060_01`
  invites the omission outright
  (`0060_01` § *The workspace slug is derived from the path, which remains the identity*), and the
  ref conflict below is reopened under either shape, so uniformity buys less than it costs.
- Have `ptp-branch-prep` auto-rename colliding legacy `ptp/*` branches — rejected: it is a haiku
  plumbing agent forbidden to destroy state (`workflows/ptp-branch-prep.js` hard limits), and the
  branch may already carry a pushed PR.

## Assumptions

- `0060_01`'s workspace slug is a single lowercase-kebab path segment containing no `/`, non-empty
  for every nested workspace (its `ws-<8 hex>` substitution guarantees that), and the **empty
  string** exactly at the git-root workspace. Emptiness is therefore a reliable "this is the root"
  test, and the shape omits the segment on it — no fallback is needed. A non-root workspace whose
  slug is nevertheless empty, or any slug carrying a `/`, breaks that contract, and the guard STOPs
  rather than cutting a differently-shaped branch.
- Existing `ptp/*` branches are never renamed automatically: the guard's already-on-a-feature-branch
  no-op (`:84`) keeps respecting them, and only newly cut branches take the new shape.
- Generic ellipsis placeholders (`ptp/<...>` in `skills/ptp-master/SKILL.md:13`,
  `openspec/specs/deploy/spec.md:468`, `README.md:290`) assert no segment count and stay accurate,
  so they are deliberately left alone.
