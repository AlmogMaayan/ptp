sonnet.high

Three task groups and roughly six lines of production code: one optional parameter threaded into
`projectSource`, one key added to the `extras` object it already returns, two call-site additions in
`flattenTraces` / `flattenLogs`, and a doc-comment update — plus one documentation section in
`skills/ptp-telemetry/SKILL.md` §10.5. `tasks.md` carries the exact replacement text for every edit and
the verification harness verbatim, so no design judgment is left open at implementation time; that is
what keeps this at **sonnet** rather than opus. The architectural decisions that could have needed it —
resource scope versus the merged attribute map, persist-for-every-emitter versus a Codex-only marker,
MODIFIED restatement versus an ADDED requirement — are all settled in `design.md` and transcribed into
the tasks as literal code.

**high** rather than medium because the work is guarded on four sides and each guard fails silently if
missed: the edit lands inside a shipped receiver that three sibling slices depend on; `CSV_COLUMNS` and
`RECORD_SCHEMA_VERSION` must be left alone, and a well-meaning implementer "completing" the change by
adding a 27th column would break `Requirement: The span CSV has a fixed 26-column schema` and
`0032_04_telemetry-report` with it; the value must be read from `source.resourceAttrs` and not from the
merged `attrs` map sitting three lines away, where the wrong read still passes a naive check and only
fails the shadowing case; and the spec's single-source-of-truth clause makes the SKILL.md §10.5 update
an obligation rather than tidiness, so leaving it saying "exactly two" is a real defect. Verification
also has no test framework to lean on — the harness must be written first, run to confirm it fails, and
then re-run — and tasks 3.3/3.4 require driving `appendRawEntry` and the export re-read by hand. That is
careful step-by-step work rather than deep reasoning, which is exactly the medium-to-high boundary;
rounded up because the blast radius of a quiet mistake here is the epic's authoritative store.
