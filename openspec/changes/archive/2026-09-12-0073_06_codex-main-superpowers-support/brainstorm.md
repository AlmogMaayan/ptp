## Decision

Make `roles.main=codex` work under `tdd-plugin=superpowers` by delivering the governing Superpowers
skill text to the write-capable `codex exec` main run through `ptp-skill-contract` § *Agent neutrality*'s
**two existing modes**, generalized so mode 2's "plugin root" also names the **Superpowers install
root**, and adding a **delivery-failure hard stop** distinct from 0073_02's presence hard stop.

**Why the mechanism is needed.** Codex has no Skill tool and does not inherit the outer command/skill
context (`skills/ptp-run-at-model/SKILL.md:568-574`). Under `main=claude` a restored `superpowers:<x>`
arm is invoked through the subagent's Skill tool; under `main=codex` the same arm is inert unless the
outer session delivers the actual `SKILL.md` text into `$WORK_PROMPT` (or as a verified path). This is
the parallel, for the `superpowers` branch, of the PTP-native delivery the *Each caller documents its
Codex work-prompt delivery* requirement (`openspec/specs/run-at-model/spec.md:1476`) already owns for
the `ptp-*` skills.

**Preferred/default mode = mode 1 (verbatim inline carriage).** `ptp-skill-contract:65-69` states mode 1
is *always admissible — no sandbox setting forbids it*, whereas mode 2 (`:70-74`) is usable *only when
that path is verified readable from the Codex role's sandbox; never assumed readable*. The `main=codex`
main run is `-s workspace-write` (`:577`), which restricts **writes** to the workspace; whether it may
**read** the Superpowers install root under `~/.claude/plugins/cache/…` (outside the workspace) is a
sandbox-policy detail the outer session cannot prove without running Codex. The outer Claude session
**can** read that root (verified live below), so it always has the text to inline. Therefore mode 1 is
the default; mode 2 is an opt-in optimization used only when the caller has independently verified the
Codex sandbox can read the resolved path. This mirrors the contract's own default for the read-only
reviewer (`:67-68`) and keeps the common path robust.

**Install-root resolution.** The Superpowers root is read from the same source 0073_02's presence check
reads: `~/.claude/plugins/installed_plugins.json` →
`plugins["superpowers@claude-plugins-official"][].installPath` (verified live:
`C:\Users\maaya\.claude\plugins\cache\claude-plugins-official\superpowers\6.3.0`). Its skills live under
`<installPath>/skills/<skill-name>/SKILL.md`. Mode 2's "plugin root" — today only "the PTP plugin
directory the session resolved" (`:71-73`) — is widened to also name this Superpowers root, so a mode-2
path read points at `<superpowers root>/skills/<skill>/SKILL.md`.

**Transitive closure = deliver the whole skill directory verbatim, then follow in-scope sibling
skills.** Grounded in the installed 6.3.0 files, the seven governing skills reference:
- `brainstorming` → same-dir `visual-companion.md`, `spec-document-reviewer-prompt.md` (the visual
  companion is interactive/optional and is suppressed under ptp's autonomous mode, so not required);
- `writing-plans` → same-dir `plan-document-reviewer-prompt.md`; sibling
  `superpowers:subagent-driven-development` / `executing-plans` are *plan-execution* sub-skills that ptp
  runs as a **separate** `/ptp:apply` step, so they are out of scope for a plan-authoring run;
- `test-driven-development` → same-dir `writing-good-tests.md`;
- `systematic-debugging` → same-dir `root-cause-tracing.md`, `defense-in-depth.md`,
  `condition-based-waiting.md`; siblings `superpowers:test-driven-development` and
  `superpowers:verification-before-completion`, which **are** in scope when the run debugs;
- `requesting-code-review` → same-dir `code-reviewer.md`;
- `receiving-code-review`, `verification-before-completion` → `SKILL.md` only.

Chosen primitive: **deliver each in-scope skill's whole directory Markdown verbatim** (the `SKILL.md`
plus every supporting `.md` in that directory), which cannot miss a same-directory supporting-file
reference, then follow explicit cross-directory `superpowers:<sibling>` references the run's step
actually invokes by the same whole-directory delivery. This is the Superpowers analog of the contract's
transitive-closure rule (`:76-79`), which requires delivering the skill **and** every file it references
for a rule it does not restate.

**Which closure per command (scoped, not all 18 files at once).** The delivered set is scoped to the
Superpowers skills the running command's `ptp-run-at-model` work invokes: brainstorm family →
`brainstorming`; `plan` → `brainstorming` + `writing-plans`; `analyze` → `systematic-debugging`
(+ tdd/verification siblings); `/ptp:apply` → `test-driven-development` + `verification-before-completion`;
review family → `requesting-code-review` + `receiving-code-review`. The read-only Codex **reviewer**
(`ptp-codex-mode`) delivers no ptp-native skill text and likewise gets no Superpowers text — unchanged.

**Exact hard-stop condition and message.** After 0073_02's presence check has **passed** (plugin present
and enabled), if neither delivery mode can deliver the required closure — the install root is unreadable
from the outer session, a referenced `SKILL.md` or supporting file is missing, or a mode-2 path cannot
be verified readable and the outer session cannot itself read the text to inline — the outer session
surfaces a non-silent `refused` / `needs-human-action` terminal state (`skills/ptp-run-at-model/SKILL.md:638-651`)
naming the undeliverable Superpowers skill/file, and does **not** proceed on a reduced instruction set,
does **not** paraphrase, and does **not** silently degrade to the `ptp-*` skills. The fix text names the
undelivered file plus the always-available alternative "set `tdd-plugin=ptp`" (via `/ptp:config`). This
is exactly `ptp-skill-contract:81-84`'s "never proceed on a reduced instruction set" applied to the
Superpowers payload.

**Interaction with 0073_02's presence check.** Two ordered gates, two distinct failure modes:
1. **0073_02 (presence/enabled)** — fires when the registries say Superpowers is absent or disabled.
2. **This slice (delivery)** — fires only **after** 0073_02 passed: Superpowers *is* present and enabled,
   but its skill **text cannot reach the Codex run**. 0073_02's own design already names this as
   0073_06's separate stop (`0073_02/design.md:44-45`; `0073_02/brainstorm.md:68-69`). Both use the same
   `refused`/`needs-human-action` family and both offer "set `tdd-plugin=ptp`", but the diagnosis and the
   fix differ (install/enable vs. an unreadable/missing skill file), so the messages are distinct.

## Alternatives

- **Default to mode 2 (path read) because it is lighter on prompt size** — rejected: the contract forbids
  assuming the path is readable from the Codex sandbox (`:73-74`), and the `workspace-write` sandbox's
  read access to `~/.claude/plugins/cache/…` outside the workspace is unproven from the outer session.
  Mode 1 is always admissible; mode 2 stays an opt-in optimization when readability is verified.
- **Hand-enumerate individual referenced lines instead of whole-directory delivery** — rejected: fragile
  against Superpowers version drift and prone to missing a same-directory supporting file; whole-directory
  verbatim is the mechanically safe closure primitive.
- **Deliver the plan-execution sub-skills (`subagent-driven-development`/`executing-plans`) with
  `writing-plans`** — rejected for a plan-authoring run: ptp executes plans as a separate `/ptp:apply`
  step, so those siblings are out of that run's scope (they would be in scope only for an execution run,
  which is not what `/ptp:plan`'s codex work does).
- **Silently fall back to `ptp-*` when delivery fails** — rejected: violates the never-degrade rule; the
  operator chose `superpowers` explicitly and must be told delivery failed.
- **Fold this into 0073_02's presence hard stop** — rejected: different failure mode (present-and-enabled
  but text unreachable), different diagnosis and fix; 0073_02 explicitly scoped it out to this slice.

## Assumptions

- Superpowers 6.3.0 is installed at the `installPath` from `installed_plugins.json` and its `skills/`
  tree is readable by the outer Claude session (verified live); the presence gate (0073_02) has already
  passed by the time this delivery step runs.
- The `main=claude` direction is unaffected — its subagent still invokes the restored `superpowers:<x>`
  arm through the Skill tool; this slice touches only the `main=codex` delivery.
- The delivered Superpowers text carries Superpowers' own default output-path/commit/approval-gate
  instructions (e.g. `brainstorming/SKILL.md:100` "save to `docs/superpowers/specs/…` and commit"). The
  0073_03 directive already carried in `$WORK_PROMPT` ("write to the ptp target named in this prompt,
  do not commit, do not stop at a human approval gate") and 0073_05's per-command concrete ptp target
  override those instructions by the operator-instruction-outranks-skill precedence. This slice therefore
  requires the delivery payload to be **accompanied by** the 0073_03 directive + 0073_05 target so
  Codex's literal reading of the delivered text is overridden — it does **not** re-design 0073_05.
- Spec homes: the delivery-mode widening is a MODIFIED delta on the `skill-contract` capability's
  agent-neutrality requirement (the modes' owner); the codex-direction delivery obligation + the
  delivery-failure hard stop is an ADDED requirement in `run-at-model` (mechanism), mirroring how 0073_02
  and 0073_03 added mechanism to `run-at-model` and left policy to `superpowers-migration`/0073_07. No
  collision with 0073_07 (which rewrites `superpowers-migration` and the skill-contract *coexistence*
  section, not the *agent-neutrality* section) or 0073_02 (different requirement).
- Verification is automated (grep assertions on the two skill files + `openspec validate --strict` +
  compact linter + `node scripts/ptp-skill-behavior-tests.js` no-regression); the prose edits have no
  executable behavior, so a test **stubs** the two delivery modes and the hard-stop trigger via a small
  Node fixture rather than requiring manual QA.
