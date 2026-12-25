#!/usr/bin/env node
"use strict";

/**
 * ptp-apply-role-tests.js
 *
 * Asserts, over the REAL repository files, the role-aware contract of the workflow apply agent
 * introduced by 0067_01_apply-stage-codex-role:
 *
 *   - `agents/ptp-apply.md` resolves the role pair via `ptp-agent-roles`, keeps a byte-identical
 *     `claude` in-session path, and defines a `main=codex` write-capable `codex exec -s workspace-write`
 *     shell-out (model/effort from `ptp-codex-mode`) whose `$WORK_PROMPT` is self-contained, that
 *     blocks (never silently falls back) when `codex` is missing from PATH, and that never uses the
 *     sandbox-bypass flag.
 *   - `workflows/ptp-full-apply.js` reads NO role/codex config itself yet still defines `APPLY_SCHEMA`.
 *
 * These are prose/source assertions against the shipped files — the `agents/ptp-apply.md` branch is a
 * spawned-agent prompt, so it is driven RED->GREEN by this reader rather than by an executed harness.
 *
 * Plain Node, zero dependencies, no network. Resolves every path from its own location.
 *
 * Usage: node scripts/ptp-apply-role-tests.js
 * Exit codes: 0 all assertions hold, 1 one or more failed (each printed as a FAIL line).
 */

const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..");

function readFile(rel) {
  return fs.readFileSync(path.join(REPO_ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

// The patterns every lifecycle writer of a stage record must meet. A writer that may run as Codex
// also has to hand the script's absolute path to the Codex work prompt.
function stageRecordAssertions(file, codexWriter) {
  const requires = [
    "node\\s+scripts/ptp-stage-record\\.js\\s+write\\s+--folder",
    "never\\s+write\\s+a\\s+script\\s+of\\s+your\\s+own",
    "script\\s+adds\\s+`kind`\\s+and\\s+`timestamp`",
  ];
  if (codexWriter) requires.push("script's\\s+absolute\\s+path");
  return requires
    .map((pattern) => ({
      file,
      kind: "requires",
      pattern,
      why: "a lifecycle record is written by scripts/ptp-stage-record.js",
    }))
    .concat({
      file,
      kind: "forbids",
      pattern:
        "replace-if-exists|write-temp-then-rename|uniquely\\s+named\\s+temp|temporary\\s+file\\s+in\\s+the\\s+same",
      why: "the script owns the atomic write",
    });
}

// The patterns every review writer of a stage record must meet. `forbids` lists the leftovers of the
// hand-written record that this file held before.
function reviewRecordAssertions(file, codexWriter, forbids) {
  const requires = ["ptp-stage-record\\.js write", "Never\\s+write\\s+your\\s+own\\s+script\\s+for\\s+a\\s+record"];
  if (codexWriter) requires.push("script's\\s+absolute\\s+path");
  return requires
    .map((pattern) => ({
      file,
      kind: "requires",
      pattern,
      why: "a review record is written by scripts/ptp-stage-record.js",
    }))
    .concat(
      forbids.map((pattern) => ({
        file,
        kind: "forbids",
        pattern,
        why: "the script owns the write and the fingerprint",
      }))
    );
}

// Each assertion: { file, kind: "requires" | "forbids", pattern, why }. A "requires" fails when the
// pattern is absent; a "forbids" fails when it is present. Patterns are matched case-insensitively.
const ASSERTIONS = [
  // --- agents/ptp-apply.md: role resolution ---------------------------------------------------
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "ptp-agent-roles",
    why: "the apply agent must resolve { main, reviewer } via ptp-agent-roles",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "byte-identical",
    why: "the claude direction must be stated as byte-identical to the pre-change in-session behavior",
  },
  // --- agents/ptp-apply.md: the codex direction -----------------------------------------------
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "codex exec -s workspace-write",
    why: "the main=codex direction must shell out to a write-capable codex exec -s workspace-write",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "codex\\.model",
    why: "the codex direction's model must come from codex.model",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "codex\\.reasoningEffort",
    why: "the codex direction's reasoning effort must come from codex.reasoningEffort",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "ptp-codex-mode",
    why: "the codex direction's model/effort resolution is owned by ptp-codex-mode",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "\\$WORK_PROMPT",
    why: "the codex direction must build a $WORK_PROMPT for the shell-out",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "self-contained",
    why: "the $WORK_PROMPT must be self-contained per ptp-skill-contract",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "openspec-apply-change",
    why: "the self-contained prompt directs Codex to read skills/openspec-apply-change/SKILL.md (delivery mode 2)",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "ptp-branch-prep",
    why: "the codex prompt must note HEAD is already on the feature branch so ptp-branch-prep is not launched",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "install .{0,14}codex.{0,32}roles\\.main=claude",
    why: "a missing codex CLI must block with remediation (install codex, or set roles.main=claude)",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "requires",
    pattern: "blocked",
    why: "a missing codex CLI on the codex path must return stageReached: blocked, never a silent fallback",
  },
  {
    file: "agents/ptp-apply.md",
    kind: "forbids",
    pattern: "--dangerously-bypass-approvals-and-sandbox",
    why: "the write-capable invocation must never bypass the sandbox/approvals",
  },
  // --- full-apply launchers: Codex review target via the apply-review chain (0082_03) ----------
  {
    file: "skills/ptp-full-apply/SKILL.md",
    kind: "requires",
    pattern: "codex\\.apply-review",
    why: "ptp-full-apply resolves the per-story Codex review target via the codex.apply-review lookup chain",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "codex\\.apply-review",
    why: "ptp-full Phase B resolves the per-story Codex review target via the codex.apply-review lookup chain",
  },
  // --- plan.recutOpusSlices gates the opus re-cut pass (0108_01) ---------------------------------
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "plan\\.recutOpusSlices",
    why: "the opus re-cut pass is keyed by plan.recutOpusSlices",
  },
  {
    file: "skills/ptp-full/references/opus-recut.md",
    kind: "requires",
    pattern: "plan\\.recutOpusSlices",
    why: "the opus re-cut pass is keyed by plan.recutOpusSlices",
  },
  {
    file: "skills/ptp-config/SKILL.md",
    kind: "requires",
    pattern: "plan\\.recutOpusSlices",
    why: "the opus re-cut pass is keyed by plan.recutOpusSlices",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "disabled by config \\(plan\\.recutOpusSlices is false\\)",
    why: "the off path names its report line",
  },
  {
    file: "skills/ptp-full/references/opus-recut.md",
    kind: "requires",
    pattern: "disabled by config \\(plan\\.recutOpusSlices is false\\)",
    why: "the off path names its report line",
  },
  {
    file: "skills/ptp-full/references/opus-recut.md",
    kind: "forbids",
    pattern: "reads no configuration key",
    why: "the opus pass now reads plan.recutOpusSlices",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "always on, optional",
    why: "the opus trigger is no longer always on",
  },
  // --- a brainstorm size halt continues into Phase A (0114_06) --------------------------------
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "Every other outcome is non-green",
    why: "a brainstorm size halt is non-green yet no longer stops the run",
  },
  ...["`continued`", "Open findings: unknown", "Second reviewer never ran"].map((literal) => ({
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "\\*\\*Phase 0 section\\*\\*(?:(?!\\n- \\*\\*)[\\s\\S])*" + literal,
    why: "the Phase 0 report section must explain a size halt that continued",
  })),
  // --- workflows/ptp-full-apply.js: stays role-agnostic ---------------------------------------
  {
    file: "workflows/ptp-full-apply.js",
    kind: "requires",
    pattern: "APPLY_SCHEMA",
    why: "the orchestrator keeps defining APPLY_SCHEMA",
  },
  // --- workflows/ptp-full-apply.js: Codex dispatch directive (0076_05) -------------------------
  {
    file: "workflows/ptp-full-apply.js",
    kind: "requires",
    pattern: "function codexDispatchDirective",
    why: "the workflow defines a codexDispatchDirective helper naming only the set Codex dimensions",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "requires",
    pattern: "codexDispatchDirective\\(codexApplyModel",
    why: "the apply prompt injects the Codex directive from the story's apply Codex fields",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "requires",
    pattern: "codexDispatchDirective\\(codexReviewModel",
    why: "reviewPromptLines injects the Codex directive from the story's review Codex fields",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "forbids",
    pattern: "configLayers",
    why: "the orchestrator must read no layered config itself",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "forbids",
    pattern: "resolveConfigKey",
    why: "the orchestrator must read no config key itself",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "forbids",
    pattern: "ptp-resolve-roles",
    why: "the orchestrator must not resolve roles itself; the spawned agent does",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "forbids",
    pattern: "readFileSync",
    why: "the orchestrator runs in a sandbox with no file access and must read no config file",
  },
  // --- the stage-record `dispatch` field (0113_04) --------------------------------------------
  ...[
    "skills/ptp-run-at-model/SKILL.md",
    "agents/ptp-apply.md",
    "commands/apply.md",
    "skills/ptp-review-loop/SKILL.md",
    "commands/review-full.md",
    "commands/review-plan-full.md",
    "skills/ptp-review-brainstorm-full/SKILL.md",
    "agents/ptp-review.md",
    "commands/review-fix.md",
    "commands/archive.md",
    "skills/ptp-archive-force/SKILL.md",
    "commands/status.md",
  ].map((file) => ({
    file,
    kind: "requires",
    pattern: "dispatch-record\\.md",
    why: "the dispatch field's copy rules have one owner, which this file links",
  })),
  {
    file: "skills/ptp-run-at-model/SKILL.md",
    kind: "requires",
    pattern: "You are running at model `<model>`\\.",
    why: "a Claude main run's prompt must name its model",
  },
  {
    file: "skills/ptp-run-at-model/SKILL.md",
    kind: "requires",
    pattern: "You are running at Codex model `<model>`, reasoning effort `<effort>`\\.",
    why: "a Codex main run's prompt must name its Codex model and effort",
  },
  {
    file: "workflows/ptp-full-apply.js",
    kind: "requires",
    pattern: "You are running at model \\\\`\\$\\{mdl\\}\\\\`\\.",
    why: "the full-apply apply prompt must name the model it spawns at",
  },
  {
    file: "skills/ptp-run-at-model/references/dispatch-record.md",
    kind: "requires",
    pattern: "codex-default",
    why: "a Codex value ptp left unset is recorded as codex-default",
  },
  {
    file: "skills/ptp-run-at-model/references/dispatch-record.md",
    kind: "requires",
    pattern: "never from its own knowledge",
    why: "a run copies dispatch values and never self-reports them",
  },
  // --- the main-run agent types (0116_01) ------------------------------------------------------
  {
    file: "skills/ptp-run-at-model/SKILL.md",
    kind: "requires",
    pattern: "\\n     - \\(b\\)(?:(?!\\n     - \\(c\\))[\\s\\S])*does\\s+not\\s+hold\\s+`Skill`",
    why: "part (b) must give a file path to a type without the Skill tool",
  },
  ...["work", "review", "archive", "restate"].map((kind) => ({
    file: "agents/ptp-" + kind + "-run.md",
    kind: "requires",
    pattern: "name\\s+the\\s+missing\\s+tool\\s+and\\s+the\\s+step",
    why: "a main run that lacks a needed tool must refuse and say which tool and step",
  })),
  // --- dual-reviewer trim handoff and size-halt outcome (0114_02) -----------------------------
  {
    file: "commands/review-plan-full.md",
    kind: "requires",
    pattern: "`trimmedDocuments = <Phase 1's returned `trimmedDocuments`",
    why: "Phase 2 must receive Phase 1's trimmed names as the already-trimmed input",
  },
  {
    file: "commands/review-plan-full.md",
    kind: "requires",
    pattern: "Second reviewer never ran: Phase 1 halted on the artifact budget\\.",
    why: "a Phase 1 size halt must say the second reviewer never ran",
  },
  {
    file: "commands/review-plan-full.md",
    kind: "requires",
    pattern: "PHASE 2 ARTIFACT BUDGET EXCEEDED[^\\n]*open findings",
    why: "a Phase 2 size halt must carry its open findings",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "open review findings input",
    why: "a re-cut must pass the lineage's open findings",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "copy of the parent's list",
    why: "a split's child must start with the parent's findings",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "Open findings: unknown",
    why: "a missing findings list must not be shown as empty",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "Second reviewer never ran: Phase 1 halted",
    why: "the report must relay the second-reviewer line",
  },
  // --- review.autoRecutOnBudgetExceeded defaults to true (0114_05)
  {
    file: "skills/ptp-config/SKILL.md",
    kind: "requires",
    pattern: "\"autoRecutOnBudgetExceeded\"\\],\\s+kind:\\s+\"boolean\",\\s+default:\\s+true",
    why: "the registry default must be true",
  },
  {
    file: "skills/ptp-config/SKILL.md",
    kind: "forbids",
    pattern: "Stop the run and report, exactly as today \\(default\\)",
    why: "the off option must no longer be marked default",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "resolved value is a JSON boolean, default `true`",
    why: "the reader must default to true",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "the default `true` applies only when no\\s+layer supplies a valid boolean",
    why: "true applies only when no layer sets the key",
  },
  {
    file: "README.md",
    kind: "requires",
    pattern: "\\| `review\\.autoRecutOnBudgetExceeded` \\| boolean \\| `true` \\|",
    why: "the key row must show the new default",
  },
  // --- the narrow post-join recheck (0115_01) ---------------------------------------------------
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "references/narrow-recheck\\.md",
    why: "the orchestrator must point to the file that owns the recheck",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "no recheck failed",
    why: "the gate must also need that no recheck failed",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "findings of its full review",
    why: "a budget halt adds the findings of the full review, not of the recheck",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "step 2e",
    why: "commands/full-plan.md has no step 2e, so the pointer is dead",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "further .review-plan-full. pass",
    why: "a recheck is no longer a second full review",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "recheck's, if one ran",
    why: "a recheck no longer replaces the outcome the gate reads",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "OS temp folder",
    why: "the plan copies must stay outside the workspace",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "either signal is missing",
    why: "a missing signal must count as a change",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "no second reviewer",
    why: "the recheck is one main-agent pass",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "never asks for a re-cut",
    why: "the recheck has no size check",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "review\\.minSeverity",
    why: "the recheck must say that the severity threshold does not apply",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "cap-reached",
    why: "a failed recheck must mark the slice as not converged",
  },
  // --- size re-cuts settle before one recheck walk (0115_02) ----------------------------------
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "join → recheck → gate\\s+cycle",
    why: "the recheck no longer repeats with each re-cut",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "forbids",
    pattern: "re-apply this same gate",
    why: "the children are reviewed before the walk, not gated by themselves",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "recheck walk once over the final\\s+slice set",
    why: "one walk runs after the last re-cut",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "split counts as a change",
    why: "a slice that depended on a split slice is rechecked",
  },
  {
    file: "skills/ptp-full/SKILL.md",
    kind: "requires",
    pattern: "skips the recheck walk",
    why: "a re-cut that stops the run skips the walk",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "## Split dependencies(?:(?!\\n## )[\\s\\S])*final\\s+replacement",
    why: "a split dependency is compared with every final replacement",
  },
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "## Split dependencies(?:(?!\\n## )[\\s\\S])*before its first review",
    why: "a repointed dependency counts only after the first review",
  },
  // --- plan and artifact review call the check script (0117_02) -------------------------------
  {
    file: "commands/plan.md",
    kind: "requires",
    pattern: "node\\s+scripts/ptp-check\\.js\\s+--workspace\\s+<resolved\\s+workspace\\s+root>\\s+--change\\s+<change-id>",
    why: "validation, lint and sizes come from one check call with the workspace root",
  },
  {
    file: "commands/plan.md",
    kind: "requires",
    pattern: "no\\s+validation\\s+result",
    why: "a missing validation result must be fetched directly",
  },
  {
    file: "commands/plan.md",
    kind: "forbids",
    pattern: "ptp-compact-lint\\.js",
    why: "the linter runs only through the check script",
  },
  {
    file: "commands/review-plan.md",
    kind: "requires",
    pattern: "node\\s+scripts/ptp-check\\.js\\s+--workspace\\s+<resolved\\s+workspace\\s+root>\\s+--change\\s+<change-id>",
    why: "validation, lint and sizes come from one check call with the workspace root",
  },
  {
    file: "commands/review-plan.md",
    kind: "requires",
    pattern: "no\\s+validation\\s+result",
    why: "a missing validation result must be fetched directly",
  },
  {
    file: "commands/review-plan.md",
    kind: "forbids",
    pattern: "ptp-compact-lint\\.js",
    why: "the linter runs only through the check script",
  },
  {
    file: "commands/codex-review-plan.md",
    kind: "requires",
    pattern: "node\\s+scripts/ptp-check\\.js\\s+--workspace\\s+<resolved\\s+workspace\\s+root>\\s+--change\\s+<change-id>",
    why: "validation, lint and sizes come from one check call with the workspace root",
  },
  {
    file: "commands/codex-review-plan.md",
    kind: "requires",
    pattern: "no\\s+validation\\s+result",
    why: "a missing validation result must be fetched directly",
  },
  {
    file: "commands/codex-review-plan.md",
    kind: "forbids",
    pattern: "ptp-compact-lint\\.js",
    why: "the linter runs only through the check script",
  },
  {
    file: "commands/plan.md",
    kind: "requires",
    pattern: "Write\\s+`effort\\.md`[\\s\\S]*ptp-check\\.js[\\s\\S]*plan-run\\.json",
    why: "the check must see the new effort.md, and the plan-run record comes last",
  },
  {
    file: "commands/review-plan.md",
    kind: "requires",
    pattern: "word-count\\s+row[\\s\\S]{0,200}no\\s+finding",
    why: "a word-count row must not raise a finding",
  },
  {
    file: "commands/codex-review-plan.md",
    kind: "requires",
    pattern: "word-count\\s+row[\\s\\S]{0,200}no\\s+finding",
    why: "a word-count row must not raise a finding",
  },
  {
    file: "commands/review-plan-full.md",
    kind: "requires",
    pattern: "Per-iteration\\s+verification\\s+is\\s+one\\s+`scripts/ptp-check\\.js`\\s+run",
    why: "the loop verifies through the check script",
  },
  {
    file: "skills/ptp-run-at-model/references/authoring-run-records.md",
    kind: "requires",
    pattern: "artifacts,\\s+`effort\\.md`,\\s+check,\\s+`plan-run\\.json`,\\s+report",
    why: "the record order must match the plan steps",
  },
  // --- lifecycle writers call the stage-record script (0118_01) --------------------------------
  ...stageRecordAssertions("agents/ptp-apply.md", false),
  ...stageRecordAssertions("commands/apply.md", true),
  ...stageRecordAssertions("commands/archive.md", true),
  ...stageRecordAssertions("skills/ptp-archive-force/SKILL.md", true),
  ...stageRecordAssertions("skills/ptp-full/references/opus-recut.md", false),
  ...stageRecordAssertions("skills/ptp-run-at-model/references/authoring-run-records.md", true),
  // --- review writers call the stage-record script (0118_03) -----------------------------------
  ...reviewRecordAssertions("commands/review-full.md", true, ["uniquely named temp", "code-marker-fingerprint"]),
  ...reviewRecordAssertions("commands/review-plan-full.md", true, ["uniquely named temp"]),
  ...reviewRecordAssertions("skills/ptp-review-brainstorm-full/SKILL.md", true, ["uniquely named temp"]),
  ...reviewRecordAssertions("commands/review-fix.md", true, ["write-temp-then-rename"]),
  ...reviewRecordAssertions("agents/ptp-review.md", false, [
    "write-temp-then-rename",
    "code-marker-fingerprint",
    "agents whose phases",
  ]),
  ...reviewRecordAssertions("skills/ptp-full/references/narrow-recheck.md", false, ["atomic write protocol"]),
  {
    file: "skills/ptp-full/references/narrow-recheck.md",
    kind: "requires",
    pattern: "--update",
    why: "a failed recheck changes only the outcome of the plan record",
  },
  {
    file: "skills/ptp-full-apply/SKILL.md",
    kind: "forbids",
    pattern: "code-marker-fingerprint",
    why: "the fingerprint is the script's business",
  },
  {
    file: "skills/ptp-full-apply/SKILL.md",
    kind: "forbids",
    pattern: "backlog-continue",
    why: "no command reads the code record to skip a review",
  },
  // --- the tally is added and drawn by the stage-record script (0118_04) ------------------------
  ...[
    "commands/review-full.md",
    "commands/review-plan-full.md",
    "skills/ptp-review-brainstorm-full/SKILL.md",
    "skills/ptp-full/SKILL.md",
    "skills/ptp-full/references/narrow-recheck.md",
    "commands/brainstorm-full.md",
    "skills/ptp-brainstorm-full/SKILL.md",
    "skills/ptp-prompt-full/SKILL.md",
    "skills/ptp-full-apply/SKILL.md",
  ].map((file) => ({
    file,
    kind: "requires",
    pattern: "the\\s+`tally`\\s+call",
    why: "a tally is merged and drawn by scripts/ptp-stage-record.js, not by hand",
  })),
  ...[
    "commands/review-full.md",
    "commands/review-plan-full.md",
    "skills/ptp-review-brainstorm-full/SKILL.md",
  ].map((file) => ({
    file,
    kind: "forbids",
    pattern: "write-temp-then-rename",
    why: "the script owns the atomic write",
  })),
  {
    file: "agents/ptp-review.md",
    kind: "requires",
    pattern: "ptp-stage-record\\.js tally",
    why: "the review agent merges its two phases through the script",
  },
  {
    file: "agents/ptp-review.md",
    kind: "forbids",
    pattern: "tally --table",
    why: "the review agent returns JSON and prints no table",
  },
  // --- the review loop's rules are split by kind (0118_05) -------------------------------------
  ...[
    ["agents/ptp-review.md", "code"],
    ["commands/review-loop.md", "code"],
    ["commands/codex-review-loop.md", "code"],
    ["commands/review-full.md", "code"],
    ["commands/review-plan.md", "artifact"],
    ["commands/review-plan-loop.md", "artifact"],
    ["commands/codex-review-plan-loop.md", "artifact"],
    ["commands/review-plan-full.md", "artifact"],
    ["skills/ptp-review-brainstorm-full/SKILL.md", "brainstorm"],
  ].map(([file, kind]) => ({
    file,
    kind: "requires",
    pattern: "references/" + kind + "-kind\\.md",
    why: "it must name the kind file that holds the " + kind + " review rules",
  })),
  {
    file: "skills/ptp-skill-contract/SKILL.md",
    kind: "requires",
    pattern: "(?:references/<kind>-kind\\.md[\\s\\S]*){3}",
    why: "all three places that give key computation to the loop skill must name the kind file",
  },
];

function main() {
  const failures = [];
  const cache = {};
  for (const a of ASSERTIONS) {
    let body = cache[a.file];
    if (body === undefined) {
      try {
        body = readFile(a.file);
      } catch (e) {
        failures.push(a.file + ": unreadable (" + e.message + ")");
        cache[a.file] = null;
        continue;
      }
      cache[a.file] = body;
    }
    if (body === null) continue;
    let re;
    try {
      re = new RegExp(a.pattern, "i");
    } catch (e) {
      failures.push(a.file + ": uncompilable pattern '" + a.pattern + "': " + e.message);
      continue;
    }
    const matched = re.test(body);
    if (a.kind === "requires" && !matched) {
      failures.push("FAIL " + a.file + " [requires /" + a.pattern + "/]: " + a.why);
    } else if (a.kind === "forbids" && matched) {
      failures.push("FAIL " + a.file + " [forbids /" + a.pattern + "/]: " + a.why);
    }
  }

  const directiveFailure = checkSuperpowersDirectiveMatchesSkill();
  if (directiveFailure) failures.push(directiveFailure);

  for (const f of failures) process.stdout.write(f + "\n");
  if (failures.length > 0) {
    process.stdout.write(failures.length + " assertion(s) failed\n");
    return 1;
  }
  process.stdout.write("OK: " + (ASSERTIONS.length + 1) + " apply-role assertions hold\n");
  return 0;
}

// Case "superpowers directive matches ptp-run-at-model" (0089_01): the workflow's superpowers
// skill-set directive string, once its JS escapes are undone, must occur verbatim exactly twice in
// skills/ptp-run-at-model/SKILL.md (part (h) and the main=codex list). Returns a FAIL line or null.
const DIRECTIVE_CASE = "superpowers directive matches ptp-run-at-model";
function checkSuperpowersDirectiveMatchesSkill() {
  let workflow;
  let skill;
  try {
    workflow = readFile("workflows/ptp-full-apply.js");
    skill = readFile("skills/ptp-run-at-model/SKILL.md");
  } catch (e) {
    return "FAIL " + DIRECTIVE_CASE + ": unreadable (" + e.message + ")";
  }
  const m = /tddPlugin === 'superpowers'\)\s*\{\s*return '((?:[^'\\\n]|\\.)*)'/.exec(workflow);
  if (!m) {
    return "FAIL " + DIRECTIVE_CASE + ": workflows/ptp-full-apply.js has no single-quoted superpowers directive string";
  }
  const directive = m[1].replace(/\\(.)/g, "$1");
  const count = skill.split(directive).length - 1;
  if (count !== 2) {
    return "FAIL " + DIRECTIVE_CASE + ": the workflow directive occurs " + count +
      " time(s) verbatim in skills/ptp-run-at-model/SKILL.md, expected 2";
  }
  return null;
}

if (require.main === module) {
  process.exit(main());
}

module.exports = { ASSERTIONS };
