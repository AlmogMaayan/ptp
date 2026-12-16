# Analysis — codex.model = "gpt-5.6" rejected by Codex CLI, review fell back silently-ish to default model

> Date: 2026-07-11 — read-only diagnostic, not a change.

## Subject

User ran a ptp review flow and received this note from the run: "codex.model = gpt-5.6 in
~/.claude/ptp/config.json was rejected twice by the Codex CLI ('not supported when using Codex
with a ChatGPT account'), so both review passes fell back to the account's default model at high
reasoning effort. Worth fixing that config value if gpt-5.6 access is expected."

## Summary / TL;DR

`~/.claude/ptp/config.json` contains `"codex": {"model": "gpt-5.6", ...}` — a value that is not a
real, currently-available Codex CLI model id under this user's ChatGPT-plan login. That value is
byte-identical to the **illustrative placeholder** the README's example config block uses
(`README.md:137`). This value was almost certainly copied verbatim from the README example rather
than chosen as an intentional real model id. ptp's `codex.model` reader (`ptp-codex-mode`) validates
only "non-empty string" — it has no allow-list of real model ids (by design, since valid ids vary
by account/plan and ptp cannot know them) — so the placeholder passed straight through to
`codex exec -m gpt-5.6`, which Codex CLI itself rejected and gracefully fell back from. No ptp code
crashed or misbehaved; the surfaced advisory is Codex CLI's own fallback behavior being reported
back to the user.

## What was observed

Both Codex review passes in a recent ptp review-full run reported (via the review's own summary)
that `-m gpt-5.6` was rejected twice by `codex exec` with the message "not supported when using
Codex with a ChatGPT account," and that Codex fell back to the account's default model at high
reasoning effort instead. The review still completed (Codex did not hard-fail), but the requested
model override was silently ineffective for those two passes.

## Investigation

1. **Located the two layered config files.**
   - Global: `~/.claude/ptp/config.json` — confirmed to contain:
     ```json
     {
       "codex": {
         "mode": "required",
         "model": "gpt-5.6",
         "reasoningEffort": "high"
       }
     }
     ```
   - Project: `<repo>/.claude/ptp/config.json` — does not exist, so no project-level override.
2. **Confirmed the source of the value.** `README.md:130-141` documents the config schema with this
   exact illustrative JSON block:
   ```json
   {
     "codex": {
       "mode": "auto",
       "model": "gpt-5.6",
       "reasoningEffort": "high"
     }
   }
   ```
   `git show 406d678 -- README.md` (the commit `feat(codex): add codex.model and
   codex.reasoningEffort config keys (0025_01) (#30)`, authored by this same user and merged today,
   2026-07-11) shows this example block was introduced in that commit — `"gpt-5.6"` is a fictional
   placeholder id chosen to illustrate the JSON shape, not a real Codex model id verified against any
   Codex CLI release. The user's live global config has the identical `"model": "gpt-5.6",
   "reasoningEffort": "high"` pair, strongly indicating the placeholder was copied into the real
   config rather than replaced with an actual model id.
3. **Confirmed how `codex.model` is resolved and applied.** `skills/ptp-codex-mode/SKILL.md:57-74`
   documents the resolution rule: `codex.model` is accepted whenever it "is a non-empty string" —
   there is no allow-list or format check against real Codex model ids. `skills/ptp-codex-mode/SKILL.md:98-116`
   documents the canonical flag-append rule: whenever `codex.model` resolves to a set value, every
   `codex exec` call site appends `-m <model>` verbatim before the trailing stdin `-`. Nothing in
   this skill validates the id against what the user's Codex CLI/account actually supports — this is
   an intentional design choice (real valid model ids vary by account, plan, and Codex CLI version,
   and ptp cannot enumerate them), but it means an invalid placeholder string flows straight through
   to `codex exec` unchecked.
4. **Confirmed `codex` CLI is genuinely on PATH and functioning.** `codex --version` →
   `codex-cli 0.144.1`. The rejection is therefore Codex CLI's own model-validation behavior (a
   ChatGPT-plan login only permits a fixed set of models it recognizes) firing against an unrecognized
   `-m gpt-5.6`, not a ptp-side failure to invoke Codex.
5. **Confirmed the fallback-and-continue behavior is Codex CLI's, not ptp's.** Nothing in
   `ptp-codex-mode` or the reviewed call sites catches or retries on a rejected `-m` flag; the
   "fell back to the account's default model" behavior described in the observed message is Codex
   CLI's own graceful degradation when the requested model isn't recognized. ptp's contract per
   `ptp-codex-mode` only says "append `-m <model>` iff `codex.model` resolves to a set value" — it
   makes no claim about what Codex CLI does if that model is invalid, and does not report the
   rejection back to the user itself (the phrasing in the observed message, e.g. "One thing worth
   your attention," reads as a review-loop agent's own added observation rather than a line ptp's
   spec requires it to print).
6. **Out of scope / not examined.** Which Codex model ids are actually valid under a ChatGPT-plan
   login (that is Codex CLI/OpenAI account configuration, external to this repo) — not verified here
   since it doesn't change the ptp-side finding. Whether other users have hit the same placeholder
   copy-paste was not investigated (no telemetry available).

## Findings / Root cause

Root cause: the user's `~/.claude/ptp/config.json` holds `codex.model = "gpt-5.6"`, a value that
was almost certainly copied verbatim from the README's illustrative example config
(`README.md:137`, introduced in commit `406d678`, same day) rather than set to a real Codex model
id. `gpt-5.6` is not a model Codex CLI recognizes under this account's ChatGPT-plan login, so
`codex exec -m gpt-5.6` is rejected and Codex CLI falls back to its own default model — this is
Codex CLI behavior, not a ptp defect. ptp's `codex.model` reader intentionally has no allow-list
(real valid ids are account/plan/version-dependent and unknowable to ptp ahead of time), so it
cannot itself distinguish "placeholder value the user forgot to replace" from "a real model id the
user's account happens not to support" — both look like "a non-empty string" to the reader.

Contributing factor: the README example uses a plausible-looking but entirely fictional model id
(`gpt-5.6`) as its `codex.model` illustration. A user skimming the Configuration section could
reasonably paste the whole example block into their real config, expecting `"gpt-5.6"` to be a
placeholder to replace — but nothing in the README explicitly flags it as such, and the id's format
(`gpt-<major>.<minor>`) resembles a real-looking model name closely enough to be mistaken for one.

## Confidence & open questions

**Confidence: High** on the mechanism (placeholder value flows through unvalidated to `codex exec
-m gpt-5.6`, which Codex CLI rejects and falls back from) and on the origin (the user's config value
is byte-identical to the README example introduced in the same-day commit `406d678`).

**Medium** on intent — it is very likely, but not directly provable from the repo alone, that the
user copy-pasted the example rather than independently choosing `"gpt-5.6"` as a real value; no
direct evidence (e.g. a support ticket, chat log) confirms this was a copy-paste versus a
deliberate (mistaken) choice of a not-yet-released model name.

Open question: whether Codex CLI's own error surface could be made clearer/earlier (e.g. failing
fast with a listable set of valid model ids) — that is outside ptp's control since it lives in the
external `codex` CLI, not this repo.

## Implications / options

This is a **documentation clarity** issue, not a functional ptp bug — the review still completed
successfully (Codex CLI's fallback absorbed the invalid `-m` value), and `codex.model`'s
forwarding-without-validation is a deliberate, defensible design choice already documented in
`ptp-codex-mode`. Two independent, non-mutually-exclusive options if a change is warranted:

1. **README example fix (low-risk, high-value):** replace the illustrative `"model": "gpt-5.6"` in
   `README.md:137` with either (a) a clearly-marked placeholder like `"model": "<your-codex-model-id>"`,
   or (b) a real, currently-supported model id, plus a one-line note that the value must match a
   model your Codex CLI/account actually supports. This directly prevents future users from
   copy-pasting an invalid id into their real config.
2. **User-side fix (immediate, no ptp change needed):** the user can run `/ptp:config` (or hand-edit
   `~/.claude/ptp/config.json`) to set `codex.model` to a real model id their ChatGPT-plan Codex CLI
   supports, or unset the key entirely so Codex falls back to whatever `~/.codex/config.toml`
   specifies.

No change to `ptp-codex-mode`'s validation posture is suggested — adding a hardcoded allow-list of
"valid" Codex model ids would need constant maintenance as OpenAI ships new models and would
contradict the skill's documented "forgiving reader, never crash on a typo" contract.

## Recommended next step

`/ptp:plan 0026_01` — to turn option 1 (fix the README's `codex.model` example so it can't be
mistaken for a real, ready-to-use value) into a proposal. This is a small, low-risk documentation
fix; `/ptp:brainstorm 0026_01` is unnecessary since there's really only one reasonable shape for the
fix. Separately (no ptp change involved): the user should update their own
`~/.claude/ptp/config.json` `codex.model` value to a real model id their account supports, or unset
it, via `/ptp:config`.
