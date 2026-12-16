# Brainstorm — 0047_02_backlog-config-gate-enforcement

> Superpowers brainstorm, run in **autonomous mode**: no clarifying questions were asked, no approval
> gates were taken. Where the material was ambiguous the most reasonable reading was chosen against the
> code actually read, and every such choice is recorded in [§Assumptions](#assumptions).
> Written to the change folder rather than the skill's default `docs/plans/`.

---

## 1. The observation

A `/ptp:backlog` run rendered a header

```
Board: git37 / project #5
```

and then ran the capability preflight against server `mcp-github-git37` (namespace
`mcp__mcp-github-git37__`), reporting `found: 0` of 8 required tools.

Per the documented contract that is **doubly impossible**:

1. No `backlog.*` key exists in either configuration layer, so the resolved server name must be this
   contract's fixed constant `github` — not `mcp-github-git37`
   (`skills/ptp-github-projects-mcp/SKILL.md` §Server-name resolution, the `github` constant).
2. With `projectOwner` and `projectNumber` both unset the completeness verdict is **incomplete**, and
   an incomplete verdict must produce a **refusal before the preflight ever runs**
   (`skills/ptp-github-projects-mcp/SKILL.md` §Consumer obligations: *"Two gates, in this order… The
   first is the configuration's own verdict"*; `skills/ptp-backlog/SKILL.md` §Read protocol step 0).
   That refusal renders **no board header at all** (`commands/backlog.md` §The header's board identity
   and verdict line).

So the run both **invented a board identity** and **reached a gate it should never have reached**.

---

## 2. Evidence gathered

Everything below was read from this repository's own source, not inferred.

### 2.1 The configuration really is empty

| Layer | Path | Content |
|---|---|---|
| project | `E:\git\AlmogMaayan\ptp\.claude\ptp\config.json` | `{"telemetry":{"mode":"on"}}` |
| global | `~\.claude\ptp\config.json` | `codex`, `review`, `parallel` only |

A repository-wide `grep` for `projectOwner` / `projectNumber` across **every** `.json` returned **zero
hits**. There is no third configuration layer, no alternate schema version, and nothing on disk that
supplies `git37` or `5`. The "a config layer this investigation could not locate" hypothesis carried
forward from slice 01's `analysis.md` is **eliminated**.

### 2.2 Where the string `git37` actually lives

`grep -rn "git37"` across `skills/`, `commands/`, `README.md`, `openspec/specs/`:

| File | Line | Role |
|---|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | 343 | a row of the **namespace-derivation evidence table** |
| `skills/ptp-github-projects-mcp/SKILL.md` | 387 | the no-fuzzy-matching rationale, naming three live servers |
| `openspec/specs/config/spec.md` | 767–769 | a trimming scenario |
| `openspec/specs/github-projects-mcp/spec.md` | 121–122 | a namespace-derivation scenario |

And `mcp-github-almogmaayan`, additionally:

| File | Line | Role |
|---|---|---|
| `skills/ptp-github-projects-mcp/SKILL.md` | 702–703 | **the preflight record's `serverName` / `namespace` example values** |
| `skills/ptp-github-projects-mcp/SKILL.md` | 778–779 | **the STOP message exemplar's `server:` / `namespace:` lines** |

The last two are the load-bearing ones. They are not *illustrations of a rule*; they are **filled-in
renderings of the exact two slots an executor has to fill**, populated with the names of servers that
are live in the session. That is a menu wearing an example's clothes.

### 2.3 Where the gate actually is, and is not

`commands/backlog.md`'s **`## Steps`** — the command's whole procedural surface — is four steps:

| Step | Text (abridged) |
|---|---|
| 1 | **Invoke / consult the `ptp-backlog` skill** via the Skill tool |
| 2 | **Read** the backlog through the skill's read protocol and **compute** … |
| 3 | **Render the output sections** below |
| 4 | **STOP** with the rendered view |

The configuration gate is **not among them**. It appears in this file exactly once, at lines 170–177,
inside a subsection titled *"The three read exits and their two renderings"*, phrased **negatively**:

> *"A fourth case is deliberately **not** in that table: the `ptp-backlog` read protocol's **step-0
> configuration gate**…"*

It is therefore stated where a reader looks for **rendering** rules, as a **carve-out from a table of
things it is not**, in a file whose `## Output` section then spends 50 lines telling the executor how
to render a board header. The gate is *documented*; it is not *ordered*.

Its only ordered statement is inside `skills/ptp-backlog/SKILL.md`'s `READ:` pseudocode block (step 0),
which the command reaches only transitively, via Step 1's "consult the skill" — i.e. the gate's
reachability depends entirely on the executor reading a pseudocode block inside a 1447-line skill and
recognising that its step 0 outranks the command's own `## Output` instructions.

### 2.4 The four writers are worse, not better

| Command | Configuration gate in its numbered preconditions? | Three step-0 grounds named in its refusal contract? |
|---|---|---|
| `/ptp:backlog-add` | **no** — earliest config touch is step 4.1, *inside* the main run | **no** |
| `/ptp:backlog-edit` | **no** — same | **no** |
| `/ptp:backlog-run` | partly — precondition 3, but collapsed | **no** |
| `/ptp:backlog-continue` | partly — precondition 2, but collapsed | **no** |

Every one of the four enumerates its refusal grounds explicitly — writer-eligibility, the `read-only`
and `unavailable` preflight verdicts, content-type-offers-no-path, and the status-option row — and
**none of the four names an incomplete `backlog.*` configuration, `mcpServerInvalid`, or a colliding
resolved status-option table.** All three are step-0 grounds decidable from configuration alone.

Two consequences follow, and the second is a fresh defect this investigation surfaced:

- `backlog-run` / `backlog-continue`'s single collapsed precondition ("resolve the configuration **and**
  evaluate the preflight verdict, per `ptp-github-projects-mcp`") cites the skill that **owns the
  completeness verdict but that never STOPs** — its own first prohibition is *"It must not throw or
  STOP"*. The refusal obligation lives elsewhere (`ptp-backlog` step 0, plus that skill's own
  §Consumer obligations "Two gates, in this order"). So the precondition points at a contract that, read
  alone, refuses nothing.
- `backlog-add` / `backlog-edit` reach configuration for the first time at **step 4.1**, which runs
  **inside** the `ptp-run-at-model` main run — i.e. **after** the outer-session `ptp-branch-guard` has
  already run `ptp-branch-prep` (stash → checkout base → pull → cut branch). **An incomplete `backlog.*`
  configuration currently mutates the user's worktree before it refuses.** Both files even state the
  intent this violates: *"the three aborting preconditions all precede the branch guard, so no
  invocation that provably cannot write causes a branch to be cut."* The intent is stated; the gate that
  would honour it is missing.

### 2.5 There is no provenance obligation on the board identity

`skills/ptp-github-projects-mcp/SKILL.md` §Per-label content rules requires a source **only** for the
STOP message's `server:` label:

> *"`server:` carries its **source**: the configuration key that supplied it, or — when
> `backlog.mcpServer` is unset — that the name is this contract's fixed constant."*

Nothing imposes the same duty on `/ptp:backlog`'s **header**. `commands/backlog.md` and
`openspec/specs/backlog-github-projects/spec.md` both assert, as a *fact about the world*, that the
owner and number "come from the resolved configuration" and are "always shown" — but neither requires
the rendering to **say so**. So `Board: git37 / project #5` is **byte-indistinguishable in the output**
from a correctly-configured board. There is no self-check the executor can fail, and no artifact a
reviewer can catch it with.

### 2.6 The never-adopt rule is scoped to *matching*, and its unset case is self-undermining

`§No fuzzy matching, ever` sits under **Tool-namespace derivation** and is framed as a matching
prohibition:

> SHALL NOT scan the visible tools for names containing `project`, SHALL NOT substitute a
> similarly-named server, and SHALL NOT **adopt a server the user did not name**.

The third clause looks like it covers the observed behaviour — but it is unusable as written, because
**in the unset case the user names no server at all**, and step 1 of the preflight *requires* using the
`github` constant. A literal reading forbids the mandated behaviour. Any reader must therefore narrow
the clause to *"do not substitute a different server for the one that resolved"* — and that narrowed
reading does **not** cover *"take a server name out of the session's live tool inventory when the
configuration named none."* The absolute that should have prevented this has a hole exactly where the
unset case lives.

---

## 3. Root cause

**The gate is unreachable by construction, the contract supplies an adoptable name in the rendering
slot, the absolute that should forbid adopting it is ambiguous in precisely the unset case, and the
output has no field in which the invention could show up.** Four independent defects that compose into
one observed failure:

| # | Defect | Effect on the observed run |
|---|---|---|
| **RC-1** | The step-0 configuration gate is stated only in the skill's pseudocode and as a negative aside in a *rendering* subsection; it is absent from `commands/backlog.md`'s numbered Steps and from all four writers' preconditions and refusal-ground lists. | Nothing procedurally forced a refusal, so execution proceeded to the header and the preflight. |
| **RC-2** | The transport contract fills its preflight-record example and its STOP-message exemplar with **live, session-visible server names**, and its evidence table names two more. | Supplied `mcp-github-git37` as a plausible value for the slot the executor had to fill. `git37` / `#5` is that server's nickname and an invented number. |
| **RC-3** | No surface that renders a board identity or a server name is required to render **where each value came from**. | The invention was indistinguishable from a resolution, so nothing in the output flagged it. |
| **RC-4** | The never-adopt absolute is framed as a *matching* rule and its "a server the user did not name" clause is self-undermining in the unset case. | The one absolute that should have forbidden adopting an observed server did not unambiguously do so. |

RC-1 is the **primary** cause — it is the one whose repair makes the failure unreachable rather than
merely visible. RC-2 and RC-4 are what made a *specific wrong value* available and adoptable. RC-3 is
what made the failure silent.

**Not the cause, explicitly:** a missing configuration layer (§2.1 eliminates it); the layered
resolver's forgiving semantics (they behaved correctly — an unset key resolves to unset); the
eight-vs-three tool-shape mismatch (that is slice `0047_01`'s defect, and it is downstream — the run
should never have reached a preflight at all).

---

## 4. Options considered

### Option A — Hoist the gate, render provenance, harden the absolute, neutralize the examples *(recommended, chosen)*

Four coordinated moves, one per root cause:

- **A1 (RC-1).** `commands/backlog.md` gains a **new first numbered Step: the configuration gate**,
  taken **before** the `ptp-backlog` skill is consulted and **before any Projects tool is touched**,
  citing that skill's three step-0 grounds without restating them. The existing Steps renumber behind it.
  The gate's placement — *before the skill is consulted* — is the whole point: it removes the transitive
  dependency on an executor finding step 0 inside a 1447-line skill.
- **A1b (RC-1).** Each of the four writer commands gains the three step-0 grounds **as conditions inside
  its existing single refusal contract** — never as a second refusal — and each gains an **aborting
  configuration precondition that precedes the branch guard**. For `backlog-run` / `backlog-continue`
  this splits their collapsed precondition into an explicitly ordered pair (configuration verdict, then
  preflight). For `backlog-add` / `backlog-edit` it is new, and it closes the branch-cut-before-refusal
  hole from §2.4.
- **A2 (RC-3).** Every backlog surface that renders a **board identity** or a **server name** renders it
  **with provenance**: which configuration layer supplied each of `backlog.mcpServer` /
  `backlog.projectOwner` / `backlog.projectNumber`, or — for the server name with the key unset — that
  it is this contract's fixed `github` constant. This generalizes the existing `server:`-label source
  rule from the STOP message to every rendering position, so an unsourced value has **no legal
  rendering**.
- **A3 (RC-4).** A **never-adopt-an-observed-server absolute**, stated alongside (not merged into) the
  no-fuzzy-matching rule, that names the actual failure mode: a server name observed in the session's
  tool inventory, in this contract's own examples, or anywhere else that is not a configuration layer or
  this contract's constant, is **never** an admissible resolution. Phrased so the unset case is
  explicitly the constant, closing §2.6's hole.
- **A4 (RC-2).** Neutralize the live-server names *in the rendering positions*: the preflight-record
  example and the STOP-message exemplar stop naming real session-visible servers, and the evidence table
  is explicitly marked as **observations, never a menu**.

**Trade-offs.** Risk: medium-low — every edit is prose in files that already carry the surrounding
rules; nothing executable changes. Effort: medium — four command files, two skills, three spec deltas.
Reversibility: high — every edit is additive or a localized rewording; `git revert` restores the prior
prose exactly. Blast radius: the five `/ptp:backlog*` commands only; no other ptp command resolves
`backlog.*`.

**Why it wins:** it is the only option that makes the failure **unreachable** rather than **legible**,
and it repairs each of the four causes at the layer that owns it, so no repair is a workaround for
another layer's defect.

### Option B — Provenance rendering only

Require A2 and nothing else. The invented header becomes visibly unsourced.

**Trade-offs.** Risk: very low. Effort: low. Reversibility: high. Blast radius: rendering only.

**Rejected as the whole fix.** It fails the actual failure mode. The observed run **took a transport
action** — it probed `mcp-github-git37` — before rendering anything. Provenance is a *disclosure*
control, not an *ordering* control: it makes the next occurrence legible after the fact, and leaves the
"probed a server no configuration named" half completely unaddressed. Adopted as A2 within Option A.

### Option C — Purge the live-server names and make the evidence synthetic

Replace `mcp-github-git37` / `mcp-github-almogmaayan` everywhere with invented names.

**Trade-offs.** Risk: low-but-nonzero in an unexpected direction. Effort: very low. Reversibility: high.
Blast radius: one skill.

**Rejected as the whole fix, and its naive form rejected outright.** The namespace-derivation rule's
entire authority rests on the table being *observed*: the skill says so in terms — *"Derived from live
observation, not from documentation. The table below is this contract's evidence"* — and it needs that
authority because the derived prefix is otherwise "a candidate, never an authority" with nothing
behind it. Replacing observations with inventions turns the evidence table into a fiction and weakens
the one rule that justifies probing a derived prefix at all. Adopted in **narrowed** form as A4: keep
the observed rows *as evidence*, remove real names from the *fill-in-this-slot* exemplars, and mark the
table non-adoptable.

### Option D — Mechanical enforcement (a workflow script that reads config and refuses)

Move the gate into a `workflows/*.js` that every backlog command calls first.

**Trade-offs.** Risk: high. Effort: high. Reversibility: medium. Blast radius: large.

**Rejected.** ptp is a prose plugin; `/ptp:backlog` is explicitly **unwrapped** and runs no script, by a
rule this slice is not in scope to change ("Not wrapped in `ptp-run-at-model`… wrapping it would start a
main run (and a telemetry window) for a read"). A script would be the first executable gate of its kind,
would not bind the other four commands without four more call sites, and would put a `config.json`
reader in a second place — the resolver already owns that, and duplicating it is exactly the
single-source-of-truth violation this repository's whole skill architecture exists to prevent.

---

## 5. Design

### 5.1 The gate, and where it sits

The gate is `ptp-backlog` §Read protocol step 0's existing three grounds. **This slice adds no ground
and changes no ground.** What it changes is *who states the obligation to take it, and when*.

Post-change ordering, per command:

| Command | Ordering |
|---|---|
| `/ptp:backlog` | **1. configuration gate** → 2. consult `ptp-backlog` → 3. preflight → 4. read → 5. render → 6. STOP |
| `/ptp:backlog-add` | 1. `model:` parse → 1a. non-empty request → **1b. configuration gate** → 2. branch guard → 3. main run → 4. read/compose/write |
| `/ptp:backlog-edit` | 1. `model:` parse → 1a. node id + instruction → **1b. configuration gate** → 2. branch guard → 3. main run → 4. read/resolve/write |
| `/ptp:backlog-run` | 1. `codex.mode` → 2. `rounds:` → **3a. configuration gate** → 3b. preflight verdict → 4. `parallel` → 5. branch guard |
| `/ptp:backlog-continue` | 1. classify → **2a. configuration gate** → 2b. preflight verdict → 3. target selection → branch guard |

Two ordering properties are load-bearing and stated as such:

- **The gate precedes the skill consultation, not merely the preflight.** Placing it "before the
  preflight" would leave it reachable only through the skill, which is exactly RC-1. It is the
  command's **own first action**.
- **The gate precedes the branch guard** in every writer. `backlog-run` and `backlog-continue` already
  claim this property for their aborting preconditions; `backlog-add` and `backlog-edit` gain it.

### 5.2 What a refusal renders

Unchanged from the existing rule, restated here only so the tasks can be written against it:

| Ground | Board header | Why |
|---|---|---|
| **(1) incomplete configuration** | **none** | naming a board no configuration named is the invention this slice exists to prevent |
| **(2) `mcpServerInvalid`** | shown, **with provenance** | owner and number *did* resolve, so naming them is no invention |
| **(3) colliding status-option table** | shown, **with provenance** | same |

On every ground: **no Projects tool is called**, and the legacy-`openspec/backlog.json` presence line
still renders (it is board-independent and already binds every path — that must survive the
reordering).

### 5.3 Provenance

A rendered board identity or server name carries, per value, one of:

| Value state | Provenance rendered |
|---|---|
| supplied by the project layer | that layer |
| supplied by the global layer | that layer |
| `backlog.mcpServer` unset | **this contract's fixed constant**, named as such, with **no configuration key named as its source** |
| unresolved | not rendered at all — an unsourced value has no legal rendering |

This is a **generalization of a rule the contract already has**, not a new concept: the STOP message's
`server:` label already carries exactly this discipline, including the "a configuration key SHALL NOT be
named as the source where none supplied the value" clause. The slice lifts it from one label to every
rendering position.

The layer is rendered by its **role** (`global config` / `project config`), never as a resolved absolute
filesystem path — an absolute home-directory path in command output is a gratuitous disclosure and would
also make the rendering machine-dependent.

### 5.4 The never-adopt absolute

Stated **alongside** the no-fuzzy-matching rule rather than folded into it, because the two forbid
different things and merging them would let the merged rule inherit §2.6's ambiguity:

> The resolved server name comes from **exactly two** sources: a configuration layer's
> `backlog.mcpServer`, or — when that key is unset in every layer — this contract's fixed constant.
> **There is no third source.** A server name observed in the session's tool inventory, appearing in
> this contract's own evidence or examples, named in a sibling document, or inferred from any live
> namespace is **never** an admissible resolution, and adopting one is a contract violation regardless
> of how plausible it looks or how many GitHub servers are connected.

The clause "a server the user did not name" is replaced by this positive, closed two-source formulation,
which is unambiguous in the unset case precisely because it names the constant as one of the two
sources.

### 5.5 Neutralizing the examples

- The **evidence table** keeps its observed rows — that is what makes it evidence — and gains an
  explicit non-adoptable marking tying it to §5.4.
- The **preflight record example** and the **STOP-message exemplar** stop carrying the name of a server
  that is live in this session. Those two are the rendering-position slots; they are the ones that read
  as a menu.
- The no-fuzzy-matching **rationale** may keep naming real servers — it is arguing that three plausible
  servers can be live at once, which is the argument, not a slot — but it is placed under the §5.4
  absolute so the naming reads as a hazard rather than an inventory.

### 5.6 What this slice deliberately does not touch

The layered resolver's pseudocode and its forgiving semantics; the `backlog.*` schema; any new
configuration key; the required-tool table and the preflight algorithm (slice `0047_01`); the read and
write transport fit (slices `0047_03` / `0047_04`). Nothing in this slice depends on any of them, which
is why it ships independently.

---

## 6. Assumptions

Recorded because autonomous mode took them without asking.

1. **The observed run is reproducible from repository source alone.** Justified by §2.1: both config
   layers read, and a repo-wide grep for the two board-identity keys across every `.json` returned zero
   hits. No hidden layer is postulated.
2. **"Provenance" means naming the supplying *layer*, not a full precedence trace.** The layered
   resolver already knows which layer last supplied each key; requiring an ordered trace of every layer
   considered would force a resolver change, which is explicitly out of scope.
3. **The three step-0 grounds enter the writers' *existing* refusal contracts as conditions.** The
   "exactly one refusal per command" rule (`openspec/specs/backlog-github-projects/spec.md`
   §*The read path installs every writer's refusal*) is load-bearing and survives unweakened; a second
   refusal block would be a spec violation, not a style preference.
4. **The incomplete-configuration refusal continues to render no board header.** That is the existing
   rule; this slice makes the ordering that produces it reachable rather than changing what it produces.
5. **This repository is the plugin's source of truth.** Edits target `skills/`, `commands/`,
   `openspec/specs/` here — never `~/.claude/plugins/cache/ptp/...`, which is a mirror overwritten on
   plugin update. Confirmed by the user.
6. **`backlog.mcpServer` is never named as a missing key** by the incomplete-configuration refusal. It
   is never required — unset is a valid, meaningful value — so only `projectOwner` / `projectNumber` can
   appear in a `missing` list.

---

## 7. Risks and edge cases

### Happy-path edges

| Case | Expected behaviour |
|---|---|
| All three keys unset (**the observed case**) | ground (1); names `projectOwner` and `projectNumber` only; **no header**; no Projects tool call; legacy-file line still renders |
| Owner set, number unset (partial) | ground (1); names `projectNumber` alone; no header |
| Number set in project layer, owner inherited from global | complete; proceeds; header renders **two different layers** in its provenance — the documented cross-layer half-configuration consequence, surfaced rather than hidden |
| Fully configured, board reachable | **only** visible change is that the header now carries provenance — additive |
| `mcpServer` unset, owner+number set | complete; server renders as the fixed constant with **no key named as its source** |

### Unhappy paths

| Case | Expected behaviour |
|---|---|
| `mcpServer` set-but-invalid, owner+number set | ground (2); header **shown** with provenance; server rendered as invalid-and-supplied-by-*layer*, **never** silently as `github` |
| Colliding resolved status-option table, config otherwise complete | ground (3); header shown with provenance; names `backlog.statusOptions`, the colliding name, and every status claiming it |
| Config complete, preflight `unavailable` | unchanged — gate 1 passes, gate 2 STOPs through the existing seven-label message; the header's provenance is now also present alongside it |

### Implementation risks

| Risk | Mitigation |
|---|---|
| A naive implementation adds a **second** refusal block to a writer, violating the one-refusal rule | explicit task-level constraint plus a grep assertion on the refusal heading count per file |
| Over-neutralizing the evidence table destroys the "derived from live observation" authority | A4 keeps the observed rows and changes only their framing and their position; a task-level check asserts the table still presents itself as observation |
| Provenance rendering leaks an absolute home-directory path | render the layer by role, never as a resolved path (§5.3) |
| Renumbering `commands/backlog.md`'s Steps breaks a cross-reference elsewhere | grep for step-number references into that file before and after |
| The reordering drops the board-independent legacy-file line from a refusal path | §5.2 states it survives; a scenario in the spec delta pins it |
| Editing `skills/`, `commands/` collides with sibling slices 01/03/04 planning concurrently | this slice is **planning only**; it writes nothing outside its own change folder |

---

## 8. Success criteria

Each is provable during review by reading or grepping the repository.

1. `commands/backlog.md`'s numbered `## Steps` carry a configuration gate as the **first** step, ahead
   of consulting the `ptp-backlog` skill, stating that no Projects tool is called.
2. Each of the four writer commands names all **three** step-0 grounds inside its **single existing**
   refusal contract, and each carries an aborting configuration precondition that **precedes the branch
   guard**.
3. Every surface that renders a board identity or a server name requires per-value provenance, and an
   unsourced value has no legal rendering.
4. `skills/ptp-github-projects-mcp/SKILL.md` carries a **never-adopt-an-observed-server** absolute,
   distinct from the no-fuzzy-matching rule, phrased as a closed two-source formulation.
5. No live, session-visible server name occupies a rendering-position exemplar; the evidence table is
   explicitly marked non-adoptable.
6. Exactly **one** refusal contract per writer command remains (`grep -c` on the refusal heading = 1 in
   each of the four files).
7. `npx -y openspec validate 0047_02_backlog-config-gate-enforcement --strict` passes.
8. No `backlog.*` schema change, no new configuration key, and no edit inside either resolver pseudocode
   block.

---

## 9. What feeds forward

`proposal.md` takes §3 (root cause), §4 (alternatives), §5 (design), §7 (risks), §8 (success criteria).
`design.md` takes §5 and drills into the ordering interactions and the provenance data flow.
`tasks.md` takes §5's per-file moves plus §7's mitigations as verification steps.
Spec deltas land in `backlog`, `backlog-github-projects`, and `github-projects-mcp` per §5's ownership
split: the gate's command-surface obligation and the writers' refusal grounds into
`backlog` / `backlog-github-projects`, and the never-adopt absolute plus the example neutralization into
`github-projects-mcp`.
