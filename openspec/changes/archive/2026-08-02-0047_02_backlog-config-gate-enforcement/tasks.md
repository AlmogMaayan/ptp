# Tasks — 0047_02_backlog-config-gate-enforcement

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`)
> syntax for tracking. Source of truth: `brainstorm.md`, `proposal.md`, `design.md`, and `specs/` in
> this folder. `TLDR.md` is **not** an implementation input.

**Goal:** make the `backlog.*` configuration-completeness refusal procedurally reachable — a numbered
step or precondition of each of the five `/ptp:backlog*` commands' **own** surface, taken **before the
`ptp-backlog` store skill is consulted or its read protocol entered**, before any capability preflight,
before any Projects tool call, and before any branch cut — and make an unsourced board identity or
server name unrenderable.

**Read that ordering precisely; it is not "before everything".** Each command keeps, ahead of the gate,
the local checks it already runs that touch neither the board nor the worktree — argument parsing and
argument-validity checks in all five, plus `backlog-run`'s `codex.mode` resolution and `rounds:` parse
and `backlog-continue`'s invocation classification. Those are retained in place, so a malformed
`model:` token still reports as a malformed token rather than being masked by a configuration refusal.
The gate goes **immediately after the last of them and immediately before the first action that reaches
the store, the transport, or the worktree**.

**Architecture:** prose only. Two skills gain rules
(`skills/ptp-github-projects-mcp/SKILL.md`, `skills/ptp-backlog/SKILL.md`); five command files gain an
ordered gate and, for the four writers, three grounds inside their **existing single** refusal contract;
`README.md` documents the provenance. Three spec deltas in this folder record the contract and are
synced by `/ptp:archive`, not by these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework** — ptp is prose
plus a few workflow scripts — so every task's verification cycle is a `grep` / `Read` assertion, and
task 12 runs the whole set plus `openspec validate --strict`. Run every command from the repository
root, `E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only
  `E:\git\AlmogMaayan\ptp\{skills,commands,openspec/specs}\…` and `E:\git\AlmogMaayan\ptp\README.md`.
  **Never** edit `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Prose only.** No JavaScript, no workflow script, no MCP configuration edit, no executable gate.
- **Add no refusal ground.** The three grounds are `skills/ptp-backlog/SKILL.md` §Read protocol step 0's
  existing three: an **incomplete `backlog.*` configuration** (the missing keys), an **invalid
  `backlog.mcpServer`** (`mcpServerInvalid`), and a **colliding resolved status-option table**. Name
  them; never restate their content.
- **`backlog.mcpServer` is never a missing key.** Unset is valid and meaningful, so a `missing` list can
  only ever contain `backlog.projectOwner` and/or `backlog.projectNumber`.
- **Exactly one refusal contract per writer command.** The three grounds enter each writer's existing
  `## The refusal contract — exactly one, and it names its own cause` section as **conditions**. Adding
  a second refusal block violates `openspec/specs/backlog-github-projects/spec.md` §*The read path
  installs every writer's refusal*.
- **Do not edit either layered-resolver pseudocode block** in
  `skills/ptp-github-projects-mcp/SKILL.md` (§Layered resolution, §Resolving `backlog.statusOptions`).
  Their two prohibitions — never throw, never STOP — are what make the gate possible.
- **No new configuration key and no `backlog.*` schema change.**
- **Do not touch the required-tool table or the `PREFLIGHT(...)` algorithm** — those belong to slice
  `0047_05_backlog-gh-cli-transport`, planned concurrently, which replaces the MCP transport outright.
- **Do not write into any sibling change folder.** The live siblings are
  `openspec/changes/0047_05_backlog-gh-cli-transport`, `…/0047_06_backlog-gh-read-path`, and
  `…/0047_07_backlog-gh-write-path`, each under concurrent review; `openspec/changes/0047_01_…`
  holds a read-only `analysis.md` that is an **input** to this slice and is never edited. Never write
  into `openspec/superseded/` either — it preserves the abandoned `0047_01` / `0047_03` / `0047_04`
  plans.
- **Do not write `backlog.mcpServer` out of existence, and do not anticipate its removal.**
  `0047_05` retires the key and amends three limbs of this slice **after** this slice archives. Write
  every rule against the transport that exists **today**.
- **Provenance renders a layer by role** — `global config` / `project config` — **never** as a resolved
  absolute filesystem path.
- **The literal-namespace containment rule still binds:** a GitHub-Projects `mcp__…__` literal appears
  in exactly one live **executable-prose** file — `skills/ptp-github-projects-mcp/SKILL.md` — where the
  domain is `skills/`, `commands/`, and `README.md`. Published `openspec/specs/` files are **outside**
  that domain and are not breaches: `openspec/specs/github-projects-mcp/spec.md` necessarily quotes
  derived namespaces to make the derivation rule testable, and already does. Nothing added to
  `README.md` or any command may spell one. **Read the invariant with its qualifier** — it forbids a
  *GitHub-Projects namespace literal* elsewhere, not every occurrence of the token `mcp__`. Two
  occurrences outside that skill are legitimate today and must survive:
  `commands/backlog.md:64` and `:254`, which are the prohibitions *"compose no `mcp__` literal"*
  themselves, and `skills/ptp-prd/SKILL.md:151`, which names the unrelated
  `mcp__atlas-engine__engine_preflight`. A bare `grep -rn "mcp__"` therefore has three expected hits
  outside the transport skill; deleting them to make a grep quiet would delete the rule.

---

### Task 1: The never-adopt-an-observed-server absolute

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` — §*No fuzzy matching, ever* (around `:380–388`)

**Interfaces:**
- Consumes: nothing.
- Produces: a named section every later task and both other skills cite — refer to it as
  **§*The server name has exactly two sources*** in subsequent cross-references.

- [x] **Step 1: Read the current rule and record the defect it carries**

Read `skills/ptp-github-projects-mcp/SKILL.md` §*No fuzzy matching, ever*. Confirm its third clause
reads "SHALL NOT adopt a server the user did not name", and that this clause is unusable in the unset
case because the preflight's step 1 *mandates* the `github` constant when the user names no server —
see `design.md` §5.1.

- [x] **Step 2: Add a new section immediately after §*No fuzzy matching, ever***

Insert a new `###`-level section titled **`The server name has exactly two sources`** carrying, in
substance:

> The resolved server name comes from **exactly two** sources: a configuration layer's
> `backlog.mcpServer`, or — when that key is unset in **every** layer — this contract's fixed constant.
> **There is no third source.** A server name is **never** resolved **because** it was observed in the
> session's tool inventory, **because** it appears in this contract's own evidence table or examples,
> **because** a sibling document names it, or **because** it was inferred from a live `mcp__…__`
> namespace. Adopting one on any of those grounds is a contract violation regardless of how plausible
> the name looks, how many GitHub servers are connected, or whether the adopted server would in fact
> answer.
>
> **The test is the *source* of the resolution, never whether the resulting string also appears
> somewhere in this contract.** The fixed constant `github` **is** row 1 of the evidence table — that
> row is what grounds it — so a rule phrased over mere appearance would forbid the very resolution the
> unset case mandates, which is the defect being fixed, pointed the other way. An occurrence in the
> table or an example confers **no** standing on a name and strips **none** from a name the key or the
> constant independently supplies.

**Get this phrasing exactly right — it is the whole task.** Writing the prohibition over *appearance*
rather than over *source* reproduces RC-4 in mirror image and silently reopens the hole. Before moving
on, test the draft against the unset case: with no layer setting `backlog.mcpServer`, the draft must
plainly **permit** resolving to `github` while `github` sits in the evidence table.

State explicitly that this is **stated alongside, not merged into**, the no-fuzzy-matching rule, and
why: fuzzy matching is about *matching a name against a name*, this is about *where a name may come from
at all*, and merging them would let the merged rule inherit the unset-case ambiguity being fixed.

- [x] **Step 3: Replace the self-undermining clause in §*No fuzzy matching, ever***

Rewrite that section's third prohibition so it no longer reads "adopt a server the user did not name".
Replace it with a cross-reference to the new section — the resolution's admissible sources are closed
there — and keep the first two prohibitions (no scanning for names containing `project`; no substituting
a similarly-named server) **verbatim**.

- [x] **Step 3b: Repair the SECOND live instance of the banned phrasing**

The phrase does not occur only in §*No fuzzy matching, ever*. §*The two prohibitions* restates it in its
cross-reference (`skills/ptp-github-projects-mcp/SKILL.md:284`):

> *"**"Never a substituted server" has two teeth, and both bind.** The obvious one is the preflight's:
> never adopt a similarly-named server **the user did not name** (see [No fuzzy matching, ever](…))."*

Rewrite that limb so it no longer turns on "the user did not name" — the preflight tooth is *the server
name has exactly two sources, and observation is not one of them* — and repoint its cross-reference at
the new section. Change **only** that limb: the second tooth (the set-but-invalid `mcpServer` fall-
through) and the paragraph's structure are untouched, and this is **not** an edit to either resolver
pseudocode block.

- [x] **Step 4: Verify the clause is gone everywhere and the absolute is present**

Run:

```bash
grep -rn "did not name" --include=*.md skills commands README.md
grep -n "exactly two sources" skills/ptp-github-projects-mcp/SKILL.md
grep -n "SHALL NOT scan the visible tools\|names containing" skills/ptp-github-projects-mcp/SKILL.md
```

The phrasing has **four** live occurrences, cleared by two different tasks:
`skills/ptp-github-projects-mcp/SKILL.md:284` and `:384` (this task's steps 3b and 3), and
`README.md:413` and `:431` (**Task 11 step 0**). The grep is therefore run **repository-wide across
`skills`, `commands`, and `README.md`, not over one file**, and its expectation is **staged**:

- **at the end of this task** — exactly two hits remain, both in `README.md`, and **no hit in
  `skills/` or `commands/`**;
- **at task 12** — **nothing**.

The second grep returns the new section heading plus its rule; the third still returns the retained
fuzzy-matching prohibition. Both are expected now.

- [x] **Step 5: Verify no resolver pseudocode moved**

Run `git diff --stat skills/ptp-github-projects-mcp/SKILL.md` and then
`git diff skills/ptp-github-projects-mcp/SKILL.md | grep -n "for path in \[\|sawValidServer\|overrides\[s\]"`.
Expected: the second returns **nothing** — neither pseudocode block was touched.

---

### Task 2: Neutralize the rendering-position exemplars; mark the evidence table non-adoptable

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` — the namespace-evidence table (around `:337–352`),
  the preflight-record example (around `:700–711`), the STOP-message exemplar (around `:776–789`)

**Interfaces:**
- Consumes: Task 1's §*The server name has exactly two sources*.
- Produces: a file in which no live, session-visible server name occupies a rendering slot.

- [x] **Step 1: Confirm the four sites and their dispositions**

Read `design.md` §6. The dispositions are: **keep** the evidence-table rows and the no-fuzzy-matching
rationale; **neutralize** the preflight-record example and the STOP-message exemplar.

- [x] **Step 2: Mark the evidence table non-adoptable**

Under the namespace-evidence table (the `Configured server name | Observed tool prefix` table), add a
sentence in substance:

> **These rows are observations of a derivation, never a menu of servers to adopt.** A name appearing
> here has no standing as a resolution — see §*The server name has exactly two sources*. The table
> exists to show that hyphens and case survive and that `:`, `.`, and space each become `_`, and for
> nothing else.

Do **not** delete, alter, or invent any row: the derivation rule's authority is that the table is
**observed**, which the file states in terms ("Derived from live observation, not from documentation").

- [x] **Step 3: Neutralize the preflight-record example**

In the ```jsonc``` preflight-record block, replace the `serverName` and `namespace` example values so
they no longer name a server live in this session. Use a plainly illustrative name — e.g.
`"serverName": "example-github-server"` with the derived
`"namespace": "mcp__example-github-server__"` — keeping the derivation between the two lines **visibly
consistent**, because demonstrating the derivation is the example's job.

- [x] **Step 4: Neutralize the STOP-message exemplar**

In the fenced STOP-message block, change the `server:` and `namespace:` lines the same way, keeping the
`(backlog.mcpServer)` source annotation on the `server:` line — that annotation is the per-label source
rule in action and must survive.

- [x] **Step 5: Reposition the no-fuzzy-matching rationale under the absolute**

Ensure the sentence naming three plausible live servers ("three plausible GitHub servers can be live in
one session at once …") sits **under** Task 1's new section, so its naming reads as a hazard inventory
rather than a catalogue. Do not delete it: naming three real live servers *is* its argument.

- [x] **Step 6: Verify no live server name sits in a rendering slot**

Run:

```bash
grep -n "mcp-github-git37\|mcp-github-almogmaayan" skills/ptp-github-projects-mcp/SKILL.md
grep -n "example-github-server" skills/ptp-github-projects-mcp/SKILL.md
```

Expected: the first shows hits **only** in the evidence table and in the no-fuzzy-matching rationale,
with **no hit** inside the ```jsonc``` preflight-record block or the fenced STOP-message block; the
second shows the placeholder in exactly the two neutralized blocks and **nowhere else** — the two blocks
deliberately **share one** placeholder, which the spec delta permits explicitly.

**The two-name grep is a regression check on the two names that were there, not a proof of the rule.**
The rule's actual test — see the spec delta — is that the replacement is a *self-evidently illustrative
placeholder appearing nowhere in the file outside the rendering exemplars*, which is why the second grep
exists and why
`example-github-server` (or an equally obvious placeholder) is the right choice rather than another
real-looking name. Do **not** try to verify "no server live in anyone's session": that is the rule's
**reason**, not a condition any grep can discharge.

- [x] **Step 7: Verify the containment invariant survives**

Run `grep -rn "mcp__" --include=*.md skills commands README.md`. Expected: every hit is either in
`skills/ptp-github-projects-mcp/SKILL.md` **or** one of the three pre-existing legitimate mentions —
`commands/backlog.md:64`, `commands/backlog.md:254` (the *"compose no `mcp__` literal"* prohibitions
themselves) and `skills/ptp-prd/SKILL.md:151` (`mcp__atlas-engine__engine_preflight`, a different
plugin's namespace). **No new hit appears anywhere**, and no command file or README line spells a
*GitHub-Projects* `mcp__…__` literal. Do **not** "fix" the three known hits — the invariant is about
GitHub-Projects namespace literals, and two of the three hits are the invariant's own statement.

---

### Task 3: Generalize provenance from the `server:` label to every rendering position

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` — §*Per-label content rules* and a new section near
  the preflight record

**Interfaces:**
- Consumes: Task 1's §*The server name has exactly two sources*.
- Produces: a named section commands cite — refer to it as **§*Rendered values carry their
  provenance***.

- [x] **Step 1: Read the rule being generalized**

Read §*Per-label content rules*' `server:` bullet. It already carries the whole discipline: the
configuration key that supplied the value, or — when `backlog.mcpServer` is unset — that the name is
this contract's fixed constant, with "a configuration key **SHALL NOT** be named as the source where
none supplied the value."

- [x] **Step 2: Add §*Rendered values carry their provenance***

Add a `###`-level section stating, in substance:

> Every **user-facing** surface that renders a **board identity** or a **server name** renders each
> value **with its provenance**, in exactly one of these forms:
>
> | Value state | Rendered provenance |
> |---|---|
> | supplied by the project layer | that layer, **by role** (`project config`) |
> | supplied by the global layer | that layer, **by role** (`global config`) |
> | `backlog.mcpServer` unset in every layer | **this contract's fixed constant**, with **no configuration key named as its source** |
> | unresolved | **no rendering at all** — an unsourced value has no legal rendering |
>
> The last row is the rule's teeth: a board identity or server name that no configuration layer and no
> contract constant supplied cannot be printed, so an invented one has nowhere to appear.
>
> A layer is rendered **by role**, never as a resolved absolute filesystem path — a resolved path leaks
> a username into command output and makes the rendering machine-dependent.

State that this **generalizes** the `server:` label rule rather than introducing a new one, and that it
requires **no** resolver change and **no** new configuration key: the layered resolver already
determines which layer last supplied each key while it walks the layers.

**Scope it to rendered output, explicitly.** The bound surfaces are the ones a user reads — the
board-identity header and the STOP message's `server:` label. The **preflight record is not one of
them**: it is a machine-facing seam whose field set is fixed and fully defined, and this task adds **no
eighth field** to it and does not touch its ```jsonc``` block. (The record is still covered by Task 2's
exemplar neutralization — a different obligation, which needs no carrier.) Without this scoping the rule
would demand provenance from a seam that has nowhere to put it.

Then state **where a renderer gets the fact**, so the rule is not left unsourced — see `design.md` §4.1.
In substance: the surface that resolved the configuration **retains** the per-key supplying layer it
observed while walking the layers and **renders from what it retained**. Provenance is **never**
re-derived by re-reading configuration files at the rendering site and **never** inferred from the
value. Say explicitly that provenance is **not** a field of the completeness verdict and that the
verdict's published field set is **unchanged**. **Do not add an eighth field to the verdict's `jsonc`
block**, and do not touch that block at all.

State **why it never has to travel**, in the design's terms and not in a shorter form that is false:
`/ptp:backlog` resolves and renders in one context; the **writers** gate in the **outer session** and
then spawn a main run, and that run **re-resolves for itself** at `ptp-backlog` §Read protocol step 0
before any rendering position inside it is reached — including the preflight's STOP message, which is
step 1 of that same read. So the prohibition is on **reconstruction**, not on resolving twice: a surface
performing its own resolution and reading provenance out of it satisfies the rule; a surface inferring
the source of a value some *other* surface resolved, or back-computing a source from the value, does
not. Do **not** write "the surface that takes the gate is the same surface that renders" — that is true
of `/ptp:backlog` and false of the four writers.

- [x] **Step 3: Point §*Per-label content rules* at the general rule**

Amend the `server:` bullet so it reads as an instance of §*Rendered values carry their provenance*
rather than as the only place the discipline exists. Do not weaken or delete the bullet.

- [x] **Step 4: Verify**

Run:

```bash
grep -n "provenance" skills/ptp-github-projects-mcp/SKILL.md
grep -n "no legal rendering\|unsourced" skills/ptp-github-projects-mcp/SKILL.md
grep -n "SHALL NOT.*named as the source" skills/ptp-github-projects-mcp/SKILL.md
```

Expected: the new section is present, the unsourced-is-unrenderable rule is present, and the original
"key SHALL NOT be named as the source where none supplied the value" prohibition still appears.

---

### Task 4: `/ptp:backlog` — the configuration gate as the command's first numbered Step

**Files:**
- Modify: `commands/backlog.md` — the `## Steps` block (around `:13–26`)

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces: the renumbered Steps 2–5 that Task 5 renders against.

- [x] **Step 1: Read the current Steps and confirm the gate's absence**

Read `commands/backlog.md` `## Steps`. Confirm it is four steps — consult the skill, read, render, STOP
— and that none of them is the configuration gate.

- [x] **Step 2: Insert a new Step 1 and renumber the rest**

Make the gate the command's own first action, in substance:

> 1. **Take the configuration gate — before the `ptp-backlog` skill is consulted and before any
>    Projects tool is touched.** Resolve the `backlog.*` configuration per
>    **`ptp-github-projects-mcp`** and take **`ptp-backlog`**'s *Read protocol* **step 0**, refusing
>    non-silently on any of its **three** grounds — an **incomplete `backlog.*` configuration** (naming
>    the missing keys, which are only ever `backlog.projectOwner` and/or `backlog.projectNumber`, never
>    `backlog.mcpServer`), an **invalid `backlog.mcpServer`**, and a **colliding resolved status-option
>    table**. Each ground's content is that skill's — **name the ground, do not restate the rule.**
>    **No Projects tool is called on any of the three**, and no board header is rendered on the
>    incomplete ground. This step is the command's own, taken **ahead of** step 2, precisely because a
>    gate reachable only through the skill's read protocol is a gate the read protocol's own step 1
>    (the preflight) can be reached without.

Renumber the existing steps to 2 (consult the skill), 3 (read and compute), 4 (render), 5 (STOP).

- [x] **Step 3: Reconcile the "fourth case" aside**

In §*The three read exits and their two renderings*, keep the paragraph explaining that the step-0
configuration gate is **not** a read exit, and amend it to point at the command's **new Step 1** as
where the gate is now taken. **Do not renumber the skill's step 0** — that reference is to
`ptp-backlog`'s read protocol, which does not renumber.

- [x] **Step 4: Confirm the legacy-file line still binds every path**

Read §*The legacy `openspec/backlog.json` notice*. Confirm its "emit the line whenever the path exists
… and under the pre-read configuration refusal, where it is appended below the refusal" clause is
**unchanged**. If the reordering made its wording point at a step number, update the pointer only.

- [x] **Step 5: Verify the gate is first and the exemptions survive**

Run:

```bash
sed -n '/^## Steps/,/^## Output/p' commands/backlog.md
grep -n "No branch guard\|not wrapped in\|Not wrapped in\|Takes no argument" commands/backlog.md
```

Expected: the printed Steps block opens with the configuration gate; the second command still returns
the no-branch-guard, not-wrapped, and no-argument hard rules unchanged.

- [x] **Step 6: Verify no inbound step-number reference broke**

Run `grep -rn "backlog\.md.*step\|commands/backlog\.md" --include=*.md skills commands README.md`.
Inspect each hit; expected: none refers to `commands/backlog.md` by step number.

---

### Task 5: `/ptp:backlog` — render the board identity with provenance

**Files:**
- Modify: `commands/backlog.md` — §*The header's board identity and verdict line* (around `:57–78`)

**Interfaces:**
- Consumes: Task 3's §*Rendered values carry their provenance*; Task 4's renumbered Steps.

- [x] **Step 1: Add the provenance obligation to the header rule**

Amend that section so the owner, the project number, and the server name each render **with their
provenance**, per `ptp-github-projects-mcp` §*Rendered values carry their provenance* — cited, not
restated. State that a value no configuration layer and no contract constant supplied **has no legal
rendering**, so the header can never name a board that no configuration named.

- [x] **Step 2: Keep the existing per-value origin distinctions intact**

Do **not** weaken the existing rules: owner and number are always shown on every path **past** the gate,
failures included; the incomplete-configuration refusal renders **no board header at all**; on the
colliding-status-option ground the owner and number **have** resolved and are shown. Add only that each
now carries its source.

- [x] **Step 3: State the `mcpServerInvalid` rendering explicitly**

Add that under the `mcpServerInvalid` ground the server is rendered as **invalid, together with the
layer that supplied it**, and **never** as the fixed constant — because the resolved value in that state
is unset, and printing the constant would display the substituted server the carve-out exists to
prevent.

- [x] **Step 4: Verify**

Run:

```bash
grep -n "provenance\|global config\|project config" commands/backlog.md
grep -n "no board header at all" commands/backlog.md
grep -n "mcp__" commands/backlog.md
```

Expected: provenance and the layer roles appear; the no-header rule is intact; the third returns
**exactly the two pre-existing lines** (`:64` and `:254`, both the *"compose no `mcp__` literal"*
prohibition) and **nothing new** — containment holds because this task adds no namespace literal, not
because the token is absent. Those two lines are not touched by this task.

---

### Task 6: `/ptp:backlog-add` — an aborting configuration precondition before the branch guard

**Files:**
- Modify: `commands/backlog-add.md` — §*The refusal contract* (around `:16–35`) and `## Steps`
  (around `:58–75`)

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces: the step-1b pattern Task 7 mirrors exactly.

- [x] **Step 1: Add the three grounds to the existing refusal contract**

In §*The refusal contract — exactly one, and it names its own cause*, extend the **existing** grounds
bullet — the one beginning "The grounds are their owning contracts' and are **cited, never restated**"
— with the three step-0 configuration grounds: an **incomplete `backlog.*` configuration**, an
**invalid `backlog.mcpServer`**, and a **colliding resolved status-option table**, each cited to
`ptp-backlog` §Read protocol step 0. **Add no second refusal block** — these are conditions within the
one contract.

- [x] **Step 2: Insert step 1b, before the branch guard**

In `## Steps`, after step 1a (the non-empty-request check) and **before** step 2 (the branch guard), add:

> **Step 1b — take the configuration gate (outer session, still before the branch guard).** Resolve the
> `backlog.*` configuration per **`ptp-github-projects-mcp`** and take **`ptp-backlog`**'s *Read
> protocol* **step 0**. On any of its three grounds, **STOP in the outer session**, before the branch
> guard and before any main run, naming the ground — the missing keys, `backlog.mcpServer`, or
> `backlog.statusOptions` with its colliding option name. **No Projects tool is called**, and **no
> branch is cut**: an incomplete configuration is an invocation that provably cannot write, decided from
> configuration alone at zero transport cost, so it must abort where the other aborting checks do.

- [x] **Step 3: Update the ordering note**

Amend the *Ordering note* under `## Branch safety (first step)` so it names step 1b alongside steps 1
and 1a as running before the guard.

- [x] **Step 4: Verify exactly one refusal contract survives**

Run:

```bash
grep -c "^## The refusal contract" commands/backlog-add.md
grep -n "1b\|configuration gate" commands/backlog-add.md
grep -n "statusOptions\|mcpServer" commands/backlog-add.md
```

Expected: the first prints `1`; the second shows step 1b positioned before the branch-guard step; the
third shows the two keys named as refusal grounds.

- [x] **Step 5: Verify the gate precedes the guard textually**

Read `## Steps` and confirm the step numbered 1b appears **above** the step that runs
`ptp-branch-guard`, and that the branch-guard step's own text is otherwise unchanged.

---

### Task 7: `/ptp:backlog-edit` — the same precondition, and a strengthened atomicity note

**Files:**
- Modify: `commands/backlog-edit.md` — §*The refusal contract* (around `:23–42`), `## Steps`
  (around `:93–112`), the atomicity paragraph (around `:181–189`)

**Interfaces:**
- Consumes: Task 6's step-1b pattern — mirror it, do not diverge in wording or placement.

- [x] **Step 1: Add the three grounds to the existing refusal contract**

Extend the **existing** grounds bullet in §*The refusal contract — exactly one, and it names its own
cause* with the same three step-0 grounds, cited to `ptp-backlog` §Read protocol step 0. **Add no
second refusal block.**

- [x] **Step 2: Insert step 1b, before the branch guard**

After step 1a (the required-node-id-and-instruction check) and **before** step 2 (the branch guard), add
the same step 1b as Task 6 step 2, worded to this command's inputs.

- [x] **Step 3: Update the ordering note**

Amend the *Ordering note* under `## Branch safety (first step)` so it names step 1b alongside steps 1
and 1a.

- [x] **Step 4: Strengthen the atomicity paragraph for this ground only**

The atomicity paragraph currently scopes its guarantee twice over because the branch guard "may already
have stashed, pulled, and cut a feature branch". Add one sentence: on the **configuration** ground the
refusal now aborts **ahead of** the guard, so the worktree is genuinely untouched. **Do not delete the
existing scoping** — it remains correct for every other ground.

- [x] **Step 5: Verify**

Run:

```bash
grep -c "^## The refusal contract" commands/backlog-edit.md
grep -n "1b" commands/backlog-edit.md
grep -n "ahead of\|before the branch guard" commands/backlog-edit.md
```

Expected: the first prints `1`; step 1b sits before the branch-guard step; the atomicity sentence is
present.

---

### Task 8: `/ptp:backlog-run` — split the collapsed precondition into an ordered pair

**Files:**
- Modify: `commands/backlog-run.md` — §*The refusal contract* (around `:13–31`) and `## Preconditions`
  (around `:33–58`)

**Interfaces:**
- Consumes: Tasks 1 and 3.
- Produces: the 3a/3b split Task 9 mirrors as 2a/2b.

- [x] **Step 1: Read precondition 3 and record its two defects**

Read precondition 3. Confirm it collapses "resolve the backlog configuration **and** evaluate the
capability preflight verdict" into one step citing only `ptp-github-projects-mcp` — a contract whose own
first prohibition is "It must not throw or STOP", so read alone it refuses nothing.

- [x] **Step 2: Split it into 3a and 3b**

Replace precondition 3 with an ordered pair:

> 3a. **Take the configuration gate.** Resolve the `backlog.*` configuration per
>     **`ptp-github-projects-mcp`** and take **`ptp-backlog`**'s *Read protocol* **step 0**, refusing
>     non-silently on any of its three grounds. **No Projects tool is called.** This precedes 3b
>     absolutely: the resolver never STOPs, so the refusal is this command's obligation, and running the
>     preflight under an invalid `backlog.mcpServer` would derive the official server's namespace for a
>     user who named a different one.
>
> 3b. **Evaluate the capability preflight verdict**, per **`ptp-github-projects-mcp`**, applying the
>     verdict disposition table the **`ptp-backlog-run`** skill owns — reached **only** when 3a passed.

Keep the existing "resolved once per invocation, never per epic" clause on 3b.

- [x] **Step 3: Update the aborting-precondition count sentence**

The sentence "Steps 1, 2, and 3 are the **three** aborting preconditions and **all three precede the
branch guard**" must stay arithmetically true after the split. Reword it to cover 1, 2, 3a, and 3b
without changing its claim that all of them precede the branch guard.

- [x] **Step 4: Add the three grounds to the existing refusal contract**

Extend the **existing** grounds bullet in §*The refusal contract* with the three step-0 grounds, cited
to `ptp-backlog` §Read protocol step 0. **Add no second refusal block.**

- [x] **Step 5: Repoint the in-file precondition cross-reference the split invalidates**

That same grounds bullet cites the preflight verdicts as **"(precondition 3 below)"**
(`commands/backlog-run.md:22`). Splitting precondition 3 makes that pointer ambiguous, so repoint it at
the limb it actually means — the preflight verdicts are **3b**. Repoint **only** the pointer; the
citation and the wording around it are otherwise unchanged. Grep the whole file for any other
`precondition 3` reference before finishing, and repoint each to the correct limb.

- [x] **Step 6: Verify**

Run:

```bash
grep -c "^## The refusal contract" commands/backlog-run.md
grep -n "3a\.\|3b\." commands/backlog-run.md
grep -n "aborting precondition" commands/backlog-run.md
grep -n "precondition 3" commands/backlog-run.md
```

Expected: the first prints `1`; 3a and 3b are both present and ordered; the aborting-precondition
sentence is arithmetically consistent; the fourth returns **nothing** — no stale `precondition 3`
pointer survives.

---

### Task 9: `/ptp:backlog-continue` — the same split

**Files:**
- Modify: `commands/backlog-continue.md` — §*The refusal contract* (around `:26–44`) and
  `## Preconditions` (around `:56–74`)

**Interfaces:**
- Consumes: Task 8's 3a/3b split — mirror it as 2a/2b.

- [x] **Step 1: Split precondition 2 into 2a and 2b**

Replace precondition 2 with the ordered pair, worded exactly as Task 8 step 2 but numbered 2a/2b, and
keep the existing rationale sentence — "the gate precedes selection on purpose: a command that provably
cannot write should not select a target and thereby imply it might act" — which now covers the
configuration gate as well as the preflight.

- [x] **Step 2: Update the aborting-precondition count sentence**

"All three are aborting preconditions and **all three precede the branch guard**" must stay
arithmetically true after the split. Reword to cover 1, 2a, 2b, and 3 without changing the claim.

- [x] **Step 3: Add the three grounds to the existing refusal contract**

Extend the **existing** grounds bullet with the three step-0 grounds, cited to `ptp-backlog` §Read
protocol step 0. **Add no second refusal block.**

- [x] **Step 4: Repoint the in-file precondition cross-reference the split invalidates**

That same grounds bullet cites the preflight verdicts as **"(precondition 2 below)"**
(`commands/backlog-continue.md:35`). Repoint it at **2b**, the preflight limb — the pointer only, with
the surrounding citation unchanged. Grep the file for any other `precondition 2` reference and repoint
each to the correct limb. (This mirrors Task 8 step 5; the two files carry the same defect.)

- [x] **Step 5: Verify**

Run:

```bash
grep -c "^## The refusal contract" commands/backlog-continue.md
grep -n "2a\.\|2b\." commands/backlog-continue.md
grep -n "aborting precondition" commands/backlog-continue.md
grep -n "precondition 2" commands/backlog-continue.md
```

Expected: the first prints `1`; 2a and 2b are present and ordered; the count sentence is consistent; the
fourth returns **nothing** — no stale `precondition 2` pointer survives.

---

### Task 10: `ptp-backlog` — record that step 0 is discharged by the command's own step, before it reaches the store

**Files:**
- Modify: `skills/ptp-backlog/SKILL.md` — §*Why the completeness verdict is step 0 and not part of the
  preflight* (around `:608–615`)

**Interfaces:**
- Consumes: Tasks 4, 6, 7, 8, 9.

- [x] **Step 1: Add the discharge note**

Append to that section, in substance:

> **Step 0 is discharged by the consuming command's own numbered step or precondition, not by this
> pseudocode alone.** A gate stated only here is reachable only by a reader who has already entered this
> read protocol — and the read protocol's own step 1 is the preflight, so "before the preflight" and
> "inside this protocol" are the same place. Every `/ptp:backlog*` command therefore takes this gate as a
> **step or precondition of its own**, ahead of consulting this skill and ahead of its branch guard, and
> names the three grounds without restating them. **The ordering claim is exact:** the gate is the first
> action that reaches the **store**, the **transport**, or the **worktree** — a command's own local
> argument, mode and posture checks keep their existing position ahead of it, so a malformed override
> token is still reported as a malformed token rather than masked by a configuration refusal. This
> paragraph records the obligation; it adds no ground and changes none.

**Do not write "first action" or "first non-argument action" here.** Both are false of `backlog-run`
(which resolves `codex.mode` and parses `rounds:` first) and of `backlog-continue` (which classifies the
invocation first), and this paragraph is the one place a reader will take as the general rule.

- [x] **Step 2: Do not renumber the `READ:` pseudocode**

Leave the `READ:` block's step numbering exactly as it is. Every command cites "step 0"; renumbering
would break five citations.

- [x] **Step 3: Verify**

Run:

```bash
grep -n "discharged by the consuming command" skills/ptp-backlog/SKILL.md
sed -n '/^READ:/,/^  6\./p' skills/ptp-backlog/SKILL.md
```

Expected: the note is present; the `READ:` block still runs `0.` through `6.` unchanged.

---

### Task 11: README — document the gate and the provenance

**Files:**
- Modify: `README.md` — the `backlog.mcpServer` / `backlog.projectOwner` / `backlog.projectNumber`
  section (around `:382–430`) and the `/ptp:backlog` command description (around `:861`)

**Interfaces:**
- Consumes: Tasks 1–10.

- [x] **Step 0: Clear the banned "did not name" phrasing from the README**

The README carries the phrasing twice, and the spec delta says it **SHALL NOT be used**:

- `README.md:413` — *"ptp never warns-and-continues, never **substitutes a server you did not name**,
  and never writes a local backlog file in place of the configured board."*
- `README.md:431` — *"ptp probes only the server you named, never scans for similarly-named servers,
  and **never adopts one you did not name**."*

Reword both onto the two-source formulation, describing it rather than citing a skill section by name
(the README does not cross-reference skill headings): the server name comes from your
`backlog.mcpServer` or, when you set it nowhere, from ptp's own fixed constant — and from **nothing
else**, a server merely visible in the session never being adopted. `:413`'s *substitution* clause may
survive if reworded over **the server that resolved** rather than over one you did not name. **Containment
still binds: name no `mcp__…__` literal.**

- [x] **Step 1: Document the gate in the configuration section**

Add, in substance: an incomplete `backlog.*` configuration is refused **before** any backlog command
touches a Projects tool and **before** any writer cuts a feature branch; only `backlog.projectOwner` and
`backlog.projectNumber` can be reported missing, `backlog.mcpServer` being never required.

- [x] **Step 2: Document the provenance in the `/ptp:backlog` description**

Add that the header names **where each value came from** — which configuration layer supplied it, or
that the server name is the fixed constant because `backlog.mcpServer` is unset — and that a value no
layer and no constant supplied is not rendered at all.

- [x] **Step 3: Verify containment**

Run `grep -n "mcp__" README.md`. Expected: **nothing**. The README describes the derivation and names
the server without spelling a namespace literal.

- [x] **Step 4: Verify no version-history row was touched**

Run `git diff README.md | grep -n "^\+|.*0\.2\."`. Expected: **nothing** — the version-history table is
not this slice's to edit.

---

### Task 12: Final verification against the success criteria

**Files:**
- Read only: every file touched by tasks 1–11, plus this folder's `specs/`

- [x] **Step 1: Criterion 1 — the gate is `/ptp:backlog`'s first step**

Run `sed -n '/^## Steps/,/^## Output/p' commands/backlog.md`. Expected: step 1 is the configuration
gate, stating that no Projects tool is called, and it precedes "consult the `ptp-backlog` skill".

- [x] **Step 2: Criterion 2 — all four writers, three grounds, gate before the guard**

Run:

```bash
for f in backlog-add backlog-edit backlog-run backlog-continue; do
  echo "== $f"; grep -c "^## The refusal contract" commands/$f.md
  grep -n "statusOptions" commands/$f.md
done
```

Expected: each file prints `1` for the refusal-contract count and shows `backlog.statusOptions` named as
a ground. Then read each file's step/precondition list and confirm the configuration gate precedes the
branch guard in all four.

- [x] **Step 3: Criterion 3 — provenance is mandatory**

Run `grep -n "provenance" skills/ptp-github-projects-mcp/SKILL.md commands/backlog.md README.md`.
Expected: hits in all three, including the unsourced-is-unrenderable rule in the skill.

- [x] **Step 4: Criterion 4 — the never-adopt absolute exists and is distinct**

Run `grep -n "exactly two sources" skills/ptp-github-projects-mcp/SKILL.md` and confirm the section is
separate from §*No fuzzy matching, ever*, which still carries its own two retained prohibitions.

Then run `grep -rn "did not name" --include=*.md skills commands README.md`. Expected **now**:
**nothing** — all four occurrences (tasks 1 and 11) are cleared.

Finally, re-test the new absolute against the case that broke: with `backlog.mcpServer` unset in every
layer, the section as written must plainly **permit** resolving to the fixed constant even though that
constant is a row of the evidence table. If it reads as forbidding it, the phrasing went over the
**string** instead of over the **source** and must be rewritten before this task can pass.

- [x] **Step 5: Criterion 5 — no live server name in a rendering slot**

Run `grep -n "mcp-github-git37\|mcp-github-almogmaayan" skills/ptp-github-projects-mcp/SKILL.md`.
Expected: hits only in the evidence table and the no-fuzzy-matching rationale; none in the
preflight-record block or the STOP-message block. Then confirm the two neutralized blocks carry a
**self-evidently illustrative placeholder that appears nowhere else in the file** — the criterion the
spec delta actually states — rather than merely a different real-looking name. Confirm the evidence
table carries its non-adoptable marking.

- [x] **Step 6: Criterion 6 — exactly one refusal contract per writer**

Covered by step 2; re-confirm all four printed `1`.

- [x] **Step 7: Criterion 7 — validation**

Run:

```bash
npx -y openspec validate 0047_02_backlog-config-gate-enforcement --strict
```

Expected: passes with no errors.

- [x] **Step 8: Criterion 8 — no schema change, no resolver edit**

Run:

```bash
git diff skills/ptp-github-projects-mcp/SKILL.md | grep -n "for path in \[\|sawValidServer\|sawInvalidServer\|overrides\[s\]\|jsonPath"
git diff --stat
```

Expected: the first returns **nothing**; the second lists **exactly** `README.md`, the five
`commands/backlog*` files, and the two skills — no `plugin.json`, no `marketplace.json`, and no
`workflows/*.js`.

**`git diff` cannot see this change folder, and that is not a failure.** `/openspec/` is listed in
`.gitignore` (`.gitignore:24`), so **no** `openspec/` path — not this folder, not `openspec/specs/`,
not a sibling change folder — ever appears in `git diff --stat` or `git status`. Do not read its
absence as evidence that the spec deltas are missing, and do not use git to prove the sibling folders
were untouched. Verify that separately:

```bash
ls openspec/changes/0047_05_backlog-gh-cli-transport openspec/changes/0047_06_backlog-gh-read-path \
   openspec/changes/0047_07_backlog-gh-write-path openspec/changes/0047_01_backlog-projects-tool-shape-mismatch
```

Expected: each still holds exactly the files it held before this task started, `0047_01` still holding
only its read-only `analysis.md`.

- [x] **Step 9: Confirm nothing was committed**

Run `git status --short` and `git log --oneline -1`. Expected: the working tree shows the edits as
**uncommitted**, and `HEAD` is unchanged from where the task started. **Never commit.**
