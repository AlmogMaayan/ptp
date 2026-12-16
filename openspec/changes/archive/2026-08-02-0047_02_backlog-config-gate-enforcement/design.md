# Design — 0047_02_backlog-config-gate-enforcement

> `proposal.md` §Design is the summary. This is the substance: the obligation chain, the ordering
> interactions, the provenance data flow, the exact edit sites, and the tradeoffs taken at each.

---

## 1. The obligation chain, before and after

### 1.1 Before

Three documents state something about the configuration gate, and none of them makes a command take it.

```
skills/ptp-backlog/SKILL.md  §Read protocol
    READ:
      0. CONFIGURATION COMPLETENESS FIRST — … REFUSE non-silently on any of THREE grounds …
      1. Run ptp-github-projects-mcp's capability preflight.
                            ▲
                            │  ordered — but only inside a pseudocode block, in a 1447-line skill
                            │
skills/ptp-github-projects-mcp/SKILL.md  §Consumer obligations
    "Two gates, in this order. … The FIRST is the configuration's own verdict:
     a consumer refuses non-silently … BEFORE it runs the preflight."
                            ▲
                            │  states the ordering, binds "a consumer", names no command's step
                            │
commands/backlog.md  §The three read exits and their two renderings
    "A fourth case is deliberately NOT in that table: the ptp-backlog read protocol's
     step-0 configuration gate, refused before any read is attempted …"
                            ▲
                            │  a NEGATIVE aside, inside a RENDERING subsection
                            │
commands/backlog.md  ## Steps
    1. Invoke / consult the ptp-backlog skill
    2. Read … and compute …
    3. Render the output sections
    4. STOP
                            ▲
                            └── the gate is NOT HERE
```

The chain has a break at the bottom. Everything above the break is correct and none of it is
self-executing. The command's own procedural surface — the only thing an executor treats as *the list of
things to do* — never mentions the gate.

The four writers have the same break, one notch worse: they each enumerate their refusal grounds, and
the enumeration is **closed-looking** — "the grounds are their owning contracts' and are cited, never
restated: … A, B, C, D" — while omitting all three step-0 grounds. A closed-looking list that omits a
ground reads as a statement that the ground does not exist.

### 1.2 After

```
commands/backlog.md  ## Steps
    1. CONFIGURATION GATE  ← new; the command's own first action
         resolve backlog.* per ptp-github-projects-mcp; take ptp-backlog §Read protocol
         step 0's three grounds; refuse non-silently on any; call NO Projects tool;
         do NOT consult the ptp-backlog skill's read protocol yet
    2. Invoke / consult the ptp-backlog skill        (was 1)
    3. Read … and compute …                          (was 2)
    4. Render the output sections                    (was 3)
    5. STOP                                          (was 4)
```

The gate is now stated in the one place that is unambiguously procedural, and it is stated **first**.
Everything above it in §1.1 stays exactly as it is — the slice adds no ground, restates no ground, and
duplicates no rule; the new step **cites** `ptp-backlog` step 0 and names the three grounds by their
names only.

---

## 2. Why "before the skill is consulted" and not "before the preflight"

The obvious weaker fix is a step reading *"resolve the configuration and refuse before running the
preflight."* It is insufficient, and the reason is the failure mode itself.

`commands/backlog.md`'s Step 1 is *"Invoke / consult the `ptp-backlog` skill"*, and Step 2 is *"Read the
backlog through the skill's read protocol."* The preflight is **inside** that read protocol (step 1 of
the `READ:` block). So a gate specified as "before the preflight" is a gate specified as *"somewhere
inside the skill's read protocol"* — which is exactly where it already is, and exactly where it did not
fire. The weaker fix would restate RC-1 in new words.

The gate must therefore be **the command's own action, taken before control enters the skill's read
protocol at all**. That is why the new step sits ahead of "consult the skill" rather than between the
consult and the read.

**Cost, taken deliberately:** the command now performs one thing the skill also describes — it resolves
the configuration and evaluates three grounds. That looks like a single-source-of-truth violation and is
not, because the command carries **no rule**: it names the three grounds and cites the skill for each
one's content, exactly as `commands/backlog-run.md` already names `ptp-codex-mode` resolution as its
precondition 1 without restating the mode table. The distinction the repository already draws is
*naming a step* versus *restating a rule*; this stays on the naming side, and the "Never restate the
skill's contract here" hard rule at the foot of `commands/backlog.md` is unchanged and still binds.

---

## 3. Ordering interactions, per command

The five commands do not share one shape, so the gate's insertion point differs and the reason differs.

### 3.1 `/ptp:backlog` — read-only, unwrapped, no branch guard

| # | Action | Note |
|---|---|---|
| **1** | **configuration gate** | new |
| 2 | consult `ptp-backlog` | was 1 |
| 3 | read via the skill's read protocol (which runs the preflight) | was 2 |
| 4 | render | was 3 |
| 5 | STOP | was 4 |

No branch guard exists here (`/ptp:backlog` holds the same exemption as `/ptp:status` and
`/ptp:version`), so the gate has nothing to precede but the skill consultation. That exemption is
**not** changed by this slice.

### 3.2 `/ptp:backlog-add` and `/ptp:backlog-edit` — the branch-cut hole

Current ordering, from both files:

| # | Action | Where it runs |
|---|---|---|
| 1 | parse `model:` override | outer session |
| 1a | require non-empty request / node id + instruction | outer session |
| 2 | **`ptp-branch-guard`** → `ptp-branch-prep` (stash → checkout base → pull → cut branch) | outer session |
| 3 | start the `ptp-run-at-model` main run | outer session |
| 4.1 | *"Read and validate the backlog store through the skill"* — **first configuration touch** | **inside the main run** |

Both files state the intent this violates. `commands/backlog-add.md`'s ordering note and
`commands/backlog-edit.md`'s say the cheap outer-session checks run before the guard *"so an invalid
token or an empty request STOPs the command before the guard evaluates or cuts any branch."*
`commands/backlog-run.md` generalizes it: *"the three aborting preconditions all precede the branch
guard, so no invalid invocation, and no invocation that provably cannot write, causes a branch to be
cut."* An incomplete `backlog.*` configuration **is** an invocation that provably cannot write, decided
from configuration alone, at zero transport cost — and it currently lands after the guard.

New ordering:

| # | Action |
|---|---|
| 1 | parse `model:` override |
| 1a | require non-empty request / node id + instruction |
| **1b** | **configuration gate — aborting, outer session** |
| 2 | `ptp-branch-guard` |
| 3 | main run |
| 4 | read / compose / write |

Placing 1b at 1b rather than at 1 is deliberate: steps 1 and 1a are pure argument parsing at literally
zero cost, and a malformed `model:` token should be reported as a malformed token, not masked by a
configuration refusal. The gate is the **cheapest non-argument** check, so it goes immediately after the
argument checks and immediately before the first side-effecting action.

The atomicity paragraph in `commands/backlog-edit.md` — which currently scopes its guarantee twice over
because *"the outer-session `ptp-branch-guard` preamble runs before the main run and may already have
stashed, pulled, and cut a feature branch"* — becomes **strictly stronger** for this ground: a
configuration refusal now leaves the worktree untouched. The paragraph's scoping is still correct for
the other grounds and is not deleted; a sentence records that the configuration ground now aborts ahead
of the guard.

### 3.3 `/ptp:backlog-run` and `/ptp:backlog-continue` — splitting a collapsed precondition

`commands/backlog-run.md` precondition 3 and `commands/backlog-continue.md` precondition 2 read, in
substance:

> *"Resolve the backlog configuration **and** evaluate the capability preflight verdict, per
> `ptp-github-projects-mcp` — that skill owns the `backlog.*` keys, the completeness verdict, the
> namespace, the preflight, its three verdicts and its STOP message."*

Two defects in one sentence:

1. **The ordering is collapsed.** "Resolve X and evaluate Y" does not say that a failing X **precludes**
   Y. The two-gates-in-this-order rule is the whole point, and it is invisible here.
2. **It points at a contract that refuses nothing.** `ptp-github-projects-mcp` owns the completeness
   *verdict* — a value, explicitly *"a verdict, not an action"* — and its own first prohibition is *"It
   must not throw or STOP."* That skill even says so: *"Because a resolver that never STOPs cannot
   itself refuse, **the refusal is a consumer's obligation**."* A precondition citing only that skill
   sends the reader to a document whose text, read alone, produces no refusal.

Split into an ordered pair:

| # | Action |
|---|---|
| **3a** / **2a** | **configuration gate** — resolve `backlog.*` per `ptp-github-projects-mcp`, take `ptp-backlog` step 0's three grounds, refuse non-silently on any, call **no** Projects tool |
| **3b** / **2b** | **capability preflight** — only reached when 3a/2a passed; apply the verdict disposition table |

`backlog-continue`'s existing "the gate precedes selection on purpose" rationale extends unchanged: a
command that provably cannot write should not select a target and thereby imply it might act. Both files
already place their preconditions before the branch guard, so no branch-cut hole exists in these two;
only the ordering and the citation change.

### 3.4 The gate's interaction with the preflight is one-directional

The gate never reads the preflight record, and the preflight never reads the gate's grounds. That
one-directionality is what makes the gate cheap and unconditional: it is decidable from configuration
alone, so it can run before any transport is touched, on every path, with no failure mode of its own.
`ptp-github-projects-mcp`'s own §Capability preflight already depends on this — *"the consumer's
`mcpServerInvalid` refusal is a **precondition of the preflight, not a branch inside it**… PREFLIGHT is
therefore only ever reached with `mcpServerInvalid: false`. That keeps this algorithm branch-free while
closing the hole."* The slice makes that stated precondition procedurally real rather than only
asserted.

**Forward-compatibility with the transport slices.** `0047_05_backlog-gh-cli-transport` replaces the
MCP transport with the `gh` CLI, rewriting the required-tool table and the preflight algorithm wholesale
(inheriting that job from the superseded `0047_01_backlog-projects-tool-shape-mismatch`). Because the
gate is strictly upstream of the preflight and shares no data with it, this slice and that one touch
disjoint text, and nothing here assumes eight tools, three tools, a subprocess, or any transport shape
at all.

The **archive order is still constrained**, and for a different reason: `0047_05` retires
`backlog.mcpServer` and the `github-projects-mcp` capability, and authors its deltas — including a
`REMOVED` of the two requirements §5.2 and §6 add here, and a `MODIFIED` of the board-identity
provenance requirement — against this slice's **post-archive** spec state. So **`0047_02` archives
first**. Concretely, `0047_05` amends exactly three limbs of this slice: the `mcpServerInvalid` ground
(three grounds become two, retiring *with* the key rather than being weakened), the server-name
provenance row (the third rendered value becomes the resolved `gh` account and host, sourced to `gh`'s
own auth state), and §*The server name has exactly two sources* (replaced by a one-source acting-identity
rule). Everything else stated here — the gate as the command's own first action, the gate before
`ptp-branch-guard`, exactly one refusal contract per writer, *a value no source supplied has no legal
rendering*, and the rendering-position discipline — is carried forward unchanged. Nothing in this slice
should be written so as to depend on `mcpServer` surviving.

---

## 4. Provenance — the data flow

### 4.1 What already exists

The layered resolver walks `[global, project]` and, per key, overwrites the running value when a layer
supplies a valid one. At the end of the walk it therefore *already knows*, for each key, which layer
last supplied it — the information is produced by the algorithm and then discarded. Provenance is
**recovering a fact the resolver computes**, not adding an input. That is why this slice needs **no
resolver change and no new configuration key**.

The publication surface for the resolved **values** is the completeness verdict, whose seven fields
(`mcpServer`, `projectOwner`, `projectNumber`, `complete`, `missing`, `mcpServerInvalid`,
`statusOptionOverrides`) already travel from resolution to every consumer. Provenance is deliberately
**not** published there — see immediately below.

**Where a renderer actually gets the fact — stated, because "no resolver change" would otherwise leave
it unsourced.** Provenance is **not** an eighth verdict field. The verdict's seven fields are a
documented seam consumers read without a presence check and without a nullity check, and widening a
published seam to carry a presentation detail *would* be a real interface change — the very thing this
slice says it is not making. Provenance rides no seam, because it never has to cross one.

The rule is instead that **the surface that resolved the configuration retains the per-key supplying
layer it necessarily observed while walking the layers, and renders from what it retained.** Two
prohibitions follow, and they are the whole of the mechanism: provenance is **never** re-derived by
re-reading configuration files at the rendering site, and **never** inferred from the value.

That is sufficient because **every surface that renders has itself resolved** — a consequence of the
gate placement, not a coincidence. Two cases, and the writers are the one worth spelling out:

- `/ptp:backlog` resolves at its own Step 1 (that *is* the gate) and renders the header at Step 4, in
  one command context.
- The **writers** gate in the **outer session** (step 1b / precondition 3a / 2a) and later spawn a main
  run, which is a different context. Nothing has to be handed across that boundary, because the main run
  **resolves again for itself**: `ptp-backlog` §Read protocol **step 0** re-resolves `backlog.*` as the
  first thing the read does, and the preflight that may render the STOP message is step 1 *of that same
  read*. So the STOP message's `server:` label is emitted by the surface that resolved moments earlier,
  not by one inheriting a value.

**The never-re-derive prohibition is therefore about reconstruction, not about resolving twice.** What
is forbidden is a surface **inferring** the source of a value that some *other* surface resolved, or
back-computing it from the value. A surface performing its own fresh resolution and reading provenance
out of that resolution is the rule being satisfied, not evaded — and the two resolutions cannot disagree
about provenance without disagreeing about the value itself, in which case the value is the bigger
problem.

So the fact is **recovered where it was produced**, on every path, which is exactly why this costs no
schema change, no new key, no verdict field, and no edit to either resolver pseudocode block.

### 4.2 The rendering rule

Per rendered value, exactly one of:

| Value state | Rendered provenance |
|---|---|
| supplied by the project layer | that layer, **by role** |
| supplied by the global layer | that layer, **by role** |
| `backlog.mcpServer` unset in every layer | **this contract's fixed constant**, with **no configuration key named as its source** |
| unresolved | **no rendering at all** — an unsourced value is not renderable |

The last row is the load-bearing one, and it is what makes the invented header impossible rather than
merely visible: `git37` had no source, so under this rule there is **no legal way to print it**.

### 4.3 Why "by role" and not by path

Rendering `~/.claude/ptp/config.json` resolved to an absolute home-directory path puts a username in
command output for no benefit and makes the rendering machine-dependent, so two users looking at the
same board get different text. The layer is rendered as `global config` / `project config`. This is a
presentation constraint only; it changes nothing about resolution.

### 4.4 Why this is a generalization, not an invention

`skills/ptp-github-projects-mcp/SKILL.md` §Per-label content rules already says, of the STOP message:

> *"`server:` carries its **source**: the configuration key that supplied it, or — when
> `backlog.mcpServer` is unset — that the name is this contract's fixed constant. A configuration key
> **SHALL NOT** be named as the source where none supplied the value."*

That is the whole provenance rule, already written, already reviewed, already scoped to exactly one
label. The slice lifts it to every rendering position. Two consequences worth stating:

- The **shape** is settled — a value plus its source, or the constant named as such — so no new
  vocabulary is introduced.
- The **prohibition** ("SHALL NOT name a key where none supplied the value") is carried up with it,
  which is what forbids rendering an unset `mcpServer` as though `backlog.mcpServer` had supplied
  `github`.

### 4.5 Interaction with the header's existing always-show rule

`commands/backlog.md` and `openspec/specs/backlog-github-projects/spec.md` already say the owner and
number are shown on **every** path past the configuration gate, failures included, and that the title
and URL render `unavailable` where no board call retrieved them. Provenance attaches to the two
configuration-sourced values (owner, number) and to the server name. It does **not** attach to title and
URL: those come from the board, not from configuration, and their existing `unavailable` rendering
already discloses that they were not obtained. Extending provenance to them would be noise.

The header is only ever reached past the gate, so by construction the owner and number always **have** a
source there — which is why "unsourced ⇒ not renderable" costs the happy path nothing.

---

## 5. The never-adopt absolute

### 5.1 The defect in the current clause

`§No fuzzy matching, ever` forbids three things, and the third is unusable:

> SHALL NOT scan the visible tools for names containing `project`; SHALL NOT substitute a
> similarly-named server; SHALL NOT **adopt a server the user did not name**.

In the unset case the user names **no** server, and the preflight's step 1 *mandates* the `github`
constant. A literal reading of clause three forbids the mandated behaviour, so every reader must narrow
it — and the only available narrowing is *"do not substitute a different server for the one that
resolved."* That narrowing is silent on the actual failure: taking a name out of the session's live tool
inventory when the configuration named none. The clause is not merely weak here; it is **structurally
unable** to cover the case, because its subject ("a server the user did not name") is the same
description as the case it must permit.

### 5.2 The replacement

A closed, positive, two-source formulation:

> The resolved server name comes from **exactly two** sources: a configuration layer's
> `backlog.mcpServer`, or — when that key is unset in every layer — this contract's fixed constant.
> **There is no third source.** A server name is never resolved *because* it was observed in the
> session's tool inventory, *because* it appears in this contract's own evidence or examples, *because*
> a sibling document names it, or *because* it was inferred from a live namespace; adopting one on any
> of those grounds is a contract violation regardless of how plausible it looks or how many GitHub
> servers are connected.

**The prohibition is over the *source*, never over the string** — and getting that backwards would
recreate RC-4 in mirror image. The fixed constant `github` **is** row 1 of the evidence table; that row
is what grounds the constant. So a rule phrased as *"a name appearing in this contract's evidence is
never admissible"* would forbid exactly the resolution the unset case mandates — the same shape as the
clause being replaced, pointing the other way. An occurrence in the table therefore confers no standing
on a name and strips none from a name the key or the constant independently supplies.

Three properties, each deliberate:

- **Positive and closed.** It enumerates what *is* allowed and declares the enumeration exhaustive, so
  the unset case is covered by naming the constant as a source rather than by carving an exception out
  of a prohibition.
- **It names the actual channels.** "Observed in the session's tool inventory" and "appearing in this
  contract's own evidence or examples" are the two channels the observed run used. A generic "do not
  guess" would not have.
- **It is stated alongside, not merged into, the fuzzy-matching rule.** Merging would produce one rule
  covering two different failure modes, and the merged rule would inherit §5.1's ambiguity. The
  fuzzy-matching rule is about *matching a name against a name*; this is about *where a name may come
  from at all*. They share a `SHALL NOT` and nothing else.

### 5.3 Why the existing rationale can keep naming real servers

The rationale — *"three plausible GitHub servers can be live in one session at once — `github`,
`mcp-github-almogmaayan`, and `mcp-github-git37` — and the cost of guessing wrong is a write to the
wrong organization's board"* — is an **argument that the hazard is real**, and it needs real names to be
that argument. Placed under the absolute, the naming reads as a hazard inventory. Placed where it is
now, adjacent to an evidence table and upstream of two filled-in exemplars, it reads as part of a
catalogue. The fix is positional and framing, not deletion.

---

## 6. Example neutralization — exactly which sites and why they differ

| Site | Lines | Contains | Disposition | Why |
|---|---|---|---|---|
| namespace-evidence table | `:337–352` | ten `configured name → observed prefix` rows, two of them live GitHub servers | **keep the rows**, add an explicit non-adoptable marking bound to §5.2 | the rule's authority is *"derived from live observation, not from documentation"*; synthetic rows would make the evidence a fiction |
| no-fuzzy-matching rationale | `:387` | three live server names | **keep**, positioned under the absolute | naming three live servers *is* the argument (§5.3) |
| **preflight record example** | `:702–703` | `"serverName": "mcp-github-almogmaayan"`, `"namespace": "mcp__mcp-github-almogmaayan__"` | **neutralize** | a **filled-in rendering of a slot an executor must fill**, populated with a session-live server |
| **STOP-message exemplar** | `:778–779` | `server: mcp-github-almogmaayan (backlog.mcpServer)`, `namespace: mcp__mcp-github-almogmaayan__` | **neutralize** | same, and it is the single most-copied block in the file |
| **the published spec's own first scenario** — `openspec/specs/github-projects-mcp/spec.md` §*The MCP tool namespace is derived by one stated rule and never guessed*, scenario *A configured server name contains only allowed characters* | `:121–122` | `mcp-github-git37` → `mcp__mcp-github-git37__` | **neutralize**, in the spec delta | a WHEN/THEN pair naming a concrete server *is* a rendering exemplar of the derivation; a rule that forbids live names in the skill's exemplars while its own spec carries one is self-exempting. The scenario keeps its subject (a hyphenated, mixed-case name), so it tests what it tested |

The distinction the table encodes: an **evidence row** says *"this name was observed to produce this
prefix"*; a **rendering exemplar** says *"here is what you print."* The first is a fact about the world;
the second is a template. A live server name is safe in the first and is a menu entry in the second.

**Two constraints on the neutralization**, both from rules the file already carries:

- The `namespace:` line in the exemplar must still show a **derived** namespace consistent with the
  `server:` line, because the exemplar's job is to demonstrate the derivation. Neutralizing means
  changing *which* name, not removing the derivation.
- The literal-namespace containment rule — *"a GitHub-Projects namespace literal appears in exactly one
  live repository file — this one"* — still binds. The neutralized exemplar keeps its `mcp__…__`
  literal inside this file; nothing moves it elsewhere and nothing is added to the README. Note the
  rule's exact subject: it forbids a *GitHub-Projects namespace literal* outside this skill, **not**
  every occurrence of the token `mcp__`. `commands/backlog.md` legitimately writes the token twice, in
  the prohibitions *"compose no `mcp__` literal"* (`:64`, `:254`), and `skills/ptp-prd/SKILL.md` names
  the unrelated `mcp__atlas-engine__engine_preflight` (`:151`). A verification grep must be read against
  that qualified invariant, or it reports the rule's own statement as a violation of the rule.

**One site is deliberately *not* neutralized:** `openspec/specs/config/spec.md`'s scenarios at
`:738,742,767,769`, which use `mcp-github-almogmaayan` and `" mcp-github-git37 "` as **configuration
values a user typed**, to exercise layer precedence and whitespace trimming. Those are inputs, not
rendering positions — nothing there is a slot an executor fills — and rewriting them would be scope
creep into a capability this slice does not otherwise touch.

---

## 7. What a refusal renders, by ground

| Ground | Board header | Server name | Projects tool call | Legacy-file line |
|---|---|---|---|---|
| (1) incomplete configuration | **none** | not rendered | none | **rendered** |
| (2) `mcpServerInvalid` | **shown, with provenance** | rendered as invalid + the layer that supplied it, **never** as `github` | none | **rendered** |
| (3) colliding status-option table | **shown, with provenance** | rendered with provenance | none | **rendered** |

Ground (1)'s no-header rule is the existing one (`commands/backlog.md` §The header's board identity and
verdict line): *"a header identifying a board no configuration named would be an invention."* Grounds
(2) and (3) show the header because owner and number **did** resolve, so naming them is no invention —
also existing text, for ground (3) explicitly.

Ground (2)'s server rendering is the interesting one, and it is where provenance earns its place: the
carve-out exists precisely because a set-but-invalid `mcpServer` **resolves to unset**, and rendering
that as the `github` constant would display the substituted server the carve-out exists to prevent.
Provenance makes the two states textually different rather than only semantically different.

**The legacy-`openspec/backlog.json` line renders on every ground.** It is a filesystem presence check,
board-independent, and `commands/backlog.md` already binds it to every path *"including the pre-read
configuration refusal, where it is appended below the refusal."* The reordering must not drop it; a spec
scenario pins it.

---

## 8. Non-obvious wiring and constraints an implementer will otherwise miss

1. **`backlog.mcpServer` is never a "missing key."** It is never required — unset is valid and
   meaningful — so a `missing` list can only ever contain `projectOwner` and/or `projectNumber`. A gate
   that lists all three is wrong.
2. **Exactly one refusal contract per writer.** The three grounds are **conditions inside** each
   command's existing `## The refusal contract — exactly one, and it names its own cause` section. A
   second refusal block is a spec violation
   (`openspec/specs/backlog-github-projects/spec.md` §*The read path installs every writer's refusal*),
   not a style preference.
3. **Do not touch either resolver pseudocode block.** `skills/ptp-github-projects-mcp/SKILL.md`'s
   §Layered resolution and §Resolving `backlog.statusOptions` are out of scope; their two prohibitions
   (never throw, never STOP) are what make the gate possible and must survive verbatim.
4. **The `/ptp:backlog` exemptions survive.** No branch guard, no `openspec validate`, no git command,
   not wrapped in `ptp-run-at-model`, takes no argument. The new step 1 is a configuration read, which
   breaches none of them.
5. **Ground (3) needs the merged table, not the overrides.** The collision is a property of the
   **resolved** table — the verdict's `statusOptionOverrides` merged onto `ptp-backlog`'s built-in
   default table — and the merge belongs to `ptp-backlog`. The gate names the ground and cites; it does
   not perform or restate the merge, and `ptp-github-projects-mcp` deliberately does not hold the
   default table.
6. **`commands/backlog.md`'s Step renumbering.** Grep for inbound references to that file's step numbers
   before and after the edit. The file's own §Output and §The three read exits reference "the read
   protocol's step-0 configuration gate" — a reference to the **skill's** step 0, which does **not**
   renumber and must not be rewritten to match the command's new numbering.
7. **The README's containment rule.** Any README sentence added for provenance describes the derivation
   and names the server without spelling an `mcp__…__` literal.
8. **This repository is the source of truth.** Every edit lands in `E:\git\AlmogMaayan\ptp\skills\`,
   `…\commands\`, `…\openspec\specs\`. `~/.claude/plugins/cache/ptp/...` is a mirror overwritten on
   plugin update and is never edited.

---

## 9. Tradeoffs taken

| Decision | Alternative | Why the chosen side |
|---|---|---|
| Gate stated in the command's steps **and** in the skill | skill only (status quo) | the skill-only form is the defect; a step that *names* the gate and cites the skill for its content is naming, not restating |
| Gate **before** consulting the skill | between consult and read | "before the preflight" resolves to "inside the skill's read protocol", which is where it already was (§2) |
| Gate at **1b** in add/edit, after argument checks | at 1, before them | argument parsing is free and a malformed `model:` token should report as such, not be masked |
| Split run/continue's precondition into an ordered pair | reword the single precondition | "resolve X and evaluate Y" cannot express "a failing X precludes Y"; the ordering is the rule |
| Provenance on **every** rendering position | STOP message only (status quo) | the invented header was rendered outside the STOP message; a rule scoped to one label cannot reach it |
| Provenance by **layer role** | by resolved path | a resolved path leaks a username and makes output machine-dependent |
| Never-adopt stated **alongside** no-fuzzy-matching | merged into it | a merged rule inherits the unset-case ambiguity being fixed (§5.2) |
| **Keep** the evidence table's observed rows | make them synthetic | the namespace rule's authority is that the table is observation (§6) |
| **Neutralize** the two rendering exemplars | keep them | they are templates, not facts, and they are the menu (§6) |
| No new config key, no resolver change | publish an explicit provenance field | the resolver already computes the fact; recovering it costs nothing and changes no schema (§4.1) |
