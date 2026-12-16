# Tasks — 0042_02_github-projects-config-preflight

> **For agentic workers:** implement task-by-task in the order given. Steps use checkbox (`- [ ]`)
> syntax for tracking. Source of truth: `brainstorm.md`, `proposal.md`, `design.md`, and `specs/` in
> this folder.

**Goal:** add the three `backlog.*` config keys plus a new pure-prose GitHub-Projects MCP transport
contract — resolver, namespace rule, eight-tool set, capability preflight, STOP shape — and wire
neither into any command.

**Architecture:** one new skill (`skills/ptp-github-projects-mcp/SKILL.md`) owns both the forgiving
config resolver and the transport contract; `skills/ptp-config/SKILL.md` + `commands/config.md` gain the
strict editor surface; `README.md` documents both; two spec deltas record the contract. No existing
behavior file is touched.

**Tech Stack:** Markdown prose contracts only. **The repository ships no test framework** — ptp is prose
plus a few workflow scripts — so every task's test cycle is a `grep` / `diff` assertion, and task 12 runs
the whole set plus `openspec validate --strict`. Run commands from the repository root.

## Global Constraints

Every task's requirements implicitly include all of these.

- **Prose only.** No JavaScript, no workflow script, no MCP server, no MCP configuration edit.
- **Deliberately inert.** No store read, no store write, no rendering change, no command behavior
  change. Nothing may consume the resolver or the preflight in this slice.
- **Do NOT edit** any of: `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
  `commands/backlog-run.md`, `commands/backlog-continue.md`, `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-backlog-run/`, `skills/ptp-backlog-continue/`, `skills/ptp-branch-guard/`,
  `skills/ptp-run-at-model/`, `skills/ptp-codex-mode/`, `skills/ptp-agent-roles/`,
  `skills/ptp-parallel-fanout/`, `agents/`, any `workflows/*.js`, `plugin.json`, `marketplace.json`, or
  the README version-history table.
- **The three config keys are exactly** `backlog.mcpServer`, `backlog.projectOwner`,
  `backlog.projectNumber`. There is **no** `backlog.system` key and **no** `local-files` value anywhere
  (subject only to the one deletion-note carve-out in the bullet below).
- **Dead vocabulary from the superseded design must not appear:** no store abstraction, no backend
  registry, no capability flags (`dependencyTracking`, `atomic`), no resolution seam, no dual-backend
  scoping, no `not-applicable` verdict, no `misconfigured` verdict.
  **One explicit exception, and only one:** the words `not-applicable`, `misconfigured`, and
  `local-files` MAY appear in the single deletion-explanation note that task 5 step 2 requires — the note
  recording *why* those two verdicts were dropped, which necessarily says `not-applicable` served a
  **local-files** system that no longer exists — and nowhere else. No verdict table row, no algorithm
  branch, no config key, no config value, and no record field may use any of the three. Without this
  carve-out the constraint above (and the `local-files` prohibition in the bullet above it) would forbid
  the very note task 5 step 2 mandates and task 5 step 11 greps for.
- **The eight bare tool names are spelled verbatim everywhere:** `list_projects`, `get_project`,
  `list_project_fields`, `list_project_items`, `get_project_item`, `add_project_item`,
  `update_project_item`, `delete_project_item`.
- **Literal-namespace containment:** this change may introduce the string `mcp__` into **exactly one**
  file — `skills/ptp-github-projects-mcp/SKILL.md` — plus this change folder. The README describes the
  derivation without spelling an `mcp__…__` literal. **Two pre-existing occurrences are out of scope and
  MUST NOT be edited:** `skills/ptp-prd/SKILL.md` (`mcp__atlas-engine__engine_preflight`, an unrelated
  backend-detection probe) and the archived `0019_01` change folder. Every containment grep below
  excludes them by path.
- **The verdict set is closed at three:** `ready`, `read-only`, `unavailable`.

---

## Task 1 — Create the transport skill's shell

**Files:**
- Create: `skills/ptp-github-projects-mcp/SKILL.md`

**Produces:** the skill file every later task appends sections to, and the name
`ptp-github-projects-mcp` that `0042_03` and `0042_04` reference.

- [x] **Step 1:** Create `skills/ptp-github-projects-mcp/SKILL.md` with YAML frontmatter carrying
      `name: ptp-github-projects-mcp` and a `description:` in the same register as
      `skills/ptp-codex-mode/SKILL.md`'s, stating what the skill owns: the layered `backlog.*` config
      resolution and its completeness verdict, the tool-namespace derivation rule, the closed eight-tool
      Projects v2 required set, the once-per-invocation capability preflight and its three verdicts, the
      preflight record, and the fixed non-silent STOP-message shape.
- [x] **Step 2:** Write a `## Purpose` section stating: ptp had **no MCP contract at all** before this
      skill; this is the single source of truth for GitHub-Projects backlog transport **and** for
      `backlog.*` configuration; it is a **pure prose contract** that reads no file on its own, writes
      no file, runs no git command, and edits nothing; consumers **reference** it and never restate any
      part of it. Name the sibling contracts it patterns after: `ptp-branch-guard` (branch safety),
      `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), `ptp-parallel-fanout`
      (fan-out safety), `ptp-backlog` (the backlog file contract).
- [x] **Step 3:** Write a `## Which steps consult this skill` section stating plainly that **no ptp
      command consults it today** — it is defined here and wired by `0042_03` (read path) and
      `0042_04` (write path and wiring). This is one of the three required not-yet-consumed notes.
- [x] **Step 4 — verify:** run
      `ls skills/ptp-github-projects-mcp/SKILL.md && head -5 skills/ptp-github-projects-mcp/SKILL.md`.
      Expected: the file exists, the frontmatter parses, and the `name:` field equals the directory name.

---

## Task 2 — The layered `backlog.*` resolver

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## Backlog configuration`)

**Consumes:** task 1's file.
**Produces:** the three resolved values (`mcpServer`, `projectOwner`, `projectNumber`) that task 5's
preflight and task 3's server-name table read.

- [x] **Step 1:** Add a key table with exactly three rows — `backlog.mcpServer` (`["backlog","mcpServer"]`,
      string, default **unset**, meaning *the fixed official GitHub-plugin MCP server*),
      `backlog.projectOwner` (`["backlog","projectOwner"]`, string, unset, the GitHub org or user
      **login**), `backlog.projectNumber` (`["backlog","projectNumber"]`, integer `>= 1`, unset).
      State that board identity is owner-login + project-number rather than a URL, and give the reason:
      those are the two values the Projects v2 API and `gh project` take (`--owner`, `<number>`), a URL
      would force a grammar into both the strict editor and the forgiving reader, and a bare `--owner`
      login resolves for organizations and user accounts alike so no `ownerType` key is needed.
- [x] **Step 2:** Add the layered per-key resolution pseudocode from **`design.md` §4.2** verbatim in
      shape — **not** `brainstorm.md` §4, whose earlier form applies the `projectOwner` predicate to the
      raw string and says "no whitespace" rather than "no *internal* whitespace", which would reject
      `" acme "` and contradict the spec delta's trimming scenario. `design.md` §4.2 binds the trimmed
      value first and tests that: global (`~/.claude/ptp/config.json`) first, then project
      (`<repo>/.claude/ptp/config.json`) overriding **key by key**; a layer that is missing, unreadable,
      unparseable, has a non-object root, or has a non-object `backlog` value is skipped; each key is
      validated independently.
- [x] **Step 3:** State the four properties explicitly, because each is separately load-bearing:
      (a) **per-key independence** — an invalid `projectNumber` does not discard that same layer's valid
      `projectOwner` and does not reset an earlier layer's valid `projectNumber`; (b) a **default applies
      only when no layer supplied a valid value**; (c) **trimming applies to the resolved value, not
      only to the validity test** — validating after trimming while resolving untrimmed is explicitly
      non-conformant; (d) resolution **never throws and never STOPs**.
- [x] **Step 4:** Add the `### Completeness verdict` subsection: evaluated **once, on the resolved
      combination**, never per layer, because key-by-key precedence legitimately lets a global layer
      name the board while a project layer overrides the number. The rule is one invariant — **complete
      when `projectOwner` and `projectNumber` both resolved**; `mcpServer` is **never required** (unset
      is meaningful) and **never ignored** (there is no configuration under which it does not apply).
      Its output is a **verdict, not an action**: the three resolved values, `complete: true|false`,
      when false the names of the missing required keys, and `mcpServerInvalid: true|false`.
- [x] **Step 4b — the set-but-invalid `mcpServer` carve-out** (`design.md` §4.3). State that `unset` and
      `set-but-invalid` must **not** collapse: where some layer supplied `backlog.mcpServer` with an
      invalid value (`""`, whitespace-only, `3`, `true`, `null`) and **no** layer supplied a valid one,
      resolution still never throws and never STOPs, but the verdict carries `mcpServerInvalid: true` and
      the configuration is **not actionable on that ground alone**, even with owner and number both
      resolved. Give the reason: falling through to the official server would substitute a *different
      GitHub account's* server for the one the user meant to name — the very thing the never-a-substituted-
      server prohibition forbids — and it is unreachable through the STRICT editor, so it can only arrive
      by hand edit. A valid value in **any** layer clears the flag and the ordinary per-key rule governs a
      later invalid layer.
- [x] **Step 5:** Add the two prohibitions. **(1) It must not throw or STOP** — a backlog setting must
      never fail an unrelated command that happens to resolve config. **(2) It must never silently
      proceed** — an incomplete or unactionable configuration must produce a non-silent refusal: never a
      warn-and-continue, never a partial operation, never a substituted server, and **never a read,
      creation, or write of `openspec/backlog.json` in place of the configured board**. Spell out that
      "never a substituted server" has **two** teeth: the preflight's (never adopt a similarly-named
      server the user did not name, task 3 step 5) **and** resolution's (never let a set-but-invalid
      `mcpServer` fall through to the official-server default — step 4b's flag is what makes that branch
      refusable rather than invisible). State why the
      local-file clause is still load-bearing rather than vacuous: `0042_04` removes the local store, so
      until it lands the file still exists and a fallback is *available* — exactly when a well-meaning
      implementer would reach for it. State that because a resolver that never STOPs cannot itself
      refuse, the refusal is a **consumer's obligation** binding `0042_03` and `0042_04`.
- [x] **Step 6:** Add the `### Cross-layer half-configuration` note: a project layer setting only
      `projectNumber` inherits the global `projectOwner` and may resolve `complete: true` while pointing
      at the **wrong** board. Documented as a consequence of key-by-key precedence and deliberately
      **not** enforced — whole-block precedence for one key group would diverge from how every other ptp
      parameter resolves, and the divergence would be invisible at the point of use.
- [x] **Step 7:** Add the **strict/forgiving complementarity** paragraph: the editor's writable set is a
      **subset** of what this resolver accepts (the resolver additionally tolerates hand-edited
      surrounding whitespace), so the editor can never write a value the resolver would reject. The two
      postures must not be aligned — softening the editor would write useless values, hardening the
      resolver would break its never-STOP contract.
- [x] **Step 8 — verify:** run
      `grep -n "backlog.system\|local-files" skills/ptp-github-projects-mcp/SKILL.md`.
      Expected: **no `backlog.system` match at all**, and the **only** permitted `local-files` match is
      the single deletion-explanation note task 5 step 2 requires (which must say `not-applicable` served
      a local-files system that no longer exists). At the point task 2 runs, that note does not exist yet,
      so the expected output here is empty; re-running after task 5 must show at most that one line. A
      `grep -c ... = 0` assertion would be wrong after task 5 and is deliberately not used. Then run
      `grep -n "never throws\|never STOPs\|complete" skills/ptp-github-projects-mcp/SKILL.md` and confirm
      the never-throw rule, the completeness invariant, and both prohibitions are present.

---

## Task 3 — The tool-namespace derivation rule

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## Tool-namespace derivation`)

**Consumes:** task 2's resolved `mcpServer`.
**Produces:** `namespace` and `fullName(bare)`, which task 5 probes and task 6's record carries.

- [x] **Step 1:** State the rule exactly:

```
sanitize(name)  = name with every character outside [A-Za-z0-9_-] replaced by "_"
                  (hyphens preserved, case preserved, nothing else altered)
namespace(name) = "mcp__" + sanitize(name) + "__"
fullName(bare)  = namespace(serverName) + bare
```

- [x] **Step 2:** Include the ten-row evidence table from `brainstorm.md` §5.1 (`github`,
      `mcp-github-almogmaayan`, `mcp-github-git37`, `gtm-mcp-server`, `npm-registry`,
      `plugin:playwright:playwright`, `plugin:prd:go`, `plugin:atlassian:atlassian`,
      `claude.ai Facebook Ads`, `claude.ai Google Calendar`) so the rule is visibly **derived from
      observation** rather than asserted. Note what it shows: hyphens and case survive; `:`, `.`, and
      space each become `_`.
- [x] **Step 3:** State the rule as **a rule ptp applies**, explicitly **not** as a documented Claude
      Code guarantee, and state that the derived prefix is a **candidate, never an authority** —
      forward-referencing task 5's tool-presence rule.
- [x] **Step 4:** Add the two-row server-name table: `backlog.mcpServer` **unset** → the fixed official
      GitHub-plugin MCP server, a **constant of this contract held in exactly one place** so a rename is
      a one-line correction; **set** → the configured value. There is no third row.
- [x] **Step 4b — give the constant a value.** Immediately under the table, record the official
      GitHub-plugin server's **concrete configured name — `github`** — as the contract's named constant,
      cite the `mcp__github__…` prefix in the step-2 evidence table as its grounding, and mark it as
      **the** line to correct on an upstream rename. This step is not optional and not a detail:
      "held in exactly one place" is only a containment property if the place holds a value, and
      `0042_03` / `0042_04` cannot derive a namespace for the default case from a description alone.
      State explicitly that this is **not** the rejected "default the config key to `\"github\"`"
      alternative — the name appears in this contract only, never in a config file, so a rename fixes
      every unset user in one edit instead of breaking the users who typed it.
- [x] **Step 5:** Add the **no-fuzzy-matching** absolute: only the derived namespace is probed. The
      contract SHALL NOT scan visible tools for names containing `project`, SHALL NOT substitute a
      similarly-named server, and SHALL NOT adopt a server the user did not name. Give the concrete
      reason: three plausible GitHub servers can be live at once (`github`, `mcp-github-almogmaayan`,
      `mcp-github-git37`), and the cost of guessing wrong is a write to the **wrong organization's
      board**.
- [x] **Step 6:** Add the **literal-namespace containment** rule: no consumer composes an `mcp__…`
      literal of its own; callers take `namespace` from the preflight record and compose
      `namespace + bare`. State that the rule binds documentation too — the README describes the
      derivation and names the server without spelling an `mcp__…__` literal.
- [x] **Step 7 — verify:** run
      `grep -rl "mcp__" --include=*.md . | grep -v "^./openspec/" | grep -v "^./skills/ptp-prd/SKILL.md"`.
      Expected: exactly one line, `./skills/ptp-github-projects-mcp/SKILL.md`. **Both exclusions are
      required and neither is optional.** `./openspec/` covers this change folder, the superseded
      `0041_*` documents, the archived `0019_01` folder, **and the concurrently-planned sibling
      `0042_03`, whose own `github-projects-mcp` delta also spells the literal** — all of them planning
      artifacts rather than live contract files. `./skills/ptp-prd/SKILL.md` carries a pre-existing,
      unrelated `mcp__atlas-engine__engine_preflight` probe. Without the exclusions the command returns
      seven or more lines and fails on conditions this slice neither creates nor may "fix" by editing
      those files. `README.md` is deliberately still in scope — it is the file the containment rule most
      needs to police.

---

## Task 4 — The closed eight-tool required set

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## Required Projects tools`)

**Produces:** the read tier (5) and write tier (3) that task 5's verdict branches on and task 6's
`missing` list orders.

- [x] **Step 1:** Add the eight-row table with a tier column and a purpose column, in this exact order —
      **read:** `list_projects` (resolve the configured board among the owner's projects),
      `get_project` (confirm the board and read its metadata), `list_project_fields` (map an entry's
      status onto the board's single-select field options), `list_project_items` (enumerate entries —
      the backlog's rows), `get_project_item` (re-read one entry, which the never-a-blind-write rule
      requires); **write:** `add_project_item` (create an entry), `update_project_item` (field and
      status writes), `delete_project_item` (remove an entry).
- [x] **Step 2:** State the closure rule: **closed set, verbatim spellings, no alias table, no fuzzy or
      suffix near-match, no "or equivalent."** Give the reason — a vocabulary every consumer copies is a
      vocabulary that drifts, and a preflight that accepts near-matches passes a server it cannot
      actually drive. State that if upstream tool names differ, **this table is the single place
      corrected**: one edit, one file, reviewed once.
- [x] **Step 3:** State the **two-tier gating** rule: the read tier gates read operations (`0042_03`);
      the read tier **plus** the write tier gates write operations (`0042_04`). Explain why the split
      exists — "can read but cannot write" is the single most actionable distinction a user can be told,
      and collapsing it into "broken" discards a free repair hint.
- [x] **Step 4:** Record the honest caveat: the spellings are carried from the superseded design and are
      **unverified against a live server**, because no MCP server in the authoring environment exposed
      any Projects v2 tool. This is precisely why the set is one closed table.
- [x] **Step 5 — verify:** run
      `grep -c "list_projects\|get_project\b\|list_project_fields\|list_project_items\|get_project_item\|add_project_item\|update_project_item\|delete_project_item" skills/ptp-github-projects-mcp/SKILL.md`.
      Expected: a non-zero count, with all eight names present and spelled exactly as listed.

---

## Task 5 — The capability preflight

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## Capability preflight`)

**Consumes:** task 2's resolved `mcpServer`, task 3's `namespace`, task 4's eight names.
**Produces:** the verdict (`ready` | `read-only` | `unavailable`) and the cause strings task 6's record
carries and task 7's message renders.

- [x] **Step 1:** Add the algorithm from `brainstorm.md` §5.3: resolve the server name (configured value,
      or the official-server constant when unset) → derive the namespace → probe all eight full names in
      **one** call → compute the verdict. State explicitly that there are **no short-circuit branches**:
      a server name is always resolved, a namespace is always derived, and a probe always runs.
- [x] **Step 2:** Define the **three verdicts** as a closed set: `unavailable` (at least one **read-tier**
      tool not callable, including the zero-tools case), `read-only` (all read-tier callable, at least
      one **write-tier** tool not callable), `ready` (all eight callable). Add a short note that the
      superseded five-verdict set's `not-applicable` and `misconfigured` are **deleted**, with the reason
      for each: `not-applicable` served a local-files system that no longer exists, and `misconfigured`'s
      one reachable condition (a custom system with no server name) is unrepresentable now that unset is
      a valid, meaningful value.
- [x] **Step 3:** Add `### Tool presence is the authority; connectivity is not`, with both measured
      halves: a connectivity listing **under-reports** (it can omit a server whose tools are advertised
      in the same session), and **"connected" does not mean "usable"** — two connected GitHub servers in
      the authoring session expose **zero** Projects tools. Conclude: the verdict is a function of the
      required tools' **callability** and of nothing else.
- [x] **Step 4:** Add `### What counts as present`. A required tool is present when established
      **callable in this session** by **either** (a) the lookup returning its schema, **or** (b) its
      appearance in the visible tool inventory **as a loaded, directly callable tool**. A **deferred
      name-only** listing satisfies **neither** — a name proves a server advertises a tool, never that it
      can be invoked. State the trap explicitly: a failed lookup whose eight names sit in the inventory
      as deferred entries resolves `unavailable`, **not** `ready`; a successful fetch of a formerly
      deferred name **is** route (a) and does count.
- [x] **Step 5:** Add the **anti-truncation rule**. Every lookup — the initial probe **and every
      re-request** — selects by exact full name and requests **at least as many results as names in that
      same call** (`>= 8` for the initial probe). A returned set smaller than the number of names
      requested SHALL NOT by itself establish absence; the shortfall is resolved **in this order**:
      (1) re-request, by exact name and under the same result-count floor, only the names not yet
      returned; (2) the visible inventory's **loaded** entries for whatever remains. Only after both is
      a name counted missing. State why the floor binds every call: a re-request issued at a default cap
      smaller than its name count would truncate a second time and mark callable tools missing on the
      very retry meant to rescue them.
- [x] **Step 6:** Add the **probe-failure rule and fail-safe direction**: a lookup that errors or returns
      nothing interpretable is retried **once**, then falls back to route (b). Where neither establishes
      the required set, the verdict fails closed toward **`unavailable`, never `ready`** — a false
      `unavailable` costs one fix and is self-diagnosing (the STOP prints the derived namespace and the
      exact missing names), whereas a false `ready` would send `0042_03` / `0042_04` at a transport that
      is not there. Where route (b) **does** establish the full set, `ready` stands despite the lookup
      having failed — which is the point of defining presence independently of the mechanism.
- [x] **Step 7:** Add `### Cause precedence` as a two-row table. When `present` is empty, **why** decides
      the cause: the lookup **never resolved** (errored/uninterpretable after its one retry, route (b)
      established nothing, including the deferred-only case) → the fixed `LOOKUP_CAUSE`, and
      corroboration is **NOT** run, because a server-shaped cause would be false when nothing was ever
      successfully asked; the lookup **did** resolve and returned none of the eight → a corroborated,
      server-shaped cause. State that `LOOKUP_CAUSE` is the one cause in this contract that tells the
      user the fault may not be theirs.
- [x] **Step 8:** Add `### Corroboration — message only, best-effort`. It runs only in the
      lookup-resolved-and-found-nothing branch, only to choose between "connected but exposes no Projects
      tools (toolset likely disabled, or the token lacks project scope)" and "server is not resolvable in
      this session". It **never** changes the verdict, and its own failure is never an error. State the
      non-mutating assumption and its fail-safe: the mechanism must be a lookup the caller has
      established as non-mutating; where that cannot be established, or the caller's read-only posture
      forbids shelling out, the step is **skipped** and the cause degrades to "unreachable or exposes no
      Projects tools". Skipping never changes the verdict.
- [x] **Step 9:** Add the two **fixed** partial-presence causes — `PARTIAL_CAUSE` (some Projects tools but
      not the required read set: toolset likely only partially enabled, or a different Projects version)
      and `WRITE_CAUSE` (all read tools present but **one or more required write tools missing** — the
      wording must NOT say "no write tools", because `read-only` is reached with *at least one* write
      tool missing and §7.1's record table explicitly lists `present` as "all five read **plus any
      writes found**": the token likely lacks project scope for writes,
      or the server is configured read-only). State that corroboration does **not** apply to either,
      because "is the server there at all?" is already answered yes, and that both are fixed strings — no
      command runs to produce them, so neither can fail.
- [x] **Step 10:** Add `### Once per invocation`. Memoized in memory on the resolved server name; later
      backlog operations in the same invocation reuse the verdict. **Never persisted** — not to a cache
      file and not into any store, because a stored `ready` outlives the MCP configuration that justified
      it and persisting would turn a read-only command into a writer. Add the two disclaimers: it is
      **not a liveness monitor** (a server dying mid-run surfaces through the failing call's own error
      path), and **not an authorization guarantee** (a visible `add_project_item` says nothing about the
      token's `project` scope). Add the third: `ready` means *"the eight tools are callable"* and
      **never** *"the backlog configuration is complete"* — the completeness verdict is task 2's, and the
      board-identity gate is `0042_03`'s.
- [x] **Step 10b — `### Archive reachability`** (`design.md` §6.8). Add the subsection establishing, as a
      property of the **resolved transport and its tool set** (not a per-call check), whether
      `list_project_items` can return **archived** board items, published as `archiveReachable` with
      exactly three values. State the determination rule and its direction: `true` **only** where that
      tool's **fetched schema** exposes an explicit include-archived affordance; `false` where the tool
      resolved and its schema exposes none — the expected case, because the GitHub Projects v2
      item-listing surface returns only non-archived items and offers no include-archived filter on the
      listing itself; `unknown` where nothing was established (tool absent, lookup never resolved, or
      presence taken from the loaded inventory with no schema inspected). State the three absolutes:
      it is **never** inferred from a result set (a board with no archived cards is indistinguishable
      from an archive-limited transport); it **fails closed** — never `true` without positive schema
      evidence, because a wrong `false` withholds an id while a wrong `true` reuses a live id; and it
      **never** changes the verdict, adds a verdict, or adds a STOP-message label. Record it as an
      **assumption a later slice may correct upward on evidence**, alongside the step-4 caveat that the
      eight spellings are themselves unverified. State plainly **why the field exists**: `0042_03`
      allocates ids as `max+1` over board items with no persisted counter and refuses to allocate unless
      archive coverage is affirmatively established from this record. **Also amend step 1's algorithm
      block** so the establishment is a numbered step of the preflight placed **before** the verdict
      branches (`design.md` §6.3 step 4): every verdict branch returns, so a step written after them
      would run on no path and leave the field undefined under exactly the stopping verdicts the record
      requires it to carry a value under. State in the block that it is an input to **no** branch — it
      never changes the verdict — and that every `return` carries it on the record.
- [x] **Step 11 — verify:** run
      `grep -c "not-applicable\|misconfigured" skills/ptp-github-projects-mcp/SKILL.md`. Expected: the
      only matches are inside the step-2 note explaining that both are deleted — no verdict table row, no
      algorithm branch, and no record field uses either.

---

## Task 6 — The preflight record and consumer obligations

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## The preflight record`)

**Consumes:** tasks 3–5.
**Produces:** the seam `0042_03` and `0042_04` read.

- [x] **Step 1:** Add the record shape with its **seven** fields: `serverName` (**never null**),
      `namespace` (**never null**), `verdict` (one of the three), `present` (bare names, **always an
      array**), `missing` (bare names in the task-4 table's order, **always an array**), `cause` (`null`
      **only** when the verdict is `ready`), and `archiveReachable` (`true` | `false` | `unknown` per
      task 5 step 10b, **never null**).
- [x] **Step 2:** Add the field-by-verdict table with exactly three rows — `ready` (present: all eight;
      missing: `[]`; cause: `null`), `read-only` (present: all five read plus any writes found; missing:
      the missing write tools; cause: the fixed `WRITE_CAUSE`), `unavailable` (present: the resolved
      subset, possibly empty; missing: the rest in table order; cause: `LOOKUP_CAUSE`, a corroborated
      string, or `PARTIAL_CAUSE`). Give the table an `archiveReachable` column too: per task 5 step 10b
      under every verdict, and necessarily `unknown` under `unavailable` whenever `list_project_items` is
      not among `present`. State that **every field has a defined value under every verdict** and
      that `present`/`missing` are never null so a consumer iterates them without a nullity check, and
      that `archiveReachable` is always one of its three values and never null.
- [x] **Step 2b:** State how consumers read `archiveReachable`: **only `true`** establishes that archived
      items are reachable, and **`false` and `unknown` are treated identically** — as *not established* —
      so a consumer needing the whole id space degrades under either. The two are distinguished only so
      the reported reason is honest, never so a consumer acts differently on them. Repeat the
      no-inference-from-a-result-set prohibition at the point of consumption.
- [x] **Step 3:** State explicitly that the superseded design's **"value not produced" rendering rule is
      dropped as unreachable** — it existed so a non-probing verdict could render `server:` / `namespace:`
      / `found:` / `missing:` as not produced, and with three verdicts both stopping verdicts always have
      a resolved server, a derived namespace, and a real probe result. Carrying it forward would ship dead
      prose whose branch a later reader would hunt for.
- [x] **Step 4:** Add the consumer-obligation table binding `0042_03` and `0042_04`: `ready` → proceed
      once those slices exist; `read-only` → **writers STOP**, readers proceed (the tier gating reads
      fully resolved); `unavailable` → **every operation reaching the store STOPs**, read or write. Add
      the rule that a verdict **never** stops an operation whose required tier fully resolved.
- [x] **Step 5 — verify:** run
      `grep -n "never null\|always an array" skills/ptp-github-projects-mcp/SKILL.md`. Expected: both
      guarantees are stated. Confirm by reading that the field-by-verdict table has exactly three rows.
      Then run `grep -n "archiveReachable" skills/ptp-github-projects-mcp/SKILL.md` and confirm the field
      appears in the record shape, in the field-by-verdict table, in task 5 step 10b's determination
      rule, **and as a numbered step of the preflight algorithm block ordered before the verdict
      branches** — and that the STOP-message section (task 7) gained **no** label for it.

---

## Task 7 — The STOP message shape

**Files:**
- Modify: `skills/ptp-github-projects-mcp/SKILL.md` (append `## The STOP message`)

**Consumes:** task 6's record.

- [x] **Step 1:** State that a failed preflight is a **non-silent STOP** — never a warning-and-continue,
      never a fallback — and add the fixed message block from `brainstorm.md` §5.5 as a fenced example.
- [x] **Step 2:** Fix the **invariant label set at seven**, in this order: `server:`, `namespace:`,
      `required:`, `found:`, `missing:`, `likely cause:`, `repair:` — followed by the **unlabeled**
      trailing prohibition line. State that the shape exists to be reviewable and greppable, so a
      conforming implementation SHALL NOT substitute its own label names or reorder them. Note that the
      superseded eighth label `system:` is gone with the key it named.
- [x] **Step 3:** State the per-label content rules: `missing:` always carries the **bare names in the
      task-4 table's order**, never a count; `found:` carries a count; `server:` carries its **source** —
      the configuration key that supplied it, or, when `backlog.mcpServer` is unset, that the name is
      this contract's fixed constant. A configuration key SHALL NOT be named as the source where none
      supplied the value.
- [x] **Step 4:** Add the **six-row conditional-repair table** from `design.md` §7.2, keyed on what the
      preflight established, with the `LOOKUP_CAUSE` row stated as **overriding** every row below it.
      State the principle the table encodes: the line names `/ptp:config` **only where a configuration
      change can actually help**, and the server-side remedy where none can. The sixth row is the
      **default for the unset case** — no required tool resolved, the lookup *did* resolve, and
      corroboration was **skipped or inconclusive** (§6.6 makes it best-effort and skippable), so
      whether the fixed constant is resolvable is unknown; it offers both routes and asserts neither
      presence nor absence. Without it the two rows that split on "is the constant resolvable" both fail
      to match on a reachable branch while `repair:` is still mandatory. Confirm every stopping branch
      has a row, so the `repair:` label always has a defined value.
- [x] **Step 5:** Add the **STOP scoping** rule: `unavailable` stops every operation that would reach the
      store, read or write; `read-only` stops **writers only**, because the tier gating reads fully
      resolved — which is the entire purpose of reporting it distinctly.
- [x] **Step 6:** Add `### Why never-proceed is an absolute`: a silent fallback records a backlog locally
      while the user believes their board is the record; they then plan against a board missing everything
      ptp recorded — data loss by divergence, discovered late, two half-backlogs and no merge story. A
      hard STOP costs one config fix. The asymmetry is not close, so the rule takes **no exceptions and
      no `--force`**. State the concrete form too: no read, creation, or write of `openspec/backlog.json`
      in place of the configured board.
- [x] **Step 7 — verify:** run `grep -c "system:" skills/ptp-github-projects-mcp/SKILL.md`. Expected: no
      occurrence as a message label. Then confirm the seven labels appear in the stated order in the
      example block and in the label-set paragraph.

---

## Task 8 — The `/ptp:config` writer surface

**Files:**
- Modify: `skills/ptp-config/SKILL.md` (**eight** enumeration sites)

**Consumes:** task 2's key table and strict rules.

`openspec/specs/config/spec.md` makes it a **spec violation** for these sites to disagree, so all three
keys must appear in **every** one.

- [x] **Step 1:** Append three registry entries **after** `parallel.maxConcurrency`, keeping the array's
      grouping by parent: `backlog.mcpServer` (label "Backlog MCP server", `["backlog","mcpServer"]`,
      kind `string`, default `undefined // unset`), `backlog.projectOwner` (label "Backlog project
      owner", `["backlog","projectOwner"]`, kind `string`, default `undefined // unset`),
      `backlog.projectNumber` (label "Backlog project number", `["backlog","projectNumber"]`, kind
      `integer`, default `undefined // unset`).
- [x] **Step 2:** Update the parameter-count sentence: **"twelve entries" → "fifteen entries"**.
- [x] **Step 3:** Append the three labels to the Step-2 numbered selection menu as items **13–15**.
- [x] **Step 4:** Add **exactly one** new bullet to the Step-3 parent-shape validation list covering all
      three keys — "For `backlog.mcpServer`, `backlog.projectOwner`, or `backlog.projectNumber` (all
      three share the same `backlog` parent): if `backlog` exists but is not an object (e.g.
      `{"backlog":"github"}` or `{"backlog":null}`), STOP." Add `backlog` to the sentence listing absent
      parents that are created on write. **Do not write three separate rules** — `codex` (3 keys),
      `review` (2), `telemetry` (4), and `parallel` (2) each have exactly one.
- [x] **Step 5:** Add one new `#### kind = string (e.g. backlog.mcpServer, backlog.projectOwner)`
      subsection: `mcpServer` accepts any non-empty trimmed string (the `codex.model` rule verbatim);
      `projectOwner` additionally rejects any value containing `/`, internal whitespace, or `://`, and the
      rejection **says a login is expected rather than a board URL**. State the three things the
      `mcpServer` prompt must say: leaving it **unset means the fixed official GitHub-plugin MCP
      server**; setting it names your own server (e.g. a per-account Docker MCP); and **returning to the
      official server means deleting the key by hand**, because the editor writes values and never
      removes them — the same limitation `codex.model` and `codex.reasoningEffort` already carry.
- [x] **Step 6:** Add `backlog.projectNumber` to the existing `#### kind = integer` subsection heading and
      bounds prose: positive integer `>= 1`, written as a JSON **number**, with **no upper bound**
      because project numbers are unbounded per owner.
- [x] **Step 7:** Add **exactly one** new clause to the Step-5 parent-creation list: "for
      `backlog.mcpServer`, `backlog.projectOwner`, or `backlog.projectNumber`: create `backlog` as `{}`".
- [x] **Step 8:** Add error-handling-table rows: wrong-shape `backlog` parent (STOP, do not overwrite);
      absent `backlog` parent (created as `{}`; not clobbering); empty/whitespace-only `mcpServer`
      (reject, re-prompt); `projectOwner` empty, whitespace-only, or containing `/`, internal whitespace,
      or `://` (reject, re-prompt); `projectNumber` non-integer, string-typed, zero, or negative (reject,
      re-prompt).
- [x] **Step 9:** Add three hard rules — never write an empty or whitespace-only `backlog.mcpServer`;
      never write a `backlog.projectOwner` containing `/`, internal whitespace, or `://`; never write a
      `backlog.projectNumber` that is not a positive integer.
- [x] **Step 10:** Add the **not-yet-consumed note** in the value-selection subsection (the writer's point
      of use): no ptp command reads any `backlog.*` key yet — the keys are resolved but not consumed
      until `0042_03` and `0042_04` land, so setting them moves nothing today. Bare mentions (registry
      array, menu, parent-shape rule, error table, hard rules) do **not** repeat it.
- [x] **Step 11 — verify:** run
      `grep -c "backlog.mcpServer" skills/ptp-config/SKILL.md` and confirm the key appears in the registry,
      the menu, the parent-shape rule, the value-selection subsection, the parent-creation clause, the
      error table, and the hard rules. Run `grep -n "fifteen" skills/ptp-config/SKILL.md` and confirm the
      count sentence updated. Run `grep -c "backlog. exists but is not an object" skills/ptp-config/SKILL.md`
      — expected **1**, proving one shared rule rather than three.

---

## Task 9 — The `commands/config.md` entry point

**Files:**
- Modify: `commands/config.md` (frontmatter description, body list + count, hard rules)

- [x] **Step 1:** Add the three keys to the frontmatter `description:` parameter list.
- [x] **Step 2:** Add the three keys to the body's parenthetical list and change **"twelve in all" →
      "fifteen in all"**.
- [x] **Step 3:** Add the same three hard rules written in task 8 step 9, phrased for this file.
- [x] **Step 4 — the one deliberate non-`backlog` edit:** `commands/config.md`'s hard-rules list covers
      only ten of the twelve existing parameters — `codex.model` and `codex.reasoningEffort` have **no**
      rule here, though `skills/ptp-config/SKILL.md` has both. That is a **pre-existing** violation of
      the very every-enumeration-agrees requirement this change re-states at fifteen. Add the two missing
      bullets (non-empty trimmed string for `codex.model`; enum-only `minimal|low|medium|high` for
      `codex.reasoningEffort`) so the parity assertion is actually true rather than nominally restated.
- [x] **Step 5 — verify:** the five names are **guaranteed** to appear in this file's frontmatter and
      body parameter lists, so a whole-file grep proves nothing about the hard-rules section. Scope the
      check to that section and test each name separately:
      `for k in codex.model codex.reasoningEffort backlog.mcpServer backlog.projectOwner backlog.projectNumber; do sed -n '/^## Hard rules/,$p' commands/config.md | grep -q "$k" && echo "OK $k" || echo "MISSING $k"; done`.
      Expected: five `OK` lines and no `MISSING` line. Then run `grep -n "fifteen in all" commands/config.md`.
      Expected: one match.

---

## Task 10 — README documentation

**Files:**
- Modify: `README.md` (Configuration section, `/ptp:config` subsection, Skills table)

- [x] **Step 1:** Add a `### backlog.mcpServer, backlog.projectOwner, and backlog.projectNumber`
      subsection to `## Configuration`, after the `parallel.*` subsection: each key's type, its default,
      the meaning of an unset `mcpServer` (the official GitHub-plugin server) and of a set one (your own,
      e.g. a per-account Docker MCP server), the two-layer precedence, the forgiving per-key reader, and
      the completeness rule (owner + number required).
- [x] **Step 2:** Add a `backlog` block to the Configuration JSON example.
- [x] **Step 3:** Update the `### /ptp:config — guided config editor` subsection's parameter count and
      kind grouping to **fifteen**.
- [x] **Step 4:** Add a paragraph describing the transport contract: the two ways the server name
      resolves, the **eight** required Projects tools in their two tiers, the **three** verdicts, and that
      a failed preflight **never silently proceeds**. Describe the namespace derivation **without
      spelling an `mcp__…__` literal** — the containment invariant of task 3 binds the README too.
- [x] **Step 5:** Add the **not-yet-consumed note** (the user's point of discovery): no ptp command reads
      these keys or runs this preflight yet; `0042_03` and `0042_04` are their first consumers.
- [x] **Step 6:** Add one row to the existing `## Skills` table for `ptp-github-projects-mcp` — every
      other ptp skill has one, so omitting it would leave the new skill absent from the plugin's skill
      index.
- [x] **Step 7 — verify:** run `grep -c "mcp__" README.md`. Expected: **0**. Run
      `grep -n "ptp-github-projects-mcp" README.md`. Expected: at least the Skills-table row and the
      transport paragraph.

---

## Task 11 — Spec deltas (verify; already authored)

**Files:**
- Verify (do **NOT** re-author): `openspec/changes/0042_02_github-projects-config-preflight/specs/config/spec.md`
- Verify (do **NOT** re-author): `openspec/changes/0042_02_github-projects-config-preflight/specs/github-projects-mcp/spec.md`

> **Both delta files already exist**, written at plan time and carried through plan review — as in
> `0040_01`, whose task list contains no delta-authoring task at all. Re-authoring them from scratch
> would silently discard reviewed content (the six-row repair rendering, the GitHub-Projects-scoped
> preflight obligation, the named-constant requirement). Treat every step below as an **assertion over
> the existing file**, and edit only where an assertion fails.

- [x] **Step 1:** Confirm the `config` delta carries **one MODIFIED** requirement — *Interactive config editor
      command*, whose text hard-codes "twelve parameters" and enumerates them — updated to **fifteen**
      with the three `backlog.*` keys added to the requirement prose, to the *All registered parameters
      present a selection menu* scenario, and to the *Every enumeration lists the same parameter set*
      scenario. Confirm the requirement's untouched paragraphs are verbatim copies of
      `openspec/specs/config/spec.md`'s (a MODIFIED requirement replaces the whole requirement) — a
      `diff` of the two requirement bodies should show only the count and the three added keys.
- [x] **Step 2:** Confirm the `config` delta carries **three ADDED** requirements: *backlog.\* value selection in the
      interactive editor* (the three keys' kinds, paths, defaults, strict rules, the single shared parent
      rule and single parent-creation clause, the unset-means-official statement, the delete-by-hand
      caveat, and the not-yet-consumed note) and *backlog.\* resolves from layered config with a forgiving
      per-key reader* (two-layer precedence, per-key independence, trimming the resolved value applied to
      the trimmed test, never-throw, and the strict/forgiving subset relation), and — the **third**,
      easily missed — *backlog.\* completeness is a verdict, and the keys are resolve-only* (the
      once-on-the-combination completeness rule, the named `mcpServerInvalid` boolean and its
      set-but-invalid carve-out, both prohibitions including the concrete `openspec/backlog.json` clause,
      the cross-layer half-configuration consequence, and the resolve-only inertness statement). All
      three must be present; confirming only the first two leaves the requirement that carries the
      consumer seam unverified.
- [x] **Step 3:** Confirm the `github-projects-mcp` delta is **ADDED** requirements only: the canonical
      skill and its pure-prose posture; the namespace derivation rule and no-fuzzy-matching; the closed
      two-tier eight-tool set; the capability preflight with its three verdicts, presence definition,
      anti-truncation rule, fail-closed direction, cause precedence, and once-per-invocation
      memoization; the record and its always-defined **seven** fields; the **archive-reachability
      requirement** (the field name `archiveReachable` and its three literal values `true` / `false` /
      `"unknown"` pinned verbatim, as `mcpServerInvalid` is in the `config` delta, so the seam two later
      slices read is not a name each consumer guesses; its schema-derived determination, its fail-closed direction,
      the no-inference-from-a-result-set prohibition, and that it changes neither the verdict set nor the
      label set); and the non-silent STOP that never silently proceeds. Include a requirement stating the
      contract is **defined but unconsumed** in this change.
- [x] **Step 4 — KNOWN VALIDATOR TRAP:** the validator inspects only a requirement's **first line** for
      `SHALL`/`MUST`. Keep `SHALL` on each requirement's **opening line**. Every requirement needs at
      least one `#### Scenario:` block.
- [x] **Step 5 — verify:** run
      `npx -y openspec validate 0042_02_github-projects-config-preflight --strict`. Expected: passes.

---

## Task 12 — Verification (final)

**Files:** none modified — this task only asserts.

Each check maps to a bullet in `proposal.md > Success criteria`.

- [x] **Step 1 — no consumer exists.** Run
      `grep -rn "backlog.mcpServer\|backlog.projectOwner\|backlog.projectNumber" --include=*.md --include=*.js . | grep -v "^./openspec/changes/0042_02" | grep -v "^./openspec/superseded"`.
      Expected: matches **only** in `skills/ptp-github-projects-mcp/SKILL.md`, `skills/ptp-config/SKILL.md`,
      `commands/config.md`, and `README.md` — and **nowhere** in `commands/backlog*.md`,
      `skills/ptp-backlog*/`, `agents/`, or `workflows/`.
- [x] **Step 2 — namespace containment.** Run
      `grep -rl "mcp__" --include=*.md . | grep -v "^./openspec/" | grep -v "^./skills/ptp-prd/SKILL.md"`.
      Expected: exactly `./skills/ptp-github-projects-mcp/SKILL.md`. Both exclusions are required and
      neither is a defect being waved away — see task 3 step 7 for what each covers (`./openspec/` also
      covers the concurrently-planned sibling `0042_03`'s delta). `README.md` stays in scope.
- [x] **Step 3 — no dead vocabulary.** Run
      `git diff -- . ':(exclude)openspec/changes/0042_02*' | grep -n "local-files\|backlog.system\|not-applicable\|misconfigured\|dependencyTracking\|backend registry\|store abstraction"`.
      Expected: **no output** outside the deliberate explanatory notes in
      `skills/ptp-github-projects-mcp/SKILL.md` (task 5 step 2) that record why `not-applicable` and
      `misconfigured` were deleted.
- [x] **Step 4 — no command behavior changed.** Run
      `git status --porcelain commands/ skills/ptp-backlog skills/ptp-backlog-run skills/ptp-backlog-continue agents/ workflows/`.
      Expected: the **only** modified path is `commands/config.md`.
- [x] **Step 5 — one parent rule, one parent clause.** Run
      `grep -c "backlog. exists but is not an object" skills/ptp-config/SKILL.md` (expected **1**) and
      confirm by reading that exactly one Step-5 clause creates the `backlog` parent.
- [x] **Step 6 — enumeration parity.** Confirm each of the eight enumeration sites in
      `skills/ptp-config/SKILL.md` and the three in `commands/config.md` lists the same fifteen
      parameters, and that both files' hard-rules lists cover **all fifteen** — including the two
      (`codex.model`, `codex.reasoningEffort`) `commands/config.md` was previously missing.
- [x] **Step 7 — the three not-yet-consumed notes exist**, in `skills/ptp-config/SKILL.md`'s
      `backlog.*` value-selection subsection, in `skills/ptp-github-projects-mcp/SKILL.md`, and in
      `README.md`'s Configuration subsection.
- [x] **Step 8 — closed verdict set, and the constant has a value.** Confirm by reading that
      `skills/ptp-github-projects-mcp/SKILL.md` defines exactly three verdicts (`ready`, `read-only`,
      `unavailable`), that the STOP message defines exactly seven labels plus one unlabeled trailing
      line, that the conditional-repair table has **six** rows so every stopping branch has a defined
      `repair:` value, and that the official-server constant is recorded with its **concrete value**
      (`github`) rather than only described — `grep -n "github" skills/ptp-github-projects-mcp/SKILL.md`
      must show it named as the constant, and no config file or default may carry it.
- [x] **Step 8b — the archive-reachability fact is published.** Confirm the record defines
      `archiveReachable` with exactly three values, that the determination is schema-derived and fails
      closed (never `true` without positive evidence), that no result set may establish it, and that the
      verdict set is still exactly three and the STOP label set still exactly seven. This is the field
      `0042_03` reads to lift its standing degraded scope, so its absence would leave
      `/ptp:backlog-add` refusing on every invocation once the epic lands.
- [x] **Step 9 — spec validation.** Run
      `npx -y openspec validate 0042_02_github-projects-config-preflight --strict`. Expected: passes.
