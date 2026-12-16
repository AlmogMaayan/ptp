# Design — 0041_01_backlog-system-config

Architectural drill-down for the `backlog.*` config schema: the key set and JSON shape, the two
validation surfaces and where each rule is placed, the layered resolver, and the cross-key
completeness rule.

---

## 1. What this slice is

A **configuration schema and its resolver, with zero consumers.** It defines the vocabulary
`0041_02`…`0041_06` will be written against, and deliberately changes no behavior. The precedents are
`0040_01_review-min-severity-config` (registry entry + resolver + docs, consumed by nothing) and
`0034_01_parallel-fanout-contract` ("deliberately inert; the sole user-visible difference is extra
parameters in `/ptp:config`'s menu").

Tech stack: **Markdown contract files only.** ptp's config schema is prose — a registry literal inside
`skills/ptp-config/SKILL.md` and a resolver written as pseudocode inside the consuming skill. There is
no config parser to modify, no code, and no test framework. Every task is verified by `grep` or `diff`.

---

## 2. Config schema shape

### 2.1 JSON

```jsonc
{
  "backlog": {
    "system": "local-files",
    "mcpServer": "github",
    "projectOwner": "acme",
    "projectNumber": 7
  }
}
```

A **single new two-level parent**, `backlog`, matching every existing parameter's depth. No key nests
three levels; the registry's `jsonPath` model, the single shape-validation rule per parent, and the
single parent-creation clause per parent are all two-level, and a three-level path would be a new
shape for the editor to support for no gain.

### 2.2 The four keys

| # | Key | `jsonPath` | Kind | Default | Meaning |
|---|---|---|---|---|---|
| 13 | `backlog.system` | `["backlog","system"]` | `enum` | `"local-files"` | Which system holds the epic backlog. |
| 14 | `backlog.mcpServer` | `["backlog","mcpServer"]` | `string` | unset | MCP server name to reach GitHub Projects through. Meaningful **only** under `custom-github-projects`. |
| 15 | `backlog.projectOwner` | `["backlog","projectOwner"]` | `string` | unset | GitHub org or user **login** owning the board. |
| 16 | `backlog.projectNumber` | `["backlog","projectNumber"]` | `integer` | unset | The board's project number. |

`backlog.system`'s three values, verbatim and lowercase:

| Value | Meaning |
|---|---|
| `local-files` *(default)* | The epic backlog is the local `openspec/backlog.json` file — today's behavior, unchanged. |
| `global-github-projects` | A GitHub Projects board, reached through the fixed, statically-known official GitHub-plugin MCP server. Needs no server name. |
| `custom-github-projects` | A GitHub Projects board, reached through the MCP server named in `backlog.mcpServer`. |

**What "the fixed" GitHub MCP server means, and what this slice deliberately does not decide.**
`global-github-projects` says *"the one, statically-known official-plugin server"* — no environment
scan, no counting of connected servers, no discovery, no ambiguity handling at this layer. What this
slice does *not* decide is (a) that server's **concrete MCP name** — a dispatch-layer constant `0041_03`
owns and keeps in exactly one place, so a rename stays a one-line correction, and so a Claude Code
tool-naming detail never lands in user-facing config; and (b) whether that fixed server is actually
present, connected, and usable in a given environment — that is a **preflight** concern of `0041_03`'s
dispatch layer, checked when a command actually tries to use the server, not a resolution-time state
here. `0041_03` owns what a
consumer does when the fixed server is absent or unusable; the one thing it may **not** do is the
silent downgrade §4.3 prohibits. A user whose environment exposes more than one GitHub-flavored MCP
server, or none at all, uses `custom-github-projects` + `backlog.mcpServer` to name the intended one
explicitly — that is the reason the third enum value exists.

**Board identity is `projectOwner` + `projectNumber`, not a URL.** These are the two values the GitHub
Projects v2 API and `gh project` actually take (`--owner`, `<number>`), they reuse two registry kinds
that already exist with their validation patterned, and they keep the config a *data* problem rather
than a *parsing* problem. A single `projectUrl` would force a URL grammar into the strict editor **and
again** into the forgiving reader (scheme, host, `/orgs|users/<login>/projects/<n>`, the trailing
`/views/N` GitHub appends when you copy the address), and would leave every consumer slice
re-deriving owner and number from the string. A bare `--owner` login resolves for both organizations
and user accounts, so no `ownerType` key is needed.

**Why board identity lands in this slice at all.** The request named only `system` and `mcpServer`. A
Projects-backed backlog cannot address anything without knowing *which* board — `openspec/backlog.json`
is self-locating, a board is not — so the keys have to exist before the read path (`0041_04`) or the
write path (`0041_05`). Adding them there would re-touch all eight `ptp-config` enumeration sites and
force a **second** MODIFIED delta on the same `config` requirement. Pulling them forward keeps every
config edit for epic `0041` inside this one slice, which is the reason a foundation slice exists.

---

## 3. Validation-rule placement

Two surfaces, deliberately asymmetric — the convention every ptp parameter follows:

| | Writer | Reader |
|---|---|---|
| Where | `skills/ptp-config/SKILL.md` + `commands/config.md` | `skills/ptp-backlog/SKILL.md` |
| Posture | **STRICT** — invalid input is rejected and re-prompted, never written | **FORGIVING** — an invalid *layer* is ignored; never throws, never STOPs |
| Interactive | yes (`AskUserQuestion`) | no |

The writable set is a **subset** of what the reader accepts (the reader additionally tolerates
surrounding whitespace, which only ever arrives from a hand edit), so the editor can never write a
value the resolver would reject. The two are complementary and must not be aligned: softening the
editor would write useless values; hardening the reader would break its never-STOP contract.

### 3.1 Registry entries (writer)

Appended to the `parameters = [...]` array **after** `parallel.maxConcurrency`, keeping the array's
existing grouping-by-parent:

```
  {
    key:      "backlog.system",
    label:    "Epic backlog system",
    jsonPath: ["backlog", "system"],
    kind:     "enum",
    values: [
      { value: "local-files",             desc: "The local openspec/backlog.json file (default; today's behavior)" },
      { value: "global-github-projects",  desc: "A GitHub Projects board via the fixed official GitHub-plugin MCP server (no server name needed)" },
      { value: "custom-github-projects",  desc: "A GitHub Projects board via the MCP server named in backlog.mcpServer" }
    ],
    default: "local-files"
  },
  {
    key:      "backlog.mcpServer",
    label:    "Backlog MCP server",
    jsonPath: ["backlog", "mcpServer"],
    kind:     "string",
    default:  undefined  // unset
  },
  {
    key:      "backlog.projectOwner",
    label:    "Backlog project owner",
    jsonPath: ["backlog", "projectOwner"],
    kind:     "string",
    default:  undefined  // unset
  },
  {
    key:      "backlog.projectNumber",
    label:    "Backlog project number",
    jsonPath: ["backlog", "projectNumber"],
    kind:     "integer",
    default:  undefined  // unset
  }
```

### 3.2 Per-key strict rules

| Key | Accept | Reject and re-prompt |
|---|---|---|
| `backlog.system` | exactly one of the three menu values, verbatim lowercase | anything else — free-form is never offered |
| `backlog.mcpServer` | non-empty after trimming; written as a trimmed JSON string | empty / whitespace-only *(the `codex.model` rule verbatim)* |
| `backlog.projectOwner` | non-empty after trimming, containing no `/`, no internal whitespace, and no `://`; written as a trimmed JSON string | empty / whitespace-only, or any value containing `/`, internal whitespace, or `://` |
| `backlog.projectNumber` | a positive integer `>= 1`, written as a JSON **number** | non-numeric, non-integer (`7.5`), string-typed (`"7"`), zero, negative *(the `review.maxIterations` rule verbatim)* |

`projectOwner`'s three extra bans exist to catch the **one realistic mistake** — pasting the board URL
into the owner field — and nothing more. No GitHub-login charset gate is imposed, because a charset
guess could reject a legitimate login. `projectNumber` gets **no upper bound**: project numbers are
unbounded per owner, so a range like `telemetry.port`'s `1..65535` would be invented, not derived.

### 3.3 The eight enumeration sites

`openspec/specs/config/spec.md`'s *Interactive config editor command* requirement makes it a **spec
violation** for these to disagree. All four keys must appear in every one:

| # | Site in `skills/ptp-config/SKILL.md` | Edit |
|---|---|---|
| 1 | `parameters = [...]` array | four entries appended (§3.1) |
| 2 | Parameter-menu count sentence | "twelve entries" → **"sixteen entries"** |
| 3 | Step 2 numbered selection menu | four labels appended as 13–16 |
| 4 | Step 3 parent-shape validation list | **one** new bullet covering all four keys |
| 5 | Step 4 per-kind value-selection subsections | one new `enum` subsection (`backlog.system`), one new `string` subsection covering `mcpServer` + `projectOwner`, and `backlog.projectNumber` added to the existing `integer` subsection's heading and bounds prose |
| 6 | Step 5 safe-merge-write parent-creation clause | **one** new clause covering all four keys |
| 7 | Error-handling table | rows: wrong-shape `backlog` parent; absent `backlog` parent; out-of-enum `system`; empty `mcpServer`; invalid `projectOwner`; invalid `projectNumber` |
| 8 | Hard rules | one rule per key (four) |

Plus `commands/config.md`: frontmatter `description:` list, body parenthetical list + "twelve in all"
→ **"sixteen in all"**, and hard rules.

**Exactly one** shape-validation rule and **exactly one** parent-creation clause are added for the
whole `backlog` parent — the pattern `codex` (3 keys), `review` (2), `telemetry` (4), and `parallel`
(2) each already follow. Four separate copies would be the enumeration drift the config spec forbids.

---

## 4. The resolver

### 4.1 Where it lives

`skills/ptp-backlog/SKILL.md`, in a new top-level section — `## Backlog system configuration` —
inserted **immediately after `## The file` and before `## Schema (v1)`**. That is the most
discoverable placement, because `## The file` is what establishes *where* the backlog lives, and it
keeps the diff a pure insertion with no reordering. `ptp-backlog` is the declared single source of
truth for the epic backlog, and
`ptp-review-loop` hosting the `review.*` resolvers is the exact precedent. A new
`ptp-backlog-system` skill was rejected: it breaks one-place-per-resolution and would force a consumer
slice to *move* the resolver, converting an additive slice into a refactor.

**Hard constraint on this edit:** the section is **purely additive**. `ptp-backlog`'s *Location*
sentence (`openspec/backlog.json`), the v1 schema, the version gate, the serialization rules, the IO
protocol, `BK-NNNN` allocation, the nine-code validator, the ready set, the status transition table,
and the recovery machinery are all **byte-identical to `HEAD`** afterward. The temptation to "just
adjust the Location sentence to mention the remote systems" is real and must be resisted — under the
default `local-files`, and in this slice under *every* value, the location is unchanged, because
nothing reads the key.

### 4.2 Per-key layered resolution

Global first, then project overriding **key-by-key** — the identical two files and precedence used for
`codex.mode`, `review.*`, `telemetry.*`, `roles.main`, and `parallel.*`:

```
system        = "local-files"    # default
mcpServer     = unset
projectOwner  = unset
projectNumber = unset

for path in [ ~/.claude/ptp/config.json,            # global first
              <repo>/.claude/ptp/config.json ]:     # then project (overrides)
    if file missing, unreadable, or not parseable JSON: continue      # ignore the layer
    obj = parsed root; if obj is not an object: continue
    b = obj.backlog; if b is not an object: continue

    if b.system, trimmed, is exactly one of
       "local-files" | "global-github-projects" | "custom-github-projects":
        system = that value
    if b.mcpServer is a string and, trimmed, is non-empty:
        mcpServer = trimmed value
    if b.projectOwner is a string and, trimmed, is non-empty
       and contains no "/", no whitespace, and no "://":
        projectOwner = trimmed value
    if b.projectNumber is a JSON number that is an integer >= 1:
        projectNumber = that value

# every missing file / missing key / parse error / wrong type / invalid value
#   -> leave the prior value in force (ultimately the default)
# never throw, never STOP
```

Each key is evaluated **independently**: an invalid `projectNumber` in the project layer does not
discard that layer's valid `system`, and does not reset an earlier layer's valid `projectNumber`. The
default applies only when **no** layer supplied a valid value.

Strings are trimmed and enum comparison is **case-sensitive** against the lowercase set. `"Local-Files"`
is an invalid layer and is ignored — which degrades toward the default `local-files`, the direction
that keeps data where it already is rather than silently redirecting it to a remote board. Every ptp
enum *editor* writes "exactly the selected string (verbatim, lowercase)", so the strict surface is
uniform; the *reader* posture is not, and this is a deliberate two-axis divergence from the nearest
precedent rather than a copy of it:

| | `review.minSeverity` (`0040_01`) | `backlog.system` (here) |
|---|---|---|
| Case | case-**in**sensitive, lowercased before comparison (`"High"` → `high`) | case-**sensitive** (`"Local-Files"` → invalid layer, ignored) |
| Padding | **not** trimmed — `" high "` is out of domain and its layer is ignored | trimmed — `" custom-github-projects "` resolves |

The two parameters diverge because their fail-safe directions are opposite. `minSeverity` refuses
padding so a mislabeled value can never be *promoted* to a higher, finding-suppressing threshold —
ignoring the layer is the safe direction there. `backlog.system` accepts padding because ignoring a
hand-edited `" custom-github-projects "` would resolve to `local-files` and put backlog data somewhere
the user did not ask for, so tolerating the whitespace is the safe direction here; and it stays
case-sensitive for the same reason read in the other direction — an unrecognised spelling must fall
back to the default rather than be guessed into a remote-board value. The other enum readers
(`codex.mode`, `roles.main`, `telemetry.mode`, `parallel.mode`) state no case rule at all, so there is
no universal precedent to match; the rule above is chosen on its own fail-safe merits and must be
stated explicitly in the new section rather than left to inference.

### 4.3 The cross-key completeness rule

Evaluated **once, on the resolved combination** — never per layer:

| Resolved `system` | Required keys | Ignored keys |
|---|---|---|
| `local-files` *(default)* | none | `mcpServer`, `projectOwner`, `projectNumber` |
| `global-github-projects` | `projectOwner`, `projectNumber` | `mcpServer` |
| `custom-github-projects` | `mcpServer`, `projectOwner`, `projectNumber` | none |

Output is a **verdict**, not an action: the resolved four values, plus `complete: true|false`, plus —
when `false` — the names of the missing required keys. `local-files` is always `complete: true`. A
set-but-ignored key is reported as *ignored*, never as an error, and never changes the resolved
`system`.

**Why per-combination and not per-layer.** Key-by-key precedence legitimately allows the board identity
to come from the global layer while the project layer selects the system — a global config naming the
team's board, a project config opting that repository in. Requiring a single layer to carry a complete
set would break that.

**Two properties this rule must NOT have:**

1. **It must not throw or STOP.** A backlog setting must never fail an unrelated command that happens
   to resolve config. Resolution is forgiving, full stop.
2. **It must not silently rewrite `system` to `local-files` when the GitHub configuration is
   incomplete.** A silent downgrade would write epic backlog data to a local file while the user
   believes it is on a shared board: their board stays empty, their teammates see nothing, and the
   failure is discovered late. Forgivingness applies to *layers*, not to *intent*.

   **This prohibition is not limited to the incomplete case,** and the spec delta states it in the
   broader form. A `global-github-projects` configuration is complete the moment owner and number are
   set — it names the fixed server, not a discovered one — so it can be complete and still not
   actionable, when the fixed official-plugin server is absent or unusable in the environment (§2.2).
   Refusal is required there too: the failure mode being prevented is *any* unactionable GitHub
   configuration silently becoming a local write, and cross-key incompleteness is only one way to reach
   it. Whether the fixed or named server is actually present and usable stays with `0041_03`'s
   preflight; the prohibition binds whatever it finds.

   The unactionable server states are **kept distinct** in the spec delta, because they need different
   reports:

   | State | Required report |
   |---|---|
   | `global-github-projects`, fixed server present and usable | *(success)* address the board through it |
   | `global-github-projects`, fixed server absent/unusable | unavailability — no discovery, no alternate server, no ambiguity handling at this layer |
   | `custom-github-projects`, named server absent/unusable | named-server-unavailable, quoting the configured value — never substitute another server, never behave as `global-github-projects` |

   Refusal and the no-local-downgrade prohibition apply to both failure rows. Completeness is a
   statement about the four resolved *values*, never about the environment they name, which is why a
   complete configuration can still be unactionable. Preflight mechanics remain `0041_03`'s.

Refusing loudly is the correct behavior — but a resolver that never STOPs cannot refuse, so the
**refusal is a consumer's obligation**, and this slice makes it normative (spec delta, with its own
scenario) precisely so no consumer slice invents the downgrade later. This slice has no consumers, so
the obligation binds `0041_02`…`0041_06`.

### 4.4 Cross-layer half-configuration (accepted, documented, not enforced)

A project layer that sets only `system: global-github-projects` inherits the global layer's
`projectOwner`/`projectNumber`, so it may resolve `complete: true` while pointing at the **wrong**
board. This is documented as a consequence of key-by-key precedence and is deliberately **not**
enforced: introducing whole-block precedence for one key group would diverge from how every other ptp
parameter resolves, and the divergence would be invisible at the point of use.

---

## 5. Inertness

Nothing reads any `backlog.*` key in this slice. `/ptp:backlog`, `/ptp:backlog-add`,
`/ptp:backlog-edit`, `/ptp:backlog-run`, `/ptp:backlog-continue`, and their skills are **untouched**,
and the epic backlog continues to be `openspec/backlog.json` under every configured value.

The only permitted reads are the two non-behavioral ones this slice itself specifies: `/ptp:config`
displaying a key's current value (or default) before editing, and the resolver producing a value that
nothing consumes.

The **not-yet-consumed note** appears in exactly three places — the same three `0040_01` used:

1. the `/ptp:config` value-selection subsection(s) for the `backlog.*` keys (the writer's point of use);
2. the resolver section in `skills/ptp-backlog/SKILL.md` (the reader's point of definition);
3. the `README.md` Configuration subsection (the user's point of discovery).

Bare mentions that merely list a parameter (registry array, selection menu, parent-shape rule, error
table, hard rules) do not repeat it.

---

## 6. Spec-delta placement

The delta goes to **`openspec/specs/config`**, and **`openspec/specs/backlog` is deliberately NOT
touched.** In this slice the change *is* a config-schema-and-resolution contract with zero consumers;
leaving the `backlog` capability clean lets `0041_02` MODIFY it without two slices of one epic
contending over the same requirement. This is the identical call, for the identical reason, that
`0040_01` made when it specified a review-loop resolver under `config`.

Shape: **1 MODIFIED** requirement (*Interactive config editor command* — its text hard-codes "twelve
parameters" and enumerates them) and **3 ADDED** requirements (editor value selection for the four
keys; layered forgiving resolution; the cross-key completeness rule and its resolve-only inertness).
Capability requirement count **11 → 14**.

---

## 7. Verification strategy

The repository ships **no test framework** — every artifact is a Markdown contract. So each task's
test cycle is a `grep` or `diff` assertion, and the plan's final task runs the whole set. The
load-bearing checks are the two **negative** ones:

- `backlog.system` / `mcpServer` / `projectOwner` / `projectNumber` appear in exactly four repository
  files plus this change folder, and **nowhere** in the `/ptp:backlog*` command or skill *behavior*
  prose beyond the new resolver section.
- `skills/ptp-backlog/SKILL.md` diffs against its **pre-implementation baseline** as **one added
  section and nothing else** (that baseline is `HEAD` whenever the tree started clean, which is the
  normal case; the baseline framing exists so a pre-existing edit elsewhere in the file cannot fail a
  check about *this* change's contribution).

---

## 8. Files

| File | Action | Responsibility |
|---|---|---|
| `skills/ptp-config/SKILL.md` | modify | Writer surface: registry + the seven other enumeration sites. |
| `commands/config.md` | modify | Thin entry point: frontmatter description, prose list + count, hard rules. |
| `skills/ptp-backlog/SKILL.md` | modify | Reader surface: one new resolver + completeness section, purely additive. |
| `README.md` | modify | User-facing docs: new `### backlog.*` Configuration subsection, `backlog` block in the JSON example, `/ptp:config` count and kind-grouping. |
| `openspec/changes/0041_01_backlog-system-config/specs/config/spec.md` | add | The spec delta. |

Not touched: `commands/backlog*.md`, `skills/ptp-backlog-*/`, `openspec/specs/backlog/spec.md`,
`plugin.json`, `marketplace.json`, the README version-history table.
