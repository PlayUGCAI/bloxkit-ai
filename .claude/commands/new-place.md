---
description: Add a new place spec and wire it into the project manifest.
argument-hint: "\"Day 2 Factory\" [--role gameplay] [--teleport-targets hub]"
---

Use the shared Bloxkit workflow runner instead of recreating this flow manually.

Rules:

- Run from the current Bloxkit project root.
- Execute `node toolkit-v2/scripts/command-runner.mjs /new-place $ARGUMENTS`.
- If the user did not provide required arguments, ask for them before running the command.
- After the command finishes, summarize the main artifacts and next step.

Example:

`/new-place "Day 2 Factory" --role gameplay --teleport-targets hub`

Manual follow-up:

- Follow the command output for any remaining manual Studio or MCP steps.
