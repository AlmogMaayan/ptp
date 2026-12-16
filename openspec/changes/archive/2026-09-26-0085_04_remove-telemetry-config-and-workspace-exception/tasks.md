Build state is RED until 0085_05, so every check below is static.  "Config skill" means `skills/ptp-config/SKILL.md`.

## 1. Config editor

- [x] 1.1 In the Config skill, delete the four `telemetry.*` registry entries, menu items 8–11 (renumber to 1–32), and set the count sentence to `thirty-two`. [prose-exempt: /ptp:config sessions] verify: `sed -n '/^### Step 2 /,/^### Step 2b/p' skills/ptp-config/SKILL.md | grep -c '^[0-9]*\. '` prints 32; `grep -c 'thirty-two entries'` prints 1.
- [x] 1.2 In the Config skill, delete the `telemetry` parent-shape bullet, the `telemetry` word in the absent-parents list, and the `telemetry` parent-creation clause in Step 5. [prose-exempt: /ptp:config sessions] verify: `grep -n 'telemetry' skills/ptp-config/SKILL.md` shows no line inside Step 3 or Step 5.
- [x] 1.3 In the Config skill, delete the `telemetry.mode` enum and `telemetry.root` string subsections, the `telemetry.port` and `telemetry.retentionDays` paragraphs, and the telemetry examples in the boolean note, integer heading, default hint and rejection messages.  Reword the `backlog.projectNumber` bound as "an upper bound would be invented". [prose-exempt: /ptp:config sessions] verify: `grep -n 'telemetry\|4318\|65535' skills/ptp-config/SKILL.md` shows no Step 4 line.
- [x] 1.4 In the Config skill, delete the six `telemetry` error-table rows and the four telemetry hard rules. [prose-exempt: /ptp:config sessions] verify: `grep -ci 'telemetry' skills/ptp-config/SKILL.md` prints 0.
- [x] 1.5 Remove the `telemetry` block from `.claude/ptp/config.json`, keeping `backlog`. [prose-exempt: ptp layered config readers] verify: `node -e "const c=require('./.claude/ptp/config.json');process.exit(c.telemetry||!c.backlog?1:0)"` exits 0.

## 2. Resolver self-test fixtures

- [x] 2.1 In `scripts/ptp-resolve-workspace.js` self-test and the `resolveConfigKey` doc comment, re-key `telemetry.root`→`codex.model` (trim-non-empty normalizer, values `global-model`/`repo-model`/`  ws-model  `), `telemetry.port`→`parallel.maxConcurrency` (1..10; 4000/5000→4/5), `telemetry.mode`→`parallel.mode`, `telemetry.retentionDays`→`review.maxIterations` (default 5); the throwing-normalizer probe `"ws/"` becomes `"ws-"`. verify: `node --check` exits 0; `grep -ci telemetry` prints 0; `grep -c 'indexOf("ws-")'` prints 1; cases `distinct-model-wins` and `distinct-concurrency-unaffected` grep once each.

## 3. Workspace and transport skills

- [x] 3.1 In `skills/ptp-workspace/SKILL.md`, replace the exception paragraph with: "The rule names no exception.  An exception requires amending this skill, and is never introduced by analogy."  Drop `telemetry.*` with `ptp-telemetry` from the key-owner list. [prose-exempt: ptp steps resolving openspec paths] verify: `grep -ci telemetry skills/ptp-workspace/SKILL.md` prints 0.
- [x] 3.2 In `skills/ptp-workspace/behavior-tests.md`, replace the `telemetry-exception` entry with id `no-exception-by-analogy`, ordered patterns `names\\s+no\\s+exception` then `never\\s+introduced\\s+by\\s+analogy`. [prose-exempt: skill behavior-test harness] verify: `grep -ci telemetry` on that file prints 0, and each pattern matches SKILL.md via `grep -P`.
- [x] 3.3 In `skills/ptp-github-projects-gh/SKILL.md`, drop `telemetry.*` from the layered-contract key list. [prose-exempt: backlog transport readers] verify: `grep -ci telemetry skills/ptp-github-projects-gh/SKILL.md` prints 0.

## 4. Verification

- [x] 4.1 Final static gate over the Config skill, `.claude/ptp/config.json`, `scripts/ptp-resolve-workspace.js`, `skills/ptp-workspace/` and `skills/ptp-github-projects-gh/SKILL.md`. verify: `grep -rli telemetry` over those paths prints nothing; `npx -y openspec validate 0085_04_remove-telemetry-config-and-workspace-exception --strict` passes.
