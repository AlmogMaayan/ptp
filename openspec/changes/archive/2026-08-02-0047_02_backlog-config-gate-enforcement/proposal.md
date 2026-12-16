# 0047_02_backlog-config-gate-enforcement

## Why

A `/ptp:backlog` run rendered `Board: git37 / project #5` and probed server `mcp-github-git37` while no
`backlog.*` key existed in any configuration layer — inventing a board identity and reaching a transport
gate the contract says is unreachable, because the configuration-completeness refusal that should have
stopped it exists only inside a skill's pseudocode and in no command's numbered steps.

## What Changes

- **BREAKING** `commands/backlog.md` gains a **configuration gate as its first numbered Step**, taken
  before the `ptp-backlog` skill is consulted and before any Projects tool is touched; the existing
  Steps renumber behind it.
- **BREAKING** `/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue`
  each gain an **aborting configuration precondition that precedes the branch guard**, and each names
  all three step-0 grounds — incomplete configuration, `mcpServerInvalid`, colliding resolved
  status-option table — **as conditions inside its existing single refusal contract**. `backlog-add` and
  `backlog-edit` currently cut a feature branch before any configuration is read; they stop doing so.
- Every backlog surface that renders a **board identity** or a **server name** renders it **with
  provenance** — which configuration layer supplied each of `backlog.mcpServer` /
  `backlog.projectOwner` / `backlog.projectNumber`, or that the server name is this contract's fixed
  `github` constant because the key is unset. An unsourced value gains **no legal rendering**.
- `skills/ptp-github-projects-mcp/SKILL.md` gains a **never-adopt-an-observed-server absolute** stated
  alongside the no-fuzzy-matching rule, replacing the self-undermining "a server the user did not name"
  clause with a closed two-source formulation.
- The contract's **live-server names are neutralized in its rendering-position exemplars** (the
  preflight-record example and the STOP-message exemplar), and its namespace-evidence table is marked
  explicitly non-adoptable.
- Spec deltas land in `backlog`, `backlog-github-projects`, and `github-projects-mcp`.

## Context

The epic backlog's store is one GitHub Projects v2 board, addressed through `backlog.projectOwner` /
`backlog.projectNumber` / `backlog.mcpServer`. Two contracts govern reaching it:
`skills/ptp-github-projects-mcp/SKILL.md` owns the layered configuration resolver, the `github`
constant, the namespace rule, and the capability preflight; `skills/ptp-backlog/SKILL.md` owns the read
protocol whose **step 0** refuses non-silently on three configuration-only grounds. That skill's
§Consumer obligations states the ordering in terms — *"Two gates, in this order… The first is the
configuration's own verdict"* — and `commands/backlog.md` restates the refusal's rendering rules. On
paper, an empty configuration cannot reach a Projects tool.

**Root cause — four compounding defects, all confirmed by reading this repository's source rather than
assumed.** *(RC-1, primary)* The gate is **absent from every command's procedural surface**.
`commands/backlog.md`'s entire `## Steps` block is four steps — consult the skill, read, render, STOP —
and **not one of them is the gate**. The file is not silent about the gate; it is silent in the one
place that instructs. Step 1 lists it among the skill's contents (`:17–18`), the header rule turns on it
(`:67–73`), and the legacy-file notice binds itself to it (`:118–119`) — every one of those is
descriptive or consequential, none tells an executor to take it. Its only self-contained statement is at
lines 170–177, inside a subsection titled *"The three read exits and their two renderings"*, phrased
**negatively** as *"a fourth case is deliberately **not** in that table."* It is stated where a reader
looks for rendering rules, as a carve-out from a list of things it is not, in a file that then spends
fifty lines on how to render a board header. Its only
ordered statement is step 0 of a pseudocode block inside a 1447-line skill, reachable only transitively
through Step 1's "consult the skill." Worse, the four writer commands **enumerate their refusal grounds
explicitly** — writer-eligibility, the `read-only` and `unavailable` verdicts, content-type, the
status-option row — and **none of the four names any of the three step-0 configuration grounds**;
`commands/backlog-add.md` and `commands/backlog-edit.md` reach configuration for the first time at step
4.1, *inside* the main run, after `ptp-branch-guard` has already stashed, pulled, and cut a branch, in
direct contradiction of their own stated intent that "no invocation that provably cannot write causes a
branch to be cut." *(RC-2)* In the live **prose contracts**, the literal string `git37` exists in
**exactly two places**, both in `skills/ptp-github-projects-mcp/SKILL.md` — its namespace-evidence table
(`:343`) and its no-fuzzy-matching rationale (`:387`) — and `mcp-github-almogmaayan` additionally
occupies the **preflight record's `serverName`/`namespace` example** (`:702–703`) and the **STOP
message's `server:`/`namespace:` exemplar** (`:778–779`). (Both names survive outside those files only
inside published spec **scenarios** — `openspec/specs/github-projects-mcp/spec.md:121–122` and
`openspec/specs/config/spec.md:738,742,767,769`. This slice's `github-projects-mcp` delta neutralizes
the one scenario it already rewrites; the `config` scenarios are left alone deliberately, their subject
being a **configuration value** a user typed rather than a rendering position an executor fills.) Those last two are not illustrations of a
rule; they are filled-in renderings of the exact slots an executor must fill, populated with servers
live in the session. *(RC-3)* Nothing requires a rendered board identity to disclose **where each value
came from** — the source-naming discipline exists only for the STOP message's `server:` label — so an
invented `git37 / #5` is byte-indistinguishable in the output from a resolved one. *(RC-4)* The absolute
that should have forbidden the adoption is scoped to *matching* and its operative clause, *"SHALL NOT
adopt any server the user did not name,"* is self-undermining: in the unset case the user names no
server, yet the contract mandates the `github` constant, so any reader must narrow the clause to "do not
substitute a different server for the one resolved" — which does not reach "take a name out of the
session's tool inventory."

The two hypotheses this slice was handed are therefore **one confirmed and one eliminated**: the gate is
indeed procedurally unreachable and the example tables do read as an adoptable menu, while "a config
layer outside the two known ones" is ruled out — both layers were read and a repository-wide `grep` for
`projectOwner`/`projectNumber` across every `.json` returned zero hits.

**Where this slice sits in epic 0047.** The epic's live slice set is
`0047_02_backlog-config-gate-enforcement` (this one), `0047_05_backlog-gh-cli-transport`,
`0047_06_backlog-gh-read-path`, and `0047_07_backlog-gh-write-path`. The originally-planned
MCP-shaped siblings — `0047_01_backlog-projects-tool-shape-mismatch`,
`0047_03_backlog-read-path-transport-fit`, and `0047_04_backlog-write-path-transport-fit` — were
**superseded** by the switch from the GitHub MCP server to the `gh` CLI and are preserved at
`openspec/superseded/`; `0047_01`'s `analysis.md` survives in `openspec/changes/` as a read-only
diagnostic. This slice is **transport-independent**: it depends on none of the others and can be
implemented on its own. Its **archive order is not free**, however — `0047_05` retires
`backlog.mcpServer` and authors its deltas against this slice's post-archive spec state, so
**`0047_02` must archive before `0047_05`**.

## Goals

- An empty or unactionable `backlog.*` configuration **cannot reach a Projects tool call** from any of
  the five `/ptp:backlog*` commands, because the gate is a numbered step or precondition of **each
  command's own procedural surface** rather than a rule reachable only through a skill. Precisely: it is
  the **first action that reaches the store, the transport, or the worktree** — ahead of consulting the
  `ptp-backlog` skill, ahead of the preflight, ahead of any board call, and ahead of the branch guard.
  Each command's existing **local** checks, which reach none of those three, keep their position ahead
  of it: argument parsing and validity in all five, plus `backlog-run`'s `codex.mode` resolution and
  `rounds:` parse and `backlog-continue`'s invocation classification. So a malformed `model:` token
  still reports as a malformed token rather than being masked by a configuration refusal (see
  `design.md` §3.2).
- An incomplete configuration **cannot cut a feature branch**: the gate precedes `ptp-branch-guard` in
  every writer.
- A board identity or server name that no configuration layer and no contract constant supplied has
  **no legal rendering** — provenance is mandatory per value.
- A server name is **never** resolved *because* it was observed in the session's tool inventory,
  *because* it appears in this contract's own examples, or on any ground outside a configuration layer
  and the fixed constant — stated as an absolute over the **source** of the resolution, so that it is
  unambiguous in the unset case. Phrasing it over the *string* instead would forbid the mandated
  constant, which is row 1 of the evidence table: the same self-undermining shape as RC-4, reversed.
- No live, session-visible server name occupies a rendering-position exemplar — in the transport
  contract's own prose **or** in the published `github-projects-mcp` spec's derivation scenario, the
  rule being self-exempting otherwise.
- Exactly **one** refusal contract per writer command survives, unweakened.

## Non-goals

- **Not** the required-tool table or the capability-preflight algorithm — those are rewritten by
  `0047_05_backlog-gh-cli-transport` (which replaces the whole MCP transport with the `gh` CLI),
  inheriting the job from the superseded `0047_01_backlog-projects-tool-shape-mismatch`. This slice
  touches neither, and its gate runs strictly *before* whatever that slice lands.
- **Not** what the read can return over the transport — slice `0047_06_backlog-gh-read-path`
  (superseding `0047_03_backlog-read-path-transport-fit`).
- **Not** the write path's fit to the transport — slice `0047_07_backlog-gh-write-path` (superseding
  `0047_04_backlog-write-path-transport-fit`).
- **Not** the retirement of `backlog.mcpServer` or of the MCP transport contract itself — that is
  `0047_05`'s, which amends this slice's `mcpServer`-specific limbs after this slice archives. This
  slice states them against the transport that exists today.
- **No change to the layered resolver's forgiving semantics.** Its two prohibitions (never throw, never
  STOP) and its per-key independence are untouched; neither pseudocode block is edited.
- **No change to the `backlog.*` schema and no new configuration key.** Provenance is derived from what
  the resolver already knows about which layer supplied each key.
- **No new refusal ground.** The three grounds are `ptp-backlog` step 0's existing three, relocated in
  the obligation chain, not added to.
- **No change to the `/ptp:backlog` unwrapped/no-branch-guard/no-argument posture**, and no executable
  gate — see *Alternatives considered*, Option D.

## Alternatives considered

**Option B — provenance rendering only.** Require the per-value source disclosure and leave the gate
where it is. *Risk:* very low. *Effort:* low. *Reversibility:* high. *Blast radius:* rendering only.
**Rejected as the whole fix** because it addresses the wrong half of the failure: the observed run
**took a transport action** — it probed `mcp-github-git37` — before it rendered anything. Provenance is
a disclosure control, not an ordering control; it would make the next occurrence legible after the fact
and leave "probed a server no configuration named" entirely unaddressed. Adopted **within** the chosen
option as the RC-3 repair.

**Option C — purge the live-server names and make the evidence table synthetic.** Replace
`mcp-github-git37` / `mcp-github-almogmaayan` with invented names everywhere. *Risk:* low but in an
unexpected direction. *Effort:* very low. *Reversibility:* high. *Blast radius:* one skill. **Rejected
in its naive form** because the namespace-derivation rule's entire authority rests on the table being
observed — the skill says so in terms, *"Derived from live observation, not from documentation. The
table below is this contract's evidence"* — and it needs that authority precisely because the derived
prefix is otherwise "a candidate, never an authority." Substituting inventions turns evidence into
fiction and weakens the one rule that justifies probing a derived prefix at all. Adopted in **narrowed**
form: keep the observed rows *as evidence*, mark them non-adoptable, and remove real names only from the
fill-in-this-slot exemplars.

**Option D — mechanical enforcement via a `workflows/*.js` gate every backlog command calls first.**
*Risk:* high. *Effort:* high. *Reversibility:* medium. *Blast radius:* large. **Rejected** because ptp
is a prose plugin and `/ptp:backlog` is explicitly unwrapped and runs no script, by a rule this slice is
not in scope to change; because a script would not bind the other four commands without four more call
sites; and because it would put a `config.json` reader in a second place, duplicating the resolver that
already owns it — the exact single-source-of-truth violation this repository's skill architecture exists
to prevent.

**The chosen option (A) won** because it is the only one that makes the failure **unreachable** rather
than merely **legible**, and because it repairs each of the four root causes at the layer that owns it,
so no repair is a workaround for another layer's defect. Its cost — four command files, two skills,
three spec deltas — is prose-only, additive or locally reworded, and `git revert`-restorable.

## Design

**Gate placement.** The gate is `ptp-backlog` §Read protocol step 0's *existing* three grounds; this
slice adds none and changes none. What changes is who states the obligation to take it, and when.
`commands/backlog.md` gains a new **first numbered Step** — the configuration gate — ahead of "consult
the `ptp-backlog` skill", with the existing Steps renumbered behind it; it cites the three grounds
without restating them and states that no Projects tool is called. Placing it *before the skill is
consulted*, not merely *before the preflight*, is the whole repair: "before the preflight" leaves the
gate reachable only through the skill, which is RC-1 restated. Each of the four writers gains an
**aborting configuration precondition ordered before `ptp-branch-guard`** — new for
`commands/backlog-add.md` and `commands/backlog-edit.md`, and for `commands/backlog-run.md` and
`commands/backlog-continue.md` a **split** of their existing collapsed precondition into an explicitly
ordered pair (configuration verdict first, preflight second). Their collapsed form cites only
`ptp-github-projects-mcp`, the contract whose own first prohibition is *"It must not throw or STOP"* —
so, read alone, it points at a document that refuses nothing.

**The three grounds enter the writers' existing single refusal contract as conditions**, never as a
second refusal block: `openspec/specs/backlog-github-projects/spec.md` §*The read path installs every
writer's refusal* makes "exactly one refusal per command" a spec obligation that survives unweakened.

**Provenance rendering.** Every rendered board identity or server name carries, per value, either the
configuration layer that supplied it — rendered by role (`global config` / `project config`), never as a
resolved absolute filesystem path — or, for `backlog.mcpServer` unset, that the name is this contract's
fixed constant with **no configuration key named as its source**. A value that resolved from nothing has
no legal rendering. This generalizes a discipline the contract already carries: the STOP message's
`server:` label already obeys exactly this rule, including the "a configuration key SHALL NOT be named
as the source where none supplied the value" clause (`skills/ptp-github-projects-mcp/SKILL.md`
§Per-label content rules). The slice lifts it from one label to every rendering position.

**The never-adopt absolute** is stated **alongside** §No fuzzy matching, ever rather than folded into
it, because merging would let the merged rule inherit the ambiguity being fixed. Its form is a closed,
positive, two-source formulation — a configuration layer's `backlog.mcpServer`, or the fixed constant
when that key is unset in every layer, and **no third source** — which is unambiguous in the unset case
precisely because it names the constant as one of the two. It names the observed failure mode
explicitly: a name seen in the session's tool inventory, in this contract's own evidence or examples, or
inferred from any live namespace is never admissible, regardless of how plausible it looks or how many
GitHub servers are connected.

**Example neutralization.** The preflight-record example (`skills/ptp-github-projects-mcp/SKILL.md`
`:702–703`) and the STOP-message exemplar (`:778–779`) stop naming a server that is live in this
session; the namespace-evidence table (`:337–352`) keeps its observed rows — that is what makes it
evidence — and gains an explicit non-adoptable marking bound to the new absolute. The no-fuzzy-matching
rationale (`:387`) may keep naming real servers, because naming three plausible live servers *is* its
argument, but it sits under the absolute so the naming reads as a hazard rather than an inventory.

**Error handling.** On ground (1), incomplete configuration, the refusal renders **no board header** —
naming a board no configuration named is the invention this slice prevents — and names only the missing
required keys; `backlog.mcpServer` is never among them, unset being valid. On grounds (2) and (3) the
owner and number *have* resolved, so the header **is** shown, with provenance. On every ground no
Projects tool is called, and the board-independent legacy-`openspec/backlog.json` presence line still
renders — that rule already binds every path and must survive the reordering.

## Risks & edge cases

- **All three keys unset (the observed case).** Ground (1); names `projectOwner` and `projectNumber`
  only; no header; no Projects tool call; legacy-file line still rendered.
- **Partial configuration** (owner set, number unset). Ground (1) naming `projectNumber` alone.
- **Cross-layer half-configuration** — number from the project layer, owner inherited from the global
  layer. Resolves complete and proceeds, and the header's provenance now renders **two different
  layers**, surfacing the documented and deliberately-unenforced consequence of key-by-key precedence
  rather than hiding it.
- **`mcpServer` set-but-invalid with owner and number resolved.** Ground (2); header shown; the server
  rendered as invalid-and-supplied-by-*layer*, never silently as `github`.
- **Colliding resolved status-option table with an otherwise complete configuration.** Ground (3);
  header shown; names `backlog.statusOptions`, the colliding option name, and every status claiming it.
- **Fully configured, board reachable.** The only user-visible change is the header's added provenance —
  purely additive.
- **Implementation risk: a second refusal block.** A naive edit adds the three grounds as a new refusal
  paragraph, violating the one-refusal rule. Mitigated by an explicit task constraint and a per-file
  grep assertion.
- **Implementation risk: over-neutralizing the evidence table**, destroying the "derived from live
  observation" authority the namespace rule depends on. Mitigated by keeping the observed rows and
  changing only framing and position, with a verification step asserting the table still presents itself
  as observation.
- **Implementation risk: provenance leaking an absolute home-directory path** into command output.
  Mitigated by rendering the layer by role, never as a resolved path.
- **Implementation risk: renumbering `commands/backlog.md`'s Steps** breaking a cross-reference from
  another file. Mitigated by a grep for step-number references into that file before and after.
- **Implementation risk: the reordering dropping the board-independent legacy-file line** from a refusal
  path. Pinned by a spec scenario.

## Impact

Affected spec capabilities, all three already published:

- `openspec/specs/backlog/spec.md` — gains one requirement placing the configuration gate in each
  command's own procedural surface.
- `openspec/specs/backlog-github-projects/spec.md` — *The backlog store is read whole and read-only* and
  *The read path installs every writer's refusal* are modified; a board-identity-provenance requirement
  is added.
- `openspec/specs/github-projects-mcp/spec.md` — *The MCP tool namespace is derived by one stated rule
  and never guessed* is modified to replace its self-undermining clause **and to neutralize the live
  server name in its own first scenario** (*A configured server name contains only allowed characters*,
  which currently derives `mcp__mcp-github-git37__` from `mcp-github-git37`): the scenario is a
  rendering exemplar of the derivation, so the same discipline this change imposes on the skill's
  exemplars applies to the spec's own. The scenario keeps its subject — a hyphenated, mixed-case name —
  so it still tests exactly what it tested. A two-source never-adopt-from-observation requirement and an
  examples-are-not-a-menu requirement are added.

**Backwards compatibility.** Behaviourally breaking in exactly one direction — **toward refusing
earlier**. A repository with a complete, valid `backlog.*` configuration sees no behaviour change beyond
the header's added provenance. A repository with an incomplete configuration sees `/ptp:backlog` refuse
with no header where it previously rendered one, and sees `/ptp:backlog-add` / `/ptp:backlog-edit`
refuse **without cutting a feature branch** where they previously cut one first. No stored
configuration, board, entry, or node id is invalidated; no migration is required.

**Docs.** `README.md`'s `backlog.*` configuration section and its `/ptp:backlog` description document
the resolution and the header; both are candidates for a provenance sentence. Documentation edits stay
inside the containment rule that binds the README as well as commands and skills: describe the
derivation, never spell an `mcp__…__` literal.

## Success criteria

1. `commands/backlog.md`'s numbered `## Steps` carry a configuration gate as the **first** step, ahead
   of consulting the `ptp-backlog` skill, stating that no Projects tool is called.
2. Each of the four writer commands names all **three** step-0 grounds inside its **single existing**
   refusal contract, and each carries an aborting configuration precondition ordered **before** the
   branch guard.
3. Every surface rendering a board identity or a server name requires per-value provenance, and an
   unsourced value has no legal rendering.
4. `skills/ptp-github-projects-mcp/SKILL.md` carries a never-adopt-an-observed-server absolute, distinct
   from the no-fuzzy-matching rule and phrased as a closed two-source formulation.
5. No live, session-visible server name occupies a rendering-position exemplar — neither in
   `skills/ptp-github-projects-mcp/SKILL.md` (the preflight record and the STOP message) nor in the
   `github-projects-mcp` spec's *A configured server name contains only allowed characters* scenario;
   the namespace-evidence table is explicitly marked non-adoptable, and the `config` capability's
   configuration-value scenarios are deliberately untouched.
6. Exactly **one** refusal contract per writer command remains — `grep -c` on the refusal heading
   returns `1` in each of the four files.
7. `npx -y openspec validate 0047_02_backlog-config-gate-enforcement --strict` passes.
8. No `backlog.*` schema change, no new configuration key, and no edit inside either layered-resolver
   pseudocode block.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0047_02_backlog-config-gate-enforcement\brainstorm.md`
- Prior diagnostic (slice 01, **read-only input, not modified by this slice**):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
- Prior art: `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-30-0042_02_github-projects-config-preflight\`
