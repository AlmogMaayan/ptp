sonnet.high

Implementation is broad but low-subtlety: ~19 files, almost all mechanical markdown edits. The two
genuine reasoning tasks are (1) authoring the `ptp-codex-mode` resolution + flag-append rule so it
reads exactly like the existing `codex.mode` block and is correct about flag ordering (flags before
the stdin `-`, quoting, both-unset = today's invocation), and (2) extending the `ptp-config` registry
with a brand-new `string` kind plus its value-selection branch without disturbing the existing
merge-write guards. The bulk of the work — adding a one-line reference to the flag-append rule across
16 call-site files — is repetitive but demands care: each file must be read to place the reference only
where the `codex exec` invocation is actually described (some reference the pattern narratively), and
the grep-verify task must confirm no call site was missed. No state, concurrency, security, or data-
integrity surface, and there is no runtime (verification is contract self-consistency + `openspec
validate --strict`), so `sonnet` is sufficient on the model dial; `high` effort is warranted by the
easy-to-get-subtly-wrong flag-ordering/quoting detail and the 16-site consistency sweep where a missed
or mis-placed reference silently breaks the SSOT guarantee. Round up to `high` (not `medium`) because a
subtle flag-assembly error would preserve valid markdown yet produce a wrong `codex exec` command.
