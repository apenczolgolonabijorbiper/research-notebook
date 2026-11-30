# Run the notebook

Requires Node 24+, Git and the OS ZIP utility (`unzip` on Linux/macOS; `tar` on
Windows). Python is not required. Use an absolute private runtime/store path
outside this source checkout and outside vendor packages.

```sh
npm ci --ignore-scripts
npm run bootstrap
npm run preflight
npm test
npm run build
```

Bootstrap verifies pinned archive SHA-256, pinned release manifest and every
manifest file. It refuses a changed installation; it never overwrites it or
upgrades a runtime. Keep the ignored vendor directory read-only.

## Persistent local notebook

Initialize a NEW runtime explicitly, optionally with `--purpose
/path/to/profiles/research/purpose.md`. Do not run init on an existing runtime.

```sh
node vendor/chelm-host/bin/chelm.mjs init --runtime /private/notebook/runtime --harness /absolute/app/vendor/golem-harness --purpose /absolute/app/profiles/research/purpose.md
```

Record the returned runtime UUID. Set these environment values using your shell
or client secret environment, then run `npm run dev`:

| Variable | Value |
| --- | --- |
| NOTEBOOK_RUNTIME | Absolute private runtime path; used by agent helpers |
| NOTEBOOK_RUNTIME_ID | UUID returned by init |
| NOTEBOOK_STORE | Absolute separate private durable app store |
| NOTEBOOK_AGENT_TOKEN | Random secret, at least 32 characters |
| CHELM_SESSION_URL | Printed loopback URL plus `/chelm-session` |
| CHELM_SESSION_TOKEN | Same application agent secret |

The local UI binds `127.0.0.1` only and rejects other Host values and foreign
Origin writes. The local OS account is its owner boundary. Do not expose it
through a public proxy. Use the Sites Worker for hosted authentication.

```sh
node vendor/chelm-host/bin/chelm.mjs session initialize --runtime /private/notebook/runtime
node vendor/chelm-host/bin/chelm.mjs session connect --runtime /private/notebook/runtime --input CONNECT.json
```

CONNECT.json: `{"session_id":"unique-workspace-id"}`. The UI queues research;
an agent explicitly reads pending status and follows `prompts/research.sudo.md`.
No inference starts from a page load or button click alone. The sample is
synthetic and never seeds the real notebook.

Select a config-3 JSON/Git provider explicitly through supported `memory upgrade`
preview/apply if using the memory-worker workflow. Install the research purpose
at initialization or use supported profile administration. Never alter instance
JSON, dates or lease files to speed up processing.

## Sites and temporary agents

The reusable GitHub source contains no personal Site ID. Prepare a separate
code-only deployment checkout, retain its native project ID and declare D1 `DB`
and R2 `BUCKET`. Deploy `dist/server/index.js` and the generated `drizzle/`
migrations through the supported Sites workflow. No schema changes run during
requests. Preserve owner-private audience and configure runtime values:

| Variable | Scope |
| --- | --- |
| NOTEBOOK_RUNTIME_ID | Fixed UUID of this notebook runtime |
| NOTEBOOK_AGENT_TOKEN | Secret; private bounded agent endpoint only |
| NOTEBOOK_OWNER_PRIVATE | `true` only for a verified owner-private deployment |
| NOTEBOOK_OWNER_ID | Optional exact Site user identity; required before widening audience |

Never enable `NOTEBOOK_OWNER_PRIVATE` on shared/public deployments. Changing
Sites audience requires owner authorization and updating the app's explicit
owner binding. Browser identity is supplied by Sites dispatch, never request JSON.

Private dispatch service access and application agent authorization are separate.
Obtain the supported Site service token and agent secret through an authenticated
handoff; set `NOTEBOOK_SITE_ACCESS_TOKEN` and `CHELM_SESSION_TOKEN` in the agent's
secret environment. Use the preload to add dispatch access only to the exact
HTTPS endpoint (the vendor SessionClient already sends the application token):

```sh
node --import ./tools/sites-transport.mjs vendor/chelm-host/bin/chelm.mjs session status --runtime /private/notebook/runtime
node --import ./tools/sites-transport.mjs vendor/chelm-host/bin/chelm.mjs session connect --runtime /private/fresh-runtime --harness /absolute/app/vendor/golem-harness --apply --input CONNECT.json
```

For saves and all other session calls use the same preload. A later Work session
must reacquire current credentials; this deployment does not automatically
provision them to future conversations or start Work. HTTP handoff is the
implemented binding; Site MCP and unattended schedules are not implemented.

SAVE.json has `submission_id`, exact `request_ids` and the complete projection
according to `app/core/contracts.mjs`. Every acknowledged request must appear in
a retained cycle (`request_id` plus optional `request_ids[]` for a round covering
several inputs). Agent capture intake persists its stable request before host
submission when session transport is configured. The save helper checks actual
host receipts, snapshot history and retained citation bytes. Preserve previous studies, source revisions and cycles. Keep
live host citation bindings. Call `session save` only after actual host processing
and cognitive result publication; retain original outputs and review semantics.
On an uncertain response recover the SAME submission ID. No local receipt alone
proves hosted durability. App exports are not runtime checkpoints.

## Reset

Admin requires `RESET NOTEBOOK` and an exact generation. It fences first and
purges durable state/checkpoint objects through Chelm. Registered local copies
remain explicit. To clean a reachable owned runtime, run `session reset --apply`
with the SAME owner-approved reset ID. The agent transport can replay that reset
but cannot authorize a new one. Disconnected local copies and downloaded reports
are outside remote physical deletion control. Retry durable purge through Admin
when pending. Ordinary deploy/refresh/init/upgrade never performs reset.
