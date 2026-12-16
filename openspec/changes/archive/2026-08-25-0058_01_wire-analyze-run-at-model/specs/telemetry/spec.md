# telemetry Specification

## MODIFIED Requirements

### Requirement: The receiver auto-starts from a shared preamble when telemetry is on and configured

ptp SHALL define a telemetry auto-start preamble in `skills/ptp-telemetry/SKILL.md` and SHALL invoke it
from `skills/ptp-run-at-model/SKILL.md` in the same per-invocation slot the `fast:` preflight occupies —
after main-agent role resolution and before the main run — so that a user never has to run
`/ptp:telemetry start` before an epic. The preamble SHALL be defined in exactly one place and
referenced, never restated, exactly as `ptp-branch-guard` is.

The preamble SHALL execute in this order:

1. Resolve `telemetry.mode` using the layered forgiving reader. When it is not `on` — including when it
   is unset, when a configuration file does not parse, and when the value is out of enum — the preamble
   SHALL return immediately, performing no port probe, creating no file, starting no process, and
   emitting no output, so the calling command is byte-identical to its behavior before telemetry existed.

   This resolution SHALL be **shared with the ledger-open gate that immediately follows it** at the same
   spawn boundary, not repeated: slice 1 guarantees that its single layered configuration read is the
   only filesystem read the off path performs, and a preamble that resolved the mode independently would
   make the off path perform two. The preamble resolves once and the ledger open reuses that resolved
   value, keeping slice 1's off-path guarantee literally true.
2. Apply the lifecycle requirement's **port-migration check** — which belongs to `start` itself, so a
   manual `/ptp:telemetry start` after a port change is protected identically. It SHALL run **before**
   the environment-agreement check below, not after: changing `telemetry.port` is precisely the
   situation in which the live endpoint no longer matches, so an endpoint-first ordering would return
   at that check and never reach the migration case at all, making the migration behavior unreachable.
3. Verify **read-only** that the telemetry environment is in force. The authoritative check SHALL be the
   **running session's own process environment** — `CLAUDE_CODE_ENABLE_TELEMETRY` and the `OTEL_*`
   endpoint the exporter actually reads — and not merely the presence of the block in `settings.local.json`,
   because `settings.local.json`'s `env` is applied at process start: a session that began before `setup` ran
   carries the block on disk while emitting nothing, which is exactly the
   configured-but-never-emitting case this gate exists to catch. When the environment is not in force,
   the preamble SHALL emit a single non-blocking advisory and SHALL return without starting the
   receiver and without writing any settings file — naming `/ptp:telemetry setup` when the block is
   absent from `settings.local.json`, and naming a Claude Code restart when the block is present on disk but
   absent from the live environment. "In force" SHALL mean **agreeing**, not merely present: the live
   `OTEL_EXPORTER_OTLP_ENDPOINT` SHALL equal `http://127.0.0.1:<resolved telemetry.port>` and the
   protocol SHALL be the one that shipped. Because `setup` deliberately does not make the endpoint track
   `telemetry.port`, the two can drift, and starting a listener on the newly configured port while the
   exporter still posts to the old one would produce a receiver nothing feeds; on such a mismatch the
   preamble SHALL start nothing and SHALL advise re-running `setup` and restarting. It SHALL NOT invoke
   `setup`, and SHALL NOT write a Claude Code setting under any circumstances.

   The agreement check SHALL cover exactly the **four** keys that determine whether spans are emitted,
   where they go, and whether they will be **accepted** — `CLAUDE_CODE_ENABLE_TELEMETRY`, the endpoint,
   the protocol, and the ingestion credential in `OTEL_EXPORTER_OTLP_HEADERS`, which SHALL match the
   store's recorded credential. The credential belongs in the gate because the receiver rejects every
   batch that fails it: omitting it would let the preamble start a healthy-looking listener that records
   nothing, which is exactly the outcome "in force" is supposed to rule out. On a credential mismatch
   the preamble SHALL start nothing and SHALL emit the same single advisory naming `setup` and a
   restart. `/ptp:telemetry status` SHALL report the credential's match verdict **without printing its
   value**. `OTEL_BSP_SCHEDULE_DELAY`
   SHALL deliberately **not** gate the start: a missing or wrong delay costs tail latency, not emission,
   and refusing to start a receiver over it would discard data the exporter is still sending. Its drift
   SHALL instead be reported by `/ptp:telemetry status`, so "the exact confirmed block is in force" stays
   observable without becoming a start precondition.
4. Probe `127.0.0.1` on the resolved `telemetry.port`, applying the **identity** check the lifecycle
   requirement defines rather than treating any served port as its own. When the port is served by a
   matching ptp sink, the preamble SHALL return silently; when it is served by anything else — an
   unrelated process, or a ptp sink whose token, repository root, or `telemetry.root` does not match —
   it SHALL emit the one advisory naming the conflict and return without starting anything. A served
   port SHALL NEVER be treated as success on occupancy alone. The **pre-launch** probe budget SHALL be
   **at most two** bounded attempts, not one, because step 2's migration check must itself health-probe
   the lockfile's old port when a different-port lockfile exists: one conditional old-port identity
   probe, then — only if the sequence continues — one configured-port probe. Each is a single attempt
   with a **250 ms** timeout and no retries. The bounded readiness polls of step 5 are a separate,
   post-launch category and are the only other probes permitted.

   The preamble MAY remember a matching result to avoid re-probing on every invocation, but a cached
   liveness result SHALL NOT be trusted for a whole session unqualified — a receiver can be stopped or
   crash mid-session, and a stale cache would leave a later funnel command believing a receiver is up
   when this requirement's own scenario says it should have started one. Any cache SHALL therefore carry
   a short bounded TTL and SHALL be invalidated by `/ptp:telemetry stop`, by a change to
   `telemetry.port` or `telemetry.root`, and by any observed health or delivery failure. A TTL alone
   SHALL NOT be sufficient, since an externally killed receiver must be noticed on the **next** funnel
   command rather than whenever the TTL happens to expire: accepting a cached result SHALL also require
   a **cheap identity validation**, not merely a live pid: the store lockfile SHALL still exist, name a
   live process, and carry the same launch token, repository root, and `telemetry.root` the cached
   result was recorded against. Pid liveness alone SHALL NOT suffice — this requirement's own lifecycle
   rules exist because pids are reused — and any mismatch SHALL invalidate the cache and force the full
   identity probe.

   Those lockfile fields SHALL NOT be mistaken for proof about the **process**, or the pid-reuse
   protection this validation claims is illusory: token, repository root, and `telemetry.root` are
   contents of an unmodified file and re-read identically no matter which process now holds the recorded
   pid. The validation SHALL therefore also bind the pid to the process the lockfile describes, by
   comparing an **immutable live-process property recorded at start** — the process start time, and
   where available the executable path — against the running process. When that property cannot be
   obtained or does not match, the cached result SHALL be discarded and the full identity probe
   performed; a fresh identity-endpoint response SHALL always be an acceptable substitute for the cheap
   check.
5. Otherwise the preamble SHALL perform the same idempotent start `/ptp:telemetry start` performs,
   recording `auto` as the lockfile's start provenance, and SHALL then wait for readiness **within a
   stated cap — a 250 ms start-to-start poll cadence whose interval contains that poll's own 250 ms
   timeout, at most 8 attempts, under a hard 2-second deadline, whichever comes first**, polling the
   identity endpoint rather than inferring readiness from process
   creation. Launching and proceeding immediately would defeat the reason the receiver is started at
   this point, since a process that has not yet bound its socket drops the run's first spans. When the
   endpoint answers within the cap the preamble SHALL be silent; when the cap elapses first, or the
   start fails, it SHALL emit a single non-blocking advisory and proceed without extending the wait,
   retrying, or blocking the main run.

The preamble SHALL never delay the calling command beyond the bounded probe budget and the single
bounded readiness window this requirement defines — those two bounds being the whole of its permitted
cost — and outside them SHALL never wait on the receiver, never retry in a way that stalls the command,
never produce a STOP, a refusal, or a changed terminal state, and never be a precondition of any ptp
step. Stating it as "never blocks at all" would contradict the readiness wait step 5 mandates;
telemetry never fails a pipeline command, and it never delays one unboundedly.

`/ptp:telemetry` itself SHALL NOT run the preamble, so that `status` starts no process — read-only in
the sense the lifecycle requirement defines, which admits the receiver's own lockfile repair on a probe
but no command-owned write or lifecycle change.

The preamble's coverage SHALL be stated accurately rather than as a universal: it reaches every command
that routes its main work through `ptp-run-at-model`, which is the large majority but **not** all of
them. The commands whose main work does **not** route through the skill SHALL be enumerated with a
verdict for each — a thin front-door command that reaches the skill through the owning skill it
invokes counting as covered, not as an exception — and the enumeration SHALL include
`/ptp:telemetry` itself rather than counting it among the covered commands —
it is outside the funnel **by design**, which is what keeps `status` read-only. So: the
read-only or trivial ones (`/ptp:config`, `/ptp:status`, `/ptp:update`, `/ptp:version`) need no
receiver, `/ptp:telemetry` is deliberately excluded, `/ptp:archive-and-deploy` reaches it through the
commands it delegates to. `/ptp:analyze` SHALL NOT appear in that enumeration: it routes its
investigation and analysis-doc write through `ptp-run-at-model` at `opus.high`, the wiring being an
imperative step of its owning skill `skills/ptp-analyze/SKILL.md` rather than of the thin
`commands/analyze.md` front door, so it reaches the preamble like every other covered command. The
residual set SHALL be documented as a known, bounded coverage gap rather than left as an implied
"every command".

Nothing SHALL stop the receiver automatically. The residual risk of a receiver outliving its session
SHALL be made visible rather than prevented: at most one receiver can exist **while the store's
lockfile is intact**, because the start probes the port first and, when the lockfile names a live
identity-matching receiver on another port, refuses to migrate around it; the lockfile records that
the receiver was auto-started and when, `status` reports both, and `/ptp:telemetry stop` removes it.
The qualification SHALL match the lifecycle requirement's rather than being written as an absolute:
with the lockfile deleted and `telemetry.port` then changed, a second listener can exist, and what
holds unconditionally in that state is the port-drift gate's single-**writer** guarantee.

#### Scenario: The first ptp command of an epic brings the receiver up

- **WHEN** `telemetry.mode` is `on`, the telemetry environment is in force and agrees with the resolved
  port, no receiver is listening, and a ptp command **whose main work routes through
  `ptp-run-at-model`** is invoked
- **THEN** the preamble starts the receiver in the background before the main run, records `auto` as its
  start provenance, produces no additional output on success, and the command proceeds normally — with
  no `/ptp:telemetry start` having been typed

#### Scenario: Telemetry off costs nothing

- **WHEN** `telemetry.mode` is unset, out of enum, or `off`, and a ptp command whose main work routes
  through `ptp-run-at-model` runs
- **THEN** the preamble returns after the configuration read without probing any port, creating any
  file, starting any process, or emitting any output — and a command that never invokes the preamble at
  all likewise probes no port and starts no process. The guarantee is scoped to the **auto-start
  preamble and pipeline commands**, and deliberately does not extend to the `/ptp:telemetry`
  subcommands whose whole purpose is to inspect or coordinate with the receiver: `status` probes to
  report whether one is listening, `export` probes to refuse while one is live, and `stop` probes when
  its lockfile is absent. Those probe regardless of the resolved mode, because a receiver left running
  when the mode was switched off is exactly what they exist to surface and remove

#### Scenario: An unconfigured environment advises setup rather than writing one

- **WHEN** `telemetry.mode` is `on` but the telemetry environment block has never been written
- **THEN** the preamble advises the user to run `/ptp:telemetry setup`, writes no settings file, starts
  no receiver, and does not block or fail the command

#### Scenario: A session that predates setup is told to restart, not given a receiver

- **WHEN** `telemetry.mode` is `on` and the `settings.local.json` `env` block is present, but the running
  session was started before it was written so `CLAUDE_CODE_ENABLE_TELEMETRY` is absent from the live
  process environment
- **THEN** the preamble starts no receiver — which would otherwise listen for a session that can never
  emit — and instead emits a single non-blocking advisory that a Claude Code restart is required for
  the block to take effect

#### Scenario: A wrong protocol or credential starts nothing

- **WHEN** `telemetry.mode` is `on` and the enable flag and endpoint are correct in the live
  environment, but either the live protocol is not the one that shipped or the
  `x-ptp-store-token` header is absent or does not match `<telemetry.root>/.ptp-telemetry-credential`
- **THEN** the preamble starts no receiver — one that would reject every batch is worse than none —
  emits the single advisory naming `/ptp:telemetry setup` and a restart, and `/ptp:telemetry status`
  reports the mismatch **without printing the credential's value**

#### Scenario: A whole epic produces exactly one receiver

- **WHEN** many ptp commands that route through `ptp-run-at-model` run across an epic with telemetry on
  and configured
- **THEN** the first one starts the receiver and every later one finds the port served by its own
  identity-matching receiver and starts nothing, so exactly one receiver process exists for that store

#### Scenario: A port change does not produce a second receiver for one store

- **WHEN** a receiver is live for a store on port `4318`, `telemetry.port` is then changed to `5000`,
  and either a ptp command runs or the user types `/ptp:telemetry start`
- **THEN** in both cases the store's lockfile is found naming a live identity-matching receiver on a
  different port, nothing is started, that lockfile is left intact, and the report or advisory says the
  existing receiver must be stopped before the new port takes effect

#### Scenario: An endpoint that no longer matches the port starts nothing

- **WHEN** `telemetry.port` is changed but `setup` has not been re-run, so the live
  `OTEL_EXPORTER_OTLP_ENDPOINT` still names the old port
- **THEN** the preamble starts no receiver on the newly resolved port and advises re-running
  `/ptp:telemetry setup` followed by a restart, rather than leaving a listener nothing emits into

#### Scenario: A command outside the funnel does not auto-start

- **WHEN** a session runs only `/ptp:status`, which does not route its main work through
  `ptp-run-at-model`
- **THEN** no receiver is auto-started, the command behaves exactly as it does with telemetry off, and
  its spans are captured only if a receiver is already running — a documented, bounded coverage gap

#### Scenario: Analyze reaches the preamble through its owning skill

- **WHEN** `telemetry.mode` is `on`, the telemetry environment is in force, no receiver is listening,
  and a session runs only `/ptp:analyze`
- **THEN** the preamble runs and the receiver is auto-started, because `/ptp:analyze` routes its main
  work through `ptp-run-at-model` from `skills/ptp-analyze/SKILL.md`, and `/ptp:analyze` is absent
  from the outside-the-funnel enumeration

#### Scenario: A failed auto-start is advisory, never fatal

- **WHEN** the auto-start cannot bind — for example an unrelated process holds the resolved port
- **THEN** a single advisory is emitted, no retry loop runs, and the ptp command completes with the same
  terminal state it would have produced with telemetry off and output differing only by that one line

#### Scenario: The manual subcommands still work

- **WHEN** a user runs `/ptp:telemetry stop` against an auto-started receiver, then `/ptp:telemetry
  status`, then `/ptp:telemetry start`
- **THEN** the receiver is stopped, the status reports it as not listening, and the explicit start brings
  it back — the auto-start removing only the *requirement* to start manually, not the ability to start,
  stop, or inspect the receiver by hand
