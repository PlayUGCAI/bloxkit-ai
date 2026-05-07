---
name: new-place
description: Add a new place spec and wire it into the project manifest. Use when the user wants to run /new-place from a Bloxkit repo or project.
---

# /new-place

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the current Bloxkit project root.
2. If the user did not provide required arguments, ask for them before doing anything else.
3. Run `node toolkit-v2/scripts/command-runner.mjs /new-place "Day 2 Factory" [--role gameplay] [--teleport-targets hub]` with the user arguments filled in.
4. Do not substitute lower-level scripts unless you are debugging the shared workflow.
5. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
