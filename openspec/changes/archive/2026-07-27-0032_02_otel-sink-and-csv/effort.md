opus.xhigh

Eleven numbered task groups plus two 7-series groups (7a, 7b), and the only slice in the epic that
ships real executable code: a network listener
with a lifecycle state machine, a time-window join, and a determinism requirement. Opus is warranted
because several tasks leave genuine design judgment open — the OTLP-to-26-column flattening depends on
span shapes only observed during task 1's spike, the ledger join has three ordered fallbacks
(open-window, `trace_id` grouping, `_unattributed`) that must degrade rather than guess, and task 1's
decision gate can redirect the whole implementation to the collector sink mid-flight. xhigh is
warranted by three separately easy-to-get-subtly-wrong properties: the idempotent-start logic must
probe the port rather than trust the lockfile or a crashed sink permanently blocks restarts; the
rebuild must be byte-identical across runs, which fails silently if row order comes from filesystem
enumeration; and `/ptp:telemetry setup` writes the repository's `.claude/settings.local.json`, so a merge that
drops an unrelated key is real data loss. The empty-versus-zero rule on the token and cost columns and the
never-drop-a-span invariant are both the kind of detail a lower-effort pass elides.
