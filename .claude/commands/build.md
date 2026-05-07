---
description: Rebuild the current project from specs and produce the latest .rbxl.
argument-hint: ""
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /build`.
- If the user supplied optional arguments, pass them through unchanged.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/build`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
