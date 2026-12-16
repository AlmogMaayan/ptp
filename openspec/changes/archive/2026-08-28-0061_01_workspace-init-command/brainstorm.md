<!-- budget-exception: ten independently open questions are settled here, each against a named contract in ptp's own skills, and each settlement carries the one cited fact that decides it; dropping the citations would leave the decisions unfalsifiable and invite the re-derivation they exist to prevent. -->

# Brainstorm — workspace init command

## Decision

Add `/ptp:workspace-init`: a no-argument, non-interactive command owned by a new `ptp-workspace-init`
skill that declares the current directory a workspace by running `npx -y openspec init --tools none .`
there and seeding `<cwd>/.claude/ptp/config.json` with `{}`. `skills/ptp-workspace/SKILL.md` keeps sole
ownership of the resolution contract and gains one boundary paragraph — in the voice it already uses for
`ptp-branch-guard` — naming the creating surface and binding creation to the predicate that skill's own
*Resolving the workspace root* section states: an `openspec` **directory** at the path. The authority is
that section; `scripts/ptp-resolve-workspace.js:89` is its **derived** surface (its *Ownership* section:
"where the script and this skill disagree, this skill wins") and is cited as evidence only. Every
**creation** rule lives in the new skill; the two resolution-contract exemptions this command needs
(below) stay in `ptp-workspace`, because a rule about resolving belongs to the resolution contract. The
command is **guard-exempt** and runs its real work through `ptp-run-at-model` at `haiku.low`.

| Question | Settlement |
|---|---|
| Argument | None; cwd only. `--workspace <path>` is a reserved token (`skills/ptp-change-selector/SKILL.md` §2) meaning "resolve to this **existing** workspace", and its check 3 requires an `openspec/` already present (`skills/ptp-workspace/SKILL.md:95`) — the exact negation of this command's precondition. Supplying it is `refused`, never silently stripped. |
| Refuse predicate | An `openspec` **directory** at cwd — the same predicate resolution tests, so the two can never disagree. An empty `openspec/` counts: it already resolves and already shadows any ancestor. An `openspec/` missing `changes/` counts too; the refusal names the idempotent repair `npx -y openspec init --tools none .` so the user is not stranded. |
| Config seed | Exactly `{}` plus a newline, written only when the file is absent; an existing file is left byte-identical and the report says so. Discoverability comes from the report, not from a skeleton — and the report names the target that actually exists: `/ptp:config` offers its **Workspace** entry only where the workspace config path differs from the project one (`skills/ptp-config/SKILL.md:189`), so at a git-root workspace the report names **Project** instead. |
| Ancestor workspace | A warning inside a `completed` run, not a confirm: the command is non-interactive, nesting is precisely the case the contract exists to support, and deleting the new `openspec/` restores the prior resolution exactly — the seeded `{}` survives that deletion but is layered-read-equivalent to no file at all, so full reversal is the two-item deletion the *Dry run* row names. The warning names the ancestor's absolute path and states that runs from cwd, and from any descendant carrying no nearer `openspec/`, now resolve here rather than there — nearest-wins, so a descendant with its own `openspec/` is unaffected. |
| Terminal states | `completed` — created. `refused` — every preflight gate the run hits: an existing `openspec` directory, a **non-directory** `openspec` entry at cwd (this command deletes nothing), a supplied `--workspace`, or `no-git-root`. `needs-human-action` — one case, discovered mid-run: the CLI exiting non-zero or not producing both directories. *Result relay* requires an exact follow-up command, and this one has it — `npx -y openspec init --tools none .` run from cwd. A **seed** that cannot be written (the command creates `.claude/ptp/` itself, so the residual failure is a permission or lock one, which no portable command repairs) is deliberately **not** a terminal state: it is a second warning inside a `completed` run, naming the path and `/ptp:config`, on the same ground as the ancestor warning — the workspace is created and resolves, and the unwritten seed is inert. A re-run is then `refused` by the existing-`openspec` predicate, which is exactly why that refusal names the idempotent `npx -y openspec init --tools none .`; a seed left unwritten on that path is inert — the layered reader treats an absent layer and an empty one alike — so it costs discoverability, not behaviour. The split follows `ptp-run-at-model` *Result relay*, where a precondition the run hits is `refused` (as `/ptp:master`'s dirty-tree gate is) and `needs-human-action` is the state discovered during the work. |
| Git repo | Required. `openspec init` needs none (verified in a non-repo temp tree), but resolution reports `no-git-root` outside a repo and `ptp-workspace` makes that a STOP for every later step, so a git-free workspace is born unusable. The preflight reads the resolver: `no-git-root` refuses, `no-workspace` proceeds, a successful resolve is the ancestor warning — and it can never return cwd, because the refuse predicate already excluded that. `ptp-workspace` otherwise makes a **failed** resolution a STOP **and** binds a step to one resolution at its entry. This command departs from both — it continues on `no-workspace`, and it resolves a second time after creation — so the boundary paragraph states one exemption covering both, scoped to this command. The entry resolution decides the preflight only; the post-creation resolution governs every path and every field the report prints. |
| Branch guard | **Exempt**, and `skills/ptp-branch-guard/SKILL.md` gains the row saying so. The reason that holds in **both** preflight cases: nothing this command writes is a tracked artifact — `openspec init` leaves empty directories git cannot record, and `.claude/ptp/config.json` is the file `/ptp:config` is already exempt for — so the guard has nothing to keep off the base branch. Running it would also make one command behave two ways, and only from the base branch — from a feature branch the guard is already its step-2 no-op. On `no-workspace` it cannot complete there at all: the step-3 path takes the invocation's already-resolved workspace root as a **required** argument (`skills/ptp-branch-guard/SKILL.md:90`) and none resolved. On an ancestor resolve it *could* complete, but would cut in the **ancestor's** workspace and record `branch.<branch>.ptpWorkspace` against it — a false binding for work that creates a sibling workspace. `ptp-run-at-model` step 2 is then a no-op, as it is for `/ptp:master`. |
| Git root | Allowed, no special case: empty slug, `isRoot true`, two-segment `ptp/<leaf>` branches. The report notes that the workspace config layer then coincides with `project` and is deduplicated to position 2 with provenance `project`. |
| Dry run | None. The action is two directories and one small file, reversible by deletion, and a flag would contradict the no-argument decision. The report prints slug, `isRoot`, and branch shape unconditionally, taken from a post-creation resolver run that doubles as the completion check rather than from a hand-derived slug. |
| Sequencing vs 0060 | Same branch, dependent successor. New normative text lands as an **ADDED** `workspace-init` capability, never as a MODIFIED delta against the `workspace` spec 0060 has not folded in, so archive order stays free. Landing 0060 first is still recommended. |

## Alternatives

- **Fold the creation rules into `ptp-workspace`, no new skill** — rejected: gives the 394-line
  resolution contract a second job, inside the file that has to stay the sole normative statement of
  *resolution*.
- **Let `commands/workspace-init.md` own its own contract, no new skill** — a real shape, not an
  exception: `skills/ptp/SKILL.md` says "a command that owns itself carries its own contract", and 18
  routed commands do (`apply`, `plan`, `effort`, `review`, `review-plan`, `status`, …). Rejected on
  cost, not on a rule: an owner command must be added to the budget checker's exemption allowlist
  (`prompt-compaction`, *An ordinary command file is a thin front door*), whereas a skill-owned command
  stays an ordinary 300-word front door and the contract two other skills cite lives under `skills/`
  with them.
- **Let `ptp-config` own it**, since it already writes `.claude/ptp/config.json` — rejected:
  `ptp-config` opens with `AskUserQuestion` and is interactive by construction, and this command is
  explicitly not, so merging breaks the property `ptp-config` is built on. Both are guard-exempt, but on
  different facts — `ptp-config`'s is "writes no ptp artifact"
  (`skills/ptp-branch-guard/SKILL.md:22`), this one's is the unresolvable workspace above — so the
  exemption is not a shared trait to merge on either.
- **A positional path argument, or reusing `--workspace <path>`** — rejected: the token already means
  the opposite, and a path argument reintroduces the "which folder" ambiguity the cwd framing removes.
- **A commented (JSONC) config skeleton** — rejected hard: `ptp-config` STOPs on an unparseable target
  file and the layered read skips a non-object layer per key, so the seed would silently disable the
  layer it was meant to advertise.
- **A key-bearing skeleton (`{"codex":{},"review":{}}`)** — rejected: restates the parameter registry
  `ptp-config` owns, and buys nothing — the layered read skips a layer "that does not carry the key at
  all", so an empty parent resolves identically to no file, leaving only a shape to drift out of date.
- **Completeness-based refusal** (refuse a "complete" `openspec/`, repair an incomplete one) — rejected:
  `openspec init` does silently repair such a tree (verified), but adopting completeness invents a
  second definition of workspace-ness that resolution does not share.
- **Allow creation outside a git repo**, matching `openspec init`'s own tolerance — rejected:
  manufactures a workspace every later ptp step refuses with `no-git-root`.
- **`sonnet.medium`, matching the archive/deploy family** — rejected: `ptp-run-at-model`'s audit names
  those sites non-mechanical because they diagnose and repair; this step is fully specified, leaves no
  design judgment, and has its correct outcome fixed in advance, so cheapest-that-suffices is
  `haiku.low`. It becomes the second `haiku` site and the first outside `ptp-branch-prep`.
- **Skip `ptp-run-at-model`, as `/ptp:config` and `/ptp:version` do** — rejected: guard-exemption is not
  a reason to skip the wrap. `/ptp:master` is guard-exempt and still wrapped, because the wrap is what
  pins the model and produces the three-state relay (`completed` / `refused` / `needs-human-action`)
  this command's own terminal states are expressed in.
- **Run the `ptp-branch-guard` preamble anyway** — rejected: from a feature branch it is a no-op that
  buys nothing, and from the base branch it is unrunnable in one preflight case and wrong in the other.
  On `no-workspace` there is no resolved workspace root to pass as its required argument
  (`skills/ptp-branch-guard/SKILL.md:90`), and a fabricated `.` would record a false
  `branch.<branch>.ptpWorkspace`; on an ancestor resolve it would bind the branch to the ancestor
  workspace instead of the one being created.
- **An interactive confirm on the ancestor warning** — rejected: `AskUserQuestion` is reserved for the
  interactive commands and is unavailable inside a spawned main run.

## Assumptions

- `npx -y openspec init --tools none .` creates exactly `openspec/changes/archive/` and
  `openspec/specs/`, writes no `AGENTS.md`, no `.claude/` file and no config, exits 0, needs no git
  repository, and is silently idempotent over an existing or partial `openspec/` — re-verified in a
  temporary tree during this brainstorm.
- Resolution's workspace predicate is exactly "an `openspec` directory exists" — stated by
  `ptp-workspace` *Resolving the workspace root* and implemented by its derived
  `scripts/ptp-resolve-workspace.js:89` — so an empty one is already a workspace.
- `epic:`, `story:`, `--workspace` are the reserved **prefixes** (`skills/ptp-change-selector/SKILL.md`
  §2), and are the whole set this command could collide with; §2 also reserves `all`, but only within
  the `epic:` namespace, which a no-argument command cannot reach.
- No `workspace` spec exists in `openspec/specs/` yet, so a MODIFIED delta against it would have nothing
  to modify; epic 0060 lands before or with this change on the same branch.
- The change edits three skill surfaces — the new one, `ptp-workspace` (boundary paragraph plus the
  `no-workspace` continue) and `ptp-branch-guard` (the exemption row) — and `openspec/specs/` carries a
  capability for none of them, so the ADDED-only settlement above is unaffected by the second and third.
- `haiku` can drive the openspec CLI and the enumerated preflight predicates — the same class of
  fully-specified plumbing `ptp-branch-prep` already runs at `haiku`.
