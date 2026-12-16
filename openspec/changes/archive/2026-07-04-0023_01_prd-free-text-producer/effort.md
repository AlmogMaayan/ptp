opus.high

Docs/contract change only (no runtime code, no concurrency, no data-integrity surface), but the work
is high-judgment and cross-cutting across the plugin's core contract skills. The implementer must edit
`ptp-prd`, `ptp-change-selector` (§4 + §5), `commands/prd.md`, `README.md`, and two spec deltas while
preserving exact contract semantics: the free-text detection precedence (folder-match wins; evaluated
before the empty-result check), the carve-out of the empty-result rule, the branch-name-from-summary
interplay, and — critically — leaving base-grammar resolution unchanged so no consumer regresses. These
are interacting constraints with non-obvious ordering that are easy to state inconsistently across six
files, and the wording must match the existing skills' voice. Opus for the subtle cross-cutting
contract judgment; high effort because each edit depends on invariants established in the others and the
files must stay mutually consistent. Not xhigh — there is no concurrency, security, or state-machine
risk, just careful, consistency-sensitive prose.
