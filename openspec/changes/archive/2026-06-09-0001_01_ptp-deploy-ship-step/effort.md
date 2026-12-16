opus.high

Model — opus. Although each file's body is largely pre-authored in the approved plan
(transcription, not novel design), the change is cross-cutting and high-blast-radius: it
edits two foundational safety skills (`ptp-branch-guard`, the main `ptp` skill) and
introduces the *single* deliberate exception to ptp's never-auto-commit / never-auto-push
invariant. Getting the prose invariants exactly right — approval **detected** not
configured, `gh pr review --approve` and `--admin` appearing **only** in negative context,
deploy-fixes never on the base branch — is correctness-sensitive in a way that rewards
opus-level care; a subtle wording slip here would mis-document a safety-critical command.

Effort — high. The work spans 9 tasks across 8 files with interacting constraints: strict
cross-reference consistency (skill + both commands + branch-guard + ptp flow + README all
referencing each other with no stray `ptp-deploy-pr-approved` typo), a version-lockstep
bump that has regressed before (commit 13ff499), and grep-verified negative-only mentions of
dangerous flags. Each edit is individually clear but the whole only passes if every
constraint holds simultaneously — careful step-by-step verification materially lowers risk.
Not xhigh: there is no concurrency, runtime state machine, or live-deploy execution to get
wrong (validation is structural only — no real PR/merge/deploy is exercised).
