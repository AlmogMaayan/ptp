opus.high

31 tasks across five surfaces — `commands/merge-to-master.md`, two skills
(`skills/ptp-branch-guard/SKILL.md`, `skills/ptp-deploy/SKILL.md`), `README.md`, and one `deploy`
spec delta — puts the anchor row at `opus | high` on task count alone, and the blast radius confirms
the model dial independently: the edits re-scope a refusal that three other commands
(`/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:archive-and-deploy`) share through the same
`ptp-deploy` skill, so a scoping mistake silently changes commands this change is required to leave
untouched.

The EFFORT dial does **not** round down, even though `tasks.md` names the exact file, the exact
section, the exact edit, and an `rg`/`git diff` verification for every one of its 31 checkboxes and
leaves no design decision open. The round-down's executional-risk carve-out fires: this change *is*
an invariant — "a failed or partial `ptp-branch-prep` must never fall through to the pipeline's
`git add -A`" — and the risk is getting a correctly-decided edit subtly wrong rather than deciding
wrongly. Task 1.4 writes a four-condition boolean gate whose fourth clause must read "`stashed ===
true` **and** `stashRestored !== true`" and not either tempting one-clause form. The conjunctive form
STOPs exactly when a stash exists and was not proven restored. A bare `stashRestored === false` is
`false` for an absent key, so it **falls through** on a prep that reported a bad pop by omission; a
bare unconditional `stashRestored !== true` is `true` for that same absent key, so it spuriously STOPs
a perfectly clean prep. One clause transcribed loosely and the very next action in
the pipeline stages, commits, pushes, and proposes `<<<<<<<` conflict markers for squash-merge into
`master`, or commits onto the base branch itself.

Two further transcription traps keep the effort at `high` rather than `medium`: task 5.1 must leave
the `mode == deploy` precondition **byte-for-byte** unchanged while rewriting the `merge-only` arm
beside it, and task 1.3 must keep `ptp-workflow-cache-heal` ordered *before* the
`Workflow({ name: 'ptp:ptp-branch-prep' })` call. Both are verified by grep in tasks 9.2 and 9.5, but
both are the kind of adjacency error that reads as correct on the first pass.

The MODEL dial is not lowered by the detailed `tasks.md`: detail makes each task cheaper to reason
about, not the reach smaller, and the reach here spans a command, two shared skills, the README, and
a spec capability consumed by four commands. `roles.main` is unset in both config files and
`PTP_MAIN_AGENT` is unset, so the main agent resolves to the default `claude` and this
`{model}.{effort}` pair is consumed directly by `ptp-run-at-model`.
