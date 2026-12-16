opus.high

The implementation is a small set of files (one new skill markdown, one thin command markdown, one
README edit, two one-line manifest bumps), but the hardest task is not purely mechanical: the
`ptp-version` skill must state a load-bearing resolution + degradation contract correctly the first
time, because slice 02's `/ptp:update` inherits it verbatim. That contract has interacting
constraints — installed resolution against the exact `id: "ptp@ptp"` shape; the
marketplace-refresh-then-local-read primary with a GitHub-raw fallback in the right order;
semver-aware numeric comparison with a documented string-compare degradation; and a strict
no-false-verdict rule across every failure mode (CLI missing, malformed JSON, missing local file,
offline fallback). Getting the fallback ordering or the "never report up-to-date when latest is
unknown" rule subtly wrong would ship a misleading viewer and poison the shared skill slice 02
depends on. The thin command, README, and manifest bumps are mechanical, but the skill is
interacting-constraint reasoning against caller-verified commands, which rounds the recommendation up
to `opus.high` (matching the sibling `0007_01` / `0005_03` slices in this repo that adopted the same
target for analogous high-judgment, shared-contract work) rather than `sonnet.high`.
