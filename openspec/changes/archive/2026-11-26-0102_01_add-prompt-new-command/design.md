## Data flow

The outer session of `/ptp:prompt-new` runs these steps in order.

1. Parse and strip the optional `model:` token, per `ptp-run-at-model`'s *Optional caller-side `model:` override token*.  An invalid or duplicate token STOPs here with state `refused`.  No discard line is printed and the held understanding is unchanged.

2. Print the fixed line `Earlier /ptp:prompt understanding discarded.`

3. If the token-stripped text is empty or whitespace only, report state `nothing held` and name `/ptp:prompt` as next.  No read-back and no main run start.

4. Run `/ptp:prompt` steps 2 to 4 of `skills/ptp-prompt-draft/SKILL.md` on the token-stripped text.  The read-back, the main run at the `prompt` family target, the relay and the confirm-or-correct ask are `/ptp:prompt`'s, cited and not restated.  The report state is `restated`.

## Invariants

The earlier turns stay in the outer session's context, and no code can remove them.  So the rule binds what crosses into a main run: a main-run prompt carries no part of a turn outside the held understanding.

The one outer-session reader, `/ptp:prompt-write`'s epic `<desc>` derivation, reads the held understanding by the same definition.

## Held understanding

The definition lives once, in a `## Held understanding` section of `skills/ptp-prompt-draft/SKILL.md`.  It counts the `/ptp:prompt`, `/ptp:prompt-new` and `/ptp:prompt-fix` turns from the latest `/ptp:prompt-new` turn that printed its discard line, that turn included, and all of them when there is no such turn.

"Accumulated understanding" in the three prompt skills means the held understanding.  The consumers cite the section and list no commands, so a later prompt command needs no edit there.

The `/ptp:prompt-fix` fallback condition becomes "nothing is held", replacing "no prior turn".  The sentence that the fallback never fires again is deleted.

The lesson Reference needs no new rule.  It is the previous turn's relayed restatement, and a correcting turn exists only when something is held.

## Failure

After step 1, the reset holds even if the main run fails.  A failed run established nothing, so nothing is held.  `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` then STOP, and the next `/ptp:prompt-fix` takes the fallback.  The report state is `failed`.

A failed read-back follows `/ptp:prompt`'s rule: one `learned insights omitted: <reason>` line, and the command continues.

## Interfaces

- Skill description: `Own /ptp:prompt-new, which discards the held prompt understanding and restates a new request with no link to the old one`.

- Command description: `Discard the understanding held from earlier /ptp:prompt turns and restate a new request from scratch, writing no file`.

- Command `argument-hint`: `"<free-text request> [model:<model>.<effort>]"`.

- The `prompt.md` template `Source` line becomes `Captured via /ptp:prompt-write on <date>.`

- Report states: `restated`, `nothing held`, `refused`, `failed`.  There is no change id.
