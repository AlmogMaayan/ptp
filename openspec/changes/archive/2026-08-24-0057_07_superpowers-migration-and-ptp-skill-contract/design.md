# Design — Superpowers migration policy and the shared PTP skill contract

## 1. Capability naming

Existing capabilities strip the `ptp-` prefix from their owning skill: `ptp-agent-roles` → `agent-roles`,
`ptp-codex-mode` → `codex-mode`, `ptp-run-at-model` → `run-at-model`. The new skill is therefore
`ptp-skill-contract` and its capability is `skill-contract`. The policy capability owns no skill file, so
it takes the descriptive name `superpowers-migration`.

## 2. Where each rule lives

| Rule | Owner after this change | Why not elsewhere |
|---|---|---|
| Artifact shapes (proposal/design/tasks/effort) | `compact-artifact-contract` (0057_02) — **cited by its literal capability id**, never restated | A second copy is the defect the epic removes |
| Severity domain and ordering | `review-severity` — cited | Already normative and configuration-coupled |
| Stable-key **computation** | `skills/ptp-review-loop/SKILL.md` — cited | Carry-over dedup depends on the exact key shape |
| Structured-finding **emission** shape | `skill-contract` (new) | No current owner; each reviewer improvises today |
| Agent neutrality (Claude vs Codex delivery) | `skill-contract` (new) | Generalizes `ptp-run-at-model`'s `main=codex` prompt rule to skills |
| Per-skill `SKILL.md` budget and bans | `skill-contract` (new) | An authoring rubric with no home |
| Supported environment / coexistence | `superpowers-migration` (new) | Deployment policy, different audience and lifetime |

## 3. The structured-finding emission format

Six fields, a closed set:

| Field | Content |
|---|---|
| `key` | the stable finding key (the field's canonical name is `key`), computed per `skills/ptp-review-loop/SKILL.md` § *Stable finding key* for the review kind in play |
| `severity` | one of `Critical` / `High` / `Medium` / `Low`, per the `review-severity` capability's domain and ordering |
| `location` | the file plus the line range (code) or the nearest enclosing heading (artifact/brainstorm/PRD) |
| `defect` | one sentence naming what is wrong |
| `evidence` | the quoted text, command output, or cited requirement that makes it wrong |
| `remedy` | the concrete change that resolves it |

Nothing else is emitted: no rubric restatement, no review essay, no praise, no per-iteration narrative.
Widening the set amends this capability, not an individual skill — otherwise the seven skills drift back
apart, which is what the shared contract exists to prevent.

The format is an **emission** shape. It does not define severity, does not compute keys, and does not
touch `review.minSeverity`, `review.maxIterations`, convergence counting, stage records, or fingerprints.

## 4. Agent neutrality — the two admissible delivery modes

A Claude role invokes a PTP-owned skill through the **Skill tool**; the tool loads the skill's own text.
Since a replacement skill *references* this contract rather than restating it, each replacement skill
also directs the Claude role to load `ptp-skill-contract` (and anything else it references for a rule it
does not restate) through the Skill tool — the Claude-side form of the same closure the Codex modes owe.

A Codex role has no Skill tool and does not inherit the outer command/skill context —
`skills/ptp-run-at-model/SKILL.md` (*The `main=codex` direction*) already establishes this and offers the
caller two ways to supply a protocol: spell it out inline, or direct Codex to read the specific
repository Markdown file that carries it. This change generalizes that to the replacement skills and
fixes which of the two is safe when:

1. **Verbatim inline carriage.** The caller inlines the PTP-owned skill text into the Codex prompt
   unaltered. Always **admissible** — no sandbox forbids it — and the required mode for the closed-book
   read-only reviewer, which executes no commands by design (`commands/codex-review-plan.md` § *Why this
   command is "closed-book"*). Admissible is not the same as succeeding: a caller that cannot obtain the
   PTP-owned text itself has nothing to inline, which is the case the ban's terminal state covers.
2. **Path read from the plugin's resolved skill path.** The caller directs Codex to read
   `<plugin root>/skills/<skill-name>/SKILL.md`, where the plugin root is the PTP plugin directory the
   session resolved — the installed cache location whose glob shape
   `~/.claude/plugins/cache/ptp/*/*/` is already named by `skills/ptp-workflow-cache-heal/SKILL.md`, or
   the repository root when a ptp checkout is used directly. Admissible **only** when that path is
   verified readable from the Codex role's sandbox. It is not assumed: a `workspace-write` main run is
   rooted at the *user's* project, which is not the plugin cache.

**Transitive closure.** A replacement skill *references* this contract instead of restating it, so
delivering the replacement skill alone hands Codex a dangling reference. Either mode therefore delivers
the replacement `SKILL.md` **plus** every PTP-owned file it references for a rule it does not restate —
`skills/ptp-skill-contract/SKILL.md` included. Mode 1 inlines each verbatim; mode 2 verifies each path
separately.

**Banned:** a paraphrase, a summary, an abridgement, or any weaker inline fallback substituted when
neither mode is available. If neither mode delivers the PTP-owned text, the caller surfaces a non-silent
terminal state (`refused` / `needs-human-action`) naming the missing contract, consistent with
`ptp-codex-mode`'s non-silent-skip rule and `ptp-run-at-model`'s missing-CLI handling. Silent degradation
is what makes the two roles diverge invisibly, which is the failure this rule exists to prevent.

## 5. Per-skill budget

Each of the seven replacement `SKILL.md` files is normally **under 500 words**, with a **trigger-only**
frontmatter `description` (a routing sentence, not a summary of the method). Four bans, from the
analysis: no tutorials, no narrative examples, no mandatory worktree or commit behavior, no meta-skill
machinery (skills whose subject is the skill system itself).

`skills/ptp-skill-contract/SKILL.md` is **exempt from the 500-word budget** — it is the single owner of
material seven skills would otherwise each carry — but is bound by a stricter obligation: it contains
nothing already owned elsewhere, and no replacement skill restates anything it owns. The one stated
exception is the `superpowers-migration` policy text §8 requires this file to host: hosting it is by
design and is not a duplication defect. Exceeding a budget
is permitted with an explicit stated reason; the control is "no duplicate information", not truncation.

## 6. Migration and coexistence

Conflict-free operation of **PTP's own replacement skills** requires Superpowers **absent or disabled**.
The declaration is scoped that way on purpose: it is the environment 0057_08–10 author against and
0057_11 verifies against, not a claim about the plugin as it ships today — today PTP still lists
Superpowers as a prerequisite and still invokes it, and this slice changes neither. It becomes the
plugin's published prerequisite only when 0057_11 removes the invocations. The reason is a mechanism PTP
does not control: an installed Superpowers plugin registers its own `SessionStart` hook, which can inject
`superpowers:using-superpowers` and direct an agent toward applicable Superpowers skills. Rewiring PTP's
own calls does not reach another plugin's hook, so PTP must never state or imply that "PTP no longer
invokes it" guarantees no agent will.

Coexistence is an explicitly **out-of-scope, separately testable compatibility mode**. Supporting it
requires platform-specific precedence tests — which instruction set wins when both a Superpowers hook and
a PTP skill are live, on each supported platform, *platform* meaning the agent runtime that receives the
instruction set (a Claude Code session and a `codex exec` run are distinct platforms) — and until those
exist PTP claims no coexistence behavior. Enumerating the platform set belongs to the deferred
obligation, not here. Naming the obligation lets a later epic add coexistence without contradicting this policy.

## 7. Documentation scope

Only the hook fact reaches `README.md` here, because only it is true before 0057_11 lands: today
`README.md` lists Superpowers as a required prerequisite and PTP still invokes seven of its capabilities.
The caveat states what an installed Superpowers hook does and that PTP cannot neutralize it. It must not
state that Superpowers is optional, deprecated, or removed, and it leaves the prerequisite row and both
plugin manifests untouched — 0057_12 owns the epic's single version bump.

## 8. New file outline

`skills/ptp-skill-contract/SKILL.md`, in order: frontmatter (`name`, trigger-only `description`);
*Scope* (the seven named replacement skills); *Artifact shapes* (citation only); *Structured findings*
(§3 table plus the closed-set rule); *Agent neutrality* (§4's two modes and the ban); *Skill budget*
(§5); *Supported environment and coexistence* (§6); *What this file does not own* (the citation table
from §2).

The migration policy shares this file rather than taking one of its own: the replacement program gets a
single entry point, and a Codex role that receives the file by verbatim inline carriage receives the
policy with it. Ownership stays split at the capability level — `skill-contract` owns the four authoring
rules, `superpowers-migration` owns the policy text — so hosting is not a fifth authoring rule.
