---
name: adopt-project
description: Add a safe Bloxkit sidecar to an existing Rojo project without replacing the project layout. Use when the user wants to run /adopt-project from a Bloxkit repo or project.
---

# /adopt-project

Use the shared Bloxkit workflow runner instead of rebuilding this flow manually.

Workflow:

1. Confirm you are in the `bloxkit-ai` repo root.
2. Run `node toolkit-v2/scripts/command-runner.mjs /adopt-project ["Project Name"] [--repo-root ../existing-game] [--slug adopted-project]` with any user arguments filled in.
3. Do not substitute lower-level scripts unless you are debugging the shared workflow.
4. Return the command summary, changed artifacts, and any remaining manual Studio or MCP steps.
