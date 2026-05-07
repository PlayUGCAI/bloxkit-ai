---
description: Rebuild and validate the current project so it is ready for Studio.
argument-hint: ""
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /setup`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/setup`

Manual follow-up:

- Open the built .rbxl in Roblox Studio.
- Connect Rojo.
- Connect Roblox_Studio MCP.
