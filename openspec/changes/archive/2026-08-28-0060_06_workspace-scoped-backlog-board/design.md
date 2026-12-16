# Design — 0060_06_workspace-scoped-backlog-board

## The invariant: one workspace binding per invocation

A `/ptp:backlog-run` invocation resolves the workspace root **once** and every later act uses that one
value: each recomputed store read, each write group, the `runBaseline` snapshot at the take, the
reconciliation diff, and each inline `ptp-full`. Nothing re-resolves it per epic or per iteration.

This deliberately does **not** mirror the mandated re-read. `skills/ptp-backlog-run/SKILL.md:296-310`
re-reads and re-validates the store before every iteration so a mid-run hand edit to the **store** is
seen. The workspace is not store state: re-resolving it would let a directory change or a config edit
arriving between epics repoint the board and the change-folder anchor mid-loop, so the two rules point
in opposite directions and both are correct. The binding therefore joins the branch guard, the
preflight verdict and the `parallel` posture in the once-per-invocation set.

**Placement.** The binding happens inside precondition 3, where the `backlog.*` configuration is
already resolved — the configuration cannot be resolved without it. It adds **no** step and **no**
aborting precondition, so no artifact's stated count changes and the ordered pair 3a-then-3b is
untouched. `/ptp:backlog-continue`'s binding sits inside its own configuration-and-preflight
precondition for the same reason and with the same effect. Those counts already diverge — `openspec/specs/backlog-run/spec.md:140-142` requires three,
`skills/ptp-backlog-run/SKILL.md:213` enumerates 3a and 3b as four — a pre-existing divergence left as
found, which is why task 3.1 pins the runner's sentence rather than rewriting it. The identical
three-versus-four divergence in `/ptp:backlog-continue` is declined on the same ground.

## Why the preflight memo key gains nothing

The preflight memoizes on the resolved board identity
(`openspec/specs/github-projects-gh/spec.md:183`). Two workspaces resolving the same owner and number
address the **same board**, so a workspace component would only force a redundant second ladder against
one board; two workspaces resolving different pairs already key differently. The key is correct as
written once resolution is workspace-scoped, and is left alone.

## Board resolution is rooted at the path, not the slug, so the collision is not this slice's

`0060_01` declines slug-collision detection and hands it to "a later capability that keys on the slug".
This slice is not that capability. What is rooted at the workspace **root path** — the identity
`0060_01` keeps — is the *resolution*, and what it resolves to is owner-login plus project-number. Two
roots that slug alike read different configuration and resolve independently; whether they land on one
board depends only on the owner and number, never on the slug. The epic's only slug-keyed consumer is `0060_05`'s
branch naming, which is where the concern belongs; if the epic prefers one home, `0060_01`'s own
consumers contract is it. Leaving it unassigned was the one option ruled out.

## The added layer is consumed, not re-authored

The layer list, its precedence, and the duplicate-candidate rule all belong to slice 02's
`ptp-workspace` contract, whose task 2.2 replaces this transport skill's own layer walk with a
citation. This slice therefore enumerates no layers: re-authoring the walk here would land a spec
requirement slice 02 forbids — every other surface must cite that owner and not restate the layer list
or its precedence — and a skill body 02's own sweep removes.

What stays is what this capability owns: skip a layer that is missing, unreadable, unparseable,
non-object-rooted, or whose `backlog` is not an object; validate each key — and each status key —
independently; apply a default only when no layer supplied a valid value; resolve to the trimmed value;
never throw and never STOP. Adding the layer must not resurrect `backlog.mcpServer`, which is read by
no layer today and by none after; a reader that "consults only the keys it knows"
(`skills/ptp-github-projects-gh/SKILL.md:260-267`) keeps that property per layer, not per file count.

**Where the workspace root is the repo root**, `backlog.*` resolves exactly as it does today and every
existing repo resolves unchanged. *How* the contract reaches that outcome is 02's mechanism, cited here
and deliberately not restated. That is the migration story in full: no user action, no key rename, no
board or item id invalidated.

**Half-configuration widens rather than changes.** A workspace layer setting only `projectNumber`
inherits an outer `projectOwner` and can resolve `complete: true` against the wrong board — the
consequence `skills/ptp-github-projects-gh/SKILL.md:269-275` already records for two layers. It stays
documented and deliberately unenforced, because whole-block precedence for one key group would diverge
from how every ptp parameter resolves.

## The cross-invocation case is disclosed, not persisted

Fixing the binding closes drift **within** an invocation. It cannot close the case where one invocation
takes an epic under workspace A and a later one settles it under workspace B, because `runBaseline`
records prefixes and not the root they were scanned at.

Persisting the root on the entry was rejected: the entry model is v1 with every field defined up front,
and the version gate refuses a marker `> 1` on reads **and** writes
(`skills/ptp-backlog/SKILL.md:241-250`), so a new field is a board-wide migration for a hazard a user
can only reach by pointing two workspaces at one board. `ptp-backlog-continue` already meets the
identical shape — no persisted branch field, a documented sharp edge
(`skills/ptp-backlog-continue/SKILL.md:216-225`) — and this slice follows it.

The disclosure is therefore: every reconciliation and every settle **names the workspace root it
scanned**. In `/ptp:backlog-continue` the sharp end is the absent-folder skip at `:232`, whose
"skip and note it, continue" is also the expected shape of a retry after a partial run. So where
**every** prefix is absent, the report names the resolved root beside the absent prefixes and says the
settle archived nothing — a **disclosure**, never a refusal and never an assertion that a mismatch
occurred. Refusing would strand a legitimate retry with no writer able to move the entry, the same
ground on which the residual-unchecked-box case is reported rather than refused.
