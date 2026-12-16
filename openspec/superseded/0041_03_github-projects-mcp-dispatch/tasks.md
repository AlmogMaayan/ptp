# Tasks — 0041_03_github-projects-mcp-dispatch

Sequential. The repository has no test framework — ptp is prose plus a few workflow scripts — so every
task is verified by `grep`/`diff` (see `design.md` §10). Tasks 1–5 build the new skill; tasks 6–8 wire
the two consumer surfaces; task 9 documents; task 10 is the verification task mapping to
`proposal.md > Success criteria`.

**Global constraints (apply to every task):**
- Prose only. No JavaScript, no config key, no new MCP server, no MCP configuration edit.
- **Do not edit** `skills/ptp-backlog/SKILL.md`, `skills/ptp-config/SKILL.md`, `commands/config.md`,
  `skills/ptp-branch-guard/`, `ptp-run-at-model`, `ptp-codex-mode`, `ptp-agent-roles`,
  `ptp-parallel-fanout`, any `workflows/*.js`, `plugin.json`, or `marketplace.json`.
- **Do not implement any GitHub read or write path.** No project resolution, no item list/create/
  update/delete. Those are `0041_04` / `0041_05`.
- The eight bare tool names are spelled **verbatim** everywhere they appear: `list_projects`,
  `get_project`, `list_project_fields`, `list_project_items`, `get_project_item`, `add_project_item`,
  `update_project_item`, `delete_project_item`.

## 1. Create the skill file and its purpose section

- [ ] Create `skills/ptp-github-projects-mcp/SKILL.md` with YAML frontmatter carrying `name:
      ptp-github-projects-mcp` and a `description:` that states what it owns — the tool-namespace
      derivation rule, the required Projects tool set, the capability preflight and its verdicts, the
      preflight record, and the STOP-message shape — in the same register as
      `skills/ptp-codex-mode/SKILL.md`'s description.
- [ ] Write a `## Purpose` section stating: ptp had no MCP contract before this skill; this is the
      single source of truth for GitHub-Projects transport; it is a **pure prose contract** that reads
      no file, writes no file, runs no git command, and edits nothing; consumers **reference** it and
      never restate it. Name the sibling contracts it patterns after (`ptp-branch-guard`,
      `ptp-codex-mode`, `ptp-agent-roles`, `ptp-parallel-fanout`, `ptp-backlog`).
- [ ] Write a `## Which steps consult this skill` section listing the reader (`/ptp:backlog`), the four
      writers (`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, `/ptp:backlog-continue`),
      and the future consumers `0041_04` (read path) and `0041_05` (write path).
- [ ] Verify: the file's frontmatter parses and the skill directory name matches the `name:` field.

## 2. Add the tool-namespace derivation rule

- [ ] Add a `## Tool-namespace derivation` section carrying `design.md` §2.1's rule verbatim in shape:
      `sanitize(name)` replaces every character outside `[A-Za-z0-9_-]` with `_` and alters nothing else
      (hyphens preserved, case preserved); `namespace(name) = "mcp__" + sanitize(name) + "__"`;
      `fullName(bare) = namespace(serverName) + bare`.
- [ ] Include `design.md` §2.2's six-row evidence table (`mcp-github-git37`, `gtm-mcp-server`,
      `npm-registry`, `plugin:playwright:playwright`, `plugin:prd:go`, `claude.ai Facebook Ads`) so the
      rule is visibly derived from observation rather than asserted.
- [ ] State the rule as **a rule ptp applies**, explicitly **not** as a documented Claude Code
      guarantee, and state that the derived prefix is a **candidate, never an authority**.
- [ ] Add `design.md` §2.3's server-name table: `local-files` → the preflight never runs;
      `global-github-projects` → the fixed constant `github`; `custom-github-projects` →
      `backlog.mcpServer` (read **only** under that system, and owned by `0041_01`).
- [ ] State `design.md` §2.3's **explicit narrowing** of `0041_01`'s `global-github-projects` to the
      single server named `github`, with its reasons — a mismatch yields a loud `unavailable` naming the
      one prefix probed, the `custom-github-projects` repair *pointer* is now unconditionally available
      (while §6's conditional-repair table still branches on system and evidence), and it is one constant.
      Do **not** edit `skills/ptp-config/SKILL.md` or `commands/config.md` to reword the value's
      description; that surface is `0041_01`'s.
- [ ] **Decision recorded: option 1 was taken.** `0041_01`'s spec delta has been narrowed to name the
      fixed server `github` directly, matching this slice — see `design.md` §2.3's historical record of
      the resolved conflict. Write this section per **option 1** (`0041_01` narrows; the constant
      stands), which is now the only live shape — option 2 (discovery plus a sixth `ambiguous` verdict)
      was considered and not chosen, and would have invalidated task 3's closed set, task 4's algorithm,
      and task 5's message shape.
- [ ] Add the no-fuzzy-matching rule as an absolute: no scanning for `*project*`, no substituting a
      similarly-named server, no adopting a server the user did not name; `global-github-projects`
      probes `mcp__github__` **and nothing else**. Give the reason — three plausible GitHub servers can
      be live at once, and the cost of guessing wrong is a write to the wrong organization's board.
- [ ] Add the **literal-namespace containment rule**: no consumer composes an `mcp__` literal; consumers
      take `namespace` from the preflight record.
- [ ] Verify **as an assertion, both halves** (a print-only `grep` would pass whether the literal is
      present, absent, or duplicated): the literal exists here **and** nowhere else outside this change's
      folder —
      `grep -Fq "mcp__github__" skills/ptp-github-projects-mcp/SKILL.md && ! grep -rn "mcp__github__"
      --include=*.md . | grep -v "^./openspec/" | grep -v "^./skills/ptp-github-projects-mcp/SKILL.md:"`

## 3. Add the required-tool-set table

- [ ] Add a `## The required tool set` section with `design.md` §3's eight-row table: tier, bare name,
      and why the backlog needs it. Five read (`list_projects`, `get_project`, `list_project_fields`,
      `list_project_items`, `get_project_item`), three write (`add_project_item`, `update_project_item`,
      `delete_project_item`).
- [ ] State the closed-vocabulary rule in the same terms `ptp-backlog` uses for its nine problem codes:
      verbatim spellings, **no alias table, no fuzzy or suffix near-match, no "or equivalent"**, and if
      upstream names differ **this table is the single place corrected**.
- [ ] State that `get_project_item` exists in the read tier because `ptp-backlog`'s
      **never-a-blind-write** rule requires re-reading an entry immediately before modifying it.
- [ ] State the tier semantics: read tier gates reads (`0041_04`), read **plus** write gates writes
      (`0041_05`); a read-capable-but-not-write-capable server is reported distinctly rather than as an
      undifferentiated failure.
- [ ] Verify: exactly eight bare names appear, each exactly as spelled above, and no ninth tool name is
      introduced anywhere in the file.

## 4. Add the preflight algorithm, the corroboration rule, and the record

- [ ] Add a `## The preflight` section containing `design.md` §4's six-step algorithm block verbatim in
      shape: resolve system (→ `not-applicable` and **probe nothing** under `local-files`), resolve
      server (→ `misconfigured` on the **one** reachable condition — `backlog.mcpServer` is **unset**),
      derive namespace, probe all eight `fullName` values in **one** ToolSearch `select:` call
      **requesting at least eight results**, then compute the verdict. Carry `design.md` §4's
      **shorthand rule** above the block: every `return` is shorthand for the full seven-field record,
      **no branch returns a partial record**, and the record's shape is taken from the record section —
      so `not-applicable` and `misconfigured` carry `present: []` plus their defined `missing` value
      (`[]` and all eight) rather than omitting the fields.
- [ ] Carry `design.md` §4.0: step 2 restates **none** of `0041_01`'s validity rules and tests only for
      *unset*, because `0041_01`'s forgiving **per-key, per-layer** reader ignores a layer carrying an
      invalid `backlog.mcpServer` and leaves **the prior valid layer's value** in force — resolving to
      unset only when **no** layer supplies a valid value — and resolves a valid one **trimmed**; and
      because "empty after `sanitize()`" is unreachable by construction (`sanitize` preserves length).
      State the consequence explicitly: an invalid value does **not** by itself mean `misconfigured`, so a
      project layer's typo never discards a global layer's working server name. State that a future
      editor SHALL NOT re-add type/trim/sanitize branches here; such a correction belongs in `0041_01`.
- [ ] State the authority rule with its measured evidence (`design.md` §4.1): tool presence decides;
      connectivity does not. Both halves — a connectivity listing that **omits** a server whose tools are
      present, and servers reported **connected** that expose no Projects tools and no writes — must be
      stated as the reasons, so a future editor cannot "simplify" the design back into a connectivity
      check.
- [ ] Add `design.md` §4.2b's **definition of "present"** and its probe-failure rule: presence means the
      full tool name is **callable in this session**, established by the schema lookup **or** by the
      tool's appearance in the session's visible inventory **as a loaded, directly callable tool** —
      never by one mechanism alone, because a `select:`-style lookup can return nothing for tools that
      are loaded and callable.
- [ ] Carry §4.2b's **two-kinds-of-inventory-entry table and the deferred trap**, which is the rule most
      likely to be softened by mistake: a **loaded** entry (schema available, invocable now) counts as
      present; a **deferred** name-only entry — whose own listing says that until its schema is fetched
      only the name is known and a direct call fails — **does NOT**. State the consequence explicitly:
      a failed lookup whose eight names sit in the inventory as deferred resolves `unavailable`, **never**
      `ready`, because nothing was established as callable and a false `ready` would send
      `0041_04`/`0041_05` at tools they cannot invoke. State the symmetry too: a **successful** fetch of a
      formerly deferred name **does** count, so deferred is a starting state, not a disqualification.
- [ ] State the probe-failure rule and the **third** failure mode with its **anti-truncation rule**: a
      lookup that errors or returns nothing interpretable is retried **once**, then falls back to the
      inventory's **loaded** entries only, and is **never** resolved as `ready` **when neither the retry
      nor that fallback establishes the required tools** — scope the rule that way explicitly, because an
      unconditional "a failed lookup is never `ready`" would contradict the very case §4.2b exists to
      protect, where the loaded-inventory route confirms all eight and `ready` is correct despite the
      failed lookup; and because the lookup's
      maximum-results argument defaults to **5** — three short of the eight names probed — the single call
      SHALL request at least as many results as names it probes, while a returned set **smaller than the
      number requested** SHALL NOT by itself establish absence: the shortfall is resolved first by
      **re-requesting exactly the names not yet returned**, then by the loaded-inventory route. State that
      the query form is `select:<comma-separated exact full names>` and that the result-count floor binds
      **every** call — the initial probe *and* each re-request — since a re-request for six or seven
      outstanding names issued at the default cap of five would truncate a second time and mark callable
      tools missing on the very retry meant to rescue them. Note that
      this does not dissolve the partial-presence verdicts, because those routes confirm genuine absence.
      State the fail-safe direction and its reason: a false `unavailable` costs one config fix and prints
      the namespace and missing names, while a false `ready` would send `0041_04`/`0041_05` at an absent
      transport.
- [ ] Add the corroboration rule (`design.md` §4.2) with its three-row cause table. State that it runs
      **only** when zero required tools resolve, **only** to choose the likely-cause string, **never**
      changes the verdict, and that its own unavailability / timeout / error / a caller's read-only
      posture degrades the cause line rather than erroring.
- [ ] Carry §4.2's **non-mutating-is-an-assumption** rule: the corroboration mechanism must be a lookup
      the caller has established as **non-mutating**, and where that cannot be established — or the
      caller's read-only posture forbids shelling out — the step is **skipped** and the cause degrades to
      the third row. Do **not** state the command's read-only-ness as a documented guarantee; it is
      grounded in it being a listing subcommand, and skipping is always survivable because the probe
      never runs on the success path and never changes the verdict.
- [ ] Add the memoization rule (`design.md` §4.3): at most once per ptp invocation, memoized in memory on
      `(system, serverName)`, and **never persisted** — not to a cache file, not into
      `openspec/backlog.json` — with both reasons (a stale `ready` verdict outliving its configuration;
      persisting would turn the strictly read-only `/ptp:backlog` into a writer).
- [ ] Add the three anti-overclaim rules: it is **not a liveness monitor** (a mid-run failure is the
      caller's error path), **not an authorization guarantee** (a visible write tool says nothing
      about token `project` scope; permission errors belong to `0041_05`), and **not a completeness
      check on `backlog.*`** — `misconfigured` is scoped to the transport input this contract consumes
      (`backlog.mcpServer`), the board-identity keys `backlog.projectOwner` / `backlog.projectNumber`
      are **not read here** (they are `0041_04`'s), and `ready` means "the eight tools are callable",
      never "the backlog configuration is complete". Do **not** add a sixth verdict or broaden
      `misconfigured` to cover keys this contract never reads.
- [ ] Add the **lookup-failure cause rule and its precedence** (`design.md` §4.2c): when `present` is
      empty because the **lookup never resolved** (error / uninterpretable after one retry, loaded-inventory
      route established nothing — including the deferred-only case), the cause is the fixed `LOOKUP_CAUSE`
      naming the unresolved lookup, and `corroborate()` is **NOT** called. Only when the lookup **did**
      resolve and returned none of the eight is the corroborated server-shaped cause used. State the
      reason: a server-shaped cause would be false where nothing was ever successfully asked of the
      server, and this is the one cause in the contract that tells the user the fault may not be theirs.
- [ ] Add the **partial-presence cause rule** (`design.md` §4.2a) with its two fixed strings: the
      corroboration probe is **not** called for a partial-presence `unavailable` or for `read-only`
      (the server's presence is already established by the tools that resolved, so a "not resolvable"
      line would be false), and each gets a fixed cause naming what is only partly exposed. State that
      both are fixed strings, not probe results, so neither can fail.
- [ ] Add a `## The preflight record` section with `design.md` §5's JSON shape
      (`system`, `serverName`, `namespace`, `verdict`, `present`, `missing`, `cause`), its
      **field-by-verdict table** (every field defined under every verdict; `present`/`missing` always
      arrays and never null; under `misconfigured`, `missing` names all eight because they remain
      required while `present` is empty because nothing was looked for), and its five-row per-verdict
      reader/writer obligation table, including the `not-applicable` row that requires **no added line**
      and today's behavior exactly.
- [ ] Verify: the five verdict tokens `not-applicable`, `ready`, `read-only`, `unavailable`,
      `misconfigured` appear as a closed set, with no sixth verdict anywhere in the file.

## 5. Add the STOP-message shape and the skill's hard rules

- [ ] Add a `## The STOP message` section reproducing `design.md` §6's fenced example with its verbatim
      labels (`system:`, `server:`, `namespace:`, `required:`, `found:`, `missing:`, `likely cause:`,
      `repair:`), followed by the seven-item mandatory-content list. Carry `design.md` §6's
      **three-counts reconciliation table** (8 labels / 9 parts = the labels plus the unlabeled trailing
      prohibition line / 7 mandatory-content items, which group `required:` / `found:` / `missing:`),
      so a later editor cannot make the counts "agree" by deleting a row. Note the asymmetry inside that
      group: `required:` and `found:` carry **counts**, `missing:` carries **bare names** — never a count
      in place of the names.
- [ ] Carry §6's **conditional `system:` layer annotation**: the layer is printed only when the
      configuration resolution actually reports one, and otherwise renders as not reported — because the
      preflight record holds no provenance field and `0041_01`'s resolver defines no such output, so
      naming a layer would be a fabrication (and a convincing one, since "project config" is usually
      right). Include the cross-slice note that an unconditional annotation would require a `0041_01`
      resolver output this slice may not add.
- [ ] State **whose obligation the full shape is** (`design.md` §6) with its verdict-scoping table:
      `misconfigured` / `unavailable` stop every operation reaching the store, read or write, while
      `read-only` stops **writers only** and does **not** stop reads — the read tier fully resolved, which
      is why the tier split exists. A verdict never stops an operation whose required tier fully resolved.
      `/ptp:backlog` reaches no store today, so it owes the **header verdict line**, not the nine-part
      block. The fallback prohibition binds every command unconditionally regardless of what it renders.
- [ ] State that the invariant-label rule **also binds the reader's header line**: under `misconfigured`
      the header renders `server` and `namespace` as not produced and names `backlog.mcpServer`, never
      omitting them and never printing a namespace that was not derived.
- [ ] Add `design.md` §6's **repair table — all five rows**, which branches on what the **preflight**
      established rather than on corroboration alone, because `corroborate()` is not called for either
      partial-presence verdict (§4.2a) or for the lookup-never-resolved case (§4.2c) and those branches
      still owe a `repair:` value: **(i)** under **either** GitHub system, when the **lookup itself never
      resolved**, the line says re-run and names the **lookup mechanism** rather than the configuration as
      the likely fault, names **no** config key, and asserts nothing about any server — and this row
      **overrides** the per-system rows, since pointing at `backlog.mcpServer` there would contradict
      §4.2c's "the fault may not be theirs"; **(ii)** under `custom-github-projects`, anything else names
      `backlog.mcpServer`; **(iii)** under `global-github-projects` with the fixed server resolvable and
      exposing **no** Projects tools, only "enable the projects toolset"; **(iv)** under
      `global-github-projects` with the fixed server exposing **part** of the set (partial `unavailable`
      or `read-only`), the **server-side remedy for the missing tier** — enable the missing part of the
      toolset, or grant the token project scope for writes — with `/ptp:config` deliberately absent
      because the server is plainly there; **(v)** when the fixed name is **not** resolvable, it names
      `custom-github-projects` + `backlog.mcpServer` as an available next step without precondition, since
      `0041_01`'s narrowed contract no longer prohibits offering that remedy. Phrase branch (v) as a
      **route the user may take with a server they have** — it must **not** assert that another GitHub
      server exists, because this contract performs no discovery and establishes nothing about which other
      servers are available (spec delta, same rule). **Leave no stopping branch without a `repair:`
      value.**
- [ ] State that `missing` is listed by **bare name** in the required-tool table's order.
- [ ] Add `design.md` §6's **invariant-label rule** with its two-row rendering table: every label is
      emitted for every stopping verdict, and a value the failure path never produced — `server:`,
      `namespace:`, `found:`, `missing:` under `misconfigured`, which returns at algorithm step 2 — is
      rendered as explicitly not produced rather than omitted or faked. Verify the `misconfigured`
      wording claims no probe result.
- [ ] Add the **`server:` source annotation** table (`design.md` §6): under `custom-github-projects` the
      annotation is the supplying key `backlog.mcpServer`; under `global-github-projects` **no key
      supplies it**, so the annotation says the name is a fixed constant selected by `backlog.system`.
      **Never name a config key as the source where none supplied the value.**
- [ ] State that `missing:` carries the **bare names** for every stopping verdict — `misconfigured`
      included, where all eight are listed and marked not probed rather than reduced to a count.
- [ ] Add `design.md` §6.1's justification for the never-fall-back absolute — a silent fallback writes a
      local backlog the user believes is on their board, which is data loss by divergence discovered
      late; a STOP costs one config fix. State that the rule takes **no exception and no `--force`**.
- [ ] Add a `## Hard rules` section: pure prose contract (reads nothing, writes nothing, no git);
      never falls back to `local-files`; no fuzzy server or tool matching; no alias table; verdict never
      persisted; no consumer composes an `mcp__` literal; this skill implements no GitHub read or write
      path; it adds no config key and changes no other skill's contract.
- [ ] Add a `## Ordering against the store abstraction` section carrying `design.md` §7: preflight runs
      **first**, and the refusal reports **both** the preflight verdict **and** that the GitHub
      read/write paths are not implemented yet — with the reason either alone misleads. Attribute
      "backend not implemented" ownership to `0041_02` and "transport unusable" ownership to this skill.
- [ ] Verify: the phrase forbidding a `local-files` fallback appears in this file, and no sentence
      anywhere in it permits continuing after a non-`ready` verdict.

## 6. Wire the read-only verdict into `commands/backlog.md`

- [ ] Add one short subsection under the existing `## Output` material stating that **under a GitHub
      backlog system** the header additionally carries the preflight verdict line — the resolved system,
      the resolved server, the derived namespace, and (when the verdict is not `ready`) the missing tools
      and the **repair path** — and that the whole contract lives in `ptp-github-projects-mcp`, which must
      not be restated here. The repair path is **conditional per `design.md` §6's conditional-repair
      table**: name `/ptp:config` only where a configuration change can actually help, and the
      server-side repair where it cannot. Do **not** write "and `/ptp:config`" unconditionally — under
      `global-github-projects` with a resolvable `github` server that exposes no Projects tools, no
      configuration change helps — the fix is server-side (enable the toolset / grant scope), not a
      `/ptp:config` edit.
- [ ] State explicitly that under `local-files` **no line is added** and the rendering is unchanged.
- [ ] State the reader-side ordering rule from `design.md` §7.1: the verdict line rides in the header of
      **whatever `/ptp:backlog` renders** under a GitHub system — which today is `0041_02`'s non-silent
      unregistered-backend refusal. This subsection must **not** claim the entries view is rendered under
      a GitHub system, and must equally **not** assert that any section is absent: which sections appear
      is `0041_02`'s and the archived view requirement's to settle (`design.md` §8.1), and this slice's
      only demand is the header placement. Report **both** facts: the transport verdict and the missing
      backend implementation.
- [ ] Add one hard rule to the existing `## Hard rules` list: surfacing the verdict does not weaken the
      read-only guarantees — still no file created (**including `openspec/backlog.json`**), nothing
      modified or deleted, no git command, no `openspec validate`, no branch guard, and no
      `ptp-run-at-model` wrapping. State the corroboration probe's status **conditionally, per
      `design.md` §4.2** — it runs only in the zero-tools failure path, is repo-external, and must be a
      lookup the caller has **established as non-mutating**; where that cannot be established, or this
      command's read-only posture forbids shelling out, the probe is **skipped** and the cause line
      degrades. Do **not** assert its read-only-ness as an unconditional fact: §4.2 states it as an
      assumption with a skip fail-safe precisely because this command creates no file at all.
- [ ] Verify by diff that **nothing else in the file changed** — no row of the entries table, no
      ready-set suppression rule, no attention-section rule, no stale-`in-progress` wording, and no
      output section 2–6.

## 7. Add the up-front writer refusal to `/ptp:backlog-add` and `/ptp:backlog-edit`

- [ ] In `commands/backlog-add.md`, add a preamble step before any backlog read or write: when the
      resolved `backlog.system` is a GitHub system, invoke `ptp-github-projects-mcp`'s preflight
      **first**; on any verdict other than `ready` emit the STOP message and stop; on `ready`, still
      refuse, stating that the GitHub write path is not implemented yet (`0041_05`). Report **both**
      facts in the non-`ready` case too. Under `local-files`, the command behaves exactly as today.
- [ ] Add the same preamble to `commands/backlog-edit.md`, adapted only in which command it names.
- [ ] In both files, state the never-fall-back rule explicitly: the command does **not** write
      `openspec/backlog.json` as a substitute for the configured board.
- [ ] Verify: both files reference `ptp-github-projects-mcp` and **restate none** of its tool table,
      namespace rule, or verdict definitions; and neither file's existing detection, transition, or
      recovery prose changed (diff check).

## 8. Add the up-front writer refusal to `/ptp:backlog-run` and `/ptp:backlog-continue`

- [ ] Add the task-7 preamble to `commands/backlog-run.md`, placed so it runs **before** the runner
      selects any entry or starts any round.
- [ ] Add the task-7 preamble to `commands/backlog-continue.md`, placed so it runs **before** the
      single-candidate search that resolves the halted entry.
- [ ] In both files, state the never-fall-back rule and the both-facts rule as in task 7.
- [ ] Verify by diff that no round, halt, resume, or archive-gate behavior in either file changed, and
      that both files reference the skill without restating it.

## 9. Document in `README.md`

- [ ] Add one row to the existing `## Skills` table for `ptp-github-projects-mcp`, in the same register
      as the `ptp-backlog` / `ptp-parallel-fanout` rows: what it owns (the namespace derivation rule, the
      closed eight-tool two-tier set, the capability preflight and its five verdicts, the preflight
      record, the STOP shape and the never-fall-back absolute), that it is a **pure prose contract** that
      probes nothing on its own and edits nothing, and that this slice defines it while `0041_04` /
      `0041_05` are its first consuming read/write paths. **Every other ptp skill has a row in this
      table** — omitting one for the new skill would leave it absent from the plugin's skill index. Write
      the row with **no `mcp__…__` literal** (task 2's containment invariant).
- [ ] Add one subsection, placed adjacent to the existing `### Backlog` material rather than in
      `## Configuration` (the `backlog.*` config surface is `0041_01`'s to document), covering: the two GitHub backlog systems and how each resolves its namespace
      (`global-github-projects` → the fixed server name `github`; `custom-github-projects` → the
      sanitized `backlog.mcpServer`) — describe the derivation **without writing any `mcp__…__`
      literal**, so the containment invariant of task 2 and task 10 holds and README does not become a
      second place the prefix is spelled; the eight required Projects tools grouped by read/write tier, the five
      verdicts and what each means for readers and writers, and — plainly — that a failed preflight is a
      STOP that **never** falls back to `local-files`.
- [ ] State plainly that this slice ships **no** GitHub read or write path: under a GitHub system every
      writer refuses, reporting **both** the preflight verdict and that the read/write paths do not exist
      yet; and `/ptp:backlog` renders `0041_02`'s unregistered-backend refusal **with the preflight
      verdict line in its header**. Two things not to write: **not** "`/ptp:backlog` shows only the
      verdict" (that omits the refusal half and contradicts the both-facts rule of `design.md` §7/§7.1),
      and **not** "no entries view" or any other claim about which sections appear below the header —
      this slice takes no position on that (`design.md` §8.1, `proposal.md > Success criteria` 4).
      Use the "deliberately inert" framing earlier slices used.
- [ ] Mention the most likely repair for the modal failure — a GitHub MCP server whose `projects`
      toolset is disabled or whose token lacks `project` scope — without instructing the user to change
      any file ptp owns.
- [ ] Verify: the `## Skills` table carries exactly one new row and it names
      `ptp-github-projects-mcp`; no version-history row was added; `README.md` contains **no** `mcp__`
      literal; and `.claude-plugin/plugin.json` / `.claude-plugin/marketplace.json` are untouched.

## 10. Verification

Every check is a **pre-archive** check, run against the working tree with this change applied and not
yet archived. Archiving is not part of this change.

**Every check below is one of exactly two kinds, and each item says which.** A `grep` or
`git diff --name-only` whose output a reader is merely expected to eyeball is not a check — it passes
silently when nobody reads it, and the point of this task is to make an under-complete implementation
*detectable*.

- **(A) Mechanized assertion** — a command whose **non-zero exit** (or whose `FAIL:` line, for the
  loops) is the violation signal. Prefer this wherever the property is decidable by string presence.
- **(B) Named review criterion** — a judgment a reader must make, stated with a **closed, enumerated
  test** so two readers reach the same verdict. Allowed only where no string test decides the property
  (semantic inertness, ordering of prose, "is this sentence a permission"). A (B) item SHALL NOT be
  phrased with an open-ended predicate like "no synonym" or "nothing else changed"; it SHALL name the
  exact tokens or sentences to look for.

- [ ] **Containment, POSITIVE half — the literal must actually EXIST in the one allowed place:**
      `grep -Fq "mcp__github__" skills/ptp-github-projects-mcp/SKILL.md` — it SHALL exit `0`.
      Success criterion 2 says the literal appears in **exactly one** skill file; the negative assertion
      below only enforces the *at-most-one* half and **passes when the literal is absent everywhere**
      (verified: with no skill file present, the negative pipeline exits `0`). Without this positive
      assertion, a skill that never states the `global-github-projects` prefix would satisfy the check
      that exists to guarantee it does.
- [ ] **Containment, NEGATIVE half (asserting form):**
      `! grep -rn "mcp__" --include=*.md . | grep -v "^./openspec/" | grep -v "^./skills/ptp-github-projects-mcp/SKILL.md:" | grep -v "^./skills/ptp-prd/SKILL.md:"`
      — this exits non-zero the moment an `mcp__` literal appears anywhere outside the new skill, the
      change folder, and the one pre-existing `mcp__atlas-engine__engine_preflight` reference in
      `skills/ptp-prd/SKILL.md` (which this change must leave untouched). The bare pipeline without the
      leading `!` and the two allow-list filters only *prints*, and so cannot fail.
- [ ] **(A) Closed tool set — every required name is present where it must be:**
      `rc=0; for t in list_projects get_project list_project_fields list_project_items get_project_item
      add_project_item update_project_item delete_project_item; do
      grep -Fqw "$t" skills/ptp-github-projects-mcp/SKILL.md || { echo "FAIL: $t missing from SKILL"; rc=1; };
      grep -Fqw "$t" openspec/changes/0041_03_github-projects-mcp-dispatch/specs/github-projects-mcp/spec.md
      || { echo "FAIL: $t missing from spec"; rc=1; }; done; exit $rc`
      — **`-Fqw`, not `-q`**: with a plain substring search `get_project` is satisfied by
      `get_project_item`, so a skill that omitted `get_project` entirely would pass. `-w` requires a whole
      word (and `_` counts as a word character, so `get_project` does **not** match inside
      `get_project_item`), and `-F` keeps the names literal. Verified both ways before being written here.
- [ ] **(B) No ninth tool and no alias — scoped to the TABLE, never to the prose:** in
      `skills/ptp-github-projects-mcp/SKILL.md`, the required-tool table has **exactly eight data rows**,
      each naming one of the eight bare names above, and no row names anything else. Count the rows:
      `test "$(awk '/^\| *(Tier|tier) *\|/{t=1;next} t&&/^\|/{n++} t&&!/^\|/{exit} END{print n}'
      skills/ptp-github-projects-mcp/SKILL.md)" = 9` (eight data rows plus the table's separator row) —
      adjust the row count only if the table gains a separator style, never to accommodate a ninth tool.
      **Do NOT word-ban `alias` / `near-match` / `or equivalent`:** task 3 *requires* the skill to say
      "no alias table, no fuzzy or suffix near-match, no 'or equivalent'", so a negative grep on those
      strings would fail a **correct** implementation. The closed set is enforced by the table's contents,
      not by forbidding the vocabulary used to describe the rule.
- [ ] **(A) Closed verdict set — the five tokens are present in the skill:**
      `rc=0; for v in not-applicable ready read-only unavailable misconfigured; do
      grep -q "$v" skills/ptp-github-projects-mcp/SKILL.md || { echo "FAIL: verdict $v missing"; rc=1; };
      done; exit $rc`
- [ ] **(B) No sixth verdict — scoped to the ENUMERATION, never to the prose:** the skill's verdict
      enumeration (the `verdict:` union in the record shape, and the per-verdict obligation table) lists
      **exactly five** values, and every `verdict` value named anywhere in the file is one of those five.
      Read the record shape's union and the obligation table's rows and confirm the count is five.
      **Do NOT word-ban candidate tokens:** the skill legitimately contains the word `partial` (task 4
      requires the "partial-presence cause rule"), and `unusable` / `unknown` appear in cause strings, so
      a negative grep on those words would fail a **correct** implementation. This replaces the earlier
      open-ended "no synonym", which no two readers would decide the same way. (Option 2 — a sixth
      `ambiguous` verdict — was considered and not chosen; the closed five-verdict set is final.)
- [ ] **(A) Fallback prohibition present in all six required places:**
      `rc=0; for f in skills/ptp-github-projects-mcp/SKILL.md commands/backlog-add.md
      commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md
      openspec/changes/0041_03_github-projects-mcp-dispatch/specs/github-projects-mcp/spec.md; do
      grep -qi "local-files" "$f" || { echo "FAIL: no local-files prohibition in $f"; rc=1; }; done;
      exit $rc`
- [ ] **(A) Fallback prohibition is phrased as a prohibition — POSITIVE assertion, per file:**
      `rc=0; for f in skills/ptp-github-projects-mcp/SKILL.md commands/backlog-add.md
      commands/backlog-edit.md commands/backlog-run.md commands/backlog-continue.md
      openspec/changes/0041_03_github-projects-mcp-dispatch/specs/github-projects-mcp/spec.md; do
      grep -qiE "(does|do) NOT fall back|SHALL NOT fall back|never falls? back" "$f" || { echo
      "FAIL: no prohibition phrasing in $f"; rc=1; }; done; exit $rc`
- [ ] **(B) No permissive fallback sentence anywhere — by inspection of a bounded hit list, NOT by a
      forbidden-substring pattern.** A "forbidden substring" grep for `fall back to local-files` is
      **self-failing**: it matches the prohibition sentence itself (*"ptp does **NOT** fall back to
      `local-files`"* contains that substring — the `NOT` precedes the phrase rather than intervening in
      it), and a ban on `--force` fails a correct implementation too, since task 5 *requires* the skill to
      say "no exception and no `--force`". Instead: list every mention with
      `grep -rn "local-files" --include=*.md . | grep -v "^./openspec/"` and read each hit, confirming
      **every** sentence about falling back to `local-files` is a prohibition and none is a permission, an
      exception, or an override.
      **Measured baseline: `local-files` occurs 0 times outside `openspec/` in the pre-change tree**, so
      every hit is one this slice or a sibling added and the list stays small — that is what makes this
      criterion workable. Do **not** widen the pattern to the generic `fall(s)? back`: that alternation
      matches ~66 pre-existing lines across ~30 unrelated files (`ptp-version`'s GitHub-raw fallback,
      `ptp-config`'s forgiving-reader fallback, and so on), which would bury the signal and make the
      criterion unreadable rather than bounded.
      Note the earlier scope wording "no file **in the repository**" was overstated while the command
      excluded `openspec/`: the archived specs under `openspec/specs/` are out of this slice's scope, and
      the change folder's own delta is checked by the positive assertion above.
- [ ] **(A) Scope — no GitHub read/write path implemented:** **all eight** bare names (not a subset —
      an earlier draft listed only four, so an implementation could have added `list_projects`,
      `get_project`, `list_project_fields`, or `get_project_item` to a command and passed) appear **only**
      in the new skill, `README.md`, and the change folder:
      `! grep -rnE "list_projects|get_project|list_project_fields|list_project_items|get_project_item|add_project_item|update_project_item|delete_project_item" --include=*.md .
      | grep -v "^./openspec/" | grep -v "^./skills/ptp-github-projects-mcp/SKILL.md:" | grep -v "^./README.md:"`
      (`get_project` is a prefix of `get_project_item`, which is harmless here: both are required names
      and any hit outside the three allowed locations is a failure regardless of which one matched.)
- [ ] **(B) Inertness under the default system — closed test:** in `git diff HEAD -- commands/backlog.md`,
      **every** added line either (i) sits inside the new GitHub-conditional subsection, or (ii) is the
      one added hard-rule bullet; and **no** line is *removed* or *modified* — added-only. A removed or
      modified line is the failure signal, because the `local-files` rendering path is exactly the text
      that was already there. Assert the added-only half with
      `! git diff HEAD -- commands/backlog.md | grep -E "^-[^-]"`.
- [ ] **Intended files touched (path-scoped, not a global tree assertion):** this slice creates
      `skills/ptp-github-projects-mcp/SKILL.md` and modifies exactly `README.md`,
      `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
      `commands/backlog-run.md`, `commands/backlog-continue.md`. Use a **per-path assertion that can
      actually fail** — `git diff --name-only` merely *lists* what changed and exits `0` whether a path
      is in the list or not, so it can never report a missing edit, and a `<placeholder>` pathspec is not
      executable at all:
      `rc=0; for f in README.md commands/backlog.md commands/backlog-add.md commands/backlog-edit.md
      commands/backlog-run.md commands/backlog-continue.md; do git diff --quiet HEAD -- "$f" && { echo
      "FAIL: no edit in $f"; rc=1; }; done; test -f skills/ptp-github-projects-mcp/SKILL.md || { echo
      "FAIL: skill file missing"; rc=1; }; exit $rc` — note the `rc` accumulator and the trailing
      `exit $rc`: **without them the loop exits `0` even after printing every failure**, because a shell
      loop reports only its last command's status. (`git diff --quiet` exits `0` when a path has **no**
      change, which is exactly the defect being hunted, hence the inverted sense.)
      Note what this check **cannot** do: being path-scoped, it detects nothing about files outside the
      six, so it is a *did-I-touch-all-of-these* check, never a *did-I-touch-only-these* check — the
      latter is unavailable in a concurrently-authored tree (see the next sentence) and the
      protected-files check below is what bounds the blast radius instead.
      **Do NOT** assert that the whole working tree outside the change folder contains only these paths:
      `0041_01` and `0041_02` are **concurrently authored** by design (`0041_02` is editing
      `skills/ptp-backlog/SKILL.md` — `proposal.md > Non-goals`), so a global `git status --porcelain`
      set-equality check can fail on a correct implementation of this slice, and it silently presumes a
      clean starting tree that this slice does not require.
- [ ] **Protected files byte-identical (this is the real guard) —** ONE command, over **every** path
      `proposal.md > Impact > Explicitly untouched` names that no sibling slice edits — the five sibling
      contract skills included, since a path-scoped check that omits them would pass after an unintended
      edit to `ptp-codex-mode`, `ptp-run-at-model`, or `ptp-branch-guard`:
      `git diff --quiet HEAD -- workflows/ .claude-plugin/plugin.json .claude-plugin/marketplace.json
      skills/ptp-branch-guard/ skills/ptp-run-at-model/ skills/ptp-codex-mode/ skills/ptp-agent-roles/
      skills/ptp-parallel-fanout/`
      — it SHALL exit `0`. Two mistakes to avoid, both of which silently disable the guard:
      **(a)** do not split it into separate fragments — a bare `git diff --quiet HEAD --` with the paths
      detached is a whole-tree check, which fails on the concurrently-authored siblings;
      **(b)** use the **`.claude-plugin/` prefix for both manifests** — `git diff --quiet HEAD --
      marketplace.json` names a path that exists nowhere in the repository and exits `0`
      unconditionally, so a bare `marketplace.json` pathspec makes the guard vacuous rather than loud.
      `skills/ptp-config/SKILL.md`, `commands/config.md`, and `skills/ptp-backlog/SKILL.md` are
      **deliberately absent** from this command — they belong to the hunk-inspection check below, because
      a sibling slice legitimately edits each of them.
- [ ] **Untracked additions in protected paths (the gap `git diff` cannot see):** `git diff` compares
      **tracked** content only, so a brand-new untracked file dropped into `workflows/` or
      `.claude-plugin/` — or into any of the five protected skill directories — slips past the assertion
      above entirely. Add:
      `test -z "$(git status --porcelain -- workflows/ .claude-plugin/ skills/ptp-branch-guard/
      skills/ptp-run-at-model/ skills/ptp-codex-mode/ skills/ptp-agent-roles/
      skills/ptp-parallel-fanout/)"` — it exits non-zero if anything in those paths is added, modified, or
      untracked. This slice creates no file in any of them, so the expected result is an empty status.
- [ ] **Sibling-edited files: hunk inspection, not a clean-tree assertion.** `git diff --quiet` is a
      *tree* check, not an *attribution* check, so it can fail on a correct implementation of this slice
      wherever a concurrently-authored sibling legitimately edits the same file. Three files are in that
      position and SHALL be checked **by hunk inspection** — no hunk in them belongs to this slice —
      rather than by asserting cleanliness:
      `skills/ptp-config/SKILL.md` and `commands/config.md` (**`0041_01`** owns every config key and menu
      entry and edits both), and `skills/ptp-backlog/SKILL.md` (**`0041_02`** edits it — `proposal.md >
      Non-goals`). Inspect with
      `git diff HEAD -- skills/ptp-config/SKILL.md commands/config.md skills/ptp-backlog/SKILL.md`
      and confirm every hunk is attributable to a sibling slice. An empty diff satisfies this trivially.
- [ ] **No config key added:** the check is a **diff** inspection, not a text grep — a `grep` for
      `backlog.system` / `backlog.mcpServer` in `skills/ptp-config/SKILL.md` and `commands/config.md`
      will legitimately **hit** once `0041_01` has landed those keys, and a grep hit or miss says nothing
      about *who* wrote it. Run
      `git diff HEAD -- skills/ptp-config/SKILL.md commands/config.md` and confirm no hunk adding,
      renaming, or re-describing any `backlog.*` key is attributable to this slice (those keys are
      `0041_01`'s). A clean diff satisfies it trivially; a non-empty diff is satisfied only by
      attribution.
- [ ] **(A) Ordering rule present in all four writers:**
      `rc=0; for f in commands/backlog-add.md commands/backlog-edit.md commands/backlog-run.md
      commands/backlog-continue.md; do grep -q "ptp-github-projects-mcp" "$f" || { echo "FAIL: no skill
      reference in $f"; rc=1; }; done; exit $rc`
- [ ] **(B) Ordering rule is stated correctly — closed test:** in each of those four files the preamble
      says, in order, (i) invoke the preflight **first**, (ii) on a non-`ready` verdict emit the STOP and
      stop, (iii) on `ready` still refuse because the GitHub write path is not implemented yet, and
      (iv) **both** facts are reported in the non-`ready` case too. A preamble missing (iv), or one that
      places the not-implemented refusal before the preflight, is the failure signal.
- [ ] **(B) Cross-slice precondition gate — SATISFIED.** `design.md` §2.3 previously stated the
      `global-github-projects` conflict as a precondition on applying either slice. **The option-1
      decision has been taken and recorded**: `0041_01`'s spec delta was narrowed to name the fixed
      server `github` directly, matching this slice's delta as written. Verify this still holds at apply
      time (re-read `0041_01`'s current `specs/config/spec.md` for the fixed-server language) before
      treating this item as satisfied — an unresolved or reverted decision would be the failure signal.
      **Scope note — `0041_02` is deliberately NOT gated here.** `design.md` §8.1's
      `MODIFIED`-carve-out obligation is recorded as an **input to `0041_02`** owned by `0041_02`, not as
      a precondition on this slice: this slice's delta takes no position on section omission and is
      satisfiable either way. Adding a gate on it would contradict §8.1's ownership finding. Track it as
      a cross-slice obligation, not a completion gate for `0041_03`.
- [ ] `npx -y openspec validate 0041_03_github-projects-mcp-dispatch --strict` passes.
- [ ] *(Informational, post-archive — NOT a completion gate.)* After `/ptp:archive`,
      `npx -y openspec list --specs` will show a new `github-projects-mcp` capability with six
      requirements.
