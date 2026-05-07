---
description: Prepare the runtime checklist and build artifacts for Studio validation.
argument-hint: ""
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /runtime`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/runtime`

Manual follow-up:

- Open the built .rbxl in Studio.
- Follow the generated runtime checklist with MCP connected.
