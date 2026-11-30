# Delivery status — 30 November 2026

The owner's request to review, update and implement #1 authorizes implementation.
The old pending-approval text is superseded. No destructive reset of existing user
data is authorized by that request; the new Admin confirmation remains explicit.

## Implemented

- Runnable responsive local/Worker notebook, multiple studies, pending inputs,
  source inspector, exact quotation/capture hashes, uncertainty/hypotheses/gaps,
  selected deepen/challenge/verify/evidence/cancellation requests and exports.
- App contracts enforce bounded capture/round/byte usage and retain previous
  studies, source revisions and cycle history. Follow-up requests grant no new
  budget. Unknown model/tokens/cost remain explicit nulls.
- Verified official Chelm 1.5.0 / Harness 0.16.0 bootstrap and public local CLI
  adapter, agent helpers, research purpose and SudoLang/client entry prompts.
- Reuse Chelm DurableSessions, authenticated transport and D1/R2 adapter directly
  from the hash-verified package. No copied canonical validator, backup or CAS.
- Owner routes and narrow secret-authenticated agent route, origin checks,
  schema-only D1 migration, conditional checkpoint/projection publication and
  explicit full reset with separate durable/local cleanup reporting.
- Cross-platform Node 24 CI and current-source/release drift check on PR/manual
  dispatch. No schedule or automatic upgrade/deployment/reset is installed.

## Review of the original plan

Chelm #45–#48 capabilities have shipped since the old 1.3.0 baseline. The current
published pair is 1.5.0/0.16.0. Exact checkpoints still require the creating host
code and Harness manifest identity. New Harness source after its release changes
CI and generated documentation only; no app contract change was found.

A small framework-free shared JavaScript core/UI replaces the proposed React/
TypeScript frontend. The Worker ESM build embeds UI assets. This keeps the sample
portable and avoids adding a second server framework to the agent boundary.
The explicit HTTP credential binding replaces the still-optional Site MCP path.

## Remaining acceptance gates

This first implementation is not the complete RN-12 acceptance/release. Keep #1
and child slices open until their individual criteria have observed evidence.
In particular:

- Broader actual-agent research acceptance across multiple independent sources,
  conflict/correction scenarios and a separate fresh Work conversation. This
  session has exercised real source analysis/cognition, hosted save, fresh-runtime
  restore, exact old citation and a grounded follow-up; see the private acceptance record and public verification summary.
- Actual Cursor and Codex client startup/resume. Node 24 Linux/Windows/macOS
  bootstrap, tests and build passed in CI run 46366916075; these are platform
  checks rather than desktop-client qualification.
- Semantic entailment/independence review, cancellation propagation and correction
  workflows beyond structural request/projection validation.
- Larger captures/checkpoints need separately tested streaming; shipped hosted
  limit is 8 MiB/checkpoint, 1 MiB coordinator and 240 KB projection. Exhaustion
  refuses rather than silently pruning research history.
- Automatic upstream drift issue creation/deduplication and daily CI schedule.
- Clean sample release packaging and requirement-level cross-client acceptance.

See docs/ACCEPTANCE.md for measured evidence and limitations. A successful build,
rendered fixture or persistence mechanics test does not establish real cognition.
