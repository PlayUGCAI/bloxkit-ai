---
description: Start live sync so Studio picks up generated and override changes.
argument-hint: ""
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /serve`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/serve`

Manual follow-up:

- Connect the Rojo plugin in Roblox Studio.
