# Tasks — 0041_01_backlog-system-config

**Goal:** Add four `backlog.*` ptp config keys — `system`, `mcpServer`, `projectOwner`,
`projectNumber` — with their strict editor surface, their layered forgiving resolver, and the cross-key
completeness rule, consumed by nothing.

**Architecture:** Markdown contract files only. The writer surface is the parameter registry plus seven
other enumeration sites in `skills/ptp-config/SKILL.md` (mirrored in `commands/config.md`); the reader
surface is one new purely-additive section in `skills/ptp-backlog/SKILL.md`. See `design.md`.

**Tech stack:** Markdown. No code, no dependencies, **no test framework** — every task's test cycle is
a `grep` or `diff` assertion (`design.md` §7).

## Global constraints

- **Zero behavior change.** No `/ptp:backlog*` command or skill behavior may move. The epic backlog
  remains `openspec/backlog.json` under every configured value, because nothing reads the keys.
- **Registry count: twelve → sixteen**, in every place that states a count.
- **Exactly one** `backlog` parent shape-validation rule and **exactly one** `backlog` parent-creation
  clause, shared by all four keys — never four copies (`design.md` §3.3).
- **Enum values verbatim and lowercase:** `local-files`, `global-github-projects`,
  `custom-github-projects`. No synonyms, no capitalisation, no fourth value.
- **One deliberate non-`backlog` edit.** `commands/config.md`'s hard-rules list is missing rules for
  `codex.model` and `codex.reasoningEffort` — a **pre-existing** violation of the `config` spec's
  every-enumeration-agrees requirement. Task 7 closes it in two bullets, because this change re-states
  that requirement at sixteen parameters and its parity check cannot otherwise pass. This is the only
  in-scope edit not about a `backlog.*` key; nothing else unrelated may be touched.
- **Never commit or push.** Committing is the user's call, not this change's.
- Files that may be modified: `skills/ptp-config/SKILL.md`, `commands/config.md`,
  `skills/ptp-backlog/SKILL.md`, `README.md`, and this change folder. Nothing else.

Tasks are sequential. Task 10 is the verification task mapping to `proposal.md > Success criteria`.

---

## 1. Add the four registry entries

- [ ] In `skills/ptp-config/SKILL.md`, append four entries to the `parameters = [...]` array
      **after** the `parallel.maxConcurrency` entry, exactly as given in `design.md` §3.1:
      `backlog.system` (label *Epic backlog system*, `jsonPath ["backlog","system"]`, kind `enum`,
      three values each with its one-line description, `default: "local-files"`);
      `backlog.mcpServer` (*Backlog MCP server*, `["backlog","mcpServer"]`, kind `string`,
      `default: undefined  // unset`); `backlog.projectOwner` (*Backlog project owner*,
      `["backlog","projectOwner"]`, kind `string`, `default: undefined  // unset`);
      `backlog.projectNumber` (*Backlog project number*, `["backlog","projectNumber"]`, kind
      `integer`, `default: undefined  // unset`).
- [ ] Verify: the array holds **sixteen** entries and the four new ones sit last, in the order
      `system`, `mcpServer`, `projectOwner`, `projectNumber`.

## 2. Update the count sentence and the Step-2 menu

- [ ] In `skills/ptp-config/SKILL.md`, change "The registry currently holds twelve entries" to
      **sixteen**.
- [ ] Append four entries to the Step-2 numbered menu as items **13–16**, in registry order:
      `**Epic backlog system** (backlog.system)`, `**Backlog MCP server** (backlog.mcpServer)`,
      `**Backlog project owner** (backlog.projectOwner)`,
      `**Backlog project number** (backlog.projectNumber)`.
- [ ] Verify: the menu runs 1–16 with no gap or duplicate and its order matches the registry array
      order exactly.

## 3. Add the `backlog` parent shape-validation rule (one rule, four keys)

- [ ] In `skills/ptp-config/SKILL.md` Step 3 (shape validation), add **one** bullet in the same shape
      as the existing shared-parent bullets: "For `backlog.system`, `backlog.mcpServer`,
      `backlog.projectOwner`, or `backlog.projectNumber` (all four share the same `backlog` parent):
      if `backlog` exists but is not an object (e.g. `{"backlog":"local-files"}` or
      `{"backlog":null}`), STOP."
- [ ] Add `backlog` to the existing "Absent parents (`codex`, `review`, `roles`, `telemetry`, or
      `parallel` not present in the root) are fine" sentence, so it reads
      `codex`, `review`, `roles`, `telemetry`, `parallel`, or `backlog`.
- [ ] Verify: exactly **one** new bullet was added — not four — and the existing parents' bullets are
      unchanged.

## 4. Add the Step-4 value-selection subsections

- [ ] Add a `#### kind = enum (e.g. backlog.system)` subsection in the same shape as the six existing
      enum subsections: the three values with their one-line descriptions from `design.md` §2.2,
      "These are the only options. **Never write a value that is not in the entry's `values` list.**",
      and the reject-and-re-prompt sentence for free-form input (e.g. `github`, `local`,
      `Local-Files`).
- [ ] In the same subsection, state the **cross-key requirement** as a one-line-per-value gloss from
      `design.md` §4.3: `local-files` needs nothing further; `global-github-projects` needs
      `projectOwner` + `projectNumber`; `custom-github-projects` needs `mcpServer` +
      `projectOwner` + `projectNumber`.
- [ ] Add a `#### kind = string (e.g. backlog.mcpServer, backlog.projectOwner)` subsection. For
      `mcpServer`: accept any non-empty trimmed string (the `codex.model` rule), reject
      empty/whitespace-only, and state that the key is **ignored** under `local-files` and under
      `global-github-projects` — it is meaningful only under `custom-github-projects`. For
      `projectOwner`: accept a non-empty trimmed string containing no `/`, no internal whitespace, and
      no `://`; reject anything else and say why when rejecting ("paste the org or user **login**, not
      the board URL").
- [ ] In the existing `#### kind = integer` subsection, add `backlog.projectNumber` to the heading's
      example list and state its bound prose: a positive integer `>= 1` with **no upper bound**
      (project numbers are unbounded per owner), written as a JSON number.
- [ ] Add the **not-yet-consumed note** to the `backlog.system` subsection (see task 8): no ptp command
      reads any `backlog.*` key yet — first consumers are `0041_02`…`0041_06` — so setting these keys
      changes nothing today and the epic backlog stays `openspec/backlog.json`.

## 5. Extend the Step-5 parent-creation clause

*(No Step-3 edit is in scope. Step 3's existing generic rule — `Current value: unset (default:
<entry.default>)` — already covers all four new keys, exactly as it covers `codex.model`'s
`default: undefined` today, so the spec delta's "Unset keys report unset before editing" scenario is
satisfied without touching Step 3. `design.md` §3.3's eight-site table lists no Step-3 default-display
site for the same reason.)*

- [ ] In `skills/ptp-config/SKILL.md` Step 5 (safe merge-write, parent creation), extend the existing
      clause with **one** addition: "for `backlog.system`, `backlog.mcpServer`,
      `backlog.projectOwner`, or `backlog.projectNumber`: create `backlog` as `{}`".
- [ ] Verify: **one** clause covers all four keys, and no second parent-creation clause was
      introduced.

## 6. Update the error-handling table and hard rules

- [ ] Add these rows to `skills/ptp-config/SKILL.md`'s error-handling table:
      - `backlog` present but not an object (`"backlog":"local-files"`, `"backlog":null`) — applies to
        all four `backlog.*` keys alike → STOP, report, do **not** overwrite.
      - `backlog` absent → Created as `{}` on write; not clobbering.
      - `backlog.system` selection outside `local-files|global-github-projects|custom-github-projects`
        → Not offered — the enum menu only presents the three valid values.
      - `backlog.mcpServer` input empty or whitespace-only → Reject, re-prompt; do NOT write.
      - `backlog.projectOwner` input empty, whitespace-only, or containing `/`, internal whitespace, or
        `://` → Reject, re-prompt; do NOT write.
      - `backlog.projectNumber` input non-integer (`7.5`, `"7"`, `abc`), zero, or negative → Reject,
        re-prompt; do NOT write.
- [ ] Add four hard rules, one per key, in the voice of the existing ones: never write an out-of-enum
      `backlog.system`; never write an empty or whitespace-only `backlog.mcpServer`; never write a
      `backlog.projectOwner` containing `/`, internal whitespace, or `://` (so the editor can never
      store a URL where a login belongs); never write a non-positive or non-integer
      `backlog.projectNumber`.
- [ ] Verify: every one of the eight sites in `design.md` §3.3 now lists all four keys.

## 7. Update `commands/config.md`

- [ ] Add all four keys to the frontmatter `description:` parameter list.
- [ ] Add them to the body's parenthetical enumeration and change "twelve in all" to
      **sixteen in all**.
- [ ] Add four hard rules mirroring task 6's, and note that **no command reads any `backlog.*` key
      yet**.
- [ ] **Pre-existing-parity repair (required, and the one edit in this change not about `backlog.*`).**
      `commands/config.md`'s hard-rules list currently covers ten of the twelve parameters — it has no
      rule for `codex.model` or `codex.reasoningEffort`, while `skills/ptp-config/SKILL.md`'s list
      covers all twelve. The `config` spec's every-enumeration-agrees requirement (which this change
      re-states and extends to sixteen) is therefore already violated, and the next bullet's parity
      check cannot pass without closing it. Add the two missing hard rules, worded from their
      `skills/ptp-config/SKILL.md` counterparts: never write an empty or whitespace-only `codex.model`;
      never write an out-of-enum `codex.reasoningEffort` (only `minimal`, `low`, `medium`, `high`).
      Two bullets, nothing else — do **not** otherwise reshape the hard-rules list.
- [ ] Verify: `commands/config.md` and `skills/ptp-config/SKILL.md` enumerate the identical set of
      sixteen parameters — including the hard-rules enumeration, which now covers all sixteen in both
      files.

## 8. Add the resolver section to `skills/ptp-backlog/SKILL.md`

- [ ] Insert a new top-level `## Backlog system configuration` section **immediately after
      `## The file` and before `## Schema (v1)`** (`design.md` §4.1). Nothing above or below it moves.
- [ ] Include the four-key table from `design.md` §2.2 (key, kind, default, meaning) and the
      `backlog.system` value table with its three values.
- [ ] State the `global-github-projects` scoping note from `design.md` §2.2: the value means "the one,
      statically-known official GitHub-plugin MCP server" — no environment scan, no discovery, no
      ambiguity handling at this layer. State that this slice fixes only that there is exactly **one**
      such server: its **concrete MCP name** is a dispatch-layer constant `0041_03` owns and keeps in
      one place (so a rename is a one-line correction, and no Claude Code tool-naming detail lands in
      user-facing config), and whether that fixed server is actually present and usable is
      `0041_03`'s **preflight** concern, checked when a command tries to use it, not a resolution-time
      state here. A user whose environment exposes more than one GitHub-flavored server, or none, uses
      `custom-github-projects` + `backlog.mcpServer` to name the intended one explicitly — which is why
      the third enum value exists. Whatever `0041_03` does when the fixed server is absent or unusable,
      it may not be the silent downgrade the next bullet prohibits.
- [ ] Include the layered per-key resolution pseudocode from `design.md` §4.2 verbatim in shape:
      defaults, global then project, each key evaluated **independently**, invalid layer ignored,
      "never throw, never STOP", default only when no layer supplied a valid value.
- [ ] State the case rule **explicitly** (`design.md` §4.2): strings are trimmed, enum comparison is
      **case-sensitive** against the three lowercase values, so `"Local-Files"` is an invalid layer and
      is ignored — degrading toward `local-files`, the direction that keeps data where it already is.
      Name the divergence rather than implying a universal precedent: `review.minSeverity` is
      case-**in**sensitive and does **not** trim, the opposite on both axes, because its fail-safe
      direction is opposite (refusing a padded value there prevents promotion to a
      finding-suppressing threshold; tolerating a padded value here prevents a silent fall back to
      `local-files`). The other enum readers state no case rule at all.
- [ ] Include the cross-key completeness table from `design.md` §4.3 (required / ignored per system),
      state that it is evaluated **once on the resolved combination, never per layer** (with the
      key-by-key-precedence reason), and that its output is a **verdict** — the four values plus
      `complete: true|false` plus, when false, the names of the missing required keys. `local-files` is
      always complete. A set-but-ignored key is reported as ignored, never as an error.
- [ ] State the two prohibitions from `design.md` §4.3 explicitly: resolution **never throws or
      STOPs**, and an incomplete GitHub configuration is **never silently rewritten to `local-files`**
      — the refusal is a consumer's obligation (`0041_02`…`0041_06`), because a silent downgrade would
      write backlog data locally while the user believes it is on a shared board.
- [ ] State that the no-silent-downgrade prohibition is **not limited to cross-key incompleteness**,
      and record the **two unactionable server states** (one per GitHub system, never conflated) and
      their required reports — a `global-github-projects`
      configuration is complete as soon as owner and number are set, so it can be complete and still not
      actionable:
      **(a) the fixed official-plugin server is absent or unusable** → refuse and report
      *unavailability*; no discovery, no alternate server, no ambiguity handling at this layer;
      **(b) `custom-github-projects` whose named server is absent or unusable** → refuse and report
      *named-server-unavailable*, quoting the configured `backlog.mcpServer`, never substituting another
      server and never behaving as though `global-github-projects` had been configured.
      In **both** states the epic backlog must **not** be read from or written to
      `openspec/backlog.json` as though `local-files` had been configured. Preflight mechanics stay
      with `0041_03`; the prohibition binds whatever it finds.
- [ ] State the **success case** alongside them (`design.md` §4.3): a resolved GitHub system addresses
      the board named by `projectOwner` + `projectNumber` through a specific server — for
      `custom-github-projects` the server in `mcpServer`, for `global-github-projects` the fixed
      official-plugin server, present and usable — and a consumer never selects a server arbitrarily.
      Note that completeness is a statement about the four resolved **values**, never about the
      environment they name, which is why a complete configuration can still be unactionable.
- [ ] Document the cross-layer half-configuration hazard from `design.md` §4.4 as accepted and **not**
      enforced.
- [ ] State the strict-editor / forgiving-reader complementarity in the same terms `ptp-config` and
      the `review.*` resolvers already use.
- [ ] Add the **not-yet-consumed note** naming `0041_02`…`0041_06` as the first consumers.
- [ ] Verify by `git diff` that **nothing else in the file changed** — in particular the *Location*
      sentence (`openspec/backlog.json`), the v1 schema, the version gate, the serialization rules,
      the IO protocol, `BK-NNNN` allocation, the nine problem codes, the ready set, the status
      transition table, and the recovery machinery are all byte-identical to `HEAD`.

## 9. Update `README.md`

- [ ] Add a `### backlog.system, backlog.mcpServer, backlog.projectOwner and backlog.projectNumber`
      subsection under `## Configuration`, after `### parallel.mode and parallel.maxConcurrency` and
      before `### /ptp:config — guided config editor`, using that `parallel` subsection as the
      template: a key/type/default/meaning table for all four keys, the three `system` values, the
      cross-key completeness table, the two-layer precedence list (project → global → default
      `local-files`), and the forgiving-reader sentence.
- [ ] Add a `"backlog": { "system": "local-files" }` block to the top-level JSON example in the
      Configuration section (showing the default only; the three unset keys are documented in the
      table, not in the example).
- [ ] In `### /ptp:config — guided config editor`: change **twelve** → **sixteen**, add the four
      labels to the step-2 parameter list, and add each key to the right kind group in step 3
      (`backlog.system` to the enum group; `backlog.mcpServer` and `backlog.projectOwner` to the
      free-text group; `backlog.projectNumber` to the integer group).
- [ ] State plainly in the new subsection that **no ptp command reads these keys yet** — first
      consumers `0041_02`…`0041_06` — and that the epic backlog remains `openspec/backlog.json` under
      every value, using the "deliberately inert" framing `0034_01` and `0040_01` used.
- [ ] Verify: **no** version-history row was added and `plugin.json` / `marketplace.json` are
      untouched.

## 10. Verification

Every check is a **pre-archive** check, run against the working tree with this change applied and not
yet archived. (`/ptp:archive` later syncs the delta into `openspec/specs/config/spec.md`, after which
`backlog.system` legitimately appears there too — that does not retroactively fail these checks, and
archiving is not part of this change.)

- [ ] **File scope (baseline-relative, not whole-worktree).** The assertion is *this change touched
      only the permitted files* — **not** *the worktree contains only four changed files*, which a
      pre-existing dirty tree (an earlier slice's work, an unrelated edit) would fail through no fault
      of this change. So: record the set of already-modified paths **before** starting
      (`git status --porcelain` at baseline), then at the end confirm that the paths changed **relative
      to that baseline**, outside this change folder, are exactly `skills/ptp-config/SKILL.md`,
      `commands/config.md`, `skills/ptp-backlog/SKILL.md`, and `README.md` — no others added, and no
      baseline path's content altered by this change. Starting from a clean tree makes the baseline
      empty and the check reduces to the simple form.
- [ ] **Negative check (load-bearing):** `backlog.system`, `backlog.mcpServer`,
      `backlog.projectOwner`, and `backlog.projectNumber` appear **nowhere** in
      `commands/backlog*.md`, `skills/ptp-backlog-run/`, `skills/ptp-backlog-continue/`,
      `agents/`, or `workflows/` — zero hits. Nothing consumes them.
- [ ] **Diff check (baseline-relative, same reasoning as the file-scope gate above).** Capture
      `skills/ptp-backlog/SKILL.md`'s baseline content **before** implementation, then confirm that
      **this change's** contribution to that file is a **single contiguous insertion** of the new
      `## Backlog system configuration` section and that no pre-existing portion was altered. From a
      clean tree the baseline is `HEAD` and this reduces to `git diff skills/ptp-backlog/SKILL.md`
      showing one hunk and nothing else — the simple form, valid whenever the tree started clean.
- [ ] **Enumeration parity:** every count sentence in `skills/ptp-config/SKILL.md`,
      `commands/config.md`, and `README.md` reads **sixteen**, and every parameter list in those three
      files contains all four `backlog.*` keys. No occurrence of "twelve" remains in those three files
      outside `README.md`'s version-history table. `openspec/specs/config/spec.md` and
      `openspec/changes/archive/**` are **excluded** — the main spec tree still reads "twelve" until
      `/ptp:archive` syncs this delta, and archived change folders are historical records; neither may
      be hand-edited by this change.
- [ ] **One-rule check:** exactly one `backlog` parent shape-validation bullet and exactly one
      `backlog` parent-creation clause exist in `skills/ptp-config/SKILL.md`.
- [ ] **Value spelling:** every value list everywhere spells exactly `local-files`,
      `global-github-projects`, `custom-github-projects` — no synonyms, no capitalisation, no fourth
      value.
- [ ] **Inertness note:** present in all three required places (`design.md` §5).
- [ ] **No-silent-downgrade, in all three no-silent-downgrade conditions** (one cross-key condition
      plus the **two unactionable server states** — that phrase is reserved for (b) and (c) below;
      cross-key incompleteness is never a third *server* state)**:** `skills/ptp-backlog/SKILL.md` and the
      spec delta both state that the epic backlog is never read from or written to
      `openspec/backlog.json` as though `local-files` had been configured when the resolved system is a
      GitHub one and the configuration is (a) cross-key **incomplete**, (b) `global-github-projects`
      whose **fixed** official-plugin server is absent or unusable, or (c) `custom-github-projects`
      whose **named** server is absent or unusable — and that (b) and (c) carry **distinct** reports
      (unavailability / named-server-unavailable), with no discovery or ambiguity handling for (b) and
      no remedy offered to substitute one system's server for the other's. The success case is stated
      too: never an arbitrary server choice.
- [ ] `npx -y openspec validate 0041_01_backlog-system-config --strict` passes.
- [ ] *(Informational, post-archive — NOT a completion gate.)* Once `/ptp:archive` runs,
      `npx -y openspec list --specs` will show the `config` capability at **14** requirements
      (11 today + 3 ADDED); the MODIFIED requirement does not change the count.
