# Research Notebook

A private evidence-backed research notebook using Chelm + Golem Harness.

**Status: first runnable implementation. Full cross-client/live cognition acceptance remains open under [#1](https://github.com/apenczolgolonabijorbiper/research-notebook/issues/1).**

Run `npm ci --ignore-scripts`, `npm run bootstrap`, `npm test` and `npm run build` with Node 24+ and Git. See [Quickstart](docs/QUICKSTART.md), [delivery status](docs/IMPLEMENTATION_STATUS.md), [acceptance](docs/ACCEPTANCE.md) and the [agent workflow](prompts/research.sudo.md).

## Primary architecture

**Sites + active agent + local Git + private durable checkpoints.**

Cursor, Codex or ChatGPT Work runs the real [Chelm-host](https://github.com/apenczolgolonabijorbiper/chelm-host) and [Harness](https://github.com/apenczolgolonabijorbiper/golem14-harness) locally. Memory lives in its own local Git repository, outside application source. GitHub is not required for runtime memory storage. A dedicated host server is optional.

For temporary Work environments, a validated complete-runtime checkpoint in private storage makes later-session resume possible. Sites D1 holds requests, notebook views and coordinator metadata; R2 holds source/report files and checkpoints. Publishing a Site does not start inference. An authorized agent must explicitly connect and run bounded work.

| Mode | Execution | Persistence |
| --- | --- | --- |
| Fixture | No live cognition; synthetic sample data | Local app data or Sites storage |
| Persistent local agent | Local Chelm + Harness + Git | Private local runtime; optional backup |
| Sites with temporary agent | Chelm + Harness in Work/Codex/Cursor execution environment | Private verified runtime checkpoints plus D1/R2 app state |

## Planned capability

Grounded research, topics/chapters, linked questions, hypotheses/conflicts, revised findings, source inspection, HTML/Markdown/JSON reports, three-client SudoLang workflows and administrator full reset.

The verified published baseline is **Chelm 1.5.0 / Harness 0.16.0**, including Node-only installed runtime, providers and portable durable sessions. Application acceptance is tracked separately from vendor capability.

GitHub memory backup and an always-on gateway are optional later integrations. Persona1 supplies useful design precedent; its private history/data and older custom adapter are not copied into this sample.

Follow-up requests stay queued until an authorized agent explicitly connects. The sample is labelled synthetic and never seeds live memory. Admin reset requires explicit confirmation. No schedules are installed.
