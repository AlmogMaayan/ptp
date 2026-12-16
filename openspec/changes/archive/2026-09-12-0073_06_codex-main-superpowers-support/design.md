# Design — Codex-as-main support under tdd-plugin=superpowers

## Decisions

### Default delivery mode = mode 1 (verbatim inline)

`ptp-skill-contract:65-69` makes mode 1 *always admissible — no sandbox setting forbids it*; mode 2
(`:70-74`) is usable *only when that path is verified readable from the Codex role's sandbox*. The
`main=codex` run is `-s workspace-write` (`ptp-run-at-model:577`), which bounds **writes** to the
workspace but leaves its **read** access to the Superpowers root under `~/.claude/plugins/cache/…`
unproven from the outer session. The outer Claude session **can** read that root (verified live), so it
always holds the text to inline. Mode 1 is therefore the **default**; mode 2 is an opt-in optimization
the caller takes only when it has verified the resolved path is readable from the Codex sandbox. Betting
on an unproven sandbox read was rejected.

### Mode 2's plugin root generalized to a second root

Mode 2 today names one root (the resolved PTP plugin directory). This slice widens it to **also** name
the **Superpowers install root** — from `installed_plugins.json` →
`plugins["superpowers@claude-plugins-official"][].installPath` (the same source 0073_02 reads; verified
live at `…/superpowers/6.3.0`). A mode-2 read targets `<superpowers root>/skills/<skill>/SKILL.md`. Two
distinct roots serve two distinct payloads; the widening adds the second without disturbing the first.

### Transitive closure = whole-directory verbatim, then in-scope siblings

The contract's closure rule (`:76-79`) requires delivering the skill **and** every file it references
for a rule it does not restate. The closure primitive chosen is **deliver each in-scope skill's whole
directory Markdown verbatim** (its `SKILL.md` plus every supporting `.md` in that directory), which
cannot miss a same-directory reference. Cross-directory `superpowers:<sibling>` references are followed
by the same whole-directory delivery **only when the run's step invokes them** — `systematic-debugging`
→ `test-driven-development`/`verification-before-completion` (in scope when debugging); `writing-plans`
→ `subagent-driven-development`/`executing-plans` are plan-**execution** sub-skills ptp runs as a
separate `/ptp:apply` step, **out of scope** for plan-authoring. The per-skill enumeration is grounded
in the installed 6.3.0 files (see brainstorm). Hand-enumerating referenced lines was rejected as fragile
against version drift.

### Closure is scoped per command

The delivered set is scoped to the Superpowers skills the running command's `ptp-run-at-model` work
invokes (brainstorm → `brainstorming`; plan → `brainstorming`+`writing-plans`; analyze →
`systematic-debugging`; apply → `test-driven-development`+`verification-before-completion`; review family
→ `requesting-code-review`+`receiving-code-review`). The *Each caller documents its Codex work-prompt
delivery* requirement (`run-at-model/spec.md:1476`) already owns the per-caller documentation obligation
for the PTP-native closure; this slice extends it to the Superpowers closure. The read-only Codex
reviewer (`ptp-codex-mode`) delivers no skill text and gets none here.

### Payload rides with the 0073_03 directive + 0073_05 target (not a re-design)

The delivered Superpowers text literally instructs Superpowers' own output path, `git commit`, and
approval gate (e.g. `brainstorming/SKILL.md:100`). Codex reads that text literally, so the payload MUST
be **accompanied** by the 0073_03 directive already in `$WORK_PROMPT` and 0073_05's per-command ptp
target, which override it by operator-instruction-outranks-skill precedence. This slice **notes** that
adjacency; it does not re-author 0073_05.

### The delivery-failure hard stop, distinct from 0073_02

Two ordered gates: **presence/enabled** (0073_02) fires when the registries say Superpowers is absent or
disabled; **delivery** (this slice) fires only after presence passed, when the closure can't be
delivered (install root unreadable from the outer session, a referenced file missing, mode 2
unverifiable). 0073_02's design (`:44-45`) and brainstorm (`:68-69`) reserve this second stop for
0073_06. Both use `refused`/`needs-human-action` (`ptp-run-at-model:638-651`) and offer "set
`tdd-plugin=ptp`", but diagnosis and remedy differ, so messages are distinct. On the delivery stop the
run spawns no reduced Codex run, writes nothing, and never degrades to `ptp-*` — `ptp-skill-contract:81-84`
applied to the Superpowers payload.

## Spec ownership (mechanism here, policy in 0073_07)

- **`skill-contract` MODIFIED** — the delivery-mode contract (modes, closure, hard stop) is owned by the
  *agent-neutrality* requirement, so widening it to the Superpowers root/payload is a MODIFIED delta
  there. It is a different section of the SKILL.md than the *coexistence* text 0073_07 rewrites — no
  collision.
- **`run-at-model` ADDED** — where/when delivery happens (codex direction, before step-5) plus the
  delivery-failure terminal state is a `run-at-model` mechanism, **referencing** the modified
  `skill-contract` requirement rather than restating the modes. Mirrors 0073_02/0073_03 (mechanism in
  `run-at-model`, policy to 0073_07).

## Verification

Prose edits in two `SKILL.md` files plus two spec deltas — no executable behavior in the skills. Verified
by `openspec validate --strict`, the compact linter, `node scripts/ptp-skill-behavior-tests.js` (no
regression), grep assertions on both skill files, and a new zero-dependency
`scripts/ptp-superpowers-delivery-tests.js` stubbing a synthetic Superpowers skills tree to assert
mode-1 closure enumeration, the mode-2 path shape, and the delivery-failure hard stop (a missing file →
`refused`/`needs-human-action` naming the file + "set `tdd-plugin=ptp`", never a silent `ptp-*` degrade).
No manual QA.
