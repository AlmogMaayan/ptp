## Decision

Add a new skill `skills/ptp-learn/SKILL.md` that owns the `learning-mode` key and the two learnings file paths.  Add a new script `scripts/ptp-learn.js` that resolves both for the outer session and prints one JSON object.

The script reuses the layered-config code in `scripts/ptp-resolve-workspace.js` (`configLayers`, `resolveConfigKey`, `REJECT` at :190-279), the same way `scripts/ptp-allocate-epic.js:326-333` resolves `epic-id-generator`.

One root drives both answers.  The root that picks the project learnings file is also the root that `configLayers` reads as the workspace layer, so the mode and the file always come from the same workspace.

Nothing calls the script yet, so no command changes behavior.

## Alternatives

- **Write the rules into `ptp-workspace` instead of a new skill** — rejected: that skill states it owns no key's validity rule (skills/ptp-workspace/SKILL.md:408-417).  Each key lives with its own owner skill.
- **Add `learning-mode` handling to `ptp-resolve-workspace.js` itself** — rejected: that script is a derived surface that owns no key and takes every normalizer from its caller (scripts/ptp-resolve-workspace.js:7-11).
- **Take the project root from the labels of `configLayers` entries** — rejected: the duplicate-path rule drops the workspace entry when it equals the repo root (skills/ptp-workspace/SKILL.md:366-378).  The labels then cannot tell a root workspace apart from "no workspace", so the fallback could not be named.

## Assumptions

- With `--workspace <root>`, the script trusts that root as the caller's one resolution.  Without it, the script runs the same bounded walk `ptp-workspace` defines, then falls back to the git root, then to the working directory. — `configLayers` already walks when no root is given (scripts/ptp-resolve-workspace.js:204-212).  `/ptp:prompt-fix` names no workspace step (commands/prompt-fix.md:1-19).
- The fallback only places the learnings file.  It never anchors an `openspec/` path, so it is not the fallback `ptp-workspace` bans for a failed resolution. — skills/ptp-workspace/SKILL.md:158-160.
- The script must export the walk helpers `findGitRoot` and `findWorkspaceRoot` from `ptp-resolve-workspace.js`.  This adds exports only and no rule. — Today only four names are exported (scripts/ptp-resolve-workspace.js:576-581).
- Values match exactly, with no trimming or case folding, like the sibling enum keys. — scripts/ptp-allocate-epic.js:326-328.
- The user file sits beside the global config, under the home folder that `PTP_HOME_DIR` overrides. — scripts/ptp-resolve-workspace.js:145-147.
- A `--workspace` path that is not an existing directory is a usage error (exit 2).  A config typo never is. — The resolver's own usage-error shape (skills/ptp-workspace/SKILL.md:129-132).
- The self-test runs as a new `scripts/ptp-test.js` step.  `ptp-resolve-scout-gate.js` has a self-test that is not a step, so being a step is not automatic. — scripts/ptp-test.js:65-109.
