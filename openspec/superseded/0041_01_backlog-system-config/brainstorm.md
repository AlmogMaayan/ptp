# Brainstorm — 0041_01_backlog-system-config

*Superpowers brainstorm, run in **autonomous mode** as beat-3 of `/ptp:plan-multiple`. No questions
were put to the user; every open question was resolved by picking the interpretation most consistent
with existing ptp precedent and recorded in **Assumptions** below.*

---

## 1. The idea

The user wants ptp's epic backlog to be able to live in **GitHub Projects** instead of (or as well as)
the local `openspec/backlog.json` file, reached through an MCP server — either whatever GitHub MCP
server the environment already provides, or a specific named one the user nominates.

That is a multi-slice change. **This slice is only the configuration schema**: the `backlog.*` keys,
their writer surface in `/ptp:config`, their layered forgiving resolver, and the cross-key validity
rule — consumed by nothing. It is the direct analogue of two shipped precedents:

- **`0040_01_review-min-severity-config`** — added `review.minSeverity` as a deliberately inert
  registry entry + resolver + docs, so three consumer slices could be written against a frozen,
  already-reviewed key name.
- **`0034_01_parallel-fanout-contract`** — added `parallel.mode` / `parallel.maxConcurrency` the same
  way, with the "deliberately inert; the sole user-visible difference is extra parameters in
  `/ptp:config`'s menu" framing.

## 2. Project context explored

| Surface | What it establishes |
|---|---|
| `skills/ptp-config/SKILL.md` | The **parameter registry** (currently **twelve** entries) and eight enumeration sites that must agree: registry array, count sentence, Step-2 menu, Step-3 parent-shape rules, Step-4 per-kind value subsections, Step-5 parent-creation clause, error-handling table, hard rules. |
| `commands/config.md` | Thin entry point; repeats the parameter list in frontmatter `description:`, in body prose with a count ("twelve in all"), and in hard rules. |
| `openspec/specs/config/spec.md` | **11 requirements.** The *Interactive config editor command* requirement hard-codes the count and enumerates every parameter, and carries an explicit **every-enumeration-agrees** obligation plus a scenario asserting it. Any new key therefore forces a MODIFIED delta on that requirement. |
| `skills/ptp-backlog/SKILL.md` | The backlog file's single source of truth: **Location:** `openspec/backlog.json`, v1 schema, version gate, tolerant-read/canonical-write, IO protocol, `BK-NNNN` allocation, nine-code validator, ready set. A pure prose contract that reads and writes nothing. This is the natural home for a `backlog.*` resolver — the same relationship `ptp-review-loop` has to `review.*`. |
| `README.md` `## Configuration` | Per-key-group subsections (`### parallel.mode and parallel.maxConcurrency` is the closest template), a top-level JSON example, and a `### /ptp:config — guided config editor` subsection that repeats the count and groups parameters by kind. |
| Existing multi-key parents | `codex` (3 keys), `review` (2), `roles` (1), `telemetry` (4), `parallel` (2) — each with exactly **one** shape-validation rule and **one** parent-creation clause shared by all its keys. |

The two-surface convention is uniform and load-bearing: the **writer** (`/ptp:config`) is **STRICT**
— an invalid value is rejected and re-prompted, never written; the **reader** (a resolver owned by the
consuming skill) is **FORGIVING** — an invalid *layer* is ignored, resolution never throws and never
STOPs, and the ultimate default applies only when no layer supplied a valid value.

## 3. What the keys have to express

Three things, not one:

1. **Which system** holds the backlog. Three states are needed, not two, because "GitHub Projects via
   whatever MCP server is already there" and "GitHub Projects via *this named* MCP server" are
   operationally different: the first needs no further configuration, the second needs a server name.
2. **Which MCP server**, when the answer to (1) is the named-server variant.
3. **Which board.** This is the addition the request did not name. A Projects-backed backlog cannot
   read or write anything without knowing *which* project board. `openspec/backlog.json` is
   self-locating; a Projects board is not. Leaving it out would mean either 0041_04 (read path) or
   0041_05 (write path) has to add config keys, re-touching all eight enumeration sites and forcing a
   second MODIFIED delta on the same config requirement. Pulling it forward keeps **all** config churn
   for this epic inside this one slice — which is the whole reason a foundation slice exists.

## 4. Approaches considered

### 4.1 Board identity — the real decision

**A. Two keys: `backlog.projectOwner` (string) + `backlog.projectNumber` (integer). ← recommended**

The two values the GitHub Projects v2 API and `gh project` both actually take (`--owner`,
`<number>`). Reuses two registry kinds that already exist (`string` like `codex.model`, `integer`
like `review.maxIterations`) with their validation and error-table rows already patterned. No
parsing, no ambiguity about what is stored. A consumer slice reads two fields and calls.

*Cost:* two registry entries instead of one; the user must know that "owner" is the login, not a URL.

**B. One key: `backlog.projectUrl` (string), e.g. `https://github.com/orgs/acme/projects/7`.**

*Appeal:* one key; the user pastes what they see in the address bar; a URL is unambiguous about
org-vs-user (`/orgs/` vs `/users/`).

*Rejected:* it makes the config a **parsing** problem rather than a data problem. The strict editor
would need a URL grammar (scheme, host allow-list, `/orgs|users/<login>/projects/<n>`, trailing
segments like `/views/2` that GitHub actually adds when you copy the URL), and the forgiving reader
would need the *same* grammar again — a second, larger validation surface duplicated across the
strict/forgiving pair, where today every parameter's rule is a sentence. Worse, every consumer slice
must re-derive owner and number from the string, so the parse lands in 0041_04 and 0041_05 too. The
org-vs-user disambiguation it buys is not needed: `gh project` and the GitHub MCP servers resolve a
bare `--owner` login for both account types.

**C. Three keys: owner + number + an `ownerType` enum (`org`|`user`).**

*Rejected as YAGNI.* Nothing in the tooling requires the caller to pre-declare the account type, so
the key would exist only to be passed to something that ignores it.

**Decision: A.** Four new keys total → registry **twelve → sixteen**.

### 4.2 The system enum's shape

**A. Three flat values — `local-files` | `global-github-projects` | `custom-github-projects`. ←
recommended (and what the request names).**

`local-files` is the default and is exactly today's behavior. Flat enum matches every other ptp enum
parameter; the menu shows three lines with one-line descriptions.

**B. Two keys — `backlog.system: local-files|github-projects` plus `backlog.mcpServer` unset-means-global.**

*Appeal:* one fewer enum value; "custom" collapses into "is `mcpServer` set?".
*Rejected:* it makes the *presence* of one key silently change the meaning of another, which is
exactly the implicit coupling that makes the cross-key rule hard to state and hard to report on. Three
explicit values let the completeness rule name a required key per value, and let a user who typed a
server name into a `local-files` config be told plainly that it is ignored rather than have it
silently promote them onto a remote board.

**C. `backlog.system` plus a nested `backlog.github: { … }` block.**

*Rejected:* no existing parameter nests two levels below the parent; the registry's `jsonPath` model,
the single-parent shape rule, and the parent-creation clause are all two-level. A three-level path
would be a new shape for the editor to support for no gain.

### 4.3 What the cross-key rule does when the config is incomplete

**A. Resolve everything, derive a `complete` verdict, and **never** silently rewrite `system`. ←
recommended**

The resolver reports the resolved system plus, for the two GitHub systems, whether the keys that
system requires are all present — and, when they are not, *which*. It does not throw, does not STOP,
and does **not** fall back to `local-files`.

*Why not fall back:* a silent downgrade would write epic backlog data to a local file when the user
explicitly asked for a shared board. That is a data-location surprise — the user's board stays empty
and their teammates see nothing — and it is discovered late. Refusing loudly is strictly better. But
the *refusal* is a consumer's job (0041_02+); a resolver that never STOPs cannot refuse. So the
resolver's product is a verdict, and this slice specifies that consumers must refuse rather than
downgrade, so no consumer slice invents the downgrade later.

**B. Fall back to `local-files` when the GitHub configuration is incomplete.**
*Rejected* — see above. Forgivingness applies to *layers*, not to *intent*.

**C. Make the resolver STOP on an incomplete GitHub configuration.**
*Rejected:* it breaks the never-throw/never-STOP posture every ptp resolver shares, and it would make
an unrelated command (anything that happens to resolve config) fail because of a backlog setting.

### 4.4 Where the resolver prose lives

**`skills/ptp-backlog/SKILL.md`, in a new section. ← recommended.** It is the backlog's declared
single source of truth, and `ptp-review-loop` hosting the `review.*` resolvers is the exact precedent.

*Rejected alternatives:* a brand-new `ptp-backlog-system` skill (breaks one-place-per-resolution and
would force a consumer slice to *move* the resolver); or `skills/ptp-config/SKILL.md` (the editor is
the writer surface; no resolver lives there today).

### 4.5 Which spec capability takes the delta

**`config`, with `backlog` deliberately untouched. ← recommended.** In this slice the change *is* a
config-schema-and-resolution contract with zero consumers. 0040_01 made exactly this call for exactly
this reason: leave the consumer's capability clean so the consumer slice can MODIFY it without two
slices of one epic contending over the same requirement. `0041_02` will MODIFY `backlog`.

## 5. Design sketch

### 5.1 Value model

```jsonc
{
  "backlog": {
    "system": "local-files",          // enum, default "local-files"
    "mcpServer": "github",            // string, default unset
    "projectOwner": "acme",           // string, default unset
    "projectNumber": 7                // integer >= 1, default unset
  }
}
```

| Key | Kind | Default | Meaning |
|---|---|---|---|
| `backlog.system` | enum `local-files` \| `global-github-projects` \| `custom-github-projects` | `local-files` | Where the epic backlog lives. `local-files` is today's `openspec/backlog.json`. |
| `backlog.mcpServer` | string | unset | The MCP server name to reach GitHub Projects through. **Meaningful only** under `custom-github-projects`. |
| `backlog.projectOwner` | string | unset | The GitHub org or user **login** that owns the project board. |
| `backlog.projectNumber` | integer `>= 1` | unset | The board's project number. |

### 5.2 Cross-key validity (the completeness rule)

| Resolved `backlog.system` | Required | Ignored |
|---|---|---|
| `local-files` *(default)* | — | `mcpServer`, `projectOwner`, `projectNumber` |
| `global-github-projects` | `projectOwner`, `projectNumber` | `mcpServer` |
| `custom-github-projects` | `mcpServer`, `projectOwner`, `projectNumber` | — |

The rule is evaluated on the **resolved combination**, after per-key layered resolution — never
per-layer, because key-by-key precedence legitimately allows the board identity to come from the
global layer and the system from the project layer. Its output is a verdict (`complete` / `incomplete`
plus the names of the missing keys), never an exception and never a rewrite of `system`.

`local-files` never yields `incomplete`. A set-but-ignored key is reported as ignored, never as an
error, and never changes the resolved system.

### 5.3 Writer surface (STRICT)

Four registry entries appended after `parallel.maxConcurrency`; count **twelve → sixteen**; a **new
`backlog` parent** with exactly one shape-validation rule and one parent-creation clause covering all
four keys, mirroring `parallel`. Per-key validation:

- `system` — enum menu only; the three values verbatim lowercase; free-form rejected.
- `mcpServer` — non-empty after trim (the `codex.model` rule, verbatim).
- `projectOwner` — non-empty after trim, **and** no `/`, no internal whitespace, no `://`. This
  catches the one realistic mistake — pasting the board URL into the owner field — without inventing
  a GitHub-login charset gate that might reject a valid login.
- `projectNumber` — positive integer `>= 1`, written as a JSON **number** (the
  `review.maxIterations` rule, verbatim; no upper bound, since project numbers are unbounded per
  owner).

At the point of selection the editor states plainly that **no command reads any `backlog.*` key yet**
(first consumers: `0041_02`…`0041_06`), and — for `mcpServer` — that the key is inert under
`local-files` and under `global-github-projects`.

### 5.4 Reader surface (FORGIVING)

One new section in `skills/ptp-backlog/SKILL.md`. Per key, global then project, project overriding
key-by-key; a layer that is missing, unparseable, lacks the key, or carries an invalid value (wrong
type, out-of-enum, wrong case, empty string, non-positive/non-integer number) is **ignored**, leaving
the prior valid layer's value in force; the default applies only when no layer supplied a valid value.
Strings are trimmed then compared case-**sensitively** against the lowercase enum set, matching every
other ptp enum. Never throws, never STOPs. Then the §5.2 completeness rule is applied to the resolved
combination.

### 5.5 Blast radius

Modified: `skills/ptp-config/SKILL.md`, `commands/config.md`, `skills/ptp-backlog/SKILL.md`,
`README.md`. Added: this change's `specs/config/spec.md` delta (1 MODIFIED + 3 ADDED requirements;
capability 11 → 14). No code, no data migration, no telemetry field, no version-history row.

**Nothing about the existing backlog file contract moves.** `ptp-backlog`'s *Location*, schema,
version gate, IO protocol, id allocation, validator, ready set, transitions, and recovery machinery
are all untouched — a strict diff obligation, because the new section sits in the same file and the
temptation to "just adjust the Location sentence" is real.

## 6. Risks

- **A reader assumes it works today.** The standard inert-slice risk. Mitigated by the same three-place
  not-yet-consumed note 0040_01 used: the editor's value-selection subsection, the resolver block, and
  the README subsection.
- **Someone edits `ptp-backlog`'s Location/schema prose while adding the resolver.** Mitigated by an
  explicit diff-check task.
- **Enumeration drift across the eight sites** — a spec violation, not a cosmetic miss, and four keys
  at once is four times the usual exposure. Mitigated by a grep-based verification task and a scenario.
- **Cross-layer half-configuration**: a project layer setting only `system: global-github-projects`
  inherits the global layer's `projectOwner`/`projectNumber` and so may silently point at the wrong
  board. Documented as a consequence of key-by-key precedence; **not** enforced, because introducing
  whole-block precedence for one key group would diverge from the established contract for every other
  parameter.
- **A consumer slice implements the downgrade-to-local fallback anyway.** Mitigated by making
  no-silent-downgrade normative in the spec delta with its own scenario, not merely prose in a skill.
- **`projectOwner`'s extra validation rejects a legitimate value.** Low: the rule bans only `/`,
  internal whitespace, and `://`, none of which occur in a GitHub login.

## 7. Assumptions

Recorded because this brainstorm ran autonomously; each is a decision, not a gap.

1. **Board identity is in scope for this slice** and is expressed as `projectOwner` + `projectNumber`
   rather than a URL (§4.1). The request named neither; the epic's premise — one slice absorbs all
   config churn — requires one of them here.
2. **`global-github-projects` means "whatever GitHub MCP server the environment already provides"**,
   requiring no server name, and `custom-github-projects` means "the server named in
   `backlog.mcpServer`". No other reading of "global" vs "custom" is specified.
3. **The keys live under a single new `backlog` parent**, two levels deep, matching every existing
   parameter's shape (§4.2C).
4. **The scope of `backlog.*` is the epic backlog only** — `openspec/backlog.json` and the
   `/ptp:backlog*` family. It has nothing to do with `openspec/changes/`, change artifacts, specs, or
   the archive tree, and this slice claims no relationship to them.
5. **No per-invocation token** (no `backlog:` switch analogous to `fast:` / `parallel:`) and **no
   environment-variable fallback**. Config only, two layers only.
6. **No credential or authentication key.** Authentication is the MCP server's concern; ptp stores no
   token. If a consumer slice needs an auth precondition it is that slice's to define.
7. **The resolver's product is a verdict, not an enforcement action** (§4.3), and the
   no-silent-downgrade obligation binds consumers even though this slice has none.
8. **`projectNumber` has no upper bound**; `projectOwner` gets the anti-URL guard described in §5.3.
9. **The spec delta goes to `config`, not `backlog`** (§4.5), mirroring 0040_01's explicit rationale.
10. **No README version-history row** — the epic's row lands with its final slice, per 0040_01.

## 8. Terminal state

Design settled. Proceeding to `superpowers:writing-plans` to produce the implementation plan that
feeds `tasks.md`.
