# Tasks — `0047_05_backlog-gh-cli-transport`

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`)
> syntax for tracking. Source of truth: `brainstorm.md`, `proposal.md`, `design.md`, and `specs/` in
> this folder. `TLDR.md` is **not** an implementation input.

**Goal:** replace ptp's GitHub-Projects MCP transport contract with a `gh` CLI one — a new `gh`-named
transport skill carrying a four-stage capability preflight, a reshaped preflight record, a self-naming
repair ladder, and a shell-invocation contract — while retiring `backlog.mcpServer` and amending exactly
three of `0047_02_backlog-config-gate-enforcement`'s `mcpServer`-specific artifacts.

**Architecture:** prose only. One skill is created (`skills/ptp-github-projects-gh/SKILL.md`) and one is
deleted (`skills/ptp-github-projects-mcp/SKILL.md`); two other skills, six command files, and `README.md`
are re-pointed; five spec deltas in this folder record the contract and are synced by `/ptp:archive`, not
by these tasks.

**Tech Stack:** Markdown prose contracts. **This repository ships no test framework** — ptp is prose plus
a few workflow scripts — so every task's verification cycle is a `grep` / `Read` assertion, and Task 14
runs the whole set plus `openspec validate --strict`. Run every command from the repository root,
`E:\git\AlmogMaayan\ptp`.

## Global Constraints

Every task's requirements implicitly include all of these.

- **This repository is the plugin's source of truth.** Edit only
  `E:\git\AlmogMaayan\ptp\{skills,commands,openspec/specs}\…` and `E:\git\AlmogMaayan\ptp\README.md`.
  **Never** edit `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.** No task ends in a commit.
- **Prose only.** No JavaScript, no workflow script, no MCP configuration edit, no executable gate.
- **Never run a `gh` command that writes.** Prohibited in every task: `item-create`, `item-edit`,
  `item-add`, `item-archive`, `item-delete`, `field-create`, `field-delete`, `create`, `edit`, `delete`,
  `close`, `copy`, `link`, `unlink`, `mark-template`, `gh auth refresh`, `gh auth login`,
  `gh auth switch`. Read-only `gh` calls (`--version`, `auth status`, `--help`, `project view`,
  `project list`, `api graphql` queries) are permitted for verification.
- **`0047_02_backlog-config-gate-enforcement` is a landed dependency and must archive first.** Preserve
  unweakened: the configuration gate as each command's **own first action**; the gate ordered **before**
  `ptp-branch-guard` in every writer; **exactly one** refusal contract per writer command; per-value
  provenance on every rendered board identity. Amend **only** the three `mcpServer`-specific limbs named
  in `design.md` §10.
- **The step-0 refusal has TWO grounds, not three:** an incomplete `backlog.*` configuration (naming the
  missing keys) and a colliding resolved status-option table. The `mcpServerInvalid` ground retires with
  the key it named.
- **`backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` are semantically
  unchanged** — same JSON paths, kinds, validity rules, layered per-key resolution, trimming, and
  defaults. Do not alter either layered-resolver pseudocode block's surviving-key semantics.
- **No new configuration key.** `backlog.mcpServer` is retired with **no replacement**.
- **No `mcp__` literal for *this transport* may survive** in any live repository file, and no live file
  may name `ptp-github-projects-mcp`. **`skills/ptp-prd/SKILL.md`'s `mcp__atlas-engine__engine_preflight`
  is explicitly out of scope** — it is an unrelated backend probe, it is load-bearing, and it must not be
  edited or deleted. Every `mcp__` sweep in these tasks excludes it.
- **Do not write into any sibling change folder** (`0047_02`, `0047_06`, `0047_07`) or into
  `openspec/superseded/`.
- **Do not edit `openspec/specs/`** — spec changes live as deltas in this change folder and are synced by
  `/ptp:archive`.
- **`README.md` changelog rows are historical** and are never rewritten; they describe what shipped at
  the time.

---

### Task 1: Create the `gh` transport skill — frontmatter, Purpose, configuration, identity

**Files:**
- Create: `skills/ptp-github-projects-gh/SKILL.md`

**Interfaces:**
- Consumes: nothing.
- Produces: the skill every later task cites by the name **`ptp-github-projects-gh`**, and two sections
  later tasks cross-reference as **§*Backlog configuration*** and **§*The acting identity***.

- [x] **Step 1: Read the contract being replaced**

Read `skills/ptp-github-projects-mcp/SKILL.md` in full. Note its five structural moves that are being
kept — the sibling-contract table in §Purpose, the layered per-key resolver, the completeness verdict,
the strict/forgiving asymmetry table, and the two prohibitions — and the ones being deleted, listed in
`design.md` §2.

- [x] **Step 2: Create the file with YAML frontmatter**

Create `skills/ptp-github-projects-gh/SKILL.md`. The frontmatter carries `name: ptp-github-projects-gh`
and a `description:` naming, in one sentence each: the `backlog.*` configuration it owns (three keys —
`projectOwner`, `projectNumber`, `statusOptions` — with `statusOptions`' three-level path and its
ownership split with `ptp-backlog`); the one-source acting identity; the enumerated-never-probed `gh`
surface; the four-stage preflight and its three verdicts (`ready` / `read-only` / `unavailable`); the
preflight record; `archiveReachable`; the six-label STOP message; and the shell-invocation contract.
State that it is a pure prose contract in the single-source-of-truth pattern of `ptp-branch-guard`,
`ptp-codex-mode`, `ptp-agent-roles`, `ptp-parallel-fanout`, and `ptp-backlog`. Do **not** carry over the
retired description's `backlog.mcpServer`, namespace, or eight-tool clauses.

- [x] **Step 3: Write `## Purpose`**

State that the skill is the single source of truth for two questions that belong together — *which
board, as which identity* and *can I actually reach it* — that it is a pure prose contract (reads no
file on its own, writes nothing, runs no git, starts nothing, changes nothing), and that consumers
**reference** it and restate no part of it. Carry the sibling-contract table forward verbatim in shape
(`ptp-branch-guard` / `ptp-codex-mode` / `ptp-agent-roles` / `ptp-parallel-fanout` / `ptp-backlog`).
State that this skill is the **reader** of the `backlog.*` keys, `ptp-config` their **writer**, and the
`README.md` §Configuration section their user-facing schema.

Add a short paragraph recording that this contract **replaces** an MCP-server contract retired by
`0047_05`, citing `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md` for why:
the eight per-verb tools matched no live server, and the consolidated shape could carry neither five of
the ten entry slots nor nine of the ten writes.

- [x] **Step 4: Write `## Backlog configuration`**

**Three** keys under one `backlog` parent. Carry forward from the retired skill, unchanged in substance:
the key table (`backlog.projectOwner`, `backlog.projectNumber`, `backlog.statusOptions`) with JSON paths,
kinds, defaults and meanings; the note that `statusOptions` is the schema's **first three-level path**;
the board-identity-is-owner-plus-number rationale (now citing `gh project`'s own `--owner` /
`<number>` arguments as the direct evidence, since they are literally the two arguments passed); both
layered-resolution pseudocode blocks with the surviving keys **only**; the four per-key properties
(per-key independence, default-applies-last, trim-the-resolved-value, never-throws); the
`statusOptions` ownership split with `ptp-backlog`; the completeness verdict; the two prohibitions; the
cross-layer half-configuration note; and the strict/forgiving table.

Changes to make while carrying them:
1. **Delete `mcpServer` entirely** from the key table, from both pseudocode blocks (including
   `sawValidServer` / `sawInvalidServer` / `mcpServerInvalid`), and from the verdict shape, which becomes
   `{ projectOwner, projectNumber, complete, missing, statusOptionOverrides }`.
2. **Delete §*The set-but-invalid `mcpServer` carve-out*** in full.
3. In §*The two prohibitions*, keep prohibition 1 (never throw or STOP) and prohibition 2 (never silently
   proceed, never a partial operation, and **never a read, creation, or write of `openspec/backlog.json`
   — the deleted legacy store**) verbatim; **delete** the "never a substituted server" limb and its two
   teeth, replacing it with a one-line cross-reference to §*The acting identity*.
4. Add a short **migration** paragraph: a `backlog.mcpServer` left in a user's config file is **not
   read** — never an error, never a warning, never removed by ptp, since `/ptp:config` writes values and
   never removes keys.

- [x] **Step 5: Write `## The acting identity`**

State the rule as an absolute, in the form given in `design.md` §8:

> The identity ptp acts as has exactly **one** source: `gh`'s own resolved active account for the
> resolved host. ptp neither selects it nor overrides it — it passes no `--hostname`, sets no `GH_HOST`,
> `GH_TOKEN`, or `GITHUB_TOKEN`, and never runs `gh auth switch`, `gh auth login`, or `gh auth refresh`.

Explain why this **replaces and strengthens** the retired two-source server-name rule: a server name was
a value ptp *chose* from a configuration key or a constant, in a session where several plausible wrong
choices were visible by name, so it needed a companion never-adopt-from-observation absolute. There is
no inventory of candidate identities to observe and no name to pick, so the identity is **read and
disclosed, never decided**.

State that the hazard is **relocated, not eliminated** — more than one account can be authenticated at
once — so the identity is a **mandatory provenance-carrying rendering position**: it appears in
`/ptp:backlog`'s header and in every failure's `account:` label, always annotated as resolved by `gh`,
never as a configured value and never as a contract constant.

Close with the rendering-position-exemplar discipline carried forward from `0047_02`: **a filled-in
example of a value a consumer must itself emit SHALL NOT be populated with a live account, owner, or
board** — placeholders only.

- [x] **Step 6: Verify**

```bash
grep -n "^## \|^name:" skills/ptp-github-projects-gh/SKILL.md
grep -c "mcpServer" skills/ptp-github-projects-gh/SKILL.md
grep -n "exactly one source\|no third\|GH_TOKEN" skills/ptp-github-projects-gh/SKILL.md
grep -n "openspec/backlog.json" skills/ptp-github-projects-gh/SKILL.md
```

Expected: the first lists `name: ptp-github-projects-gh`, `## Purpose`, `## Backlog configuration`,
`## The acting identity`; the second returns `1` (only the migration paragraph naming the retired key);
the third returns the identity absolute; the fourth returns the surviving legacy-store prohibition.

---

### Task 2: The `gh` surface and the four-stage capability preflight

**Files:**
- Modify: `skills/ptp-github-projects-gh/SKILL.md` — append two sections

**Interfaces:**
- Consumes: Task 1's §*Backlog configuration* (the resolved `projectOwner` / `projectNumber`) and
  §*The acting identity*.
- Produces: the section later tasks cite as **§*Capability preflight***, the four stage names
  `binary` / `authentication` / `scope` / `board`, the three verdicts `ready` / `read-only` /
  `unavailable`, and the five cause constants `BINARY_CAUSE`, `AUTH_CAUSE`, `SCOPE_CAUSE`,
  `BOARD_CAUSE`, `WRITE_SCOPE_CAUSE`, plus `UNKNOWN_SCOPE_CAUSE`.

- [x] **Step 1: Write `## The gh surface`**

State the rule that replaces the eight-name probe:

> A subcommand's existence is a property of the **binary**, not of the session. This contract therefore
> probes **no** subcommand, publishes **no** `present` list, and publishes **no** `missing` list.

Then **enumerate** the surface as a table — `gh --version`, `gh auth status`, `gh project view`,
`gh project field-list`, `gh project item-list`, `gh project item-create`, `gh project item-edit`,
`gh project item-archive`, `gh api graphql` — one row each naming the preflight stage or the later slice
(`0047_06_backlog-gh-read-path`, `0047_07_backlog-gh-write-path`) that uses it. State that the table is
**documentation of the surface, not a probe target**, and that a future `gh` change is one edit here.

State the version rule: `gh --version` establishes presence and **captures** the version onto the record;
**2.89.0** is named as the version every flag in this contract was verified against; a lower version is
**reported, never refused**, appearing on the `gh:` line of every failure report.

- [x] **Step 2: Write `## Capability preflight` — the stage machine**

Reproduce the `GH-PREFLIGHT(...)` pseudocode block from `design.md` §3 verbatim, including its
precondition comment (`0047_02`'s configuration gate has already run and did not refuse), its
memoization comment, and **S2's host-selection comment** — the authentication payload is keyed by host,
more than one host may carry an active entry, the entry taken is the one for the host `gh` itself would
call, and where no single such entry can be identified the stage **fails** rather than picking one,
a guessed host being a guessed identity.

Reproduce **S4's three-way outcome** exactly, and do not collapse it to two: a non-zero exit fails;
a zero exit whose stdout does not parse fails; and a zero exit that **parses but carries no usable
`.id`** also **fails**, with its own `BOARD_CAUSE`. Only a parsed payload carrying an id passes. Carry
the reason as a comment: passing on a merely parseable payload would publish a **null `projectId` under a
passing verdict**, breaking the record's *non-null exactly where the board stage passed* invariant and
leaving `0047_07` without the `--project-id` every non-draft field write requires.

- [x] **Step 3: Write the six load-bearing properties**

Reproduce `design.md` §3.1 (a)–(f) in prose: ordered-and-stops-at-the-first-failing-stage (with the
logged-out-user-told-the-board-is-unreachable argument, citing `skills/ptp-backlog/SKILL.md` §*Why the
completeness verdict is step 0 and not part of the preflight* as the same principle applied one layer
out); last-stage-reached-is-published; every stage provably non-mutating (and therefore the retired
contract's skippable-corroboration hedge is **deleted, not carried forward**); no short-circuit and no
bypass; S3 costs no call; `archiveReachable` defined on every path and an input to no branch.

For (f), state the **mechanism** and not only the property: `archiveReachable` is initialized to
`"unknown"` **in the init block**, so every early `RETURN` carries a defined value out, and the trailing
archive block only ever **upgrades** it where S4 passed. Say why in one line — every stage returns, so a
field first *assigned* after the verdict branches is assigned on **no** stopping path, leaving it
undefined under exactly the verdicts the record requires it to carry a value under. Do **not** drop the
init line while reproducing the pseudocode.

- [x] **Step 4: Write the verdict mapping**

Reproduce `design.md` §4's table. Then state, in prose, the three arguments:

1. **It is a mapping, not an invention** — `gh` states both tiers itself: `read:project` in the failing
   read command's stderr, `project` in `gh project --help`. Quote both strings verbatim.
2. **`project` is the superset**, so a token carrying both resolves `ready`.
3. **Indeterminate scope fails closed toward `read-only`** — S4 has *demonstrated* reads by reading the
   board while nothing has demonstrated writes; refusing reads would refuse a provably working
   configuration, and admitting writes would send a writer at a token that may 403 partway through an
   ordered sequence on a store with no compensating writes (cite `openspec/specs/backlog/spec.md`
   §*Writers fail-stop on the first failure and never issue a compensating write*).

State that **no fourth verdict is added** and that the two the retired contract already deleted
(`not-applicable`, `misconfigured`) stay deleted.

- [x] **Step 5: Write `### Once per invocation`**

At most once per ptp invocation, memoized in memory on the resolved `(projectOwner, projectNumber)` pair
— re-keyed from the retired server name, there being none. **Never persisted.** Carry forward the three
non-claims: not a liveness monitor; not a completeness check; **not an authorization guarantee — with
the honest refinement** that the scope stage *does* read the token's granted scopes, so the contract may
say *"the token carries the `project` scope"* but **SHALL NOT** say *"this write will be permitted"*,
repository- and organization-level project permissions not being scopes and a 403 remaining a runtime
failure of the write path.

- [x] **Step 6: Verify**

```bash
grep -n "S1 BINARY\|S2 AUTHENTICATION\|S3 TOKEN SCOPE\|S4 BOARD REACHABILITY" skills/ptp-github-projects-gh/SKILL.md
grep -n "read:project\|gh auth refresh -s project" skills/ptp-github-projects-gh/SKILL.md
grep -cn "probes no subcommand\|no.*present.*list\|not a probe target" skills/ptp-github-projects-gh/SKILL.md
grep -n "not-applicable\|misconfigured" skills/ptp-github-projects-gh/SKILL.md
```

Expected: the first returns all four stages in order; the second returns both verbatim `gh` strings; the
third is non-zero; the fourth returns only the sentence recording that both stay deleted.

---

### Task 3: The preflight record and archive reachability

**Files:**
- Modify: `skills/ptp-github-projects-gh/SKILL.md` — append two sections

**Interfaces:**
- Consumes: Task 2's stages, verdicts, and cause constants.
- Produces: the **seam** `0047_06` and `0047_07` consume — the eleven-field record, cited by later tasks
  as **§*The preflight record***; and the `archiveReachable` fact, whose field name and three literals
  (`true`, `false`, `"unknown"`) are **unchanged** from the retired contract.

- [x] **Step 1: Write `## The preflight record`**

Reproduce the JSONC block from `design.md` §5 verbatim — eleven fields, with each field's null-only
condition as an inline comment — followed by the per-verdict field table from that same section.

- [x] **Step 2: Write why each dropped field is dropped**

One short paragraph each for `serverName`, `namespace`, `present`, and `missing`, per `design.md` §5.1.
Make the two consequences explicit: the literal-namespace containment invariant retires **and is
strengthened** — no live repository file spells an MCP tool-namespace literal **for this transport** at
all, rather than exactly one being permitted to, the invariant being scoped to this transport's namespace
so an unrelated integration's literal is neither residue nor a deletion target; and `stage` replaces
`present`/`missing` and is strictly more informative, a stage naming a **layer and a repair** where a
missing-tool list named a **symptom**.

> **Describe the literal; never spell it.** This skill lives inside the swept tree, so writing the
> namespace prefix into it — even inside a sentence prohibiting it — makes the skill its own residue and
> Task 13 Step 2 / Task 14 SC2b fail forever. Say *"an MCP tool-namespace literal"*; do **not** type the
> prefix. The same rule bound the retired contract's own containment invariant and is the reason it named
> exactly one file allowed to spell one.

- [x] **Step 3: Write why `projectId` is added**

Quote `gh project item-edit --help` verbatim — *"For non-draft issues, the ID of the project is also
required, and only a single field value can be updated per invocation."* — and state the two reasons it
rides the record: `0047_07` would otherwise pay a board call per write, and a re-fetch could observe a
**different** project than the one the preflight admitted. Then state the absolute: it is a **transport
dispatch coordinate, never an entry identity**, the entry's identity remaining the board item's own node
id per `openspec/specs/backlog/spec.md` §*The entry identifier is the board item's own node id*, which
this contract does not touch.

- [x] **Step 4: Write the consumer invariants**

`scopes` is always an array; `writeScope`, `stage`, `verdict`, and `archiveReachable` are never null;
`cause` is null only under `ready`; every field has a defined value under every verdict, so the record
defines **no** "value not produced" state and no consumer is required to render one.

- [x] **Step 5: Write `## Archive reachability`**

State that the field name `archiveReachable` and its three literals `true` / `false` / `"unknown"` are
**preserved verbatim**, so `skills/ptp-backlog/SKILL.md` §*Degraded scope* needs no edit — the fact's
consumers are unchanged and only its establishment rule moves.

State the new rule, in the wording of `design.md` §6:

> Where the preflight **reached and passed S4**, `archiveReachable` carries this contract's established
> value — determinate, never `"unknown"`. `"unknown"` is reachable **only** where S4 was not reached or
> not passed.

Bind the established value **`false`** in **exactly one clearly-marked line**, with its evidence
(`gh project item-list`'s complete flag set carries no include-archived input; the `ProjectV2.items`
connection returns only non-archived items and offers no include-archived filter, `isArchived` being a
field to read on an item that came back). Mark it explicitly as **an assumption a later slice may
correct upward on positive schema evidence only**, and name
`0047_06_backlog-gh-read-path` as the single correction point. Record that first-hand re-verification
was not possible during planning because the active token lacks `read:project`.

Carry the three absolutes forward verbatim: never inferred from a result set; fails closed (never `true`
without positive schema evidence); never changes the verdict, never adds a verdict, never adds a STOP
label. Then state the named consequence: with `false`, the ready set is **withheld on every
invocation** and `/ptp:backlog-run` refuses — identical to what superseded `0047_03` had already bound,
and not a regression introduced here.

- [x] **Step 6: Verify**

```bash
grep -n "ghVersion\|writeScope\|projectId\|tokenSource" skills/ptp-github-projects-gh/SKILL.md
grep -n "serverName\|\"namespace\"\|\"present\"\|\"missing\"" skills/ptp-github-projects-gh/SKILL.md
grep -n "archiveReachable" skills/ptp-github-projects-gh/SKILL.md
grep -n "never an entry identity\|dispatch coordinate" skills/ptp-github-projects-gh/SKILL.md
```

Expected: the first returns the record's new fields; the second returns only the prose explaining why
each was dropped, never a live record field; the third returns the field, its three literals, and the
one-line binding; the fourth returns the `projectId` absolute.

---

### Task 4: The STOP message and the self-naming repair ladder

**Files:**
- Modify: `skills/ptp-github-projects-gh/SKILL.md` — append one section

**Interfaces:**
- Consumes: Task 2's stages and verdicts, Task 3's record.
- Produces: the six-label message shape `commands/backlog.md` renders, cited as **§*The STOP message***.

- [x] **Step 1: Write `## The STOP message` — the fixed shape**

State that a failed preflight is a **non-silent STOP** — never a warning-and-continue, never a fallback —
for every operation that would reach the store **and whose required tier did not pass**, and for no other
operation. Keep the qualifier explicit: under `read-only` the read tier passed, so readers proceed and
only writers stop.

Reproduce the message exemplar from `design.md` §7 verbatim, **using `<login>` / `<owner>` / `<n>`
placeholders** — never a live account, owner, or board number.

- [x] **Step 2: Write `### The label set is invariant at six`**

List the six labels in order — `stage:`, `gh:`, `account:`, `board:`, `likely cause:`, `repair:` —
followed by the **unlabeled** trailing prohibition line. State that a conforming implementation SHALL
NOT substitute its own label names and SHALL NOT reorder them. State that the retired seven-label set
lost five labels (`server:`, `namespace:`, `required:`, `found:`, `missing:`) with the MCP artifacts they
named, and gained four (`stage:`, `gh:`, `account:`, `board:`).

- [x] **Step 3: Write `### Per-label content rules`**

Per `design.md` §7: `stage:` renders the last stage reached in words; `gh:` the captured version or
*"not found on PATH"*; `account:` renders `<login> on <host>` annotated **resolved by gh** with the token
source, and **no configuration key is named as its source**; `board:` renders owner and number **each
with its configuration layer by role** (`global config` / `project config`), on every stopping branch,
because the configuration gate already established that both resolved. State that `archiveReachable`
gets **no label** — it is a record field consumers read, and adding one would breach the invariant six.

**State the not-yet-established case for `account:` explicitly**, per `design.md` §7: on a binary- or
authentication-stage stop no account and no host exist, so the label is still **present** (the set is
invariant at six) and renders *"not established — the `<stage>` stage did not pass"* with **no value** —
never an invented login, never `unavailable` standing in for one, never an authenticated-but-inactive
account borrowed from `gh`'s list. Say why in one line: the **label** is mandatory and the **value** is
not, so naming an absence discloses rather than renders, and `0047_02`'s *a value no source supplied has
no legal rendering* absolute survives unweakened. Leaving this case unstated is what forces an
implementer to invent one.

- [x] **Step 4: Write `### The repair ladder`**

Reproduce `design.md` §7's six-row table. Then state the three rules:

1. **Each stage's failure is itself the diagnosis**, so there is **no branch without a defined repair**
   and **no best-effort step whose skipping degrades a line** — which is why the retired contract's
   corroboration mechanism and its six-row conditional-repair table are **deleted wholesale** rather than
   ported.
2. **A configuration key SHALL NOT be named as the repair where no configuration change can help** —
   carried forward verbatim, now satisfied by exactly one of six rows naming one.
3. **ptp never runs `gh auth refresh`, `gh auth login`, or `gh auth switch`** — they are named as the
   *user's* action, `refresh` opening a browser consent flow and changing a credential ptp does not own.
   Note the analogue: `ptp-branch-prep` is likewise a user-facing repair.

- [x] **Step 5: Write `### STOP scoping` and `### Why never-proceed is an absolute`**

Carry both forward from the retired contract in substance: `unavailable` stops **every** operation that
would reach the store, read or write; `read-only` stops **writers only**. The never-proceed rule takes
**no exceptions and no `--force`**, because a silent fallback records a backlog locally while the user
believes their board is the record — data loss by divergence, discovered late. Concretely: no read, no
creation, and no write of `openspec/backlog.json`.

- [x] **Step 6: Verify**

```bash
grep -n "stage:\|gh:\|account:\|board:\|likely cause:\|repair:" skills/ptp-github-projects-gh/SKILL.md
grep -n "server:\|namespace:\|required:\|found:\|missing:" skills/ptp-github-projects-gh/SKILL.md
grep -n "git37\|almogmaayan\|AlmogMaayan" skills/ptp-github-projects-gh/SKILL.md
grep -n "never runs .gh auth refresh\|gh auth refresh" skills/ptp-github-projects-gh/SKILL.md
```

Expected: the first returns the six labels; the second returns **only** the sentence recording that those
five were deleted; the third returns **nothing** — no live identity in any exemplar; the fourth returns
the repair rows plus the never-runs absolute.

---

### Task 5: The shell-invocation contract and consumer obligations

**Files:**
- Modify: `skills/ptp-github-projects-gh/SKILL.md` — append two sections

**Interfaces:**
- Consumes: Task 2's `gh` surface table.
- Produces: the section `0047_06` and `0047_07` build every concrete call from, cited as
  **§*The shell-invocation contract***; and **§*Consumer obligations***, which carries the two-gate
  ordering and the per-verdict stop table.

- [x] **Step 1: Write `## The shell-invocation contract`, rules 1–3**

Per `design.md` §9.1–9.3. Rule 3 must include the runnable single-quoted-heredoc example verbatim:

```bash
body=$(cat <<'PTP_BODY'
…prose…
<!-- ptp-backlog-meta -->
{ "changeEpics": [ … ] }
<!-- /ptp-backlog-meta -->
PTP_BODY
)
gh project item-edit --id "$item" --body "$body"
```

and the three prohibitions (no PowerShell here-string; no double-quoted heredoc, which expands `$`; no
`echo -e`) and the **LF-only** rule with its reason — a surviving CR is stored on the board and then
breaks the metadata block's byte-for-byte preservation rule on the next read — citing
`ptp-workflow-cache-heal` as the same discipline already applied to cached scripts.

**Reconcile rule 3 with rule 1 explicitly**, per `design.md` §9.1, or the contract reads as forbidding
its own prescribed example: the heredoc capture is a **statement preceding the call** (the call then
passes only `"$body"`, so no substitution occurs inside it and rule 1 never engages), while the temp-file
`--body "$(cat "$f")"` **is** a call-site substitution and is the one admitted by name. Say that no other
substitution is admitted on either side of that boundary — in particular none invoking `gh`, `jq`, or
`git`.

- [x] **Step 2: Write rules 4–6 — exit codes, JSON, stderr**

Per `design.md` §9.4–9.6. Quote `gh help exit-codes` verbatim (`0` success, `1` failure, `2` cancelled,
`4` requires authentication). State the three absolutes:

- **Only `0` is success**; every non-zero exit is a failure carrying `gh`'s stderr; **no non-zero exit is
  ever read as an empty result**. The contract **SHALL NOT branch on exit `4`** to detect an
  authentication problem — the scope failures verified during planning exit **`1`** — authentication is
  decided at S2 from `gh auth status`'s JSON.
- **A zero exit whose stdout does not parse as JSON is a failure, never an empty result.** Name the
  reason: it would turn a broken call into *"the board has no entries"*, which `commands/backlog.md`
  already names *"the single worst outcome this command can produce."* `--jq` is permitted for
  **projection**, never for a decision this contract owns.
- **stdout and stderr are never merged** — `2>&1` is prohibited, it can corrupt the JSON on stdout — and
  a failure's detail is `gh`'s stderr **verbatim, untruncated and unparaphrased**, because those messages
  are self-repairing precisely by naming their own fix.

- [x] **Step 3: Write rules 7–9 — the closed prohibited-verb list, graphql, no interaction**

Per `design.md` §9.7–9.9. Enumerate the prohibited verbs as a closed list; state that `gh auth refresh`,
`gh auth login`, and `gh auth switch` are prohibited **with no exception at all and in no slice**; admit
`gh api graphql` **read-only** (a query, never a mutation; `gh api --method`/`-X` other than `GET` is
prohibited outside `0047_07`); prohibit `--web` and any call that would prompt.

- [x] **Step 4: Write `## Consumer obligations`**

**Two gates, in this order** — carried forward from the retired contract with its first gate amended:
the **first** is the configuration's own completeness verdict, refused non-silently by the consuming
command as its **own first action** and **before** its branch guard, on its **two** grounds; the
**second** is the preflight verdict table below. Cite `0047_02_backlog-config-gate-enforcement` as the
owner of the ordering and of the one-refusal-per-writer rule, and restate neither.

Reproduce the per-verdict table: `ready` → reader proceeds, writers proceed; `read-only` → reader
**proceeds**, writers **STOP**; `unavailable` → both **STOP**. Add the rule that a verdict **never** stops
an operation whose required tier passed.

State the remaining consumer obligations: take the verdict, the account, the host, `projectId`, and
`archiveReachable` **from the record** rather than re-deriving any of them; refuse **non-silently**;
never warn-and-continue, never perform a partial operation, and never read, create, or write a local
backlog file in place of the configured board, under any verdict and with no override.

- [x] **Step 5: Verify**

```bash
grep -n "PTP_BODY\|<<'" skills/ptp-github-projects-gh/SKILL.md
grep -n "2>&1\|--web\|--method" skills/ptp-github-projects-gh/SKILL.md
grep -n "exit .4.\|SHALL NOT branch" skills/ptp-github-projects-gh/SKILL.md
grep -n "Two gates, in this order" skills/ptp-github-projects-gh/SKILL.md
grep -n "^## " skills/ptp-github-projects-gh/SKILL.md
```

Expected: the first returns the heredoc example; the second returns the three prohibitions; the third
returns the never-branch-on-4 rule; the fourth returns the two-gate ordering; the fifth lists **ten**
`##` headings — Purpose, Backlog configuration, The acting identity, The gh surface, Capability
preflight, The preflight record, Archive reachability, The STOP message, The shell-invocation contract,
Consumer obligations. (The proposal's *"eight contract sections"* counts the eight **contract** sections
only — it excludes Purpose and Consumer obligations, which are framing rather than contract.)

---

### Task 6: Delete the MCP transport skill

**Files:**
- Delete: `skills/ptp-github-projects-mcp/SKILL.md` (and its now-empty directory)

**Interfaces:**
- Consumes: Tasks 1–5 (the replacement must exist first).
- Produces: the precondition every remaining task's `grep` assertions depend on.

- [x] **Step 1: Confirm the replacement is complete before deleting**

Run `grep -c "^## " skills/ptp-github-projects-gh/SKILL.md`. Expected: `10`. Do **not** proceed
if the replacement is incomplete — the deletion is what makes every later `grep` assertion meaningful.

- [x] **Step 2: Delete**

```bash
rm skills/ptp-github-projects-mcp/SKILL.md
rmdir skills/ptp-github-projects-mcp 2>/dev/null || true
```

- [x] **Step 3: Verify**

```bash
ls skills/ | grep github-projects
git status --short skills/
```

Expected: the first lists `ptp-github-projects-gh` and **not** `ptp-github-projects-mcp`; the second
shows the deletion and the addition, and **no commit** has been made.

---

### Task 7: Retire `backlog.mcpServer` from `skills/ptp-config/SKILL.md`

**Files:**
- Modify: `skills/ptp-config/SKILL.md` — the registry entry (~`:142–146`), the numbered menu row
  (~`:228`), the shared-parent clause (~`:304`), the string-kind subsection (~`:459–480`), the
  statusOptions cross-reference (~`:539`), the default-carries-meaning note (~`:608`), the
  parent-creation clause (~`:636`), and the error table (~`:700–702`, `:766`)

**Interfaces:**
- Consumes: nothing.
- Produces: a fifteen-parameter registry every later enumeration must match.

- [x] **Step 1: Read every `mcpServer` site**

```bash
grep -n "mcpServer" skills/ptp-config/SKILL.md
```

Read each hit with its surrounding context before editing. There are nine sites.

- [x] **Step 2: Delete the registry entry and the menu row**

Remove the `backlog.mcpServer` registry object (`key` / `label` / `jsonPath` / `kind` / `default`) and
its numbered menu row. **Renumber** the menu so the numbering stays contiguous, and update any total
count from sixteen to fifteen. `backlog.projectOwner`, `backlog.projectNumber`, and
`backlog.statusOptions` keep their entries unchanged.

- [x] **Step 3: Delete the string-kind subsection and the prompt-copy rule**

Remove the `backlog.mcpServer` bullet from the `kind = string` subsection and the whole *"What the
`backlog.mcpServer` prompt must say"* block (its three numbered clauses about unset meaning the official
server, naming your own server, and hand-deleting to return). The `backlog.projectOwner` bullet stays.

- [x] **Step 4: Re-point every remaining mention**

In the shared-parent clause, the `statusOptions` cross-reference, the default-carries-meaning note, the
parent-creation clause, the error table row, and the hard-rules list: replace each `backlog.mcpServer`
reference with `backlog.projectOwner` where the sentence needs a string-kind exemplar, and delete the
reference outright where it was enumerating keys. Delete the *"Never write an empty or whitespace-only
string for `backlog.mcpServer`"* hard rule. Preserve every rule about the other three keys verbatim.

- [x] **Step 4b: Re-point this file's transport citations**

This file also cites the skill by name in four places that carry **no** `mcpServer` reference and are
therefore invisible to Step 1's grep:

```bash
grep -n "ptp-github-projects-mcp" skills/ptp-config/SKILL.md
```

Replace every hit with `ptp-github-projects-gh`, and where the sentence describes what that skill
resolves, keep it accurate for the new contract (it resolves the board and the acting `gh` account —
**not** a server or a namespace).

- [x] **Step 5: Verify**

```bash
grep -n "mcpServer" skills/ptp-config/SKILL.md
grep -n "ptp-github-projects-mcp" skills/ptp-config/SKILL.md
grep -n "projectOwner\|projectNumber\|statusOptions" skills/ptp-config/SKILL.md | head -20
grep -n "sixteen\|fifteen" skills/ptp-config/SKILL.md
```

Expected: the first two return **nothing**; the third still returns every surviving key's rules; the
fourth shows no surviving "sixteen".

---

### Task 8: Retire `backlog.mcpServer` from `commands/config.md`

**Files:**
- Modify: `commands/config.md` — the front-matter `description:` (`:2`), the prose parameter list
  (`:8–15`), and the `backlog.mcpServer` hard-rule bullet (`:69–72`)

**Interfaces:**
- Consumes: Task 7's fifteen-parameter registry.
- Produces: a `commands/config.md` whose enumerations match `skills/ptp-config/SKILL.md` exactly.

- [x] **Step 1: Edit the front-matter description**

Remove `backlog.mcpServer` from the comma-separated parameter list in `description:`. Leave
`backlog.projectOwner`, `backlog.projectNumber`, and `backlog.statusOptions` in place and in order.

- [x] **Step 2: Edit the prose parameter list**

Remove `backlog.mcpServer` from the body's parenthesized enumeration and change "sixteen in all" to
"fifteen in all".

- [x] **Step 3: Delete the hard-rule bullet**

Delete the whole **Non-empty string writes for `backlog.mcpServer`** bullet, including its
unset-means-the-official-server sentence. Leave the `backlog.projectOwner`, `backlog.projectNumber`, and
`backlog.statusOptions` bullets **verbatim**.

- [x] **Step 4: Verify**

```bash
grep -n "mcpServer" commands/config.md
grep -n "sixteen\|fifteen" commands/config.md
diff <(grep -o "backlog\.[a-zA-Z]*" commands/config.md | sort -u) <(grep -o "backlog\.[a-zA-Z]*" skills/ptp-config/SKILL.md | sort -u)
```

Expected: the first returns **nothing**; the second shows only "fifteen"; the third shows **no
difference** — the two files enumerate the same `backlog.*` key set.

---

### Task 9: Re-point the four backlog skills and cut step 0 to two grounds

**Files:**
- Modify: `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`,
  `skills/ptp-backlog-write/SKILL.md` — see Step 6b
- Modify: `skills/ptp-backlog/SKILL.md` — the frontmatter `description:` (`:3`), the transport-ownership
  paragraph (`:25–27`, `:36`, `:40`), the `statusOptions` ownership note (`:301`), the precedent note
  (`:345–348`), the READ pseudocode's step 0 (`:566–582`), §*Why the completeness verdict is step 0*
  (`:608–615`), §*How the read knows* (`:669–676`), and the read-exit rendering row (`:797`)

**Interfaces:**
- Consumes: Tasks 1–5 (the skill being cited must exist).
- Produces: the two-ground step 0 every command file cites.

- [x] **Step 1: Enumerate every site**

```bash
grep -n "github-projects-mcp\|mcpServer\|namespace\|seven labels" skills/ptp-backlog/SKILL.md
```

- [x] **Step 2: Re-point every transport citation**

Replace every `ptp-github-projects-mcp` with `ptp-github-projects-gh`. In the frontmatter description and
the transport-ownership paragraph, replace *"which board, through which MCP server, under which
namespace, and whether its tools are callable"* with *"which board, as which `gh` account, and whether
the transport can reach it"*, and drop *"not the namespace rule, not the tool set"* from the
restates-none-of-it list, replacing them with *"not the `gh` surface, not the preflight ladder"*.

- [x] **Step 3: Cut step 0 from three grounds to two**

In the READ pseudocode block, delete ground `(2) mcpServerInvalid — naming backlog.mcpServer`, renumber
the surviving collision ground to `(2)`, and change "THREE grounds" to "TWO grounds" and "All three" to
"Both". **Change nothing else in the block** — the ordering, the *decidable from CONFIGURATION ALONE*
clause, the *NO Projects tool is called* line (reworded to *no `gh` command is run*), and the *This is
NOT the preflight* line all stay.

- [x] **Step 4: Fix the precedent note**

The `statusOptions` collision rule cites `mcpServerInvalid` as one of two exact-shape precedents. Rewrite
that passage so it no longer depends on a retired flag: keep the argument (a collision needs the
**resolved** table, so it cannot be decided from a key alone) and drop the `mcpServerInvalid` comparison,
or re-ground it on the completeness verdict, which survives.

- [x] **Step 5: Fix the read-exit rendering row**

The row reading *"the **full STOP message** in `ptp-github-projects-mcp`'s specified shape — its seven
labels in order"* becomes *"…in `ptp-github-projects-gh`'s specified shape — its **six** labels in
order"*.

- [x] **Step 6: Verify §*How the read knows* is untouched in substance**

`archiveReachable`'s field name and its three literals are unchanged, so this section needs **only** the
skill-name re-point. Confirm the *only `true` establishes full scope* rule, the *`false` and `"unknown"`
are treated identically* rule, and the never-infer-from-a-result-set prohibition are all still present
verbatim.

- [x] **Step 6b: Re-point the three sibling backlog skills**

`ptp-backlog` is **not** the only skill that cites the transport contract. Three more do, and none of
them is reachable from any other task:

```bash
grep -n "ptp-github-projects-mcp" skills/ptp-backlog-run/SKILL.md skills/ptp-backlog-continue/SKILL.md skills/ptp-backlog-write/SKILL.md
```

Expected hits: `ptp-backlog-run` — its frontmatter `description:` (`:3`) and `:186–187`, `:203`;
`ptp-backlog-continue` — `:180` and the delegation table row at `:527`; `ptp-backlog-write` — its
frontmatter `description:` (`:3`) and `:28`, `:362`, `:752`.

Two edits per hit, not one:

1. Replace `ptp-github-projects-mcp` with `ptp-github-projects-gh` — **including inside each
   frontmatter `description:` string**, which a body-only sweep misses.
2. Where the sentence names **what** that skill owns, replace *the tool namespace* with *the acting
   identity and the `gh` surface*. A rename alone would leave these skills delegating a fact the new
   contract does not define. Specifically: `ptp-backlog-run:187` (*"the namespace, the preflight
   algorithm, its three verdicts"*), `ptp-backlog-continue:527` and `ptp-backlog-write:28` (*"the tool
   namespace"* in each delegation-table row), and both frontmatter descriptions.

Change **nothing else** in these three files — not the verdict names, not the disposition tables, not
`ptp-backlog-write`'s `archiveReachable` consumer rule at `:362`, whose field name and literals are
preserved by this change precisely so it needs no edit.

- [x] **Step 7: Verify**

```bash
grep -n "github-projects-mcp\|mcpServer\|seven labels\|THREE grounds" skills/ptp-backlog/SKILL.md
grep -n "TWO grounds\|six labels\|ptp-github-projects-gh" skills/ptp-backlog/SKILL.md
grep -n "archiveReachable\|only .true. establishes" skills/ptp-backlog/SKILL.md
grep -rn "github-projects-mcp\|tool namespace" skills/ptp-backlog-run/SKILL.md skills/ptp-backlog-continue/SKILL.md skills/ptp-backlog-write/SKILL.md
grep -n "archiveReachable" skills/ptp-backlog-write/SKILL.md
```

Expected: the first returns **nothing**; the second returns the amended sites; the third still returns
the unchanged archive-reachability consumer rules; the fourth returns **nothing**; the fifth still
returns `ptp-backlog-write`'s unchanged consumer rule.

---

### Task 10: Re-point `commands/backlog.md` — two grounds, account/host header

**Files:**
- Modify: `commands/backlog.md` — the front-matter `description:` (`:2`), the intro (`:6–11`), Step 1
  (`:15–22`), the header verdict-line rules (`:56–78`), the read-exits table (`:160–177`), and the hard
  rules (`:251–254`)

**Interfaces:**
- Consumes: Task 9's two-ground step 0 and Tasks 1–5's contract sections.
- Produces: the rendering rules the four writers' refusal contracts refer to.

- [x] **Step 1: Re-point every citation**

Replace every `ptp-github-projects-mcp` with `ptp-github-projects-gh`, in the front-matter description,
the intro, Step 1, and the hard rules. In the description and intro, replace *"the board coordinates, the
namespace and the capability preflight"* with *"the board coordinates, the acting `gh` account and the
capability preflight"*.

- [x] **Step 2: Rewrite the preflight verdict line's rule**

The bullet currently reads *"Take the **verdict** and the **namespace** from the preflight record;
**compose no `mcp__` literal** of your own."* It becomes: take the **verdict**, the **account**, and the
**host** from the preflight record; render the account annotated as **resolved by `gh`**, with **no
configuration key named as its source**; derive none of them.

- [x] **Step 3: Cut the pre-read refusal to two grounds**

In §*The three read exits and their two renderings*, the paragraph naming the step-0 gate's **three**
grounds becomes **two** — an incomplete `backlog.*` configuration (the missing keys) and a colliding
resolved status-option table. Delete the *"an **invalid `backlog.mcpServer`**"* limb. Retitle the
surrounding heading only if it names a count; the "three read exits" count is about **exits**, not
grounds, and is unchanged.

- [x] **Step 4: Amend the header's board-identity rule**

The rule listing which parts of the board identity resolve from configuration currently names owner and
project number. Add the **account and host** as a third rendered value whose provenance is `gh`'s own
auth state — never a configuration layer, never a contract constant — leaving the owner and
project-number provenance rules **verbatim**. Include the **not-established** case: where the preflight
stopped before authentication passed, the header discloses that the acting identity was not established
and names the stage, and renders **no** account, host, or placeholder in its place. Delete the sentence covering the
colliding-status-option-table ground's interaction with the retired `mcpServerInvalid` ground if one
exists; keep the collision ground's own rule.

- [x] **Step 5: Fix the failed-preflight rendering row**

*"its seven labels in order"* becomes *"its **six** labels in order"*.

- [x] **Step 6: Drop the namespace-containment hard rule**

The final hard rule ends *"the namespace, the tool set, the preflight and its STOP message once, in
`ptp-github-projects-mcp`. **Compose no `mcp__` literal.**"* It becomes *"the acting identity, the `gh`
surface, the preflight and its STOP message once, in `ptp-github-projects-gh`."* — the literal
prohibition is deleted, being vacuous once no such literal exists anywhere.

- [x] **Step 7: Verify**

```bash
grep -n "github-projects-mcp\|mcp__\|mcpServer\|seven labels" commands/backlog.md
grep -n "ptp-github-projects-gh\|six labels\|resolved by .gh" commands/backlog.md
grep -niE "(three|THREE)\**[[:space:]]*\**[[:space:]]*grounds" commands/backlog.md
grep -n "No branch guard\|read-only in the strongest sense" commands/backlog.md
```

> The third pattern is **markdown-tolerant on purpose**: this file writes the count as
> `Its **three** grounds are that skill's` (`:173`), which a plain `grep "three grounds"` does **not**
> match — the naive sweep passes while the stale count survives.

Expected: the first returns **nothing**; the second returns the amended sites; the third returns
**nothing**; the fourth confirms the command's unchanged read-only and no-branch-guard posture survived.

---

### Task 11: Re-point the four writer commands — two grounds inside one refusal contract

**Files:**
- Modify: `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`,
  `commands/backlog-continue.md`

**Interfaces:**
- Consumes: Task 9's two-ground step 0 and Task 10's rendering rules.
- Produces: four writer commands whose refusal grounds match the contract.

- [x] **Step 1: Enumerate the sites in all four files**

```bash
grep -n "github-projects-mcp\|mcpServer\|three grounds\|refusal contract" commands/backlog-add.md commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md
```

- [x] **Step 2: Re-point every transport citation**

Replace every `ptp-github-projects-mcp` with `ptp-github-projects-gh` across all four files.

- [x] **Step 3: Cut each refusal contract's configuration grounds to two**

In each file's **existing single** refusal contract section, the enumerated configuration grounds become
two — incomplete `backlog.*` configuration, colliding resolved status-option table. Delete the invalid-
`backlog.mcpServer` ground. **Add no new refusal block**, reword no other ground, and do not touch the
writer-eligibility, `read-only`-verdict, `unavailable`-verdict, degraded-scope, or content-type grounds.

- [x] **Step 4: Confirm the aborting precondition still precedes the branch guard**

In each file, confirm the configuration precondition is still ordered **before** `ptp-branch-guard`, and
that `backlog-run` / `backlog-continue`'s combined precondition is still expressed as an **ordered pair**
(configuration grounds first, preflight verdict second). Change the ordering in **no** file — only the
ground count inside it.

- [x] **Step 5: Verify**

```bash
for f in add edit run continue; do
  echo "== $f"
  grep -c "^## The refusal contract" commands/backlog-$f.md
  grep -niE "mcpServer|github-projects-mcp|(three|THREE)\**[[:space:]]*\**[[:space:]]*grounds" commands/backlog-$f.md
  grep -n "branch guard" commands/backlog-$f.md
done
```

Expected, per file: the count is **`1`** (exactly one refusal-contract **section**); the second `grep`
returns **nothing**; the third still shows the branch-guard ordering sentence.

> **Two deliberate details in that first `grep`.** It is anchored on `^## ` because an unanchored
> `grep -c "refusal contract"` returns **`2`** in every one of these files today — the `## The refusal
> contract — exactly one, and it names its own cause` heading **plus** the in-body *"condition within
> this one refusal contract"* sentence. Reading that `2` as a second refusal block and deleting text to
> reach `1` would delete a live clause and breach `0047_02`'s exactly-one rule from the opposite
> direction. And the ground pattern is **markdown-tolerant** because the stale count is written
> **bolded** — `**three** grounds` — which a plain `grep "three grounds"` does not match.

---

### Task 12: Update `README.md`

**Files:**
- Modify: `README.md` — the example `config.json` (~`:153–157`), the `backlog.*` section
  (~`:382–440`), the `/ptp:backlog` description (~`:861`), **three** skill-table rows — `ptp-backlog`
  (~`:1308`), `ptp-backlog-write` (~`:1309`), and the transport row (~`:1312`) — and the `/ptp:config`
  parameter enumerations (~`:626`, `:633`) **together with their stated total** (~`:619`)

**Interfaces:**
- Consumes: Tasks 1–11.
- Produces: user-facing documentation matching the shipped contract.

- [x] **Step 1: Fix the example `config.json`**

Delete the `"mcpServer": "<your-mcp-server-name>",` line from the `backlog` block, leaving
`projectOwner` and `projectNumber`.

- [x] **Step 2: Rewrite the `backlog.*` configuration section**

Retitle it to name the surviving keys only. Delete the `backlog.mcpServer` table row, the
set-but-invalid paragraph, and the *"Returning to the official server means deleting `backlog.mcpServer`
by hand"* paragraph. Keep the board-identity-is-owner-plus-number rationale, the layered forgiving-reader
paragraph, and the completeness paragraph — the last with `mcpServer` removed, so completeness is simply
`projectOwner` **and** `projectNumber` both resolved.

Add a short **transport** paragraph: ptp reaches the board through the **`gh` CLI**; `gh` must be
installed, authenticated, and carrying `read:project` (reads) or `project` (writes); ptp uses `gh`'s own
**active account** and never selects, switches, or overrides it; and a failed preflight names the failing
stage and the exact `gh` command that repairs it.

- [x] **Step 3: Rewrite `#### The transport contract`**

Replace the MCP contract summary with the `gh` one: the one-source acting identity; the four preflight
stages; the **same three verdicts** with their unchanged meanings; and the non-silent STOP with its six
labels and self-naming repair. Delete the namespace-derivation bullet and the eight-required-tools
bullet outright.

- [x] **Step 4: Fix the `/ptp:backlog` description and the skill table row**

In the `/ptp:backlog` description, replace `backlog.projectOwner` / `backlog.projectNumber` /
`backlog.mcpServer` with the two surviving keys. Replace the `ptp-github-projects-mcp` skill-table row
with a `ptp-github-projects-gh` row summarizing the same eight contract sections the skill carries.

**Then fix the two *other* skill-table rows that cite the old skill by name** — `ptp-backlog` (~`:1308`,
*"resolved through `ptp-github-projects-mcp`"*) and `ptp-backlog-write` (~`:1309`, *"transport and the
capability preflight to `ptp-github-projects-mcp`"*). Both are live rows, not changelog rows; a
single-row edit leaves two dangling citations that Task 13's sweep would then have to catch.

- [x] **Step 5: Fix the `/ptp:config` parameter enumerations and their stated total**

Remove `backlog.mcpServer` ("Backlog MCP server") from both parameter lists (~`:626`, `:633`) and from
the string-kind example list, leaving `codex.model` and `telemetry.root` as the string-kind examples.
**Change the stated total at ~`:619` from "the **sixteen** registered parameters" to "**fifteen**"** —
it is a live count, it carries no `mcpServer` string, and no other task or sweep touches it.

- [x] **Step 6: Verify — and confirm changelog rows were NOT rewritten**

```bash
grep -n "mcpServer" README.md
grep -n "ptp-github-projects-mcp" README.md
grep -n "mcp__" README.md
grep -n "sixteen" README.md
git diff README.md | grep -n "^-.*| \*\*0\.2\." | head
```

Expected: the first four return **nothing outside historical changelog table rows** — and if a changelog
row names the key or the old count, it stays; the fifth returns **nothing**, confirming no changelog row
was deleted.

> **Note.** If `grep -n "mcpServer" README.md` returns only lines inside the version-history table, that
> is correct and the task is complete. Historical rows describe what shipped at the time.

---

### Task 13: Repository-wide residue sweep

**Files:**
- Modify: whichever files the sweep finds (expected: none)

**Interfaces:**
- Consumes: Tasks 1–12.
- Produces: the assertion that no dangling reference survives.

- [x] **Step 1: Sweep for the retired skill name**

```bash
grep -rn "ptp-github-projects-mcp" skills/ commands/ workflows/ scripts/ agents/ README.md 2>/dev/null
```

Expected: **nothing**. Fix any hit by re-pointing it to `ptp-github-projects-gh`.

- [x] **Step 2: Sweep for namespace literals**

```bash
grep -rn "mcp__" skills/ commands/ workflows/ scripts/ agents/ README.md --exclude-dir=ptp-prd 2>/dev/null
```

Expected: **nothing**. This is a strictly stronger invariant than the retired exactly-one-file
containment rule, **scoped to this transport's namespace**.

> **`--exclude-dir=ptp-prd` is load-bearing, not a convenience.** `skills/ptp-prd/SKILL.md:151` spells
> `mcp__atlas-engine__engine_preflight` as the atlas-engine backend probe in that skill's Phase-0
> resolution. It belongs to an unrelated integration, it is live and load-bearing, and this change does
> not touch it. Without the exclusion the sweep is permanently red — and an implementer who "fixes" it
> breaks `/ptp:prd`'s backend detection. **Do not edit `skills/ptp-prd/`.**

- [x] **Step 3: Sweep for the retired configuration key**

```bash
grep -rn "mcpServer" skills/ commands/ workflows/ scripts/ agents/ 2>/dev/null
grep -rn "mcpServerInvalid" skills/ commands/ 2>/dev/null
```

Expected: **nothing** from either, except the single migration sentence in
`skills/ptp-github-projects-gh/SKILL.md` naming the retired key.

- [x] **Step 4: Sweep for stale ground counts and label counts**

```bash
grep -rniE "(three|THREE)\**[[:space:]]*\**[[:space:]]*grounds|seven\**[[:space:]]*\**[[:space:]]*labels|eight.*Projects tools|eight required" skills/ commands/ README.md 2>/dev/null
```

Expected: **nothing outside `README.md` changelog rows**.

> **The pattern is markdown-tolerant on purpose.** These counts are written **bolded** in the live
> files — `commands/backlog.md:173` reads `Its **three** grounds are …` — and a plain
> `grep "three grounds"` does **not** match `three** grounds`. The naive sweep passes while the stale
> count survives, which is the exact way this sweep fails silently.

- [x] **Step 5: Confirm `0047_02`'s retained rules survived**

```bash
grep -rn "before.*branch guard\|precedes.*branch guard\|ahead of.*branch guard" commands/backlog-add.md commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md
grep -c "^## The refusal contract" commands/backlog-add.md commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md
grep -rn "provenance\|global config\|project config" commands/backlog.md
```

Expected: the first returns the ordering sentence in every writer; the second returns `1` per file — it
is anchored on the section heading because an unanchored `grep -c "refusal contract"` returns `2` today
(heading plus an in-body reference) and would be misread as a second refusal block; the third returns the
per-value provenance rules, unweakened.

---

### Task 14: Final verification against the success criteria

**Files:**
- Modify: none (verification only)

**Interfaces:**
- Consumes: Tasks 1–13.
- Produces: the terminal assertion that this change is complete.

- [x] **Step 1: Run every success-criterion assertion, in order**

```bash
# 1  the new skill exists with all its sections; the old one does not
test -f skills/ptp-github-projects-gh/SKILL.md && echo "SC1a ok"
test ! -f skills/ptp-github-projects-mcp/SKILL.md && echo "SC1b ok"
grep -c "^## " skills/ptp-github-projects-gh/SKILL.md          # 10

# 2  no dangling reference, no namespace literal for THIS transport
#    openspec/specs/ is NOT swept: these tasks may not edit it, and
#    openspec/specs/github-projects-mcp/ clears only when /ptp:archive syncs the delta.
#    --exclude-dir=ptp-prd is required: skills/ptp-prd/SKILL.md's mcp__atlas-engine__
#    probe is an unrelated, load-bearing literal that this change must not touch.
grep -rn "ptp-github-projects-mcp" skills/ commands/ README.md ; echo "SC2a exit=$?"
grep -rn "mcp__" skills/ commands/ README.md --exclude-dir=ptp-prd ; echo "SC2b exit=$?"

# 3  four ordered stages, each with a repair row
grep -n "S1 BINARY\|S2 AUTHENTICATION\|S3 TOKEN SCOPE\|S4 BOARD REACHABILITY" skills/ptp-github-projects-gh/SKILL.md

# 4  three verdicts, unchanged names and stop scoping
grep -n "unavailable\|read-only\|ready" skills/ptp-github-projects-gh/SKILL.md | head -20

# 5  the record's fields
grep -n "projectId" skills/ptp-github-projects-gh/SKILL.md
grep -n "\"serverName\"\|\"namespace\"\|\"present\"\|\"missing\"" skills/ptp-github-projects-gh/SKILL.md

# 6  archiveReachable preserved
grep -n "archiveReachable" skills/ptp-github-projects-gh/SKILL.md skills/ptp-backlog/SKILL.md

# 7  the key is retired; fifteen parameters
#    The one permitted survivor is the migration sentence in the new skill (Task 1 Step 4.4),
#    so this sweep excludes that file rather than expecting nothing at all.
grep -rn "mcpServer" skills/ commands/ --exclude-dir=ptp-github-projects-gh ; echo "SC7a exit=$?"
grep -c "mcpServer" skills/ptp-github-projects-gh/SKILL.md      # the migration sentence only
grep -n "fifteen" commands/config.md skills/ptp-config/SKILL.md README.md

# 9  two grounds everywhere — markdown-tolerant, because the live count is bolded
grep -rniE "(three|THREE)\**[[:space:]]*\**[[:space:]]*grounds" skills/ commands/ ; echo "SC9 exit=$?"

# 10 exactly one refusal contract per writer, still before the branch guard
#    Anchored on the heading: an unanchored count returns 2 (heading + in-body reference).
grep -c "^## The refusal contract" commands/backlog-add.md commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md

# 11 the shell contract's five subjects
grep -n "argv element\|PTP_BODY\|exit-codes\|--format json\|stderr" skills/ptp-github-projects-gh/SKILL.md
```

Expected: SC2a, SC2b, SC7a, and SC9 each report **exit 1** (`grep` found nothing); SC1a, SC1b print
`ok`; SC10 prints `1` for each of the four files; every other assertion returns its named content.

- [x] **Step 2: Validate the change**

```bash
npx -y openspec validate 0047_05_backlog-gh-cli-transport --strict
```

Expected: passes. Fix any reported error **without changing direction** — a validation failure here is a
formatting problem, not a design signal.

- [x] **Step 2b: Confirm the cross-slice couplings with `0047_02` still hold**

These deltas are authored against `0047_02`'s post-archive spec state, and two of them are coupled to it
by **exact text**. `openspec validate` cannot see either coupling, so assert both by hand. Read-only —
never edit anything under `openspec/changes/0047_02_backlog-config-gate-enforcement/`.

```bash
C05=openspec/changes/0047_05_backlog-gh-cli-transport
C02=openspec/changes/0047_02_backlog-config-gate-enforcement

# a  five spec deltas, not four
ls "$C05"/specs

# b  the backlog MODIFIED header matches 0047_02's ADDED header byte-for-byte
diff <(grep "^### Requirement: Every backlog command takes" "$C02"/specs/backlog/spec.md) \
     <(grep "^### Requirement: Every backlog command takes" "$C05"/specs/backlog/spec.md) && echo "hdr ok"

# c  0047_02's "Own first action" paragraph is carried forward verbatim
diff <(sed -n '/^\*\*"Own first action" SHALL carry/,/its scenarios included\.$/p' "$C02"/specs/backlog-github-projects/spec.md) \
     <(sed -n '/^\*\*"Own first action" SHALL carry/,/its scenarios included\.$/p' "$C05"/specs/backlog-github-projects/spec.md) && echo "para ok"

# d  no retired key survives in either backlog-facing delta
grep -rn "mcpServer" "$C05"/specs/backlog/spec.md "$C05"/specs/backlog-github-projects/spec.md
```

Expected: (a) `backlog`, `backlog-github-projects`, `config`, `github-projects-gh`,
`github-projects-mcp`; (b) `hdr ok`; (c) `para ok`; (d) **nothing**.

> **Why (b) and (c) are separate assertions.** A `MODIFIED` delta binds by its requirement **header**,
> so (b) is what makes this slice amend `0047_02`'s requirement rather than silently create a second
> one. A `MODIFIED` delta then replaces the requirement's **whole body**, so (c) is what keeps a
> paragraph `0047_02` added from being deleted on archive. Failing either is silent at validate time
> and only visible after both changes have archived.

- [x] **Step 3: Confirm the archive-order prerequisite is recorded**

```bash
grep -n "must archive first\|archive first" openspec/changes/0047_05_backlog-gh-cli-transport/proposal.md openspec/changes/0047_05_backlog-gh-cli-transport/design.md
```

Expected: both files state that `0047_02_backlog-config-gate-enforcement` must archive **before** this
change, because these deltas are authored against the post-`0047_02` spec state.

- [x] **Step 4: Confirm nothing was committed and no sibling folder was touched**

```bash
git status --short
git status --short openspec/changes/0047_02_backlog-config-gate-enforcement openspec/superseded
```

Expected: the first shows the working-tree changes and **no commit**; the second shows **nothing** — no
sibling change folder and nothing under `openspec/superseded/` was modified.
